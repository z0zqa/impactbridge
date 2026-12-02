/**
 * POST /api/forms/parse – odczyt struktury wgranego wzoru formularza.
 * Body: { name: string, data: base64 }. Plik nie jest zapisywany na serwerze.
 * Kolejność: model AI (gdy dostępny; każde pole z cytatem sprawdzanym w tekście) → reguły (parse.mjs).
 * Wynik zawsze trafia do podglądu, w którym użytkownik zatwierdza pola.
 */
import { extractText } from './extract.mjs'
import { parseFormStructure } from './parse.mjs'
import { logEvent, markSuccess } from '../live/diagnostics.mjs'
import { rateLimit } from '../live/routes.mjs'
import { clientIp } from '../http.mjs'

const MAX_FILE = 15 * 1024 * 1024

function readJson(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(Object.assign(new Error('Plik jest za duży (maks. 15 MB).'), { status: 413 })); req.destroy() } else chunks.push(c) })
    req.on('end', () => {
      let v
      try { v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') } catch { return reject(Object.assign(new Error('Nieprawidłowe zapytanie.'), { status: 400 })) }
      if (!v || typeof v !== 'object' || Array.isArray(v)) return reject(Object.assign(new Error('Nieprawidłowe zapytanie.'), { status: 400 }))
      resolve(v)
    })
    req.on('error', reject)
  })
}

export async function handleForms(req, res, url, { ai, send }) {
  if (url.pathname === '/api/documents/text') return documentText(req, res, send)
  if (url.pathname !== '/api/forms/parse') return false
  if (req.method !== 'POST') { send(res, 405, { error: 'Użyj metody POST.' }); return true }
  // odczyt pliku (i ewentualnie model AI) jest kosztowny – limit na adres
  if (!rateLimit(`fp:${clientIp(req)}`, 12, 10 * 60_000)) { send(res, 429, { error: 'Zbyt wiele wgranych plików – spróbuj za kilka minut.' }); return true }
  const body = await readJson(req, Math.ceil(MAX_FILE * 1.4))
  const name = String(body.name ?? 'formularz').slice(0, 200)
  if (typeof body.data !== 'string' || !body.data) { send(res, 400, { error: 'Brak pliku.' }); return true }
  const buf = Buffer.from(body.data, 'base64')
  if (buf.length > MAX_FILE) { send(res, 413, { error: 'Plik jest za duży (maks. 15 MB).' }); return true }
  if (buf.length < 64) { send(res, 400, { error: 'Plik jest pusty lub uszkodzony.' }); return true }
  const ex = await extractText(buf, name)
  if (ex.error) { send(res, 422, { error: ex.error }); return true }
  const rules = parseFormStructure(ex.text, { filename: name })
  let form = rules, method = 'reguly'
  const warnings = [...rules.warnings]
  if (ai) {
    try {
      // tekst bez znaczników struktury; model widzi dokument jako niezaufane dane
      const plain = ex.text.replace(/^[§№¦] /gm, '')
      const out = await ai.readForm({ url: `plik:${name}`, title: name, text: plain })
      const n = out.sections.reduce((a, s) => a + s.fields.length, 0)
      if (n >= 2) { form = { ...out, warnings: [] }; method = 'ai'; markSuccess('ai') }
      else warnings.push('Odczyt przez asystenta nie dał wiarygodnego wyniku – pokazujemy odczyt na podstawie układu dokumentu.')
    } catch (e) { logEvent('formularz', 'error', `Odczyt wzoru przez AI: ${e.message}`); warnings.push('Asystent był chwilowo niedostępny – pokazujemy odczyt na podstawie układu dokumentu.') }
  }
  send(res, 200, {
    form: { form_title: form.form_title, language: form.language, sections: form.sections },
    method, warnings: method === 'ai' ? warnings.filter((w) => !rules.warnings.includes(w)) : warnings,
    stats: { kind: ex.kind, chars: ex.text.length, fields: form.sections.reduce((a, s) => a + s.fields.length, 0) },
  })
  return true
}

/**
 * POST /api/documents/text – tekst dokumentu organizacji (PDF z warstwą tekstową, DOCX, ODT) do podpowiedzi numerów w profilu.
 * Plik nie jest zapisywany; rozpoznanie numerów odbywa się w przeglądarce, a użytkownik zatwierdza każdą propozycję.
 */
async function documentText(req, res, send) {
  if (req.method !== 'POST') { send(res, 405, { error: 'Użyj metody POST.' }); return true }
  if (!rateLimit(`dt:${clientIp(req)}`, 20, 10 * 60_000)) { send(res, 429, { error: 'Zbyt wiele plików – spróbuj za kilka minut.' }); return true }
  const body = await readJson(req, Math.ceil(MAX_FILE * 1.4))
  if (typeof body.data !== 'string' || !body.data) { send(res, 400, { error: 'Brak pliku.' }); return true }
  const buf = Buffer.from(body.data, 'base64')
  if (buf.length > MAX_FILE) { send(res, 413, { error: 'Plik jest za duży (maks. 15 MB).' }); return true }
  const ex = await extractText(buf, String(body.name ?? 'dokument').slice(0, 200))
  if (ex.error) { send(res, 422, { error: ex.error }); return true }
  send(res, 200, { text: ex.text.slice(0, 200_000), kind: ex.kind })
  return true
}
