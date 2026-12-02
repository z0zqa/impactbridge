import { bilingual, tr } from '@/lib/edition'
import { LEGACY_FIELD_CONCEPT, resolveConcept } from '@/lib/org/autofill'
import type { ApplicationDraft, BudgetLine, MissingItem, Opportunity, OrgProfile, ProjectContent, SectionId } from '@/types'
import type { FormField, FormSection, FormTemplate } from './types'
import { FORM_TEMPLATES } from './templates'
import { SECTION_BY_ID } from '@/data/sections'
import { ORG_TYPE_LABELS } from '@/lib/labels'
import { spheresForAreas, sphereLabel } from '@/data/legal'
import { addMonths, formatMonth, formatPLN } from '@/lib/format'
import { fill } from '@/lib/ai/types'
import { condense } from '@/lib/condense'
import { PROFILE_QUESTIONS, questionize } from './questions'

export interface FormContext {
  profile: OrgProfile
  content: ProjectContent
  opportunity: Opportunity
}

// ---------- Pola dynamiczne: kryteria oceny naboru ----------

export function resolveSections(form: FormTemplate, o: Opportunity): FormSection[] {
  if (!form.criteriaFields || !o.evaluationCriteria.length) return form.sections
  return [
    ...form.sections,
    {
      id: 'kryteria', title: tr('Uzasadnienie spełnienia kryteriów naboru', 'How the project meets the call criteria'),
      fields: o.evaluationCriteria.map((c) => ({
        id: `kryt-${c.id}`, label: tr(`Kryterium: ${c.name} (${c.maxPoints} pkt)`, `Criterion: ${c.name} (${c.maxPoints} pts)`), instruction: c.description || undefined,
        type: 'long' as const, required: true, blocks: c.sections,
      })),
    },
  ]
}

export const allFields = (form: FormTemplate, o: Opportunity) => resolveSections(form, o).flatMap((s) => s.fields)

// ---------- Dane z profilu ----------

const PROFILE_LABELS: Partial<Record<keyof OrgProfile, string>> = {
  projectParticipants: 'planowana liczba uczestników', volunteers: 'liczba wolontariuszy',
  name: 'nazwa', orgType: 'forma prawna', registrationNumber: 'numer KRS / ewidencji', nip: 'NIP', regon: 'REGON', address: 'adres',
  email: 'e-mail', phone: 'telefon', website: 'strona www', representatives: 'osoby upoważnione do reprezentacji',
  contactPerson: 'osoba do kontaktu', bankAccount: 'numer rachunku bankowego', fundingNeeded: 'wnioskowana kwota', areas: 'obszary działalności',
}
export const profileLabel = (k: keyof OrgProfile) => PROFILE_LABELS[k] ?? String(k)

function profileValue(p: OrgProfile, k: keyof OrgProfile): string | null {
  // identyfikatory: formularz (szablony polskie) pyta o pojęcie – wartość zależy od kraju i formy prawnej organizacji (lib/org/autofill)
  if (k === 'registrationNumber' || k === 'nip' || k === 'regon') {
    const informal = p.orgType === 'grupa_nieformalna'
    if (informal && !p.fiscalSponsor?.name) return `${profileLabel(k)}: nie dotyczy (grupa nieformalna)`
    const r = resolveConcept(p, LEGACY_FIELD_CONCEPT[k], 'PL')
    if (r.status === 'not_applicable') return `${profileLabel(k)}: nie dotyczy${r.note ? ` (${r.note})` : ''}`
    if (r.status === 'missing' || !r.value) return null
    return r.needsConfirmation ? `${r.value} [DO POTWIERDZENIA: ${r.note}]` : r.value
  }
  const v = p[k]
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return null
  if (k === 'orgType') return ORG_TYPE_LABELS[v as keyof typeof ORG_TYPE_LABELS]
  if (k === 'fundingNeeded') return formatPLN(v as number)
  if (k === 'areas') return spheresForAreas(v as OrgProfile['areas']).map((s) => `art. 4 ust. 1 pkt ${s} – ${sphereLabel(s)}`).join('; ')
  return String(v)
}

/** Brakujące dane profilu dla pola. */
export function missingProfile(field: FormField, p: OrgProfile) {
  return (field.profile ?? []).filter((k) => profileValue(p, k) == null)
}

// ---------- Budżet ----------

export const lineTotal = (l: BudgetLine) => (l.qty ?? 0) * (l.unitPrice ?? 0)
export const isGrant = (l: BudgetLine) => l.costType === 'dotacja'

export function budgetTotals(lines: BudgetLine[]) {
  const total = lines.reduce((a, l) => a + lineTotal(l), 0)
  const grant = lines.filter(isGrant).reduce((a, l) => a + lineTotal(l), 0)
  const inKind = lines.filter((l) => l.costType === 'wklad_osobowy' || l.costType === 'wklad_rzeczowy').reduce((a, l) => a + lineTotal(l), 0)
  return { total, grant, other: total - grant, inKind, ownFinancial: lines.filter((l) => l.costType === 'wklad_finansowy').reduce((a, l) => a + lineTotal(l), 0) }
}

export const COST_TYPE_LABELS: Record<BudgetLine['costType'], string> = {
  dotacja: 'z dotacji', wklad_finansowy: 'wkład własny finansowy', wklad_osobowy: 'wkład osobowy (praca)', wklad_rzeczowy: 'wkład rzeczowy', inne_zrodla: 'inne źródła',
}

/** Kalkulacja w opisie pozycji, np. „20 h × 70 zł”. */
export const calcText = (l: BudgetLine) => (l.qty != null && l.unitPrice != null ? `${l.qty} ${l.unit || 'szt.'} × ${formatPLN(l.unitPrice)}` : fill('ilość × cena jednostkowa'))

