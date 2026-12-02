import { tr } from '@/lib/edition'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { HelpCircle, MessageSquareText, ShieldAlert } from 'lucide-react'
import type { ApplicationDraft, MissingItem, SectionId } from '@/types'
import type { FormTemplate } from '@/forms/types'
import { Badge, Button, Card, Modal, Textarea } from '@/components/ui'
import { allFields, blockTitle, fieldInfo, type FormContext } from '@/forms/compose'
import { useStore } from '@/store/AppStore'
import { blockPatch, generateBlock } from './generation'
import { mergeMissing } from '@/lib/application'
import { cn } from '@/lib/format'

export interface MissingEntry { item: MissingItem; blocks: SectionId[]; fields: string[]; required: number; weight: number }

/** Agreguje brakujące informacje z pól formularza (lub wszystkich bloków) i nadaje priorytet. */
export function collectMissing(ctx: FormContext, d: ApplicationDraft, form?: FormTemplate, onlyBlock?: SectionId): MissingEntry[] {
  const map = new Map<string, MissingEntry>()
  const crit = (b: SectionId) => ctx.opportunity.evaluationCriteria.filter((c) => c.sections.includes(b)).reduce((a, c) => a + (c.maxPoints || 0), 0)
  const add = (m: MissingItem, b: SectionId | null, field: string | null, required: boolean) => {
    const e = map.get(m.key) ?? { item: m, blocks: [], fields: [], required: 0, weight: 0 }
    if (b && !e.blocks.includes(b)) { e.blocks.push(b); e.weight += crit(b) / 10 }
    if (field && !e.fields.includes(field)) { e.fields.push(field); if (required) e.required++ }
    e.weight = e.required * 2 + e.fields.length + e.blocks.reduce((a, x) => a + crit(x) / 10, 0)
    map.set(m.key, e)
  }
  if (form) {
    for (const f of allFields(form, ctx.opportunity)) {
      const info = fieldInfo(f, d, ctx)
      for (const m of info.missing) {
        const b = (f.blocks ?? []).find((x) => ctx.content.blocks[x]?.missing?.some((y) => y.key === m.key)) ?? null
        if (onlyBlock && b !== onlyBlock) continue
        add(m, b, f.label, f.required)
      }
    }
  }
  for (const [id, b] of Object.entries(ctx.content.blocks) as [SectionId, (typeof ctx.content.blocks)[SectionId]][]) {
    if (onlyBlock && id !== onlyBlock) continue
    if (form && !allFields(form, ctx.opportunity).some((f) => f.blocks?.includes(id))) continue
    for (const m of b.missing ?? []) add(m, id, null, false)
  }
  return [...map.values()].sort((a, b) => b.weight - a.weight)
}

