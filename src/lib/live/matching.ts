import type { OrgProfile } from '@/types'
import type { InformalMode, LiveOpportunity } from './types'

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
export type Recommendation = 'polecany' | 'do_sprawdzenia' | 'slabe' | 'niedostepny' | 'brak_danych'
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
  { id: 'dzieci', label: 'dzieci', re: /\bdzieci|dziecko|children|child\b|kids|przedszkol|uczni|pupils/i, w: 3 },
  { id: 'mlodziez', label: 'młodzież', re: /młodzież|youth|young people|nastolat/i, w: 3 },
  { id: 'lokalne', label: 'inicjatywy lokalne i sąsiedzkie', re: /lokaln|sąsiedz|osiedl|local communit|neighbourhood|neighborhood|grassroots|inicjatyw\p{L}* oddoln/iu, w: 3 },
  { id: 'wolontariat', label: 'wolontariat', re: /wolontari|volunteer/i, w: 3 },
  { id: 'srodowisko', label: 'środowisko i klimat', re: /środowisk|ekolog|klimat|environment|climate|green transition|przyrod/i, w: 3 },
  { id: 'obieg', label: 'naprawa i ponowne użycie', re: /napraw|repair|reuse|ponowne użyc|obieg zamknięty|circular/i, w: 3 },
  { id: 'mobilnosc', label: 'zrównoważona mobilność', re: /rower|bicycl|cycling|bike|mobilnoś|mobility/i, w: 3 },
  { id: 'wlaczenie', label: 'włączenie społeczne', re: /włączeni|wykluczen|inclusion|integracj|niepełnospraw/i, w: 3 },
  { id: 'kultura', label: 'kultura', re: /kultur|culture|creative|artyst|dziedzictw/i, w: 3 },
  { id: 'sport', label: 'sport', re: /\bsport/i, w: 3 },
  { id: 'seniorzy', label: 'seniorzy', re: /senior|older people|osób starszych/i, w: 3 },
  { id: 'obywatelskie', label: 'aktywność obywatelska', re: /obywatel|civic|civil society|partycypac|demokrac/i, w: 2 },
  { id: 'edukacja', label: 'edukacja', re: /eduk|education|warsztat|workshop|learning|szkoleni|umiejętnoś/i, w: 1 },
  { id: 'spolecznosc', label: 'społeczność', re: /społeczn|community/i, w: 1 },
  { id: 'przestrzen', label: 'przestrzeń społeczna', re: /kiosk|świetlic|przestrze[ńn] (wspólna|społeczna)|community space|miejsce spotkań/i, w: 2 },
]
const AREA_TO_CONCEPT: Record<string, string> = { edukacja: 'edukacja', srodowisko: 'srodowisko', wlaczenie: 'wlaczenie', kultura: 'kultura', mlodziez: 'mlodziez', dzieci: 'dzieci', spolecznosc: 'lokalne', sport: 'sport', seniorzy: 'seniorzy', mobilnosc: 'mobilnosc', zdrowie: 'wlaczenie' }

/** Rodziny programów, które nie finansują lokalnych inicjatyw (badania, innowacje, wdrożenia technologiczne). */
const RESEARCH_FAMILY = new Set(['badania_innowacje'])
const FAMILY_LABEL: Record<string, string> = {
  badania_innowacje: 'program badawczo-innowacyjny lub wdrożeniowy (projekty konsorcjów, zwykle wielomilionowe)',
  edukacja_mlodziez: 'program edukacyjno-młodzieżowy UE', spoleczenstwo_obywatelskie: 'program dla społeczeństwa obywatelskiego',
  srodowisko: 'program środowiskowy', kultura: 'program kulturalny', sport: 'program sportowy', male_granty_lokalne: 'małe granty dla inicjatyw lokalnych', inne: 'program',
}

const lc = (s: unknown) => (Array.isArray(s) ? s.join(' ') : String(s ?? '')).toLowerCase()
const pln = (n: number | null) => (n == null ? '—' : `${Math.round(n).toLocaleString('pl-PL')} zł`)
const money = (n: number | null, cur: string | null) => (n == null ? '—' : `${n.toLocaleString('pl-PL')} ${cur === 'EUR' ? 'EUR' : 'zł'}`)

