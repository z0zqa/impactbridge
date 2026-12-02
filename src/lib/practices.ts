import { tr } from '@/lib/edition'
import type { ApplicationDraft, FeedbackItem, Opportunity, OrgProfile, SectionId } from '@/types'
import { BEST_PRACTICES, formatRefs, type BestPractice } from '@/data/bestPractices'
import { FILL_RE, VERIFY_RE } from './ai/types'

/**
 * Automatyczne (heurystyczne) sprawdzanie dobrych praktyk z poradników.
 * Każdy test zwraca: true (spełnione), false (do poprawy), 'verify' (wymaga sprawdzenia
 * przez człowieka) albo null (nie dotyczy / brak treści do oceny).
 */
export interface PracticeContext {
  answer: string
  sectionId: SectionId
  profile: OrgProfile
  opportunity: Opportunity
  draft: ApplicationDraft
}

type Result = boolean | 'verify' | null

const clean = (s: string) => s.replace(FILL_RE, ' ').replace(VERIFY_RE, ' ').toLowerCase()
const has = (s: string, re: RegExp) => re.test(clean(s))
const listCount = (s: string) => clean(s).split('\n').filter((l) => /^\s*(\d+[.)]|[-•])\s+/.test(l)).length

const SOURCE_TYPES: RegExp[] = [
  /obserw|doświadcz|z naszej praktyki|od lat|widzimy|zauważ/, // własna wiedza
  /dane|statysty|raport|strategi|badani|gus|urząd|gmin[ay] (podaje|wskazuje)/, // dane
  /rozmow|rozmawia|pytaliśmy|zapytaliśmy|ankiet|konsultac|spotkan|zgłosz|opini|mieszkańcy (mówią|wskazują|zgłaszają)/, // interesariusze
]