/** Ujednolicony panel „Brakujące informacje” z przyciskiem wywiadu. */
export function MissingInfoPanel({ ctx, d, form, onOpen }: { ctx: FormContext; d: ApplicationDraft; form?: FormTemplate; onOpen: () => void }) {
  const entries = useMemo(() => collectMissing(ctx, d, form), [ctx, d, form])
  const verify = Array.from(new Set(Object.values(ctx.content.blocks).flatMap((b) => b.verify ?? [])))
  return (
    <Card className={cn('p-5', entries.length ? 'border-amber-200' : 'border-teal-200')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold text-navy"><HelpCircle className="h-5 w-5 text-amber-500" />{tr(' Brakujące informacje (', ' Missing information (')}{entries.length})</p>
        <Button size="sm" onClick={onOpen} disabled={!entries.length}><MessageSquareText className="h-4 w-4" />{tr(' Odpowiedz na brakujące pytania', ' Answer the missing questions')}</Button>
      </div>
      <p className="mt-1 text-sm text-navy-500">{tr('Asystent nie wstawia do treści luk ani zmyślonych danych – zbiera pytania tutaj. Odpowiedzi zapisują się w banku odpowiedzi i są używane we wszystkich formularzach.', 'The assistant never inserts gaps or made-up data – it collects questions here. Answers are saved in the answer bank and used in all forms.')}</p>
      {entries.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {entries.slice(0, 6).map((e) => <li key={e.item.key} className="flex flex-wrap items-center gap-1.5"><span className="text-navy-700">• {e.item.question}</span>{e.blocks.map((b) => <Badge key={b} tone="sand">{blockTitle(b)}</Badge>)}{e.required > 0 && <Badge tone="red">{tr('pole obowiązkowe', 'mandatory field')}</Badge>}</li>)}
          {entries.length > 6 && <li className="text-navy-400">…{tr('i', 'and')} {entries.length - 6} {tr('więcej', 'more')}</li>}
        </ul>
      )}
      {verify.length > 0 && (
        <div className="mt-3 border-t border-navy-100 pt-3 text-sm">
          <p className="flex items-center gap-1.5 font-medium text-amber-800"><ShieldAlert className="h-4 w-4" />{tr(' Do potwierdzenia (', ' To confirm (')}{verify.length})</p>
          <ul className="mt-1 space-y-0.5 text-navy-600">{verify.slice(0, 5).map((v) => <li key={v}>• {v}</li>)}</ul>
        </div>
      )}
    </Card>
  )
}

/**
 * „Uzupełnij brakujące informacje” – pytania w kolejności ważności (pola obowiązkowe, wagi kryteriów).
 * Po zapisie propozycje w blokach, których dotyczyły odpowiedzi, są przygotowywane ponownie
 * (z wyjątkiem treści zatwierdzonych lub napisanych przez użytkownika).
 */
