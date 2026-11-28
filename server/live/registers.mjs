/**
 * Weryfikacja danych rejestrowych organizacji w publicznych rejestrach (tylko numery identyfikacyjne – dane publiczne):
 *  1. Wykaz podatników VAT Ministerstwa Finansów (wl-api.mf.gov.pl) – nazwa, NIP, REGON, KRS, adres, status VAT,
 *  2. KRS – Otwarte API Ministerstwa Sprawiedliwości (api-krs.ms.gov.pl) – forma prawna, status OPP, adres,
 *  3. Wykaz OPP uprawnionych do 1,5% (NIW-CRSO, plik XLSX) – status organizacji pożytku publicznego.
 * Każdy wynik ma źródło, adres i czas sprawdzenia. Niedostępny rejestr = „nie sprawdzono”, nigdy „potwierdzono”.
 * Wyniki są buforowane w pamięci (24 h), bo rejestry mają limity zapytań.
 */
import { unzipEntry } from '../forms/extract.mjs'

const DAY = 24 * 3600e3
const cache = new Map()
const cached = async (key, fn, ttl = DAY) => {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < ttl) return hit.value
  const value = await fn()
  if (value?.status === 'ok' || value?.status === 'not_found') cache.set(key, { at: Date.now(), value })
  return value
}
const digits = (s) => String(s ?? '').replace(/\D/g, '')
const today = () => new Date().toISOString().slice(0, 10)

/** Suma kontrolna NIP – odrzucamy literówki, zanim zapytamy rejestr. */
export function validNip(nip) {
  const d = digits(nip)
  if (d.length !== 10) return false
  const w = [6, 5, 7, 2, 3, 4, 5, 6, 7]
  return w.reduce((a, x, i) => a + x * Number(d[i]), 0) % 11 === Number(d[9])
}
export const validKrs = (krs) => digits(krs).length === 10

async function getJson(fetchImpl, url) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 20000)
  try {
    const r = await fetchImpl(url, { headers: { Accept: 'application/json', 'User-Agent': 'ImpactBridge (weryfikacja danych rejestrowych)' }, signal: ctrl.signal })
    const type = r.headers.get('content-type') ?? ''
    if (!/json/i.test(type)) return { http: r.status, json: null, maintenance: /przerwa techniczna/i.test(await r.text().catch(() => '')) }
    return { http: r.status, json: await r.json() }
  } finally { clearTimeout(t) }
}

export async function checkVatList(nip, { fetchImpl = fetch } = {}) {
  const url = `https://wl-api.mf.gov.pl/api/search/nip/${digits(nip)}?date=${today()}`
  const base = { source: 'Wykaz podatników VAT (Ministerstwo Finansów)', url: `https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka`, checkedAt: new Date().toISOString() }
  try {
    const { http, json } = await getJson(fetchImpl, url)
    // odpowiedź inna niż JSON (np. strona ochrony przed botami) to brak odpowiedzi rejestru – nie „brak podmiotu”
    if (!json) return { ...base, status: 'unavailable', reason: `odpowiedź rejestru nie jest danymi (HTTP ${http})` }
    const s = json?.result?.subject
    if (http === 200 && s) return { ...base, status: 'ok', data: { name: s.name, nip: s.nip, regon: s.regon, krs: s.krs, address: s.residenceAddress ?? s.workingAddress, vatStatus: s.statusVat } }
    if ((http === 200 && json?.result && json.result.subject === null) || http === 400) return { ...base, status: 'not_found' }
    return { ...base, status: 'unavailable', reason: `HTTP ${http}` }
  } catch (e) { return { ...base, status: 'unavailable', reason: e.name === 'AbortError' ? 'timeout' : e.message } }
}

/** Szuka pierwszej wartości klucza w zagnieżdżonym JSON (struktura odpisu KRS jest głęboka i bywa zmieniana). */
const findKey = (o, key) => { if (!o || typeof o !== 'object') return undefined; if (key in o) return o[key]; for (const v of Object.values(o)) { const r = findKey(v, key); if (r !== undefined) return r } return undefined }

export async function checkKrs(krs, { fetchImpl = fetch } = {}) {
  const url = `https://api-krs.ms.gov.pl/api/krs/OdpisAktualny/${digits(krs)}?rejestr=S&format=json`
  const base = { source: 'Krajowy Rejestr Sądowy (Ministerstwo Sprawiedliwości)', url: `https://wyszukiwarka-krs.ms.gov.pl/`, checkedAt: new Date().toISOString() }
  try {
    const { http, json, maintenance } = await getJson(fetchImpl, url)
    if (maintenance) return { ...base, status: 'unavailable', reason: 'przerwa techniczna w rejestrze KRS' }
    if (http === 404) return { ...base, status: 'not_found' }
    if (http !== 200 || !json) return { ...base, status: 'unavailable', reason: `HTTP ${http}` }
    const adres = findKey(json, 'adres')
    return { ...base, status: 'ok', data: {
      name: findKey(json, 'nazwa') ?? null,
      legalForm: findKey(json, 'formaPrawna') ?? null,
      opp: findKey(json, 'czyPosiadaStatusOPP') ?? null,
      registeredAt: findKey(json, 'dataRejestracjiWKRS') ?? null,
      address: adres && typeof adres === 'object' ? [adres.ulica, adres.nrDomu, adres.kodPocztowy, adres.miejscowosc].filter(Boolean).join(' ') : null,
    } }
  } catch (e) { return { ...base, status: 'unavailable', reason: e.name === 'AbortError' ? 'timeout' : e.message } }
}

