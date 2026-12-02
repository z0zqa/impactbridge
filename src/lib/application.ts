import { tr } from '@/lib/edition'
import { formatMoney } from '@/lib/currency/format'
import type { ApplicationDraft, MissingItem, Opportunity, OrgProfile, ProjectContent, SectionId, SectionState, SectionStatus } from '@/types'
import { processDraft } from './ai/markers'
import { expectedForm } from '@/knowledge/formMatch'
import { getProgramme } from '@/knowledge/programmes'
import { SECTIONS, SECTION_BY_ID } from '@/data/sections'
import { FILL_RE, VERIFY_RE } from './ai/types'
import { uid, formatPLN } from './format'
import { matchOpportunity } from './matching'
import { evaluateDraftPractices } from './practices'
import { formatRefs } from '@/data/bestPractices'

export const emptyBlocks = () =>
  Object.fromEntries(SECTIONS.map((s) => [s.id, { content: '', origin: 'empty', confirmed: false } satisfies SectionState])) as Record<SectionId, SectionState>

export const emptyContent = (): ProjectContent => ({ blocks: emptyBlocks(), budget: [] })

/** Uzupełnia brakujące bloki (np. po dodaniu nowych typów bloków). */
export function normalizeContent(c: Partial<ProjectContent> | undefined): ProjectContent {
  const answers = c?.answers ?? {}
  const blocks = { ...emptyBlocks(), ...(c?.blocks ?? {}) }
  // migracja: znaczniki [UZUPEŁNIJ]/[DO WERYFIKACJI] ze starszych wersji przenosimy do listy braków
  for (const id of Object.keys(blocks) as SectionId[]) {
    const b = blocks[id]
    if (/\[(UZUPEŁNIJ|DO WERYFIKACJI):/.test(b.content)) {
      const p = processDraft(b.content, answers)
      blocks[id] = { ...b, content: p.content, missing: mergeMissing(b.missing, p.missing), verify: Array.from(new Set([...(b.verify ?? []), ...p.verify])) }
    }
  }
  return { blocks, budget: c?.budget ?? [], answers, updatedAt: c?.updatedAt }
}

export function mergeMissing(a: MissingItem[] | undefined, b: MissingItem[]) {
  const out = [...(a ?? [])]
  for (const m of b) if (!out.some((x) => x.key === m.key)) out.push(m)
  return out
}

/** Widok szkicu ze wspólną treścią projektu – używany przez kontrolę jakości, asystenta i eksport. */
export const withContent = (d: ApplicationDraft, c: ProjectContent): ApplicationDraft => ({ ...d, sections: c.blocks })

export function createDraft(o: Opportunity, p: OrgProfile): ApplicationDraft {
  const now = new Date().toISOString()
  const attachments: ApplicationDraft['attachments'] = {}
  for (const d of o.requiredDocuments) {
    const onlyInformal = /grup nieformalnych|grupy nieformalnej/i.test(d.note ?? '') || /grupy nieformalnej/i.test(d.name)
    attachments[d.id] = onlyInformal && p.orgType && p.orgType !== 'grupa_nieformalna' ? 'nie_dotyczy' : 'brak'
  }
  const { formId } = expectedForm(o)
  const programme = getProgramme(o.programmeId)
  const fields: ApplicationDraft['fields'] = {}
  // sektor wynika z naboru (np. KA210-YOU) – to fakt z dokumentu naboru, nie deklaracja użytkownika
  if (formId === 'erasmus-ka210' && programme?.sector) fields.sektor = { mode: 'edited', choice: programme.sector === 'młodzież' ? 'Młodzież (YOU)' : 'Edukacja szkolna (SCH)' }
  return { id: uid(), opportunityId: o.id, title: p.projectTitle || o.name, createdAt: now, updatedAt: now, sections: emptyBlocks(), attachments, partnerNote: '', formId: formId ?? undefined, expectedFormId: formId, docKind: 'wniosek', fields }
}

export function sectionStatus(s: SectionState): SectionStatus {
  const c = s.content.trim()
  if (!c || HAS_FILL.test(c) || s.missing?.length) return 'wymaga_uzupelnienia'
  if (HAS_VERIFY.test(c) || s.verify?.length || (s.origin === 'ai' && !s.confirmed)) return 'wymaga_weryfikacji'
  return 'gotowe'
}
const HAS_FILL = /\[UZUPEŁNIJ:/
const HAS_VERIFY = /\[DO WERYFIKACJI:/

export function countMarks(text: string) {
  return { fill: (text.match(FILL_RE) || []).length, verify: (text.match(VERIFY_RE) || []).length }
}

// ================= Kontrola jakości wniosku =================

export type QualityStatus = 'kompletne' | 'do_poprawy' | 'brak_informacji' | 'weryfikacja'
export interface QualityItem {
  id: string
  title: string
  status: QualityStatus
  why: string
  fixes: string[]
  sections: SectionId[]
}

const strip = (s: string) => s.replace(FILL_RE, ' ').replace(VERIFY_RE, ' ')
const words = (s: string) =>
  new Set(strip(s).toLowerCase().replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 4).map((w) => w.slice(0, 6)))
const overlap = (a: string, b: string) => {
  const A = words(a), B = words(b)
  let n = 0
  A.forEach((w) => B.has(w) && n++)
  return n
}
const listItems = (s: string) => strip(s).split('\n').filter((l) => /^\s*(\d+[.)]|[-•])\s+/.test(l)).length
const hasNum = (s: string) => /\d/.test(strip(s))

export function runQualityCheck(d: ApplicationDraft, o: Opportunity, p: OrgProfile): QualityItem[] {
  const S = (id: SectionId) => d.sections[id].content.trim()
  const filled = (id: SectionId) => strip(S(id)).trim().length > 0
  const marks = (id: SectionId) => countMarks(S(id))
  const items: QualityItem[] = []

  // 1. Diagnoza problemu
  {
    const t = S('problem')
    if (!filled('problem')) items.push({ id: 'problem', title: tr('Czy diagnoza problemu jest jasna?', 'Is the problem analysis clear?'), status: 'brak_informacji', why: tr('Sekcja „Diagnoza problemu” jest pusta.', 'The “Problem analysis” section is empty.'), fixes: [tr('Opisz problem: kogo dotyczy, gdzie występuje i skąd o nim wiecie.', 'Describe the problem: who it affects, where it occurs and how you know about it.')], sections: ['problem'] })
    else {
      const fixes: string[] = []
      if (strip(t).length < 300) fixes.push(tr('Rozwiń opis – komisje oczekują zwykle co najmniej kilku zdań konkretnego opisu sytuacji (obecnie poniżej 300 znaków).', 'Expand the description – panels usually expect at least a few sentences describing the situation concretely (currently under 300 characters).'))
      if (!/ankiet|rozmow|obserw|dane|zgłosz|konsultac|badani/i.test(strip(t))) fixes.push(tr('Dodaj źródło wiedzy o problemie (np. „w rozmowach z rodzicami…”, „obserwujemy, że…”).', 'Add how you know about the problem (e.g. “in conversations with parents…”, “we observe that…”).'))
      if (marks('problem').fill) fixes.push(tr(`Uzupełnij ${marks('problem').fill} brakujące informacje oznaczone [UZUPEŁNIJ].`, `Fill in ${marks('problem').fill} missing item(s) marked [UZUPEŁNIJ].`))
      items.push({ id: 'problem', title: tr('Czy diagnoza problemu jest jasna?', 'Is the problem analysis clear?'), status: fixes.length ? (marks('problem').fill ? 'brak_informacji' : 'do_poprawy') : marks('problem').verify ? 'weryfikacja' : 'kompletne', why: fixes.length ? tr('Diagnoza wymaga doprecyzowania.', 'The analysis needs more detail.') : tr('Problem jest opisany i osadzony w kontekście.', 'The problem is described and placed in context.'), fixes, sections: ['problem'] })
    }
  }

  // 2. Cele vs problem
  {
    if (!filled('objectives')) items.push({ id: 'objectives', title: tr('Czy cele odpowiadają na zidentyfikowany problem?', 'Do the objectives respond to the identified problem?'), status: 'brak_informacji', why: tr('Brak sformułowanych celów.', 'No objectives formulated.'), fixes: [tr('Sformułuj cel główny i 2–4 cele szczegółowe.', 'Formulate one main objective and 2–4 specific objectives.')], sections: ['objectives'] })
    else {
      const ov = overlap(S('objectives'), S('problem'))
      const fixes: string[] = []
      if (!/cel główny|celem głównym|głównym celem/i.test(S('objectives'))) fixes.push(tr('Wyodrębnij jeden cel główny („Celem głównym projektu jest…”).', 'Single out one main objective (“The main objective of the project is…”).'))
      if (ov < 2) fixes.push(tr('Cele powinny używać tych samych pojęć co diagnoza – pokaż, jak cel rozwiązuje opisany problem.', 'Objectives should use the same terms as the analysis – show how each objective solves the problem.'))
      if (marks('objectives').fill) fixes.push(tr('Doprecyzuj cele w miejscach oznaczonych [UZUPEŁNIJ] (mierzalny efekt i termin).', 'Refine the objectives where marked [UZUPEŁNIJ] (measurable effect and date).'))
      items.push({ id: 'objectives', title: tr('Czy cele odpowiadają na zidentyfikowany problem?', 'Do the objectives respond to the identified problem?'), status: marks('objectives').fill ? 'brak_informacji' : fixes.length ? 'do_poprawy' : 'kompletne', why: ov >= 2 ? tr(`Cele i diagnoza mają wspólne pojęcia (${ov}).`, `Objectives and analysis share terms (${ov}).`) : tr('Słaby związek między celami a diagnozą problemu.', 'Weak link between objectives and the problem analysis.'), fixes, sections: ['objectives', 'problem'] })
    }
  }

  // 3. Działania vs cele
  {
    if (!filled('activities')) items.push({ id: 'activities', title: tr('Czy planowane działania wspierają cele?', 'Do the planned activities support the objectives?'), status: 'brak_informacji', why: tr('Brak opisu działań.', 'No description of activities.'), fixes: [tr('Wypisz działania w kolejności realizacji.', 'List activities in the order they will happen.')], sections: ['activities'] })
    else {
      const ov = overlap(S('activities'), S('objectives'))
      const n = listItems(S('activities'))
      const fixes: string[] = []
      if (n < 3) fixes.push(tr('Przedstaw co najmniej 3 działania w formie listy.', 'Present at least 3 activities as a list.'))
      if (ov < 2) fixes.push(tr('Każdy cel szczegółowy powinien mieć działanie, które go realizuje – nawiąż do celów w opisie działań.', 'Each specific objective should have an activity that delivers it – refer to the objectives in the activity description.'))
      if (marks('activities').fill) fixes.push(tr('Uzupełnij osoby odpowiedzialne i częstotliwość działań.', 'Add the people responsible and how often activities happen.'))
      items.push({ id: 'activities', title: tr('Czy planowane działania wspierają cele?', 'Do the planned activities support the objectives?'), status: marks('activities').fill ? 'brak_informacji' : fixes.length ? 'do_poprawy' : 'kompletne', why: tr(`Liczba wypunktowanych działań: ${n}; wspólne pojęcia z celami: ${ov}.`, `Listed activities: ${n}; terms shared with objectives: ${ov}.`), fixes, sections: ['activities', 'objectives'] })
    }
  }

  // 4. Rezultaty mierzalne
  {
    const t = S('results')
    if (!filled('results')) items.push({ id: 'results', title: tr('Czy rezultaty są mierzalne?', 'Are the results measurable?'), status: 'brak_informacji', why: tr('Brak opisu rezultatów.', 'No description of results.'), fixes: [tr('Opisz rezultaty z liczbami (np. liczba warsztatów, uczestników).', 'Describe results with numbers (e.g. number of workshops, participants).')], sections: ['results'] })
    else items.push({ id: 'results', title: tr('Czy rezultaty są mierzalne?', 'Are the results measurable?'), status: marks('results').fill ? 'brak_informacji' : hasNum(t) ? 'kompletne' : 'do_poprawy', why: hasNum(t) ? tr('Rezultaty zawierają wartości liczbowe.', 'Results include numeric values.') : tr('Rezultaty nie zawierają wartości liczbowych.', 'Results include no numeric values.'), fixes: hasNum(t) && !marks('results').fill ? [] : [tr('Przy każdym rezultacie podaj wartość i jednostkę (np. „30 warsztatów po 2 godziny”). Podawaj tylko realistyczne wartości.', 'For each result give a value and unit (e.g. “30 two-hour workshops”). Only give realistic values.')], sections: ['results'] })
  }

  // 5. Wskaźniki
  {
    const t = S('indicators')
    const src = /lista obecności|listy obecności|ankiet|dokumentacj|zdjęci|protok|dziennik|rejestr/i.test(t)
    if (!filled('indicators')) items.push({ id: 'indicators', title: tr('Czy określono wskaźniki?', 'Are indicators defined?'), status: 'brak_informacji', why: tr('Brak wskaźników.', 'No indicators.'), fixes: [tr('Dodaj 2–4 wskaźniki z wartością docelową i źródłem weryfikacji.', 'Add 2–4 indicators with a target value and a means of verification.')], sections: ['indicators'] })
    else {
      const fixes: string[] = []
      if (!hasNum(t.replace(/^\s*\d+[.)]/gm, '')) || marks('indicators').fill) fixes.push(tr('Uzupełnij wartości docelowe wskaźników.', 'Add target values for the indicators.'))
      if (!src) fixes.push(tr('Dodaj źródło weryfikacji do każdego wskaźnika (lista obecności, ankieta, dokumentacja zdjęciowa).', 'Add a means of verification to each indicator (attendance list, survey, photo documentation).'))
      items.push({ id: 'indicators', title: tr('Czy określono wskaźniki?', 'Are indicators defined?'), status: marks('indicators').fill ? 'brak_informacji' : fixes.length ? 'do_poprawy' : 'kompletne', why: src ? tr('Wskaźniki mają źródła weryfikacji.', 'Indicators have means of verification.') : tr('Brak źródeł weryfikacji wskaźników.', 'Indicators have no means of verification.'), fixes, sections: ['indicators', 'results'] })
    }
  }

  // 6. Budżet
  {
    const t = strip(S('budget')).replace(/(\d)\s(?=\d{3}\b)/g, '$1')
    const fixes: string[] = []
    let status: QualityStatus = 'kompletne'
    if (!filled('budget')) { status = 'brak_informacji'; fixes.push(tr('Uzasadnij koszty i powiąż je z działaniami.', 'Justify the costs and link them to activities.')) }
    else {
      if (p.fundingNeeded != null && !t.includes(String(p.fundingNeeded))) fixes.push(tr(`Kwota wnioskowana z profilu (${formatPLN(p.fundingNeeded)}) nie pojawia się w uzasadnieniu budżetu – sprawdź spójność.`, `The amount requested in the profile (${formatPLN(p.fundingNeeded)}) does not appear in the budget justification – check consistency.`))
      if (p.fundingNeeded != null && (p.fundingNeeded > o.maxGrant || p.fundingNeeded < o.minGrant)) fixes.push(tr(`Wnioskowana kwota jest poza zakresem programu (${formatMoney(o.minGrant, o.currency ?? 'PLN')}–${formatMoney(o.maxGrant, o.currency ?? 'PLN')}).`, `The requested amount is outside the programme range (${formatMoney(o.minGrant, o.currency ?? 'PLN')}–${formatMoney(o.maxGrant, o.currency ?? 'PLN')}).`))
      if (overlap(S('budget'), S('activities')) < 2) fixes.push(tr('Nazwij pozycje budżetu tak samo jak działania, których dotyczą.', 'Name budget lines the same way as the activities they relate to.'))
      if (/remont|adaptac/i.test(S('budget') + S('activities')) && o.ineligibleCosts.some((c) => /remont/i.test(c))) fixes.push(tr('Regulamin wyklucza prace remontowe – usuń je z budżetu lub sfinansuj z innego źródła.', 'The rules exclude renovation work – remove it from the budget or fund it from another source.'))
      if (o.ownContribution.required && !/wkład/i.test(t)) fixes.push(tr(`Program wymaga wkładu własnego (min. ${o.ownContribution.minPercent}%) – opisz go w budżecie.`, `The programme requires own contribution (min. ${o.ownContribution.minPercent}%) – describe it in the budget.`))
      if (marks('budget').fill) { status = 'brak_informacji'; fixes.push(tr('Uzupełnij kwoty dla poszczególnych działań.', 'Add amounts for each activity.')) }
      else if (fixes.length) status = 'do_poprawy'
      else if (marks('budget').verify) status = 'weryfikacja'
    }
    items.push({ id: 'budget', title: tr('Czy budżet jest spójny z planowanymi działaniami?', 'Is the budget consistent with the planned activities?'), status, why: status === 'kompletne' ? tr('Budżet odnosi się do działań i kwoty wnioskowanej.', 'The budget refers to the activities and the requested amount.') : tr('Budżet wymaga uzupełnienia lub uspójnienia.', 'The budget needs completing or aligning.'), fixes, sections: ['budget', 'activities'] })
  }

  // 7. Kryteria oceny programu
  {
    const all = strip(SECTIONS.map((s) => S(s.id)).join(' ')).toLowerCase()
    const missing = o.evaluationCriteria.filter((c) => !c.keywords.some((k) => all.includes(k.toLowerCase())))
    items.push({
      id: 'criteria', title: tr('Czy wniosek odnosi się do kryteriów oceny programu?', 'Does the application address the programme’s assessment criteria?'),
      status: missing.length === 0 ? 'kompletne' : missing.length === o.evaluationCriteria.length ? 'brak_informacji' : 'do_poprawy',
      why: missing.length === 0 ? tr(`Wniosek odnosi się do wszystkich ${o.evaluationCriteria.length} kryteriów oceny.`, `The application addresses all ${o.evaluationCriteria.length} assessment criteria.`) : tr(`Nie znaleziono odniesień do ${missing.length} z ${o.evaluationCriteria.length} kryteriów.`, `No references found to ${missing.length} of ${o.evaluationCriteria.length} criteria.`),
      fixes: missing.map((c) => tr(`Kryterium „${c.name}” (${c.maxPoints} pkt): ${c.description} Najlepiej w sekcji: ${c.sections.map((s) => SECTION_BY_ID[s].title).join(', ')}.`, `Criterion “${c.name}” (${c.maxPoints} pts): ${c.description} Best addressed in: ${c.sections.map((s) => SECTION_BY_ID[s].title).join(', ')}.`)),
      sections: Array.from(new Set(missing.flatMap((c) => c.sections))),
    })
  }

  // 8. Dokumenty obowiązkowe
  {
    const missingDocs = o.requiredDocuments.filter((doc) => doc.mandatory && d.attachments[doc.id] === 'brak')
    items.push({
      id: 'documents', title: tr('Czy przygotowano obowiązkowe załączniki?', 'Are the mandatory attachments ready?'),
      status: missingDocs.length ? 'brak_informacji' : 'kompletne',
      why: missingDocs.length ? tr(`Brakuje ${missingDocs.length} obowiązkowych załączników.`, `${missingDocs.length} mandatory attachment(s) missing.`) : tr('Wszystkie obowiązkowe załączniki oznaczono jako gotowe lub niedotyczące.', 'All mandatory attachments are marked ready or not applicable.'),
      fixes: missingDocs.map((doc) => `${tr('Przygotuj', 'Prepare')}: ${doc.name}${doc.note ? ` (${doc.note})` : ''}`),
      sections: [],
    })
  }

  // 9. Dobre praktyki z poradników dla wnioskodawców
  {
    const res = evaluateDraftPractices(d, p, o)
    const failed = res.filter((r) => r.result === false)
    const verifyP = res.filter((r) => r.result === 'verify')
    const okN = res.filter((r) => r.result === true).length
    items.push({
      id: 'practices', title: tr('Czy wniosek stosuje dobre praktyki z poradników?', 'Does the application follow good practice from guides?'),
      status: !res.length ? 'brak_informacji' : failed.length ? 'do_poprawy' : verifyP.length ? 'weryfikacja' : 'kompletne',
      why: res.length ? tr(`Spełnione wskazówki: ${okN} z ${res.length}. Wskazówki pochodzą z publicznych poradników (np. Podręcznik Wnioskodawcy PROO, webinarium NOWEFIO, Erasmus+ Programme Guide).`, `Tips met: ${okN} of ${res.length}. Tips come from public guides (e.g. the PROO applicant handbook, the NOWEFIO webinar, the Erasmus+ Programme Guide).`) : tr('Uzupełnij sekcje wniosku, aby ocenić stosowanie dobrych praktyk.', 'Fill in the application sections to check good practice.'),
      fixes: [
        ...failed.map((r) => `${r.practice.title} (${r.sectionId === 'general' ? tr('cały wniosek', 'whole application') : SECTION_BY_ID[r.sectionId].title}): ${r.practice.text} [${tr('źródło', 'source')}: ${formatRefs(r.practice.refs)}]`),
        ...verifyP.map((r) => `${tr('Do sprawdzenia', 'To check')} – ${r.practice.title}: ${r.practice.text} [${tr('źródło', 'source')}: ${formatRefs(r.practice.refs)}]`),
      ],
      sections: Array.from(new Set([...failed, ...verifyP].map((r) => r.sectionId).filter((s): s is SectionId => s !== 'general'))),
    })
  }

  // 10. Weryfikacja człowieka
  {
    const m = matchOpportunity(p, o)
    const unconfirmed = SECTIONS.filter((s) => d.sections[s.id].origin === 'ai' && !d.sections[s.id].confirmed)
    const verifyMarks = SECTIONS.filter((s) => marks(s.id).verify > 0)
    const formal = m.checks.filter((c) => c.status !== 'spelnione')
    const fixes = [
      ...unconfirmed.map((s) => tr(`Przeczytaj i potwierdź propozycję AI w sekcji „${s.title}”.`, `Read and confirm the AI suggestion in section “${s.title}”.`)),
      ...verifyMarks.map((s) => tr(`Usuń lub potwierdź ${marks(s.id).verify} znacznik(i) [DO WERYFIKACJI] w sekcji „${s.title}”.`, `Remove or confirm ${marks(s.id).verify} [DO WERYFIKACJI] marker(s) in section “${s.title}”.`)),
      ...formal.map((c) => tr(`Wymóg formalny „${c.label}”: ${c.status === 'niespelnione' ? 'NIESPEŁNIONY' : 'do weryfikacji'} – ${c.detail}`, `Formal requirement “${c.label}”: ${c.status === 'niespelnione' ? 'NOT MET' : 'to verify'} – ${c.detail}`)),
    ]
    items.push({ id: 'human', title: tr('Elementy wymagające weryfikacji przez człowieka', 'Items that need human verification'), status: fixes.length ? 'weryfikacja' : 'kompletne', why: fixes.length ? tr('Te elementy muszą zostać sprawdzone przez osobę składającą wniosek.', 'These items must be checked by the person submitting the application.') : tr('Brak elementów oznaczonych do weryfikacji.', 'No items marked for verification.'), fixes, sections: [...unconfirmed.map((s) => s.id), ...verifyMarks.map((s) => s.id)] })
  }

  return items
}

// ================= Eksport =================

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob(['﻿' + content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'wniosek'