function budgetSummary(ctx: FormContext, limit?: number) {
  const lines = ctx.content.budget
  if (!lines.length) {
    const txt = ctx.content.blocks.budget.content.trim()
    return txt || fill('kluczowe pozycje kosztów – uzupełnij budżet w bazie treści')
  }
  const grantLines = lines.filter(isGrant).sort((a, b) => lineTotal(b) - lineTotal(a))
  const t = budgetTotals(lines)
  const parts = [
    `Wnioskowana kwota: ${formatPLN(t.grant || ctx.profile.fundingNeeded)}.`,
    `Kluczowe pozycje: ${grantLines.map((l) => `${l.name} – ${lineTotal(l) ? formatPLN(lineTotal(l)) : fill('kwota')}`).join('; ') || fill('pozycje z dotacji')}.`,
    t.other ? `Wkład własny i inne źródła: ${formatPLN(t.other)}.` : '',
  ].filter(Boolean)
  return condense(parts.join(' '), limit).text
}

// ---------- Dopasowanie do limitu ----------

/**
 * Zgodność wsteczna: dawniej skracaliśmy przez obcinanie. Teraz kondensujemy całe zdania (lib/condense) –
 * nigdy nie tniemy w połowie zdania; gdy kondensacja nie wystarcza, pole ma status „za długie”.
 */
export function shorten(text: string, limit?: number): { text: string; shortened: boolean } {
  const r = condense(text, limit)
  return { text: r.text, shortened: r.condensed }
}

// ---------- Sprawozdanie: plan → wykonanie ----------

/**
 * Buduje szkielet sprawozdania z planu zapisanego w bazie treści: przy każdym planowanym rezultacie / działaniu
 * dodaje miejsce na wykonanie i ewentualne przyczyny odstępstw. Wykonania nigdy nie zgadujemy.
 */
export function reportSkeleton(from: SectionId, ctx: FormContext) {
  const plan = ctx.content.blocks[from]?.content ?? ''
  const items = plan.split('\n').map((l) => l.trim()).filter((l) => /^(\d+[.)]|[-•])\s+/.test(l)).map((l) => l.replace(/^(\d+[.)]|[-•])\s+/, '').replace(/\[(UZUPEŁNIJ|DO WERYFIKACJI):[^\]]*\]/g, '').replace(/(\s*·\s*)+/g, ' · ').replace(/[\s·:]+$/, '').trim()).filter(Boolean)
  if (!items.length) return fill(from === 'indicators' ? 'osiągnięte rezultaty z liczbami i sposobem pomiaru – plan w bloku „Wskaźniki” jest pusty' : 'opis wykonania działań – plan w bloku „Planowane działania” jest pusty')
  return items.map((it, i) => from === 'indicators'
    ? `${i + 1}. ${it}\n   Osiągnięto: ${fill('wartość faktyczna')} · Sposób pomiaru: ${fill('np. listy obecności')} · Jeśli mniej niż planowano – przyczyny: ${fill('przyczyny lub „nie dotyczy”')}`
    : `${i + 1}. ${it}\n   Jak zrealizowano (skala, terminy, uczestnicy): ${fill('opis wykonania')} · Odstępstwa od planu i przyczyny: ${fill('opis lub „brak”')}`).join('\n')
}

// ---------- Składanie pola ----------

export interface ComposedField {
  text: string
  /** Treść skondensowano (usunięto zdania), by zmieścić się w limicie. */
  shortened: boolean
  /** Zdania pominięte przy kondensacji. */
  omitted?: string[]
  /** Bloki, z których pochodzi treść (do nawigacji i statusów). */
  sourceBlocks: SectionId[]
  missingProfile: (keyof OrgProfile)[]
  /** Pierwotna długość przed skróceniem. */
  fullLength: number
}

export function composeField(field: FormField, ctx: FormContext): ComposedField {
  const p = ctx.profile
  const missing = missingProfile(field, p)
  if (field.type === 'consent' || field.type === 'choice' || field.type === 'manual') {
    return { text: '', shortened: false, sourceBlocks: [], missingProfile: [], fullLength: 0 }
  }
  if (field.type === 'amount') {
    const v = profileValue(p, 'fundingNeeded') ?? fill('wnioskowana kwota')
    return { text: v, shortened: false, sourceBlocks: [], missingProfile: missing, fullLength: v.length }
  }
  if (field.type === 'number') {
    const k = field.profile?.[0]
    const raw = k ? p[k] : null
    const v = typeof raw === 'number' ? String(raw) : fill(k ? profileLabel(k) : 'liczba')
    return { text: v, shortened: false, sourceBlocks: [], missingProfile: missing, fullLength: v.length }
  }
  if (field.reportFrom) {
    const v = reportSkeleton(field.reportFrom, ctx)
    return { text: v, shortened: false, sourceBlocks: [field.reportFrom], missingProfile: [], fullLength: v.length }
  }
  if (field.defaultText && !field.blocks?.length && !field.profile?.length) {
    return { text: field.defaultText, shortened: false, sourceBlocks: [], missingProfile: [], fullLength: field.defaultText.length }
  }
  if (field.type === 'dates') {
    // formularz wymaga dokładnych dat – pytamy wprost, zamiast zgadywać dzień
    const start = p.projectStart ? fill(`Którego dnia rozpoczniecie projekt (planowany miesiąc: ${formatMonth(p.projectStart)})?`) : fill('Kiedy rozpoczniecie projekt (dokładna data)?')
    const end = p.projectStart && p.projectDurationMonths ? fill(`Którego dnia zakończycie projekt (planowany miesiąc: ${formatMonth(addMonths(p.projectStart, p.projectDurationMonths - 1))})?`) : fill('Kiedy zakończycie projekt (dokładna data)?')
    const v = `Data rozpoczęcia: ${start}\nData zakończenia: ${end}`
    return { text: v, shortened: false, sourceBlocks: ['timeline'], missingProfile: [], fullLength: v.length }
  }
  if (field.type === 'budget') {
    const v = field.budgetLayout === 'summary' ? budgetSummary(ctx, field.charLimit) : budgetTableText(field.budgetLayout ?? 'grant-other', ctx)
    return { text: v, shortened: false, sourceBlocks: field.budgetLayout === 'activity-calc' || field.budgetLayout === 'activity-lumpsum' ? ['activities', 'budget'] : ['budget'], missingProfile: [], fullLength: v.length }
  }

  const parts: string[] = []
  // dane z profilu
  if (field.profile?.length) {
    const vals = field.profile.map((k) => profileValue(p, k) ?? fill(profileLabel(k)))
    parts.push(field.profile.length === 1 ? vals[0] : vals.join('\n'))
  }
  // bloki treści
  const used: SectionId[] = []
  ;(field.blocks ?? []).forEach((b, i) => {
    const c = ctx.content.blocks[b]?.content.trim()
    if (!c) return
    used.push(b)
    parts.push(field.headings?.[i] ? `${field.headings[i]}:\n${c}` : c)
  })
  const full = parts.join('\n\n')
  const s = condense(full, field.charLimit)
  return { text: s.text, shortened: s.condensed && s.text !== full, omitted: s.omitted, sourceBlocks: field.blocks ?? [], missingProfile: missing, fullLength: full.length }
}

