import { bilingual, tr } from '@/lib/edition'
import type { ApplicationDraft, SectionId } from '@/types'
import type { FormTemplate } from '@/forms/types'
import { allFields, type FormContext } from '@/forms/compose'
import { getProgramme, type ProgrammeRecord, type Quote } from '@/knowledge/programmes'
import { matchOpportunity } from './matching'
import { validateBudget } from './budget'
import { GENERIC_PHRASES } from './condense'
import { tokens } from '@/knowledge/search'
import { matchForm } from '@/knowledge/formMatch'

/**
 * RECENZENT OPARTY NA DOWODACH
 * Wymiary A–H. Każde ustalenie: pole, problem, dlaczego to ważne, wymóg, rekomendacja i źródło (cytat z bazy wiedzy).
 * Ocena punktowa jest wyłącznie orientacyjna i liczona tylko dla kryteriów z wagami potwierdzonymi w dokumentach.
 */

export type Dimension = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I'
export type FindingStatus = 'spelniono' | 'wymaga_poprawy' | 'brak_informacji' | 'wymaga_potwierdzenia'

export const DIMENSION_LABELS: Record<Dimension, string> = bilingual<Dimension>({
  A: ['A. Diagnoza problemu', 'A. Problem analysis'], B: ['B. Cele', 'B. Objectives'], C: ['C. Działania i wykonalność', 'C. Activities and feasibility'], D: ['D. Grupa docelowa', 'D. Target group'], E: ['E. Rezultaty i wskaźniki', 'E. Results and indicators'], F: ['F. Budżet', 'F. Budget'], G: ['G. Trwałość', 'G. Sustainability'], H: ['H. Zgodność z programem', 'H. Programme fit'], I: ['I. Spójność wniosku', 'I. Internal consistency'],
})
export const FINDING_LABELS: Record<FindingStatus, string> = bilingual<FindingStatus>({
  spelniono: ['Spełniono', 'Met'], wymaga_poprawy: ['Wymaga poprawy', 'Needs improvement'], brak_informacji: ['Brak informacji', 'Missing information'], wymaga_potwierdzenia: ['Wymaga potwierdzenia', 'Needs confirmation'],
})

export interface Finding {
  dimension: Dimension
  field: string
  block?: SectionId
  status: FindingStatus
  problem: string
  why: string
  requirement: string
  recommendation: string
  /** Cytat z bazy wiedzy (sprawdzany testem) albo opis źródła reguły. */
  source?: Quote
  sourceNote?: string
  /** Jawny rodzaj ryzyka, gdy nie wynika z wymiaru (np. niezgodność z celem priorytetu to słabość merytoryczna, nie wymóg formalny). */
  risk?: { kind: 'formalne' | 'finansowe' | 'merytoryczne' | 'spojnosc'; weight: number }
}

const Q = {
  diagnoza: ['proo-1a-2027-podrecznik', 'Opinie interesariuszy można zebrać np. podczas rozmów, konsultacji, spotkań, ankiet'] as Quote,
  wskazniki: ['proo-1a-2027-podrecznik', 'należy do każdego rezultatu wskazać planowany poziom osiągnięcia rezultatu (wartość docelowa) oraz sposób monitorowania i źródło informacji'] as Quote,
  trwalosc: ['proo-1a-2027-podrecznik', 'wykazanie trwałości rezultatów po zakończeniu zadania'] as Quote,
  ryzyka: ['proo-1a-2027-podrecznik', 'należy opisać, w jaki sposób zaplanowano zapobieganie poszczególnym zagrożeniom'] as Quote,
  stawki: ['nowefio-2027-webinar', 'Stawki jednostkowe kosztów są adekwatne i realne'] as Quote,
  partnerstwo: ['erasmus-guide-2027', 'involves minimum two organisations from two different EU Member States or third countries associated to the Programme'] as Quote,
  nieformalne: ['erasmus-guide-2027', 'informal groups of young people are not to be considered as an organisation and are therefore not eligible to participate'] as Quote,
}

const itemsOf = (t: string) => t.split('\n').filter((l) => /^\s*(\d+[.)]|[-•])\s+/.test(l))
const hasNum = (t: string) => /\d/.test(t)
const generic = (t: string) => GENERIC_PHRASES.filter((g) => t.toLowerCase().includes(g))

