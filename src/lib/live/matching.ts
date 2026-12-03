import { convertRange, type RateTable } from '@/lib/currency/conversion'
import { defaultBudgetCurrency, isCurrency, type CurrencyCode } from '@/lib/currency/currency-config'
import { formatMoney } from '@/lib/currency/format'
import { profileLegalForm } from '@/lib/org/profile-fields'
import { bilingual, countryName, currentCountry, EU_COUNTRIES, tr } from '@/lib/edition'
import type { OrgProfile } from '@/types'
import type { InformalMode, LiveOpportunity } from './types'
import { applicantLabel, applicantList } from './types'
import { PROGRAMMES, type ProgrammeRecord } from '@/knowledge/programmes'
import ML_STEMS from './concepts-ml.json'

/**
 * SILNIK DOPASOWANIA NABORÓW
 * Kolejność oceny:
 *  1. Bramki formalne (twarde warunki): SPEŁNIONY / NIESPEŁNIONY / NIEPOTWIERDZONY.
 *     Potwierdzone niespełnienie warunku obowiązkowego wyklucza nabór z rekomendacji – żadna trafność tego nie nadrabia.
 *  2. Dopiero potem „Dopasowanie do projektu” z czterech wymiarów:
 *     A formalny · B tematyczny (istota programu, nie pojedyncze słowa) · C finansowy (kwota i skala) · D operacyjny (konsorcjum, czas, partnerstwo).
 * Brak danych do oceny tematycznej → „Brak wystarczających danych do oceny dopasowania.” (bez arbitralnego wyniku).
 * Wynik nie jest prognozą decyzji grantodawcy.
 */

export type CondResult = 'PASS' | 'FAIL' | 'UNKNOWN'
export const COND_LABELS: Record<CondResult, string> = bilingual<CondResult>({ PASS: ['Spełniony', 'Met'], FAIL: ['Niespełniony', 'Not met'], UNKNOWN: ['Niepotwierdzony', 'Unconfirmed'] })
export interface Condition { id: string; label: string; result: CondResult; mandatory: boolean; detail: string; evidence?: string | null; dimension: 'formalny' | 'finansowy' | 'operacyjny' | 'tematyczny' }
export interface RelevancePart { id: string; label: string; points: number; max: number; explanation: string }
export type Recommendation = 'bardzo_dobry' | 'polecany' | 'do_sprawdzenia' | 'slabe' | 'niedostepny' | 'brak_danych'
/** Tabela kursów referencyjnych EBC (jednostki waluty za 1 EUR) – patrz lib/currency. */
export type Fx = RateTable
export interface LiveMatch {
  eligibility: CondResult
  conditions: Condition[]
  informalPath: InformalMode | 'nie_dotyczy'
  /** Dopasowanie do projektu 0–100; null, gdy nabór jest niedostępny lub brakuje danych. */
  relevance: number | null
  parts: RelevancePart[]
  recommendation: Recommendation
  thematic: { score: number | null; matched: string[]; missing: string[]; explanation: string }
  /** kwoty w walucie budżetu organizacji (`needCurrency`); oryginał naboru zostaje w rekordzie */
  financial: { needPln: number | null; minPln: number | null; maxPln: number | null; note: string; needCurrency?: CurrencyCode; callCurrency?: string | null; rate?: number | null; rateDate?: string | null; rateSource?: string | null }
  why: string[]
  problems: string[]
  missing: string[]
  howToApply: string[]
  summary: string
}

/** Komunikat o braku danych (getter – język interfejsu ustalany po starcie). */
export const NO_DATA_TEXT = () => tr('Brak wystarczających danych do oceny dopasowania.', 'Not enough data to assess the match.')
export let NO_DATA = 'Brak wystarczających danych do oceny dopasowania.'

/** Pojęcia projektu: konkretne (waga 3) i ogólne (waga 1 – same nie wystarczą do dopasowania). */
const CONCEPTS: { id: string; label: string; re: RegExp; w: number }[] = [
  { id: 'ochrona-dzieci', get label() { return tr('ochrona dzieci przed krzywdzeniem i przemocą', 'child protection from abuse and violence') }, re: /krzywdzen|przemoc\p{L}* wobec dzieci|ochron\p{L}* dzieci|praw\p{L}* dziecka|child protection|child abuse|violence against children|rights of the child|child safeguarding/iu, w: 3 },
  { id: 'dzieci', get label() { return tr('dzieci', 'children') }, re: /\bdzieci|dziecko|children|child\b|kids|przedszkol|uczni|pupils/i, w: 3 },
  { id: 'mlodziez', get label() { return tr('młodzież', 'young people') }, re: /młodzież|youth|young people|nastolat/i, w: 3 },
  { id: 'lokalne', get label() { return tr('inicjatywy lokalne i sąsiedzkie', 'local and neighbourhood initiatives') }, re: /lokaln|sąsiedz|osiedl|local communit|neighbourhood|neighborhood|grassroots|inicjatyw\p{L}* oddoln/iu, w: 3 },
  { id: 'wolontariat', get label() { return tr('wolontariat', 'volunteering') }, re: /wolontari|volunteer/i, w: 3 },
  { id: 'retencja', get label() { return tr('retencja wody i rozwiązania oparte na przyrodzie', 'water retention and nature-based solutions') }, re: /retencj|deszczów|ogr[oó]d\p{L}* deszczow|błękitno-zielon|nature-based|rainwater|water retention|green infrastructure|zielon\p{L}* infrastruktur|adaptacj\p{L}* do zmian klimatu|climate adaptation/iu, w: 3 },
  { id: 'bioroznorodnosc', get label() { return tr('bioróżnorodność w mieście', 'urban biodiversity') }, re: /bioróżnorod|różnorodnoś\p{L}* biologiczn|rośli\p{L}* rodzim|zapylacz|biodiversity|native plants|pollinator/iu, w: 3 },
  { id: 'srodowisko', get label() { return tr('środowisko i klimat', 'environment and climate') }, re: /środowisk|ekolog|klimat|environment|climate|green transition|przyrod/i, w: 3 },
  { id: 'obieg', get label() { return tr('naprawa i ponowne użycie', 'repair and reuse') }, re: /napraw|repair|reuse|ponowne użyc|obieg zamknięty|circular/i, w: 3 },
  { id: 'mobilnosc', get label() { return tr('zrównoważona mobilność', 'sustainable mobility') }, re: /rower|bicycl|cycling|bike|mobilnoś|mobility/i, w: 3 },
  { id: 'wlaczenie', get label() { return tr('włączenie społeczne', 'social inclusion') }, re: /włączeni|wykluczen|inclusion|integracj|niepełnospraw/i, w: 3 },
  { id: 'kultura', get label() { return tr('kultura', 'culture') }, re: /kultur|culture|creative|artyst|dziedzictw/i, w: 3 },
  { id: 'sport', get label() { return tr('sport', 'sport') }, re: /\bsport/i, w: 3 },
  { id: 'seniorzy', get label() { return tr('seniorzy', 'older people') }, re: /senior|older people|os[oó]b\p{L}* starsz|starsz\p{L}* (osob|ludz|mieszka)|\b[67]0\+|65\+/iu, w: 3 },
  { id: 'zdrowie', get label() { return tr('zdrowie i profilaktyka', 'health and prevention') }, re: /zdrow|profilakty|health|ochron\p{L}* zdrowia|terapi|rehabilit/iu, w: 3 },
  { id: 'cyfrowe', get label() { return tr('kompetencje cyfrowe', 'digital skills') }, re: /cyfrow|digital|komputer|internet|technologi\p{L}* informac/iu, w: 3 },
  { id: 'obywatelskie', get label() { return tr('aktywność obywatelska', 'civic participation') }, re: /obywatel|civic|civil society|partycypac|demokrac/i, w: 2 },
  { id: 'edukacja', get label() { return tr('edukacja', 'education') }, re: /eduk|education|warsztat|workshop|learning|szkoleni|umiejętnoś/i, w: 1 },
  { id: 'spolecznosc', get label() { return tr('społeczność', 'community') }, re: /społeczn|community/i, w: 1 },
  { id: 'przestrzen', get label() { return tr('przestrzeń społeczna', 'community space') }, re: /kiosk|świetlic|przestrze[ńn] (wspólna|społeczna)|community space|miejsce spotkań/i, w: 2 },
]
/** Porównanie odporne na brak polskich znaków („zajecia dla osob starszych” = „zajęcia dla osób starszych”). */
export const foldPl = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L')
const FOLDED = new Map(CONCEPTS.map((c) => [c.id, new RegExp(foldPl(c.re.source), c.re.flags)]))
/**
 * Te same pojęcia w językach państw UE (wspólny plik z wyszukiwarką): opis projektu po francusku czy strona naboru po niemiecku
 * dają ten sam temat co opis po polsku lub angielsku. Sufiks „!” = całe słowo.
 */
const ML_ID: Record<string, string> = { 'gospodarka-obiegu': 'obieg', infrastruktura: 'przestrzen' }
const mlEsc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, (m) => (m === '.' ? '.' : `\\${m}`))
const mlStem = (x: string) => (x.endsWith('!') ? `${mlEsc(x.slice(0, -1))}(?![\\p{L}])` : mlEsc(x))
const ML_RE = new Map(Object.entries(ML_STEMS as Record<string, string[] | string>).filter(([k, v]) => k !== '_comment' && Array.isArray(v)).map(([k, v]) => [ML_ID[k] ?? k, new RegExp(`(?<![\\p{L}])(${(v as string[]).map(mlStem).join('|')})`, 'iu')]))
const conceptIn = (c: { id: string; re: RegExp }, text: string, folded: string) => c.re.test(text) || (FOLDED.get(c.id)?.test(folded) ?? false) || (ML_RE.get(c.id)?.test(text) ?? false)
/** Pojęcia szerokie – pasują do wielu programów, więc same nie świadczą o dopasowaniu tematu projektu. */
const BROAD = new Set(['lokalne', 'dzieci', 'mlodziez', 'edukacja', 'spolecznosc', 'wolontariat', 'obywatelskie'])
const AREA_TO_CONCEPT: Record<string, string> = { edukacja: 'edukacja', srodowisko: 'srodowisko', wlaczenie: 'wlaczenie', kultura: 'kultura', mlodziez: 'mlodziez', dzieci: 'dzieci', spolecznosc: 'lokalne', sport: 'sport', seniorzy: 'seniorzy', mobilnosc: 'mobilnosc', zdrowie: 'zdrowie' }

