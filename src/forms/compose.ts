import type { ApplicationDraft, BudgetLine, Opportunity, OrgProfile, ProjectContent, SectionId } from '@/types'
import type { FormField, FormSection, FormTemplate } from './types'
import { FORM_TEMPLATES } from './templates'
import { SECTION_BY_ID } from '@/data/sections'
import { ORG_TYPE_LABELS } from '@/lib/labels'
import { spheresForAreas, sphereLabel } from '@/data/legal'
import { addMonths, formatMonth, formatPLN } from '@/lib/format'
import { fill } from '@/lib/ai/types'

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
      id: 'kryteria', title: 'Uzasadnienie spełnienia kryteriów naboru',
      fields: o.evaluationCriteria.map((c) => ({
        id: `kryt-${c.id}`, label: `Kryterium: ${c.name} (${c.maxPoints} pkt)`, instruction: c.description || undefined,
        type: 'long' as const, required: true, blocks: c.sections,
      })),
    },
  ]
}

export const allFields = (form: FormTemplate, o: Opportunity) => resolveSections(form, o).flatMap((s) => s.fields)

// ---------- Dane z profilu ----------

const PROFILE_LABELS: Partial<Record<keyof OrgProfile, string>> = {
  name: 'nazwa', orgType: 'forma prawna', registrationNumber: 'numer KRS / ewidencji', nip: 'NIP', regon: 'REGON', address: 'adres',
  email: 'e-mail', phone: 'telefon', website: 'strona www', representatives: 'osoby upoważnione do reprezentacji',
  contactPerson: 'osoba do kontaktu', bankAccount: 'numer rachunku bankowego', fundingNeeded: 'wnioskowana kwota', areas: 'obszary działalności',
}
export const profileLabel = (k: keyof OrgProfile) => PROFILE_LABELS[k] ?? String(k)

function profileValue(p: OrgProfile, k: keyof OrgProfile): string | null {
  const informal = p.orgType === 'grupa_nieformalna'
  if ((k === 'registrationNumber' || k === 'nip' || k === 'regon') && informal) return `${profileLabel(k)}: nie dotyczy (grupa nieformalna)`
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
  return shorten(parts.join(' '), limit).text
}

// ---------- Skracanie ----------

/**
 * Tryb demonstracyjny skraca przez obcięcie całych akapitów i zdań (nie streszcza).
 * Prawdziwy model AI mógłby streszczać – wynik i tak wymaga przeczytania przez człowieka.
 */
export function shorten(text: string, limit?: number): { text: string; shortened: boolean } {
  if (!limit || text.length <= limit) return { text, shortened: false }
  const paras = text.split(/\n{2,}/)
  let out = ''
  for (const para of paras) {
    const candidate = out ? `${out}\n\n${para}` : para
    if (candidate.length <= limit) { out = candidate; continue }
    // dotnij akapit do pełnych zdań
    const room = limit - (out ? out.length + 2 : 0)
    if (room > 80) {
      const sentences = para.match(/[^.!?\n]+[.!?]?(\s+|$)/g) ?? [para]
      let part = ''
      for (const s of sentences) { if ((part + s).length > room) break; part += s }
      if (part.trim()) out = out ? `${out}\n\n${part.trim()}` : part.trim()
    }
    break
  }
  if (!out) out = text.slice(0, limit).replace(/\s+\S*$/, '')
  return { text: out, shortened: true }
}

// ---------- Składanie pola ----------

