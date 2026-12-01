import { locale } from '@/lib/edition'
import type { OrgProfile } from '@/types'
import type { InformalMode, LiveOpportunity } from './types'
import { PROGRAMMES, type ProgrammeRecord } from '@/knowledge/programmes'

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
export const COND_LABELS: Record<CondResult, string> = { PASS: 'Spełniony', FAIL: 'Niespełniony', UNKNOWN: 'Niepotwierdzony' }
export interface Condition { id: string; label: string; result: CondResult; mandatory: boolean; detail: string; evidence?: string | null; dimension: 'formalny' | 'finansowy' | 'operacyjny' | 'tematyczny' }
export interface RelevancePart { id: string; label: string; points: number; max: number; explanation: string }
export type Recommendation = 'bardzo_dobry' | 'polecany' | 'do_sprawdzenia' | 'slabe' | 'niedostepny' | 'brak_danych'
export interface Fx { rate: number | null; date?: string; source?: string; table?: string }
export interface LiveMatch {
  eligibility: CondResult
  conditions: Condition[]
  informalPath: InformalMode | 'nie_dotyczy'
  /** Dopasowanie do projektu 0–100; null, gdy nabór jest niedostępny lub brakuje danych. */
  relevance: number | null
  parts: RelevancePart[]
  recommendation: Recommendation
  thematic: { score: number | null; matched: string[]; missing: string[]; explanation: string }
  financial: { needPln: number | null; minPln: number | null; maxPln: number | null; note: string }
  why: string[]
  problems: string[]
  missing: string[]
  howToApply: string[]
  summary: string
}

export const NO_DATA = 'Brak wystarczających danych do oceny dopasowania.'

/** Pojęcia projektu: konkretne (waga 3) i ogólne (waga 1 – same nie wystarczą do dopasowania). */
const CONCEPTS: { id: string; label: string; re: RegExp; w: number }[] = [
  { id: 'ochrona-dzieci', label: 'ochrona dzieci przed krzywdzeniem i przemocą', re: /krzywdzen|przemoc\p{L}* wobec dzieci|ochron\p{L}* dzieci|praw\p{L}* dziecka|child protection|child abuse|violence against children|rights of the child|child safeguarding/iu, w: 3 },
  { id: 'dzieci', label: 'dzieci', re: /\bdzieci|dziecko|children|child\b|kids|przedszkol|uczni|pupils/i, w: 3 },
  { id: 'mlodziez', label: 'młodzież', re: /młodzież|youth|young people|nastolat/i, w: 3 },
  { id: 'lokalne', label: 'inicjatywy lokalne i sąsiedzkie', re: /lokaln|sąsiedz|osiedl|local communit|neighbourhood|neighborhood|grassroots|inicjatyw\p{L}* oddoln/iu, w: 3 },
  { id: 'wolontariat', label: 'wolontariat', re: /wolontari|volunteer/i, w: 3 },
  { id: 'retencja', label: 'retencja wody i rozwiązania oparte na przyrodzie', re: /retencj|deszczów|ogr[oó]d\p{L}* deszczow|błękitno-zielon|nature-based|rainwater|water retention|green infrastructure|zielon\p{L}* infrastruktur|adaptacj\p{L}* do zmian klimatu|climate adaptation/iu, w: 3 },
  { id: 'bioroznorodnosc', label: 'bioróżnorodność w mieście', re: /bioróżnorod|różnorodnoś\p{L}* biologiczn|rośli\p{L}* rodzim|zapylacz|biodiversity|native plants|pollinator/iu, w: 3 },
  { id: 'srodowisko', label: 'środowisko i klimat', re: /środowisk|ekolog|klimat|environment|climate|green transition|przyrod/i, w: 3 },
  { id: 'obieg', label: 'naprawa i ponowne użycie', re: /napraw|repair|reuse|ponowne użyc|obieg zamknięty|circular/i, w: 3 },
  { id: 'mobilnosc', label: 'zrównoważona mobilność', re: /rower|bicycl|cycling|bike|mobilnoś|mobility/i, w: 3 },
  { id: 'wlaczenie', label: 'włączenie społeczne', re: /włączeni|wykluczen|inclusion|integracj|niepełnospraw/i, w: 3 },
  { id: 'kultura', label: 'kultura', re: /kultur|culture|creative|artyst|dziedzictw/i, w: 3 },
  { id: 'sport', label: 'sport', re: /\bsport/i, w: 3 },
  { id: 'seniorzy', label: 'seniorzy', re: /senior|older people|os[oó]b\p{L}* starsz|starsz\p{L}* (osob|ludz|mieszka)|\b[67]0\+|65\+/iu, w: 3 },
  { id: 'zdrowie', label: 'zdrowie i profilaktyka', re: /zdrow|profilakty|health|ochron\p{L}* zdrowia|terapi|rehabilit/iu, w: 3 },
  { id: 'cyfrowe', label: 'kompetencje cyfrowe', re: /cyfrow|digital|komputer|internet|technologi\p{L}* informac/iu, w: 3 },
  { id: 'obywatelskie', label: 'aktywność obywatelska', re: /obywatel|civic|civil society|partycypac|demokrac/i, w: 2 },
  { id: 'edukacja', label: 'edukacja', re: /eduk|education|warsztat|workshop|learning|szkoleni|umiejętnoś/i, w: 1 },
  { id: 'spolecznosc', label: 'społeczność', re: /społeczn|community/i, w: 1 },
  { id: 'przestrzen', label: 'przestrzeń społeczna', re: /kiosk|świetlic|przestrze[ńn] (wspólna|społeczna)|community space|miejsce spotkań/i, w: 2 },
]
/** Porównanie odporne na brak polskich znaków („zajecia dla osob starszych” = „zajęcia dla osób starszych”). */
export const foldPl = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L')
const FOLDED = new Map(CONCEPTS.map((c) => [c.id, new RegExp(foldPl(c.re.source), c.re.flags)]))
const conceptIn = (c: { id: string; re: RegExp }, text: string, folded: string) => c.re.test(text) || (FOLDED.get(c.id)?.test(folded) ?? false)
/** Pojęcia szerokie – pasują do wielu programów, więc same nie świadczą o dopasowaniu tematu projektu. */
const BROAD = new Set(['lokalne', 'dzieci', 'mlodziez', 'edukacja', 'spolecznosc', 'wolontariat', 'obywatelskie'])
const AREA_TO_CONCEPT: Record<string, string> = { edukacja: 'edukacja', srodowisko: 'srodowisko', wlaczenie: 'wlaczenie', kultura: 'kultura', mlodziez: 'mlodziez', dzieci: 'dzieci', spolecznosc: 'lokalne', sport: 'sport', seniorzy: 'seniorzy', mobilnosc: 'mobilnosc', zdrowie: 'zdrowie' }