export function reviewApplication(form: FormTemplate, d: ApplicationDraft, ctx: FormContext): { findings: Finding[]; programme?: ProgrammeRecord } {
  const { content, profile: p, opportunity: o } = ctx
  const programme = getProgramme(o.programmeId)
  const B = (id: SectionId) => content.blocks[id]?.content.trim() ?? ''
  const used = new Set(allFields(form, o).flatMap((f) => f.blocks ?? []))
  const label = (id: SectionId) => allFields(form, o).find((f) => f.blocks?.includes(id))?.label ?? id
  const out: Finding[] = []
  const f = (x: Finding) => out.push(x)
  const missingInfo = (id: SectionId) => content.blocks[id]?.missing?.length ?? 0

  // A. Diagnoza
  const prob = B('problem')
  if (!prob) f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'brak_informacji', problem: tr('Brak diagnozy problemu.', 'No problem analysis.'), why: tr('Oceniający zaczynają od pytania, czy problem jest prawdziwy i ważny – bez tego cele i działania nie mają uzasadnienia.', 'Assessors start by asking whether the problem is real and important – without this, objectives and activities have no justification.'), requirement: tr('Diagnoza oparta na własnej wiedzy, danych i opiniach interesariuszy.', 'A needs analysis based on your own knowledge, data and stakeholder views.'), recommendation: tr('Opisz problem, kogo dotyczy, skąd o nim wiecie (dane ze źródłem, rozmowy z odbiorcami) i co się stanie, jeśli nic się nie zmieni.', 'Describe the problem, who it affects, how you know about it (data with a source, conversations with beneficiaries) and what happens if nothing changes.'), source: Q.diagnoza })
  else {
    const voice = /rozmaw|ankiet|konsult|pytali|spotka|wywiad/i.test(prob)
    const data = hasNum(prob.replace(/\d+\s*[–-]\s*\d+\s*lat/g, ''))
    if (!voice || !data) f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'wymaga_poprawy', problem: tr(`Diagnoza nie zawiera ${[!data && 'danych liczbowych ze źródłem', !voice && 'głosu odbiorców (rozmowy, ankiety, konsultacje)'].filter(Boolean).join(' ani ')}.`, `The analysis lacks ${[!data && 'figures with a source', !voice && 'beneficiaries’ voices (conversations, surveys, consultations)'].filter(Boolean).join(' and ')}.`), why: tr('Twierdzenia bez dowodów oceniający traktują jako założenia – obniża to ocenę trafności.', 'Assessors treat claims without evidence as assumptions – this lowers the relevance score.'), requirement: tr('Diagnoza potwierdzona danymi i opiniami interesariuszy.', 'A needs analysis backed by data and stakeholder views.'), recommendation: tr('Dodaj tylko dane, które możesz potwierdzić (np. liczba zgłoszeń, rozmowy z rodzicami – ile osób, kiedy). Nie wpisuj szacunków bez źródła.', 'Add only data you can confirm (e.g. number of requests, conversations with parents – how many people, when). Do not enter estimates without a source.'), source: Q.diagnoza })
    else f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'spelniono', problem: tr('Diagnoza zawiera dane i głos odbiorców.', 'The analysis includes data and beneficiaries’ voices.'), why: '', requirement: tr('Diagnoza potwierdzona danymi i opiniami interesariuszy.', 'A needs analysis backed by data and stakeholder views.'), recommendation: tr('Sprawdź, czy dane mają podane źródło.', 'Check that the data has a source.'), source: Q.diagnoza })
    const g = generic(prob)
    if (g.length) f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'wymaga_poprawy', problem: tr(`Ogólnikowe sformułowania: ${g.join(', ')}.`, `Vague phrases: ${g.join(', ')}.`), why: tr('Ogólniki nie niosą informacji i zabierają limit znaków.', 'Vague phrases carry no information and use up the character limit.'), requirement: tr('Konkretny, sprawdzalny opis.', 'A specific, verifiable description.'), recommendation: tr('Zastąp ogólniki faktami: kto, ile, gdzie, od kiedy.', 'Replace vague phrases with facts: who, how many, where, since when.') })
  }
  if (missingInfo('problem')) f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'brak_informacji', problem: tr(`${missingInfo('problem')} brakujących informacji w diagnozie.`, `${missingInfo('problem')} missing item(s) of information in the analysis.`), why: tr('Część propozycji pominięto, bo brakowało faktów.', 'Some suggestions were skipped because facts were missing.'), requirement: tr('Kompletna diagnoza.', 'A complete needs analysis.'), recommendation: tr('Odpowiedz na pytania w panelu „Brakujące informacje”.', 'Answer the questions in the “Missing information” panel.') })

  // B. Cele
  const obj = B('objectives')
  if (used.has('objectives') || obj) {
    if (!obj) f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'brak_informacji', problem: tr('Brak celów projektu.', 'No project objectives.'), why: tr('Cele łączą diagnozę z działaniami i rezultatami.', 'Objectives link the needs analysis with activities and results.'), requirement: tr('Cel główny i maks. kilka celów szczegółowych, mierzalnych i osiągalnych w czasie projektu.', 'One main objective and a few specific objectives that are measurable and achievable within the project.'), recommendation: tr('Sformułuj cel jako zmianę u grupy docelowej (kto, co się zmieni, do kiedy).', 'Phrase the objective as a change for the target group (who, what will change, by when).') })
    else {
      const n = itemsOf(obj).length
      const shared = new Set(tokens(prob)).size ? tokens(obj).filter((t) => new Set(tokens(prob)).has(t)).length : 0
      if (!hasNum(obj)) f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'wymaga_poprawy', problem: tr('Cele nie są mierzalne (brak liczb, terminów).', 'The objectives are not measurable (no numbers or dates).'), why: tr('Bez miary nie da się wykazać osiągnięcia celu w sprawozdaniu.', 'Without a measure you cannot show in the report that the objective was achieved.'), requirement: tr('Cele mierzalne i określone w czasie.', 'Measurable, time-bound objectives.'), recommendation: tr('Dodaj skalę (ilu uczestników, jaka zmiana) i okres realizacji.', 'Add the scale (how many participants, what change) and the timeframe.') })
      else f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'spelniono', problem: tr('Cele zawierają miary.', 'The objectives include measures.'), why: '', requirement: tr('Cele mierzalne i określone w czasie.', 'Measurable, time-bound objectives.'), recommendation: tr('Sprawdź spójność z wskaźnikami.', 'Check consistency with the indicators.') })
      if (n > 4) f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'wymaga_poprawy', problem: tr(`Zbyt wiele celów (${n}).`, `Too many objectives (${n}).`), why: tr('Rozproszenie celów osłabia logikę projektu.', 'Too many objectives weaken the project logic.'), requirement: tr('Kilka najważniejszych celów.', 'A few key objectives.'), recommendation: tr('Zostaw 1 cel główny i 2–3 szczegółowe.', 'Keep 1 main objective and 2–3 specific ones.') })
      if (prob && shared < 2) f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'wymaga_potwierdzenia', problem: tr('Cele słabo nawiązują do opisanego problemu.', 'The objectives barely relate to the described problem.'), why: tr('Oceniający sprawdzają logikę: problem → cel → działanie → rezultat.', 'Assessors check the logic: problem → objective → activity → result.'), requirement: tr('Cel odpowiada na problem z diagnozy.', 'The objective responds to the problem in the needs analysis.'), recommendation: tr('Użyj w celach tych samych pojęć co w diagnozie (np. grupa, potrzeba).', 'Use the same terms in the objectives as in the needs analysis (e.g. group, need).') })
    }
  }

  // C. Działania i wykonalność
  const act = B('activities')
  if (!act && !p.projectActivities) f({ dimension: 'C', field: label('activities'), block: 'activities', status: 'brak_informacji', problem: tr('Brak opisu działań.', 'No description of activities.'), why: tr('Działania pokazują, jak osiągniecie cele.', 'Activities show how you will achieve the objectives.'), requirement: tr('Działania z terminem, miejscem, odbiorcami i osobą odpowiedzialną.', 'Activities with dates, place, participants and a responsible person.'), recommendation: tr('Opisz każde działanie: co, kiedy, gdzie, dla ilu osób, kto prowadzi.', 'Describe each activity: what, when, where, for how many people, who leads it.') })
  else {
    const lines = content.budget
    const actText = (act || p.projectActivities).toLowerCase()
    const orphan = lines.filter((l) => l.activity && !actText.includes(l.activity.toLowerCase().slice(0, 12)))
    // ogólnikowe działania („szereg atrakcyjnych działań”) – bez listy, liczb, terminów ani prowadzących
    const actItems = itemsOf(act).length
    const concrete = /\d/.test(act) || /(tygodni|miesiąc|godzin|dni|termin|prowadz|koordynator|trener|instruktor|wolontariusz)/i.test(act)
    if (act && (actItems < 2 && act.length < 300) && !concrete) f({ dimension: 'C', field: label('activities'), block: 'activities', status: 'wymaga_poprawy', problem: tr('Działania są opisane ogólnikowo – nie wiadomo, co konkretnie, kiedy, dla ilu osób i kto je prowadzi.', 'Activities are described vaguely – it is unclear what exactly, when, for how many people and who leads them.'), why: tr('Oceniający nie mogą ocenić wykonalności ani zasadności kosztów bez konkretnego planu działań.', 'Assessors cannot judge feasibility or cost justification without a concrete activity plan.'), requirement: tr('Działania z terminem, miejscem, odbiorcami i osobą odpowiedzialną.', 'Activities with dates, place, participants and a responsible person.'), recommendation: tr('Wypisz działania w kolejności realizacji; przy każdym podaj: co, kiedy (miesiąc, częstotliwość), dla ilu osób, kto prowadzi.', 'List activities in order; for each give: what, when (month, frequency), for how many people, who leads it.') })
    else if (generic(act).length) f({ dimension: 'C', field: label('activities'), block: 'activities', status: 'wymaga_poprawy', problem: tr(`Ogólnikowe sformułowania w opisie działań: ${generic(act).join(', ')}.`, `Vague phrases in the activity description: ${generic(act).join(', ')}.`), why: tr('Ogólniki zabierają limit znaków i nie niosą informacji.', 'Vague phrases use up the character limit and carry no information.'), requirement: tr('Konkretny, sprawdzalny opis.', 'A specific, verifiable description.'), recommendation: tr('Zastąp ogólniki faktami: co, kiedy, dla kogo, ile.', 'Replace vague phrases with facts: what, when, for whom, how many.') })
    if (orphan.length) f({ dimension: 'C', field: tr('Budżet ↔ działania', 'Budget ↔ activities'), block: 'activities', status: 'wymaga_poprawy', problem: tr(`Koszty przypisane do działań, których nie ma w opisie: ${orphan.map((l) => l.activity).join(', ')}.`, `Costs assigned to activities missing from the description: ${orphan.map((l) => l.activity).join(', ')}.`), why: tr('Każdy koszt musi wynikać z opisanego działania.', 'Every cost must follow from a described activity.'), requirement: tr('Spójność budżetu z planem działań.', 'Budget consistent with the activity plan.'), recommendation: tr('Dodaj działanie do opisu albo zmień przypisanie kosztu.', 'Add the activity to the description or reassign the cost.'), source: Q.stawki })
    else if (!(act && (actItems < 2 && act.length < 300) && !concrete)) f({ dimension: 'C', field: label('activities'), block: 'activities', status: 'spelniono', problem: tr('Działania są opisane, koszty są przypisane do opisanych działań.', 'Activities are described and costs are assigned to described activities.'), why: '', requirement: tr('Spójność budżetu z planem działań.', 'Budget consistent with the activity plan.'), recommendation: tr('Sprawdź terminy w harmonogramie.', 'Check the dates in the timeline.') })
  }
  if (used.has('risks') || ['proo-1a-2027'].includes(programme?.id ?? '')) {
    const r = B('risks')
    if (!r) f({ dimension: 'C', field: label('risks'), block: 'risks', status: 'brak_informacji', problem: tr('Brak analizy ryzyka.', 'No risk analysis.'), why: tr('Wykonalność ocenia się m.in. po tym, jak planujecie reagować na problemy.', 'Feasibility is judged partly by how you plan to respond to problems.'), requirement: tr('Ryzyka z działaniami zapobiegawczymi i reakcją.', 'Risks with prevention and response measures.'), recommendation: tr('Wskaż 2–3 realne ryzyka (np. niska frekwencja, opóźnienie remontu) i sposób reakcji.', 'Name 2–3 real risks (e.g. low attendance, renovation delay) and how you will respond.'), source: Q.ryzyka })
  }

  // D. Grupa docelowa
  const tgt = B('target')
  if (used.has('target') || tgt) {
    if (!tgt) f({ dimension: 'D', field: label('target'), block: 'target', status: 'brak_informacji', problem: tr('Brak opisu grupy docelowej.', 'No target group description.'), why: tr('Bez określenia odbiorców nie da się ocenić wpływu.', 'Without defining the beneficiaries, impact cannot be assessed.'), requirement: tr('Kto, ilu, jak zostanie zrekrutowany.', 'Who, how many, how they will be recruited.'), recommendation: tr('Opisz odbiorców, ich liczbę i sposób rekrutacji.', 'Describe the beneficiaries, their number and how they will be recruited.') })
    else {
      if (!hasNum(tgt) && p.projectParticipants == null) f({ dimension: 'D', field: label('target'), block: 'target', status: 'brak_informacji', problem: tr('Nie podano liczby uczestników.', 'Number of participants not given.'), why: tr('Liczba odbiorców jest podstawą wskaźników i budżetu.', 'The number of beneficiaries underpins indicators and budget.'), requirement: tr('Określona skala.', 'A defined scale.'), recommendation: tr('Podaj planowaną liczbę uczestników (profil → „planowana liczba uczestników”).', 'Enter the planned number of participants (profile → “planned number of participants”).') })
      if (!/rekrut|zapros|nabór|zgłosz/i.test(tgt)) f({ dimension: 'D', field: label('target'), block: 'target', status: 'wymaga_poprawy', problem: tr('Brak sposobu rekrutacji.', 'No recruitment method.'), why: tr('Oceniający sprawdzają, czy dotrzecie do zakładanej grupy.', 'Assessors check whether you will reach the intended group.'), requirement: tr('Opis rekrutacji i dostępności.', 'A description of recruitment and accessibility.'), recommendation: tr('Napisz, jak i gdzie zaprosicie uczestników.', 'Explain how and where you will invite participants.') })
    }
  }

  // E. Rezultaty i wskaźniki
  const res = B('results')
  if (res && !hasNum(res)) f({ dimension: 'E', field: label('results'), block: 'results', status: 'wymaga_poprawy', problem: tr(`Rezultaty nie są mierzalne${generic(res).length ? ` i zawierają ogólniki (${generic(res).join(', ')})` : ''} – nie wiadomo, ile i czego powstanie ani co się zmieni.`, `Results are not measurable${generic(res).length ? ` and contain vague phrases (${generic(res).join(', ')})` : ''} – it is unclear what will be produced, how much, or what will change.`), why: tr('Rezultat musi dać się sprawdzić w sprawozdaniu; „wiele pozytywnych efektów” nie jest rezultatem.', 'A result must be verifiable in the report; “many positive effects” is not a result.'), requirement: tr('Rezultaty z wartością docelową, odróżnione od produktów (np. liczba warsztatów) i zmian (np. umiejętności uczestników).', 'Results with target values, distinguishing outputs (e.g. number of workshops) from changes (e.g. participants’ skills).'), recommendation: tr('Dla każdego rezultatu podaj: co (produkt lub zmiana), ile (wartość docelowa), jak sprawdzicie (źródło).', 'For each result give: what (output or change), how much (target value), how you will verify it (source).'), source: Q.wskazniki })
  const ind = B('indicators')
  if (used.has('indicators') || ind) {
    if (!ind) f({ dimension: 'E', field: label('indicators'), block: 'indicators', status: 'brak_informacji', problem: tr('Brak wskaźników.', 'No indicators.'), why: tr('Wskaźniki są zobowiązaniem rozliczanym w sprawozdaniu.', 'Indicators are commitments you report on.'), requirement: tr('Wartość docelowa, sposób monitorowania i źródło informacji dla każdego rezultatu.', 'Target value, monitoring method and source of information for each result.'), recommendation: tr('Dla każdego rezultatu podaj wartość bazową i docelową, metodę pomiaru i dokument potwierdzający.', 'For each result give the baseline and target value, measurement method and supporting document.'), source: Q.wskazniki })
    else {
      const its = itemsOf(ind)
      const noTarget = its.filter((l) => !/\d/.test(l))
      const noMethod = its.filter((l) => !/(pomiar|ankiet|list|źród|test|dokument|protok|zdjęc|rejestr)/i.test(l))
      if (!its.length || noTarget.length || noMethod.length) f({ dimension: 'E', field: label('indicators'), block: 'indicators', status: 'wymaga_poprawy', problem: !its.length ? tr('Wskaźniki nie mają formy listy z wartościami.', 'Indicators are not a list with values.') : tr(`${noTarget.length} wskaźn. bez wartości docelowej, ${noMethod.length} bez sposobu pomiaru/źródła.`, `${noTarget.length} indicator(s) without a target value, ${noMethod.length} without a measurement method/source.`), why: tr('Brak wartości i metody uniemożliwia rozliczenie rezultatu.', 'Without values and a method the result cannot be reported.'), requirement: tr('Wartość docelowa, sposób monitorowania i źródło informacji.', 'Target value, monitoring method and source of information.'), recommendation: tr('Uzupełnij wartości bazowe i docelowe oraz źródło danych (np. listy obecności, ankieta przed/po).', 'Add baseline and target values and a data source (e.g. attendance lists, before/after survey).'), source: Q.wskazniki })
      else f({ dimension: 'E', field: label('indicators'), block: 'indicators', status: 'spelniono', problem: tr('Wskaźniki mają wartości i źródła.', 'Indicators have values and sources.'), why: '', requirement: tr('Wartość docelowa, sposób monitorowania i źródło informacji.', 'Target value, monitoring method and source of information.'), recommendation: tr('Sprawdź realność wartości docelowych.', 'Check that the target values are realistic.'), source: Q.wskazniki })
    }
  }

  // F. Budżet
  const br = validateBudget(content.budget, o, p, programme)
  const errs = br.issues.filter((i) => i.level === 'blad')
  if (errs.length) for (const e of errs.slice(0, 5)) f({ dimension: 'F', field: tr('Budżet', 'Budget'), status: e.code === 'pusty' ? 'brak_informacji' : 'wymaga_poprawy', problem: e.text, why: tr('Budżet jest oceniany pod kątem zasadności i zgodności z zasadami naboru.', 'The budget is assessed for justification and compliance with the call rules.'), requirement: tr('Kalkulacja (ilość × cena), zgodność sum i limitów.', 'Calculation (quantity × price), matching totals and limits.'), recommendation: tr('Popraw pozycję w zakładce „Budżet”.', 'Fix the line in the “Budget” tab.'), source: e.code === 'proo-inwestycje' ? ['proo-1a-2027-podrecznik', 'wymagane sfinansowanie ze środków własnych min. 10% wartości wydatku'] : Q.stawki })
  else f({ dimension: 'F', field: tr('Budżet', 'Budget'), status: br.issues.some((i) => i.level === 'uwaga') ? 'wymaga_potwierdzenia' : 'spelniono', problem: br.issues.some((i) => i.level === 'uwaga') ? tr(`Uwagi: ${br.issues.filter((i) => i.level === 'uwaga').length} (np. źródła cen, uzasadnienia).`, `Notes: ${br.issues.filter((i) => i.level === 'uwaga').length} (e.g. price sources, justifications).`) : tr('Sumy i limity się zgadzają.', 'Totals and limits are consistent.'), why: tr('Oceniający sprawdzają, czy stawki są realne.', 'Assessors check that rates are realistic.'), requirement: tr('Stawki jednostkowe adekwatne i realne.', 'Unit rates that are adequate and realistic.'), recommendation: tr('Uzupełnij źródła cen i uzasadnienia pozycji.', 'Add price sources and line justifications.'), source: Q.stawki })

  // G. Trwałość
  const sus = B('sustainability')
  if (used.has('sustainability') || sus) {
    if (!sus) f({ dimension: 'G', field: label('sustainability'), block: 'sustainability', status: 'brak_informacji', problem: tr('Brak opisu trwałości.', 'No sustainability description.'), why: tr('Grantodawcy finansują zmiany, które zostaną po projekcie.', 'Funders pay for changes that last beyond the project.'), requirement: tr('Co i jak będzie kontynuowane po zakończeniu dofinansowania.', 'What will continue after the funding ends, and how.'), recommendation: tr('Napisz, kto i za co utrzyma efekty (np. dyżury wolontariuszy, opłaty, partner).', 'Explain who will sustain the results and with what funds (e.g. volunteer shifts, fees, a partner).'), source: Q.trwalosc })
    else if (!/(po zakończ|po projek|kontynu|utrzym|dalej)/i.test(sus)) f({ dimension: 'G', field: label('sustainability'), block: 'sustainability', status: 'wymaga_poprawy', problem: tr('Opis trwałości nie mówi, co stanie się po zakończeniu projektu.', 'The sustainability section does not say what happens after the project ends.'), why: tr('Deklaracje bez mechanizmu nie przekonują oceniających.', 'Declarations without a mechanism do not convince assessors.'), requirement: tr('Mechanizm utrzymania rezultatów.', 'A mechanism for sustaining results.'), recommendation: tr('Wskaż konkretne osoby, zasoby i źródła finansowania po projekcie.', 'Name specific people, resources and funding sources after the project.'), source: Q.trwalosc })
    else f({ dimension: 'G', field: label('sustainability'), block: 'sustainability', status: 'spelniono', problem: tr('Opisano utrzymanie efektów po projekcie.', 'Sustaining results after the project is described.'), why: '', requirement: tr('Mechanizm utrzymania rezultatów.', 'A mechanism for sustaining results.'), recommendation: tr('Sprawdź, czy deklaracje są realne.', 'Check that the commitments are realistic.'), source: Q.trwalosc })
  }

  // H. Zgodność z programem
  const m = matchOpportunity(p, o)
  const fm = matchForm(o, d)
  if (fm.status === 'brak' || fm.status === 'niezgodny' || fm.status === 'alternatywny') f({ dimension: 'H', field: tr('Formularz', 'Form'), status: fm.status === 'alternatywny' ? 'wymaga_potwierdzenia' : 'brak_informacji', problem: fm.reasons[0] ?? tr('Formularz nie jest potwierdzony.', 'The form is not confirmed.'), why: tr('Treść przygotowana w innym układzie trzeba przenieść i dopasować do oficjalnego formularza.', 'Content prepared in another layout must be transferred and adapted to the official form.'), requirement: tr('Wniosek w formularzu właściwym dla naboru.', 'The application in the form required by the call.'), recommendation: tr('Przeszukaj bazę wiedzy lub wgraj oficjalny formularz.', 'Search the knowledge base or upload the official form.') })
  // program rozwoju instytucjonalnego (np. PROO 1a): diagnoza ma dotyczyć potrzeb organizacji, nie tylko problemu odbiorców
  if (programme?.sector === 'rozwój instytucjonalny') {
    const diag = `${B('problem')} ${B('objectives')} ${B('activities')}`
    if (diag.trim() && !/(organizacj\p{L}* (potrzeb|rozw|zasob|potencja|kompetenc|struktur|zarządz)|rozw\p{L}* instytucjonaln|potencjał\p{L}* organizacji|zespoł\p{L}*|kadr|strategi\p{L}* organizacji|wolontariusz\p{L}* organizacji|zaplecz)/iu.test(diag)) f({ dimension: 'H', field: label('problem'), block: 'problem', status: 'wymaga_poprawy', problem: tr(`${programme.name} finansuje rozwój instytucjonalny organizacji, a wniosek opisuje problem odbiorców i działania merytoryczne – brak diagnozy potrzeb rozwojowych samej organizacji.`, `${programme.name} funds the organisation’s institutional development, but the application describes beneficiaries’ problems and programme activities – there is no analysis of the organisation’s own development needs.`), why: tr('Oceniający sprawdzają adekwatność wniosku do celu priorytetu; projekt dla odbiorców złożony w priorytecie rozwoju instytucjonalnego będzie oceniony nisko lub uznany za niezgodny z celem.', 'Assessors check that the application fits the priority’s aim; a beneficiary project submitted under an institutional-development priority will score low or be judged off-target.'), requirement: tr('Diagnoza potrzeb organizacji (zasoby, kompetencje, zarządzanie, strategia) i działania wzmacniające jej potencjał.', 'An analysis of the organisation’s own needs (resources, skills, management, strategy) and activities that build its capacity.'), recommendation: tr('Opisz, czego brakuje organizacji (np. kompetencji zespołu, systemów, strategii, zaplecza) i jak dotacja wzmocni jej działanie – albo wybierz nabór na projekty dla odbiorców.', 'Describe what the organisation lacks (e.g. team skills, systems, strategy, facilities) and how the grant will strengthen it – or choose a call for beneficiary projects.'), source: Q.diagnoza, risk: { kind: 'merytoryczne', weight: 85 } })
  }
  // niepotwierdzone warunki obowiązkowe (np. data rejestracji, kwota) – ryzyko formalne do wyjaśnienia przed złożeniem
  for (const c of m.checks.filter((x) => x.mandatory && x.status === 'do_weryfikacji')) f({ dimension: 'H', field: c.label, status: 'wymaga_potwierdzenia', problem: c.detail, why: tr('Niepotwierdzony warunek obowiązkowy może oznaczać odrzucenie wniosku na etapie oceny formalnej.', 'An unconfirmed mandatory condition may mean rejection at the formal check.'), requirement: c.label, recommendation: tr('Potwierdź ten warunek w dokumentach naboru i w danych organizacji (np. odpis z KRS, budżet) przed złożeniem wniosku.', 'Confirm this condition in the call documents and your organisation’s data (e.g. register extract, budget) before submitting.') })
  for (const c of m.checks.filter((x) => x.mandatory && x.status === 'niespelnione')) f({ dimension: 'H', field: c.label, status: 'wymaga_poprawy', problem: c.detail, why: tr('Niespełniony wymóg formalny oznacza odrzucenie wniosku bez oceny merytorycznej.', 'An unmet formal requirement means rejection without a quality assessment.'), requirement: c.label, recommendation: tr('Rozwiąż problem lub wybierz inny nabór.', 'Resolve the issue or choose another call.'), source: programme?.facts.find((x) => /Grupy nieformalne|Uprawnieni/.test(x.label))?.quote })
  if (form.id === 'erasmus-ka210' || programme?.action === 'KA210') {
    const partners = B('partners')
    if (!partners || /nie dotyczy/i.test(partners)) f({ dimension: 'H', field: label('partners'), block: 'partners', status: 'brak_informacji', problem: tr('Brak partnera z innego kraju programu.', 'No partner from another programme country.'), why: tr('Partnerstwo ponadnarodowe jest kryterium kwalifikowalności KA210.', 'A transnational partnership is a KA210 eligibility criterion.'), requirement: tr('Min. 2 organizacje z 2 różnych krajów.', 'At least 2 organisations from 2 different countries.'), recommendation: tr('Wskaż partnera zagranicznego (nazwa, kraj, OID, rola).', 'Name the foreign partner (name, country, OID, role).'), source: Q.partnerstwo })
    if (p.orgType === 'grupa_nieformalna') f({ dimension: 'H', field: tr('Wnioskodawca', 'Applicant'), status: 'wymaga_poprawy', problem: tr('Grupa nieformalna nie może uczestniczyć w KA210.', 'An informal group cannot take part in KA210.'), why: tr('Wymóg kwalifikowalności akcji.', 'An eligibility requirement of the action.'), requirement: tr('Wnioskodawca i partnerzy to organizacje.', 'The applicant and partners are organisations.'), recommendation: tr('Złóż wniosek przez zarejestrowaną organizację lub wybierz inny program.', 'Apply through a registered organisation or choose another programme.'), source: Q.nieformalne })
  }
  for (const c of programme?.criteria ?? o.evaluationCriteria.map((x) => ({ name: x.name, maxPoints: x.maxPoints, sections: x.sections as string[] }))) {
    const empty = c.sections.filter((s) => !B(s as SectionId))
    if (empty.length) f({ dimension: 'H', field: tr(`Kryterium: ${c.name}`, `Criterion: ${c.name}`), status: 'brak_informacji', problem: tr(`Puste bloki związane z kryterium: ${empty.join(', ')}.`, `Empty blocks related to the criterion: ${empty.join(', ')}.`), why: tr(`Kryterium${c.maxPoints ? ` (${c.maxPoints} pkt)` : ''} będzie oceniane na podstawie tych treści.`, `The criterion${c.maxPoints ? ` (${c.maxPoints} pts)` : ''} will be assessed on this content.`), requirement: c.name, recommendation: tr('Uzupełnij bloki w bazie treści.', 'Fill in the blocks in the content base.') })
  }
  // I. Spójność między sekcjami (liczby uczestników, czas trwania)
  for (const x of consistencyFindings(ctx, d)) f(x)
  return { findings: out, programme }
}

