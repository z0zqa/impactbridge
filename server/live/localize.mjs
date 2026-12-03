/**
 * TŁUMACZENIE REKORDÓW NABORÓW NA WYJŚCIU Z API
 * Serwer zapisuje w bazie teksty generowane przez siebie po polsku (powód statusu, nazwa programu UE, instytucja,
 * sposób składania, wkład własny, rozstrzygnięcie rozbieżności, alerty). Baza jest wspólna dla wszystkich języków,
 * więc tłumaczymy dopiero odpowiedź dla interfejsu angielskiego (nagłówek X-IB-Lang: en).
 * Cytaty ze źródeł (field_evidence, sources) zostają w oryginale – to dowody.
 */

import { SOURCES } from './registry.mjs'

const MONTHS_PL = { stycznia: 1, lutego: 2, marca: 3, kwietnia: 4, maja: 5, czerwca: 6, lipca: 7, sierpnia: 8, września: 9, października: 10, listopada: 11, grudnia: 12 }
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Daty zapisane po polsku („3 kwietnia 2026 23:59”, „03.04.2026, 23:59”) → „3 April 2026, 23:59”. */
export function datesToEn(t) {
  return String(t)
    .replace(new RegExp(`(\\d{1,2}) (${Object.keys(MONTHS_PL).join('|')}) (\\d{4})(?:,? (?:o )?(\\d{1,2}:\\d{2}))?`, 'g'), (_, d, m, y, hm) => `${Number(d)} ${MONTHS_EN[MONTHS_PL[m] - 1]} ${y}${hm ? `, ${hm}` : ''}`)
    .replace(/\b(\d{2})\.(\d{2})\.(\d{4})(?:,? (\d{1,2}:\d{2}))?/g, (_, d, m, y, hm) => (Number(m) >= 1 && Number(m) <= 12 ? `${Number(d)} ${MONTHS_EN[Number(m) - 1]} ${y}${hm ? `, ${hm}` : ''}` : _))
}

const REASONS = [
  [/Nabór znaleziono wyłącznie w źródle pośrednim \(agregator\) – brak potwierdzenia u grantodawcy\./g, 'Found only in an intermediary source (aggregator) – not confirmed by the funder.'],
  [/Oficjalne źródło informuje o unieważnieniu lub odwołaniu naboru\./g, 'The official source reports that the call has been cancelled.'],
  [/Termin składania \((.+?), czas warszawski\) już minął\./g, 'The submission deadline ($1, Warsaw time) has passed.'],
  [/Nabór rozpocznie się (.+?); termin: (.+?)\./g, 'The call opens on $1; deadline: $2.'],
  [/Oficjalne źródło podaje termin składania (.+?) \(nabór od (.+?)\)\./g, 'The official source gives the submission deadline $1 (call open from $2).'],
  [/Oficjalne źródło podaje termin składania (.+?)\./g, 'The official source gives the submission deadline $1.'],
  [/Oficjalne źródło informuje o zakończeniu naboru\./g, 'The official source says the call has ended.'],
  [/Nabór zapowiedziany od (.+?); termin zakończenia nie jest znany\./g, 'Call announced from $1; the closing date is not known.'],
  [/Oficjalna strona istnieje, ale nie znaleziono terminu naboru – nie uznajemy go za otwarty\./g, 'The official page exists, but no deadline was found – we do not treat the call as open.'],
  [/Status w oficjalnym API portalu: (\w+)\./g, 'Status in the portal’s official API: $1.'],
]

const PROGRAMMES_EN = {
  'Europejski Korpus Solidarności': 'European Solidarity Corps', 'CERV – Obywatele, Równość, Prawa i Wartości': 'CERV – Citizens, Equality, Rights and Values',
  'Kreatywna Europa': 'Creative Europe', 'Horyzont Europa': 'Horizon Europe', 'Cyfrowa Europa': 'Digital Europe', 'Program jednolitego rynku': 'Single Market Programme',
  Sprawiedliwość: 'Justice', EFMRA: 'EMFAF', 'Program UE (Funding & Tenders)': 'EU programme (Funding & Tenders)',
}