/**
 * Wyraźny cel programu odczytany z jego NAZWY (np. „Program wsparcia harcerstwa”). Jeśli projekt nie dotyczy tego celu,
 * zbieżne słowa w opisie strony (dzieci, społeczność lokalna…) nie oznaczają dopasowania.
 */
const PROGRAMME_FOCUS: { re: RegExp; label: string; project: RegExp }[] = [
  { re: /harcerst/i, label: 'harcerstwo', project: /harcer|skaut/i },
  { re: /rzemios/i, label: 'rzemiosło', project: /rzemios|rękodzie/i },
  { re: /uniwersytet\p{L}* ludow/iu, label: 'uniwersytety ludowe', project: /uniwersytet\p{L}* ludow/iu },
  { re: /poradnic/i, label: 'poradnictwo obywatelskie i prawne', project: /poradn|porady/i },
  { re: /pamię|pogranicz|remembrance|rememberin|commemorat|holocaust/i, label: 'pamięć historyczna', project: /pamię|histor|upamiętn/i },
  { re: /virtual exchange/i, label: 'wirtualne wymiany młodzieży i studentów z krajami spoza UE', project: /wymian|exchange/i },
  { re: /poloni|rodak/i, label: 'Polonia i Polacy za granicą', project: /poloni/i },
  { re: /kombatan|weteran/i, label: 'kombatanci i weterani', project: /kombatan|weteran/i },
  { re: /humanitarian|humanitar/i, label: 'pomoc humanitarna', project: /humanitar/i },
  { re: /wood|construction sector|budownict/i, label: 'budownictwo', project: /budow|drewn/i },
  { re: /cyber/i, label: 'cyberbezpieczeństwo', project: /cyber/i },
]

/** Nabory dotyczące współpracy z określonym regionem świata (partnerzy muszą pochodzić z tego regionu). */
const PARTNER_REGION = /\b(western balkans|neighbo(?:u)?rhood east|eastern partnership|south(?:ern)? mediterranean|sub-saharan africa|latin america|caribbean|central asia|south-?east asia|asia|pacific|middle east|north africa|gulf)\b/i
const REGION_PL: Record<string, string> = { 'western balkans': 'Bałkanów Zachodnich', 'neighborhood east': 'Partnerstwa Wschodniego', 'neighbourhood east': 'Partnerstwa Wschodniego', 'south mediterranean': 'południowego basenu Morza Śródziemnego', 'southern mediterranean': 'południowego basenu Morza Śródziemnego', 'sub-saharan africa': 'Afryki Subsaharyjskiej', 'latin america': 'Ameryki Łacińskiej' }

/** Rodziny programów, które nie finansują lokalnych inicjatyw (badania, innowacje, wdrożenia technologiczne). */
const RESEARCH_FAMILY = new Set(['badania_innowacje'])
const FAMILY_LABEL: Record<string, string> = {
  badania_innowacje: 'program badawczo-innowacyjny lub wdrożeniowy (projekty konsorcjów, zwykle wielomilionowe)',
  edukacja_mlodziez: 'program edukacyjno-młodzieżowy UE', spoleczenstwo_obywatelskie: 'program dla społeczeństwa obywatelskiego',
  srodowisko: 'program środowiskowy', kultura: 'program kulturalny', sport: 'program sportowy', male_granty_lokalne: 'małe granty dla inicjatyw lokalnych', inne: 'program',
}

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
const pln = (n: number | null) => (n == null ? '—' : `${Math.round(n).toLocaleString(locale())} zł`)
const money = (n: number | null, cur: string | null) => (n == null ? '—' : `${n.toLocaleString(locale())} ${cur === 'EUR' ? 'EUR' : 'zł'}`)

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
const ORG_LABEL: Record<string, string> = { fundacja: 'Fundacja', stowarzyszenie: 'Stowarzyszenie rejestrowe', stowarzyszenie_zwykle: 'Stowarzyszenie zwykłe', grupa_nieformalna: 'Grupa nieformalna', inna: 'Wasza forma prawna' }
const KB_MODE_FOR: Record<string, string[]> = { stowarzyszenie: ['stowarzyszenie'], fundacja: ['fundacja'], stowarzyszenie_zwykle: ['stowarzyszenie_zwykle'], grupa_nieformalna: ['grupa_nieformalna'] }