// ---------- Priorytety ----------

export type RiskKind = 'formalne' | 'finansowe' | 'merytoryczne' | 'spojnosc'
export const RISK_LABELS: Record<RiskKind, string> = bilingual<RiskKind>({ formalne: ['Ryzyko formalne (odrzucenie bez oceny)', 'Formal risk (rejection without assessment)'], finansowe: ['Ryzyko finansowe', 'Financial risk'], merytoryczne: ['Słabość merytoryczna', 'Quality weakness'], spojnosc: ['Niespójność wniosku', 'Inconsistency'] })
const FORMAL_RE = /uprawnion|forma prawna|wnioskodawc|formularz|partner|grupa nieformalna|termin|limit|kwot|eligib|legal form|applicant|\bform\b|informal group|deadline|amount/i

/** Rodzaj ryzyka i waga – niespełniony wymóg formalny zawsze na początku, żeby nie zginął wśród uwag stylistycznych. */
export function riskOf(f: Finding): { kind: RiskKind; weight: number } {
  if (f.status === 'spelniono') return { kind: 'merytoryczne', weight: 0 }
  if (f.risk) return f.risk
  if (f.dimension === 'H' && (f.status === 'wymaga_poprawy' || FORMAL_RE.test(f.field))) return { kind: 'formalne', weight: f.status === 'wymaga_potwierdzenia' ? 90 : 100 }
  if (f.dimension === 'F') return { kind: 'finansowe', weight: f.status === 'wymaga_poprawy' ? 75 : 65 }
  if (f.dimension === 'I') return { kind: 'spojnosc', weight: 70 }
  return { kind: 'merytoryczne', weight: (f.status === 'brak_informacji' ? 55 : f.status === 'wymaga_poprawy' ? 45 : 20) + ({ A: 6, B: 4, E: 4, C: 3, D: 3, G: 1, H: 5 } as Record<string, number>)[f.dimension] }
}