const CHECKS: Record<string, (c: PracticeContext) => Result> = {
  'diag-why-we-know': (c) => (c.answer.trim() ? SOURCE_TYPES.some((r) => has(c.answer, r)) : null),
  'diag-three-sources': (c) => (c.answer.trim() ? SOURCE_TYPES.filter((r) => has(c.answer, r)).length >= 2 : null),
  'diag-participation': (c) => (c.answer.trim() ? has(c.answer, /konsultac|warsztat\w* z mieszkań|razem z mieszkań|z udziałem mieszkań|wspólnie z|spotkani\w* z (mieszkań|rodzic|sąsiad)|ankiet/) : null),
  'obj-realistic': (c) => (c.answer.trim() ? has(c.answer, /cel główny|celem głównym/) && /\d/.test(clean(c.answer)) : null),
  'target-inclusive': (c) => (c.answer.trim() ? has(c.answer, /bezpłatn|dostępn|otwart|niepełnospraw|mniejszych szans|wykluczen|każd\w* chętn/) : null),
  'act-linked': (c) => {
    if (!c.answer.trim()) return null
    const problem = clean(c.draft.sections.problem.content)
    if (!problem.trim()) return 'verify'
    return has(c.answer, /odpowiada na|ponieważ|dzięki temu|aby |żeby |w odpowiedzi na|problem/)
  },
  'act-method-owner': (c) => (c.answer.trim() ? has(c.answer, /odpowiada|koordyn|prowadz|instruktor|wolontariusz\w* (prowadz|odpowiad)/) && has(c.answer, /metod|warsztat|zajęci|spotka|dyżur|forma/) : null),
  'act-phases': (c) => {
    if (!c.answer.trim()) return null
    return has(c.answer, /przygotow|rekrutac|zakup|remont|adaptac/) && has(c.answer, /podsumow|upowszechn|festyn|prezentac|zakończen|ewaluac|dzielenie/)
  },
  'res-three-levels': (c) => (c.answer.trim() ? /\d/.test(clean(c.answer)) && has(c.answer, /zmian|nauczą|umiejętn|wzrost|poprawa/) && has(c.answer, /po zakończeniu|wykorzyst|dalej|kontynu|w przyszłości/) : null),
  'ind-per-activity': (c) => {
    if (!c.answer.trim()) return null
    const acts = listCount(c.draft.sections.activities.content)
    if (!acts) return 'verify'
    return listCount(c.answer) >= acts
  },
  'ind-baseline': (c) => (c.answer.trim() ? has(c.answer, /bazow|wyjściow|stan przed|obecnie 0|punkt wyjścia/) && has(c.answer, /lista obecności|listy obecności|ankiet|dokumentacj|faktur|certyfikat|dziennik|protok|test/) : null),
  'ind-qualitative': (c) => (c.answer.trim() ? has(c.answer, /ankiet|test|wzrost (wiedzy|umiejętności)|deklarując|przed i po|jakościow/) : null),
  'ind-no-100': (c) => (c.answer.trim() ? !/100\s?%|wszyscy uczestnicy|każdy uczestnik/.test(clean(c.answer)) : null),
  'sus-integrate': (c) => (c.answer.trim() ? has(c.answer, /po zakończeniu|regularn|stał\w* (część|element)|na stałe|kontynu/) && !/\[uzupełnij/i.test(c.answer) : null),
  'sus-evaluate-share': (c) => (c.answer.trim() ? has(c.answer, /ewaluac|ocen\w* efekt|ankiet|podsumow/) && has(c.answer, /upowszechn|dziel\w* się|publikac|media społeczn|informac\w* o (rezultat|efekt)|prezentac/) : null),
  'sus-promotion': (c) => (c.answer.trim() ? has(c.answer, /źródł\w* finansowania|sfinansowan|dofinansowan\w* (z|przez|ze)|logotyp|oznacz|promocj/) : null),
  'team-roles-not-names': (c) => (c.answer.trim() ? !/imię i nazwisko|imiona i nazwiska/i.test(c.answer) && has(c.answer, /koordyn|instruktor|odpowiad|rol|prowadz/) : null),
  'team-first-project': (c) => {
    if (!c.answer.trim()) return null
    const firstTime = /nie realizowali|brak doświadczenia|pierwsz/i.test(c.profile.previousProjects) || !c.profile.previousProjects.trim()
    if (!firstTime) return null
    return has(c.answer, /zorganizowali|prowadzimy|od (wiosny|roku|lat)|regularn|dni naprawy|wydarzen|doświadczenie/)
  },
  'team-five-resources': (c) => {
    if (!c.answer.trim()) return null
    const groups = [/lokal|sprzęt|narzędzi|siedzib|wyposaż/, /członk|wolontari|pracowni|osob/, /finans|budżet|środk|wkład|zbiórk/, /doświadcz|wiedz|kompeten|umiejętn/, /współprac|partner|spółdziel|szkoł|rada osiedla|instytuc/]
    return groups.filter((g) => has(c.answer, g)).length >= 4
  },
  'team-management': (c) => (c.answer.trim() ? has(c.answer, /decyz|monitor|spotkania zespołu|harmonogram|kontrol|sprawozd|raz w miesiącu/) : null),
  'risk-three-steps': (c) => (c.answer.trim() ? has(c.answer, /prawdopodob|niskie|średnie|wysokie/) && has(c.answer, /zapobieg|ogranicz/) && has(c.answer, /reakcj|jeśli wystąpi|w razie|gdy wystąpi/) : null),
  'bud-linked': (c) => {
    if (!c.answer.trim()) return null
    const acts = listCount(c.draft.sections.activities.content)
    const lines = listCount(c.answer)
    return /\d/.test(clean(c.answer)) && (acts === 0 ? lines >= 2 : lines >= Math.min(acts, 3))
  },
  'bud-market-rates': (c) => (c.answer.trim() ? has(c.answer, /rozeznani|ofert|cennik|cen\w* rynkow|stawk\w* rynkow|porówna/) : null),
  'bud-inkind': (c) => {
    if (!c.answer.trim()) return null
    if (!['niefinansowy', 'oba'].includes(c.profile.ownContribution)) return null
    return has(c.answer, /porozumieni\w* wolontariack|wycen|stawk\w* godzinow|koszt\w* wynajmu|ceny rynkowe/)
  },
  'bud-capital': (c) => {
    const txt = clean(c.answer + ' ' + c.draft.sections.activities.content + ' ' + c.profile.projectActivities)
    if (!/remont|adaptac|moderniz|budow|zakup (sprzętu|urządzeń)/.test(txt)) return null
    return 'verify'
  },
  'bud-ineligible-source': (c) => {
    const txt = clean(c.answer + ' ' + c.profile.projectActivities)
    const conflict = /remont|adaptac/.test(txt) && c.opportunity.ineligibleCosts.some((x) => /remont/i.test(x))
    if (!conflict) return null
    return has(c.answer, /inne(go)? źród|innych źródeł|współfinans|montaż|z własnych środków|sponsor|zbiórk/)
  },
  'law-complementarity': (c) => (c.answer.trim() ? has(c.answer, /komplementar|uzupełnia|inne działania|współgra|nie dubluj|w okolicy działa|brak (podobnej|innej) oferty/) : null),
  'ev-diag-data': (c) => (c.answer.trim() ? /\d/.test(clean(c.answer)) || has(c.answer, /raport|statysty|badani|ewaluac|gus|dane (gminy|urzędu)/) : null),
  'ev-research-scale': (c) => {
    if (!c.answer.trim() || !has(c.answer, /ankiet|wywiad|rozmaw|rozmow|konsultac/)) return null
    return /\d+\s*(osób|osoby|rodzic|uczestnik|mieszkań|ankiet|wywiad|rozm|dzieci)/.test(clean(c.answer))
  },
  'ev-objectives-mapped': (c) => {
    if (!c.answer.trim()) return null
    const acts = listCount(c.draft.sections.activities.content)
    const objs = listCount(c.answer)
    return objs >= 2 && (acts === 0 || objs >= Math.min(acts, 3))
  },
  'ev-only-planned': (c) => (c.answer.trim() ? !/zrealizowaliśmy|w ubiegłym roku|w poprzednim projekcie|w poprzedniej edycji|artykuł|dotychczas zrealizowan/.test(clean(c.answer)) : null),
  'ev-active-participants': (c) => (c.answer.trim() ? has(c.answer, /współtworz|współdecyd|decydują|wybierają|samodzielnie|aktywn|wolontariusz\w* (prowadz|odpowiad|współ)|dzieci (naprawiają|uczą)/) : null),
  'ev-social-change': (c) => (c.answer.trim() ? has(c.answer, /zmian|nauczą|wzrost|poprawa|zyska/) && has(c.answer, /dzięki|ponieważ|dlatego|w wyniku/) && has(c.answer, /skutk|w efekcie|w rezultacie|co sprawi|przełoży się|w przyszłości/) : null),
  'ev-eval-methods': (c) => {
    if (!c.answer.trim() || !has(c.answer, /ankiet/)) return null
    return has(c.answer, /rozmow|wywiad|obserwac|test|przed i po|grupa fokusowa/)
  },
  'ev-key-people': (c) => (c.answer.trim() ? has(c.answer, /kwalifik|biogram|lat\w* doświadcz|od \d+ lat|prowadził|prowadzi od|ukończ|certyfik|instruktor\w* z doświadcz/) : null),
  'ev-inkind-if-required': (c) => {
    if (!c.answer.trim() || c.opportunity.ownContribution.required || /punktowan/i.test(c.opportunity.ownContribution.note)) return null
    return has(c.answer, /wycen\w* (wkładu|pracy)|wkład\w* niefinansow|pracy wolontariuszy/) ? 'verify' : true
  },
  'pat-problem-chain': (c) => (c.answer.trim() ? has(c.answer, /ponieważ|przyczyn|wynika z|powodem|dlaczego się utrzymuje|bo /) && has(c.answer, /skutk|w efekcie|w rezultacie|prowadzi do|grozi|w konsekwencji/) : null),
  'pat-target-needs': (c) => (c.answer.trim() ? has(c.answer, /potrzeb|barier|trudnoś|brakuje/) && has(c.answer, /zaangaż|współdecyd|współtworz|uczestnicz/) : null),
  'pat-recruitment': (c) => (c.answer.trim() ? has(c.answer, /więcej chętnych|pierwszeństw|kryteri\w* (wyboru|rekrutacji)|kolejnoś\w* zgłoszeń|lista rezerwowa/) : null),
  'pat-activity-detail': (c) => (c.answer.trim() ? /\d+\s*(godzin|godz\.?|h)\b/.test(clean(c.answer)) && /\d+[- ]?osobow|grup\w* po \d+|\d+\s*(grup|dni|spotkań|zajęć)/.test(clean(c.answer)) : null),
  'pat-indicators-split': (c) => (c.answer.trim() ? has(c.answer, /produkt/) && has(c.answer, /rezultat/) : null),
  'pat-impact-levels': (c) => {
    if (!c.answer.trim()) return null
    const lv = [/uczestni|dzieci|odbiorc/, /nasz\w* (inicjatyw|organizacj|zesp|grup)|kompetencj\w* zespołu|wolontariusz/, /społeczno|osiedl|mieszkańc|sąsiad/]
    return lv.filter((r) => has(c.answer, r)).length >= 3
  },
  'pat-team-track-record': (c) => (c.answer.trim() ? /\b(19|20)\d{2}\b/.test(clean(c.answer)) && /\d+\s*(osób|uczestnik|mieszkańc|dzieci|członk)/.test(clean(c.answer)) : null),
  'pat-risk-matrix': (c) => (c.answer.trim() ? has(c.answer, /dotyczy działania|działani\w* (nr )?\d/) && has(c.answer, /waga|skutek|skutki|wpływ/) : null),
  'pat-specific-not-generic': (c) => (c.answer.trim() ? !/kompleksow\w* (analiz|ocen)|najwyższ\w* jakości|szeroko pojęt|w sposób kompleksowy|zgodnie z najlepszymi praktykami|zostanie zapewniona wysoka jakość/.test(clean(c.answer)) : null),
  'pat-durability-anchors': (c) => (c.answer.trim() ? has(c.answer, /misj|statut|cel\w* (naszej|inicjatywy)/) && has(c.answer, /utrzyman|koszt\w* (utrzymania|bieżąc)|pokryjemy|finansowan\w* po|z (darowizn|składek|zbiórek)/) : null),
  'pat-budget-lines': (c) => (c.answer.trim() ? /×|\bx\s*\d|\d\s*x\b|cena jedn|jedn\.:|szt\.|godz\./.test(clean(c.answer)) : null),
  'pat-goal-formula': (c) => (c.answer.trim() ? has(c.answer, /wzrost|zwiększenie|poprawa|zmniejszenie|spadek|wzrosną|nabędą/) && /\d/.test(clean(c.answer)) && has(c.answer, /poprzez|dzięki/) : null),
  'pat-results-per-goal': (c) => (c.answer.trim() ? has(c.answer, /\bad \d|cel\w* \d|w odniesieniu do cel/) : null),
  'logic-order': (c) => {
    const d = c.draft.sections
    const late = ['timeline', 'budget'] as const
    const early = ['problem', 'activities', 'results'] as const
    if (!late.some((s) => d[s].content.trim())) return null
    return early.every((s) => d[s].content.trim().length > 0)
  },
}

function toFeedback(p: BestPractice, r: Exclude<Result, null>): FeedbackItem {
  const source = formatRefs(p.refs)
  if (r === true) return { status: 'ok', label: `${tr('Dobra praktyka', 'Good practice')}: ${p.title}`, explanation: tr('Odpowiedź uwzględnia tę wskazówkę.', 'The answer follows this tip.'), source }
  const quote = p.evidence?.find((e) => e.tone === 'minus') ?? p.evidence?.[0]
  const expert = quote ? ` ${tr('Z uzasadnienia oceny eksperckiej', 'From an expert assessment')}: „${quote.quote}”` : ''
  if (r === 'verify') return { status: 'weryfikacja', label: `${tr('Dobra praktyka', 'Good practice')}: ${p.title}`, explanation: p.text + expert, suggestion: tr('Sprawdź to w regulaminie naboru i w odpowiedzi.', 'Check this against the call rules and your answer.'), source }
  return { status: 'popraw', label: `${tr('Dobra praktyka', 'Good practice')}: ${p.title}`, explanation: p.text + expert, suggestion: tr('Uzupełnij odpowiedź zgodnie z tą wskazówką – tylko o prawdziwe informacje.', 'Complete the answer following this tip – with true information only.'), source }
}

/** Ocena praktyk dla jednej sekcji. */
export function evaluateSectionPractices(c: PracticeContext): FeedbackItem[] {
  const out: FeedbackItem[] = []
  for (const p of BEST_PRACTICES) {
    if (!p.automated || !p.sections.includes(c.sectionId)) continue
    const fn = CHECKS[p.id]
    if (!fn) continue
    const r = fn(c)
    if (r !== null) out.push(toFeedback(p, r))
  }
  return out
}

/** Ocena praktyk dla całego wniosku (kontrola jakości). */
export function evaluateDraftPractices(draft: ApplicationDraft, profile: OrgProfile, opportunity: Opportunity) {
  const results: { practice: BestPractice; sectionId: SectionId | 'general'; result: Exclude<Result, null> }[] = []
  for (const p of BEST_PRACTICES) {
    if (!p.automated || !CHECKS[p.id]) continue
    for (const s of p.sections) {
      const sectionId = (s === 'general' ? 'problem' : s) as SectionId
      const r = CHECKS[p.id]({ answer: draft.sections[sectionId].content, sectionId, profile, opportunity, draft })
      if (r !== null) results.push({ practice: p, sectionId: s, result: r })
    }
  }
  return results
}
