import type { OrgProfile } from '@/types'
import { AREA_LABELS } from '@/lib/labels'
import type { InformalMode, LiveOpportunity } from './types'

/**
 * DOPASOWANIE NABORÓW NA ŻYWO – przejrzyste i dwuetapowe
 * 1. Kwalifikowalność formalna: każdy warunek PASS / FAIL / UNKNOWN z uzasadnieniem i dowodem.
 *    Potwierdzony FAIL warunku obowiązkowego nie może być „nadrobiony” wysoką trafnością.
 * 2. Trafność (0–100) z rozbiciem na składniki – to nie jest prawdopodobieństwo dofinansowania.
 */

export type CondResult = 'PASS' | 'FAIL' | 'UNKNOWN'
export interface Condition { id: string; label: string; result: CondResult; mandatory: boolean; detail: string; evidence?: string | null }
export interface RelevancePart { id: string; label: string; points: number; max: number; explanation: string }
export interface LiveMatch {
  eligibility: CondResult
  conditions: Condition[]
  informalPath: InformalMode | 'nie_dotyczy'
  relevance: number
  parts: RelevancePart[]
  why: string[]
  problems: string[]
  missing: string[]
  howToApply: string[]
  summary: string
}

const TOPIC_WORDS: Record<string, RegExp> = {
  edukacja: /eduk|education|warsztat|szkol|learning/i, dzieci: /dzieci|children|child/i, mlodziez: /młodzież|youth|young/i, kultura: /kultur|culture|creative/i,
  srodowisko: /środowisk|ekolog|klimat|environment|climate|green/i, wlaczenie: /włącz|inclusion|integrac/i, sport: /sport/i, zdrowie: /zdrow|health/i,
  seniorzy: /senior/i, spolecznosc: /lokaln|społeczn|community|obywatel|civil|civic/i, mobilnosc: /mobilnoś|rower|transport|bike|cycling/i,
}

const lc = (s: unknown) => JSON.stringify(s ?? '').toLowerCase()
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

