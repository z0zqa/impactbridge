import { tr } from '@/lib/edition'
import { useState } from 'react'
import { Database, Info, Sparkles, UserRound, Calculator } from 'lucide-react'
import type { ApplicationDraft, Opportunity, SectionId } from '@/types'
import { CORE_SECTIONS, EXTRA_SECTIONS } from '@/data/sections'
import { Button, Card, Modal } from '@/components/ui'
import { SectionStatusDot } from '@/components/domain'
import { useStore } from '@/store/AppStore'
import { pluralPl } from '@/lib/format'
import { assistant } from '@/lib/ai'
import { processDraft } from '@/lib/ai/markers'
import { blockPatch, generateBlock, type Generated } from './generation'
import { InterviewModal } from './MissingInfo'
import { NEUTRAL_OPPORTUNITY } from '@/data/opportunities'
import { DEMO_PROFILE } from '@/data/demoProfile'
import type { SourceRef } from '@/knowledge/types'
import { sectionStatus, withContent } from '@/lib/application'
import type { FormTemplate } from '@/forms/types'
import { allFields } from '@/forms/compose'
import { cn, formatPLN } from '@/lib/format'
import { budgetTotals } from '@/forms/compose'
import { SectionEditor } from './Editors'
import { BudgetEditor } from './BudgetEditor'

export type BlockKey = SectionId | 'budget-lines'
type Pending = { kind: 'fill' | 'draft'; g: Generated } | null

/**
 * BAZA TREŚCI PROJEKTU – wspólna dla wszystkich wniosków.
 * Bloki edytuje się raz; formularze składają z nich swoje pola. Asystent działa na blokach.
 */
