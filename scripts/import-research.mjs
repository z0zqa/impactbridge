/**
 * Import researchu (reports/EU NGO funding 27 countries.csv) do katalogu źródeł wyszukiwarki.
 * Wynik: server/live/national-research.json – dołączany do katalogu krajowego (national.mjs), bez wpisów,
 * które katalog już ma (ta sama domena). Polska ma osobny, ręcznie sprawdzony katalog – pomijamy ją.
 *
 * Zasady:
 *  - agregatory i portale → kategoria „aggregator” (trop do znalezienia naboru, nie źródło oficjalne),
 *  - wspólne portale (np. gov.ie, kilka programów na jednej domenie) → domena ze ścieżką (np. „gov.ie/en/service/x”),
 *    żeby cała domena nie była przypisana jednemu grantodawcy,
 *  - status weryfikacji z researchu zostaje w polu `research`; `verified: null` jak w reszcie katalogu.
 * Uruchomienie: node scripts/import-research.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { SOURCES } from '../server/live/registry.mjs'
import { interpret } from '../server/live/queries.mjs'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const CSV = path.join(ROOT, 'reports/EU NGO funding 27 countries.csv')
const OUT = path.join(ROOT, 'server/live/national-research.json')

/** Prosty parser CSV (cudzysłowy, przecinki i nowe wiersze w polach). */
function parseCsv(text) {
  const rows = []; let row = [], f = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++ } else if (c === '"') q = false; else f += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(f); f = '' }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = '' }
    else if (c !== '\r') f += c
  }
  if (f || row.length) { row.push(f); rows.push(row) }
  const [head, ...rest] = rows
  return rest.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])))
}