/** Pięć najpoważniejszych słabości wniosku. */
export const topWeaknesses = (findings: Finding[], n = 5) => findings.filter((f) => f.status !== 'spelniono').map((f) => ({ f, ...riskOf(f) })).sort((a, b) => b.weight - a.weight).slice(0, n)

// ---------- Spójność wniosku ----------

const PEOPLE = '(?:uczestnik\\p{L}*|dzieci|dziec\\p{L}*|osób|osoby|odbiorc\\p{L}*|młodzież\\p{L}*|młodych|senior\\p{L}*|mieszkańc\\p{L}*|kobiet|rodzin|rodziców|uczniów|beneficjent\\p{L}*)'
const PEOPLE_RE = new RegExp(`(\\d{1,5})\\s*(?:\\p{L}+\\s+){0,2}?${PEOPLE}`, 'giu')
const PEOPLE_RE2 = new RegExp(`(?:liczba|liczbę)\\s+${PEOPLE}[^\\d\\n]{0,40}?(\\d{1,5})`, 'giu')

/** Liczby uczestników wymienione w tekście (np. „20 dzieci”, „liczba uczestników: 30”). */
export function participantNumbers(text: string): number[] {
  const out: number[] = []
  for (const m of text.matchAll(PEOPLE_RE)) { const n = Number(m[1]); if (n > 0) out.push(n) }
  for (const m of text.matchAll(PEOPLE_RE2)) { const n = Number(m[1]); if (n > 0) out.push(n) }
  return out
}