export function InterviewModal({ open, onClose, ctx, d, form, onlyBlock }: { open: boolean; onClose: () => void; ctx: FormContext; d: ApplicationDraft; form?: FormTemplate; onlyBlock?: SectionId }) {
  const { state, saveAnswers, updateBlocks, updateApplication, notify } = useStore()
  const entries = useMemo(() => (open ? collectMissing(ctx, d, form, onlyBlock) : []), [open, ctx, d, form, onlyBlock])
  const [vals, setVals] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? entries : entries.slice(0, 8)

  async function save() {
    const filled = entries.filter((e) => vals[e.item.key]?.trim() && !e.item.key.startsWith('profil-'))
    if (!filled.length) return onClose()
    setBusy(true)
    try {
      const now = new Date().toISOString()
      const entriesMap = Object.fromEntries(filled.map((e) => [e.item.key, { question: e.item.question, answer: vals[e.item.key] }]))
      saveAnswers(entriesMap)
      const answers = { ...(state.content.answers ?? {}), ...Object.fromEntries(filled.map((e) => [e.item.key, { question: e.item.question, answer: vals[e.item.key].trim(), updatedAt: now }])) }
      const keys = new Set(filled.map((e) => e.item.key))
      // pytania zgłoszone dla pojedynczych pól (np. z wgranego wzoru) – odpowiedź zapisana, pytanie znika z pola
      updateApplication(d.id, (x) => ({ ...x, fields: Object.fromEntries(Object.entries(x.fields ?? {}).map(([k, st]) => [k, st.missing ? { ...st, missing: st.missing.filter((m) => !keys.has(m.key)) } : st])) }))
      const blocks = (Object.keys(state.content.blocks) as SectionId[]).filter((b) => state.content.blocks[b].missing?.some((m) => keys.has(m.key)))
      const patches: Partial<typeof state.content.blocks> = {}
      let updated = 0, kept = 0
      for (const b of blocks) {
        const cur = state.content.blocks[b]
        if (cur.confirmed || cur.origin === 'user') { kept++; continue }
        const kind = cur.origin === 'profile' ? 'fill' : 'draft'
        const g = await generateBlock(kind, b, { profile: state.profile!, opportunity: ctx.opportunity, draft: d, content: state.content, answers })
        patches[b] = { ...blockPatch(kind, g, cur), missing: g.missing }
        updated++
      }
      // bloki zatwierdzone: zostawiamy treść, ale usuwamy odpowiedziane pytania z listy braków
      for (const b of blocks) if (!patches[b]) patches[b] = { ...state.content.blocks[b], missing: mergeMissing([], (state.content.blocks[b].missing ?? []).filter((m) => !keys.has(m.key))) }
      updateBlocks(patches)
      const remaining = Object.values({ ...state.content.blocks, ...patches }).reduce((a, x) => a + (x?.missing?.length ?? 0), 0)
      notify(tr(`Zapisano ${filled.length} ${filled.length === 1 ? 'odpowiedź' : 'odpowiedzi'}; zaktualizowano ${updated} ${updated === 1 ? 'blok' : 'bloków'}${kept ? `, ${kept} zatwierdzonych zostawiono bez zmian` : ''}. Pozostało brakujących informacji: ${remaining}.`, `Saved ${filled.length} ${filled.length === 1 ? 'answer' : 'answers'}; updated ${updated} ${updated === 1 ? 'block' : 'blocks'}${kept ? `, ${kept} approved left unchanged` : ''}. Missing information left: ${remaining}.`), remaining ? 'info' : 'ok')
      setVals({})
      onClose()
    } finally { setBusy(false) }
  }

  return (
    <Modal open={open} onClose={onClose} title={tr('Uzupełnij brakujące informacje', 'Fill in missing information')} wide
      footer={<><Button variant="ghost" onClick={onClose}>{tr('Anuluj', 'Cancel')}</Button><Button onClick={save} loading={busy} disabled={!state.profile}>{tr('Zapisz odpowiedzi i zaktualizuj propozycje', 'Save answers and update suggestions')}</Button></>}>
      {!entries.length ? <p className="text-sm text-navy-600">{tr('Brak brakujących informacji.', 'No missing information.')}</p> : (
        <div className="space-y-3">
          <p className="text-sm text-navy-500">{tr('Pytania od najważniejszych (pola obowiązkowe, punktowane kryteria). Odpowiadaj faktami – możesz pominąć pytanie, jeśli coś Was nie dotyczy.', 'Questions start with the most important ones (mandatory fields, scored criteria). Answer with facts – you can skip a question that does not apply to you.')}</p>
          {shown.map((e) => (
            <div key={e.item.key} className="rounded-lg border border-navy-100 p-3">
              <p className="text-sm font-medium text-navy">{e.item.question}</p>
              {e.item.hint && <p className="text-xs text-navy-500">{tr('Podpowiedź', 'Hint')}: {e.item.hint}</p>}
              <p className="mt-0.5 text-xs text-navy-400">{e.blocks.length ? `${tr('Blok', 'Block')}: ${e.blocks.map(blockTitle).join(', ')}` : ''}{e.fields.length ? ` · ${tr('pola', 'fields')}: ${e.fields.slice(0, 3).join(' · ')}${e.fields.length > 3 ? '…' : ''}` : ''}</p>
              {e.item.key.startsWith('profil-')
                ? <Link to="/profil" className="mt-1 inline-block text-sm font-medium text-teal-700 underline">{tr('Uzupełnij w profilu organizacji', 'Complete in the organisation profile')}</Link>
                : <Textarea className="mt-2 min-h-[64px]" value={vals[e.item.key] ?? ''} onChange={(ev) => setVals({ ...vals, [e.item.key]: ev.target.value })} aria-label={e.item.question} placeholder={e.item.sentence ? tr('Napisz całe zdanie – zastąpi zdanie z lukami', 'Write a full sentence – it replaces the sentence with gaps') : tr('Odpowiedź', 'Answer')} />}
            </div>
          ))}
          {entries.length > 8 && !showAll && <Button size="sm" variant="ghost" onClick={() => setShowAll(true)}>{tr('Pokaż wszystkie (', 'Show all (')}{entries.length})</Button>}
        </div>
      )}
    </Modal>
  )
}
