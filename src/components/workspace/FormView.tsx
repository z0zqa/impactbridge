import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, ClipboardList, Copy, FileWarning, Hand, Info, Languages, RotateCcw, Scissors, ShieldAlert, UserRound, XCircle } from 'lucide-react'
import type { ApplicationDraft, FieldState, SectionId } from '@/types'
import type { FormField, FormTemplate } from '@/forms/types'
import { Badge, Button, Card, Input, Textarea } from '@/components/ui'
import { blockTitle, budgetTable, evaluateRules, fieldInfo, fieldStatus, fieldValue, FIELD_STATE_LABELS, neededInfo, profileLabel, resolveSections, textHash, type FieldState6, type FieldStatus, type FormContext } from '@/forms/compose'
import { InterviewModal, collectMissing } from './MissingInfo'
import { SourcesPanel } from '@/components/knowledge/SourcesPanel'
import { getProgramme } from '@/knowledge/programmes'
import { BadgeCheck, Ban, ListX, MessageSquareText, WandSparkles } from 'lucide-react'
import { AssistantPanel } from '@/components/live/AssistantPanel'
import { NUMERIC_PROFILE_KEYS, inlineAnswerable } from '@/forms/questions'
import { useAiStatus } from '@/components/knowledge/AiModeBadge'
import { callAi } from '@/lib/ai/server'
import { cn, pluralPl } from '@/lib/format'
import { useStore } from '@/store/AppStore'
import type { BlockKey } from './ContentBase'
import { blockPatch, draftFormField, generateBlock } from './generation'
import { blocksUsedBy } from '@/forms/templates'

const STATUS_META: Record<FieldStatus, { label: string; tone: 'teal' | 'red' | 'amber' | 'violet'; icon: typeof CheckCircle2 }> = {
  gotowe: { label: 'Gotowe', tone: 'teal', icon: CheckCircle2 },
  uzupelnienia: { label: 'Wymaga uzupełnienia', tone: 'red', icon: AlertTriangle },
  weryfikacji: { label: 'Wymaga weryfikacji', tone: 'amber', icon: ShieldAlert },
  za_dlugie: { label: 'Przekroczony limit', tone: 'red', icon: Scissors },
  decyzja: { label: 'Do decyzji / zaznaczenia przez Ciebie', tone: 'violet', icon: Hand },
}