const FIXED = {
  'Komisja Europejska / agencja wykonawcza': 'European Commission / executive agency',
  'Elektronicznie przez Funding & Tenders Portal (konto EU Login).': 'Online via the Funding & Tenders Portal (EU Login account).',
  'Zgodnie z ogłoszeniem organizatora naboru kaskadowego (szczegóły na stronie naboru w Funding & Tenders Portal).': 'As set out in the cascade call organiser’s announcement (details on the call page in the Funding & Tenders Portal).',
  'nie jest wymagany': 'not required',
  'wymagany lub dopuszczalny – patrz dowód': 'required or allowed – see the evidence',
  'Przyjęto wartość ze strony naboru grantodawcy (źródło oficjalne).': 'The value from the funder’s call page (official source) was used.',
  'Brak źródła oficjalnego – wartość niezweryfikowana.': 'No official source – the value is unverified.',
  'Przyjęto wartość ze źródła oficjalnego; agregator podaje inną datę.': 'The value from the official source was used; an aggregator gives a different date.',
  'Nie udało się odświeżyć źródła – dane mogą być nieaktualne. Sprawdź nabór na stronie grantodawcy.': 'The source could not be refreshed – the data may be out of date. Check the call on the funder’s website.',
}

const FIELDS_EN = { 'termin składania wniosków': 'submission deadline', 'data otwarcia naboru': 'call opening date', 'status naboru': 'call status', 'minimalna kwota dotacji': 'minimum grant', 'maksymalna kwota dotacji': 'maximum grant', 'uprawnieni wnioskodawcy': 'eligible applicants', 'opis naboru': 'call description' }
const STATUS_EN = { otwarty: 'open', zapowiedziany: 'upcoming', zamknięty: 'closed', anulowany: 'cancelled', niezweryfikowany: 'unverified', 'brak danych': 'no data' }

/** Powód statusu (może łączyć kilka zdań) → angielski. */
export function reasonToEn(text) {
  if (!text) return text
  let s = String(text)
  for (const [re, to] of REASONS) s = s.replace(re, to)
  return datesToEn(s)
}

/** Komunikat alertu („„X” – zmiana: termin składania wniosków (było: …, jest: …).”) → angielski. */
export function alertToEn(msg) {
  if (!msg) return msg
  if (FIXED[msg]) return FIXED[msg]
  const m = String(msg).match(/^„(.*)” – zmiana: (.+?) \(było: (.*), jest: (.*)\)\.$/)
  if (!m) return datesToEn(msg)
  // kwoty („10 000 zł”, „10 000 EUR”; separator tysięcy to zwykle twarda spacja) → „PLN 10,000”
  const amount = (cur) => (_, n) => `${cur} ${Number(n.replace(/\D/g, '')).toLocaleString('en-GB')}`
  const val = (v) => datesToEn(STATUS_EN[v] ?? v).replace(/(\d[\d\s  ]*\d|\d) zł(?![\p{L}])/gu, amount('PLN')).replace(/(\d[\d\s  ]*\d|\d) EUR\b/g, amount('EUR'))
  return `“${m[1]}” – change: ${FIELDS_EN[m[2]] ?? m[2]} (was: ${val(m[3])}, now: ${val(m[4])}).`
}

const institutionToEn = (v) => {
  if (!v) return v
  if (FIXED[v]) return FIXED[v]
  // nazwa grantodawcy z katalogu źródeł, który ma wersję angielską (np. Międzynarodowy Fundusz Wyszehradzki)
  const reg = SOURCES.find((x) => x.en?.name && x.name.split(' (')[0] === v)
  if (reg) return reg.en.name.split(' (')[0]
  return String(v).replace(/^Beneficjent projektu UE/, 'EU project beneficiary').replace(/\(projekt ([^)]+)\)$/, '(project $1)')
}

/** Rekord naboru w odpowiedzi API dla danego języka (kopia – rekord w bazie bez zmian). */
export function localizeOpp(o, lang) {
  if (!o || lang !== 'en') return o
  const out = { ...o }
  out.status_reason = reasonToEn(o.status_reason)
  if (o.programme_name && PROGRAMMES_EN[o.programme_name]) out.programme_name = PROGRAMMES_EN[o.programme_name]
  out.institution = institutionToEn(o.institution)
  if (o.submission_method && FIXED[o.submission_method]) out.submission_method = FIXED[o.submission_method]
  if (o.own_contribution && FIXED[o.own_contribution]) out.own_contribution = FIXED[o.own_contribution]
  if (Array.isArray(o.conflicts)) out.conflicts = o.conflicts.map((c) => (c && FIXED[c.resolution] ? { ...c, resolution: FIXED[c.resolution] } : c))
  if (Array.isArray(o.alerts)) out.alerts = o.alerts.map((a) => ({ ...a, message: alertToEn(a.message) }))
  return out
}

/** Lista alertów (np. /api/saved). */
export const localizeAlerts = (alerts, lang) => (lang === 'en' && Array.isArray(alerts) ? alerts.map((a) => ({ ...a, message: alertToEn(a.message) })) : alerts)
