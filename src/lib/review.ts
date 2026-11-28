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

export const DIMENSION_LABELS: Record<Dimension, string> = {
  A: 'A. Diagnoza problemu', B: 'B. Cele', C: 'C. Działania i wykonalność', D: 'D. Grupa docelowa', E: 'E. Rezultaty i wskaźniki', F: 'F. Budżet', G: 'G. Trwałość', H: 'H. Zgodność z programem', I: 'I. Spójność wniosku',
}
export const FINDING_LABELS: Record<FindingStatus, string> = {
  spelniono: 'Spełniono', wymaga_poprawy: 'Wymaga poprawy', brak_informacji: 'Brak informacji', wymaga_potwierdzenia: 'Wymaga potwierdzenia',
}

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
  if (!prob) f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'brak_informacji', problem: 'Brak diagnozy problemu.', why: 'Oceniający zaczynają od pytania, czy problem jest prawdziwy i ważny – bez tego cele i działania nie mają uzasadnienia.', requirement: 'Diagnoza oparta na własnej wiedzy, danych i opiniach interesariuszy.', recommendation: 'Opisz problem, kogo dotyczy, skąd o nim wiecie (dane ze źródłem, rozmowy z odbiorcami) i co się stanie, jeśli nic się nie zmieni.', source: Q.diagnoza })
  else {
    const voice = /rozmaw|ankiet|konsult|pytali|spotka|wywiad/i.test(prob)
    const data = hasNum(prob.replace(/\d+\s*[–-]\s*\d+\s*lat/g, ''))
    if (!voice || !data) f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'wymaga_poprawy', problem: `Diagnoza nie zawiera ${[!data && 'danych liczbowych ze źródłem', !voice && 'głosu odbiorców (rozmowy, ankiety, konsultacje)'].filter(Boolean).join(' ani ')}.`, why: 'Twierdzenia bez dowodów oceniający traktują jako założenia – obniża to ocenę trafności.', requirement: 'Diagnoza potwierdzona danymi i opiniami interesariuszy.', recommendation: 'Dodaj tylko dane, które możesz potwierdzić (np. liczba zgłoszeń, rozmowy z rodzicami – ile osób, kiedy). Nie wpisuj szacunków bez źródła.', source: Q.diagnoza })
    else f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'spelniono', problem: 'Diagnoza zawiera dane i głos odbiorców.', why: '', requirement: 'Diagnoza potwierdzona danymi i opiniami interesariuszy.', recommendation: 'Sprawdź, czy dane mają podane źródło.', source: Q.diagnoza })
    const g = generic(prob)
    if (g.length) f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'wymaga_poprawy', problem: `Ogólnikowe sformułowania: ${g.join(', ')}.`, why: 'Ogólniki nie niosą informacji i zabierają limit znaków.', requirement: 'Konkretny, sprawdzalny opis.', recommendation: 'Zastąp ogólniki faktami: kto, ile, gdzie, od kiedy.' })
  }
  if (missingInfo('problem')) f({ dimension: 'A', field: label('problem'), block: 'problem', status: 'brak_informacji', problem: `${missingInfo('problem')} brakujących informacji w diagnozie.`, why: 'Część propozycji pominięto, bo brakowało faktów.', requirement: 'Kompletna diagnoza.', recommendation: 'Odpowiedz na pytania w panelu „Brakujące informacje”.' })

  // B. Cele
  const obj = B('objectives')
  if (used.has('objectives') || obj) {
    if (!obj) f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'brak_informacji', problem: 'Brak celów projektu.', why: 'Cele łączą diagnozę z działaniami i rezultatami.', requirement: 'Cel główny i maks. kilka celów szczegółowych, mierzalnych i osiągalnych w czasie projektu.', recommendation: 'Sformułuj cel jako zmianę u grupy docelowej (kto, co się zmieni, do kiedy).' })
    else {
      const n = itemsOf(obj).length
      const shared = new Set(tokens(prob)).size ? tokens(obj).filter((t) => new Set(tokens(prob)).has(t)).length : 0
      if (!hasNum(obj)) f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'wymaga_poprawy', problem: 'Cele nie są mierzalne (brak liczb, terminów).', why: 'Bez miary nie da się wykazać osiągnięcia celu w sprawozdaniu.', requirement: 'Cele mierzalne i określone w czasie.', recommendation: 'Dodaj skalę (ilu uczestników, jaka zmiana) i okres realizacji.' })
      else f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'spelniono', problem: 'Cele zawierają miary.', why: '', requirement: 'Cele mierzalne i określone w czasie.', recommendation: 'Sprawdź spójność z wskaźnikami.' })
      if (n > 4) f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'wymaga_poprawy', problem: `Zbyt wiele celów (${n}).`, why: 'Rozproszenie celów osłabia logikę projektu.', requirement: 'Kilka najważniejszych celów.', recommendation: 'Zostaw 1 cel główny i 2–3 szczegółowe.' })
      if (prob && shared < 2) f({ dimension: 'B', field: label('objectives'), block: 'objectives', status: 'wymaga_potwierdzenia', problem: 'Cele słabo nawiązują do opisanego problemu.', why: 'Oceniający sprawdzają logikę: problem → cel → działanie → rezultat.', requirement: 'Cel odpowiada na problem z diagnozy.', recommendation: 'Użyj w celach tych samych pojęć co w diagnozie (np. grupa, potrzeba).' })
    }
  }

  // C. Działania i wykonalność
  const act = B('activities')
  if (!act && !p.projectActivities) f({ dimension: 'C', field: label('activities'), block: 'activities', status: 'brak_informacji', problem: 'Brak opisu działań.', why: 'Działania pokazują, jak osiągniecie cele.', requirement: 'Działania z terminem, miejscem, odbiorcami i osobą odpowiedzialną.', recommendation: 'Opisz każde działanie: co, kiedy, gdzie, dla ilu osób, kto prowadzi.' })
  else {
    const lines = content.budget
    const actText = (act || p.projectActivities).toLowerCase()
    const orphan = lines.filter((l) => l.activity && !actText.includes(l.activity.toLowerCase().slice(0, 12)))
    // ogólnikowe działania („szereg atrakcyjnych działań”) – bez listy, liczb, terminów ani prowadzących
    const actItems = itemsOf(act).length
    const concrete = /\d/.test(act) || /(tygodni|miesiąc|godzin|dni|termin|prowadz|koordynator|trener|instruktor|wolontariusz)/i.test(act)
    if (act && (actItems < 2 && act.length < 300) && !concrete) f({ dimension: 'C', field: label('activities'), block: 'activities', status: 'wymaga_poprawy', problem: 'Działania są opisane ogólnikowo – nie wiadomo, co konkretnie, kiedy, dla ilu osób i kto je prowadzi.', why: 'Oceniający nie mogą ocenić wykonalności ani zasadności kosztów bez konkretnego planu działań.', requirement: 'Działania z terminem, miejscem, odbiorcami i osobą odpowiedzialną.', recommendation: 'Wypisz działania w kolejności realizacji; przy każdym podaj: co, kiedy (miesiąc, częstotliwość), dla ilu osób, kto prowadzi.' })
    else if (generic(act).length) f({ dimension: 'C', field: label('activities'), block: 'activities', status: 'wymaga_poprawy', problem: `Ogólnikowe sformułowania w opisie działań: ${generic(act).join(', ')}.`, why: 'Ogólniki zabierają limit znaków i nie niosą informacji.', requirement: 'Konkretny, sprawdzalny opis.', recommendation: 'Zastąp ogólniki faktami: co, kiedy, dla kogo, ile.' })
    if (orphan.length) f({ dimension: 'C', field: 'Budżet ↔ działania', block: 'activities', status: 'wymaga_poprawy', problem: `Koszty przypisane do działań, których nie ma w opisie: ${orphan.map((l) => l.activity).join(', ')}.`, why: 'Każdy koszt musi wynikać z opisanego działania.', requirement: 'Spójność budżetu z planem działań.', recommendation: 'Dodaj działanie do opisu albo zmień przypisanie kosztu.', source: Q.stawki })
    else if (!(act && (actItems < 2 && act.length < 300) && !concrete)) f({ dimension: 'C', field: label('activities'), block: 'activities', status: 'spelniono', problem: 'Działania są opisane, koszty są przypisane do opisanych działań.', why: '', requirement: 'Spójność budżetu z planem działań.', recommendation: 'Sprawdź terminy w harmonogramie.' })
  }
  if (used.has('risks') || ['proo-1a-2027'].includes(programme?.id ?? '')) {
    const r = B('risks')
    if (!r) f({ dimension: 'C', field: label('risks'), block: 'risks', status: 'brak_informacji', problem: 'Brak analizy ryzyka.', why: 'Wykonalność ocenia się m.in. po tym, jak planujecie reagować na problemy.', requirement: 'Ryzyka z działaniami zapobiegawczymi i reakcją.', recommendation: 'Wskaż 2–3 realne ryzyka (np. niska frekwencja, opóźnienie remontu) i sposób reakcji.', source: Q.ryzyka })
  }

  // D. Grupa docelowa
  const tgt = B('target')
  if (used.has('target') || tgt) {
    if (!tgt) f({ dimension: 'D', field: label('target'), block: 'target', status: 'brak_informacji', problem: 'Brak opisu grupy docelowej.', why: 'Bez określenia odbiorców nie da się ocenić wpływu.', requirement: 'Kto, ilu, jak zostanie zrekrutowany.', recommendation: 'Opisz odbiorców, ich liczbę i sposób rekrutacji.' })
    else {
      if (!hasNum(tgt) && p.projectParticipants == null) f({ dimension: 'D', field: label('target'), block: 'target', status: 'brak_informacji', problem: 'Nie podano liczby uczestników.', why: 'Liczba odbiorców jest podstawą wskaźników i budżetu.', requirement: 'Określona skala.', recommendation: 'Podaj planowaną liczbę uczestników (profil → „planowana liczba uczestników”).' })
      if (!/rekrut|zapros|nabór|zgłosz/i.test(tgt)) f({ dimension: 'D', field: label('target'), block: 'target', status: 'wymaga_poprawy', problem: 'Brak sposobu rekrutacji.', why: 'Oceniający sprawdzają, czy dotrzecie do zakładanej grupy.', requirement: 'Opis rekrutacji i dostępności.', recommendation: 'Napisz, jak i gdzie zaprosicie uczestników.' })
    }
  }

  // E. Rezultaty i wskaźniki
  const res = B('results')
  if (res && !hasNum(res)) f({ dimension: 'E', field: label('results'), block: 'results', status: 'wymaga_poprawy', problem: `Rezultaty nie są mierzalne${generic(res).length ? ` i zawierają ogólniki (${generic(res).join(', ')})` : ''} – nie wiadomo, ile i czego powstanie ani co się zmieni.`, why: 'Rezultat musi dać się sprawdzić w sprawozdaniu; „wiele pozytywnych efektów” nie jest rezultatem.', requirement: 'Rezultaty z wartością docelową, odróżnione od produktów (np. liczba warsztatów) i zmian (np. umiejętności uczestników).', recommendation: 'Dla każdego rezultatu podaj: co (produkt lub zmiana), ile (wartość docelowa), jak sprawdzicie (źródło).', source: Q.wskazniki })
  const ind = B('indicators')
  if (used.has('indicators') || ind) {
    if (!ind) f({ dimension: 'E', field: label('indicators'), block: 'indicators', status: 'brak_informacji', problem: 'Brak wskaźników.', why: 'Wskaźniki są zobowiązaniem rozliczanym w sprawozdaniu.', requirement: 'Wartość docelowa, sposób monitorowania i źródło informacji dla każdego rezultatu.', recommendation: 'Dla każdego rezultatu podaj wartość bazową i docelową, metodę pomiaru i dokument potwierdzający.', source: Q.wskazniki })
    else {
      const its = itemsOf(ind)
      const noTarget = its.filter((l) => !/\d/.test(l))
      const noMethod = its.filter((l) => !/(pomiar|ankiet|list|źród|test|dokument|protok|zdjęc|rejestr)/i.test(l))
      if (!its.length || noTarget.length || noMethod.length) f({ dimension: 'E', field: label('indicators'), block: 'indicators', status: 'wymaga_poprawy', problem: !its.length ? 'Wskaźniki nie mają formy listy z wartościami.' : `${noTarget.length} wskaźn. bez wartości docelowej, ${noMethod.length} bez sposobu pomiaru/źródła.`, why: 'Brak wartości i metody uniemożliwia rozliczenie rezultatu.', requirement: 'Wartość docelowa, sposób monitorowania i źródło informacji.', recommendation: 'Uzupełnij wartości bazowe i docelowe oraz źródło danych (np. listy obecności, ankieta przed/po).', source: Q.wskazniki })
      else f({ dimension: 'E', field: label('indicators'), block: 'indicators', status: 'spelniono', problem: 'Wskaźniki mają wartości i źródła.', why: '', requirement: 'Wartość docelowa, sposób monitorowania i źródło informacji.', recommendation: 'Sprawdź realność wartości docelowych.', source: Q.wskazniki })
    }
  }

  // F. Budżet
  const br = validateBudget(content.budget, o, p, programme)
  const errs = br.issues.filter((i) => i.level === 'blad')
  if (errs.length) for (const e of errs.slice(0, 5)) f({ dimension: 'F', field: 'Budżet', status: e.code === 'pusty' ? 'brak_informacji' : 'wymaga_poprawy', problem: e.text, why: 'Budżet jest oceniany pod kątem zasadności i zgodności z zasadami naboru.', requirement: 'Kalkulacja (ilość × cena), zgodność sum i limitów.', recommendation: 'Popraw pozycję w zakładce „Budżet”.', source: e.code === 'proo-inwestycje' ? ['proo-1a-2027-podrecznik', 'wymagane sfinansowanie ze środków własnych min. 10% wartości wydatku'] : Q.stawki })
  else f({ dimension: 'F', field: 'Budżet', status: br.issues.some((i) => i.level === 'uwaga') ? 'wymaga_potwierdzenia' : 'spelniono', problem: br.issues.some((i) => i.level === 'uwaga') ? `Uwagi: ${br.issues.filter((i) => i.level === 'uwaga').length} (np. źródła cen, uzasadnienia).` : 'Sumy i limity się zgadzają.', why: 'Oceniający sprawdzają, czy stawki są realne.', requirement: 'Stawki jednostkowe adekwatne i realne.', recommendation: 'Uzupełnij źródła cen i uzasadnienia pozycji.', source: Q.stawki })

  // G. Trwałość
  const sus = B('sustainability')
  if (used.has('sustainability') || sus) {
    if (!sus) f({ dimension: 'G', field: label('sustainability'), block: 'sustainability', status: 'brak_informacji', problem: 'Brak opisu trwałości.', why: 'Grantodawcy finansują zmiany, które zostaną po projekcie.', requirement: 'Co i jak będzie kontynuowane po zakończeniu dofinansowania.', recommendation: 'Napisz, kto i za co utrzyma efekty (np. dyżury wolontariuszy, opłaty, partner).', source: Q.trwalosc })
    else if (!/(po zakończ|po projek|kontynu|utrzym|dalej)/i.test(sus)) f({ dimension: 'G', field: label('sustainability'), block: 'sustainability', status: 'wymaga_poprawy', problem: 'Opis trwałości nie mówi, co stanie się po zakończeniu projektu.', why: 'Deklaracje bez mechanizmu nie przekonują oceniających.', requirement: 'Mechanizm utrzymania rezultatów.', recommendation: 'Wskaż konkretne osoby, zasoby i źródła finansowania po projekcie.', source: Q.trwalosc })
    else f({ dimension: 'G', field: label('sustainability'), block: 'sustainability', status: 'spelniono', problem: 'Opisano utrzymanie efektów po projekcie.', why: '', requirement: 'Mechanizm utrzymania rezultatów.', recommendation: 'Sprawdź, czy deklaracje są realne.', source: Q.trwalosc })
  }

  // H. Zgodność z programem
  const m = matchOpportunity(p, o)
  const fm = matchForm(o, d)
  if (fm.status === 'brak' || fm.status === 'niezgodny' || fm.status === 'alternatywny') f({ dimension: 'H', field: 'Formularz', status: fm.status === 'alternatywny' ? 'wymaga_potwierdzenia' : 'brak_informacji', problem: fm.reasons[0] ?? 'Formularz nie jest potwierdzony.', why: 'Treść przygotowana w innym układzie trzeba przenieść i dopasować do oficjalnego formularza.', requirement: 'Wniosek w formularzu właściwym dla naboru.', recommendation: 'Przeszukaj bazę wiedzy lub wgraj oficjalny formularz.' })
  // program rozwoju instytucjonalnego (np. PROO 1a): diagnoza ma dotyczyć potrzeb organizacji, nie tylko problemu odbiorców
  if (programme?.sector === 'rozwój instytucjonalny') {
    const diag = `${B('problem')} ${B('objectives')} ${B('activities')}`
    if (diag.trim() && !/(organizacj\p{L}* (potrzeb|rozw|zasob|potencja|kompetenc|struktur|zarządz)|rozw\p{L}* instytucjonaln|potencjał\p{L}* organizacji|zespoł\p{L}*|kadr|strategi\p{L}* organizacji|wolontariusz\p{L}* organizacji|zaplecz)/iu.test(diag)) f({ dimension: 'H', field: label('problem'), block: 'problem', status: 'wymaga_poprawy', problem: `${programme.name} finansuje rozwój instytucjonalny organizacji, a wniosek opisuje problem odbiorców i działania merytoryczne – brak diagnozy potrzeb rozwojowych samej organizacji.`, why: 'Oceniający sprawdzają adekwatność wniosku do celu priorytetu; projekt dla odbiorców złożony w priorytecie rozwoju instytucjonalnego będzie oceniony nisko lub uznany za niezgodny z celem.', requirement: 'Diagnoza potrzeb organizacji (zasoby, kompetencje, zarządzanie, strategia) i działania wzmacniające jej potencjał.', recommendation: 'Opisz, czego brakuje organizacji (np. kompetencji zespołu, systemów, strategii, zaplecza) i jak dotacja wzmocni jej działanie – albo wybierz nabór na projekty dla odbiorców.', source: Q.diagnoza, risk: { kind: 'merytoryczne', weight: 85 } })
  }
  // niepotwierdzone warunki obowiązkowe (np. data rejestracji, kwota) – ryzyko formalne do wyjaśnienia przed złożeniem
  for (const c of m.checks.filter((x) => x.mandatory && x.status === 'do_weryfikacji')) f({ dimension: 'H', field: c.label, status: 'wymaga_potwierdzenia', problem: c.detail, why: 'Niepotwierdzony warunek obowiązkowy może oznaczać odrzucenie wniosku na etapie oceny formalnej.', requirement: c.label, recommendation: 'Potwierdź ten warunek w dokumentach naboru i w danych organizacji (np. odpis z KRS, budżet) przed złożeniem wniosku.' })
  for (const c of m.checks.filter((x) => x.mandatory && x.status === 'niespelnione')) f({ dimension: 'H', field: c.label, status: 'wymaga_poprawy', problem: c.detail, why: 'Niespełniony wymóg formalny oznacza odrzucenie wniosku bez oceny merytorycznej.', requirement: c.label, recommendation: 'Rozwiąż problem lub wybierz inny nabór.', source: programme?.facts.find((x) => /Grupy nieformalne|Uprawnieni/.test(x.label))?.quote })
  if (form.id === 'erasmus-ka210' || programme?.action === 'KA210') {
    const partners = B('partners')
    if (!partners || /nie dotyczy/i.test(partners)) f({ dimension: 'H', field: label('partners'), block: 'partners', status: 'brak_informacji', problem: 'Brak partnera z innego kraju programu.', why: 'Partnerstwo ponadnarodowe jest kryterium kwalifikowalności KA210.', requirement: 'Min. 2 organizacje z 2 różnych krajów.', recommendation: 'Wskaż partnera zagranicznego (nazwa, kraj, OID, rola).', source: Q.partnerstwo })
    if (p.orgType === 'grupa_nieformalna') f({ dimension: 'H', field: 'Wnioskodawca', status: 'wymaga_poprawy', problem: 'Grupa nieformalna nie może uczestniczyć w KA210.', why: 'Wymóg kwalifikowalności akcji.', requirement: 'Wnioskodawca i partnerzy to organizacje.', recommendation: 'Złóż wniosek przez zarejestrowaną organizację lub wybierz inny program.', source: Q.nieformalne })
  }
  for (const c of programme?.criteria ?? o.evaluationCriteria.map((x) => ({ name: x.name, maxPoints: x.maxPoints, sections: x.sections as string[] }))) {
    const empty = c.sections.filter((s) => !B(s as SectionId))
    if (empty.length) f({ dimension: 'H', field: `Kryterium: ${c.name}`, status: 'brak_informacji', problem: `Puste bloki związane z kryterium: ${empty.join(', ')}.`, why: `Kryterium${c.maxPoints ? ` (${c.maxPoints} pkt)` : ''} będzie oceniane na podstawie tych treści.`, requirement: c.name, recommendation: 'Uzupełnij bloki w bazie treści.' })
  }
  // I. Spójność między sekcjami (liczby uczestników, czas trwania)
  for (const x of consistencyFindings(ctx, d)) f(x)
  return { findings: out, programme }
}