/** Wartość pola: ręczna edycja ma pierwszeństwo przed składaniem automatycznym. */
export function fieldValue(field: FormField, d: ApplicationDraft, ctx: FormContext) {
  const st = d.fields?.[field.id]
  const composed = composeField(field, ctx)
  if (st?.mode === 'edited' && st.content != null) return { ...composed, text: st.content, shortened: false, edited: true }
  return { ...composed, edited: false }
}

// ---------- Tabele budżetu ----------

export interface BudgetTable { columns: string[]; rows: string[][]; footer: string[] }

export function budgetTable(layout: NonNullable<FormField['budgetLayout']>, ctx: FormContext): BudgetTable {
  const lines = ctx.content.budget
  const t = budgetTotals(lines)
  const money = (n: number) => (n ? formatPLN(n) : '—')
  if (layout === 'by-activity') {
    const groups = new Map<string, BudgetLine[]>()
    const admin = lines.filter((l) => l.category === 'administracyjne')
    for (const l of lines.filter((x) => x.category !== 'administracyjne')) groups.set(l.activity || 'Bez przypisania do działania', [...(groups.get(l.activity || 'Bez przypisania do działania') ?? []), l])
    const rows: string[][] = []
    let i = 0
    for (const [act, ls] of groups) {
      i++
      rows.push([`I.${i}`, `Działanie: ${act}`, '', '', '', ''])
      ls.forEach((l, j) => rows.push([`I.${i}.${j + 1}`, l.name, l.unit || '—', l.unitPrice != null ? formatPLN(l.unitPrice) : '—', l.qty != null ? String(l.qty) : '—', money(lineTotal(l))]))
    }
    const sumAct = lines.filter((x) => x.category !== 'administracyjne').reduce((a, l) => a + lineTotal(l), 0)
    rows.push(['', 'Suma kosztów realizacji zadania', '', '', '', money(sumAct)])
    rows.push(['II.', 'Koszty administracyjne', '', '', '', ''])
    admin.forEach((l, j) => rows.push([`II.${j + 1}`, l.name, l.unit || '—', l.unitPrice != null ? formatPLN(l.unitPrice) : '—', l.qty != null ? String(l.qty) : '—', money(lineTotal(l))]))
    rows.push(['', 'Suma kosztów administracyjnych', '', '', '', money(admin.reduce((a, l) => a + lineTotal(l), 0))])
    return { columns: ['Lp.', 'Rodzaj kosztu', 'Miara', 'Koszt jedn.', 'Liczba', 'Wartość'], rows, footer: ['', 'Suma wszystkich kosztów realizacji zadania', '', '', '', money(t.total)] }
  }
  if (layout === 'categories') {
    const cats: [NonNullable<BudgetLine['category']>, string][] = [['programowe', 'KOSZTY PROGRAMOWE'], ['administracyjne', 'KOSZTY ADMINISTRACYJNE'], ['pozostale', 'KOSZTY POZOSTAŁE']]
    const rows: string[][] = []
    let n = 0
    for (const [cat, title] of cats) {
      const ls = lines.filter((l) => (l.category ?? 'programowe') === cat)
      rows.push(['', title, '', '', '', '', '', ''])
      ls.forEach((l) => { n++; rows.push([`${n}.`, l.name, l.unit || '—', l.qty != null ? String(l.qty) : '—', l.unitPrice != null ? formatPLN(l.unitPrice) : '—', money(lineTotal(l)), money(isGrant(l) ? lineTotal(l) : 0), money(isGrant(l) ? 0 : lineTotal(l))]) })
      const sum = ls.reduce((a, l) => a + lineTotal(l), 0), sg = ls.filter(isGrant).reduce((a, l) => a + lineTotal(l), 0)
      rows.push(['', `Suma: ${title.toLowerCase()}`, '', '', '', money(sum), money(sg), money(sum - sg)])
    }
    return { columns: ['Lp.', 'Pozycja', 'Jednostka', 'Liczba', 'Koszt jedn.', 'Razem', 'Z grantu', 'Z innych środków'], rows, footer: ['', 'KOSZTY CAŁKOWITE', '', '', '', money(t.total), money(t.grant), money(t.other)] }
  }
  if (layout === 'grant-other-actual') {
    const g = (l: BudgetLine) => (isGrant(l) ? lineTotal(l) : 0)
    const ga = (l: BudgetLine) => (isGrant(l) ? l.actual ?? 0 : 0)
    const sum = (f: (l: BudgetLine) => number) => lines.reduce((a, l) => a + f(l), 0)
    return {
      columns: ['Lp.', 'Rodzaj wydatku', 'Umowa: wartość', 'Umowa: z dotacji', 'Umowa: z innych źródeł', 'Faktycznie: wartość', 'Faktycznie: z dotacji', 'Faktycznie: z innych źródeł'],
      rows: lines.map((l, i) => [`${i + 1}.`, `${l.name}${isGrant(l) ? '' : ` (${COST_TYPE_LABELS[l.costType]})`}`, money(lineTotal(l)), money(g(l)), money(lineTotal(l) - g(l)), l.actual != null ? money(l.actual) : fill('kwota'), l.actual != null ? money(ga(l)) : '', l.actual != null ? money(l.actual - ga(l)) : '']),
      footer: ['', 'Suma wszystkich wydatków', money(t.total), money(t.grant), money(t.other), money(sum((l) => l.actual ?? 0)), money(sum(ga)), money(sum((l) => (l.actual ?? 0) - ga(l)))],
    }
  }
  if (layout === 'planned-actual') {
    const actualTotal = lines.reduce((a, l) => a + (l.actual ?? 0), 0)
    return {
      columns: ['Lp.', 'Rodzaj kosztu', 'Działanie', 'Koszty zgodnie z umową', 'Faktycznie poniesione'],
      rows: lines.map((l, i) => [`${i + 1}.`, l.name, l.activity || '—', money(lineTotal(l)), l.actual != null ? money(l.actual) : fill('kwota faktyczna')]),
      footer: ['', 'Suma wszystkich kosztów', '', money(t.total), money(actualTotal)],
    }
  }
  if (layout === 'sources-actual') {
    const act = (pred: (l: BudgetLine) => boolean) => lines.filter(pred).reduce((a, l) => a + (l.actual ?? 0), 0)
    const plan = (pred: (l: BudgetLine) => boolean) => lines.filter(pred).reduce((a, l) => a + lineTotal(l), 0)
    const fin = (l: BudgetLine) => l.costType === 'wklad_finansowy' || l.costType === 'inne_zrodla'
    const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : '—')
    const actualTotal = act(() => true)
    return {
      columns: ['Źródło finansowania', 'Zgodnie z umową', 'Faktycznie poniesione'],
      rows: [
        ['1. Dotacja', money(plan(isGrant)), money(act(isGrant))],
        ['2. Inne środki finansowe (własne, z innych źródeł)', money(plan(fin)), money(act(fin))],
        ['3.1 Wkład osobowy', money(plan((l) => l.costType === 'wklad_osobowy')), money(act((l) => l.costType === 'wklad_osobowy'))],
        ['3.2 Wkład rzeczowy', money(plan((l) => l.costType === 'wklad_rzeczowy')), money(act((l) => l.costType === 'wklad_rzeczowy'))],
        ['4. Udział dotacji w kosztach całkowitych', pct(plan(isGrant), t.total), pct(act(isGrant), actualTotal)],
      ],
      footer: ['Razem', money(t.total), money(actualTotal)],
    }
  }
  if (layout === 'total-grant') {
    return {
      columns: ['Nazwa kosztu', 'Zadanie', 'Wydatki ogółem', 'Dofinansowanie'],
      rows: lines.map((l) => [l.name, l.activity || '—', money(lineTotal(l)), money(isGrant(l) ? lineTotal(l) : 0)]),
      footer: ['Razem', '', money(t.total), money(t.grant)],
    }
  }
  // grant-other (domyślnie) – oferta 19a / ogólny
  return {
    columns: ['Lp.', 'Rodzaj kosztu (kalkulacja)', 'Wartość', 'Z dotacji', 'Z innych źródeł'],
    rows: lines.map((l, i) => [`${i + 1}.`, `${l.name} (${calcText(l)}${isGrant(l) ? '' : `; ${COST_TYPE_LABELS[l.costType]}`})`, money(lineTotal(l)), money(isGrant(l) ? lineTotal(l) : 0), money(isGrant(l) ? 0 : lineTotal(l))]),
    footer: ['', 'Suma wszystkich kosztów', money(t.total), money(t.grant), money(t.other)],
  }
}

