import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bot, ExternalLink, Send, User } from 'lucide-react'
import { Badge, Button, Card, PageHeader, Textarea } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { liveApi, type CopilotAnswer } from '@/lib/live/api'
import type { LiveOpportunity } from '@/lib/live/types'
import { search } from '@/knowledge/search'
import { IntegrationBanner, LiveStatusBadge, fmtDate, useIntegrations } from '@/components/live/shared'
import { cn } from '@/lib/format'

interface Turn { role: 'user' | 'assistant'; text?: string; answer?: CopilotAnswer }
const EXAMPLES = ['Czy jako grupa nieformalna mogę aplikować?', 'Które nabory są aktualnie otwarte?', 'Czy wymagany jest wkład własny?', 'Jakie załączniki muszę przygotować?', 'Przygotuj porównanie trzech najlepszych naborów.', 'Czy istnieją granty dla nowych organizacji bez doświadczenia?']

/**
 * ImpactBridge Grant Copilot – odpowiada wyłącznie na podstawie zweryfikowanych naborów z bazy i fragmentów bazy wiedzy.
 * Fakty mają źródła, interpretacje są oddzielone, braki i niepewność są wypisane. Bez modelu AI – jawny komunikat.
 */
export default function Copilot() {
  const { state } = useStore()
  const [params] = useSearchParams()
  const { integrations, error: intError } = useIntegrations()
  const [context, setContext] = useState<LiveOpportunity[]>([])
  const [selected, setSelected] = useState<string[]>(params.get('grant') ? [params.get('grant')!] : [])
  const [turns, setTurns] = useState<Turn[]>([])
  const [q, setQ] = useState('')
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
      const kb = kbRes?.sufficient ? kbRes.hits.map((h) => ({ id: h.chunkId, doc: h.doc.title, page: h.page, text: h.excerpt })) : []
      const answer = await liveApi.copilot(text, state.profile, selected, kb)
      setTurns((t) => [...t, { role: 'assistant', answer }])
    } catch (e) {
      setTurns((t) => [...t, { role: 'assistant', text: (e as Error).message }])
    } finally { setBusy(false) }
  }

  return (
    <div>
      <PageHeader title="ImpactBridge Grant Copilot" description="Pytaj o nabory i warunki. Odpowiedzi opierają się wyłącznie na zweryfikowanych naborach i dokumentach z bazy wiedzy – z odróżnieniem faktów od interpretacji." />
      <IntegrationBanner integrations={integrations} error={intError} />
      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card className="flex min-h-[520px] flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {!turns.length && <div className="text-sm text-navy-500"><p>Przykładowe pytania:</p><div className="mt-2 flex flex-wrap gap-2">{EXAMPLES.map((e) => <button key={e} onClick={() => ask(e)} className="rounded-full border border-navy-100 px-3 py-1 text-navy-600 hover:border-teal-300">{e}</button>)}</div></div>}
            {turns.map((t, i) => (
              <div key={i} className={cn('flex gap-3', t.role === 'user' && 'flex-row-reverse')}>
                <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full', t.role === 'user' ? 'bg-navy text-white' : 'bg-mint text-teal-800')}>{t.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
                <div className={cn('max-w-[85%] rounded-xl p-3 text-sm', t.role === 'user' ? 'bg-navy text-white' : 'bg-canvas text-navy-800')}>
                  {t.text && <p>{t.text}</p>}
                  {t.answer && <AnswerView a={t.answer} />}
                </div>
              </div>
            ))}
            {busy && <p className="text-sm text-navy-500">Copilot analizuje źródła…</p>}
            <div ref={end} />
          </div>
          <div className="border-t border-navy-100 p-3">
            <div className="flex gap-2"><Textarea value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q) } }} className="min-h-[52px]" placeholder="Zadaj pytanie o granty…" aria-label="Pytanie do Copilota" /><Button onClick={() => ask(q)} loading={busy} aria-label="Wyślij"><Send className="h-4 w-4" /></Button></div>
          </div>
        </Card>
        <Card className="h-fit p-4">
          <p className="text-sm font-semibold text-navy">Kontekst rozmowy</p>
          <p className="mt-0.5 text-xs text-navy-500">Zaznacz nabory, których dotyczy pytanie (zapisane i otwarte). Bez zaznaczenia Copilot dobiera rekordy z bazy naborów.</p>
          <ul className="mt-2 max-h-[420px] space-y-1.5 overflow-y-auto text-sm">
            {context.map((o) => <li key={o.id}><label className="flex cursor-pointer items-start gap-2"><input type="checkbox" className="mt-1 h-4 w-4 accent-teal-600" checked={selected.includes(o.id)} onChange={() => setSelected((s) => (s.includes(o.id) ? s.filter((x) => x !== o.id) : [...s, o.id].slice(-8)))} /><span><span className="text-navy-700">{o.call_name ?? o.programme_name}</span> <LiveStatusBadge s={o.status} /></span></label></li>)}
            {!context.length && <li className="text-navy-400">Brak naborów w bazie – <Link to="/granty" className="text-teal-700 underline">wyszukaj aktualne granty</Link>.</li>}
          </ul>
        </Card>
      </div>
    </div>
  )
}

function AnswerView({ a }: { a: CopilotAnswer }) {
  const recs = new Map(a.records.map((r) => [r.id, r]))
  const kb = new Map((a.kb ?? []).map((k) => [k.id, k]))
  if (a.mode === 'bez_ai') return (
    <div><p className="font-medium text-amber-800">{a.message}</p>
      <ul className="mt-2 space-y-1">{a.records.length ? a.records.map((r) => <li key={r.id}><Link to={`/granty/${r.id}`} className="text-teal-700 underline">{r.call_name ?? r.programme_name}</Link> – {r.status}, termin: {fmtDate(r.deadline)}</li>) : <li>Brak pasujących rekordów w bazie naborów.</li>}</ul></div>
  )
  if (a.no_reliable_information) return <p>Nie mam wiarygodnych informacji, które odpowiadałyby na to pytanie – w zweryfikowanych naborach i bazie wiedzy nie znaleziono potwierdzenia. Nie wskazuję programów, których nie potrafię potwierdzić. {a.missing_information?.length ? `Brakuje: ${a.missing_information.join('; ')}.` : ''}</p>
  return (
    <div className="space-y-2">
      <div><Badge tone="teal">Fakty ze źródeł</Badge><ul className="mt-1 space-y-1.5">{a.facts?.map((f, i) => (
        <li key={i}>{f.text}<span className="block text-xs text-navy-500">Źródła: {f.source_ids.map((id) => { const r = recs.get(id); const k = kb.get(id); return r ? <a key={id} href={r.official_source_url ?? '#'} target="_blank" rel="noreferrer" className="mr-2 inline-flex items-center gap-0.5 text-teal-700 underline">{r.call_name ?? r.programme_name}<ExternalLink className="h-3 w-3" /></a> : k ? <span key={id} className="mr-2">{k.doc}{k.page ? `, s. ${k.page}` : ''}</span> : null })}</span></li>
      ))}</ul></div>
      {a.interpretations?.length ? <div><Badge tone="violet">Interpretacja (nie fakt)</Badge><ul className="mt-1 list-disc pl-4">{a.interpretations.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
      {a.missing_information?.length ? <div><Badge tone="amber">Brakujące informacje</Badge><ul className="mt-1 list-disc pl-4">{a.missing_information.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
      {a.uncertainty && <p className="text-xs text-navy-500"><b>Niepewność:</b> {a.uncertainty}</p>}
    </div>
  )
}