export function FormView({ form, d, ctx, onGoToBlock, onUpdateField }: {
  form: FormTemplate
  d: ApplicationDraft
  ctx: FormContext
  onGoToBlock: (k: BlockKey) => void
  onUpdateField: (id: string, st: FieldState | undefined) => void
}) {
  const need = neededInfo(form, ctx)
  const rules = evaluateRules(form, ctx, d)
  const sections = resolveSections(form, ctx.opportunity)
  const [interview, setInterview] = useState(false)
  const { state, updateBlocks, notify } = useStore()
  const ai = useAiStatus()
  const [filling, setFilling] = useState<string | null>(null)
  const uploaded = form.id.startsWith('upload:')
  const fieldsAll = sections.flatMap((s) => s.fields)
  const freeFields = fieldsAll.filter((f) => (f.type === 'long' || f.type === 'short') && !f.blocks?.length)

  /** „Wypełnij szablon”: bloki treści używane przez formularz (z profilu lub z AI) + propozycje dla pól bez odpowiednika. */
  async function fillTemplate() {
    if (!state.profile) { notify('Najpierw uzupełnij profil organizacji.', 'warn'); return }
    const answers = state.content.answers ?? {}
    let blocksDone = 0, fieldsDone = 0, skipped = 0
    try {
      const used = blocksUsedBy(form).map((x) => x.id).filter((b) => b !== 'budget')
      const empty = used.filter((b) => !state.content.blocks[b]?.content.trim())
      const patches: Partial<typeof state.content.blocks> = {}
      for (const [i, b] of empty.entries()) {
        setFilling(`Przygotowujemy treść projektu (${i + 1}/${empty.length})…`)
        const kind = ai.mode === 'ai' ? 'draft' : 'fill'
        const g = await generateBlock(kind, b, { profile: state.profile, opportunity: ctx.opportunity, draft: d, content: state.content, answers })
        patches[b] = { ...blockPatch(kind, g, state.content.blocks[b]), missing: g.missing }
        blocksDone++
      }
      if (blocksDone) updateBlocks(patches)
      const todo = freeFields.filter((f) => !d.fields?.[f.id]?.content?.trim() && !d.fields?.[f.id]?.notApplicable)
      if (ai.mode !== 'ai') skipped = todo.length
      else for (const [i, f] of todo.entries()) {
        setFilling(`Przygotowujemy odpowiedzi w polach (${i + 1}/${todo.length})…`)
        const r = await draftFormField({ id: f.id, label: f.label, instruction: f.instruction, charLimit: f.charLimit }, { profile: state.profile, opportunity: ctx.opportunity, content: { ...state.content, blocks: { ...state.content.blocks, ...patches } as typeof state.content.blocks }, answers })
        if (r) { onUpdateField(f.id, { mode: 'edited', content: r.content, missing: r.missing }); fieldsDone++ }
      }
      notify([blocksDone ? `Przygotowano ${blocksDone} ${pluralPl(blocksDone, 'blok', 'bloki', 'bloków')} treści` : null, fieldsDone ? `${fieldsDone} ${pluralPl(fieldsDone, 'odpowiedź', 'odpowiedzi', 'odpowiedzi')} w polach` : null, skipped ? `${skipped} ${pluralPl(skipped, 'pole bez odpowiednika w treści projektu czeka', 'pola bez odpowiednika w treści projektu czekają', 'pól bez odpowiednika w treści projektu czeka')} na Twoją odpowiedź (asystent jest teraz niedostępny)` : null].filter(Boolean).join(' · ') || 'Wszystkie pola mają już treść.', skipped ? 'info' : 'ok')
    } catch (e) { notify((e as Error).message || 'Nie udało się przygotować propozycji – spróbuj ponownie.', 'warn') } finally { setFilling(null) }
  }
  // jedno źródło prawdy o brakach: pytania (z pól i bloków) + puste bloki + profil + budżet
  const questions = collectMissing(ctx, d, form)
  const profileGaps = need.profile.filter((k) => !questions.some((q) => q.item.key === `profil-${String(k)}`))
  const missingCount = questions.length + profileGaps.length + need.emptyBlocks.length + (need.budgetMissing ? 1 : 0)
  const verify = Array.from(new Set(Object.values(ctx.content.blocks).flatMap((b) => b.verify ?? [])))

  return (
    <div className="space-y-5">
      <InterviewModal open={interview} onClose={() => setInterview(false)} ctx={ctx} d={d} form={form} />
      {uploaded && (
        <Card className="flex flex-col gap-3 border-teal-200 p-4 sm:flex-row sm:items-center">
          <WandSparkles className="h-5 w-5 shrink-0 text-teal-600" />
          <div className="flex-1 text-sm">
            <p className="font-medium text-navy">Wypełnij szablon z wgranego wzoru</p>
            <p className="text-navy-500">{freeFields.length ? `${fieldsAll.length - freeFields.length} pól uzupełni się z treści projektu, ${freeFields.length} wymaga osobnej odpowiedzi${ai.mode === 'ai' ? ' – przygotujemy propozycje' : ' – wpiszesz je sam'}.` : 'Wszystkie pola uzupełnią się z treści projektu i profilu.'} Brakujące fakty zbierzemy jako pytania – nic nie zostanie zmyślone.</p>
          </div>
          <Button onClick={fillTemplate} loading={!!filling} disabled={!!filling}>{filling ?? 'Wypełnij szablon'}</Button>
        </Card>
      )}
      {/* O formularzu */}
      <Card className="p-5">
        <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="flex items-center gap-2 font-semibold text-navy"><ClipboardList className="h-5 w-5 text-teal-600" /> {form.name}</p>
            <p className="mt-0.5 text-xs text-navy-400">Struktura odtworzona na podstawie: {form.basedOn}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {!form.draftSaving && <Badge tone="amber">Formularz nie zapisuje wersji roboczej</Badge>}
            {form.language === 'en' && <Badge tone="violet" icon={<Languages className="h-3.5 w-3.5" />}>Po angielsku</Badge>}
          </div>
        </div>
        <ul className="mt-3 space-y-1 text-sm text-navy-600">{form.notes.map((n) => <li key={n} className="flex gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-300" />{n}</li>)}</ul>
      </Card>

      {/* Agregacja: czego brakuje */}
      <Card className={cn('p-5', missingCount ? 'border-amber-200' : 'border-teal-200')}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-navy">{missingCount ? `Do tego formularza potrzebujemy jeszcze ${missingCount} ${missingCount === 1 ? 'informacji' : 'informacji'}` : 'Masz wszystkie informacje potrzebne do tego formularza'}</p>
            <p className="mt-0.5 text-sm text-navy-500">Uzupełnij je raz – trafią do tego i kolejnych wniosków. Nie wstawiamy do treści zmyślonych danych.</p>
          </div>
          {questions.length > 0 && <Button size="sm" onClick={() => setInterview(true)}>Odpowiedz na pytania ({questions.length})</Button>}
        </div>
        <div className="mt-3 space-y-2 text-sm">
          {questions.length > 0 && (
            <ul className="space-y-1">
              {questions.slice(0, 5).map((e) => <li key={e.item.key} className="text-navy-700">• {e.item.question}{e.required > 0 && <span className="ml-1.5 text-xs text-red-700">(pole obowiązkowe)</span>}</li>)}
              {questions.length > 5 && <li className="text-navy-500">…i {questions.length - 5} więcej</li>}
            </ul>
          )}
          {profileGaps.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5"><span className="text-navy-500">Profil:</span>{profileGaps.map((k) => <Link key={k} to="/profil"><Badge tone="red" className="hover:opacity-80">{profileLabel(k)}</Badge></Link>)}</div>
          )}
          {need.emptyBlocks.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5"><span className="text-navy-500">Puste bloki treści:</span>{need.emptyBlocks.map((b) => <button key={b} onClick={() => onGoToBlock(b)}><Badge tone="red" className="hover:opacity-80">{blockTitle(b)}</Badge></button>)}</div>
          )}
          {need.incompleteBlocks.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5"><span className="text-navy-500">Bloki z brakującymi informacjami:</span>{need.incompleteBlocks.map((b) => <button key={b} onClick={() => onGoToBlock(b)}><Badge tone="amber" className="hover:opacity-80">{blockTitle(b)}</Badge></button>)}</div>
          )}
          {need.budgetMissing && <div className="flex items-center gap-1.5"><span className="text-navy-500">Budżet:</span><button onClick={() => onGoToBlock('budget-lines')}><Badge tone="red">brak pozycji budżetu</Badge></button></div>}
          {verify.length > 0 && <div className="pt-1"><p className="font-medium text-amber-800">Do potwierdzenia ({verify.length})</p><ul className="mt-0.5 text-navy-600">{verify.slice(0, 4).map((v) => <li key={v}>• {v}</li>)}</ul></div>}
        </div>
        {rules.length > 0 && (
          <div className="mt-4 border-t border-navy-100 pt-3">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-navy-400">Reguły tego formularza</p>
            <ul className="space-y-1.5 text-sm">
              {rules.map((r) => (
                <li key={r.id} className="flex gap-2">
                  {r.status === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /> : r.status === 'blad' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> : <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}
                  <span><span className="font-medium text-navy">{r.label}</span> <span className="text-navy-500">{r.detail}</span></span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {sections.map((sec) => (
        <Card key={sec.id}>
          <div className="border-b border-navy-100 px-5 py-3"><h3 className="font-semibold text-navy">{sec.title}</h3></div>
          <div className="divide-y divide-navy-100">
            {sec.fields.map((f) => <FieldCard key={f.id} f={f} d={d} ctx={ctx} onGoToBlock={onGoToBlock} onUpdate={(st) => onUpdateField(f.id, st)} />)}
          </div>
        </Card>
      ))}
    </div>
  )
}

function FieldCard({ f, d, ctx, onGoToBlock, onUpdate }: { f: FormField; d: ApplicationDraft; ctx: FormContext; onGoToBlock: (k: BlockKey) => void; onUpdate: (st: FieldState | undefined) => void }) {
  const { notify, state, saveProfile } = useStore()
  const [askOpen, setAskOpen] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const [profileAns, setProfileAns] = useState<Record<string, string>>({})
  const st = d.fields?.[f.id]
  const status = fieldStatus(f, d, ctx)
  const M = STATUS_META[status]
  const info = fieldInfo(f, d, ctx)
  const S = STATE_META[info.state]
  const [copied, setCopied] = useState(false)
  const programme = getProgramme(ctx.opportunity.programmeId)
  const ai = useAiStatus()
  const [rewriting, setRewriting] = useState(false)

  const header = (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="font-medium text-navy">{f.label}{f.required && <span className="text-teal-600"> *</span>}</p>
        {f.instruction && <p className="mt-0.5 text-sm text-navy-500">{f.instruction}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={S.tone} icon={<S.icon className="h-3.5 w-3.5" />}>{FIELD_STATE_LABELS[info.state]}</Badge>
        {!f.required && info.state !== 'nie_dotyczy' && <button className="text-xs text-navy-400 underline" onClick={() => onUpdate({ ...(st ?? { mode: 'auto' }), notApplicable: true })}>Nie dotyczy</button>}
        {info.state === 'nie_dotyczy' && <button className="text-xs text-teal-700 underline" onClick={() => onUpdate({ ...(st ?? { mode: 'auto' }), notApplicable: false })}>Przywróć pole</button>}
      </div>
    </div>
  )
  if (info.state === 'nie_dotyczy') return <div className="px-5 py-4 opacity-70">{header}</div>

  if (f.type === 'consent') {
    return (
      <div className="px-5 py-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-600" checked={!!st?.checked} onChange={(e) => onUpdate({ mode: 'edited', checked: e.target.checked })} />
          <span className="flex-1 text-sm"><span className="text-navy">{f.label}</span><span className="block text-xs text-navy-400">Oświadczenie zaznaczasz samodzielnie po sprawdzeniu – asystent nigdy nie robi tego za Ciebie.</span></span>
          <Badge tone={M.tone}>{st?.checked ? 'Zaznaczone' : 'Do zaznaczenia'}</Badge>
        </label>
      </div>
    )
  }
  if (f.type === 'choice') {
    return (
      <div className="space-y-2 px-5 py-4">
        {header}
        <div className="flex flex-wrap gap-2">
          {f.options?.map((opt) => (
            <button key={opt} onClick={() => onUpdate({ mode: 'edited', choice: opt })} className={cn('rounded-full border px-3 py-1 text-sm', st?.choice === opt ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-navy-100 text-navy-600 hover:border-navy-200')} aria-pressed={st?.choice === opt}>{opt}</button>
          ))}
        </div>
        <p className="text-xs text-navy-400">Decyzja należy do Ciebie – asystent jej nie podejmuje.</p>
      </div>
    )
  }
  if (f.type === 'manual') {
    return (
      <div className="space-y-2 px-5 py-4">
        {header}
        <Input value={st?.content ?? ''} onChange={(e) => onUpdate({ ...(st?.missing ? { missing: st.missing } : {}), mode: 'edited', content: e.target.value })} placeholder="Wpisz samodzielnie" aria-label={f.label} />
      </div>
    )
  }

  const v = fieldValue(f, d, ctx)
  const len = v.text.length
  const approve = () => onUpdate({ ...(st ?? { mode: 'auto' }), approvedHash: textHash(v.text), approvedAt: new Date().toISOString() })
  // pole z brakującymi informacjami nie może zostać zatwierdzone – postęp nie liczy niekompletnych pól
  const canApprove = v.text.trim() && !info.tooLong && info.missing.length === 0 && info.state !== 'zatwierdzone'
  const approveBlocked = !!v.text.trim() && info.missing.length > 0 && info.state !== 'zatwierdzone'
  const saveProfileAnswer = (key: string) => {
    const k = key.replace(/^profil-/, '')
    const raw = profileAns[key]?.trim()
    if (!raw || !state.profile || !inlineAnswerable(k)) return
    const value = NUMERIC_PROFILE_KEYS.has(k) ? Math.max(0, Number(raw.replace(/\s/g, '').replace(',', '.'))) : raw
    if (typeof value === 'number' && !Number.isFinite(value)) { notify('Wpisz liczbę.', 'warn'); return }
    saveProfile({ ...state.profile, [k]: value })
    setProfileAns((a) => ({ ...a, [key]: '' }))
    notify('Zapisano w profilu organizacji – odpowiedź trafi też do innych wniosków.')
  }

  if (f.type === 'budget' && f.budgetLayout !== 'summary' && f.budgetLayout !== 'activity-calc' && f.budgetLayout !== 'activity-lumpsum') {
    const tb = budgetTable(f.budgetLayout ?? 'grant-other', ctx)
    return (
      <div className="space-y-2 px-5 py-4">
        {header}
        {ctx.content.budget.length === 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-navy-200 p-3 text-sm text-navy-500">Brak pozycji budżetu. <Button size="sm" variant="outline" onClick={() => onGoToBlock('budget-lines')}>Dodaj pozycje w bazie treści</Button></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead><tr className="border-b border-navy-100 text-xs uppercase tracking-wide text-navy-400">{tb.columns.map((c) => <th key={c} className="px-2 py-1.5 font-medium">{c}</th>)}</tr></thead>
              <tbody className="divide-y divide-navy-50">{tb.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={cn('px-2 py-1.5 align-top text-navy-700', r[0].startsWith('I.') && r[1].startsWith('Działanie') && 'font-medium text-navy')}>{c}</td>)}</tr>)}</tbody>
              <tfoot><tr className="border-t border-navy-200 font-semibold text-navy">{tb.footer.map((c, j) => <td key={j} className="px-2 py-1.5">{c}</td>)}</tr></tfoot>
            </table>
          </div>
        )}
        <p className="text-xs text-navy-400">Układ tabeli wynika z formularza; dane pochodzą z pozycji budżetu w bazie treści.</p>
      </div>
    )
  }

  return (
    <div className="space-y-2 px-5 py-4">
      {header}
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-navy-400">
        {v.edited ? <Badge tone="sand">Edytowane ręcznie w tym wniosku</Badge> : <span>Składane automatycznie z:</span>}
        {!v.edited && v.sourceBlocks.map((b: SectionId) => <button key={b} onClick={() => onGoToBlock(b === 'budget' && f.type === 'budget' ? 'budget-lines' : b)}><Badge tone="mint" className="hover:opacity-80">{blockTitle(b)}</Badge></button>)}
        {!v.edited && f.profile?.length ? <Link to="/profil"><Badge tone="blue" icon={<UserRound className="h-3 w-3" />}>profil</Badge></Link> : null}
        {v.missingProfile.length > 0 && <span className="text-red-700">brak w profilu: {v.missingProfile.map(profileLabel).join(', ')}</span>}
      </div>
      {f.reference?.length ? (
        <details className="rounded-lg border border-sky-100 bg-sky-50/50 px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium text-sky-900">Plan z wniosku (odniesienie)</summary>
          {f.reference.map((b) => (
            <div key={b} className="mt-2"><p className="text-xs font-semibold uppercase tracking-wide text-sky-800/70">{blockTitle(b)}</p><p className="whitespace-pre-line text-navy-700">{ctx.content.blocks[b]?.content.trim() || '— brak treści w bazie —'}</p></div>
          ))}
        </details>
      ) : null}
      <Textarea
        value={v.text}
        onChange={(e) => onUpdate({ ...(st?.missing ? { missing: st.missing } : {}), mode: 'edited', content: e.target.value })}
        className={cn(f.type === 'short' || f.type === 'amount' || f.type === 'number' ? 'min-h-[44px]' : 'min-h-[140px]', status === 'za_dlugie' && 'border-red-300')}
        placeholder={v.sourceBlocks.length ? 'Uzupełnij powiązane bloki w bazie treści albo wpisz odpowiedź tutaj.' : 'Wpisz odpowiedź.'}
        aria-label={f.label}
      />
      {(info.missing.length > 0 || info.reasons.length > 0) && (
        <div className="rounded-lg border border-navy-100 bg-canvas/60 p-2.5 text-xs text-navy-600">
          {info.reasons.map((r) => <p key={r}>• {r}</p>)}
          {info.missing.length > 0 && <p className="mt-1 flex items-start gap-1 font-medium text-navy"><ListX className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" /> Żeby dokończyć to pole, potrzebujemy od Was:</p>}
          {info.missing.length > 0 && <ul className="mt-1 space-y-1.5">{info.missing.slice(0, 5).map((m) => {
            const pk = m.key.replace(/^profil-/, '')
            return <li key={m.key}>
              <span>• {m.question}</span>
              {st?.missing?.some((x) => x.key === m.key) && <button className="ml-1.5 text-teal-700 underline" onClick={() => onUpdate({ ...st, mode: st.mode ?? 'edited', missing: st.missing!.filter((x) => x.key !== m.key) })}>uwzględnione w tekście</button>}
              {m.key.startsWith('profil-') && inlineAnswerable(pk) && state.profile && (
                <span className="mt-1 flex gap-1.5 pl-3"><Input className="h-8 max-w-xs text-sm" inputMode={NUMERIC_PROFILE_KEYS.has(pk) ? 'numeric' : undefined} value={profileAns[m.key] ?? ''} onChange={(e) => setProfileAns((a) => ({ ...a, [m.key]: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && saveProfileAnswer(m.key)} aria-label={m.question} /><Button size="sm" variant="outline" onClick={() => saveProfileAnswer(m.key)}>Zapisz</Button></span>
              )}
            </li>
          })}{info.missing.length > 5 && <li className="text-navy-400">…i {info.missing.length - 5} więcej – użyj „Uzupełnij brakujące informacje”.</li>}</ul>}
        </div>
      )}
      {info.omitted.length > 0 && v.shortened && (
        <details className="rounded-lg border border-amber-200 bg-amber-50/50 px-3 py-2 text-xs text-amber-900">
          <summary className="cursor-pointer font-medium">Pominięto przy kondensacji ({info.omitted.length} {info.omitted.length === 1 ? 'zdanie' : 'zdań'}) – rozwiń, by sprawdzić</summary>
          <ul className="mt-1 space-y-0.5">{info.omitted.map((o) => <li key={o}>– {o}</li>)}</ul>
        </details>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {f.charLimit && <span className={cn('text-xs', len > f.charLimit ? 'font-semibold text-red-600' : 'text-navy-400')}>{len} / {f.charLimit} znaków · {len > f.charLimit ? `przekroczono o ${len - f.charLimit}` : `pozostało ${f.charLimit - len}`}</span>}
        {v.shortened && <Badge tone="amber" icon={<Scissors className="h-3 w-3" />}>Skondensowano z {v.fullLength} znaków (usunięto całe zdania, bez obcinania)</Badge>}
        {status === 'za_dlugie' && <Badge tone="red" icon={<FileWarning className="h-3 w-3" />}>Przeredaguj, aby zmieścić się w limicie</Badge>}
        <div className="ml-auto flex gap-1.5">
          {info.tooLong && f.charLimit && ai.mode === 'ai' && <Button size="sm" variant="outline" loading={rewriting} onClick={async () => {
            setRewriting(true)
            try {
              const r = await callAi<{ content: string; omitted: string[]; fits: boolean; warnings: string[] }>('condense', { text: v.text, limit: f.charLimit })
              onUpdate({ mode: 'edited', content: r.content })
              notify(r.fits ? `Przeredagowano do ${r.content.length}/${f.charLimit} znaków${r.omitted.length ? ` – pominięto: ${r.omitted.join('; ')}` : ''}. Sprawdź i zatwierdź.` : 'Model nie zmieścił treści w limicie – skróć ręcznie.', r.fits ? 'info' : 'warn')
            } catch (e) { notify((e as Error).message, 'warn') } finally { setRewriting(false) }
          }}><WandSparkles className="h-3.5 w-3.5" /> Przeredaguj do limitu (AI)</Button>}
          {(f.type === 'long' || f.type === 'short') && !f.blocks?.length && ai.mode === 'ai' && state.profile && <Button size="sm" variant="outline" loading={drafting} onClick={async () => {
            setDrafting(true)
            try {
              const r = await draftFormField({ id: f.id, label: f.label, instruction: f.instruction, charLimit: f.charLimit }, { profile: state.profile!, opportunity: ctx.opportunity, content: state.content, answers: state.content.answers ?? {} })
              if (r) { onUpdate({ mode: 'edited', content: r.content, missing: r.missing }); notify(r.missing.length ? `Propozycja gotowa. Potrzebujemy jeszcze ${r.missing.length} ${r.missing.length === 1 ? 'informacji' : 'informacji'} – pytania są przy polu.` : 'Propozycja gotowa – przeczytaj ją i zatwierdź pole.', 'info') }
            } catch (e) { notify((e as Error).message || 'Asystent jest chwilowo niedostępny.', 'warn') } finally { setDrafting(false) }
          }}><WandSparkles className="h-3.5 w-3.5" /> {v.text.trim() ? 'Przygotuj nową propozycję' : 'Przygotuj propozycję'}</Button>}
          <Button size="sm" variant="ghost" onClick={() => setAskOpen((x) => !x)} aria-expanded={askOpen}><MessageSquareText className="h-3.5 w-3.5" /> Zapytaj asystenta</Button>
          {canApprove && <Button size="sm" variant="soft" onClick={approve}><BadgeCheck className="h-3.5 w-3.5" /> Zatwierdź pole</Button>}
          {approveBlocked && <Button size="sm" variant="soft" disabled title="Najpierw odpowiedz na pytania przy polu"><BadgeCheck className="h-3.5 w-3.5" /> Zatwierdź pole</Button>}
          {info.state === 'zatwierdzone' && <Button size="sm" variant="ghost" onClick={() => onUpdate({ ...(st ?? { mode: 'auto' }), approvedHash: undefined, approvedAt: undefined })}>Cofnij zatwierdzenie</Button>}
          {v.edited && <Button size="sm" variant="ghost" onClick={() => onUpdate(undefined)}><RotateCcw className="h-3.5 w-3.5" /> Przywróć z bazy</Button>}
          <Button size="sm" variant="outline" onClick={async () => {
            try { await navigator.clipboard.writeText(v.text); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { notify('Nie udało się skopiować – zaznacz tekst ręcznie', 'warn') }
          }}><Copy className="h-3.5 w-3.5" /> {copied ? 'Skopiowano' : 'Kopiuj'}</Button>
        </div>
      </div>
      {approveBlocked && <p className="text-xs text-amber-700">Pole można zatwierdzić dopiero po uzupełnieniu brakujących informacji – nie liczymy go do postępu.</p>}
      {askOpen && (
        <AssistantPanel title={`Asystent – ${f.label}`}
          context={{ page: 'wniosek', opportunityId: ctx.opportunity.liveId, field: { label: f.label, text: v.text, limit: f.charLimit } }}
          presets={['Popraw tę odpowiedź', 'Wyjaśnij, czego brakuje', 'Sprawdź zgodność z kryteriami', ...(f.charLimit && v.text.length > f.charLimit ? [`Skróć do ${f.charLimit} znaków`] : [])]}
          onApplyText={(t) => { onUpdate({ mode: 'edited', content: t }); notify('Wstawiono poprawioną wersję – przeczytaj ją i zatwierdź pole.', 'info') }} />
      )}
      {f.type === 'long' && <SourcesPanel title="Źródła i podstawa odpowiedzi" query={`${f.label} ${f.instruction ?? ''}`} context={programme?.context} />}
    </div>
  )
}

const STATE_META: Record<FieldState6, { tone: 'teal' | 'red' | 'amber' | 'violet' | 'blue' | 'neutral'; icon: typeof CheckCircle2 }> = {
  puste: { tone: 'red', icon: AlertTriangle },
  z_profilu: { tone: 'blue', icon: UserRound },
  propozycja_ai: { tone: 'violet', icon: Hand },
  weryfikacja: { tone: 'amber', icon: ShieldAlert },
  zatwierdzone: { tone: 'teal', icon: CheckCircle2 },
  nie_dotyczy: { tone: 'neutral', icon: Ban },
}
