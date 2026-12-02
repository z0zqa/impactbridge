/**
 * PRZELICZANIE WALUT – czyste funkcje (bez pobierania kursów).
 *
 * Tabela kursów to kursy referencyjne EBC: ile jednostek waluty za 1 EUR, z datą publikacji i źródłem.
 * Zasady:
 *  - ta sama waluta → bez przeliczania (kurs 1, bez daty i źródła),
 *  - inne waluty → przez EUR (kursy krzyżowe EBC), kurs zapisywany razem z datą i źródłem,
 *  - brak kursu → wynik `ok: false` z powodem; nigdy nie podstawiamy innego (np. starszego) kursu po cichu,
 *  - BGN → stały kurs wymiany ustalony przy przyjęciu euro przez Bułgarię (nie jest to kurs rynkowy).
 * Wynik przeliczenia to zawsze wartość szacunkowa – oryginalna kwota i waluta naboru pozostają nienaruszone.
 */
import { isCurrency, type CurrencyCode } from './currency-config'

export interface RateTable {
  base: 'EUR'
  /** jednostki waluty za 1 EUR */
  rates: Partial<Record<CurrencyCode, number>>
  /** data obserwacji kursu (dzień roboczy EBC), YYYY-MM-DD */
  date: string
  source: string
  /** data, o którą pytano (np. weekend → kurs z ostatniego dnia roboczego przed nią) */
  requestedDate?: string
  url?: string
}

/** Stały kurs wymiany BGN/EUR (1 EUR = 1,95583 BGN), obowiązujący przy przyjęciu euro przez Bułgarię. */
export const BGN_FIXED = 1.95583

export type Conversion =
  | { ok: true; amount: number; from: CurrencyCode; to: CurrencyCode; original: number; rate: number; rateDate: string | null; source: string | null; estimated: boolean }
  | { ok: false; from: string; to: string; original: number; reason: 'invalid_currency' | 'invalid_amount' | 'no_rates' | 'missing_rate' }

function perEur(code: CurrencyCode, t: RateTable | null): number | null {
  if (code === 'EUR') return 1
  if (code === 'BGN') return BGN_FIXED
  const r = t?.rates?.[code]
  return typeof r === 'number' && Number.isFinite(r) && r > 0 ? r : null
}

/** Przelicza kwotę `amount` z `from` na `to`. Nie zaokrągla (zaokrąglenie tylko przy wyświetlaniu). */
export function convert(amount: number, from: string, to: string, table: RateTable | null): Conversion {
  if (!isCurrency(from) || !isCurrency(to)) return { ok: false, from, to, original: amount, reason: 'invalid_currency' }
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return { ok: false, from, to, original: amount, reason: 'invalid_amount' }
  if (from === to) return { ok: true, amount, from, to, original: amount, rate: 1, rateDate: null, source: null, estimated: false }
  const fixedOnly = (from === 'EUR' || from === 'BGN') && (to === 'EUR' || to === 'BGN')
  if (!table && !fixedOnly) return { ok: false, from, to, original: amount, reason: 'no_rates' }
  const a = perEur(from, table), b = perEur(to, table)
  if (a == null || b == null) return { ok: false, from, to, original: amount, reason: 'missing_rate' }
  const rate = b / a
  return { ok: true, amount: amount * rate, from, to, original: amount, rate, rateDate: fixedOnly ? null : table!.date, source: fixedOnly ? 'Stały kurs wymiany BGN/EUR (1,95583)' : table!.source, estimated: true }
}

/** Zaokrąglenie do pełnych jednostek waluty (dla HUF i innych – bez części ułamkowych w kwotach grantów). */
export const roundMoney = (n: number, decimals = 0) => { const f = 10 ** decimals; return Math.round((n + Number.EPSILON) * f) / f }

/** Zakres kwot naboru w walucie docelowej – obie granice tym samym kursem (spójny przedział). */
export function convertRange(min: number | null, max: number | null, from: string, to: string, table: RateTable | null) {
  const lo = min == null ? null : convert(min, from, to, table)
  const hi = max == null ? null : convert(max, from, to, table)
  const failed = [lo, hi].find((x) => x && !x.ok)
  if (failed && !failed.ok) return { ok: false as const, reason: failed.reason }
  const any = (lo ?? hi) as Extract<Conversion, { ok: true }> | null
  return { ok: true as const, min: lo && lo.ok ? lo.amount : null, max: hi && hi.ok ? hi.amount : null, rate: any?.rate ?? 1, rateDate: any?.rateDate ?? null, source: any?.source ?? null, estimated: any?.estimated ?? false }
}