/**
 * Wyraźny cel programu odczytany z jego NAZWY (np. „Program wsparcia harcerstwa”). Jeśli projekt nie dotyczy tego celu,
 * zbieżne słowa w opisie strony (dzieci, społeczność lokalna…) nie oznaczają dopasowania.
 */
const PROGRAMME_FOCUS: { re: RegExp; label: string; project: RegExp }[] = [
  { re: /harcerst/i, get label() { return tr('harcerstwo', 'scouting') }, project: /harcer|skaut/i },
  { re: /rzemios/i, get label() { return tr('rzemiosło', 'crafts') }, project: /rzemios|rękodzie/i },
  { re: /uniwersytet\p{L}* ludow/iu, get label() { return tr('uniwersytety ludowe', 'folk high schools') }, project: /uniwersytet\p{L}* ludow/iu },
  { re: /poradnic/i, get label() { return tr('poradnictwo obywatelskie i prawne', 'civic and legal advice') }, project: /poradn|porady/i },
  { re: /pamię|pogranicz|remembrance|rememberin|commemorat|holocaust/i, get label() { return tr('pamięć historyczna', 'historical remembrance') }, project: /pamię|histor|upamiętn/i },
  { re: /virtual exchange/i, get label() { return tr('wirtualne wymiany młodzieży i studentów z krajami spoza UE', 'virtual exchanges of young people and students with non-EU countries') }, project: /wymian|exchange/i },
  { re: /poloni|rodak/i, get label() { return tr('Polonia i Polacy za granicą', 'the Polish diaspora') }, project: /poloni/i },
  { re: /kombatan|weteran/i, get label() { return tr('kombatanci i weterani', 'veterans') }, project: /kombatan|weteran/i },
  { re: /humanitarian|humanitar/i, get label() { return tr('pomoc humanitarna', 'humanitarian aid') }, project: /humanitar/i },
  { re: /wood|construction sector|budownict/i, get label() { return tr('budownictwo', 'construction') }, project: /budow|drewn/i },
  { re: /cyber/i, get label() { return tr('cyberbezpieczeństwo', 'cybersecurity') }, project: /cyber/i },
]

/** Nabory dotyczące współpracy z określonym regionem świata (partnerzy muszą pochodzić z tego regionu). */
const PARTNER_REGION = /\b(western balkans|neighbo(?:u)?rhood east|eastern partnership|south(?:ern)? mediterranean|sub-saharan africa|latin america|caribbean|central asia|south-?east asia|asia|pacific|middle east|north africa|gulf)\b/i
const REGION_PL: Record<string, string> = { 'western balkans': 'Bałkanów Zachodnich', 'neighborhood east': 'Partnerstwa Wschodniego', 'neighbourhood east': 'Partnerstwa Wschodniego', 'south mediterranean': 'południowego basenu Morza Śródziemnego', 'southern mediterranean': 'południowego basenu Morza Śródziemnego', 'sub-saharan africa': 'Afryki Subsaharyjskiej', 'latin america': 'Ameryki Łacińskiej' }

/** Rodziny programów, które nie finansują lokalnych inicjatyw (badania, innowacje, wdrożenia technologiczne). */
const RESEARCH_FAMILY = new Set(['badania_innowacje'])
const FAMILY_LABEL: Record<string, string> = bilingual({
  badania_innowacje: ['program badawczo-innowacyjny lub wdrożeniowy (projekty konsorcjów, zwykle wielomilionowe)', 'research, innovation or deployment programme (consortium projects, usually worth millions)'],
  edukacja_mlodziez: ['program edukacyjno-młodzieżowy UE', 'EU education and youth programme'], spoleczenstwo_obywatelskie: ['program dla społeczeństwa obywatelskiego', 'civil society programme'],
  srodowisko: ['program środowiskowy', 'environmental programme'], kultura: ['program kulturalny', 'cultural programme'], sport: ['program sportowy', 'sport programme'], male_granty_lokalne: ['małe granty dla inicjatyw lokalnych', 'small grants for local initiatives'], inne: ['program', 'programme'],
})

/** Województwa jako całe słowa z odmianą (mazowieckie / mazowieckiego / mazowieckim); „pomorskie” ≠ „kujawsko-pomorskie”, „opolskie” ≠ „małopolskie”. */
const VOIV_STEMS: [string, string][] = [['dolnośląskie', 'dolnośląsk'], ['kujawsko-pomorskie', 'kujawsko-pomorsk'], ['lubelskie', 'lubelsk'], ['lubuskie', 'lubusk'], ['łódzkie', 'łódzk'], ['małopolskie', 'małopolsk'], ['mazowieckie', 'mazowieck'], ['opolskie', 'opolsk'], ['podkarpackie', 'podkarpack'], ['podlaskie', 'podlask'], ['pomorskie', 'pomorsk'], ['śląskie', 'śląsk'], ['świętokrzyskie', 'świętokrzysk'], ['warmińsko-mazurskie', 'warmińsko-mazursk'], ['wielkopolskie', 'wielkopolsk'], ['zachodniopomorskie', 'zachodniopomorsk']]
export function voivodeshipsIn(text: string): string[] {
  return VOIV_STEMS.filter(([, stem]) => {
    const re = new RegExp(`(?<![\\p{L}-])${stem}(ie|iego|im|a|iej)?(?![\\p{L}-])`, 'giu')
    for (const m of text.matchAll(re)) {
      // „Biała Podlaska”, „Ruda Śląska”, „Ostrów Mazowiecka” – przymiotnik pisany wielką literą tuż po nazwie miejscowości to część jej nazwy
      const before = text.slice(0, m.index).match(/(\p{Lu}[\p{L}.]*)\s+$/u)?.[1]
      if (/^\p{Lu}/u.test(m[0]) && before && !/^(woj|wojew|województw)/iu.test(before)) continue
      return true
    }
    return false
  }).map(([v]) => v)
}
const NATIONWIDE = /cał(a|ej|ą|y|ego)\s+(polsk|kraj)|ogólnopolsk|terenie\s+(całego\s+)?kraju|z\s+całej\s+polski|nationwide|whole of poland|\bpolska\b/i

/**
 * Nazwy miejscowości: porównujemy rdzenie po odcięciu końcówek przypadków („Krakowa”, „Łodzi”, „Warszawie”, „Zielonej Górze”),
 * a nazwa wielowyrazowa musi zgadzać się w całości („Jelenia Góra” ≠ „Zielona Góra”, „Nowy Targ” ≠ „Nowy Sącz”).
 * Pełne rdzenie (a nie 4 litery) odróżniają „Lublin” od „Lubliniec” i „Radom” od „Radomsko”.
 */
const IRREGULAR: Record<string, string> = { bialegostoku: 'bialystok', bialymstoku: 'bialystok', bialystoku: 'bialystok' }
const ENDINGS = ['iego', 'ach', 'ami', 'ego', 'emu', 'iem', 'iej', 'ie', 'ia', 'iu', 'ej', 'ym', 'im', 'em', 'y', 'a', 'u', 'e', 'i', 'o']
const PLACE_STOP = /^(gmin|miast|miejsk|wiejsk|powiat|teren|mieszk|organiz|wojew|obszar|okolic|stoleczn|dzielnic|osiedl|solectw|program|konkurs|nabor|fundusz|fundacj|stowarzysz|polsk|rzeczpospolit)|^(oraz|lub|dla)$/
function placeStem(word: string): string {
  let w = word.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z]/g, '')
  if (IRREGULAR[w]) return IRREGULAR[w]
  if (w.endsWith('rze')) return w.slice(0, -3) + 'r' // Górze → gór
  if (w.endsWith('cie') && w.length > 5) return w.slice(0, -3) + 't' // Sopocie → sopot
  for (const e of ENDINGS) if (w.endsWith(e) && w.length - e.length >= 3) { w = w.slice(0, -e.length); break }
  return w
}
/** Ruchome „e” i „ie” (Mielec / Mielca, Lubliniec / Lublińca → „lublinc”): to ten sam rdzeń. */
const dropMobileE = (w: string) => w.replace(/i?e(?=[^aeiouy]$)/, '')
const sameStem = (a: string, b: string) => a === b || dropMobileE(a) === dropMobileE(b)
const placeWords = (phrase: string) => phrase.split(/[\s-]+/).map((w) => ({ raw: w, stem: placeStem(w) })).filter((w) => w.stem.length >= 3 && !PLACE_STOP.test(w.stem)).map((w) => w.stem)
/** Frazy z nazwami miejscowości w opisie obszaru naboru (kolejne wyrazy od wielkiej litery, rozdzielone przecinkami, „i”, „oraz”). */
function placesIn(text: string): string[][] {
  return (text.match(/\p{Lu}[\p{L}]+(?:(?:\s+|-)\p{Lu}[\p{L}]+)*/gu) ?? []).map(placeWords).filter((ws) => ws.length > 0)
}
/** Rdzenie miejsc z profilu: cała nazwa miasta (także wpisana małą literą) i nazwy własne z miejsca realizacji projektu. */
function ownPlaceStems(city: string | undefined, projectLocation: string | undefined): string[] {
  return [...placeWords(city ?? ''), ...placesIn(projectLocation ?? '').flat()]
}
const placeMatches = (call: string[][], own: string[]) => call.some((phrase) => phrase.every((w) => own.some((o) => sameStem(o, w))))

