import { useState } from 'react'
import { Database, Info, Sparkles, UserRound, Calculator } from 'lucide-react'
import type { ApplicationDraft, Opportunity, SectionId } from '@/types'
import { CORE_SECTIONS, EXTRA_SECTIONS } from '@/data/sections'
import { Button, Card, Modal } from '@/components/ui'
import { SectionStatusDot } from '@/components/domain'
import { useStore } from '@/store/AppStore'
import { assistant } from '@/lib/ai'
import { sectionStatus, withContent } from '@/lib/application'
import type { FormTemplate } from '@/forms/types'
import { allFields } from '@/forms/compose'
import { cn, formatPLN } from '@/lib/format'
import { budgetTotals } from '@/forms/compose'
import { SectionEditor } from './Editors'
import { BudgetEditor } from './BudgetEditor'

export type BlockKey = SectionId | 'budget-lines'
type Pending = { kind: 'fill' | 'draft'; content: string; missing: string[] } | null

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
  const [lastMissing, setLastMissing] = useState<string[]>([])
  const [showProfile, setShowProfile] = useState(false)

  const fieldsByBlock = new Map<SectionId, string[]>()
  if (form) for (const f of allFields(form, opportunity)) for (const b of f.blocks ?? []) fieldsByBlock.set(b, [...(fieldsByBlock.get(b) ?? []), f.label])
  const usedByForm = (id: SectionId) => !form || fieldsByBlock.has(id) || (id === 'budget' && form.sections.some((s) => s.fields.some((f) => f.type === 'budget')))

  const ctx = (sid: SectionId, answer = content.blocks[sid].content) => ({ profile: profile!, opportunity, sectionId: sid, answer, draft: view })

  async function runGenerate(kind: 'fill' | 'draft') {
    if (active === 'budget-lines' || !profile) return
    setBusy(kind)
    try {
      const res = kind === 'fill' ? await assistant.fillFromProfile(ctx(active)) : await assistant.draftAnswer(ctx(active))
      setLastMissing(res.missing)
      if (!res.content) return notify(res.missing[0] ?? 'Brak danych w profilu dla tej sekcji', 'warn')
      if (content.blocks[active].content.trim()) setPending({ kind, ...res })
      else apply(kind, res.content, 'replace')
    } finally {
      setBusy(null)
    }
  }

  function apply(kind: 'fill' | 'draft', text: string, mode: 'replace' | 'append') {
    if (active === 'budget-lines') return
    const cur = content.blocks[active]
    const next = mode === 'append' && cur.content.trim() ? `${cur.content.trimEnd()}\n\n${text}` : text
    updateBlock(active, { content: next, origin: kind === 'fill' ? (mode === 'append' && cur.origin === 'ai' ? 'ai' : 'profile') : 'ai', confirmed: false, feedback: undefined })
    setPending(null)
    notify(kind === 'fill' ? 'Uzupełniono z profilu' : 'Wstawiono propozycję odpowiedzi – sprawdź ją i uzupełnij braki', kind === 'fill' ? 'ok' : 'info')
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
    let n = 0
    const patches: Partial<typeof content.blocks> = {}
    for (const s of [...CORE_SECTIONS, ...EXTRA_SECTIONS]) {
      if (content.blocks[s.id].content.trim() || !usedByForm(s.id)) continue
      const res = kind === 'fill' ? await assistant.fillFromProfile(ctx(s.id, '')) : await assistant.draftAnswer(ctx(s.id, ''))
      if (res.content) {
        patches[s.id] = { ...content.blocks[s.id], content: res.content, origin: kind === 'fill' ? 'profile' : 'ai', confirmed: false, updatedAt: new Date().toISOString() }
        n++
      }
    }
    updateBlocks(patches)
    setBusy(null)
    notify(n ? `Uzupełniono ${n} ${n === 1 ? 'pusty blok' : 'pustych bloków'}` : 'Brak pustych bloków do uzupełnienia', n ? 'ok' : 'info')
  }

  const NavItem = ({ id, title, n }: { id: SectionId; title: string; n?: number }) => {
    const used = usedByForm(id)
    return (
      <button onClick={() => setActive(id)} className={cn('flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors', active === id ? 'bg-mint font-medium text-teal-900' : used ? 'text-navy-600 hover:bg-navy-50' : 'text-navy-300 hover:bg-navy-50')}>
        <SectionStatusDot status={sectionStatus(content.blocks[id])} />
        <span className="whitespace-nowrap lg:whitespace-normal">{n ? <span className="text-navy-400">{n}. </span> : null}{title}</span>
        {form && used && <span className="ml-auto hidden h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500 lg:inline" title="Używany w tym formularzu" />}
      </button>
    )
  }
  const totals = budgetTotals(content.budget)

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 rounded-xl border border-teal-200 bg-mint/50 p-3.5 text-sm text-teal-900 md:flex-row md:items-center">
        <Database className="h-5 w-5 shrink-0" />
        <p className="flex-1">
          <b>Baza treści projektu jest wspólna dla wszystkich Twoich wniosków.</b> Wypełniasz bloki raz, a każdy formularz składa z nich własne pola.
          {form && <> Kropką oznaczono bloki używane w formularzu „{form.short}”.</>}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="soft" onClick={() => bulk('fill')} loading={busy === 'bulk-fill'} disabled={!!busy || !profile}><UserRound className="h-4 w-4" /> Puste bloki z profilu</Button>
          <Button size="sm" variant="soft" onClick={() => bulk('draft')} loading={busy === 'bulk-draft'} disabled={!!busy || !profile}><Sparkles className="h-4 w-4" /> Propozycje dla pustych bloków{form ? ' w formularzu' : ''}</Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[250px_1fr]">
        <Card className="h-fit min-w-0 p-2 lg:sticky lg:top-6">
          <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-navy-400">Bloki podstawowe</p>
          <p className="hidden px-2 pb-2 text-[11px] leading-snug text-navy-400 lg:block">Zalecana kolejność: problem → działania → rezultaty, a dopiero potem harmonogram i budżet.</p>
          <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {CORE_SECTIONS.map((s) => <NavItem key={s.id} id={s.id} title={s.title} n={s.number} />)}
            <button onClick={() => setActive('budget-lines')} className={cn('flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm', active === 'budget-lines' ? 'bg-mint font-medium text-teal-900' : 'text-navy-600 hover:bg-navy-50')}>
              <Calculator className={cn('h-4 w-4 shrink-0', content.budget.length ? 'text-teal-600' : 'text-navy-300')} />
              <span className="whitespace-nowrap">Pozycje budżetu ({content.budget.length}{totals.total ? ` · ${formatPLN(totals.total)}` : ''})</span>
            </button>
          </nav>
          <p className="px-2 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-navy-400">Bloki dodatkowe</p>
          <p className="hidden px-2 pb-2 text-[11px] leading-snug text-navy-400 lg:block">Wymagane tylko przez niektóre formularze (np. EFS+, UE, formularze online).</p>
          <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {EXTRA_SECTIONS.map((s) => <NavItem key={s.id} id={s.id} title={s.title} />)}
          </nav>
        </Card>

        <div className="min-w-0 space-y-4">
          {!profile && <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><Info className="h-4 w-4" /> Brak profilu organizacji – akcje asystenta są niedostępne.</div>}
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
              lastMissing={lastMissing}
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
                updateBlock(active, { content: cur.content.trim() ? `${cur.content.trimEnd()}\n\n${text}` : text, origin: cur.content.trim() ? cur.origin : 'ai', confirmed: false })
                notify('Wstawiono szkielet – zastąp znaczniki [UZUPEŁNIJ] prawdziwymi informacjami', 'info')
              }}
              criteria={opportunity.evaluationCriteria.filter((c) => c.sections.includes(active))}
            />
          )}
        </div>
      </div>

      <Modal open={!!pending} onClose={() => setPending(null)} title="Blok zawiera już treść"
        footer={<><Button variant="ghost" onClick={() => setPending(null)}>Anuluj</Button><Button variant="outline" onClick={() => pending && apply(pending.kind, pending.content, 'append')}>Dopisz na końcu</Button><Button onClick={() => pending && apply(pending.kind, pending.content, 'replace')}>Zastąp treść</Button></>}>
        <p className="mb-3 text-sm text-navy-600">Czy zastąpić obecną treść, czy dopisać nową na końcu? Pamiętaj, że blok jest wspólny dla wszystkich wniosków. Podgląd:</p>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-canvas p-3 font-sans text-sm text-navy-700">{pending?.content}</pre>
      </Modal>
    </div>
  )
}