const CODES = { Austria: 'AT', Belgium: 'BE', Bulgaria: 'BG', Croatia: 'HR', Cyprus: 'CY', Czechia: 'CZ', Denmark: 'DK', Estonia: 'EE', Finland: 'FI', France: 'FR', Germany: 'DE', Greece: 'GR', Hungary: 'HU', Ireland: 'IE', Italy: 'IT', Latvia: 'LV', Lithuania: 'LT', Luxembourg: 'LU', Malta: 'MT', Netherlands: 'NL', Poland: 'PL', Portugal: 'PT', Romania: 'RO', Slovakia: 'SK', Slovenia: 'SI', Spain: 'ES', Sweden: 'SE', 'EU-wide / cross-border': 'EU' }
const url = (u) => { try { return /^https?:\/\//.test(u) ? new URL(u) : null } catch { return null } }
const host = (u) => url(u)?.hostname.toLowerCase().replace(/^www\./, '') ?? null
// katalog bez wcześniej zaimportowanego researchu (import można powtarzać)
const known = (h, p) => SOURCES.filter((s) => !s.research).some((s) => s.domains.some((d) => (d.includes('/') ? `${h}${p}`.includes(d) : h === d || h.endsWith(`.${d}`) || d.endsWith(`.${h}`))))

/** Kraje UE z kolumny „Geographic scope” (np. „GR, CY”, „Nordic + Baltic”); brak listy = wszystkie kraje UE. */
const EU27 = Object.values(CODES).filter((c) => c !== 'EU')
function countriesOf(scope = '') {
  const set = new Set((scope.match(/\b[A-Z]{2}\b/g) ?? []).filter((c) => EU27.includes(c)))
  if (/nordic/i.test(scope)) ['DK', 'FI', 'SE'].forEach((c) => set.add(c))
  if (/baltic/i.test(scope)) ['EE', 'LV', 'LT'].forEach((c) => set.add(c))
  if (/CBSS/.test(scope)) ['DK', 'DE', 'EE', 'FI', 'LV', 'LT', 'PL', 'SE'].forEach((c) => set.add(c))
  if (/CEI/.test(scope)) ['BG', 'HR', 'CZ', 'HU', 'IT', 'PL', 'RO', 'SK', 'SI'].forEach((c) => set.add(c))
  if (/\bV4\b|visegrad/i.test(scope)) ['CZ', 'HU', 'PL', 'SK'].forEach((c) => set.add(c))
  return set.size ? [...set].sort() : undefined
}

const typeOf = (cat) => (/^aggregator/i.test(cat) ? 'aggregator' : /^EU|EU programme|Intermediary re-granting \(EU/i.test(cat) ? 'ue' : /EEA|Norway|Intergovernmental/i.test(cat) ? 'zagraniczna' : /private|corporate|community foundation|banking/i.test(cat) ? 'prywatna' : 'publiczna')
const CATEGORY = { ue: 'eu', zagraniczna: 'foreign', prywatna: 'private', publiczna: 'national_public', aggregator: 'aggregator' }

const rows = parseCsv(fs.readFileSync(CSV, 'utf8'))
// wynik scripts/check-research-urls.mjs (jeśli jest): martwe adresy wypadają, działające dostają datę weryfikacji
const CHECK_FILE = path.join(ROOT, 'reports/research-url-check.json')
const CHECK = fs.existsSync(CHECK_FILE) ? JSON.parse(fs.readFileSync(CHECK_FILE, 'utf8')) : null
const checkOf = (u) => CHECK?.urls.find((x) => x.url === u)?.result ?? null
// hosty używane przez kilka wpisów = wspólne portale (rząd, ministerstwo) – przypisujemy ścieżkę, nie całą domenę
const hostCount = {}
for (const r of rows) for (const h of new Set([host(r['Official website URL']), host(r['Direct funding/calls URL'])].filter(Boolean))) hostCount[h] = (hostCount[h] ?? 0) + 1

// domeny agregatorów: wpis grantodawcy podany tylko adresem agregatora nie ma oficjalnej strony – pomijamy go
const AGG_HOSTS = new Set(rows.filter((r) => /^aggregator/i.test(r.Category)).map((r) => host(r['Official website URL']) ?? host(r['Direct funding/calls URL'])).filter(Boolean))
const out = []
const seen = new Set()
let skippedKnown = 0, skippedPl = 0, skippedNoUrl = 0, skippedAggOnly = 0, skippedDead = 0
for (const r of rows) {
  const country = CODES[r.Country]
  if (!country) continue
  if (country === 'PL') { skippedPl++; continue }
  const main = url(r['Official website URL']) ?? url(r['Direct funding/calls URL'])
  if (!main) { skippedNoUrl++; continue }
  const checks = [checkOf(r['Official website URL']), checkOf(r['Direct funding/calls URL'])].filter(Boolean)
  // oba adresy nie istnieją (404/410) – wpis nieaktualny
  if (checks.length && checks.every((c) => c === 'nie_istnieje')) { skippedDead++; continue }
  const ok = checks.includes('ok')
  const h = main.hostname.toLowerCase().replace(/^www\./, '')
  if (AGG_HOSTS.has(h) && !/^aggregator/i.test(r.Category)) { skippedAggOnly++; continue }
  if (known(h, main.pathname)) { skippedKnown++; continue }
  const shared = hostCount[h] > 1 || /^(gov|gouv|bund|regione|gobierno|gob|gv|valtioneuvosto|government)\b|\.gov\.[a-z]{2}$|^gov\.[a-z]{2}$/.test(h)
  const seg = main.pathname.split('/').filter(Boolean).slice(0, 2).join('/')
  const domain = shared && seg ? `${h}/${seg}` : h
  const type = typeOf(r.Category)
  // agregator (portal z ogłoszeniami wielu grantodawców) – jeden wpis na domenę, niezależnie od kraju
  if (seen.has(domain) || (type === 'aggregator' && seen.has(`agg:${h}`))) continue
  seen.add(domain); if (type === 'aggregator') seen.add(`agg:${h}`)
  const direct = url(r['Direct funding/calls URL'])
  // adres wpisu musi należeć do jego domeny (ze ścieżką) – inaczej rozpoznanie strony wskazałoby inny wpis
  const inDomain = (u) => u && `${u.hostname.toLowerCase().replace(/^www\./, '')}${u.pathname}`.includes(domain)
  const callsUrl = inDomain(direct) ? direct.href : main.href
  const themes = interpret({ text: `${r['Thematic areas']} ${r.Description}` }).concepts.map((c) => c.id).slice(0, 6)
  out.push({
    id: `${country.toLowerCase()}-r-${domain.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)}`,
    name: r.Name, type: type === 'aggregator' ? undefined : type, ...(country === 'EU' && countriesOf(r['Geographic scope']) ? { countries: countriesOf(r['Geographic scope']) } : {}), category: CATEGORY[type], country, domains: [domain], searchDomain: h,
    url: callsUrl, kind: 'search', official: type !== 'aggregator', reliability: /^Search-verified \(official/.test(r.Verification_status) ? 1 : 2,
    themes, tags: [], applicants: r['Eligible applicants'], informal: r['Informal groups eligible'], note: r.Description,
    amounts: r['Typical amounts'] || null, language: r['Application language'] || null,
    verified: ok ? { at: CHECK.checked.slice(0, 10), how: 'http' } : null, blocksBots: checks.includes('blokuje_boty') && !ok, lang: 'en', research: { status: r.Verification_status, checked: (r['Verification date and method'] ?? '').slice(0, 10) || null },
  })
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n')
const byC = {}; for (const o of out) byC[o.country] = (byC[o.country] ?? 0) + 1
console.log(`Zaimportowano ${out.length} źródeł (pominięte: ${skippedKnown} już w katalogu, ${skippedPl} Polska – osobny katalog, ${skippedNoUrl} bez adresu, ${skippedAggOnly} tylko z adresem agregatora, ${skippedDead} z martwymi adresami).`)
console.log(`Zweryfikowane (HTTP 200): ${out.filter((o) => o.verified).length}, blokują automatyczne pobieranie: ${out.filter((o) => o.blocksBots).length}.`)
console.log(Object.entries(byC).sort().map(([c, n]) => `${c}:${n}`).join(' '))