export function matchLive(o: LiveOpportunity, p: OrgProfile | null, fx: Fx | null = null): LiveMatch {
  const conditions: Condition[] = []
  const ev = (k: string) => o.field_evidence?.[k]?.quote ?? null
  const cp = o.source_metadata?.call_profile ?? {}
  const family = cp.family ?? 'inne'
  const informal = p?.orgType === 'grupa_nieformalna'
  const path = informalPathOf(o)
  const add = (c: Condition) => conditions.push(c)

  // ---------- A. bramki formalne ----------
  if (o.status === 'CLOSED' || o.status === 'CANCELLED') add({ id: 'termin', dimension: 'formalny', label: 'Nabór dostępny', result: 'FAIL', mandatory: true, detail: o.status_reason ?? 'Nabór zamknięty.', evidence: ev('deadline') })
  else if (o.status === 'UNVERIFIED') add({ id: 'termin', dimension: 'formalny', label: 'Nabór dostępny', result: 'UNKNOWN', mandatory: true, detail: 'Nie udało się potwierdzić terminu w oficjalnym źródle.' })
  else add({ id: 'termin', dimension: 'formalny', label: 'Nabór dostępny', result: 'PASS', mandatory: true, detail: o.status_reason ?? '', evidence: ev('deadline') })

  const ea = o.eligible_applicants ?? []
  const kb = kbProgrammeFor(o)
  const kbDoc = kb?.docIds[0] ?? null
  const kbApplicant = kb && p?.orgType ? kb.applicants.find((a) => (KB_MODE_FOR[p.orgType] ?? [p.orgType]).includes(a.type)) : undefined
  const kbEligibility = kb?.facts.find((f) => /uprawnien/i.test(f.label))
  const europeanNgoOnly = /submitted by european ngos|-engo\b|european ngos/i.test(`${o.call_name ?? ''} ${o.call_reference ?? ''}`)
  if (p?.orgType && europeanNgoOnly) add({ id: 'status_prawny', dimension: 'formalny', label: 'Forma prawna wnioskodawcy', result: 'FAIL', mandatory: true, detail: 'Nabór jest przeznaczony dla europejskich organizacji pozarządowych (sieci działających w wielu krajach UE) – lokalna organizacja ani grupa nie może być wnioskodawcą.', evidence: o.call_name ?? null })
  else if (p?.orgType && kbApplicant && (ea.length === 0 && (o.informal_groups?.mode ?? 'unknown') === 'unknown')) {
    // warunek daty rejestracji („zarejestrowane przed …”) jest spełniony dopiero, gdy datę potwierdzi rejestr
    const needsRegDate = /zarejestrowan\p{L}* (przed|do)/iu.test(kbApplicant.note)
    const regDate = p.registry?.fields?.registeredAt?.[0]?.value
    const res: CondResult = kbApplicant.mode === 'not_eligible' ? 'FAIL' : needsRegDate && !regDate ? 'UNKNOWN' : 'PASS'
    add({ id: 'status_prawny', dimension: 'formalny', label: informal ? 'Grupa nieformalna jako wnioskodawca' : 'Forma prawna wnioskodawcy', result: res, mandatory: true, detail: `${kbApplicant.mode === 'with_partner' ? 'Możliwe tylko z organizacją partnerską. ' : ''}${kbApplicant.note} (oficjalne dokumenty programu w bazie wiedzy).${needsRegDate && kbApplicant.mode !== 'not_eligible' ? regDate ? ` Data rejestracji według KRS: ${regDate} – porównaj z warunkiem.` : ' Data rejestracji organizacji nie została potwierdzona w KRS – sprawdź ją przed złożeniem wniosku.' : ''}`, evidence: kbEligibility ? `${kbEligibility.value} – „${kbEligibility.quote[1]}”` : kbDoc })
  } else if (!p?.orgType) add({ id: 'status_prawny', dimension: 'formalny', label: 'Forma prawna wnioskodawcy', result: 'UNKNOWN', mandatory: true, detail: 'W profilu nie podano formy prawnej – uzupełnij ją, aby sprawdzić uprawnienia.' })
  else if (informal) {
    if (path === 'direct') add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'PASS', mandatory: true, detail: 'Źródło dopuszcza grupy nieformalne bezpośrednio.', evidence: o.informal_groups?.evidence ?? ev('eligible_applicants') })
    else if (path === 'with_partner') add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'PASS', mandatory: true, detail: 'Możliwe tylko przez organizację-patrona lub partnera – trzeba ją znaleźć przed złożeniem wniosku.', evidence: o.informal_groups?.evidence ?? null })
    else if (path === 'registered_only' || path === 'other_entity') add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'FAIL', mandatory: true, detail: path === 'registered_only' ? 'Wymagana zarejestrowana organizacja – grupa nieformalna nie jest równoważna stowarzyszeniu.' : 'Wnioskodawcą musi być inny rodzaj podmiotu.', evidence: o.informal_groups?.evidence ?? ev('eligible_applicants') })
    else if (o.country === 'UE') add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'FAIL', mandatory: true, detail: 'Programy Komisji Europejskiej wymagają podmiotu prawnego zarejestrowanego w portalu (numer PIC) – grupa nieformalna nie może być wnioskodawcą.' })
    else add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'UNKNOWN', mandatory: true, detail: 'Źródło nie mówi, czy grupy nieformalne mogą aplikować – sprawdź w regulaminie sekcję o uprawnionych wnioskodawcach.' })
  } else {
    // każda forma prawna ma własną listę: fundacja nie przechodzi przez nabór „tylko dla stowarzyszeń”, „inna forma” nie jest automatycznie NGO
    const has = (l: string) => ea.includes(l)
    const ngoAll = has('organizacje pozarządowe') || has('podmioty z art. 3 ust. 3')
    const t = p.orgType
    const excludedMe = ORG_EXCLUDED[t] && has(`wyłączone: ${ORG_EXCLUDED[t]}`)
    const res: CondResult = !ea.length ? 'UNKNOWN'
      : excludedMe ? 'FAIL'
      : t === 'fundacja' ? (ngoAll || has('fundacje') ? 'PASS' : 'FAIL')
      : t === 'stowarzyszenie' ? (ngoAll || has('stowarzyszenia') ? 'PASS' : 'FAIL')
      : t === 'stowarzyszenie_zwykle' ? (has('stowarzyszenia zwykłe') || has('organizacje pozarządowe') ? 'PASS' : has('stowarzyszenia') ? 'UNKNOWN' : 'FAIL')
      : 'UNKNOWN'
    const label = ORG_LABEL[t] ?? 'Wasza forma prawna'
    const detail = !ea.length ? 'Źródło nie wymienia uprawnionych wnioskodawców – sprawdź regulamin.'
      : res === 'PASS' ? `Uprawnieni: ${ea.join(', ')}.`
      : excludedMe ? `Regulamin wyklucza tę formę prawną (${ORG_EXCLUDED[t]}) – ${label.toLowerCase()} nie może złożyć wniosku.`
      : res === 'FAIL' ? `Uprawnieni według źródła: ${ea.join(', ')} – ${label.toLowerCase()} nie jest wśród nich.`
      : t === 'stowarzyszenie_zwykle' ? `Uprawnieni: ${ea.join(', ')} – sprawdź w regulaminie, czy obejmuje to stowarzyszenia zwykłe (bez osobowości prawnej).`
      : `Uprawnieni: ${ea.join(', ')} – sprawdź w regulaminie, czy Wasza forma prawna jest wśród nich.`
    if (ea.length) add({ id: 'status_prawny', dimension: 'formalny', label: 'Forma prawna wnioskodawcy', result: res, mandatory: true, detail, evidence: ev('eligible_applicants') })
    else add({ id: 'status_prawny', dimension: 'formalny', label: 'Forma prawna wnioskodawcy', result: 'UNKNOWN', mandatory: true, detail: 'Źródło nie wymienia uprawnionych wnioskodawców – sprawdź regulamin.' })
  }

  const cascade = cp.cascade
  if (cascade?.countries?.length) add({ id: 'lokalizacja', dimension: 'formalny', label: 'Kraj organizacji', result: cascade.countries.includes('Polska') ? 'PASS' : 'FAIL', mandatory: true, detail: `Nabór kaskadowy projektu ${cascade.project ?? 'UE'}${cascade.organizer ? ` (organizator: ${cascade.organizer})` : ''} jest skierowany do organizacji z krajów: ${cascade.countries.join(', ')}.${cascade.countries.includes('Polska') ? '' : ' Organizacje z Polski nie są wymienione.'}`, evidence: cp.summary?.slice(0, 300) ?? null })
  else if (o.region && NATIONWIDE.test(o.region) && !voivodeshipsIn(o.region).length) add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: 'PASS', mandatory: true, detail: `Nabór ogólnopolski (${o.region}).`, evidence: ev('region') })
  else if (o.region) {
    const vs = voivodeshipsIn(o.region)
    const places = vs.length ? [] : placesIn(o.region)
    const own = [p?.city, p?.projectLocation].filter(Boolean).join(', ')
    const ownPlaces = ownPlaceStems(p?.city, p?.projectLocation)
    if (vs.length && !p?.voivodeship) add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: 'UNKNOWN', mandatory: true, detail: `Nabór dotyczy: ${o.region}. W profilu nie podano województwa – uzupełnij je, aby to sprawdzić.`, evidence: ev('region') })
    else if (vs.length) add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: vs.includes(p!.voivodeship) ? 'PASS' : 'FAIL', mandatory: true, detail: vs.includes(p!.voivodeship) ? `Nabór obejmuje woj. ${p!.voivodeship}.` : `Nabór jest ograniczony do: ${vs.map((v) => `woj. ${v}`).join(', ')}; Wasza organizacja: woj. ${p!.voivodeship}.`, evidence: ev('region') ?? o.region })
    else if (places.length && !ownPlaces.length) add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: 'UNKNOWN', mandatory: true, detail: `Nabór dotyczy: ${o.region}. W profilu nie podano miejscowości – sprawdź, czy działacie na tym terenie.`, evidence: ev('region') })
    else if (places.length) {
      const hit = placeMatches(places, ownPlaces)
      add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: hit ? 'PASS' : 'FAIL', mandatory: true, detail: hit ? `Nabór dotyczy: ${o.region} – tak jak Wasz projekt.` : `Nabór jest ograniczony do: ${o.region}; Wasza organizacja i projekt: ${own}.`, evidence: ev('region') ?? o.region })
    } else add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: 'UNKNOWN', mandatory: true, detail: `Obszar naboru: ${o.region} – sprawdź, czy obejmuje Wasz projekt.`, evidence: ev('region') })
  }
  else if (o.country === 'PL') add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: 'PASS', mandatory: true, detail: 'Źródło nie ogranicza obszaru naboru (sprawdź w regulaminie, czy środki nie są dzielone na województwa lub gminy).' })
  else add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: 'UNKNOWN', mandatory: true, detail: o.country === 'UE' ? 'Program UE – Polska jest uprawniona, ale warunki dotyczące krajów partnerów trzeba sprawdzić w dokumentacji.' : 'Brak informacji o obszarze.' })

  // ---------- typ projektu (istota programu) ----------
  const pc = projectConcepts(p)
  // projekt jest lokalny także wtedy, gdy organizacja działa w konkretnym mieście (a nie ogólnopolsko)
  const nationalProject = /^\s*polska\b|ogólnopolsk|cały kraj|całej polsce/i.test(p?.projectLocation ?? '')
  const localProject = pc.some((c) => ['lokalne', 'dzieci', 'przestrzen', 'wolontariat'].includes(c.id)) || (!!(p?.city || p?.projectLocation) && !nationalProject)
  if (/large[- ]scale|european (sport )?events?\b/i.test(`${o.call_name ?? ''} ${o.programme_name ?? ''}`) && localProject) add({ id: 'typ_projektu', dimension: 'tematyczny', label: 'Skala projektu', result: 'FAIL', mandatory: true, detail: 'To nabór na przedsięwzięcia o skali europejskiej (wiele krajów, duże wydarzenia) – nie finansuje lokalnych projektów jednej organizacji.' })
  if (RESEARCH_FAMILY.has(family) && localProject) add({ id: 'typ_projektu', dimension: 'tematyczny', label: 'Rodzaj projektu', result: 'FAIL', mandatory: true, detail: `To ${FAMILY_LABEL[family]}${cp.action_types ? ` (${cp.action_types})` : ''}. Nie finansuje lokalnych inicjatyw społecznych – wspólne ogólne słowa w opisie nie oznaczają dopasowania.` })

  const region = `${o.call_name ?? ''}`.match(PARTNER_REGION)?.[1]
  const projectAbroad = PARTNER_REGION.test(lc([p?.projectLocation, p?.projectActivities, p?.projectTitle]))
  if (region && !projectAbroad) add({ id: 'typ_projektu', dimension: 'tematyczny', label: 'Zasięg geograficzny projektu', result: 'FAIL', mandatory: true, detail: `Nabór dotyczy współpracy z organizacjami z regionu ${REGION_PL[region.toLowerCase()] ?? region} – Wasz projekt jest realizowany ${p?.projectLocation ? `tu: ${p.projectLocation}` : 'w Polsce'} i nie przewiduje takich partnerów.` })

  // ---------- C. finansowy ----------
  const need = p?.fundingNeeded != null && p.fundingNeeded > 0 ? p.fundingNeeded : null // 0 zł = nie podano kwoty
  const rate = o.currency === 'EUR' ? fx?.rate ?? null : 1
  const minPln = o.grant_min != null && rate ? o.grant_min * rate : null
  const maxPln = o.grant_max != null && rate ? o.grant_max * rate : null
  const fxNote = o.currency === 'EUR' && fx?.rate ? ` Przeliczenie orientacyjne po średnim kursie NBP ${fx.rate} zł/EUR z ${fx.date} (${fx.table}); obowiązuje kwota w EUR.` : ''
  let finNote = ''
  if (need == null) { finNote = 'W profilu nie podano potrzebnej kwoty.'; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'UNKNOWN', mandatory: true, detail: finNote }) }
  else if (o.grant_min == null && o.grant_max == null && kb && (kb.minGrant != null || kb.maxGrant != null) && kb.currency === 'PLN') {
    const kbFact = kb.facts.find((f) => /kwota/i.test(f.label))
    const ev2 = kbFact ? `${kbFact.value} – „${kbFact.quote[1]}”` : kbDoc
    if (kb.minGrant != null && kb.minGrant > need * 1.5) { finNote = `Minimalna dotacja według dokumentów programu to ${pln(kb.minGrant)}, a potrzebujecie ${pln(need)} – skala nie odpowiada projektowi.`; add({ id: 'kwota', dimension: 'finansowy', label: 'Skala finansowania', result: 'FAIL', mandatory: true, detail: finNote, evidence: ev2 }) }
    else if (kb.minGrant != null && need < kb.minGrant) { finNote = `Potrzebujecie ${pln(need)}, a minimalna dotacja według dokumentów programu to ${pln(kb.minGrant)} – trzeba rozszerzyć projekt albo wybrać inny nabór.`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'FAIL', mandatory: true, detail: finNote, evidence: ev2 }) }
    else if (kb.maxGrant != null && need > kb.maxGrant) { finNote = `Potrzebujecie ${pln(need)}, a maksimum według dokumentów programu to ${pln(kb.maxGrant)}.`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'FAIL', mandatory: true, detail: finNote, evidence: ev2 }) }
    else { finNote = `${pln(need)} mieści się w zakresie ${pln(kb.minGrant)} – ${pln(kb.maxGrant)} według dokumentów programu.`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'PASS', mandatory: true, detail: finNote, evidence: ev2 }) }
  }
  else if (o.grant_min == null && o.grant_max == null) { finNote = 'Źródło nie podaje kwot na projekt – wymaga weryfikacji w regulaminie.'; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'UNKNOWN', mandatory: true, detail: finNote }) }
  else if (o.currency === 'EUR' && !rate) { finNote = `Kwoty w EUR (${money(o.grant_min, 'EUR')} – ${money(o.grant_max, 'EUR')}) – brak aktualnego kursu NBP do porównania.`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'UNKNOWN', mandatory: true, detail: finNote }) }
  else if (minPln != null && minPln > need * 1.5) { finNote = `Minimalne dofinansowanie na projekt to ${money(o.grant_min, o.currency)}${o.currency === 'EUR' ? ` (ok. ${pln(minPln)})` : ''}, a potrzebujecie ${pln(need)} – skala programu nie odpowiada projektowi.${fxNote}`; add({ id: 'kwota', dimension: 'finansowy', label: 'Skala finansowania', result: 'FAIL', mandatory: true, detail: finNote, evidence: ev('grant_min') ?? ev('grant_max') }) }
  else if (minPln != null && need < minPln) { finNote = `Potrzebujecie ${pln(need)}, a minimalne dofinansowanie na projekt to ${money(o.grant_min, o.currency)}${o.currency === 'EUR' ? ` (ok. ${pln(minPln)})` : ''} – trzeba rozszerzyć projekt albo wybrać inny nabór.${fxNote}`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'FAIL', mandatory: true, detail: finNote, evidence: ev('grant_min') }) }
  else if (minPln == null && maxPln != null && need > 0 && maxPln >= need * 50) { finNote = `Maksimum na projekt to ${money(o.grant_max, o.currency)}${o.currency === 'EUR' ? ` (ok. ${pln(maxPln)})` : ''} – ok. ${Math.round(maxPln / need)} razy więcej niż Wasza potrzeba (${pln(need)}), a minimalna kwota nie jest podana. Sprawdź, czy program nie finansuje głównie dużo większych projektów.${fxNote}`; add({ id: 'kwota', dimension: 'finansowy', label: 'Skala finansowania', result: 'UNKNOWN', mandatory: true, detail: finNote, evidence: ev('grant_max') }) }
  else if (maxPln != null && need > maxPln) { finNote = `Potrzebujecie ${pln(need)}, a maksimum na projekt to ${money(o.grant_max, o.currency)}${o.currency === 'EUR' ? ` (ok. ${pln(maxPln)})` : ''} – trzeba ograniczyć zakres lub połączyć źródła.${fxNote}`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'FAIL', mandatory: true, detail: finNote, evidence: ev('grant_max') }) }
  else { finNote = `${pln(need)} mieści się w zakresie ${money(o.grant_min, o.currency)} – ${money(o.grant_max, o.currency)} na projekt.${fxNote}`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'PASS', mandatory: true, detail: finNote, evidence: ev('grant_max') }) }

  // ---------- D. operacyjny ----------
  if (cp.requires_consortium) add({ id: 'konsorcjum', dimension: 'operacyjny', label: 'Wymagane konsorcjum / partnerzy', result: informal ? 'FAIL' : 'UNKNOWN', mandatory: true, detail: informal ? 'Nabór wymaga konsorcjum organizacji – grupa nieformalna nie może go utworzyć ani w nim uczestniczyć.' : 'Nabór wymaga konsorcjum lub partnerów – potwierdź, że je macie.', evidence: cp.consortium_evidence ?? null })
  else if (o.country === 'UE' && cp.requires_consortium !== false) add({ id: 'konsorcjum', dimension: 'operacyjny', label: 'Partnerzy z innych krajów', result: 'UNKNOWN', mandatory: true, detail: `Nabory zarządzane centralnie przez Komisję Europejską zwykle wymagają partnerstwa organizacji z kilku krajów${localProject ? ', a Wasz projekt jest lokalny' : ''}. Sprawdź w dokumentacji naboru, czy pojedyncza organizacja może złożyć wniosek, i czy macie partnerów zagranicznych.` })
  else if (o.partnership) add({ id: 'partnerstwo', dimension: 'operacyjny', label: 'Wymogi partnerstwa', result: 'UNKNOWN', mandatory: true, detail: 'Nabór stawia wymogi partnerskie – potwierdź, że je spełniacie.', evidence: o.partnership })
  const months = Number(o.max_duration?.match(/(\d+)\s*(miesięcy|miesiące|months)/i)?.[1] ?? NaN)
  if (!Number.isNaN(months) && p?.projectDurationMonths) add({ id: 'czas', dimension: 'operacyjny', label: 'Czas trwania projektu', result: p.projectDurationMonths <= months ? 'PASS' : 'FAIL', mandatory: true, detail: `Projekt: ${p.projectDurationMonths} mies.; maksimum: ${months} mies.`, evidence: o.max_duration })
  if (o.own_contribution) add({ id: 'wklad', dimension: 'operacyjny', label: 'Wkład własny', result: /nie jest wymagany/.test(o.own_contribution) ? 'PASS' : p?.ownContribution === 'brak' ? 'FAIL' : 'UNKNOWN', mandatory: false, detail: o.own_contribution, evidence: ev('own_contribution') })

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
  if (!pc.length) thematicExpl = 'Opis projektu w profilu jest zbyt krótki, aby ocenić dopasowanie tematyczne.'
  else if (enough) {
    thematicScore = Math.min(100, Math.round((got / Math.max(1, Math.min(total, 9))) * 100))
    if (!specific.length) thematicScore = Math.min(thematicScore, 20)
    // ogólne pojęcia (lokalne, edukacja, dzieci…) nie wystarczą, jeśli projekt ma własne, konkretne tematy i żaden nie pasuje
    const core = pc.filter((c) => c.w >= 3 && !BROAD.has(c.id))
    if (core.length && !matched.some((c) => core.includes(c))) thematicScore = Math.min(thematicScore, 30)
    if (cp.family === 'male_granty_lokalne' && localProject) thematicScore = Math.min(100, thematicScore + 15)
    const projText = lc([p?.projectTitle, p?.projectProblem, p?.projectActivities, p?.mission])
    const focus = PROGRAMME_FOCUS.find((f) => f.re.test(`${o.programme_name ?? ''} ${o.call_name ?? ''}`) && !f.project.test(projText) && !new RegExp(foldPl(f.project.source), f.project.flags).test(foldPl(projText)))
    if (focus) thematicScore = Math.min(thematicScore, 25)
    // programy ogólne dla organizacji (rozwój instytucjonalny, dobro wspólne) – temat projektu nie jest kryterium dostępu
    const generalNgo = kb && /rozwój instytucjonalny|dobra wspólnego|organizacje obywatelskie|NOWEFIO|PROO/i.test(`${kb.sector ?? ''} ${kb.name} ${kb.programme}`)
    // bez żadnego wspólnego konkretnego tematu program ogólny jest „do sprawdzenia”: finansuje rozwój organizacji, nie ten projekt
    // temat projektu nie jest tu kryterium – oceniamy jednakowo każdą uprawnioną organizację (bez szumu z list sfer pożytku publicznego w regulaminie)
    if (generalNgo && !focus) { generalProgramme = true; thematicScore = 60 }
    thematicExpl = generalNgo && !focus ? `${kb!.name}: program wspiera organizacje obywatelskie niezależnie od tematu ich działalności – oceniana jest jakość planu i potencjał organizacji, nie zbieżność tematyczna. Finansuje rozwój organizacji (zespół, strategia, zaplecze), a nie dowolny projekt – sprawdźcie, czy Wasze działania da się tak przedstawić.` : focus ? `Program służy przede wszystkim celowi: ${focus.label}. Wasz projekt go nie dotyczy – wspólne słowa w opisie (np. ${matched.slice(0, 2).map((c) => c.label).join(', ') || 'ogólne pojęcia'}) nie oznaczają dopasowania.` : matched.length ? `Program dotyczy: ${matched.map((c) => c.label).join(', ')}.${!specific.length ? ' To tylko ogólne pojęcia – nie wystarczają do dopasowania.' : ''}` : 'Cele i opis programu nie odpowiadają tematyce projektu.'
  }

  const finScore = conditions.find((c) => c.id === 'kwota')?.result === 'PASS' ? 100 : conditions.find((c) => c.id === 'kwota')?.result === 'UNKNOWN' ? 50 : 0
  const opsFail = conditions.some((c) => c.dimension === 'operacyjny' && c.result === 'FAIL')
  const opsUnknown = conditions.some((c) => c.dimension === 'operacyjny' && c.result === 'UNKNOWN')
  const opsScore = opsFail ? 0 : opsUnknown ? 60 : 100
  const formalScore = eligibility === 'PASS' ? 100 : eligibility === 'UNKNOWN' ? 60 : 0

  const parts: RelevancePart[] = thematicScore == null ? [] : [
    { id: 'tematyczny', label: 'Tematyka i cel programu', points: Math.round(thematicScore * 0.5), max: 50, explanation: thematicExpl },
    { id: 'finansowy', label: 'Kwota i skala', points: Math.round(finScore * 0.25), max: 25, explanation: finNote },
    { id: 'operacyjny', label: 'Wykonalność (partnerstwo, czas)', points: Math.round(opsScore * 0.15), max: 15, explanation: opsFail ? 'Wymogi realizacji są niespełnione.' : opsUnknown ? 'Część wymogów realizacji trzeba potwierdzić.' : 'Brak wykrytych przeszkód organizacyjnych.' },
    { id: 'formalny', label: 'Warunki formalne', points: Math.round(formalScore * 0.1), max: 10, explanation: eligibility === 'PASS' ? 'Warunki formalne spełnione.' : 'Część warunków formalnych jest niepotwierdzona.' },
  ]
  const relevance = failed.length || thematicScore == null || o.status === 'UNVERIFIED' ? null : parts.reduce((a, x) => a + x.points, 0)
  // nabór bez potwierdzonego terminu w oficjalnym źródle nie jest rekomendowany – nie wiemy, czy w ogóle można aplikować
  // program rozwoju organizacji (PROO, NOWEFIO) nie jest „bardzo dobrym” dopasowaniem konkretnego projektu – temat nie był oceniany
  const recommendation: Recommendation = failed.length ? 'niedostepny' : thematicScore == null || o.status === 'UNVERIFIED' ? 'brak_danych' : thematicScore < 35 ? 'slabe' : eligibility === 'UNKNOWN' ? 'do_sprawdzenia' : (relevance ?? 0) >= 80 && !generalProgramme ? 'bardzo_dobry' : 'polecany'

  const why = [
    generalProgramme ? 'Program ogólny dla organizacji obywatelskich – temat działalności nie ogranicza dostępu; finansuje rozwój organizacji.' : specific.length ? `Program wspiera ${specific.map((c) => c.label).join(', ')} – tak jak Wasz projekt.` : '',
    cp.family === 'male_granty_lokalne' ? 'To nabór małych grantów dla inicjatyw lokalnych.' : '',
    conditions.find((c) => c.id === 'kwota')?.result === 'PASS' ? 'Potrzebna kwota mieści się w zakresie dofinansowania.' : '',
    informal && path === 'direct' ? 'Grupy nieformalne mogą aplikować bezpośrednio.' : '',
  ].filter(Boolean)
  const problems = failed.map((c) => `${c.label}: ${c.detail}`)
  if (o.conflicts?.length) problems.push('Źródła podają rozbieżne dane – sprawdź szczegóły naboru.')
  if (o.stale) problems.push('Dane mogą być nieaktualne – zweryfikuj nabór przed użyciem.')
  const missing = conditions.filter((c) => c.result === 'UNKNOWN').map((c) => `${c.label}: ${c.detail}`)
  const howToApply = [o.submission_method ?? 'Sposób składania nie został odnaleziony – sprawdź ogłoszenie.', ...(o.documents ?? []).filter((d) => ['regulamin', 'ogloszenie', 'formularz', 'instrukcja'].includes(d.type)).slice(0, 4).map((d) => `Przeczytaj: ${d.title}`)]
  const summary = failed.length
    ? `Nie dla tego projektu: ${failed.map((c) => c.label.toLowerCase()).join(', ')}.`
    : o.status === 'UNVERIFIED' ? 'Nie potwierdzono w oficjalnym źródle, że nabór jest otwarty (brak aktualnego terminu) – nie rekomendujemy go, dopóki tego nie sprawdzisz.'
    : thematicScore == null ? NO_DATA
    : recommendation === 'slabe' ? 'Słabe dopasowanie tematyczne – program ma inny cel niż Wasz projekt.'
    : `${why[0] ?? 'Program jest zbieżny z projektem.'}${eligibility === 'UNKNOWN' ? ' Część warunków formalnych trzeba potwierdzić.' : ''}`
  return { eligibility, conditions, informalPath: informal ? path : 'nie_dotyczy', relevance, parts, recommendation, thematic: { score: thematicScore, matched: generalProgramme ? [] : matched.map((c) => c.label), missing: generalProgramme ? [] : pc.filter((c) => !matched.includes(c)).map((c) => c.label), explanation: thematicExpl }, financial: { needPln: need, minPln, maxPln, note: finNote }, why, problems, missing, howToApply, summary }
}

const ORDER: Record<Recommendation, number> = { bardzo_dobry: 0, polecany: 1, do_sprawdzenia: 2, brak_danych: 3, slabe: 4, niedostepny: 5 }
/** Ranking: najpierw nabory dostępne i trafne; formalnie niedostępne zawsze na końcu. */
/** Ranking: rekomendacja, wynik, a przy remisie – bliższy termin, potem identyfikator (kolejność nie zależy od kolejności danych wejściowych). */
export const rankMatches = <T extends { m: LiveMatch; o?: { id: string; deadline?: string | null } }>(xs: T[]) => [...xs].sort((a, b) =>
  ORDER[a.m.recommendation] - ORDER[b.m.recommendation] || (b.m.relevance ?? -1) - (a.m.relevance ?? -1)
  || (a.o?.deadline ?? '9999').localeCompare(b.o?.deadline ?? '9999') || (a.o?.id ?? '').localeCompare(b.o?.id ?? ''))