export interface ComposedField {
  text: string
  shortened: boolean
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
  if (field.type === 'dates') {
    const start = p.projectStart ? fill(`data dzienna w ${formatMonth(p.projectStart)}`) : fill('data rozpoczęcia')
    const end = p.projectStart && p.projectDurationMonths ? fill(`data dzienna w ${formatMonth(addMonths(p.projectStart, p.projectDurationMonths - 1))}`) : fill('data zakończenia')
    const v = `Data rozpoczęcia: ${start}\nData zakończenia: ${end}`
    return { text: v, shortened: false, sourceBlocks: ['timeline'], missingProfile: [], fullLength: v.length }
  }
  if (field.type === 'budget') {
    const v = field.budgetLayout === 'summary' ? budgetSummary(ctx, field.charLimit) : budgetTableText(field.budgetLayout ?? 'grant-other', ctx)
    return { text: v, shortened: false, sourceBlocks: ['budget'], missingProfile: [], fullLength: v.length }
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
  const s = shorten(full, field.charLimit)
  return { text: s.text, shortened: s.shortened, sourceBlocks: field.blocks ?? [], missingProfile: missing, fullLength: full.length }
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
    for (const l of lines) groups.set(l.activity || 'Bez przypisania do działania', [...(groups.get(l.activity || 'Bez przypisania do działania') ?? []), l])
    const rows: string[][] = []
    let i = 0
    for (const [act, ls] of groups) {
      i++
      rows.push([`I.${i}`, `Działanie: ${act}`, '', '', '', ''])
      ls.forEach((l, j) => rows.push([`I.${i}.${j + 1}`, l.name, l.unit || '—', l.unitPrice != null ? formatPLN(l.unitPrice) : '—', l.qty != null ? String(l.qty) : '—', money(lineTotal(l))]))
    }
    return { columns: ['Lp.', 'Rodzaj kosztu', 'Miara', 'Koszt jedn.', 'Liczba', 'Wartość'], rows, footer: ['', 'Suma kosztów', '', '', '', money(t.total)] }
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

export function budgetTableText(layout: NonNullable<FormField['budgetLayout']>, ctx: FormContext) {
  if (!ctx.content.budget.length) return ''
  const tb = budgetTable(layout, ctx)
  return [tb.columns.join(' | '), ...tb.rows.map((r) => r.join(' | ')), tb.footer.join(' | ')].join('\n')
}

// ---------- Reguły formularza ----------

export interface RuleResult { id: string; label: string; status: 'ok' | 'blad' | 'weryfikacja'; detail: string }

export function evaluateRules(form: FormTemplate, ctx: FormContext): RuleResult[] {
  const p = ctx.profile
  const t = budgetTotals(ctx.content.budget)
  return form.rules.map((r) => {
    switch (r.check) {
      case 'maxDurationDays': {
        const m = p.projectDurationMonths
        if (!m) return { id: r.id, label: r.label, status: 'weryfikacja', detail: 'Brak czasu trwania w profilu.' }
        if (m > 3) return { id: r.id, label: r.label, status: 'blad', detail: `Projekt trwa ${m} mies. – w tym trybie zmieść się w 90 dniach albo wydziel część projektu (np. jedno wydarzenie).` }
        return { id: r.id, label: r.label, status: 'weryfikacja', detail: 'Sprawdź daty dzienne – 3 miesiące to nie zawsze 90 dni.' }
      }
      case 'maxGrant': {
        const need = t.grant || p.fundingNeeded || 0
        if (!need) return { id: r.id, label: r.label, status: 'weryfikacja', detail: 'Brak wnioskowanej kwoty.' }
        return need > Number(r.value)
          ? { id: r.id, label: r.label, status: 'blad', detail: `Wnioskowana kwota ${formatPLN(need)} przekracza ${formatPLN(Number(r.value))}.` }
          : { id: r.id, label: r.label, status: 'ok', detail: `${formatPLN(need)} mieści się w limicie.` }
      }
      case 'inKindNotFromGrant':
        return { id: r.id, label: r.label, status: 'ok', detail: 'Zapewnione przez strukturę budżetu – pozycje wkładu osobowego i rzeczowego trafiają do kolumny „z innych źródeł”.' }
      case 'grantMatchesRequest': {
        if (!ctx.content.budget.length) return { id: r.id, label: r.label, status: 'weryfikacja', detail: 'Budżet nie ma jeszcze pozycji – dodaj je w bazie treści.' }
        if (p.fundingNeeded == null) return { id: r.id, label: r.label, status: 'weryfikacja', detail: 'Brak wnioskowanej kwoty w profilu.' }
        return t.grant === p.fundingNeeded
          ? { id: r.id, label: r.label, status: 'ok', detail: `Suma z dotacji: ${formatPLN(t.grant)}.` }
          : { id: r.id, label: r.label, status: 'blad', detail: `Suma z dotacji w budżecie: ${formatPLN(t.grant)}, w profilu: ${formatPLN(p.fundingNeeded)}.` }
      }
      case 'language':
        return { id: r.id, label: r.label, status: 'weryfikacja', detail: 'Przygotuj tłumaczenie na język angielski przed złożeniem.' }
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
  if (field.charLimit && v.text.length > field.charLimit) return 'za_dlugie'
  if (v.shortened) return 'weryfikacji'
  if (/\[DO WERYFIKACJI:/.test(v.text)) return 'weryfikacji'
  if (!v.edited && v.sourceBlocks.some((b) => ctx.content.blocks[b]?.origin === 'ai' && !ctx.content.blocks[b]?.confirmed && ctx.content.blocks[b]?.content.trim())) return 'weryfikacji'
  return 'gotowe'
}

export function formProgress(form: FormTemplate, d: ApplicationDraft, ctx: FormContext) {
  const fields = allFields(form, ctx.opportunity)
  const statuses = fields.map((f) => fieldStatus(f, d, ctx))
  const count = (s: FieldStatus) => statuses.filter((x) => x === s).length
  const done = count('gotowe')
  return { total: fields.length, done, fill: count('uzupelnienia'), verify: count('weryfikacji'), tooLong: count('za_dlugie'), decision: count('decyzja'), pct: Math.round((done / Math.max(1, fields.length)) * 100) }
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
  const incompleteBlocks = blocks.filter((b) => /\[UZUPEŁNIJ:/.test(ctx.content.blocks[b]?.content ?? ''))
  const budgetMissing = fields.some((f) => f.type === 'budget') && !ctx.content.budget.length
  return { profile, emptyBlocks, incompleteBlocks, budgetMissing }
}

/** W ilu szablonach formularzy wykorzystywany jest blok – pokazuje wartość wypełnienia go raz. */
export function blockReuse(id: SectionId) {
  return FORM_TEMPLATES.filter((f) => f.sections.some((s) => s.fields.some((x) => x.blocks?.includes(id) || (id === 'budget' && x.type === 'budget')))).length
}

export const blockTitle = (id: SectionId) => SECTION_BY_ID[id].title