const lc = (s: unknown) => (Array.isArray(s) ? s.join(' ') : String(s ?? '')).toLowerCase()

export function informalPathOf(o: LiveOpportunity): InformalMode {
  const mode = o.informal_groups?.mode ?? 'unknown'
  if (mode !== 'unknown') return mode
  const all = o.eligible_applicants ?? []
  if (all.includes('wyłączone: grupy nieformalne')) return 'registered_only'
  const ea = all.filter((x) => !x.startsWith('wyłączone:')).join(' ')
  if (/grupy nieformalne/.test(ea)) return 'direct'
  if (ea && /(organizacje pozarządowe|fundacje|stowarzyszenia)/.test(ea)) return 'registered_only'
  if (ea && /(jednostki samorządu|szkoły|przedsiębiorstwa)/.test(ea)) return 'other_entity'
  return 'unknown'
}

export function projectConcepts(p: OrgProfile | null) {
  const text = lc([p?.projectTitle, p?.projectProblem, p?.projectActivities, p?.projectBeneficiaries, p?.projectImpact, p?.mission, p?.targetGroups])
  const folded = foldPl(text)
  const ids = new Set(CONCEPTS.filter((c) => conceptIn(c, text, folded)).map((c) => c.id))
  for (const a of p?.areas ?? []) if (AREA_TO_CONCEPT[a]) ids.add(AREA_TO_CONCEPT[a])
  return CONCEPTS.filter((c) => ids.has(c.id))
}

/**
 * Nabór na żywo, który odpowiada programowi zweryfikowanemu w bazie wiedzy (ten sam program, edycja i działanie) –
 * wtedy warunki niepodane przez stronę naboru (uprawnieni, kwoty) bierzemy z oficjalnych dokumentów w bazie wiedzy, z cytatem.
 */
export function kbProgrammeFor(o: Pick<LiveOpportunity, 'call_name' | 'programme_name' | 'call_reference'>): ProgrammeRecord | undefined {
  const text = `${o.call_name ?? ''} ${o.programme_name ?? ''} ${o.call_reference ?? ''}`
  return PROGRAMMES.find((k) => {
    if (!k.edition || !text.includes(k.edition)) return false
    const prog = k.programme === 'Europejski Korpus Solidarności' ? /\bESC|Korpus Solidarności/i : new RegExp(`\\b${k.programme.replace(/[+]/g, '\\+')}`, 'i')
    if (!prog.test(text)) return false
    const act = (k.action ?? '').replace(/^Priorytet\s+/i, '')
    if (!act) return false
    return new RegExp(`(^|[^0-9a-z])${act.replace(/[-+]/g, '.')}($|[^0-9a-z])`, 'i').test(text) || (k.callId ? text.includes(k.callId) : false)
  })
}
/** Etykieta wykluczenia z regulaminu („z wyłączeniem fundacji” → 'wyłączone: fundacje'). */
const ORG_EXCLUDED: Record<string, string> = { fundacja: 'fundacje', stowarzyszenie: 'stowarzyszenia', stowarzyszenie_zwykle: 'stowarzyszenia zwykłe', grupa_nieformalna: 'grupy nieformalne' }
const ORG_LABEL: Record<string, string> = bilingual({ fundacja: ['Fundacja', 'A foundation'], stowarzyszenie: ['Stowarzyszenie rejestrowe', 'A registered association'], stowarzyszenie_zwykle: ['Stowarzyszenie zwykłe', 'An unregistered association'], grupa_nieformalna: ['Grupa nieformalna', 'An informal group'], inna: ['Wasza forma prawna', 'Your legal form'] })
const KB_MODE_FOR: Record<string, string[]> = { stowarzyszenie: ['stowarzyszenie'], fundacja: ['fundacja'], stowarzyszenie_zwykle: ['stowarzyszenie_zwykle'], grupa_nieformalna: ['grupa_nieformalna'] }

const CATEGORY_LABEL: Record<string, [string, string]> = {
  association: ['stowarzyszenia', 'associations'], foundation: ['fundacje', 'foundations'], nonprofit_company: ['spółki non-profit', 'non-profit companies'], religious: ['organizacje wyznaniowe', 'religious organisations'],
  cooperative: ['spółdzielnie', 'cooperatives'], informal: ['grupy nieformalne', 'informal groups'], other: ['inne podmioty', 'other entities'], local_authority: ['samorządy', 'local authorities'],
  public_body: ['instytucje publiczne', 'public bodies'], company: ['firmy', 'companies'], individual: ['osoby fizyczne', 'individuals'],
}
const catLabel = (c: string) => { const l = CATEGORY_LABEL[c] ?? [c, c]; return tr(l[0], l[1]) }
const countryList = (cs: string[]) => cs.map((c) => (c === 'EU27' ? tr('państwa UE', 'EU member states') : c === '*' ? tr('dowolny kraj', 'any country') : countryName(c))).join(', ')

/**
 * TWARDE KRYTERIA (gdy nabór ma ustrukturyzowane warunki) – sprawdzane przed oceną tematyczną; niespełnienie = nabór niedostępny,
 * niezależnie od trafności słów kluczowych. Zwraca, które bloki starej, tekstowej oceny zastępują.
 * Zawsze (także bez warunków strukturalnych): termin w przeszłości zamyka nabór, nawet gdy rekord ma jeszcze status OPEN.
 */
function structuredGates(o: LiveOpportunity, p: OrgProfile | null, home: string, now: Date, add: (c: Condition) => void, informal: boolean) {
  const E = o.eligibility ?? null
  const out = { legal: false, location: false }
  if (o.deadline && o.status !== 'CLOSED' && o.status !== 'CANCELLED' && new Date(o.deadline).getTime() < now.getTime()) {
    add({ id: 'termin_minal', dimension: 'formalny', label: tr('Termin składania', 'Submission deadline'), result: 'FAIL', mandatory: true, detail: tr(`Termin minął (${o.deadline.slice(0, 10)}), choć rekord ma status „otwarty” – dane wymagają odświeżenia.`, `The deadline has passed (${o.deadline.slice(0, 10)}) although the record still says “open” – the data needs refreshing.`), evidence: o.field_evidence?.deadline?.quote ?? null })
  }
  if (!E) return out
  // kraj wnioskodawcy – kraj grantodawcy nie przesądza o uprawnieniach
  if (E.applicant_countries?.length) {
    const ok = E.applicant_countries.includes('*') || E.applicant_countries.includes(home) || (E.applicant_countries.includes('EU27') && EU_COUNTRIES.some(([c]) => c === home))
    add({ id: 'kraj', dimension: 'formalny', label: tr('Kraj wnioskodawcy', 'Applicant country'), result: ok ? 'PASS' : 'FAIL', mandatory: true, detail: ok ? tr(`Nabór przyjmuje wnioskodawców z: ${countryList(E.applicant_countries)} – w tym z kraju: ${countryName(home)}.`, `The call accepts applicants from: ${countryList(E.applicant_countries)} – including ${countryName(home)}.`) : tr(`Wnioskować mogą tylko organizacje z: ${countryList(E.applicant_countries)}. Wasza organizacja: ${countryName(home)}. (Kraj grantodawcy nie decyduje o uprawnieniach.)`, `Only organisations from ${countryList(E.applicant_countries)} can apply. Your organisation: ${countryName(home)}. (The funder’s country does not decide eligibility.)`) })
  }
  // kategoria wnioskodawcy – porównanie przez kategorię ogólną formy prawnej z konfiguracji kraju organizacji
  const form = profileLegalForm(p)
  const cats = E.applicant_categories ?? null
  if (cats?.length || E.informal) {
    out.legal = true
    const label = tr('Forma prawna wnioskodawcy', 'Applicant’s legal form')
    if (!p || (!form && !p.orgType)) add({ id: 'status_prawny', dimension: 'formalny', label, result: 'UNKNOWN', mandatory: true, detail: tr('W profilu nie podano formy prawnej.', 'Your profile has no legal form.') })
    else if (informal) {
      const mode = E.informal ?? (cats?.includes('informal') ? 'direct' : 'no')
      if (mode === 'direct') add({ id: 'status_prawny', dimension: 'formalny', label: tr('Grupa nieformalna jako wnioskodawca', 'Informal group as applicant'), result: 'PASS', mandatory: true, detail: tr('Grupy nieformalne mogą aplikować bezpośrednio.', 'Informal groups can apply directly.') })
      else if (mode === 'via_sponsor') add({ id: 'status_prawny', dimension: 'formalny', label: tr('Grupa nieformalna jako wnioskodawca', 'Informal group as applicant'), result: p.fiscalSponsor?.name ? 'PASS' : 'UNKNOWN', mandatory: true, detail: p.fiscalSponsor?.name ? tr(`Możliwe przez organizację-patrona: ${p.fiscalSponsor.name}. Potwierdź, że spełnia warunki naboru.`, `Possible through your host organisation: ${p.fiscalSponsor.name}. Confirm that it meets the call’s conditions.`) : tr('Możliwe tylko przez organizację-patrona – wskażcie ją w profilu (patron musi spełniać warunki naboru).', 'Only possible through a host organisation – add it to your profile (the host must meet the call’s conditions).') })
      else add({ id: 'status_prawny', dimension: 'formalny', label: tr('Grupa nieformalna jako wnioskodawca', 'Informal group as applicant'), result: 'FAIL', mandatory: true, detail: tr(`Nabór wymaga zarejestrowanej organizacji (${(cats ?? []).map(catLabel).join(', ')}); grupy nieformalne nie mogą aplikować ani przez patrona.`, `The call requires a registered organisation (${(cats ?? []).map(catLabel).join(', ')}); informal groups cannot apply, not even through a host.`) })
    } else if (cats?.length) {
      const mine = form?.category ?? 'other'
      const ok = cats.includes(mine)
      add({ id: 'status_prawny', dimension: 'formalny', label, result: ok ? 'PASS' : 'FAIL', mandatory: true, detail: ok ? tr(`Uprawnieni: ${cats.map(catLabel).join(', ')} – w tym Wasza forma (${form ? form.local : '—'}).`, `Eligible: ${cats.map(catLabel).join(', ')} – including your legal form (${form ? form.local : '—'}).`) : tr(`Uprawnieni: ${cats.map(catLabel).join(', ')}. Wasza forma prawna (${form ? `${form.local} – ${catLabel(mine)}` : catLabel(mine)}) nie jest wśród nich.`, `Eligible: ${cats.map(catLabel).join(', ')}. Your legal form (${form ? `${form.local} – ${catLabel(mine)}` : catLabel(mine)}) is not among them.`) })
    }
  }
  if (!informal && p?.registrationStatus === 'in_registration' && (E.registration_required || E.informal === 'no')) add({ id: 'rejestracja', dimension: 'formalny', label: tr('Wpis do rejestru', 'Registration'), result: 'UNKNOWN', mandatory: true, detail: tr('Nabór wymaga zarejestrowanej organizacji, a Wasza jest w trakcie rejestracji – sprawdź, czy wpis nastąpi przed złożeniem wniosku, albo aplikujcie przez patrona.', 'The call requires a registered organisation and yours is still being registered – check whether registration will be completed before applying, or apply through a host.') })
  if (E.min_org_age_years != null && E.min_org_age_years > 0) {
    const founded = p?.foundedOn ? new Date(p.foundedOn) : null
    const years = founded && !isNaN(founded.getTime()) ? (now.getTime() - founded.getTime()) / (365.25 * 864e5) : null
    const res: CondResult = informal || years == null ? 'UNKNOWN' : years >= E.min_org_age_years ? 'PASS' : 'FAIL'
    add({ id: 'staz', dimension: 'formalny', label: tr('Okres działalności', 'Years of operation'), result: res, mandatory: true, detail: res === 'UNKNOWN' ? tr(`Wymagane co najmniej ${E.min_org_age_years} lat(a) działalności – w profilu brak daty rejestracji.`, `At least ${E.min_org_age_years} year(s) of operation required – your profile has no registration date.`) : tr(`Wymagane co najmniej ${E.min_org_age_years} lat(a); Wasza organizacja działa ok. ${Math.floor(years!)} lat(a).`, `At least ${E.min_org_age_years} year(s) required; your organisation has operated for about ${Math.floor(years!)} year(s).`) })
  }
  if (E.regions !== undefined) {
    out.location = true
    if (E.regions?.length) {
      const own = [p?.city, p?.projectLocation, p?.voivodeship].filter(Boolean).join(' ').toLowerCase()
      const hit = E.regions.some((r) => own.includes(r.toLowerCase()))
      add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Obszar realizacji', 'Project area'), result: own ? (hit ? 'PASS' : 'FAIL') : 'UNKNOWN', mandatory: true, detail: tr(`Nabór dotyczy: ${E.regions.join(', ')}; Wasza organizacja i projekt: ${own || 'brak danych'}.`, `The call covers: ${E.regions.join(', ')}; your organisation and project: ${own || 'no data'}.`) })
    }
  }
  return out
}