/** Opis działań z kalkulacją kosztów przy każdym działaniu (wzorzec z wniosku o mikrodotację). */
export function activityCalcText(ctx: FormContext) {
  const items = (ctx.content.blocks.activities.content || ctx.profile.projectActivities)
    .split(/\n|;/).map((l) => l.trim()).filter((l) => l && !/^\s{2,}/.test(l))
    .filter((l) => /^(\d+[.)]|[-•])\s+/.test(l) || !/:/.test(l))
    .map((l) => l.replace(/^(\d+[.)]|[-•])\s+/, '').trim()).filter((l) => !/^Przy każdym działaniu/.test(l))
  if (!items.length) return fill('działania z kalkulacją kosztów')
  const lines = ctx.content.budget
  const norm = (s: string) => s.toLowerCase().slice(0, 18)
  return items.map((a, i) => {
    const ls = lines.filter((l) => l.activity && (norm(l.activity) === norm(a) || a.toLowerCase().includes(l.activity.toLowerCase()) || l.activity.toLowerCase().includes(a.toLowerCase().slice(0, 18))))
    const calc = ls.length ? ls.map((l) => `${l.name}: ${calcText(l)} = ${lineTotal(l) ? formatPLN(lineTotal(l)) : fill('kwota')}${isGrant(l) ? '' : ` (${COST_TYPE_LABELS[l.costType]})`}`).join('; ') : fill('kalkulacja: ilość × cena jednostkowa – uzupełnij pozycje budżetu dla tego działania')
    const total = ls.reduce((s, l) => s + lineTotal(l), 0)
    return `${i + 1}. ${a}\n   Miejsce i termin: ${fill('gdzie i kiedy')} · Liczba odbiorców: ${fill('ile osób')} · Osoba odpowiedzialna: ${fill('rola')}\n   Kalkulacja kosztu: ${calc}${total ? `. Łączny koszt: ${formatPLN(total)}` : ''}`
  }).join('\n')
}

