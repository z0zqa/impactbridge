/** Formatowanie kwot: waluta zawsze jawna, locale interfejsu; szacunki oznaczone „≈”. */
import { locale as uiLocale } from '@/lib/edition'
import { isCurrency } from './currency-config'

const cache = new Map<string, Intl.NumberFormat>()
function nf(loc: string, currency: string, decimals: number) {
  const key = `${loc}|${currency}|${decimals}`
  if (!cache.has(key)) cache.set(key, new Intl.NumberFormat(loc, { style: 'currency', currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals }))
  return cache.get(key)!
}

/** Kwota w podanej walucie; nieznana waluta → liczba + kod (bez zgadywania symbolu). */
export function formatMoney(amount: number | null | undefined, currency: string | null | undefined, opts: { decimals?: number; locale?: string } = {}): string {
  if (amount == null || !Number.isFinite(amount)) return '—'
  const loc = opts.locale ?? uiLocale()
  const decimals = opts.decimals ?? 0
  if (!currency || !isCurrency(currency)) {
    const n = new Intl.NumberFormat(loc, { maximumFractionDigits: decimals }).format(amount)
    return currency ? `${n} ${currency}` : n
  }
  return nf(loc, currency, decimals).format(amount)
}

/** Szacunkowy równoważnik (np. „≈ 13 405 €”) – nigdy nie wygląda jak oficjalna kwota naboru. */
export const formatEstimate = (amount: number | null | undefined, currency: string, opts: { decimals?: number; locale?: string } = {}) => (amount == null ? '—' : `≈ ${formatMoney(amount, currency, opts)}`)

export function formatRange(min: number | null, max: number | null, currency: string | null, opts: { estimate?: boolean; locale?: string } = {}) {
  const f = (n: number) => (opts.estimate ? formatEstimate : formatMoney)(n, currency ?? '', { locale: opts.locale })
  if (min == null && max == null) return '—'
  if (min != null && max != null) return `${f(min)} – ${formatMoney(max, currency, { locale: opts.locale })}`
  return min != null ? `≥ ${f(min)}` : `≤ ${f(max!)}`
}
