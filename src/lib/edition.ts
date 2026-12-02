/**
 * REGION I JĘZYK
 * Dwie niezależne osie wybierane przez użytkownika (ekran „Skąd jesteście?” i przełącznik w nagłówku):
 *  - kraj organizacji (kod ISO, tylko 27 państw UE) – decyduje, jakie źródła finansowania przeszukujemy:
 *    Polska = pełna edycja polska (NIW, samorządy, fundacje, agregatory), inny kraj = źródła krajowe tego państwa + programy UE;
 *  - język interfejsu ('pl' | 'en') – domyślnie polski dla Polski, angielski dla pozostałych krajów (można zmienić).
 * Wybór zapisujemy w przeglądarce (localStorage). Serwer może podpowiedzieć domyślną edycję (EDITION=eu w /api/health).
 */
export type Edition = 'pl' | 'eu'
export type Lang = 'pl' | 'en'
export interface Region { country: string; lang: Lang }

const KEY = 'ib_region'
let country = 'PL'
let lang: Lang = 'pl'
let chosen = false

export const EU_COUNTRIES: [string, string, string][] = [
  // [kod, nazwa angielska, nazwa polska]
  ['AT', 'Austria', 'Austria'], ['BE', 'Belgium', 'Belgia'], ['BG', 'Bulgaria', 'Bułgaria'], ['HR', 'Croatia', 'Chorwacja'], ['CY', 'Cyprus', 'Cypr'],
  ['CZ', 'Czechia', 'Czechy'], ['DK', 'Denmark', 'Dania'], ['EE', 'Estonia', 'Estonia'], ['FI', 'Finland', 'Finlandia'], ['FR', 'France', 'Francja'],
  ['DE', 'Germany', 'Niemcy'], ['GR', 'Greece', 'Grecja'], ['HU', 'Hungary', 'Węgry'], ['IE', 'Ireland', 'Irlandia'], ['IT', 'Italy', 'Włochy'],
  ['LV', 'Latvia', 'Łotwa'], ['LT', 'Lithuania', 'Litwa'], ['LU', 'Luxembourg', 'Luksemburg'], ['MT', 'Malta', 'Malta'], ['NL', 'Netherlands', 'Holandia'],
  ['PL', 'Poland', 'Polska'], ['PT', 'Portugal', 'Portugalia'], ['RO', 'Romania', 'Rumunia'], ['SK', 'Slovakia', 'Słowacja'], ['SI', 'Slovenia', 'Słowenia'],
  ['ES', 'Spain', 'Hiszpania'], ['SE', 'Sweden', 'Szwecja'],
]
export const EU27 = new Set(EU_COUNTRIES.map(([c]) => c))

/** Edycja wynika z kraju: Polska → 'pl', każdy inny kraj UE → 'eu'. */
export const edition = (): Edition => (country === 'PL' ? 'pl' : 'eu')
export const isEU = () => country !== 'PL'
export const currentCountry = () => country
export const currentLang = (): Lang => lang
/** Czy użytkownik już wybrał kraj (jeśli nie – pokazujemy ekran wyboru). */
export const regionChosen = () => chosen

export const defaultLangFor = (c: string): Lang => (c === 'PL' ? 'pl' : 'en')

function apply() {
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}

/** Ustawia region (bez zapisu). Nieznany kraj → Polska. */
export function setRegion(r: Partial<Region> | null | undefined) {
  const c = String(r?.country ?? '').toUpperCase()
  country = EU27.has(c) ? c : 'PL'
  lang = r?.lang === 'en' || r?.lang === 'pl' ? r.lang : defaultLangFor(country)
  apply()
}

/** Zapis wyboru użytkownika (przeżywa odświeżenie strony). */
export function saveRegion(r: Region) {
  setRegion(r)
  chosen = true
  try { localStorage.setItem(KEY, JSON.stringify({ country, lang })) } catch { /* tryb prywatny – wybór działa do odświeżenia */ }
}

/** Odczyt zapisanego wyboru; `serverEdition` = podpowiedź serwera, gdy użytkownik jeszcze nie wybierał. */
export function loadRegion(serverEdition?: string | null) {
  let saved: Partial<Region> | null = null
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { saved = null }
  if (saved && EU27.has(String(saved.country ?? '').toUpperCase())) { setRegion(saved); chosen = true; return }
  chosen = false
  // bez wyboru: edycja serwera decyduje o języku ekranu wyboru (EDITION=eu → angielski)
  setRegion(serverEdition === 'eu' ? { country: 'PL', lang: 'en' } : { country: 'PL', lang: guessLang() })
}

/** Język przeglądarki (tylko do pierwszego ekranu, zanim użytkownik wybierze). */
function guessLang(): Lang {
  try { return /^pl\b/i.test(navigator.language ?? '') ? 'pl' : navigator.language ? 'en' : 'pl' } catch { return 'pl' }
}

/** Zgodność wstecz: dawny przełącznik edycji z serwera. */
export function setEdition(e: string | null | undefined) {
  setRegion(e === 'eu' ? { country: country === 'PL' ? 'DE' : country, lang: 'en' } : { country: 'PL', lang: 'pl' })
}

/** Tekst w obu językach obok siebie – zwraca wersję w języku interfejsu. */
export const tr = (pl: string, en: string) => (lang === 'en' ? en : pl)

/** Locale do dat i liczb. */
export const locale = (): string => (lang === 'en' ? 'en-GB' : 'pl-PL')
/** Waluta budżetu wybrana w profilu (np. DKK, gdy wymaga jej program); null = domyślna dla kraju. */
let budgetCurrency: string | null = null
export const setBudgetCurrency = (c: string | null | undefined) => { budgetCurrency = c || null }
/** Waluta budżetu projektu: wybrana w profilu, a domyślnie PLN w Polsce i EUR w pozostałych krajach UE. */
export const currency = () => budgetCurrency ?? (country === 'PL' ? 'PLN' : 'EUR')

export const countryName = (code: string | undefined | null) => {
  const row = EU_COUNTRIES.find(([c]) => c === code)
  return row ? (lang === 'en' ? row[1] : row[2]) : code ?? ''
}

/** Flaga jako emoji z kodu kraju (bez obrazków). */
export const flag = (code: string) => code.toUpperCase().replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)))

/** Słownik etykiet z getterami – zwraca tekst w języku interfejsu; użycie (LABELS[klucz], Object.entries) bez zmian. */
export function bilingual<K extends string>(pairs: Record<K, [string, string]>): Record<K, string> {
  const out = {} as Record<K, string>
  for (const k of Object.keys(pairs) as K[]) Object.defineProperty(out, k, { get: () => tr(pairs[k][0], pairs[k][1]), enumerable: true, configurable: true })
  return out
}
