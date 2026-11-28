import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bot, Send, User } from 'lucide-react'
import { Button, Card, PageHeader, Textarea } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { liveApi, type AssistantAnswer } from '@/lib/live/api'
import type { LiveOpportunity } from '@/lib/live/types'
import { search } from '@/knowledge/search'
import { LiveStatusBadge } from '@/components/live/shared'
import { AnswerView } from '@/components/live/AssistantPanel'
import { cn } from '@/lib/format'

interface Turn { role: 'user' | 'assistant'; text?: string; answer?: AssistantAnswer }
const EXAMPLES = ['Czy możemy aplikować jako grupa nieformalna?', 'Które nabory są teraz otwarte?', 'Czy wymagany jest wkład własny?', 'Jakie dokumenty musimy przygotować?', 'Porównaj najlepsze nabory dla naszego projektu.', 'Czy są granty dla nowych organizacji bez doświadczenia?']

/** Asystent grantowy ImpactBridge – rozmowa w kontekście profilu, wybranych naborów i bazy wiedzy. */
export default function GrantAssistant() {
  const { state } = useStore()
  const [params] = useSearchParams()
  const [context, setContext] = useState<LiveOpportunity[]>([])
  const [selected, setSelected] = useState<string[]>(params.get('grant') ? [params.get('grant')!] : [])
  const [turns, setTurns] = useState<Turn[]>([])
  const [q, setQ] = useState(params.get('q') ?? '')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([liveApi.saved().catch(() => ({ saved: [] as { opportunity: LiveOpportunity }[] })), liveApi.list('OPEN,UPCOMING').catch(() => ({ results: [] as LiveOpportunity[] }))]).then(([s, l]) => {
      const all = [...s.saved.map((x) => x.opportunity), ...l.results]
      setContext(all.filter((x, i) => all.findIndex((y) => y.id === x.id) === i).slice(0, 30))
    })
  }, [])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [turns])

  async function ask(text: string) {
    if (!text.trim()) return
    setTurns((t) => [...t, { role: 'user', text }]); setQ(''); setBusy(true)
    try {
      const kbRes = await search(text, { limit: 4 }).catch(() => null)
      // przy słabym dopasowaniu fragmenty nie trafiają do modelu jako podstawa odpowiedzi; pokazujemy je tylko z zastrzeżeniem
      const kbAll = (kbRes?.hits ?? []).slice(0, 3).map((h) => ({ id: h.chunkId, doc: h.doc.title, page: h.page, text: h.excerpt }))
      const kb = kbRes?.sufficient ? kbAll : []
      const raw = await liveApi.assistant(text, state.profile, { page: 'asystent', opportunityId: selected.length === 1 ? selected[0] : undefined }, kb, selected)
      const answer = raw.mode === 'zrodla' && !(raw.passages ?? []).length && !(raw.kb ?? []).length && kbAll.length ? { ...raw, kb: kbAll, kbWeak: true } : raw
      setTurns((t) => [...t, { role: 'assistant', answer }])
    } catch {
      setTurns((t) => [...t, { role: 'assistant', answer: { mode: 'niedostepny', message: 'Asystent jest chwilowo niedostępny. Spróbuj ponownie za chwilę.' } }])
    } finally { setBusy(false) }
  }

  return (
    <div>
      <PageHeader title="Asystent grantowy ImpactBridge" description="Zapytaj o nabory, warunki i przygotowanie wniosku. Odpowiadam na podstawie Waszego profilu, sprawdzonych naborów i oficjalnych dokumentów – i mówię wprost, gdy czegoś nie da się potwierdzić." />
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card className="flex min-h-[520px] flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {!turns.length && <div className="text-sm text-navy-500"><p>Na przykład:</p><div className="mt-2 flex flex-wrap gap-2">{EXAMPLES.map((e) => <button key={e} onClick={() => ask(e)} className="rounded-full border border-navy-100 px-3 py-1 text-navy-600 hover:border-teal-300">{e}</button>)}</div></div>}
            {turns.map((t, i) => (
              <div key={i} className={cn('flex gap-3', t.role === 'user' && 'flex-row-reverse')}>
                <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', t.role === 'user' ? 'bg-navy text-white' : 'bg-mint text-teal-800')}>{t.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
                <div className={cn('max-w-[85%] rounded-xl p-3 text-sm', t.role === 'user' ? 'bg-navy text-white' : 'bg-canvas text-navy-800')}>
                  {t.text && <p>{t.text}</p>}
                  {t.answer && <AnswerView a={t.answer} />}
                </div>
              </div>
            ))}
            {busy && <p className="text-sm text-navy-500">Sprawdzam nabory i dokumenty…</p>}
            <div ref={end} />
          </div>
          <div className="border-t border-navy-100 p-3">
            <div className="flex gap-2"><Textarea value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q) } }} className="min-h-[52px]" placeholder="Zapytaj asystenta…" aria-label="Pytanie do asystenta" /><Button onClick={() => ask(q)} loading={busy} aria-label="Wyślij"><Send className="h-4 w-4" /></Button></div>
          </div>
        </Card>
        <Card className="h-fit p-4">
          <p className="text-sm font-semibold text-navy">Których naborów dotyczy pytanie?</p>
          <p className="mt-0.5 text-xs text-navy-500">Zaznacz nabór, aby asystent odpowiadał na podstawie jego regulaminu.</p>
          <ul className="mt-2 max-h-[420px] space-y-1.5 overflow-y-auto text-sm">
            {context.map((o) => <li key={o.id}><label className="flex cursor-pointer items-start gap-2"><input type="checkbox" className="mt-1 h-4 w-4 accent-teal-600" checked={selected.includes(o.id)} onChange={() => setSelected((s) => (s.includes(o.id) ? s.filter((x) => x !== o.id) : [...s, o.id].slice(-8)))} /><span><span className="text-navy-700">{o.call_name ?? o.programme_name}</span> <LiveStatusBadge s={o.status} /></span></label></li>)}
            {!context.length && <li className="text-navy-400">Nie masz jeszcze zapisanych naborów – <Link to="/finansowanie" className="text-teal-700 underline">znajdź finansowanie</Link>.</li>}
          </ul>
        </Card>
      </div>
    </div>
  )
}
