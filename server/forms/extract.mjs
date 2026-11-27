/**
 * Odczyt tekstu z wgranego wzoru formularza (PDF z warstwą tekstową, DOCX, ODT; DOC/RTF przez LibreOffice).
 * Plik jest przetwarzany w pamięci i nie jest zapisywany na serwerze (poza krótkotrwałym plikiem tymczasowym dla konwersji).
 * Treść dokumentu jest NIEZAUFANA – traktujemy ją wyłącznie jako dane.
 *
 * Znaczniki struktury w zwracanym tekście (rozpoznawane przez parse.mjs):
 *   "§ "  – akapit ze stylem nagłówka (Word/ODT),
 *   "№ "  – akapit z numeracją listy (Word),
 *   "¦ "  – wiersz tabeli (komórki rozdzielone " | ").
 */
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { pdfToText } from '../live/fetcher.mjs'

/** Minimalny odczyt archiwum ZIP (DOCX/ODT) – centralny katalog + inflateRaw, bez zależności. */
export function unzipEntry(buf, name) {
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  if (eocd < 0) return null
  const count = buf.readUInt16LE(eocd + 10)
  let p = buf.readUInt32LE(eocd + 16)
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) return null
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20)
    const nlen = buf.readUInt16LE(p + 28), elen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42)
    const fname = buf.toString('utf8', p + 46, p + 46 + nlen)
    if (fname === name) {
      const lnlen = buf.readUInt16LE(off + 26), lelen = buf.readUInt16LE(off + 28)
      const data = buf.subarray(off + 30 + lnlen + lelen, off + 30 + lnlen + lelen + csize)
      if (method === 0) return data
      if (method === 8) return zlib.inflateRawSync(data, { maxOutputLength: 64 * 1024 * 1024 })
      return null
    }
    p += 46 + nlen + elen + clen
  }
  return null
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const dec = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e] ?? m))

/** word/document.xml → linie tekstu z oznaczeniem nagłówków, list numerowanych i tabel. */
export function docxXmlToText(xml) {
  const out = []
  const para = (p) => {
    const text = dec([...p.matchAll(/<w:(t|tab|br)\b[^>]*?(?:\/>|>([\s\S]*?)<\/w:t>)/g)].map((m) => (m[1] === 't' ? m[2] ?? '' : m[1] === 'tab' ? ' ' : '\n')).join('')).replace(/[ \t]+/g, ' ').trim()
    if (!text) return null
    const style = p.match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? ''
    if (/^(heading|nag[łl]?[oó]?wek|title|tytu)/i.test(style) || /^Heading\d|^Nagwek\d/i.test(style)) return `§ ${text}`
    if (/<w:numPr>/.test(p) && text.length < 220) return `№ ${text}`
    return text
  }
  // tabele: wiersz → komórki rozdzielone " | "
  const body = xml.replace(/<w:tbl>[\s\S]*?<\/w:tbl>/g, (tbl) => {
    const rows = [...tbl.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)].map((r) => [...r[0].matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g)].map((c) => [...c[0].matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((p) => para(p[0])?.replace(/^[§№] /, '') ?? '').filter(Boolean).join(' ')).join(' | '))
    return `<w:p><w:r><w:t>${rows.filter((r) => r.replace(/[|\s]/g, '')).map((r) => `¦ ${r.replace(/[<&]/g, ' ')}`).join('\u0001')}</w:t></w:r></w:p>`
  })
  for (const m of body.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)) { const t = para(m[0]); if (t) out.push(...t.split('\u0001')) }
  return out.join('\n')
}

/** content.xml (ODT) → linie tekstu. */
export function odtXmlToText(xml) {
  const out = []
  for (const m of xml.matchAll(/<text:(h|p)\b[^>]*>([\s\S]*?)<\/text:\1>/g)) {
    const t = dec(m[2].replace(/<text:(tab|s)\b[^>]*\/>/g, ' ').replace(/<text:line-break\/>/g, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').trim()
    if (t) out.push(m[1] === 'h' ? `§ ${t}` : t)
  }
  return out.join('\n')
}

function soffice(buf, ext) {
  return new Promise((resolve) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ib-form-'))
    const src = path.join(dir, `wzor.${ext}`)
    fs.writeFileSync(src, buf)
    execFile('soffice', ['--headless', '--convert-to', 'docx', '--outdir', dir, src], { timeout: 60000 }, (err) => {
      const outFile = path.join(dir, 'wzor.docx')
      const res = !err && fs.existsSync(outFile) ? fs.readFileSync(outFile) : null
      fs.rmSync(dir, { recursive: true, force: true })
      resolve(res)
    })
  })
}

export const SUPPORTED = ['pdf', 'docx', 'odt', 'doc', 'rtf']

/** Zwraca { text, kind } albo { error } z komunikatem dla użytkownika. */
export async function extractText(buf, filename) {
  const ext = (filename.split('.').pop() ?? '').toLowerCase()
  const isPdf = buf.subarray(0, 5).toString('latin1') === '%PDF-'
  const isZip = buf.readUInt32LE(0) === 0x04034b50
  if (isPdf) {
    const text = await pdfToText(buf)
    if (text == null) return { error: 'Nie udało się odczytać pliku PDF. Spróbuj zapisać wzór jako DOCX.' }
    if (text.replace(/\s/g, '').length < 150) return { error: 'Ten PDF nie zawiera tekstu do odczytania (np. jest zeskanowany). Wgraj wzór w wersji Word (DOCX) albo PDF z możliwością zaznaczania tekstu.' }
    return { text, kind: 'pdf' }
  }
  if (isZip) {
    const docx = unzipEntry(buf, 'word/document.xml')
    if (docx) return { text: docxXmlToText(docx.toString('utf8')), kind: 'docx' }
    const odt = unzipEntry(buf, 'content.xml')
    if (odt) return { text: odtXmlToText(odt.toString('utf8')), kind: 'odt' }
    return { error: 'Nie rozpoznano formatu pliku. Obsługujemy PDF, DOCX, ODT i DOC.' }
  }
  if (ext === 'doc' || ext === 'rtf' || buf.readUInt32LE(0) === 0xe011cfd0) {
    const converted = await soffice(buf, ext === 'rtf' ? 'rtf' : 'doc')
    const xml = converted && unzipEntry(converted, 'word/document.xml')
    if (!xml) return { error: 'Nie udało się odczytać pliku DOC. Zapisz wzór w Wordzie jako DOCX lub PDF i wgraj ponownie.' }
    return { text: docxXmlToText(xml.toString('utf8')), kind: ext === 'rtf' ? 'rtf' : 'doc' }
  }
  return { error: 'Nieobsługiwany format pliku. Obsługujemy PDF, DOCX, ODT i DOC.' }
}