/** Działania z opisem wymaganym w Erasmus+ KA210 i kwotą przypisaną do działania (z pozycji budżetu). */
export function activityLumpSumText(ctx: FormContext) {
  const items = (ctx.content.blocks.activities.content || ctx.profile.projectActivities)
    .split(/\n|;/).map((l) => l.trim()).filter((l) => l && /^(\d+[.)]|[-•])\s+/.test(l) || (l && !/:/.test(l) && !/^Przy każdym/.test(l)))
    .map((l) => l.replace(/^(\d+[.)]|[-•])\s+/, '').trim()).filter((l) => l && !/^Przy każdym działaniu/.test(l))
  if (!items.length) return fill('działania projektu')
  const lines = ctx.content.budget
  return items.map((a, i) => {
    const ls = lines.filter((l) => l.activity && (a.toLowerCase().includes(l.activity.toLowerCase()) || l.activity.toLowerCase().includes(a.toLowerCase().slice(0, 18))))
    const total = ls.reduce((s, l) => s + lineTotal(l), 0)
    return [
      `Działanie ${i + 1}: ${a}`,
      `   Miejsce i termin: ${fill('miejsce, daty')} · Organizacja prowadząca: ${fill('która organizacja')}`,
      `   Treść: ${fill('co dokładnie się wydarzy')}`,
      `   Grupa docelowa i odbiorcy rezultatów: ${fill('kto uczestniczy, kto skorzysta')}`,
      `   Jak działanie przybliża do celów projektu: ${fill('związek z celami')}`,
      `   Oczekiwane rezultaty: ${fill('rezultaty działania')}`,
      `   Kwota przypisana do działania i sposób jej ustalenia: ${total ? `${formatPLN(total)} wg pozycji budżetu (${ls.map((l) => `${l.name}: ${calcText(l)}`).join('; ')}) – przelicz na EUR` : fill('kwota w EUR i sposób wyliczenia')}`,
    ].join('\n')
  }).join('\n\n')
}

export function budgetTableText(layout: NonNullable<FormField['budgetLayout']>, ctx: FormContext) {
  if (layout === 'activity-calc') return activityCalcText(ctx)
  if (layout === 'activity-lumpsum') return activityLumpSumText(ctx)
  if (!ctx.content.budget.length) return ''
  const tb = budgetTable(layout, ctx)
  return [tb.columns.join(' | '), ...tb.rows.map((r) => r.join(' | ')), tb.footer.join(' | ')].join('\n')
}

// ---------- Reguły formularza ----------

export interface RuleResult { id: string; label: string; status: 'ok' | 'blad' | 'weryfikacja'; detail: string }

