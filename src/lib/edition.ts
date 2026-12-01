// Edycja aplikacji: 'pl' (polska – domyślna) albo 'eu' (europejska, po angielsku, bez polskich źródeł).
// Edycję ustawia serwer (zmienna EDITION) i podaje ją w /api/health; klient odczytuje ją przed pierwszym renderem.
export type Edition = 'pl' | 'eu'

let current: Edition = 'pl'

export const edition = (): Edition => current
export const isEU = () => current === 'eu'
export function setEdition(e: string | null | undefined) {
  current = e === 'eu' ? 'eu' : 'pl'
  if (typeof document !== 'undefined') document.documentElement.lang = current === 'eu' ? 'en' : 'pl'
}

/** Tekst w obu językach obok siebie – edycja polska pozostaje bez zmian, europejska pokazuje wersję angielską. */
export const tr = (pl: string, en: string) => (current === 'eu' ? en : pl)

/** Locale do dat i liczb. */
export const locale = (): string => (current === 'eu' ? 'en-GB' : 'pl-PL')
/** Waluta potrzeb projektu w danej edycji. */
export const currency = () => (current === 'eu' ? 'EUR' : 'PLN')

/** Kraje edycji europejskiej: państwa UE i inne kraje programów UE (Erasmus+, CERV, ESC – lista kontrolna, nie gwarancja uprawnień). */
export const EU_COUNTRIES: [string, string][] = [
  ['AT', 'Austria'], ['BE', 'Belgium'], ['BG', 'Bulgaria'], ['HR', 'Croatia'], ['CY', 'Cyprus'], ['CZ', 'Czechia'], ['DK', 'Denmark'], ['EE', 'Estonia'],
  ['FI', 'Finland'], ['FR', 'France'], ['DE', 'Germany'], ['GR', 'Greece'], ['HU', 'Hungary'], ['IE', 'Ireland'], ['IT', 'Italy'], ['LV', 'Latvia'],
  ['LT', 'Lithuania'], ['LU', 'Luxembourg'], ['MT', 'Malta'], ['NL', 'Netherlands'], ['PL', 'Poland'], ['PT', 'Portugal'], ['RO', 'Romania'], ['SK', 'Slovakia'],
  ['SI', 'Slovenia'], ['ES', 'Spain'], ['SE', 'Sweden'],
  // kraje stowarzyszone w części programów UE (np. Erasmus+: IS, LI, NO, MK, RS, TR)
  ['IS', 'Iceland'], ['LI', 'Liechtenstein'], ['NO', 'Norway'], ['MK', 'North Macedonia'], ['RS', 'Serbia'], ['TR', 'Türkiye'],
  ['AL', 'Albania'], ['BA', 'Bosnia and Herzegovina'], ['ME', 'Montenegro'], ['MD', 'Moldova'], ['UA', 'Ukraine'], ['GE', 'Georgia'], ['AM', 'Armenia'],
  ['CH', 'Switzerland'], ['GB', 'United Kingdom'],
]
export const EU27 = new Set(EU_COUNTRIES.slice(0, 27).map(([c]) => c))
export const countryName = (code: string | undefined | null) => EU_COUNTRIES.find(([c]) => c === code)?.[1] ?? code ?? ''