export interface ConsistencySource { label: string; value: number }

/**
 * Wykrywa niespójności między sekcjami: liczba uczestników w grupie docelowej, rezultatach, wskaźnikach,
 * streszczeniu i profilu oraz czas trwania projektu (profil ↔ harmonogram). Nie poprawia treści sama –
 * wskazuje rozbieżność i proponuje korektę.
 */
export function consistencyFindings(ctx: FormContext, d?: ApplicationDraft): Finding[] {
  const { content, profile: p } = ctx
  const out: Finding[] = []
  const sources: ConsistencySource[] = []
  const blockLabel: Partial<Record<SectionId, string>> = { summary: tr('streszczenie', 'summary'), target: tr('grupa docelowa', 'target group'), results: tr('rezultaty', 'results'), indicators: tr('wskaźniki', 'indicators'), activities: tr('działania', 'activities') }
  for (const id of Object.keys(blockLabel) as SectionId[]) {
    const nums = participantNumbers(content.blocks[id]?.content ?? '')
    if (nums.length) sources.push({ label: blockLabel[id]!, value: Math.max(...nums) })
  }
  for (const [fid, st] of Object.entries(d?.fields ?? {})) {
    if (st?.mode !== 'edited' || !st.content) continue
    const nums = participantNumbers(st.content)
    if (nums.length) sources.push({ label: tr(`pole „${fid}”`, `field “${fid}”`), value: Math.max(...nums) })
  }
  if (p.projectParticipants != null && p.projectParticipants > 0) sources.push({ label: tr('profil organizacji', 'organisation profile'), value: p.projectParticipants })
  const distinct = Array.from(new Set(sources.map((x) => x.value)))
  if (distinct.length > 1) {
    const ref = p.projectParticipants ?? sources.find((x) => x.label === blockLabel.target)?.value ?? sources[0].value
    out.push({
      dimension: 'I', field: tr('Liczba uczestników', 'Number of participants'), block: 'target', status: 'wymaga_poprawy',
      problem: tr(`Różne liczby uczestników w sekcjach: ${sources.map((x) => `${x.label} – ${x.value}`).join('; ')}.`, `Different participant numbers across sections: ${sources.map((x) => `${x.label} – ${x.value}`).join('; ')}.`),
      why: tr('Oceniający porównują liczby między sekcjami. Rozbieżność podważa wiarygodność wniosku i utrudnia rozliczenie wskaźników.', 'Assessors compare numbers across sections. A mismatch undermines credibility and complicates indicator reporting.'),
      requirement: tr('Ta sama liczba uczestników w grupie docelowej, rezultatach, wskaźnikach i streszczeniu.', 'The same number of participants in the target group, results, indicators and summary.'),
      recommendation: tr(`Ujednolić liczbę (np. ${ref}) we wszystkich sekcjach. Jeśli różnica jest zamierzona (np. ${Math.min(...distinct)} dzieci i dodatkowo rodzice), wyjaśnij to w opisie grupy docelowej.`, `Use the same number (e.g. ${ref}) in all sections. If the difference is intended (e.g. ${Math.min(...distinct)} children plus parents), explain it in the target group description.`),
    })
  } else if (sources.length > 1) {
    out.push({ dimension: 'I', field: tr('Liczba uczestników', 'Number of participants'), block: 'target', status: 'spelniono', problem: tr(`Liczba uczestników (${distinct[0]}) jest taka sama we wszystkich sekcjach.`, `The number of participants (${distinct[0]}) is the same in all sections.`), why: '', requirement: tr('Spójne liczby w całym wniosku.', 'Consistent numbers throughout the application.'), recommendation: tr('Sprawdź jeszcze budżet (np. liczba posiłków, materiałów).', 'Also check the budget (e.g. number of meals, materials).') })
  }
  const tl = content.blocks.timeline?.content ?? ''
  const months = [...tl.matchAll(/(\d{1,2})\s*(?:miesi\p{L}*|mies\.)/giu)].map((m) => Number(m[1]))
  if (p.projectDurationMonths && months.length && !months.includes(p.projectDurationMonths) && Math.max(...months) !== p.projectDurationMonths) {
    out.push({ dimension: 'I', field: tr('Czas trwania projektu', 'Project duration'), block: 'timeline', status: 'wymaga_poprawy', problem: tr(`W profilu projekt trwa ${p.projectDurationMonths} mies., a w harmonogramie: ${Array.from(new Set(months)).join(', ')} mies.`, `The profile gives ${p.projectDurationMonths} months, the timeline: ${Array.from(new Set(months)).join(', ')} months.`), why: tr('Okres realizacji musi być jednakowy w całym wniosku i zgodny z regulaminem naboru.', 'The project period must be the same throughout the application and comply with the call rules.'), requirement: tr('Jednakowy czas realizacji w profilu, harmonogramie i budżecie.', 'The same duration in the profile, timeline and budget.'), recommendation: tr('Popraw harmonogram albo czas trwania w profilu.', 'Fix the timeline or the duration in the profile.') })
  }
  return out
}