export function evaluateRules(form: FormTemplate, ctx: FormContext, d?: ApplicationDraft): RuleResult[] {
  const p = ctx.profile
  const t = budgetTotals(ctx.content.budget)
  return form.rules.map((r) => {
    switch (r.check) {
      case 'maxDurationDays': {
        const m = p.projectDurationMonths
        if (!m) return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Brak czasu trwania w profilu.', 'No project duration in the profile.') }
        if (m > 3) return { id: r.id, label: r.label, status: 'blad', detail: tr(`Projekt trwa ${m} mies. – w tym trybie zmieść się w 90 dniach albo wydziel część projektu (np. jedno wydarzenie).`, `The project lasts ${m} months – this route requires 90 days at most, or carve out part of the project (e.g. one event).`) }
        return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Sprawdź daty dzienne – 3 miesiące to nie zawsze 90 dni.', 'Check the exact dates – 3 months is not always 90 days.') }
      }
      case 'maxGrant': {
        const need = t.grant || p.fundingNeeded || 0
        if (!need) return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Brak wnioskowanej kwoty.', 'No requested amount.') }
        return need > Number(r.value)
          ? { id: r.id, label: r.label, status: 'blad', detail: tr(`Wnioskowana kwota ${formatPLN(need)} przekracza ${formatPLN(Number(r.value))}.`, `The requested amount ${formatPLN(need)} exceeds ${formatPLN(Number(r.value))}.`) }
          : { id: r.id, label: r.label, status: 'ok', detail: tr(`${formatPLN(need)} mieści się w limicie.`, `${formatPLN(need)} is within the limit.`) }
      }
      case 'grantRange': {
        const [min, max] = String(r.value).split('-').map(Number)
        const need = t.grant || p.fundingNeeded || 0
        if (!need) return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Brak wnioskowanej kwoty.', 'No requested amount.') }
        return need < min || need > max
          ? { id: r.id, label: r.label, status: 'blad', detail: tr(`Wnioskowana kwota ${formatPLN(need)} jest poza zakresem ${formatPLN(min)}–${formatPLN(max)} – ogranicz projekt do części, która się mieści, albo wybierz inny nabór.`, `The requested amount ${formatPLN(need)} is outside the range ${formatPLN(min)}–${formatPLN(max)} – limit the project to a part that fits or choose another call.`) }
          : { id: r.id, label: r.label, status: 'ok', detail: tr(`${formatPLN(need)} mieści się w zakresie.`, `${formatPLN(need)} is within the range.`) }
      }
      case 'maxEquipmentShare': {
        if (!ctx.content.budget.length) return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Budżet nie ma jeszcze pozycji.', 'The budget has no lines yet.') }
        const eq = ctx.content.budget.filter((l) => l.isEquipment && isGrant(l)).reduce((a, l) => a + lineTotal(l), 0)
        const share = t.grant ? (eq / t.grant) * 100 : 0
        return share > Number(r.value)
          ? { id: r.id, label: r.label, status: 'blad', detail: tr(`Sprzęt i wyposażenie to ${share.toFixed(0)}% kwoty z grantu (limit ${r.value}%).`, `Equipment is ${share.toFixed(0)}% of the grant amount (limit ${r.value}%).`) }
          : { id: r.id, label: r.label, status: 'ok', detail: tr(`Sprzęt i wyposażenie: ${share.toFixed(0)}% kwoty z grantu. Oznacz takie pozycje w budżecie flagą „sprzęt”.`, `Equipment: ${share.toFixed(0)}% of the grant amount. Mark such lines in the budget with the “equipment” flag.`) }
      }
      case 'maxGoals': {
        const n = (ctx.content.blocks.objectives.content.match(/^\s*\d+[.)]\s+/gm) ?? []).length
        if (!n) return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Blok „Cele projektu” nie zawiera jeszcze ponumerowanych celów.', 'The “Project objectives” block has no numbered objectives yet.') }
        return n > Number(r.value) ? { id: r.id, label: r.label, status: 'blad', detail: tr(`W bloku celów jest ${n} ponumerowanych celów – wybierz najważniejsze.`, `The objectives block has ${n} numbered objectives – choose the most important.`) } : { id: r.id, label: r.label, status: 'ok', detail: tr(`Liczba celów: ${n}.`, `Number of objectives: ${n}.`) }
      }
      case 'minActivities': {
        const n = (ctx.content.blocks.activities.content.match(/^\s*\d+[.)]\s+/gm) ?? []).length || (ctx.profile.projectActivities.split(/;|\n/).filter((x) => x.trim()).length)
        return n < Number(r.value) ? { id: r.id, label: r.label, status: 'blad', detail: tr(`Zaplanowano ${n} działań.`, `${n} activities planned.`) } : { id: r.id, label: r.label, status: 'ok', detail: tr(`Zaplanowano ${n} działań – rekrutacja, promocja i zarządzanie się nie liczą.`, `${n} activities planned – recruitment, promotion and management do not count.`) }
      }
      case 'grantMatchesAward': {
        const awarded = Number((d?.fields?.['kwota-przyznana']?.content ?? '').replace(/[^\d,.]/g, '').replace(',', '.'))
        if (!awarded) return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Wpisz kwotę przyznanej dotacji w polu „Kwota przyznanej dotacji”.', 'Enter the awarded amount in the “Kwota przyznanej dotacji” (awarded amount) field.') }
        return t.grant === awarded
          ? { id: r.id, label: r.label, status: 'ok', detail: tr(`Suma z dotacji (${formatPLN(t.grant)}) równa się przyznanej kwocie.`, `The grant total (${formatPLN(t.grant)}) equals the awarded amount.`) }
          : { id: r.id, label: r.label, status: 'blad', detail: tr(`Suma z dotacji w budżecie: ${formatPLN(t.grant)}, przyznano: ${formatPLN(awarded)}. Zmniejsz pozycje lub ogranicz działania i opisz zmiany w skorygowanym harmonogramie.`, `Grant total in the budget: ${formatPLN(t.grant)}, awarded: ${formatPLN(awarded)}. Reduce lines or activities and describe the changes in the revised timeline.`) }
      }
      case 'internationalPartner': {
        const partners = ctx.content.blocks.partners.content
        return { id: r.id, label: r.label, status: /\[UZUPEŁNIJ|nie dotyczy/i.test(partners) || !partners.trim() ? 'blad' : 'weryfikacja', detail: !partners.trim() || /nie dotyczy/i.test(partners) ? tr('Blok „Partnerstwo” nie wskazuje partnera z innego kraju – bez niego wniosek jest niekwalifikowalny.', 'The “Partnership” block names no partner from another country – without one the application is ineligible.') : tr('Potwierdź, że partner pochodzi z innego kraju programu i ma numer OID.', 'Confirm that the partner is from another programme country and has an OID.') }
      }
      case 'authorship':
        return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Treść musi być Waszego autorstwa – propozycje asystenta traktuj jako szkic, który sami przeredagujecie i potwierdzicie.', 'The content must be your own – treat the assistant’s suggestions as a draft you rewrite and confirm.') }
      case 'inKindNotFromGrant':
        return { id: r.id, label: r.label, status: 'ok', detail: tr('Zapewnione przez strukturę budżetu – pozycje wkładu osobowego i rzeczowego trafiają do kolumny „z innych źródeł”.', 'Ensured by the budget structure – volunteer and in-kind lines go into the “other sources” column.') }
      case 'grantMatchesRequest': {
        if (!ctx.content.budget.length) return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Budżet nie ma jeszcze pozycji – dodaj je w bazie treści.', 'The budget has no lines yet – add them in the content base.') }
        if (p.fundingNeeded == null) return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Brak wnioskowanej kwoty w profilu.', 'No requested amount in the profile.') }
        return t.grant === p.fundingNeeded
          ? { id: r.id, label: r.label, status: 'ok', detail: tr(`Suma z dotacji: ${formatPLN(t.grant)}.`, `Grant total: ${formatPLN(t.grant)}.`) }
          : { id: r.id, label: r.label, status: 'blad', detail: tr(`Suma z dotacji w budżecie: ${formatPLN(t.grant)}, w profilu: ${formatPLN(p.fundingNeeded)}.`, `Grant total in the budget: ${formatPLN(t.grant)}, in the profile: ${formatPLN(p.fundingNeeded)}.`) }
      }
      case 'language':
        return { id: r.id, label: r.label, status: 'weryfikacja', detail: tr('Przygotuj tłumaczenie na język angielski przed złożeniem.', 'Prepare an English translation before submitting.') }
    }
  })
}