export function informalPathOf(o: LiveOpportunity): InformalMode {
  const mode = o.informal_groups?.mode ?? 'unknown'
  if (mode !== 'unknown') return mode
  const ea = (o.eligible_applicants ?? []).join(' ')
  if (/grupy nieformalne/.test(ea)) return 'direct'
  if (ea && /(organizacje pozarządowe|fundacje|stowarzyszenia)/.test(ea)) return 'registered_only'
  if (ea && /(jednostki samorządu|szkoły|przedsiębiorstwa)/.test(ea)) return 'other_entity'
  return 'unknown'
}

export function projectConcepts(p: OrgProfile | null) {
  const text = lc([p?.projectTitle, p?.projectProblem, p?.projectActivities, p?.projectBeneficiaries, p?.projectImpact, p?.mission, p?.targetGroups])
  const ids = new Set(CONCEPTS.filter((c) => c.re.test(text)).map((c) => c.id))
  for (const a of p?.areas ?? []) if (AREA_TO_CONCEPT[a]) ids.add(AREA_TO_CONCEPT[a])
  return CONCEPTS.filter((c) => ids.has(c.id))
}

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
  if (!p?.orgType) add({ id: 'status_prawny', dimension: 'formalny', label: 'Forma prawna wnioskodawcy', result: 'UNKNOWN', mandatory: true, detail: 'W profilu nie podano formy prawnej – uzupełnij ją, aby sprawdzić uprawnienia.' })
  else if (informal) {
    if (path === 'direct') add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'PASS', mandatory: true, detail: 'Źródło dopuszcza grupy nieformalne bezpośrednio.', evidence: o.informal_groups?.evidence ?? ev('eligible_applicants') })
    else if (path === 'with_partner') add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'PASS', mandatory: true, detail: 'Możliwe tylko przez organizację-patrona lub partnera – trzeba ją znaleźć przed złożeniem wniosku.', evidence: o.informal_groups?.evidence ?? null })
    else if (path === 'registered_only' || path === 'other_entity') add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'FAIL', mandatory: true, detail: path === 'registered_only' ? 'Wymagana zarejestrowana organizacja – grupa nieformalna nie jest równoważna stowarzyszeniu.' : 'Wnioskodawcą musi być inny rodzaj podmiotu.', evidence: o.informal_groups?.evidence ?? ev('eligible_applicants') })
    else if (o.country === 'UE') add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'FAIL', mandatory: true, detail: 'Programy Komisji Europejskiej wymagają podmiotu prawnego zarejestrowanego w portalu (numer PIC) – grupa nieformalna nie może być wnioskodawcą.' })
    else add({ id: 'status_prawny', dimension: 'formalny', label: 'Grupa nieformalna jako wnioskodawca', result: 'UNKNOWN', mandatory: true, detail: 'Źródło nie mówi, czy grupy nieformalne mogą aplikować – sprawdź w regulaminie sekcję o uprawnionych wnioskodawcach.' })
  } else {
    const ngo = /(organizacje pozarządowe|fundacje|stowarzyszenia)/.test(ea.join(' '))
    if (ngo) add({ id: 'status_prawny', dimension: 'formalny', label: 'Forma prawna wnioskodawcy', result: 'PASS', mandatory: true, detail: `Uprawnieni: ${ea.join(', ')}.`, evidence: ev('eligible_applicants') })
    else if (ea.length) add({ id: 'status_prawny', dimension: 'formalny', label: 'Forma prawna wnioskodawcy', result: 'FAIL', mandatory: true, detail: `Uprawnieni według źródła: ${ea.join(', ')} – organizacje pozarządowe nie są wymienione.`, evidence: ev('eligible_applicants') })
    else add({ id: 'status_prawny', dimension: 'formalny', label: 'Forma prawna wnioskodawcy', result: 'UNKNOWN', mandatory: true, detail: 'Źródło nie wymienia uprawnionych wnioskodawców – sprawdź regulamin.' })
  }

  if (o.region && p?.voivodeship) add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: lc(o.region).includes(p.voivodeship) ? 'PASS' : 'FAIL', mandatory: true, detail: `Nabór: ${o.region}; projekt: woj. ${p.voivodeship}.` })
  else if (o.country === 'PL') add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: 'PASS', mandatory: true, detail: 'Nabór krajowy – źródło nie ogranicza regionu (sprawdź, czy regulamin nie dzieli środków na województwa).' })
  else add({ id: 'lokalizacja', dimension: 'formalny', label: 'Obszar realizacji', result: 'UNKNOWN', mandatory: true, detail: o.country === 'UE' ? 'Program UE – Polska jest uprawniona, ale warunki dotyczące krajów partnerów trzeba sprawdzić w dokumentacji.' : 'Brak informacji o obszarze.' })

  // ---------- typ projektu (istota programu) ----------
  const pc = projectConcepts(p)
  const localProject = pc.some((c) => ['lokalne', 'dzieci', 'przestrzen', 'wolontariat'].includes(c.id))
  if (RESEARCH_FAMILY.has(family) && localProject) add({ id: 'typ_projektu', dimension: 'tematyczny', label: 'Rodzaj projektu', result: 'FAIL', mandatory: true, detail: `To ${FAMILY_LABEL[family]}${cp.action_types ? ` (${cp.action_types})` : ''}. Nie finansuje lokalnych inicjatyw społecznych – wspólne ogólne słowa w opisie nie oznaczają dopasowania.` })

  // ---------- C. finansowy ----------
  const need = p?.fundingNeeded ?? null
  const rate = o.currency === 'EUR' ? fx?.rate ?? null : 1
  const minPln = o.grant_min != null && rate ? o.grant_min * rate : null
  const maxPln = o.grant_max != null && rate ? o.grant_max * rate : null
  const fxNote = o.currency === 'EUR' && fx?.rate ? ` Przeliczenie orientacyjne po średnim kursie NBP ${fx.rate} zł/EUR z ${fx.date} (${fx.table}); obowiązuje kwota w EUR.` : ''
  let finNote = ''
  if (need == null) { finNote = 'W profilu nie podano potrzebnej kwoty.'; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'UNKNOWN', mandatory: true, detail: finNote }) }
  else if (o.grant_min == null && o.grant_max == null) { finNote = 'Źródło nie podaje kwot na projekt – wymaga weryfikacji w regulaminie.'; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'UNKNOWN', mandatory: true, detail: finNote }) }
  else if (o.currency === 'EUR' && !rate) { finNote = `Kwoty w EUR (${money(o.grant_min, 'EUR')} – ${money(o.grant_max, 'EUR')}) – brak aktualnego kursu NBP do porównania.`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'UNKNOWN', mandatory: true, detail: finNote }) }
  else if (minPln != null && minPln > need * 1.5) { finNote = `Minimalne dofinansowanie na projekt to ${money(o.grant_min, o.currency)}${o.currency === 'EUR' ? ` (ok. ${pln(minPln)})` : ''}, a potrzebujecie ${pln(need)} – skala programu nie odpowiada projektowi.${fxNote}`; add({ id: 'kwota', dimension: 'finansowy', label: 'Skala finansowania', result: 'FAIL', mandatory: true, detail: finNote, evidence: ev('grant_min') ?? ev('grant_max') }) }
  else if (maxPln != null && need > maxPln) { finNote = `Potrzebujecie ${pln(need)}, a maksimum na projekt to ${money(o.grant_max, o.currency)}${o.currency === 'EUR' ? ` (ok. ${pln(maxPln)})` : ''} – trzeba ograniczyć zakres lub połączyć źródła.${fxNote}`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'FAIL', mandatory: true, detail: finNote, evidence: ev('grant_max') }) }
  else { finNote = `${pln(need)} mieści się w zakresie ${money(o.grant_min, o.currency)} – ${money(o.grant_max, o.currency)} na projekt.${fxNote}`; add({ id: 'kwota', dimension: 'finansowy', label: 'Wnioskowana kwota', result: 'PASS', mandatory: true, detail: finNote, evidence: ev('grant_max') }) }

  // ---------- D. operacyjny ----------
  if (cp.requires_consortium) add({ id: 'konsorcjum', dimension: 'operacyjny', label: 'Wymagane konsorcjum / partnerzy', result: informal ? 'FAIL' : 'UNKNOWN', mandatory: true, detail: informal ? 'Nabór wymaga konsorcjum organizacji – grupa nieformalna nie może go utworzyć ani w nim uczestniczyć.' : 'Nabór wymaga konsorcjum lub partnerów – potwierdź, że je macie.', evidence: cp.consortium_evidence ?? null })
  else if (o.partnership) add({ id: 'partnerstwo', dimension: 'operacyjny', label: 'Wymogi partnerstwa', result: 'UNKNOWN', mandatory: true, detail: 'Nabór stawia wymogi partnerskie – potwierdź, że je spełniacie.', evidence: o.partnership })
  const months = Number(o.max_duration?.match(/(\d+)\s*(miesięcy|miesiące|months)/i)?.[1] ?? NaN)
  if (!Number.isNaN(months) && p?.projectDurationMonths) add({ id: 'czas', dimension: 'operacyjny', label: 'Czas trwania projektu', result: p.projectDurationMonths <= months ? 'PASS' : 'FAIL', mandatory: true, detail: `Projekt: ${p.projectDurationMonths} mies.; maksimum: ${months} mies.`, evidence: o.max_duration })
  if (o.own_contribution) add({ id: 'wklad', dimension: 'operacyjny', label: 'Wkład własny', result: /nie jest wymagany/.test(o.own_contribution) ? 'PASS' : p?.ownContribution === 'brak' ? 'FAIL' : 'UNKNOWN', mandatory: false, detail: o.own_contribution, evidence: ev('own_contribution') })

  const failed = conditions.filter((c) => c.mandatory && c.result === 'FAIL')
  const eligibility: CondResult = failed.length ? 'FAIL' : conditions.some((c) => c.mandatory && c.result === 'UNKNOWN') ? 'UNKNOWN' : 'PASS'

  // ---------- B. tematyczny – istota programu ----------
  const callText = lc([o.call_name, o.programme_name, o.themes, cp.summary, cp.tags, cp.programme])
  const enough = callText.replace(/\s+/g, ' ').length >= 60 || (o.themes ?? []).length >= 2
  const matched = pc.filter((c) => c.re.test(callText))
  const total = pc.reduce((a, c) => a + c.w, 0)
  const got = matched.reduce((a, c) => a + c.w, 0)
  const specific = matched.filter((c) => c.w >= 2)
  let thematicScore: number | null = null
  let thematicExpl = NO_DATA
  if (!pc.length) thematicExpl = 'Opis projektu w profilu jest zbyt krótki, aby ocenić dopasowanie tematyczne.'
  else if (enough) {
    thematicScore = Math.round((got / Math.max(1, total)) * 100)
    if (!specific.length) thematicScore = Math.min(thematicScore, 20)
    if (cp.family === 'male_granty_lokalne' && localProject) thematicScore = Math.min(100, thematicScore + 15)
    thematicExpl = matched.length ? `Program dotyczy: ${matched.map((c) => c.label).join(', ')}.${!specific.length ? ' To tylko ogólne pojęcia – nie wystarczają do dopasowania.' : ''}` : 'Cele i opis programu nie odpowiadają tematyce projektu.'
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
  const relevance = failed.length || thematicScore == null ? null : parts.reduce((a, x) => a + x.points, 0)
  const recommendation: Recommendation = failed.length ? 'niedostepny' : thematicScore == null ? 'brak_danych' : thematicScore < 35 ? 'slabe' : eligibility === 'UNKNOWN' ? 'do_sprawdzenia' : 'polecany'

  const why = [
    specific.length ? `Program wspiera ${specific.map((c) => c.label).join(', ')} – tak jak Wasz projekt.` : '',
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
    : thematicScore == null ? NO_DATA
    : recommendation === 'slabe' ? 'Słabe dopasowanie tematyczne – program ma inny cel niż Wasz projekt.'
    : `${why[0] ?? 'Program jest zbieżny z projektem.'}${eligibility === 'UNKNOWN' ? ' Część warunków formalnych trzeba potwierdzić.' : ''}`
  return { eligibility, conditions, informalPath: informal ? path : 'nie_dotyczy', relevance, parts, recommendation, thematic: { score: thematicScore, matched: matched.map((c) => c.label), missing: pc.filter((c) => !matched.includes(c)).map((c) => c.label), explanation: thematicExpl }, financial: { needPln: need, minPln, maxPln, note: finNote }, why, problems, missing, howToApply, summary }
}

const ORDER: Record<Recommendation, number> = { polecany: 0, do_sprawdzenia: 1, brak_danych: 2, slabe: 3, niedostepny: 4 }
/** Ranking: najpierw nabory dostępne i trafne; formalnie niedostępne zawsze na końcu. */
export const rankMatches = <T extends { m: LiveMatch }>(xs: T[]) => [...xs].sort((a, b) => ORDER[a.m.recommendation] - ORDER[b.m.recommendation] || (b.m.relevance ?? -1) - (a.m.relevance ?? -1))