// ---------- Priorytety ----------

export type RiskKind = 'formalne' | 'finansowe' | 'merytoryczne' | 'spojnosc'
export const RISK_LABELS: Record<RiskKind, string> = { formalne: 'Ryzyko formalne (odrzucenie bez oceny)', finansowe: 'Ryzyko finansowe', merytoryczne: 'Słabość merytoryczna', spojnosc: 'Niespójność wniosku' }
const FORMAL_RE = /uprawnion|forma prawna|wnioskodawc|formularz|partner|grupa nieformalna|termin|limit|kwot/i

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
  const blockLabel: Partial<Record<SectionId, string>> = { summary: 'streszczenie', target: 'grupa docelowa', results: 'rezultaty', indicators: 'wskaźniki', activities: 'działania' }
  for (const id of Object.keys(blockLabel) as SectionId[]) {
    const nums = participantNumbers(content.blocks[id]?.content ?? '')
    if (nums.length) sources.push({ label: blockLabel[id]!, value: Math.max(...nums) })
  }
  for (const [fid, st] of Object.entries(d?.fields ?? {})) {
    if (st?.mode !== 'edited' || !st.content) continue
    const nums = participantNumbers(st.content)
    if (nums.length) sources.push({ label: `pole „${fid}”`, value: Math.max(...nums) })
  }
  if (p.projectParticipants != null && p.projectParticipants > 0) sources.push({ label: 'profil organizacji', value: p.projectParticipants })
  const distinct = Array.from(new Set(sources.map((x) => x.value)))
  if (distinct.length > 1) {
    const ref = p.projectParticipants ?? sources.find((x) => x.label === 'grupa docelowa')?.value ?? sources[0].value
    out.push({
      dimension: 'I', field: 'Liczba uczestników', block: 'target', status: 'wymaga_poprawy',
      problem: `Różne liczby uczestników w sekcjach: ${sources.map((x) => `${x.label} – ${x.value}`).join('; ')}.`,
      why: 'Oceniający porównują liczby między sekcjami. Rozbieżność podważa wiarygodność wniosku i utrudnia rozliczenie wskaźników.',
      requirement: 'Ta sama liczba uczestników w grupie docelowej, rezultatach, wskaźnikach i streszczeniu.',
      recommendation: `Ujednolić liczbę (np. ${ref}) we wszystkich sekcjach. Jeśli różnica jest zamierzona (np. ${Math.min(...distinct)} dzieci i dodatkowo rodzice), wyjaśnij to w opisie grupy docelowej.`,
    })
  } else if (sources.length > 1) {
    out.push({ dimension: 'I', field: 'Liczba uczestników', block: 'target', status: 'spelniono', problem: `Liczba uczestników (${distinct[0]}) jest taka sama we wszystkich sekcjach.`, why: '', requirement: 'Spójne liczby w całym wniosku.', recommendation: 'Sprawdź jeszcze budżet (np. liczba posiłków, materiałów).' })
  }
  const tl = content.blocks.timeline?.content ?? ''
  const months = [...tl.matchAll(/(\d{1,2})\s*(?:miesi\p{L}*|mies\.)/giu)].map((m) => Number(m[1]))
  if (p.projectDurationMonths && months.length && !months.includes(p.projectDurationMonths) && Math.max(...months) !== p.projectDurationMonths) {
    out.push({ dimension: 'I', field: 'Czas trwania projektu', block: 'timeline', status: 'wymaga_poprawy', problem: `W profilu projekt trwa ${p.projectDurationMonths} mies., a w harmonogramie: ${Array.from(new Set(months)).join(', ')} mies.`, why: 'Okres realizacji musi być jednakowy w całym wniosku i zgodny z regulaminem naboru.', requirement: 'Jednakowy czas realizacji w profilu, harmonogramie i budżecie.', recommendation: 'Popraw harmonogram albo czas trwania w profilu.' })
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
  return { rows, total, max, note: 'Orientacyjna samoocena kompletności według wag kryteriów z dokumentów programu – nie jest oceną ekspertów ani prawdopodobieństwem dofinansowania. Kryteria bez potwierdzonej wagi są pomijane.' }
}

