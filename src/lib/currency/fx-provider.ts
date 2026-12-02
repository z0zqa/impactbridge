/**
 * Pobieranie kursów EBC z serwera ImpactBridge (/api/fx). Oddzielone od obliczeń (conversion.ts).
 * Pamięć podręczna w przeglądarce: najnowsza tabela – 1 h, historyczne – na czas sesji (kursy historyczne się nie zmieniają).
 * Brak kursów → null (interfejs pokazuje ostrzeżenie; nigdy nie podstawiamy kursu wpisanego na stałe).
 */
import type { RateTable } from './conversion'

const BASE = ((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')
const cache = new Map<string, { at: number; value: Promise<RateTable | null> }>()

export function fetchRates(date: string | null = null, fetchImpl: typeof fetch = fetch): Promise<RateTable | null> {
  const key = date ?? 'latest'
  const hit = cache.get(key)
  if (hit && (date || Date.now() - hit.at < 3600e3)) return hit.value
  const value = fetchImpl(`${BASE}/fx${date ? `?date=${encodeURIComponent(date)}` : ''}`, { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => (j && j.rates && j.date ? (j as RateTable) : null))
    .catch(() => null)
  cache.set(key, { at: Date.now(), value })
  // nieudane pobranie nie zostaje w pamięci – kolejna próba zapyta serwer ponownie
  value.then((v) => { if (!v) cache.delete(key) })
  return value
}

export const clearRatesCache = () => cache.clear()
