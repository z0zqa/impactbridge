/**
 * KONFIGURACJA WALUT – 27 państw UE
 *
 * Waluta urzędowa kraju i domyślna waluta budżetu projektu: Polska – PLN, pozostałe państwa – EUR (programy UE i porównania
 * międzynarodowe liczone są w euro; organizacja może ręcznie wybrać inną walutę, jeśli wymaga tego program).
 * Separatory i symbole pochodzą z Intl (CLDR) dla lokalnego języka kraju – nie wpisujemy ich ręcznie.
 *
 * Stan na grudzień 2026: walutę inną niż euro mają Czechy, Dania, Polska, Rumunia, Szwecja i Węgry.
 * Bułgaria przyjęła euro 1 stycznia 2026 r. (lew – BGN – pozostaje obsługiwany dla starszych naborów, po kursie wymiany
 * nieodwołalnie ustalonym przy przyjęciu euro).
 */
export type CurrencyCode = 'EUR' | 'PLN' | 'CZK' | 'DKK' | 'HUF' | 'RON' | 'SEK' | 'BGN'

export interface CountryCurrency {
  country: string
  /** waluta urzędowa (ISO 4217) */
  currency: CurrencyCode
  /** domyślna waluta budżetu projektu w ImpactBridge */
  budgetCurrency: CurrencyCode
  /** locale do formatowania kwot w kraju */
  locale: string
}

const C = (country: string, currency: CurrencyCode, locale: string): CountryCurrency => ({ country, currency, budgetCurrency: country === 'PL' ? 'PLN' : 'EUR', locale })

export const COUNTRY_CURRENCIES: CountryCurrency[] = [
  C('AT', 'EUR', 'de-AT'), C('BE', 'EUR', 'fr-BE'), C('BG', 'EUR', 'bg-BG'), C('HR', 'EUR', 'hr-HR'), C('CY', 'EUR', 'el-CY'),
  C('CZ', 'CZK', 'cs-CZ'), C('DK', 'DKK', 'da-DK'), C('EE', 'EUR', 'et-EE'), C('FI', 'EUR', 'fi-FI'), C('FR', 'EUR', 'fr-FR'),
  C('DE', 'EUR', 'de-DE'), C('GR', 'EUR', 'el-GR'), C('HU', 'HUF', 'hu-HU'), C('IE', 'EUR', 'en-IE'), C('IT', 'EUR', 'it-IT'),
  C('LV', 'EUR', 'lv-LV'), C('LT', 'EUR', 'lt-LT'), C('LU', 'EUR', 'fr-LU'), C('MT', 'EUR', 'en-MT'), C('NL', 'EUR', 'nl-NL'),
  C('PL', 'PLN', 'pl-PL'), C('PT', 'EUR', 'pt-PT'), C('RO', 'RON', 'ro-RO'), C('SK', 'EUR', 'sk-SK'), C('SI', 'EUR', 'sl-SI'),
  C('ES', 'EUR', 'es-ES'), C('SE', 'SEK', 'sv-SE'),
]

/** Waluty obsługiwane w budżetach i kwotach naborów (wszystkie mają kursy referencyjne EBC, BGN – stały kurs wymiany). */
export const SUPPORTED_CURRENCIES: CurrencyCode[] = ['EUR', 'PLN', 'CZK', 'DKK', 'HUF', 'RON', 'SEK', 'BGN']
export const isCurrency = (x: unknown): x is CurrencyCode => typeof x === 'string' && (SUPPORTED_CURRENCIES as string[]).includes(x)

export const currencyOfCountry = (country: string | null | undefined): CountryCurrency | null => COUNTRY_CURRENCIES.find((c) => c.country === String(country ?? '').toUpperCase()) ?? null
/** Domyślna waluta budżetu dla kraju organizacji (PL → PLN, inne państwa UE → EUR). */
export const defaultBudgetCurrency = (country: string | null | undefined): CurrencyCode => (String(country ?? 'PL').toUpperCase() === 'PL' ? 'PLN' : 'EUR')

/** Symbol waluty według Intl (np. €, zł, kr, Ft, lei, Kč). */
export function currencySymbol(code: CurrencyCode, locale = 'en-GB'): string {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? code
  } catch { return code }
}

/** Separatory dziesiętny i tysięcy dla locale (z Intl). */
export function separators(locale: string): { decimal: string; group: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6)
  return { decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.', group: parts.find((p) => p.type === 'group')?.value ?? ',' }
}