export function matchLive(o: LiveOpportunity, p: OrgProfile | null): LiveMatch {
  const conditions: Condition[] = []
  const ev = (k: string) => o.field_evidence?.[k]?.quote ?? null
  const informal = p?.orgType === 'grupa_nieformalna'
  const path = informalPathOf(o)

  // --- status naboru ---
  if (o.status === 'CLOSED' || o.status === 'CANCELLED') conditions.push({ id: 'termin', label: 'Nabór dostępny', result: 'FAIL', mandatory: true, detail: o.status_reason ?? 'Nabór zamknięty.', evidence: ev('deadline') })
  else if (o.status === 'UNVERIFIED') conditions.push({ id: 'termin', label: 'Nabór dostępny', result: 'UNKNOWN', mandatory: true, detail: o.status_reason ?? 'Aktualność nie została potwierdzona w oficjalnym źródle.' })
  else conditions.push({ id: 'termin', label: 'Nabór dostępny', result: 'PASS', mandatory: true, detail: o.status_reason ?? '', evidence: ev('deadline') })

  // --- status prawny ---
  const ea = o.eligible_applicants ?? []
  if (!p?.orgType) conditions.push({ id: 'status_prawny', label: 'Forma prawna wnioskodawcy', result: 'UNKNOWN', mandatory: true, detail: 'Profil nie określa formy prawnej.' })
  else if (informal) {
    if (path === 'direct') conditions.push({ id: 'status_prawny', label: 'Grupa nieformalna jako wnioskodawca', result: 'PASS', mandatory: true, detail: 'Źródło dopuszcza grupy nieformalne bezpośrednio.', evidence: o.informal_groups?.evidence ?? ev('eligible_applicants') })
    else if (path === 'with_partner') conditions.push({ id: 'status_prawny', label: 'Grupa nieformalna jako wnioskodawca', result: 'PASS', mandatory: true, detail: 'Grupa nieformalna może aplikować tylko przez organizację-patrona lub partnera – trzeba ją znaleźć przed złożeniem wniosku.', evidence: o.informal_groups?.evidence ?? null })
    else if (path === 'registered_only' || path === 'other_entity') conditions.push({ id: 'status_prawny', label: 'Grupa nieformalna jako wnioskodawca', result: 'FAIL', mandatory: true, detail: path === 'registered_only' ? 'Wymagana zarejestrowana organizacja – grupa nieformalna nie jest równoważna stowarzyszeniu.' : 'Wnioskodawcą musi być inny rodzaj podmiotu.', evidence: o.informal_groups?.evidence ?? ev('eligible_applicants') })
    else conditions.push({ id: 'status_prawny', label: 'Grupa nieformalna jako wnioskodawca', result: 'UNKNOWN', mandatory: true, detail: 'Źródło nie mówi, czy grupy nieformalne mogą aplikować – sprawdź w regulaminie sekcję o uprawnionych wnioskodawcach.' })
  } else {
    const ngo = /(organizacje pozarządowe|fundacje|stowarzyszenia)/.test(ea.join(' '))
    if (ngo) conditions.push({ id: 'status_prawny', label: 'Forma prawna wnioskodawcy', result: 'PASS', mandatory: true, detail: `Uprawnieni: ${ea.join(', ')}.`, evidence: ev('eligible_applicants') })
    else if (ea.length) conditions.push({ id: 'status_prawny', label: 'Forma prawna wnioskodawcy', result: 'FAIL', mandatory: true, detail: `Uprawnieni według źródła: ${ea.join(', ')} – organizacje pozarządowe nie są wymienione.`, evidence: ev('eligible_applicants') })
    else conditions.push({ id: 'status_prawny', label: 'Forma prawna wnioskodawcy', result: 'UNKNOWN', mandatory: true, detail: 'Źródło nie wymienia uprawnionych wnioskodawców – sprawdź regulamin.' })
  }

  // --- lokalizacja ---
  if (o.region && p?.voivodeship) conditions.push({ id: 'lokalizacja', label: 'Obszar realizacji', result: lc(o.region).includes(p.voivodeship) ? 'PASS' : 'FAIL', mandatory: true, detail: `Nabór: ${o.region}; Wasz projekt: woj. ${p.voivodeship}.` })
  else if (o.country === 'UE') conditions.push({ id: 'lokalizacja', label: 'Obszar realizacji', result: 'UNKNOWN', mandatory: true, detail: 'Program UE – Polska jest państwem członkowskim, ale warunki (np. konsorcjum międzynarodowe, kraje partnerów) trzeba sprawdzić w dokumentacji tematu.' })
  else conditions.push({ id: 'lokalizacja', label: 'Obszar realizacji', result: o.country === 'PL' ? 'PASS' : 'UNKNOWN', mandatory: true, detail: o.country === 'PL' ? 'Nabór ogólnopolski lub źródło nie ogranicza regionu (sprawdź regulamin, czy nie ma podziału na województwa).' : 'Brak informacji o obszarze.' })

  // --- kwota ---
  const need = p?.fundingNeeded ?? null
  if (need == null) conditions.push({ id: 'kwota', label: 'Wnioskowana kwota', result: 'UNKNOWN', mandatory: true, detail: 'Nie podano potrzebnej kwoty w profilu.' })
  else if (o.currency === 'EUR') conditions.push({ id: 'kwota', label: 'Wnioskowana kwota', result: 'UNKNOWN', mandatory: true, detail: `Kwoty programu w EUR (${money(o.grant_min, 'EUR')} – ${money(o.grant_max, 'EUR')}) – aplikacja nie przelicza walut.` })
  else if (o.grant_max == null && o.grant_min == null) conditions.push({ id: 'kwota', label: 'Wnioskowana kwota', result: 'UNKNOWN', mandatory: true, detail: 'Źródło nie podaje kwot dotacji.' })
  else if (o.grant_max != null && need > o.grant_max) conditions.push({ id: 'kwota', label: 'Wnioskowana kwota', result: 'FAIL', mandatory: true, detail: `Potrzebujecie ${money(need, 'PLN')}, maksimum to ${money(o.grant_max, o.currency)} – trzeba ograniczyć zakres lub łączyć źródła.`, evidence: ev('grant_max') })
  else if (o.grant_min != null && need < o.grant_min) conditions.push({ id: 'kwota', label: 'Wnioskowana kwota', result: 'FAIL', mandatory: true, detail: `Minimalna dotacja to ${money(o.grant_min, o.currency)}, a potrzebujecie ${money(need, 'PLN')}.`, evidence: ev('grant_min') })
  else conditions.push({ id: 'kwota', label: 'Wnioskowana kwota', result: 'PASS', mandatory: true, detail: `${money(need, 'PLN')} mieści się w zakresie ${money(o.grant_min, o.currency)} – ${money(o.grant_max, o.currency)}.`, evidence: ev('grant_max') })

  // --- partnerstwo, czas, wkład ---
  if (o.partnership) conditions.push({ id: 'partnerstwo', label: 'Wymogi partnerstwa', result: 'UNKNOWN', mandatory: true, detail: 'Nabór stawia wymogi partnerskie – potwierdź, że je spełniacie.', evidence: o.partnership })
  const months = Number(o.max_duration?.match(/(\d+)\s*(miesięcy|miesiące|months)/i)?.[1] ?? NaN)
  if (!Number.isNaN(months) && p?.projectDurationMonths) conditions.push({ id: 'czas', label: 'Czas trwania projektu', result: p.projectDurationMonths <= months ? 'PASS' : 'FAIL', mandatory: true, detail: `Projekt: ${p.projectDurationMonths} mies.; maksimum wg źródła: ${months} mies.`, evidence: o.max_duration })
  if (o.own_contribution) conditions.push({ id: 'wklad', label: 'Wkład własny', result: /nie jest wymagany/.test(o.own_contribution) ? 'PASS' : p?.ownContribution === 'brak' ? 'FAIL' : 'UNKNOWN', mandatory: false, detail: o.own_contribution, evidence: ev('own_contribution') })

  const mandatoryFail = conditions.some((c) => c.mandatory && c.result === 'FAIL')
  const eligibility: CondResult = mandatoryFail ? 'FAIL' : conditions.some((c) => c.result === 'UNKNOWN') ? 'UNKNOWN' : 'PASS'

  // --- trafność ---
  // warunki ogólne (np. szablon KE) nie świadczą o tematyce – liczymy nazwę, tematy i sektor
  const text = lc([o.programme_name, o.call_name, o.themes, o.sector])
  const project = lc([p?.projectTitle, p?.projectProblem, p?.projectActivities, p?.projectBeneficiaries, p?.mission, p?.targetGroups])
  const areaTopics = (p?.areas ?? []).filter((a) => TOPIC_WORDS[a]?.test(text))
  const projTopics = Object.entries(TOPIC_WORDS).filter(([, re]) => re.test(project) && re.test(text)).map(([k]) => k)
  let topics = [...new Set([...areaTopics, ...projTopics])]
  // sama „społeczność” to zbyt ogólny sygnał
  if (topics.length === 1 && topics[0] === 'spolecznosc') topics = []
  const theme = Math.min(35, topics.length * 12)
  const target = /(dzieci|młodzież|youth|children|senior|rodzin)/.test(text) && /(dzieci|młodzież|senior|rodzin)/.test(project) ? 15 : 5
  const geo = o.country === 'PL' ? 15 : o.country === 'UE' ? 6 : 8
  const activity = /(warsztat|szkoleni|wolontari|lokaln|edukac|community|volunteer|workshop)/.test(text) && /(warsztat|wolontari|zajęci|szkoleni|naprawy)/.test(project) ? 15 : 5
  const amountPart = conditions.find((c) => c.id === 'kwota')
  const bigEu = o.currency === 'EUR' && (o.grant_min ?? 0) >= 100000
  const amount = bigEu ? 0 : amountPart?.result === 'PASS' ? 15 : amountPart?.result === 'UNKNOWN' ? 6 : 0
  const strategic = o.status === 'OPEN' ? 5 : o.status === 'UPCOMING' ? 3 : 0
  const parts: RelevancePart[] = [
    { id: 'tematyka', label: 'Zgodność tematyczna', points: theme, max: 35, explanation: topics.length ? `Wspólne obszary: ${topics.map((t) => AREA_LABELS[t as keyof typeof AREA_LABELS] ?? t).join(', ')}.` : 'Nie znaleziono wspólnych tematów w opisie naboru.' },
    { id: 'grupa', label: 'Grupa docelowa', points: target, max: 15, explanation: target === 15 ? 'Nabór i projekt dotyczą podobnej grupy odbiorców.' : 'Brak wyraźnej zgodności grupy docelowej w dostępnych danych.' },
    { id: 'geografia', label: 'Zasięg geograficzny', points: geo, max: 15, explanation: o.country === 'PL' ? 'Nabór krajowy.' : o.country === 'UE' ? 'Program UE – zwykle wymaga skali międzynarodowej.' : 'Zasięg nieznany.' },
    { id: 'dzialania', label: 'Zgodność działań', points: activity, max: 15, explanation: activity === 15 ? 'Rodzaj działań (np. warsztaty, wolontariat) pasuje do naboru.' : 'Rodzaj działań nie jest wyraźnie wspierany w dostępnych danych.' },
    { id: 'kwota', label: 'Dopasowanie kwoty', points: amount, max: 15, explanation: amountPart?.detail ?? '' },
    { id: 'priorytety', label: 'Dostępność naboru', points: strategic, max: 5, explanation: o.status === 'OPEN' ? 'Nabór trwa.' : o.status === 'UPCOMING' ? 'Nabór zapowiedziany.' : 'Nabór niedostępny lub niezweryfikowany.' },
  ]
  const relevance = parts.reduce((a, x) => a + x.points, 0)

  const why = [
    topics.length ? `Ten program wspiera obszary zbieżne z Waszym projektem: ${topics.map((t) => AREA_LABELS[t as keyof typeof AREA_LABELS] ?? t).join(', ').toLowerCase()}.` : '',
    target === 15 ? 'Nabór jest skierowany do podobnej grupy odbiorców.' : '',
    o.status === 'OPEN' ? 'Nabór jest otwarty według oficjalnego źródła.' : '',
  ].filter(Boolean)
  const problems = conditions.filter((c) => c.result === 'FAIL').map((c) => `${c.label}: ${c.detail}`)
  if (bigEu) problems.push(`Minimalne dofinansowanie to ${money(o.grant_min, 'EUR')} – to nabór dla projektów dużej skali, zwykle międzynarodowych konsorcjów.`)
  if (o.conflicts?.length) problems.push('Źródła podają różne dane – sprawdź sekcję „Rozbieżności”.')
  if (o.stale) problems.push('Dane mogą być nieaktualne – zweryfikuj nabór przed użyciem.')
  const missing = [...conditions.filter((c) => c.result === 'UNKNOWN').map((c) => `${c.label}: ${c.detail}`), ...(!o.grant_max && !o.grant_min ? ['Kwota dotacji – sprawdź regulamin.'] : []), ...(!o.deadline ? ['Termin składania wniosków.'] : [])]
  const howToApply = [o.submission_method ?? 'Sposób składania nie został odnaleziony – sprawdź ogłoszenie.', ...(o.documents ?? []).filter((d) => ['regulamin', 'ogloszenie', 'formularz', 'instrukcja'].includes(d.type)).slice(0, 4).map((d) => `Przeczytaj: ${d.title}`)]
  const summary = eligibility === 'FAIL'
    ? `Ten nabór ma niespełniony warunek obowiązkowy (${conditions.filter((c) => c.result === 'FAIL').map((c) => c.label.toLowerCase()).join(', ')}) – wysoka trafność tematyczna tego nie zmienia.`
    : why[0] ? `${why[0]}${eligibility === 'UNKNOWN' ? ' Część warunków formalnych wymaga sprawdzenia.' : ''}` : 'Niewiele danych pozwala ocenić dopasowanie – sprawdź opis naboru.'
  return { eligibility, conditions, informalPath: informal ? path : 'nie_dotyczy', relevance, parts, why, problems, missing, howToApply, summary }
}