export function ContentBase({ draft, opportunity, form, active, setActive }: {
  draft: ApplicationDraft
  opportunity: Opportunity
  form?: FormTemplate
  active: BlockKey
  setActive: (k: BlockKey) => void
}) {
  const { state, updateBlock, updateBlocks, setBudget, notify } = useStore()
  const content = state.content
  const profile = state.profile
  const view = withContent(draft, content)
  const [busy, setBusy] = useState<string | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [showProfile, setShowProfile] = useState(false)
  const [interview, setInterview] = useState(false)
  const [lastSources, setLastSources] = useState<Partial<Record<SectionId, SourceRef[]>>>({})
  const answers = content.answers ?? {}
  const genCtx = { profile: profile ?? DEMO_PROFILE, opportunity, draft: view, content, answers }

  const fieldsByBlock = new Map<SectionId, string[]>()
  if (form) for (const f of allFields(form, opportunity)) for (const b of f.blocks ?? []) fieldsByBlock.set(b, [...(fieldsByBlock.get(b) ?? []), f.label])
  const usedByForm = (id: SectionId) => !form || fieldsByBlock.has(id) || (id === 'budget' && form.sections.some((s) => s.fields.some((f) => f.type === 'budget')))

  const ctx = (sid: SectionId, answer = content.blocks[sid].content) => ({ profile: profile!, opportunity, sectionId: sid, answer, draft: view })

  async function runGenerate(kind: 'fill' | 'draft') {
    if (active === 'budget-lines' || !profile) return
    setBusy(kind)
    try {
      const g = await generateBlock(kind, active, genCtx)
      setLastSources((s) => ({ ...s, [active]: g.sources }))
      if (!g.content && !g.missing.length) return notify(tr('Brak danych w profilu dla tej sekcji', 'No profile data for this section'), 'warn')
      if (content.blocks[active].content.trim()) setPending({ kind, g })
      else apply(kind, g, 'replace')
    } catch (e) {
      notify(tr(`${(e as Error).message} Spróbuj ponownie za chwilę.`, `${(e as Error).message} Try again in a moment.`), 'warn')
    } finally {
      setBusy(null)
    }
  }

  function apply(kind: 'fill' | 'draft', g: Generated, mode: 'replace' | 'append') {
    if (active === 'budget-lines') return
    updateBlock(active, blockPatch(kind, g, content.blocks[active], mode))
    setPending(null)
    const miss = g.missing.length
    const label = kind === 'fill' ? tr('Uzupełniono z profilu', 'Filled in from profile') : g.mode === 'ai' ? tr('Wstawiono propozycję modelu AI', 'AI suggestion inserted') : tr('Wstawiono propozycję na podstawie profilu – uzupełnij szczegóły', 'Suggestion based on the profile inserted – add the details')
    notify(miss ? tr(`${label} – ${miss} ${miss === 1 ? 'informacja wymaga' : 'informacji wymaga'} uzupełnienia (panel „Brakujące informacje”).`, `${label} – ${miss} ${miss === 1 ? 'item needs' : 'items need'} completing (“Missing information” panel).`) : tr(`${label}. Sprawdź treść przed zatwierdzeniem.`, `${label}. Check the content before approving.`), miss ? 'info' : 'ok')
  }

  async function runCheck(kind: 'wymagania' | 'braki') {
    if (active === 'budget-lines' || !profile) return
    setBusy(kind)
    try {
      const items = kind === 'wymagania' ? await assistant.checkRequirements(ctx(active)) : await assistant.findGaps(ctx(active))
      updateBlock(active, { feedback: { kind, items, at: new Date().toISOString() } })
    } finally {
      setBusy(null)
    }
  }

  /** Uzupełnia puste bloki potrzebne w bieżącym formularzu (lub wszystkie, gdy brak formularza). */
  async function bulk(kind: 'fill' | 'draft') {
    if (!profile) return
    setBusy('bulk-' + kind)
    let n = 0, needInput = 0, failed = 0
    const patches: Partial<typeof content.blocks> = {}
    try {
      for (const s of [...CORE_SECTIONS, ...EXTRA_SECTIONS]) {
        if (content.blocks[s.id].content.trim() || !usedByForm(s.id)) continue
        try {
          const g = await generateBlock(kind, s.id, genCtx)
          if (!g.content && !g.missing.length) continue
          patches[s.id] = blockPatch(kind, g, content.blocks[s.id])
          n++
          if (g.missing.length) needInput++
        } catch { failed++ }
      }
    } finally {
      updateBlocks(patches)
      setBusy(null)
    }
    // komunikat nie może sugerować, że bloki są gotowe – szkic z brakującymi informacjami nie jest ukończony
    const ready = n - needInput
    notify(n ? tr(`Przygotowano szkice ${n} ${pluralPl(n, 'bloku', 'bloków', 'bloków')}: ${ready ? `${ready} do przeczytania i zatwierdzenia` : 'żaden nie jest jeszcze kompletny'}${needInput ? `, ${needInput} ${pluralPl(needInput, 'czeka', 'czekają', 'czeka')} na Twoje informacje` : ''}${failed ? `; ${failed} nie udało się przygotować` : ''}.`, `Prepared drafts of ${n} ${n === 1 ? 'block' : 'blocks'}: ${ready ? `${ready} to read and approve` : 'none is complete yet'}${needInput ? `, ${needInput} waiting for your information` : ''}${failed ? `; ${failed} could not be prepared` : ''}.`) : failed ? tr(`Nie udało się przygotować ${failed} ${pluralPl(failed, 'bloku', 'bloków', 'bloków')}.`, `Could not prepare ${failed} ${failed === 1 ? 'block' : 'blocks'}.`) : tr('Wszystkie potrzebne bloki mają już treść.', 'All required blocks already have content.'), n ? (needInput ? 'info' : 'ok') : 'info')
  }

  const NavItem = ({ id, title, n }: { id: SectionId; title: string; n?: number }) => {
    const used = usedByForm(id)
    return (
      <button onClick={() => setActive(id)} className={cn('flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors', active === id ? 'bg-mint font-medium text-teal-900' : used ? 'text-navy-600 hover:bg-navy-50' : 'text-navy-300 hover:bg-navy-50')}>
        <SectionStatusDot status={sectionStatus(content.blocks[id])} />
        <span className="whitespace-nowrap lg:whitespace-normal">{n ? <span className="text-navy-400">{n}. </span> : null}{title}</span>
        {form && used && <span className="ml-auto hidden h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500 lg:inline" title={tr('Używany w tym formularzu', 'Used in this form')} />}
      </button>
    )
  }
  const totals = budgetTotals(content.budget)

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-teal-200 bg-mint/50 p-3.5 text-sm text-teal-900 md:flex-row md:items-center">
        <Database className="h-5 w-5 shrink-0" />
        <p className="flex-1">
          <b>{tr('Baza treści projektu jest wspólna dla wszystkich Twoich wniosków.', 'The project content base is shared by all your applications.')}</b>{tr(' Wypełniasz bloki raz, a każdy formularz składa z nich własne pola.', ' You fill the blocks once and each form builds its own fields from them.')}
          {form && <>{tr(' Kropką oznaczono bloki używane w formularzu „', ' A dot marks blocks used in the form “')}{form.short}”.</>}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="soft" onClick={() => bulk('fill')} loading={busy === 'bulk-fill'} disabled={!!busy || !profile}><UserRound className="h-4 w-4" />{tr(' Puste bloki z profilu', ' Empty blocks from profile')}</Button>
          <Button size="sm" variant="soft" onClick={() => bulk('draft')} loading={busy === 'bulk-draft'} disabled={!!busy || !profile}><Sparkles className="h-4 w-4" />{tr(' Propozycje dla pustych bloków', ' Suggestions for empty blocks')}{form ? tr(' w formularzu', ' in the form') : ''}</Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[250px_1fr]">
        <Card className="h-fit min-w-0 p-2 lg:sticky lg:top-6">
          <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-navy-400">{tr('Bloki podstawowe', 'Core blocks')}</p>
          <p className="hidden px-2 pb-2 text-xs leading-snug text-navy-400 lg:block">{tr('Zalecana kolejność: problem → działania → rezultaty, a dopiero potem harmonogram i budżet.', 'Recommended order: problem → activities → results, then the timeline and budget.')}</p>
          <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {CORE_SECTIONS.map((s) => <NavItem key={s.id} id={s.id} title={s.title} n={s.number} />)}
            <button onClick={() => setActive('budget-lines')} className={cn('flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm', active === 'budget-lines' ? 'bg-mint font-medium text-teal-900' : 'text-navy-600 hover:bg-navy-50')}>
              <Calculator className={cn('h-4 w-4 shrink-0', content.budget.length ? 'text-teal-600' : 'text-navy-300')} />
              <span className="whitespace-nowrap">{tr('Pozycje budżetu (', 'Budget items (')}{content.budget.length}{totals.total ? ` · ${formatPLN(totals.total)}` : ''})</span>
            </button>
          </nav>
          <p className="px-2 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-navy-400">{tr('Bloki dodatkowe', 'Additional blocks')}</p>
          <p className="hidden px-2 pb-2 text-xs leading-snug text-navy-400 lg:block">{tr('Wymagane tylko przez niektóre formularze (np. EFS+, UE, formularze online).', 'Required only by some forms (e.g. ESF+, EU, online forms).')}</p>
          <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {EXTRA_SECTIONS.map((s) => <NavItem key={s.id} id={s.id} title={s.title} />)}
          </nav>
        </Card>

        <div className="min-w-0 space-y-4">
          {!profile && <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><Info className="h-4 w-4" />{tr(' Brak profilu organizacji – akcje asystenta są niedostępne.', ' No organisation profile – assistant actions are unavailable.')}</div>}
          {active === 'budget-lines' ? (
            <BudgetEditor lines={content.budget} onChange={setBudget} profile={profile} title={content.blocks.title.content.trim() || profile?.projectTitle || ''} funder={opportunity.funder} />
          ) : (
            <SectionEditor
              key={active}
              sid={active}
              d={view}
              profile={profile}
              guidance={opportunity.sectionGuidance[active]}
              busy={busy}
              sources={lastSources[active]}
              onInterview={() => setInterview(true)}
              showProfile={showProfile}
              setShowProfile={setShowProfile}
              usedIn={fieldsByBlock.get(active)}
              onChange={(v) => updateBlock(active, { content: v, origin: content.blocks[active].origin === 'empty' || !content.blocks[active].content.trim() ? 'user' : content.blocks[active].origin })}
              onConfirm={(v) => updateBlock(active, { confirmed: v })}
              onFill={() => runGenerate('fill')}
              onDraft={() => runGenerate('draft')}
              onCheck={() => runCheck('wymagania')}
              onGaps={() => runCheck('braki')}
              onInsertSkeleton={(text) => {
                const cur = content.blocks[active]
                const p = processDraft(text, answers)
                updateBlock(active, { content: cur.content.trim() ? `${cur.content.trimEnd()}\n\n${p.content}` : p.content, origin: cur.content.trim() ? cur.origin : 'ai', confirmed: false, missing: [...(cur.missing ?? []), ...p.missing.filter((m) => !(cur.missing ?? []).some((x) => x.key === m.key))], verify: Array.from(new Set([...(cur.verify ?? []), ...p.verify])) })
                notify(p.missing.length ? tr(`Wstawiono szkielet – ${p.missing.length} pytań czeka w panelu „Brakujące informacje”`, `Outline inserted – ${p.missing.length} questions are waiting in the “Missing information” panel`) : tr('Wstawiono szkielet', 'Outline inserted'), 'info')
              }}
              criteria={opportunity.evaluationCriteria.filter((c) => c.sections.includes(active))}
            />
          )}
        </div>
      </div>

      <Modal open={!!pending} onClose={() => setPending(null)} title={tr('Blok zawiera już treść', 'The block already has content')}
        footer={<><Button variant="ghost" onClick={() => setPending(null)}>{tr('Anuluj', 'Cancel')}</Button><Button variant="outline" onClick={() => pending && apply(pending.kind, pending.g, 'append')}>{tr('Dopisz na końcu', 'Append at the end')}</Button><Button onClick={() => pending && apply(pending.kind, pending.g, 'replace')}>{tr('Zastąp treść', 'Replace content')}</Button></>}>
        <p className="mb-3 text-sm text-navy-600">{tr('Czy zastąpić obecną treść, czy dopisać nową na końcu? Pamiętaj, że blok jest wspólny dla wszystkich wniosków. Podgląd:', 'Replace the current content or append the new text at the end? Remember the block is shared by all applications. Preview:')}</p>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-canvas p-3 font-sans text-sm text-navy-700">{pending?.g.content}</pre>
        {pending && pending.g.missing.length > 0 && <p className="mt-2 text-xs text-navy-500">{tr('Brakujące informacje (', 'Missing information (')}{pending.g.missing.length}) {tr('trafią do panelu „Brakujące informacje”.', 'will go to the “Missing information” panel.')}</p>}
      </Modal>
      <InterviewModal open={interview} onClose={() => setInterview(false)} ctx={{ profile: profile ?? DEMO_PROFILE, content, opportunity: opportunity ?? NEUTRAL_OPPORTUNITY }} d={view} form={form} onlyBlock={active === 'budget-lines' ? undefined : active} />
    </div>
  )
}