/** Wykaz OPP (NIW) – plik XLSX; szukamy wiersza z numerem KRS. */
export function findInOppXlsx(buf, krs) {
  const ss = unzipEntry(buf, 'xl/sharedStrings.xml')?.toString('utf8') ?? ''
  const sheet = unzipEntry(buf, 'xl/worksheets/sheet1.xml')?.toString('utf8') ?? ''
  const strings = [...ss.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"'))
  const title = strings.find((s) => /wykaz organizacji pożytku publicznego/i.test(s)) ?? null
  const updated = strings.find((s) => /zaktualizowany/i.test(s)) ?? null
  const k = digits(krs)
  for (const row of sheet.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells = [...row[1].matchAll(/<c ([^>]*)>(?:<v>([\s\S]*?)<\/v>)?/g)].map(([, attrs, v]) => (/t="s"/.test(attrs) && v != null ? strings[Number(v)] : v ?? ''))
    if (cells.some((c) => digits(c) === k && String(c).length >= 9)) return { found: true, row: cells, title, updated }
  }
  return { found: false, title, updated }
}

export async function checkOppList(krs, { fetchImpl = fetch } = {}) {
  const url = 'https://niw.gov.pl/opp/wykaz-opp/?export=XLSX&data_scope=all&catalog=232'
  const base = { source: 'Wykaz OPP uprawnionych do 1,5% podatku (NIW-CRSO)', url: 'https://niw.gov.pl/opp/wykaz-opp/', checkedAt: new Date().toISOString() }
  try {
    const file = await cached('opp-xlsx', async () => {
      const r = await fetchImpl(url, { headers: { 'User-Agent': 'ImpactBridge (weryfikacja danych rejestrowych)' } })
      if (!r.ok) return { status: 'unavailable', reason: `HTTP ${r.status}` }
      return { status: 'ok', buf: Buffer.from(await r.arrayBuffer()) }
    })
    if (file.status !== 'ok') return { ...base, status: 'unavailable', reason: file.reason }
    const hit = findInOppXlsx(file.buf, krs)
    const note = [hit.title?.replace(/\s+–\s+t\.j\..*$/, ''), hit.updated].filter(Boolean).join(' · ')
    return hit.found ? { ...base, status: 'ok', note, data: { opp: true, name: hit.row[3] ?? null, voivodeship: hit.row[4] ?? null, town: hit.row[7] ?? null } } : { ...base, status: 'not_found', note }
  } catch (e) { return { ...base, status: 'unavailable', reason: e.message } }
}

/** Łączny wynik: każde pole z listą źródeł, które je potwierdzają, i rozbieżności między rejestrami. */
export async function verifyOrganization({ nip, krs }, deps = {}) {
  const checks = []
  if (nip && validNip(nip)) checks.push(cached(`vat:${digits(nip)}`, () => checkVatList(nip, deps)))
  if (krs && validKrs(krs)) { checks.push(cached(`krs:${digits(krs)}`, () => checkKrs(krs, deps))); checks.push(checkOppList(krs, deps)) }
  const results = await Promise.all(checks)
  const fields = {}
  const confirm = (k, v, r) => { if (v == null || v === '') return; (fields[k] ??= []).push({ value: String(v), source: r.source, url: r.url, checkedAt: r.checkedAt }) }
  for (const r of results.filter((x) => x.status === 'ok')) {
    const d = r.data
    confirm('name', d.name, r); confirm('nip', d.nip, r); confirm('regon', d.regon, r); confirm('krs', d.krs, r)
    confirm('address', d.address, r); confirm('legalForm', d.legalForm, r); confirm('vatStatus', d.vatStatus, r)
    if (d.opp != null) confirm('opp', d.opp === true || d.opp === 'true' ? 'tak' : 'nie', r)
    confirm('town', d.town, r); confirm('voivodeship', d.voivodeship, r); confirm('registeredAt', d.registeredAt, r)
  }
  const conflicts = Object.entries(fields).filter(([k, v]) => !['address', 'name'].includes(k) && new Set(v.map((x) => digits(x.value) || x.value.toLowerCase())).size > 1).map(([k]) => k)
  if (fields.krs && krs && fields.krs.some((x) => digits(x.value) !== digits(krs))) conflicts.push('krs')
  if (fields.nip && nip && fields.nip.some((x) => digits(x.value) !== digits(nip))) conflicts.push('nip')
  return {
    input: { nip: nip ? digits(nip) : null, krs: krs ? digits(krs) : null },
    invalid: [nip && !validNip(nip) ? 'nip' : null, krs && !validKrs(krs) ? 'krs' : null].filter(Boolean),
    sources: results.map(({ data, ...r }) => r),
    fields, conflicts: [...new Set(conflicts)],
  }
}

