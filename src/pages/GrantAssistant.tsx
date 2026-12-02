import { tr } from '@/lib/edition'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Bot, CheckCircle2, CircleHelp, FlaskConical, Send, User } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Textarea } from '@/components/ui'
import { consistencyCheck, missingInfo, projectContext, weaknesses, type CheckItem } from '@/lib/projectCheck'
import { formatPLN } from '@/lib/format'
import { useStore } from '@/store/AppStore'
import { liveApi, type AssistantAnswer } from '@/lib/live/api'
import type { LiveOpportunity } from '@/lib/live/types'
import { search } from '@/knowledge/search'
import { LiveStatusBadge } from '@/components/live/shared'
import { AnswerView } from '@/components/live/AssistantPanel'
import { cn } from '@/lib/format'
import { assistantCalls } from '@/lib/live/personalize'

interface Turn { role: 'user' | 'assistant'; text?: string; answer?: AssistantAnswer; local?: { title: string; items: CheckItem[] } }

const ICON = { ok: <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#12805C]" />, warn: <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B7791F]" />, missing: <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-[#1E4DB7]" /> }
const EXAMPLES = () => [tr('Czy możemy aplikować jako grupa nieformalna?', 'Can we apply as an informal group?'), tr('Które nabory są teraz otwarte?', 'Which calls are open now?'), tr('Czy wymagany jest wkład własny?', 'Is co-funding required?'), tr('Jakie dokumenty musimy przygotować?', 'Which documents do we need to prepare?'), tr('Porównaj najlepsze nabory dla naszego projektu.', 'Compare the best calls for our project.'), tr('Czy są granty dla nowych organizacji bez doświadczenia?', 'Are there grants for new organisations without experience?')]

/** Asystent grantowy ImpactBridge – rozmowa w kontekście profilu, wybranych naborów i bazy wiedzy. */
export default function GrantAssistant() {
  const { state, workspace } = useStore()
  const [params] = useSearchParams()
  const project = projectContext(state.profile, state.content, workspace === 'sample')
  const [context, setContext] = useState<LiveOpportunity[]>([])
  const [selected, setSelected] = useState<string[]>(params.get('grant') ? [params.get('grant')!] : [])
  const [turns, setTurns] = useState<Turn[]>([])
  const [q, setQ] = useState(params.get('q') ?? '')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    Promise.all([liveApi.saved().catch(() => ({ saved: [] as { opportunity: LiveOpportunity }[] })), liveApi.list('OPEN,UPCOMING').catch(() => ({ results: [] as LiveOpportunity[] }))]).then(([s, l]) => {
      setContext(assistantCalls(s.saved.map((x) => x.opportunity), l.results, state.profile))
    })
  }, [state.profile])
  // przewijamy tylko listę wiadomości (nie całą stronę) – tak, by widać było ostatnie pytanie i POCZĄTEK odpowiedzi
  const list = useRef<HTMLDivElement>(null)
  const lastQuestion = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = list.current, q = lastQuestion.current
    if (!box || !turns.length) return
    // lista ma position: relative – offsetTop pytania liczy się względem niej
    const top = q ? Math.max(0, q.offsetTop - 12) : box.scrollHeight
    box.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [turns])

  /** Sprawdzenia na regułach i danych projektu – działają też bez modelu AI. */
  function localCheck(kind: 'spojnosc' | 'braki' | 'slabe', label: string) {
    if (!project || !state.profile) return
    const items = kind === 'spojnosc' ? consistencyCheck(project, state.content) : kind === 'braki' ? missingInfo(state.profile) : weaknesses(project, state.profile)
    const title = kind === 'spojnosc' ? tr('Spójność działań, rezultatów i budżetu – sprawdzenie reguł (bez AI):', 'Consistency of activities, results and budget – rule check (no AI):') : kind === 'braki' ? tr('Zanim przygotuję wniosek, potrzebuję tych informacji (nie zakładam ich):', 'Before I prepare the application I need this information (I don’t assume it):') : tr('Słabe strony propozycji – sprawdzenie reguł (bez AI):', 'Weak points of the proposal – rule check (no AI):')
    setTurns((t) => [...t, { role: 'user', text: label }, { role: 'assistant', local: { title, items } }])
  }
  async function ask(text: string) {
    if (!text.trim()) return
    setTurns((t) => [...t, { role: 'user', text }]); setQ(''); setBusy(true)
    try {
      const kbRes = await search(text, { limit: 4 }).catch(() => null)
      // przy słabym dopasowaniu fragmenty nie trafiają do modelu jako podstawa odpowiedzi; pokazujemy je tylko z zastrzeżeniem
      const kbAll = (kbRes?.hits ?? []).slice(0, 3).map((h) => ({ id: h.chunkId, doc: h.doc.title, page: h.page, text: h.excerpt }))
      const kb = kbRes?.sufficient ? kbAll : []
      const raw = await liveApi.assistant(text, state.profile, { page: 'asystent', opportunityId: selected.length === 1 ? selected[0] : undefined, project: project ?? undefined }, kb, selected)
      const answer = raw.mode === 'zrodla' && !(raw.passages ?? []).length && !(raw.kb ?? []).length && kbAll.length ? { ...raw, kb: kbAll, kbWeak: true } : raw
      setTurns((t) => [...t, { role: 'assistant', answer }])
    } catch {
      setTurns((t) => [...t, { role: 'assistant', answer: { mode: 'niedostepny', message: tr('Asystent jest chwilowo niedostępny. Spróbuj ponownie za chwilę.', 'The assistant is temporarily unavailable. Try again in a moment.') } }])
    } finally { setBusy(false) }
  }

  return (
    <div>
      <PageHeader title={tr('Asystent grantowy ImpactBridge', 'ImpactBridge grant assistant')} description={tr('Zapytaj o nabory, warunki i przygotowanie wniosku. Odpowiadam na podstawie Waszego profilu, sprawdzonych naborów i oficjalnych dokumentów – i mówię wprost, gdy czegoś nie da się potwierdzić.', 'Ask about calls, conditions and preparing an application. I answer based on your profile, verified calls and official documents – and say plainly when something cannot be confirmed.')} />
      <div className="grid gap-5 lg:grid-cols-[1fr_300px] lg:items-start">
        {/* stała wysokość dopasowana do ekranu – okno rozmowy nie rozciąga się do wysokości panelu obok */}
        <Card className="flex h-[min(78vh,760px)] min-h-[480px] flex-col overflow-hidden lg:sticky lg:top-6">
          <div ref={list} className="relative min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5" role="log" aria-live="polite" aria-label={tr('Rozmowa z asystentem', 'Conversation with the assistant')}>
            {!turns.length && (
              <div className="text-sm text-navy-500">
                <p>{tr('Na przykład:', 'For example:')}</p>
                <div className="mt-2 flex flex-wrap gap-2">{EXAMPLES().map((e) => <button key={e} onClick={() => ask(e)} className="pressable inline-flex min-h-9 items-center rounded-full border border-navy-100 px-3 py-1 text-navy-600 hover:border-teal-300">{e}</button>)}</div>
              </div>
            )}
            {turns.map((t, i) => (
              <div key={i} ref={t.role === 'user' && i === turns.map((x) => x.role).lastIndexOf('user') ? lastQuestion : undefined} className={cn('flex gap-3', t.role === 'user' && 'flex-row-reverse')}>
                <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', t.role === 'user' ? 'bg-navy text-white' : 'bg-mint text-teal-800')}>{t.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
                <div className={cn('max-w-[85%] rounded-xl p-3 text-sm', t.role === 'user' ? 'bg-navy text-white' : 'bg-canvas text-navy-800')}>
                  {t.text && <p>{t.text}</p>}
                  {t.answer && <AnswerView a={t.answer} />}
                  {t.local && <div><p className="font-medium text-navy">{t.local.title}</p><ul className="mt-2 space-y-1.5">{t.local.items.map((it, j) => <li key={j} className="flex items-start gap-2">{ICON[it.status]}<span>{it.text}</span></li>)}</ul></div>}
                </div>
              </div>
            ))}
            {busy && <p className="text-sm text-navy-500">{tr('Sprawdzam nabory i dokumenty…', 'Checking calls and documents…')}</p>}
          </div>
          <div className="border-t border-navy-100 p-3">
            {project && (
              <div className="-mx-3 mb-2 flex gap-1.5 overflow-x-auto px-3 pb-1 text-xs [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" aria-label={`${tr('Pytania o projekt', 'Questions about the project')} ${project.title}`}>
                <button onClick={() => ask(tr(`Które nabory mogą pasować do projektu „${project.title}”?`, `Which calls could fit the project “${project.title}”?`))} disabled={busy} className="pressable inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-teal-200 bg-white/70 px-3 py-1 text-teal-700 hover:border-teal-400">{tr('Które nabory mogą pasować?', 'Which calls could fit?')}</button>
                <button onClick={() => localCheck('braki', tr('Czego brakuje do wniosku?', 'What is missing for the application?'))} className="pressable inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-teal-200 bg-white/70 px-3 py-1 text-teal-700 hover:border-teal-400">{tr('Czego brakuje do wniosku?', 'What is missing for the application?')}</button>
                <button onClick={() => localCheck('spojnosc', tr('Sprawdź spójność działań, rezultatów i budżetu', 'Check consistency of activities, results and budget'))} className="pressable inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-teal-200 bg-white/70 px-3 py-1 text-teal-700 hover:border-teal-400">{tr('Sprawdź spójność działań, rezultatów i budżetu', 'Check consistency of activities, results and budget')}</button>
                <button onClick={() => localCheck('slabe', tr('Jakie są słabe strony projektu?', 'What are the project’s weak points?'))} className="pressable inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-teal-200 bg-white/70 px-3 py-1 text-teal-700 hover:border-teal-400">{tr('Jakie są słabe strony projektu?', 'What are the project’s weak points?')}</button>
              </div>
            )}
            <div className="flex gap-2"><Textarea value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q) } }} className="min-h-[52px]" placeholder={tr('Zapytaj asystenta…', 'Ask the assistant…')} aria-label={tr('Pytanie do asystenta', 'Question for the assistant')} /><Button onClick={() => ask(q)} loading={busy} aria-label={tr('Wyślij', 'Send')}><Send className="h-4 w-4" /></Button></div>
          </div>
        </Card>
        {/* na desktopie kolumna ma tę samą wysokość co okno rozmowy – dolne krawędzie są równe, lista naborów przewija się w karcie */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-6 lg:h-[min(78vh,760px)] lg:min-h-[480px]">
        {project && (
          <Card className="shrink-0 p-4">
            <div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold text-navy">{tr('Co asystent wie o projekcie', 'What the assistant knows about the project')}</p>{project.illustrative && <Badge tone="amber" icon={<FlaskConical className="h-3 w-3" />}>demo</Badge>}</div>
            <dl className="mt-2 space-y-1.5 text-xs">
              <div><dt className="text-navy-400">{tr('Projekt', 'Project')}</dt><dd className="font-medium text-navy">{project.title}</dd></div>
              <div><dt className="text-navy-400">{tr('Misja', 'Mission')}</dt><dd className="line-clamp-2 text-navy-600">{project.mission}</dd></div>
              <div><dt className="text-navy-400">{tr('Odbiorcy', 'Beneficiaries')}</dt><dd className="line-clamp-2 text-navy-600">{project.beneficiaries}</dd></div>
              <div><dt className="text-navy-400">{tr('Miejsce', 'Location')}</dt><dd className="text-navy-600">{project.location}</dd></div>
              <div><dt className="text-navy-400">{tr('Budżet', 'Budget')}</dt><dd className="text-navy-600">{project.budgetTotal ? `${formatPLN(project.budgetTotal)} · ${project.budget.length} ${tr('pozycji', 'items')}` : project.fundingNeeded ? formatPLN(project.fundingNeeded) : '—'}</dd></div>
              <div><dt className="text-navy-400">{tr('Działania i rezultaty', 'Activities and results')}</dt><dd className="line-clamp-3 text-navy-600">{project.activities}</dd></div>
            </dl>
            {project.illustrative && <p className="mt-2 text-[11px] text-navy-400">{tr('Kwoty i rezultaty są ilustracyjne – asystent odróżnia je od faktów ze źródeł.', 'Amounts and results are illustrative – the assistant distinguishes them from facts in the sources.')}</p>}
          </Card>
        )}
        <Card className="flex min-h-0 flex-col p-4 lg:flex-1">
          <p className="text-sm font-semibold text-navy">{tr('Których naborów dotyczy pytanie?', 'Which calls is the question about?')}</p>
          <p className="mt-0.5 text-xs text-navy-500">{tr('Zaznacz nabór, aby asystent odpowiadał na podstawie jego regulaminu.', 'Select a call so the assistant answers based on its rules.')}</p>
          <ul className="mt-2 max-h-[420px] min-h-0 space-y-1.5 overflow-y-auto overscroll-contain text-sm lg:max-h-none lg:flex-1">
            {context.map((o) => <li key={o.id}><label className="flex cursor-pointer items-start gap-2"><input type="checkbox" className="mt-1 h-4 w-4 accent-teal-600" checked={selected.includes(o.id)} onChange={() => setSelected((s) => (s.includes(o.id) ? s.filter((x) => x !== o.id) : [...s, o.id].slice(-8)))} /><span><span className="text-navy-700">{o.call_name ?? o.programme_name}</span> <LiveStatusBadge s={o.status} /></span></label></li>)}
            {!context.length && <li className="text-navy-400">{tr('Nie masz jeszcze zapisanych naborów – ', 'You have no saved calls yet – ')}<Link to="/finansowanie" className="text-teal-700 underline">{tr('znajdź finansowanie', 'find funding')}</Link>.</li>}
          </ul>
        </Card>
        </div>
      </div>
    </div>
  )
}
