/**
 * KURSY REFERENCYJNE EBC (Europejski Bank Centralny) – domyślne źródło kursów walut w ImpactBridge.
 *
 * Źródło: pliki eurofxref publikowane przez EBC (dzienne i historyczne, ok. 16:00 CET w dni robocze TARGET):
 *  - https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml     – ostatni dzień roboczy,
 *  - https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml  – ostatnie 90 dni,
 *  - https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml      – pełna historia od 1999 r. (pobierana tylko dla starszych dat).
 * Kursy = jednostki waluty za 1 EUR. Kursy NIE są wpisane na stałe – zawsze pochodzą z pobranego pliku.
 *
 * Daty bez publikacji (weekend, święto TARGET) → kurs z ostatniego dnia roboczego PRZED tą datą, najwyżej 7 dni wstecz;
 * w odpowiedzi zawsze podajemy faktyczną datę kursu. Brak kursu → null (bez zastępowania starszym kursem po cichu).
 */
const SOURCE = 'Europejski Bank Centralny – kursy referencyjne euro (eurofxref)'
const URLS = {
  daily: 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml',
  hist90: 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml',
  hist: 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist.xml',
}
const MAX_LOOKBACK_DAYS = 7

/** Parsowanie pliku eurofxref (XML gesmes): { 'YYYY-MM-DD': { USD: 1.08, PLN: 4.25, … } }. */
export function parseEurofxref(xml) {
  const out = {}
  const dayRe = /<Cube\s+time=['"](\d{4}-\d{2}-\d{2})['"]\s*>([\s\S]*?)<\/Cube>/g
  let m
  while ((m = dayRe.exec(xml))) {
    const rates = {}
    for (const r of m[2].matchAll(/<Cube\s+currency=['"]([A-Z]{3})['"]\s+rate=['"]([0-9.]+)['"]\s*\/>/g)) {
      const v = Number(r[2])
      if (Number.isFinite(v) && v > 0) rates[r[1]] = v
    }
    if (Object.keys(rates).length) out[m[1]] = rates
  }
  return out
}

const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }

/** Kurs na dzień `date` (lub ostatni dzień roboczy przed nim, max 7 dni). Zwraca tabelę albo null. */
export function pickRates(series, date) {
  for (let i = 0; i <= MAX_LOOKBACK_DAYS; i++) {
    const d = addDays(date, -i)
    if (series[d]) return { base: 'EUR', date: d, requestedDate: date, rates: series[d], source: SOURCE, url: URLS.daily }
  }
  return null
}

export function createEcbProvider({ fetchImpl = fetch, now = () => new Date(), ttlMs = 6 * 3600e3 } = {}) {
  const cache = new Map() // klucz pliku → { at, series }
  async function load(kind) {
    const hit = cache.get(kind)
    if (hit && now().getTime() - hit.at < ttlMs) return hit.series
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000)
    try {
      const res = await fetchImpl(URLS[kind], { signal: ctl.signal, headers: { Accept: 'application/xml,text/xml' } })
      if (!res.ok) throw new Error(`EBC: HTTP ${res.status}`)
      const series = parseEurofxref(await res.text())
      if (!Object.keys(series).length) throw new Error('EBC: pusty plik kursów')
      cache.set(kind, { at: now().getTime(), series })
      return series
    } finally { clearTimeout(t) }
  }
  return {
    id: 'ecb', source: SOURCE,
    /** Tabela kursów na datę (YYYY-MM-DD) albo najnowsza; null, gdy kursu nie ma. Błędy sieci → wyjątek (obsługuje trasa). */
    async rates(date = null) {
      const today = now().toISOString().slice(0, 10)
      if (!date || date >= today) {
        const s = await load('daily')
        const latest = Object.keys(s).sort().pop()
        return latest && (!date || latest <= date) ? { base: 'EUR', date: latest, requestedDate: date ?? latest, rates: s[latest], source: SOURCE, url: URLS.daily } : null
      }
      const ageDays = (Date.parse(today) - Date.parse(date)) / 864e5
      const series = await load(ageDays <= 85 ? 'hist90' : 'hist')
      return pickRates(series, date)
    },
  }
}