// ---------- Orientacyjna samoocena (tylko wagi z dokumentów) ----------

const SECTION_DIM: Partial<Record<string, Dimension>> = { problem: 'A', objectives: 'B', activities: 'C', timeline: 'C', risks: 'C', management: 'C', team: 'C', target: 'D', results: 'E', indicators: 'E', budget: 'F', sustainability: 'G', partners: 'H', communication: 'E' }

export interface RubricRow { name: string; maxPoints: number | null; minPoints?: number | null; indicative: number | null; belowThreshold: boolean }

export function indicativeRubric(findings: Finding[], programme: ProgrammeRecord | undefined): { rows: RubricRow[]; total: number | null; max: number | null; note: string } | null {
  if (!programme || !programme.criteria.some((c) => c.maxPoints != null)) return null
  const score = (dims: Dimension[]) => {
    const rel = findings.filter((f) => dims.includes(f.dimension))
    if (!rel.length) return 0.5
    return rel.reduce((a, f) => a + (f.status === 'spelniono' ? 1 : f.status === 'wymaga_potwierdzenia' ? 0.6 : f.status === 'wymaga_poprawy' ? 0.35 : 0), 0) / rel.length
  }
  const rows = programme.criteria.map((c) => {
    const dims = Array.from(new Set(c.sections.map((s) => SECTION_DIM[s]).filter((x): x is Dimension => !!x)))
    const indicative = c.maxPoints == null ? null : Math.round(c.maxPoints * score(dims))
    return { name: c.name, maxPoints: c.maxPoints, minPoints: c.minPoints, indicative, belowThreshold: indicative != null && c.minPoints != null && indicative < c.minPoints }
  })
  const known = rows.filter((r) => r.maxPoints != null)
  const total = known.reduce((a, r) => a + (r.indicative ?? 0), 0)
  const max = known.reduce((a, r) => a + (r.maxPoints ?? 0), 0)
  return { rows, total, max, note: tr('Orientacyjna samoocena kompletności według wag kryteriów z dokumentów programu – nie jest oceną ekspertów ani prawdopodobieństwem dofinansowania. Kryteria bez potwierdzonej wagi są pomijane.', 'An indicative completeness self-check using criterion weights from the programme documents – not an expert assessment or a probability of funding. Criteria without a confirmed weight are skipped.') }
}