export function matchLive(o: LiveOpportunity, p: OrgProfile | null, fx: Fx | null = null, now: Date = new Date()): LiveMatch {
  NO_DATA = NO_DATA_TEXT()
  const conditions: Condition[] = []
  // kraj organizacji: Polska albo inny kraj UE (edycja europejska)
  // kraj organizacji: z profilu (a nie z wybranego regionu interfejsu); bez profilu – region
  const home = (p?.country || currentCountry()).toUpperCase()
  const homePl = countryName(home)
  const homePlName = EU_COUNTRIES.find(([c]) => c === home)?.[2] ?? 'Polska'
  const ev = (k: string) => o.field_evidence?.[k]?.quote ?? null
  const cp = o.source_metadata?.call_profile ?? {}
  const family = cp.family ?? 'inne'
  const informal = p?.orgType === 'grupa_nieformalna'
  const path = informalPathOf(o)
  const add = (c: Condition) => conditions.push(c)

  // ---------- A. bramki formalne ----------
  if (o.status === 'CLOSED' || o.status === 'CANCELLED') add({ id: 'termin', dimension: 'formalny', label: tr('Nabór dostępny', 'Call available'), result: 'FAIL', mandatory: true, detail: o.status_reason ?? tr('Nabór zamknięty.', 'The call is closed.'), evidence: ev('deadline') })
  else if (o.status === 'UNVERIFIED') add({ id: 'termin', dimension: 'formalny', label: tr('Nabór dostępny', 'Call available'), result: 'UNKNOWN', mandatory: true, detail: tr('Nie udało się potwierdzić terminu w oficjalnym źródle.', 'The deadline could not be confirmed in an official source.') })
  else add({ id: 'termin', dimension: 'formalny', label: tr('Nabór dostępny', 'Call available'), result: 'PASS', mandatory: true, detail: o.status_reason ?? '', evidence: ev('deadline') })
  const S = structuredGates(o, p, home, now, add, informal)

  const ea = o.eligible_applicants ?? []
  const kb = kbProgrammeFor(o)
  const kbDoc = kb?.docIds[0] ?? null
  const kbApplicant = kb && p?.orgType ? kb.applicants.find((a) => (KB_MODE_FOR[p.orgType] ?? [p.orgType]).includes(a.type)) : undefined
  const kbEligibility = kb?.facts.find((f) => /uprawnien/i.test(f.label))
  const europeanNgoOnly = /submitted by european ngos|-engo\b|european ngos/i.test(`${o.call_name ?? ''} ${o.call_reference ?? ''}`)
  if (!S.legal) {
  if (p?.orgType && europeanNgoOnly) add({ id: 'status_prawny', dimension: 'formalny', label: tr('Forma prawna wnioskodawcy', 'Applicant’s legal form'), result: 'FAIL', mandatory: true, detail: tr('Nabór jest przeznaczony dla europejskich organizacji pozarządowych (sieci działających w wielu krajach UE) – lokalna organizacja ani grupa nie może być wnioskodawcą.', 'The call is for European NGOs (networks active in many EU countries) – a local organisation or group cannot apply.'), evidence: o.call_name ?? null })
  else if (p?.orgType && kbApplicant && (ea.length === 0 && (o.informal_groups?.mode ?? 'unknown') === 'unknown')) {
    // warunek daty rejestracji („zarejestrowane przed …”) jest spełniony dopiero, gdy datę potwierdzi rejestr
    const needsRegDate = /zarejestrowan\p{L}* (przed|do)/iu.test(kbApplicant.note)
    const regDate = p.registry?.fields?.registeredAt?.[0]?.value
    const res: CondResult = kbApplicant.mode === 'not_eligible' ? 'FAIL' : needsRegDate && !regDate ? 'UNKNOWN' : 'PASS'
    add({ id: 'status_prawny', dimension: 'formalny', label: informal ? tr('Grupa nieformalna jako wnioskodawca', 'Informal group as applicant') : tr('Forma prawna wnioskodawcy', 'Applicant’s legal form'), result: res, mandatory: true, detail: `${kbApplicant.mode === 'with_partner' ? tr('Możliwe tylko z organizacją partnerską. ', 'Only possible with a partner organisation. ') : ''}${kbApplicant.note} ${tr('(oficjalne dokumenty programu w bazie wiedzy).', '(official programme documents in the knowledge base).')}${needsRegDate && kbApplicant.mode !== 'not_eligible' ? regDate ? tr(` Data rejestracji według KRS: ${regDate} – porównaj z warunkiem.`, ` Registration date according to the register: ${regDate} – compare with the condition.`) : tr(' Data rejestracji organizacji nie została potwierdzona w KRS – sprawdź ją przed złożeniem wniosku.', ' The registration date was not confirmed in the register – check it before applying.') : ''}`, evidence: kbEligibility ? `${kbEligibility.value} – „${kbEligibility.quote[1]}”` : kbDoc })
  } else if (!p?.orgType) add({ id: 'status_prawny', dimension: 'formalny', label: tr('Forma prawna wnioskodawcy', 'Applicant’s legal form'), result: 'UNKNOWN', mandatory: true, detail: tr('W profilu nie podano formy prawnej – uzupełnij ją, aby sprawdzić uprawnienia.', 'Your profile has no legal form – add it to check eligibility.') })
  else if (informal) {
    if (path === 'direct') add({ id: 'status_prawny', dimension: 'formalny', label: tr('Grupa nieformalna jako wnioskodawca', 'Informal group as applicant'), result: 'PASS', mandatory: true, detail: tr('Źródło dopuszcza grupy nieformalne bezpośrednio.', 'The source allows informal groups to apply directly.'), evidence: o.informal_groups?.evidence ?? ev('eligible_applicants') })
    else if (path === 'with_partner') add({ id: 'status_prawny', dimension: 'formalny', label: tr('Grupa nieformalna jako wnioskodawca', 'Informal group as applicant'), result: 'PASS', mandatory: true, detail: tr('Możliwe tylko przez organizację-patrona lub partnera – trzeba ją znaleźć przed złożeniem wniosku.', 'Only possible through a host organisation or partner – you need to find one before applying.'), evidence: o.informal_groups?.evidence ?? null })
    else if (path === 'registered_only' || path === 'other_entity') add({ id: 'status_prawny', dimension: 'formalny', label: tr('Grupa nieformalna jako wnioskodawca', 'Informal group as applicant'), result: 'FAIL', mandatory: true, detail: path === 'registered_only' ? tr('Wymagana zarejestrowana organizacja – grupa nieformalna nie jest równoważna stowarzyszeniu.', 'A registered organisation is required – an informal group is not equivalent to an association.') : tr('Wnioskodawcą musi być inny rodzaj podmiotu.', 'The applicant must be a different type of entity.'), evidence: o.informal_groups?.evidence ?? ev('eligible_applicants') })
    else if (o.country === 'UE') add({ id: 'status_prawny', dimension: 'formalny', label: tr('Grupa nieformalna jako wnioskodawca', 'Informal group as applicant'), result: 'FAIL', mandatory: true, detail: tr('Programy Komisji Europejskiej wymagają podmiotu prawnego zarejestrowanego w portalu (numer PIC) – grupa nieformalna nie może być wnioskodawcą.', 'European Commission programmes require a legal entity registered in the portal (PIC number) – an informal group cannot be the applicant.') })
    else add({ id: 'status_prawny', dimension: 'formalny', label: tr('Grupa nieformalna jako wnioskodawca', 'Informal group as applicant'), result: 'UNKNOWN', mandatory: true, detail: tr('Źródło nie mówi, czy grupy nieformalne mogą aplikować – sprawdź w regulaminie sekcję o uprawnionych wnioskodawcach.', 'The source does not say whether informal groups can apply – check the eligible applicants section of the rules.') })
  } else {
    // każda forma prawna ma własną listę: fundacja nie przechodzi przez nabór „tylko dla stowarzyszeń”, „inna forma” nie jest automatycznie NGO
    const has = (l: string) => ea.includes(l)
    const ngoAll = has('organizacje pozarządowe') || has('podmioty z art. 3 ust. 3')
    const t = p.orgType
    const excludedMe = ORG_EXCLUDED[t] && has(`wyłączone: ${ORG_EXCLUDED[t]}`)
    // poza Polską lista uprawnionych pochodzi z ekstrakcji tekstu w obcym języku: jeśli nie wymienia ŻADNEJ formy organizacji społecznej
    // (np. tylko szkoły i samorządy), mogła je przeoczyć – wtedy „do sprawdzenia”, nie odrzucenie
    const CIVIL = ['organizacje pozarządowe', 'fundacje', 'stowarzyszenia', 'stowarzyszenia zwykłe', 'grupy nieformalne', 'koła gospodyń wiejskich', 'spółdzielnie socjalne', 'podmioty z art. 3 ust. 3']
    const namesCivil = ea.some((l) => CIVIL.includes(l.replace(/^wyłączone: /, '')))
    const KNOWN = [...CIVIL, 'jednostki samorządu terytorialnego', 'szkoły i placówki oświatowe', 'osoby fizyczne', 'przedsiębiorstwa']
    // wpis spoza znanych kategorii (np. surowy tekst „Vereine”) – nie umiemy go ocenić, więc nie odrzucamy
    const unknownEntry = ea.some((l) => !KNOWN.includes(l.replace(/^wyłączone: /, '')))
    const uncertainForeign = (home !== 'PL' && !namesCivil) || unknownEntry
    const res0: CondResult = !ea.length ? 'UNKNOWN'
      : excludedMe ? 'FAIL'
      : t === 'fundacja' ? (ngoAll || has('fundacje') ? 'PASS' : 'FAIL')
      : t === 'stowarzyszenie' ? (ngoAll || has('stowarzyszenia') ? 'PASS' : 'FAIL')
      : t === 'stowarzyszenie_zwykle' ? (has('stowarzyszenia zwykłe') || has('organizacje pozarządowe') ? 'PASS' : has('stowarzyszenia') ? 'UNKNOWN' : 'FAIL')
      : 'UNKNOWN'
    const res: CondResult = res0 === 'FAIL' && !excludedMe && uncertainForeign ? 'UNKNOWN' : res0
    const label = ORG_LABEL[t] ?? tr('Wasza forma prawna', 'Your legal form')
    const detail = !ea.length ? tr('Źródło nie wymienia uprawnionych wnioskodawców – sprawdź regulamin.', 'The source does not list eligible applicants – check the rules.')
      : res === 'PASS' ? `${tr('Uprawnieni', 'Eligible')}: ${applicantList(ea)}.`
      : excludedMe ? tr(`Regulamin wyklucza tę formę prawną (${applicantLabel(ORG_EXCLUDED[t])}) – ${label.toLowerCase()} nie może złożyć wniosku.`, `The rules exclude this legal form (${applicantLabel(ORG_EXCLUDED[t])}) – ${label.toLowerCase()} cannot apply.`)
      : res === 'FAIL' ? tr(`Uprawnieni według źródła: ${applicantList(ea)} – ${label.toLowerCase()} nie jest wśród nich.`, `Eligible according to the source: ${applicantList(ea)} – ${label.toLowerCase()} is not among them.`)
      : t === 'stowarzyszenie_zwykle' ? tr(`Uprawnieni: ${applicantList(ea)} – sprawdź w regulaminie, czy obejmuje to stowarzyszenia zwykłe (bez osobowości prawnej).`, `Eligible: ${applicantList(ea)} – check in the rules whether this includes unregistered associations (without legal personality).`)
      : tr(`Uprawnieni: ${applicantList(ea)} – sprawdź w regulaminie, czy Wasza forma prawna jest wśród nich.`, `Eligible: ${applicantList(ea)} – check in the rules whether your legal form is among them.`)
    if (ea.length) add({ id: 'status_prawny', dimension: 'formalny', label: tr('Forma prawna wnioskodawcy', 'Applicant’s legal form'), result: res, mandatory: true, detail, evidence: ev('eligible_applicants') })
    else add({ id: 'status_prawny', dimension: 'formalny', label: tr('Forma prawna wnioskodawcy', 'Applicant’s legal form'), result: 'UNKNOWN', mandatory: true, detail: tr('Źródło nie wymienia uprawnionych wnioskodawców – sprawdź regulamin.', 'The source does not list eligible applicants – check the rules.') })
  }
  }

  const cascade = cp.cascade
  if (!S.location) {
  if (cascade?.countries?.length) add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Kraj organizacji', 'Organisation’s country'), result: cascade.countries.includes(homePlName) ? 'PASS' : 'FAIL', mandatory: true, detail: tr(`Nabór kaskadowy projektu ${cascade.project ?? 'UE'}${cascade.organizer ? ` (organizator: ${cascade.organizer})` : ''} jest skierowany do organizacji z krajów: ${cascade.countries.join(', ')}.${cascade.countries.includes(homePlName) ? '' : (home === 'PL' ? ' Organizacje z Polski nie są wymienione.' : ` Organizacje z kraju ${homePl} nie są wymienione.`)}`, `The cascade call of project ${cascade.project ?? 'EU'}${cascade.organizer ? ` (organiser: ${cascade.organizer})` : ''} is open to organisations from: ${cascade.countries.map((c) => EU_COUNTRIES.find((r) => r[2] === c)?.[1] ?? c).join(', ')}.${cascade.countries.includes(homePlName) ? '' : ` Organisations from ${homePl} are not listed.`}`), evidence: cp.summary?.slice(0, 300) ?? null })
  else if (o.region && NATIONWIDE.test(o.region) && !voivodeshipsIn(o.region).length) add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Obszar realizacji', 'Project area'), result: 'PASS', mandatory: true, detail: tr(`Nabór ogólnopolski (${o.region}).`, `Nationwide call (${o.region}).`), evidence: ev('region') })
  else if (o.region) {
    const vs = voivodeshipsIn(o.region)
    const places = vs.length ? [] : placesIn(o.region)
    const own = [p?.city, p?.projectLocation].filter(Boolean).join(', ')
    const ownPlaces = ownPlaceStems(p?.city, p?.projectLocation)
    if (vs.length && !p?.voivodeship) add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Obszar realizacji', 'Project area'), result: 'UNKNOWN', mandatory: true, detail: tr(`Nabór dotyczy: ${o.region}. W profilu nie podano województwa – uzupełnij je, aby to sprawdzić.`, `The call covers: ${o.region}. Your profile has no region – add it to check this.`), evidence: ev('region') })
    else if (vs.length) add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Obszar realizacji', 'Project area'), result: vs.includes(p!.voivodeship) ? 'PASS' : 'FAIL', mandatory: true, detail: vs.includes(p!.voivodeship) ? tr(`Nabór obejmuje woj. ${p!.voivodeship}.`, `The call covers the ${p!.voivodeship} region.`) : tr(`Nabór jest ograniczony do: ${vs.map((v) => `woj. ${v}`).join(', ')}; Wasza organizacja: woj. ${p!.voivodeship}.`, `The call is limited to: ${vs.join(', ')}; your organisation: ${p!.voivodeship}.`), evidence: ev('region') ?? o.region })
    else if (places.length && !ownPlaces.length) add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Obszar realizacji', 'Project area'), result: 'UNKNOWN', mandatory: true, detail: tr(`Nabór dotyczy: ${o.region}. W profilu nie podano miejscowości – sprawdź, czy działacie na tym terenie.`, `The call covers: ${o.region}. Your profile has no town – check whether you work in this area.`), evidence: ev('region') })
    else if (places.length) {
      const hit = placeMatches(places, ownPlaces)
      add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Obszar realizacji', 'Project area'), result: hit ? 'PASS' : 'FAIL', mandatory: true, detail: hit ? tr(`Nabór dotyczy: ${o.region} – tak jak Wasz projekt.`, `The call covers: ${o.region} – same as your project.`) : tr(`Nabór jest ograniczony do: ${o.region}; Wasza organizacja i projekt: ${own}.`, `The call is limited to: ${o.region}; your organisation and project: ${own}.`), evidence: ev('region') ?? o.region })
    } else add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Obszar realizacji', 'Project area'), result: 'UNKNOWN', mandatory: true, detail: tr(`Obszar naboru: ${o.region} – sprawdź, czy obejmuje Wasz projekt.`, `Call area: ${o.region} – check whether it covers your project.`), evidence: ev('region') })
  }
  else if ((o.country ?? 'PL') === home && o.country !== 'UE') add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Obszar realizacji', 'Project area'), result: 'PASS', mandatory: true, detail: tr('Źródło nie ogranicza obszaru naboru (sprawdź w regulaminie, czy środki nie są dzielone na województwa lub gminy).', 'The source does not restrict the call area (check the rules in case funds are split by region or municipality).') })
  else add({ id: 'lokalizacja', dimension: 'formalny', label: tr('Obszar realizacji', 'Project area'), result: 'UNKNOWN', mandatory: true, detail: o.country === 'UE' ? tr(`Program UE – ${homePl} jest państwem członkowskim, ale warunki dotyczące krajów partnerów trzeba sprawdzić w dokumentacji.`, `EU programme – ${homePl} is a member state, but conditions about partner countries must be checked in the documentation.`) : tr('Brak informacji o obszarze.', 'No information about the area.') })
  }

  // ---------- typ projektu (istota programu) ----------
  const pc = projectConcepts(p)
  // projekt jest lokalny także wtedy, gdy organizacja działa w konkretnym mieście (a nie ogólnopolsko)
  const nationalProject = /^\s*polska\b|ogólnopolsk|cały kraj|całej polsce|nationwide|whole country|national/i.test(p?.projectLocation ?? '')
  const localProject = pc.some((c) => ['lokalne', 'dzieci', 'przestrzen', 'wolontariat'].includes(c.id)) || (!!(p?.city || p?.projectLocation) && !nationalProject)
  if (/large[- ]scale|european (sport )?events?\b/i.test(`${o.call_name ?? ''} ${o.programme_name ?? ''}`) && localProject) add({ id: 'typ_projektu', dimension: 'tematyczny', label: tr('Skala projektu', 'Project scale'), result: 'FAIL', mandatory: true, detail: tr('To nabór na przedsięwzięcia o skali europejskiej (wiele krajów, duże wydarzenia) – nie finansuje lokalnych projektów jednej organizacji.', 'This call is for European-scale undertakings (many countries, large events) – it does not fund local projects of a single organisation.') })
  if (RESEARCH_FAMILY.has(family) && localProject) add({ id: 'typ_projektu', dimension: 'tematyczny', label: tr('Rodzaj projektu', 'Project type'), result: 'FAIL', mandatory: true, detail: tr(`To ${FAMILY_LABEL[family]}${cp.action_types ? ` (${cp.action_types})` : ''}. Nie finansuje lokalnych inicjatyw społecznych – wspólne ogólne słowa w opisie nie oznaczają dopasowania.`, `This is a ${FAMILY_LABEL[family]}${cp.action_types ? ` (${cp.action_types})` : ''}. It does not fund local community initiatives – shared general words in the description do not mean a match.`) })

  const region = `${o.call_name ?? ''}`.match(PARTNER_REGION)?.[1]
  const projectAbroad = PARTNER_REGION.test(lc([p?.projectLocation, p?.projectActivities, p?.projectTitle]))
  if (region && !projectAbroad) add({ id: 'typ_projektu', dimension: 'tematyczny', label: tr('Zasięg geograficzny projektu', 'Geographic scope of the project'), result: 'FAIL', mandatory: true, detail: tr(`Nabór dotyczy współpracy z organizacjami z regionu ${REGION_PL[region.toLowerCase()] ?? region} – Wasz projekt jest realizowany ${p?.projectLocation ? `tu: ${p.projectLocation}` : `w kraju: ${homePl}`} i nie przewiduje takich partnerów.`, `The call is about cooperation with organisations from ${region} – your project takes place ${p?.projectLocation ? `in ${p.projectLocation}` : `in ${homePl}`} and has no such partners.`) })

  // ---------- C. finansowy ----------
  const need = p?.fundingNeeded != null && p.fundingNeeded > 0 ? p.fundingNeeded : null // 0 zł = nie podano kwoty
  // potrzeba projektu jest w walucie budżetu organizacji (PLN w Polsce, EUR w pozostałych krajach – albo wybranej w profilu);
  // kwoty naboru zostają w oryginalnej walucie i są przeliczane wyłącznie do porównania – po kursach referencyjnych EBC z datą
  const needCur: CurrencyCode = isCurrency(p?.budgetCurrency) ? p!.budgetCurrency! : defaultBudgetCurrency(p?.country || home)
  // waluta naboru: z rekordu; rekordy bez waluty – tylko polskie strony (PLN, dane sprzed zapisu waluty) i portal KE (EUR)
  const callCur: string | null = o.currency ?? (o.country === 'PL' || (!o.country && home === 'PL') ? 'PLN' : o.country === 'UE' ? 'EUR' : null)
  const conv = callCur ? convertRange(o.grant_min, o.grant_max, callCur, needCur, fx) : { ok: false as const, reason: 'invalid_currency' as const }
  const converted = !!callCur && callCur !== needCur
  const rate = conv.ok ? conv.rate : null
  const minPln = conv.ok ? conv.min : null
  const maxPln = conv.ok ? conv.max : null
  const fxNote = converted && conv.ok ? tr(` Przeliczenie orientacyjne po kursie referencyjnym EBC z ${conv.rateDate ?? '—'} (1 ${callCur} = ${conv.rate.toFixed(4)} ${needCur}); obowiązuje kwota w ${callCur}.`, ` Indicative conversion at the ECB reference rate of ${conv.rateDate ?? '—'} (1 ${callCur} = ${conv.rate.toFixed(4)} ${needCur}); the ${callCur} amount applies.`) : ''
  const pln = (n: number | null) => formatMoney(n == null ? null : Math.round(n), needCur)
  const money = (n: number | null, cur: string | null) => formatMoney(n, cur)
  let finNote = ''
  if (need == null) { finNote = tr('W profilu nie podano potrzebnej kwoty.', 'Your profile has no funding amount.'); add({ id: 'kwota', dimension: 'finansowy', label: tr('Wnioskowana kwota', 'Requested amount'), result: 'UNKNOWN', mandatory: true, detail: finNote }) }
  else if (o.grant_min == null && o.grant_max == null && kb && (kb.minGrant != null || kb.maxGrant != null) && kb.currency === 'PLN' && needCur === 'PLN') {
    const kbFact = kb.facts.find((f) => /kwota/i.test(f.label))
    const ev2 = kbFact ? `${kbFact.value} – „${kbFact.quote[1]}”` : kbDoc
    if (kb.minGrant != null && kb.minGrant > need * 1.5) { finNote = tr(`Minimalna dotacja według dokumentów programu to ${pln(kb.minGrant)}, a potrzebujecie ${pln(need)} – skala nie odpowiada projektowi.`, `The minimum grant according to the programme documents is ${pln(kb.minGrant)}, while you need ${pln(need)} – the scale does not fit the project.`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Skala finansowania', 'Funding scale'), result: 'FAIL', mandatory: true, detail: finNote, evidence: ev2 }) }
    else if (kb.minGrant != null && need < kb.minGrant) { finNote = tr(`Potrzebujecie ${pln(need)}, a minimalna dotacja według dokumentów programu to ${pln(kb.minGrant)} – trzeba rozszerzyć projekt albo wybrać inny nabór.`, `You need ${pln(need)}, but the minimum grant according to the programme documents is ${pln(kb.minGrant)} – expand the project or choose another call.`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Wnioskowana kwota', 'Requested amount'), result: 'FAIL', mandatory: true, detail: finNote, evidence: ev2 }) }
    else if (kb.maxGrant != null && need > kb.maxGrant) { finNote = tr(`Potrzebujecie ${pln(need)}, a maksimum według dokumentów programu to ${pln(kb.maxGrant)}.`, `You need ${pln(need)}, but the maximum according to the programme documents is ${pln(kb.maxGrant)}.`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Wnioskowana kwota', 'Requested amount'), result: 'FAIL', mandatory: true, detail: finNote, evidence: ev2 }) }
    else { finNote = tr(`${pln(need)} mieści się w zakresie ${pln(kb.minGrant)} – ${pln(kb.maxGrant)} według dokumentów programu.`, `${pln(need)} is within the range ${pln(kb.minGrant)} – ${pln(kb.maxGrant)} according to the programme documents.`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Wnioskowana kwota', 'Requested amount'), result: 'PASS', mandatory: true, detail: finNote, evidence: ev2 }) }
  }
  else if (o.grant_min == null && o.grant_max == null) { finNote = tr('Źródło nie podaje kwot na projekt – wymaga weryfikacji w regulaminie.', 'The source gives no amounts per project – check the rules.'); add({ id: 'kwota', dimension: 'finansowy', label: tr('Wnioskowana kwota', 'Requested amount'), result: 'UNKNOWN', mandatory: true, detail: finNote }) }
  else if (!rate) { finNote = !callCur || (!conv.ok && conv.reason === 'invalid_currency') ? tr(`Waluta kwot naboru jest nieznana lub nieobsługiwana (${money(o.grant_min, o.currency)} – ${money(o.grant_max, o.currency)}) – nie porównujemy jej z potrzebą projektu.`, `The currency of the call’s amounts is unknown or unsupported (${money(o.grant_min, o.currency)} – ${money(o.grant_max, o.currency)}) – we don’t compare it with your project’s need.`) : tr(`Kwoty w ${callCur} (${money(o.grant_min, callCur)} – ${money(o.grant_max, callCur)}) – brak kursu referencyjnego EBC do porównania z budżetem w ${needCur}.`, `Amounts in ${callCur} (${money(o.grant_min, callCur)} – ${money(o.grant_max, callCur)}) – no ECB reference rate available to compare with your ${needCur} budget.`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Wnioskowana kwota', 'Requested amount'), result: 'UNKNOWN', mandatory: true, detail: finNote }) }
  else if (minPln != null && minPln > need * 1.5) { finNote = tr(`Minimalne dofinansowanie na projekt to ${money(o.grant_min, o.currency)}${converted ? ` (ok. ${pln(minPln)})` : ''}, a potrzebujecie ${pln(need)} – skala programu nie odpowiada projektowi.${fxNote}`, `The minimum grant per project is ${money(o.grant_min, o.currency)}${converted ? ` (approx. ${pln(minPln)})` : ''}, while you need ${pln(need)} – the programme’s scale does not fit the project.${fxNote}`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Skala finansowania', 'Funding scale'), result: 'FAIL', mandatory: true, detail: finNote, evidence: ev('grant_min') ?? ev('grant_max') }) }
  else if (minPln != null && need < minPln) { finNote = tr(`Potrzebujecie ${pln(need)}, a minimalne dofinansowanie na projekt to ${money(o.grant_min, o.currency)}${converted ? ` (ok. ${pln(minPln)})` : ''} – trzeba rozszerzyć projekt albo wybrać inny nabór.${fxNote}`, `You need ${pln(need)}, but the minimum grant per project is ${money(o.grant_min, o.currency)}${converted ? ` (approx. ${pln(minPln)})` : ''} – expand the project or choose another call.${fxNote}`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Wnioskowana kwota', 'Requested amount'), result: 'FAIL', mandatory: true, detail: finNote, evidence: ev('grant_min') }) }
  else if (minPln == null && maxPln != null && need > 0 && maxPln >= need * 50) { finNote = tr(`Maksimum na projekt to ${money(o.grant_max, o.currency)}${converted ? ` (ok. ${pln(maxPln)})` : ''} – ok. ${Math.round(maxPln / need)} razy więcej niż Wasza potrzeba (${pln(need)}), a minimalna kwota nie jest podana. Sprawdź, czy program nie finansuje głównie dużo większych projektów.${fxNote}`, `The maximum per project is ${money(o.grant_max, o.currency)}${converted ? ` (approx. ${pln(maxPln)})` : ''} – about ${Math.round(maxPln / need)} times your need (${pln(need)}), and no minimum is given. Check whether the programme mainly funds much larger projects.${fxNote}`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Skala finansowania', 'Funding scale'), result: 'UNKNOWN', mandatory: true, detail: finNote, evidence: ev('grant_max') }) }
  else if (maxPln != null && need > maxPln) { finNote = tr(`Potrzebujecie ${pln(need)}, a maksimum na projekt to ${money(o.grant_max, o.currency)}${converted ? ` (ok. ${pln(maxPln)})` : ''} – trzeba ograniczyć zakres lub połączyć źródła.${fxNote}`, `You need ${pln(need)}, but the maximum per project is ${money(o.grant_max, o.currency)}${converted ? ` (approx. ${pln(maxPln)})` : ''} – reduce the scope or combine sources.${fxNote}`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Wnioskowana kwota', 'Requested amount'), result: 'FAIL', mandatory: true, detail: finNote, evidence: ev('grant_max') }) }
  else { finNote = tr(`${pln(need)} mieści się w zakresie ${money(o.grant_min, o.currency)} – ${money(o.grant_max, o.currency)} na projekt.${fxNote}`, `${pln(need)} is within the range ${money(o.grant_min, o.currency)} – ${money(o.grant_max, o.currency)} per project.${fxNote}`); add({ id: 'kwota', dimension: 'finansowy', label: tr('Wnioskowana kwota', 'Requested amount'), result: 'PASS', mandatory: true, detail: finNote, evidence: ev('grant_max') }) }

  // ---------- D. operacyjny ----------
  // grupa nieformalna z dozwoloną ścieżką przez patrona nie tworzy konsorcjum sama – w partnerstwie występuje patron
  const sponsorRoute = informal && (path === 'with_partner' || o.eligibility?.informal === 'via_sponsor')
  if (cp.requires_consortium || o.eligibility?.partnership) add({ id: 'konsorcjum', dimension: 'operacyjny', label: tr('Wymagane konsorcjum / partnerzy', 'Consortium / partners required'), result: informal && !sponsorRoute ? 'FAIL' : 'UNKNOWN', mandatory: true, detail: sponsorRoute ? tr('Nabór wymaga partnerstwa – grupa nieformalna może w nim uczestniczyć tylko przez organizację-patrona. Potwierdź skład partnerstwa.', 'The call requires a partnership – an informal group can only take part through its host organisation. Confirm the partnership.') : informal ? tr('Nabór wymaga konsorcjum organizacji – grupa nieformalna nie może go utworzyć ani w nim uczestniczyć.', 'The call requires a consortium of organisations – an informal group cannot form or join one.') : tr('Nabór wymaga konsorcjum lub partnerów – potwierdź, że je macie.', 'The call requires a consortium or partners – confirm that you have them.'), evidence: cp.consortium_evidence ?? null })
  else if (o.country === 'UE' && cp.requires_consortium !== false) add({ id: 'konsorcjum', dimension: 'operacyjny', label: tr('Partnerzy z innych krajów', 'Partners from other countries'), result: 'UNKNOWN', mandatory: true, detail: tr(`Nabory zarządzane centralnie przez Komisję Europejską zwykle wymagają partnerstwa organizacji z kilku krajów${localProject ? ', a Wasz projekt jest lokalny' : ''}. Sprawdź w dokumentacji naboru, czy pojedyncza organizacja może złożyć wniosek, i czy macie partnerów zagranicznych.`, `Calls managed centrally by the European Commission usually require a partnership of organisations from several countries${localProject ? ', and your project is local' : ''}. Check in the call documents whether a single organisation can apply and whether you have partners abroad.`) })
  else if (o.partnership && !o.eligibility?.partnership) add({ id: 'partnerstwo', dimension: 'operacyjny', label: tr('Wymogi partnerstwa', 'Partnership requirements'), result: 'UNKNOWN', mandatory: true, detail: tr('Nabór stawia wymogi partnerskie – potwierdź, że je spełniacie.', 'The call has partnership requirements – confirm that you meet them.'), evidence: o.partnership })
  const months = Number(o.max_duration?.match(/(\d+)\s*(miesięcy|miesiące|months)/i)?.[1] ?? NaN)
  if (!Number.isNaN(months) && p?.projectDurationMonths) add({ id: 'czas', dimension: 'operacyjny', label: tr('Czas trwania projektu', 'Project duration'), result: p.projectDurationMonths <= months ? 'PASS' : 'FAIL', mandatory: true, detail: tr(`Projekt: ${p.projectDurationMonths} mies.; maksimum: ${months} mies.`, `Project: ${p.projectDurationMonths} months; maximum: ${months} months.`), evidence: o.max_duration })
  if (o.own_contribution) add({ id: 'wklad', dimension: 'operacyjny', label: tr('Wkład własny', 'Co-funding'), result: /nie jest wymagany|not required/i.test(o.own_contribution) ? 'PASS' : p?.ownContribution === 'brak' ? 'FAIL' : 'UNKNOWN', mandatory: false, detail: o.own_contribution, evidence: ev('own_contribution') })

  const failed = conditions.filter((c) => c.mandatory && c.result === 'FAIL')
  const eligibility: CondResult = failed.length ? 'FAIL' : conditions.some((c) => c.mandatory && c.result === 'UNKNOWN') ? 'UNKNOWN' : 'PASS'

  // ---------- B. tematyczny – istota programu ----------
  const callText = lc([o.call_name, o.programme_name, o.themes, cp.summary, cp.tags, cp.programme])
  // sam tytuł naboru nie wystarcza do oceny tematycznej – potrzebny opis celu z oficjalnego źródła, tematy z portalu albo dokumenty w bazie wiedzy
  const description = lc([cp.summary, kb?.sector, kb?.name])
  const enough = description.replace(/\s+/g, ' ').length >= 60
  const callFolded = foldPl(callText)
  const matched = pc.filter((c) => conceptIn(c, callText, callFolded))
  const total = pc.reduce((a, c) => a + c.w, 0)
  const got = matched.reduce((a, c) => a + c.w, 0)
  const specific = matched.filter((c) => c.w >= 2)
  let thematicScore: number | null = null
  let generalProgramme = false
  let thematicExpl = NO_DATA
  if (!pc.length) thematicExpl = tr('Opis projektu w profilu jest zbyt krótki, aby ocenić dopasowanie tematyczne.', 'The project description in your profile is too short to assess thematic fit.')
  else if (enough) {
    thematicScore = Math.min(100, Math.round((got / Math.max(1, Math.min(total, 9))) * 100))
    if (!specific.length) thematicScore = Math.min(thematicScore, 20)
    // ogólne pojęcia (lokalne, edukacja, dzieci…) nie wystarczą, jeśli projekt ma własne, konkretne tematy i żaden nie pasuje
    const core = pc.filter((c) => c.w >= 3 && !BROAD.has(c.id))
    if (core.length && !matched.some((c) => core.includes(c))) thematicScore = Math.min(thematicScore, 30)
    // premia za mały grant lokalny tylko przy wspólnym KONKRETNYM temacie – nie może podnieść dopasowania po samych ogólnikach ponad próg
    if (cp.family === 'male_granty_lokalne' && localProject && specific.length) thematicScore = Math.min(100, thematicScore + 15)
    const projText = lc([p?.projectTitle, p?.projectProblem, p?.projectActivities, p?.mission])
    const focus = PROGRAMME_FOCUS.find((f) => f.re.test(`${o.programme_name ?? ''} ${o.call_name ?? ''}`) && !f.project.test(projText) && !new RegExp(foldPl(f.project.source), f.project.flags).test(foldPl(projText)))
    if (focus) thematicScore = Math.min(thematicScore, 25)
    // programy ogólne dla organizacji (rozwój instytucjonalny, dobro wspólne) – temat projektu nie jest kryterium dostępu
    const generalNgo = kb && /rozwój instytucjonalny|dobra wspólnego|organizacje obywatelskie|NOWEFIO|PROO/i.test(`${kb.sector ?? ''} ${kb.name} ${kb.programme}`)
    // bez żadnego wspólnego konkretnego tematu program ogólny jest „do sprawdzenia”: finansuje rozwój organizacji, nie ten projekt
    // temat projektu nie jest tu kryterium – oceniamy jednakowo każdą uprawnioną organizację (bez szumu z list sfer pożytku publicznego w regulaminie)
    if (generalNgo && !focus) { generalProgramme = true; thematicScore = 60 }
    thematicExpl = generalNgo && !focus ? tr(`${kb!.name}: program wspiera organizacje obywatelskie niezależnie od tematu ich działalności – oceniana jest jakość planu i potencjał organizacji, nie zbieżność tematyczna. Finansuje rozwój organizacji (zespół, strategia, zaplecze), a nie dowolny projekt – sprawdźcie, czy Wasze działania da się tak przedstawić.`, `${kb!.name}: the programme supports civic organisations regardless of their theme – it assesses the quality of the plan and the organisation’s potential, not thematic fit. It funds organisational development (team, strategy, facilities), not any project – check whether your activities can be framed that way.`) : focus ? tr(`Program służy przede wszystkim celowi: ${focus.label}. Wasz projekt go nie dotyczy – wspólne słowa w opisie (np. ${matched.slice(0, 2).map((c) => c.label).join(', ') || 'ogólne pojęcia'}) nie oznaczają dopasowania.`, `The programme mainly serves: ${focus.label}. Your project is not about this – shared words in the description (e.g. ${matched.slice(0, 2).map((c) => c.label).join(', ') || 'general terms'}) do not mean a match.`) : matched.length ? tr(`Program dotyczy: ${matched.map((c) => c.label).join(', ')}.${!specific.length ? ' To tylko ogólne pojęcia – nie wystarczają do dopasowania.' : ''}`, `The programme covers: ${matched.map((c) => c.label).join(', ')}.${!specific.length ? ' These are only general terms – not enough for a match.' : ''}`) : tr('Cele i opis programu nie odpowiadają tematyce projektu.', 'The programme’s goals and description do not match the project’s theme.')
  }

  const finScore = conditions.find((c) => c.id === 'kwota')?.result === 'PASS' ? 100 : conditions.find((c) => c.id === 'kwota')?.result === 'UNKNOWN' ? 50 : 0
  const opsFail = conditions.some((c) => c.dimension === 'operacyjny' && c.result === 'FAIL')
  const opsUnknown = conditions.some((c) => c.dimension === 'operacyjny' && c.result === 'UNKNOWN')
  const opsScore = opsFail ? 0 : opsUnknown ? 60 : 100
  const formalScore = eligibility === 'PASS' ? 100 : eligibility === 'UNKNOWN' ? 60 : 0

  const parts: RelevancePart[] = thematicScore == null ? [] : [
    { id: 'tematyczny', label: tr('Tematyka i cel programu', 'Programme theme and goal'), points: Math.round(thematicScore * 0.5), max: 50, explanation: thematicExpl },
    { id: 'finansowy', label: tr('Kwota i skala', 'Amount and scale'), points: Math.round(finScore * 0.25), max: 25, explanation: finNote },
    { id: 'operacyjny', label: tr('Wykonalność (partnerstwo, czas)', 'Feasibility (partnership, time)'), points: Math.round(opsScore * 0.15), max: 15, explanation: opsFail ? tr('Wymogi realizacji są niespełnione.', 'Implementation requirements are not met.') : opsUnknown ? tr('Część wymogów realizacji trzeba potwierdzić.', 'Some implementation requirements need confirming.') : tr('Brak wykrytych przeszkód organizacyjnych.', 'No organisational obstacles detected.') },
    { id: 'formalny', label: tr('Warunki formalne', 'Formal conditions'), points: Math.round(formalScore * 0.1), max: 10, explanation: eligibility === 'PASS' ? tr('Warunki formalne spełnione.', 'Formal conditions are met.') : tr('Część warunków formalnych jest niepotwierdzona.', 'Some formal conditions are unconfirmed.') },
  ]
  const relevance = failed.length || thematicScore == null || o.status === 'UNVERIFIED' ? null : parts.reduce((a, x) => a + x.points, 0)
  // nabór bez potwierdzonego terminu w oficjalnym źródle nie jest rekomendowany – nie wiemy, czy w ogóle można aplikować
  // program rozwoju organizacji (PROO, NOWEFIO) nie jest „bardzo dobrym” dopasowaniem konkretnego projektu – temat nie był oceniany
  const recommendation: Recommendation = failed.length ? 'niedostepny' : thematicScore == null || o.status === 'UNVERIFIED' ? 'brak_danych' : thematicScore < 35 ? 'slabe' : eligibility === 'UNKNOWN' ? 'do_sprawdzenia' : (relevance ?? 0) >= 80 && !generalProgramme ? 'bardzo_dobry' : 'polecany'

  const why = [
    generalProgramme ? tr('Program ogólny dla organizacji obywatelskich – temat działalności nie ogranicza dostępu; finansuje rozwój organizacji.', 'A general programme for civic organisations – your theme does not limit access; it funds organisational development.') : specific.length ? tr(`Program wspiera ${specific.map((c) => c.label).join(', ')} – tak jak Wasz projekt.`, `The programme supports ${specific.map((c) => c.label).join(', ')} – like your project.`) : '',
    cp.family === 'male_granty_lokalne' ? tr('To nabór małych grantów dla inicjatyw lokalnych.', 'This is a small-grants call for local initiatives.') : '',
    conditions.find((c) => c.id === 'kwota')?.result === 'PASS' ? tr('Potrzebna kwota mieści się w zakresie dofinansowania.', 'The amount you need is within the funding range.') : '',
    informal && path === 'direct' ? tr('Grupy nieformalne mogą aplikować bezpośrednio.', 'Informal groups can apply directly.') : '',
  ].filter(Boolean)
  const problems = failed.map((c) => `${c.label}: ${c.detail}`)
  if (o.conflicts?.length) problems.push(tr('Źródła podają rozbieżne dane – sprawdź szczegóły naboru.', 'Sources give conflicting data – check the call details.'))
  if (o.stale) problems.push(tr('Dane mogą być nieaktualne – zweryfikuj nabór przed użyciem.', 'Data may be out of date – re-check the call before using it.'))
  const missing = conditions.filter((c) => c.result === 'UNKNOWN').map((c) => `${c.label}: ${c.detail}`)
  const howToApply = [o.submission_method ?? tr('Sposób składania nie został odnaleziony – sprawdź ogłoszenie.', 'The submission method was not found – check the announcement.'), ...(o.documents ?? []).filter((d) => ['regulamin', 'ogloszenie', 'formularz', 'instrukcja'].includes(d.type)).slice(0, 4).map((d) => `${tr('Przeczytaj', 'Read')}: ${d.title}`)]
  const summary = failed.length
    ? `${tr('Nie dla tego projektu – niespełniony warunek', 'Not for this project – condition not met')}: ${failed.map((c) => c.label.toLowerCase()).join(', ')}.`
    : o.status === 'UNVERIFIED' ? tr('Nie potwierdzono w oficjalnym źródle, że nabór jest otwarty (brak aktualnego terminu) – nie rekomendujemy go, dopóki tego nie sprawdzisz.', 'It was not confirmed in an official source that the call is open (no current deadline) – we don’t recommend it until you check.')
    : thematicScore == null ? NO_DATA
    : recommendation === 'slabe' ? tr('Słabe dopasowanie tematyczne – program ma inny cel niż Wasz projekt.', 'Weak thematic fit – the programme has a different goal from your project.')
    : `${why[0] ?? tr('Program jest zbieżny z projektem.', 'The programme fits the project.')}${eligibility === 'UNKNOWN' ? tr(' Część warunków formalnych trzeba potwierdzić.', ' Some formal conditions need confirming.') : ''}`
  return { eligibility, conditions, informalPath: informal ? path : 'nie_dotyczy', relevance, parts, recommendation, thematic: { score: thematicScore, matched: generalProgramme ? [] : matched.map((c) => c.label), missing: generalProgramme ? [] : pc.filter((c) => !matched.includes(c)).map((c) => c.label), explanation: thematicExpl }, financial: { needPln: need, minPln, maxPln, note: finNote, needCurrency: needCur, callCurrency: callCur, rate, rateDate: conv.ok ? conv.rateDate : null, rateSource: conv.ok ? conv.source : null }, why, problems, missing, howToApply, summary }
}

const ORDER: Record<Recommendation, number> = { bardzo_dobry: 0, polecany: 1, do_sprawdzenia: 2, brak_danych: 3, slabe: 4, niedostepny: 5 }
/** Ranking: najpierw nabory dostępne i trafne; formalnie niedostępne zawsze na końcu. */
/** Ranking: rekomendacja, wynik, a przy remisie – bliższy termin, potem identyfikator (kolejność nie zależy od kolejności danych wejściowych). */
export const rankMatches = <T extends { m: LiveMatch; o?: { id: string; deadline?: string | null } }>(xs: T[]) => [...xs].sort((a, b) =>
  ORDER[a.m.recommendation] - ORDER[b.m.recommendation] || (b.m.relevance ?? -1) - (a.m.relevance ?? -1)
  || (a.o?.deadline ?? '9999').localeCompare(b.o?.deadline ?? '9999') || (a.o?.id ?? '').localeCompare(b.o?.id ?? ''))