// ---------- Statusy i postęp ----------

export type FieldStatus = 'gotowe' | 'uzupelnienia' | 'weryfikacji' | 'za_dlugie' | 'decyzja'

export function fieldStatus(field: FormField, d: ApplicationDraft, ctx: FormContext): FieldStatus {
  const st = d.fields?.[field.id]
  if (field.type === 'consent') return st?.checked ? 'gotowe' : 'decyzja'
  if (field.type === 'choice') return st?.choice ? 'gotowe' : 'decyzja'
  if (field.type === 'manual') return st?.content?.trim() ? 'gotowe' : field.required ? 'uzupelnienia' : 'gotowe'
  const v = fieldValue(field, d, ctx)
  if (field.type === 'budget' && !v.text.trim()) return field.required ? 'uzupelnienia' : 'gotowe'
  if (!v.text.trim()) return field.required ? 'uzupelnienia' : 'gotowe'
  if (/\[UZUPEŁNIJ:/.test(v.text)) return 'uzupelnienia'
  if (!v.edited && v.sourceBlocks.some((b) => ctx.content.blocks[b]?.missing?.length)) return 'uzupelnienia'
  if (field.charLimit && v.text.length > field.charLimit) return 'za_dlugie'
  if (v.shortened) return 'weryfikacji'
  if (/\[DO WERYFIKACJI:/.test(v.text)) return 'weryfikacji'
  if (!v.edited && v.sourceBlocks.some((b) => ctx.content.blocks[b]?.origin === 'ai' && !ctx.content.blocks[b]?.confirmed && ctx.content.blocks[b]?.content.trim())) return 'weryfikacji'
  return 'gotowe'
}

// ---------- Statusy pól (6) i postęp liczony z faktycznych wartości ----------

export type FieldState6 = 'puste' | 'z_profilu' | 'propozycja_ai' | 'weryfikacja' | 'zatwierdzone' | 'nie_dotyczy'

export const FIELD_STATE_LABELS: Record<FieldState6, string> = bilingual<FieldState6>({
  puste: ['Puste', 'Empty'],
  z_profilu: ['Uzupełniono z profilu', 'Filled in from profile'],
  propozycja_ai: ['Propozycja AI', 'AI suggestion'],
  weryfikacja: ['Wymaga weryfikacji', 'Needs verification'],
  zatwierdzone: ['Zatwierdzone przez użytkownika', 'Approved by user'],
  nie_dotyczy: ['Nie dotyczy', 'Not applicable'],
})

/** Sygnatura treści – zatwierdzenie traci ważność, gdy treść pola się zmieni. */
export function textHash(t: string) {
  let h = 5381
  for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

export interface FieldInfo {
  state: FieldState6
  text: string
  /** Brakujące informacje (pytania z bloków źródłowych, dane profilu, pozostawione znaczniki). */
  missing: MissingItem[]
  verify: string[]
  reasons: string[]
  tooLong: boolean
  condensed: boolean
  omitted: string[]
}

export function fieldInfo(field: FormField, d: ApplicationDraft, ctx: FormContext): FieldInfo {
  const st = d.fields?.[field.id]
  const base: Omit<FieldInfo, 'state'> = { text: '', missing: [], verify: [], reasons: [], tooLong: false, condensed: false, omitted: [] }
  if (st?.notApplicable) return { ...base, state: 'nie_dotyczy' }
  if (field.type === 'consent') return { ...base, state: st?.checked ? 'zatwierdzone' : 'puste', reasons: st?.checked ? [] : [tr('Oświadczenie zaznacza wyłącznie użytkownik.', 'Only the user can tick a declaration.')] }
  if (field.type === 'choice') return { ...base, state: st?.choice ? 'zatwierdzone' : 'puste', text: st?.choice ?? '' }
  // pole ręczne wypełnia wyłącznie użytkownik – wpisanie wartości jest jego decyzją
  if (field.type === 'manual') return { ...base, text: st?.content ?? '', state: st?.content?.trim() ? 'zatwierdzone' : 'puste' }
  const v = fieldValue(field, d, ctx)
  const text = v.text
  const missing: MissingItem[] = []
  const verify: string[] = []
  const blocks = v.edited ? [] : v.sourceBlocks
  for (const b of blocks) {
    for (const m of ctx.content.blocks[b]?.missing ?? []) if (!missing.some((x) => x.key === m.key)) missing.push(m)
    for (const q of ctx.content.blocks[b]?.verify ?? []) if (!verify.includes(q)) verify.push(q)
  }
  // pytania zgłoszone przy propozycji asystenta dla tego konkretnego pola (pola bez odpowiednika w bazie treści)
  for (const m of st?.missing ?? []) if (!missing.some((x) => x.key === m.key)) missing.push(m)
  for (const k of v.missingProfile) missing.push({ key: `profil-${String(k)}`, question: PROFILE_QUESTIONS[k] ?? `${profileLabel(k)} – ${tr('uzupełnij w profilu organizacji', 'add it to the organisation profile')}.` })
  for (const m of text.matchAll(/\[UZUPEŁNIJ:\s*([^\]]*)\]/g)) { const key = `pole-${field.id}-${m[1]}`; if (!missing.some((x) => x.key === key)) missing.push({ key, question: questionize(m[1]) }) }
  for (const m of text.matchAll(/\[DO WERYFIKACJI:\s*([^\]]*)\]/g)) if (!verify.includes(m[1].trim())) verify.push(m[1].trim())
  const tooLong = !!field.charLimit && text.length > field.charLimit
  const info = { ...base, text, missing, verify, tooLong, condensed: v.shortened, omitted: v.omitted ?? [] }
  if (!text.trim()) return { ...info, state: 'puste' }
  // pole z brakującymi informacjami nie liczy się jako zatwierdzone, nawet jeśli wcześniej je zatwierdzono
  if (st?.approvedHash && st.approvedHash === textHash(text) && !missing.length) return { ...info, state: 'zatwierdzone' }
  const reasons: string[] = []
  if (tooLong) reasons.push(tr(`Przekroczony limit: ${text.length}/${field.charLimit} znaków – przeredaguj treść (nie obcinamy jej automatycznie).`, `Limit exceeded: ${text.length}/${field.charLimit} characters – edit the text (we never cut it automatically).`))
  if (v.shortened) reasons.push(tr('Treść skondensowano do limitu – sprawdź, czy nie wypadło nic ważnego.', 'The text was condensed to fit the limit – check nothing important was lost.'))
  if (verify.length) reasons.push(tr(`Do potwierdzenia: ${verify.length}.`, `To confirm: ${verify.length}.`))
  if (missing.length) reasons.push(tr(`Brakujące informacje: ${missing.length}.`, `Missing information: ${missing.length}.`))
  if (v.edited) reasons.push(tr('Treść wpisana ręcznie – zatwierdź pole, gdy będzie gotowe.', 'Text entered manually – approve the field when ready.'))
  const origins = blocks.map((b) => ctx.content.blocks[b]?.origin).filter(Boolean)
  const fromAi = origins.includes('ai')
  const onlyProfile = !v.edited && (blocks.length ? origins.every((o) => o === 'profile') : true)
  const state: FieldState6 = tooLong || v.shortened || verify.length || v.edited ? 'weryfikacja' : fromAi ? 'propozycja_ai' : onlyProfile ? 'z_profilu' : 'weryfikacja'
  return { ...info, state, reasons }
}

export function formProgress(form: FormTemplate, d: ApplicationDraft, ctx: FormContext) {
  const fields = allFields(form, ctx.opportunity)
  const statuses = fields.map((f) => fieldStatus(f, d, ctx))
  const infos = fields.map((f) => fieldInfo(f, d, ctx))
  const count = (s: FieldStatus) => statuses.filter((x) => x === s).length
  const c6 = (s: FieldState6) => infos.filter((x) => x.state === s).length
  const approved = c6('zatwierdzone') + c6('nie_dotyczy')
  const missingKeys = new Set(infos.flatMap((i) => i.missing.map((m) => m.key)))
  return {
    total: fields.length, done: count('gotowe'), fill: count('uzupelnienia'), verify: count('weryfikacji'), tooLong: count('za_dlugie'), decision: count('decyzja'),
    /** Postęp = pola zatwierdzone przez użytkownika lub oznaczone „nie dotyczy”. */
    pct: Math.round((approved / Math.max(1, fields.length)) * 100),
    approved,
    empty: c6('puste'),
    fromProfile: c6('z_profilu'),
    aiDrafts: c6('propozycja_ai'),
    awaitingVerification: c6('weryfikacja'),
    awaitingInput: infos.filter((i) => i.missing.length || (i.state === 'puste')).length,
    missingQuestions: missingKeys.size,
  }
}

// ---------- Agregacja: czego potrzebujesz do tego formularza ----------

export interface NeededInfo {
  profile: (keyof OrgProfile)[]
  emptyBlocks: SectionId[]
  incompleteBlocks: SectionId[]
  budgetMissing: boolean
}

export function neededInfo(form: FormTemplate, ctx: FormContext): NeededInfo {
  const fields = allFields(form, ctx.opportunity)
  const profile = Array.from(new Set(fields.flatMap((f) => missingProfile(f, ctx.profile))))
  const blocks = Array.from(new Set(fields.flatMap((f) => f.blocks ?? [])))
  const emptyBlocks = blocks.filter((b) => !ctx.content.blocks[b]?.content.trim())
  const incompleteBlocks = blocks.filter((b) => /\[UZUPEŁNIJ:/.test(ctx.content.blocks[b]?.content ?? '') || !!ctx.content.blocks[b]?.missing?.length)
  const budgetMissing = fields.some((f) => f.type === 'budget') && !ctx.content.budget.length
  return { profile, emptyBlocks, incompleteBlocks, budgetMissing }
}

/** W ilu szablonach formularzy wykorzystywany jest blok – pokazuje wartość wypełnienia go raz. */
export function blockReuse(id: SectionId) {
  return FORM_TEMPLATES.filter((f) => f.sections.some((s) => s.fields.some((x) => x.blocks?.includes(id) || (id === 'budget' && x.type === 'budget')))).length
}

export const blockTitle = (id: SectionId) => SECTION_BY_ID[id].title
