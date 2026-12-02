/**
 * Silnik walut. Kursy w testach to dane testowe w formacie EBC (fikcyjne wartości) – aplikacja nigdy nie wpisuje kursów na stałe.
 */
import { describe, expect, it } from 'vitest'
import { convert, convertRange, roundMoney, BGN_FIXED, type RateTable } from '@/lib/currency/conversion'
import { COUNTRY_CURRENCIES, currencyOfCountry, defaultBudgetCurrency, currencySymbol, separators } from '@/lib/currency/currency-config'
import { formatMoney, formatEstimate, formatRange } from '@/lib/currency/format'
import { EU27 } from '@/lib/edition'

const T: RateTable = { base: 'EUR', rates: { PLN: 4.25, DKK: 7.46, SEK: 11.5, CZK: 25, HUF: 400, RON: 5 }, date: '2026-11-27', source: 'kurs testowy (fikcyjny)' }

describe('konfiguracja walut 27 państw', () => {
  it('każde państwo UE ma walutę; budżet: PL → PLN, pozostali → EUR', () => {
    expect(new Set(COUNTRY_CURRENCIES.map((c) => c.country))).toEqual(EU27)
    for (const c of COUNTRY_CURRENCIES) expect(c.budgetCurrency).toBe(c.country === 'PL' ? 'PLN' : 'EUR')
    expect(['CZ', 'DK', 'HU', 'PL', 'RO', 'SE'].map((c) => currencyOfCountry(c)!.currency)).toEqual(['CZK', 'DKK', 'HUF', 'PLN', 'RON', 'SEK'])
    expect(currencyOfCountry('BG')!.currency).toBe('EUR')
    expect(defaultBudgetCurrency('dk')).toBe('EUR')
    expect(defaultBudgetCurrency(undefined)).toBe('PLN')
  })
  it('symbole i separatory z Intl (bez wpisywania na stałe)', () => {
    expect(currencySymbol('EUR')).toBe('€')
    expect(separators('de-DE')).toEqual({ decimal: ',', group: '.' })
  })
})

describe('przeliczenia', () => {
  it('PLN → EUR i EUR → PLN (odwrotne), z datą i źródłem', () => {
    const a = convert(4250, 'PLN', 'EUR', T)
    expect(a.ok && roundMoney(a.amount)).toBe(1000)
    expect(a.ok && [a.rateDate, a.source, a.estimated]).toEqual(['2026-11-27', 'kurs testowy (fikcyjny)', true])
    const b = convert(1000, 'EUR', 'PLN', T)
    expect(b.ok && roundMoney(b.amount)).toBe(4250)
  })
  it('DKK → EUR, SEK → EUR, kurs krzyżowy DKK → PLN przez EUR', () => {
    const d = convert(74600, 'DKK', 'EUR', T); expect(d.ok && roundMoney(d.amount)).toBe(10000)
    const s = convert(115000, 'SEK', 'EUR', T); expect(s.ok && roundMoney(s.amount)).toBe(10000)
    const x = convert(7460, 'DKK', 'PLN', T); expect(x.ok && roundMoney(x.amount, 2)).toBe(4250)
  })
  it('ta sama waluta – bez przeliczenia, bez kursu i bez oznaczenia szacunku', () => {
    expect(convert(123.45, 'EUR', 'EUR', null)).toMatchObject({ ok: true, amount: 123.45, rate: 1, estimated: false, rateDate: null })
  })
  it('brak kursu – jawny błąd, bez podstawiania innego kursu', () => {
    expect(convert(100, 'PLN', 'EUR', null)).toMatchObject({ ok: false, reason: 'no_rates' })
    expect(convert(100, 'DKK', 'EUR', { ...T, rates: { PLN: 4.25 } })).toMatchObject({ ok: false, reason: 'missing_rate' })
    expect(convert(100, 'XYZ', 'EUR', T)).toMatchObject({ ok: false, reason: 'invalid_currency' })
    expect(convert(NaN, 'PLN', 'EUR', T)).toMatchObject({ ok: false, reason: 'invalid_amount' })
  })
  it('BGN: stały kurs wymiany, także bez tabeli kursów', () => {
    const b = convert(BGN_FIXED * 100, 'BGN', 'EUR', null)
    expect(b.ok && roundMoney(b.amount, 2)).toBe(100)
  })
  it('zakres: obie granice tym samym kursem, oryginał nienaruszony', () => {
    const r = convertRange(30000, 100000, 'DKK', 'EUR', T)
    expect(r.ok && [roundMoney(r.min!), roundMoney(r.max!), r.rateDate]).toEqual([4021, 13405, '2026-11-27'])
    expect(convertRange(null, 5000, 'EUR', 'EUR', null)).toMatchObject({ ok: true, max: 5000, estimated: false })
  })
  it('HUF: zaokrąglenie nie zniekształca zakresu (różnica < 1 jednostki)', () => {
    const r = convertRange(1_000_000, 3_000_000, 'HUF', 'EUR', T)
    expect(r.ok && [r.min, r.max]).toEqual([2500, 7500])
  })
})

describe('formatowanie', () => {
  it('waluta zawsze jawna; szacunek z „≈”; nieznana waluta bez zgadywania symbolu', () => {
    expect(formatMoney(5000, 'EUR', { locale: 'en-GB' })).toBe('€5,000')
    expect(formatMoney(30000, 'DKK', { locale: 'en-GB' })).toMatch(/DKK\s?30,000/)
    expect(formatEstimate(4021, 'EUR', { locale: 'en-GB' })).toBe('≈ €4,021')
    expect(formatMoney(5000, 'ABC', { locale: 'en-GB' })).toBe('5,000 ABC')
    expect(formatMoney(1234.5, 'EUR', { locale: 'de-DE', decimals: 2 })).toMatch(/1\.234,50\s?€/)
    expect(formatRange(5000, 20000, 'EUR', { locale: 'en-GB' })).toBe('€5,000 – €20,000')
  })
})
