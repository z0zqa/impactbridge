#!/usr/bin/env node
/**
 * Buduje indeks bazy wiedzy ImpactBridge z dokumentów źródłowych.
 *
 *   KB_SOURCE_DIR=/ścieżka/do/plików node scripts/build-knowledge.mjs
 *
 * Wymaga: pdftotext (poppler-utils) dla PDF, soffice (LibreOffice) dla .doc/.docx.
 * Wynik (commitowany do repozytorium, aplikacja nie potrzebuje narzędzi w czasie działania):
 *   public/knowledge/manifest.json   – metadane dokumentów, podobieństwa, konflikty
 *   public/knowledge/docs/<id>.json  – fragmenty tekstu z numerem strony i sekcją
 *
 * Zasady:
 *  - metadane pochodzą wyłącznie z knowledge/registry.json (kuratorowane; null = brak informacji),
 *  - usuwamy dane kontaktowe (e-mail, telefon, numer rachunku, PESEL) – nie są potrzebne do wyszukiwania,
 *  - oryginalnych plików nie kopiujemy; nic nie jest usuwane – duplikaty i wersje są tylko oznaczane.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const SRC = process.env.KB_SOURCE_DIR
if (!SRC || !fs.existsSync(SRC)) {
  console.error('Ustaw KB_SOURCE_DIR na katalog z dokumentami źródłowymi.')
  process.exit(1)
}
const registry = JSON.parse(fs.readFileSync(path.join(root, 'knowledge/registry.json'), 'utf8'))
const OUT = path.join(root, 'public/knowledge')
fs.mkdirSync(path.join(OUT, 'docs'), { recursive: true })
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-'))

const files = fs.readdirSync(SRC)

// ---------- Ekstrakcja ----------

function extract(file) {
  const full = path.join(SRC, file)
  const ext = path.extname(file).toLowerCase()
  if (ext === '.pdf') {
    const txt = execFileSync('pdftotext', [full, '-'], { maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8')
    return { paged: true, pages: txt.split('\f') }
  }
  execFileSync('soffice', ['--headless', '--convert-to', 'txt:Text (encoded):UTF8', '--outdir', tmp, full], { stdio: 'ignore' })
  const out = path.join(tmp, path.basename(file, ext) + '.txt')
  return { paged: false, pages: [fs.readFileSync(out, 'utf8').replace(/^﻿/, '')] }
}

// ---------- Ochrona danych ----------

const REDACTIONS = [
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[e-mail usunięty]'],
  [/\b(?:PL)?\d{2}[ ]?(?:\d{4}[ ]?){6}\b/g, '[nr rachunku usunięty]'],
  [/\b\d{11}\b/g, '[nr usunięty]'],
  [/(?:\+\s?48[\s-]?)?\(?\b\d{2,3}\)?[\s-]\d{2,3}[\s-]\d{2,3}(?:[\s-]\d{2,3})?\b/g, (m, off, str) => (m.replace(/\D/g, '').length < 9 || /^\s?(,\d{2}|zł|PLN|EUR|tys)/.test(str.slice(off + m.length, off + m.length + 5)) ? m : '[telefon usunięty]')],
]
function redact(s) {
  let out = s
  for (const [re, rep] of REDACTIONS) out = out.replace(re, rep)
  return out
}

// ---------- Porządkowanie i podział ----------

const clean = (s) => s
  .replace(/\r/g, '')
  .replace(/[ \t]+/g, ' ')
  .replace(/Te\s+m\s+pl\s?a\s+te\s+fo\s?r?\s+in\s+fo\s?r?m\s+at\s?io\s+n\s+on\s+ly/g, '')
  .replace(/\n{3,}/g, '\n\n')
  .trim()

const HEADING = /^(?:(?:[IVX]+|\d+(?:\.\d+)*)[.)]\s+[A-ZĄĆĘŁŃÓŚŹŻ][^,;]{2,70}|PART [A-D]\b.{0,80}|Część [A-Z0-9]\b.{0,80}|[A-ZĄĆĘŁŃÓŚŹŻ][A-ZĄĆĘŁŃÓŚŹŻ0-9 ,.–\-()/]{6,90})$/

function detectHeading(text, prev) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  for (const l of lines.slice(0, 12)) {
    if (l.length < 6 || /^(Strona|Page)\b/i.test(l) || /^\d+\s*\/\s*\d+$/.test(l) || /Form ID|Deadline/.test(l)) continue
    if (HEADING.test(l) && !/\.\.\.\.|…/.test(l)) return l.replace(/\s+/g, ' ').slice(0, 100)
  }
  return prev
}

const MAX = 1600
const OVERLAP = 160
function split(text) {
  if (text.length <= MAX) return [text]
  const parts = []
  const paras = text.split(/\n(?=\S)/)
  let cur = ''
  for (const p of paras) {
    if ((cur + '\n' + p).length > MAX && cur) {
      parts.push(cur)
      cur = cur.slice(-OVERLAP).replace(/^\S*\s/, '') + '\n' + p
    } else cur = cur ? cur + '\n' + p : p
    while (cur.length > MAX * 1.5) {
      const cut = cur.lastIndexOf('. ', MAX) > MAX / 2 ? cur.lastIndexOf('. ', MAX) + 1 : MAX
      parts.push(cur.slice(0, cut))
      cur = cur.slice(Math.max(0, cut - OVERLAP))
    }
  }
  if (cur.trim()) parts.push(cur)
  return parts
}

// ---------- Podobieństwo (duplikaty / wersje) ----------

function shingles(text) {
  const w = text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((x) => x.length > 2)
  const set = new Set()
  for (let i = 0; i + 4 < w.length; i++) set.add(w.slice(i, i + 5).join(' '))
  return set
}
function containment(a, b) {
  if (!a.size || !b.size) return 0
  let inter = 0
  const [small, big] = a.size < b.size ? [a, b] : [b, a]
  for (const x of small) if (big.has(x)) inter++
  return inter / small.size
}

// ---------- Budowa ----------

const manifestDocs = []
const sh = {}
for (const meta of registry.documents) {
  const file = files.find((f) => f.startsWith(meta.file))
  if (!file) {
    console.warn(`Brak pliku dla ${meta.id} (${meta.file}) – pomijam`)
    continue
  }
  const { paged, pages } = extract(file)
  const chunks = []
  let section = null
  let fullText = ''
  // nagłówki/stopki powtarzane na większości stron (np. „Call 2027 – Round 1 … Form ID”) zaburzają wyszukiwanie
  const lineCount = new Map()
  if (paged && pages.length >= 4) for (const pg of pages) for (const l of new Set(pg.split('\n').map((x) => x.trim()).filter((x) => x.length > 8))) lineCount.set(l, (lineCount.get(l) ?? 0) + 1)
  const boiler = new Set([...lineCount].filter(([, n]) => n >= pages.length * 0.4).map(([l]) => l))
  pages.forEach((raw, i) => {
    // pierwsza strona zachowuje nagłówek (np. termin i identyfikator formularza)
    const text = redact(clean(i === 0 ? raw : raw.split('\n').filter((l) => !boiler.has(l.trim())).join('\n')))
    if (!text) return
    fullText += text + '\n'
    section = detectHeading(text, section)
    split(text).forEach((part, j) => {
      chunks.push({ id: `${meta.id}#${paged ? `p${i + 1}` : 's'}${paged ? (j ? `-${j + 1}` : '') : j + 1}`, page: paged ? i + 1 : null, section, text: part.trim() })
    })
  })
  // dla dokumentów bez stron: sekcje wykrywamy per fragment
  if (!paged) {
    let s = null
    for (const c of chunks) { s = detectHeading(c.text, s); c.section = s }
  }
  sh[meta.id] = shingles(fullText)
  const { file: _f, ...rest } = meta
  manifestDocs.push({ ...rest, originalFile: file.replace(/^[0-9a-f]{8}-/, ''), format: path.extname(file).slice(1).toLowerCase(), pages: paged ? pages.filter((p) => p.trim()).length : null, chunks: chunks.length, chars: fullText.length })
  fs.writeFileSync(path.join(OUT, 'docs', `${meta.id}.json`), JSON.stringify({ id: meta.id, chunks }))
  console.log(`${meta.id}: ${chunks.length} fragmentów`)
}

const similar = []
const ids = Object.keys(sh)
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const c = containment(sh[ids[i]], sh[ids[j]])
  if (c >= 0.4) similar.push({ a: ids[i], b: ids[j], containment: Math.round(c * 100) / 100 })
}
similar.sort((x, y) => y.containment - x.containment)

const manifest = { builtAt: new Date().toISOString().slice(0, 10), documents: manifestDocs, similar, conflicts: registry.conflicts }
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1))
fs.rmSync(tmp, { recursive: true, force: true })
console.log(`Gotowe: ${manifestDocs.length} dokumentów, ${similar.length} par podobnych.`)
