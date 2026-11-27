import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bot, ChevronDown, ExternalLink, Send } from 'lucide-react'
import { Badge, Button, Card, Textarea } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { liveApi, type AssistantAnswer, type AssistantContextPayload } from '@/lib/live/api'
import { search } from '@/knowledge/search'
import { cn } from '@/lib/format'

/** Rozwijana sekcja „Źródła i podstawa odpowiedzi” – dowody dostępne, ale nie zaśmiecają odpowiedzi. */
export function SourcesDisclosure({ a }: { a: AssistantAnswer }) {
  const [open, setOpen] = useState(false)
  const passages = a.passages ?? []
  const kb = a.kb ?? []
  const recs = a.records ?? []
  if (!passages.length && !kb.length && !recs.length) return null
  return (
    <div className="mt-2 rounded-lg border border-navy-100 bg-surface">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-navy" aria-expanded={open}>Źródła i podstawa odpowiedzi ({passages.length + kb.length + recs.length})<ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} /></button>
      {open && (
        <ul className="space-y-2 border-t border-navy-100 p-3 text-xs">
          {passages.map((p) => <li key={p.id}><p className="font-medium text-navy">{p.doc}{p.page ? `, s. ${p.page}` : ''} <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-teal-700 underline">otwórz<ExternalLink className="h-3 w-3" /></a></p><blockquote className="mt-0.5 border-l-2 border-teal-200 pl-2 text-navy-600">{p.text}</blockquote></li>)}
          {kb.map((k) => <li key={k.id}><p className="font-medium text-navy">{k.doc}{k.page ? `, s. ${k.page}` : ''} <span className="font-normal text-navy-400">(baza wiedzy)</span></p><blockquote className="mt-0.5 border-l-2 border-sand-200 pl-2 text-navy-600">{k.text}</blockquote></li>)}
          {recs.map((r) => <li key={r.id}><Link to={`/granty/${r.id}`} className="font-medium text-teal-700 underline">{r.call_name ?? r.programme_name}</Link> <span className="text-navy-400">– oficjalne źródło sprawdzone {r.last_checked_at ? new Date(r.last_checked_at).toLocaleDateString('pl-PL') : ''}</span></li>)}
        </ul>
      )}
    </div>
  )
}

export function AnswerView({ a, onApplyText }: { a: AssistantAnswer; onApplyText?: (t: string) => void }) {
  const ids = new Map([...(a.records ?? []).map((r) => [r.id, r.call_name ?? r.programme_name] as const), ...(a.passages ?? []).map((p) => [p.id, `${p.doc}${p.page ? `, s. ${p.page}` : ''}`] as const), ...(a.kb ?? []).map((k) => [k.id, `${k.doc}${k.page ? `, s. ${k.page}` : ''}`] as const)])
  if (a.mode === 'niedostepny') return <p className="text-sm text-navy-700">{a.message}</p>
  if (a.mode === 'popraw') return (
    <div className="space-y-2 text-sm">
      <p className="whitespace-pre-line rounded-lg bg-surface p-3 text-navy-800">{a.text}</p>
      {a.changes?.length ? <ul className="list-disc pl-4 text-xs text-navy-600">{a.changes.map((c) => <li key={c}>{c}</li>)}</ul> : null}
      {a.warnings?.map((w) => <p key={w} className="text-xs text-amber-800">⚠ {w}</p>)}
      {a.questions?.length ? <div><p className="text-xs font-medium text-navy">Aby tekst był pełny, odpowiedz:</p><ul className="list-disc pl-4 text-xs text-navy-600">{a.questions.map((q) => <li key={q}>{q}</li>)}</ul></div> : null}
      {onApplyText && a.text && <Button size="sm" onClick={() => onApplyText(a.text!)}>Wstaw poprawioną wersję</Button>}
    </div>
  )
  if (a.mode === 'zrodla') return (
    <div className="text-sm">
      <p className="text-navy-700">{a.message}</p>
      {(a.passages ?? []).length > 0 ? <ul className="mt-2 space-y-2">{a.passages!.slice(0, 3).map((p) => <li key={p.id} className="rounded-lg bg-surface p-2.5"><p className="text-xs font-medium text-navy">{p.doc}{p.page ? `, s. ${p.page}` : ''}</p><p className="mt-0.5 text-navy-700">{p.text.slice(0, 500)}{p.text.length > 500 ? '…' : ''}</p></li>)}</ul>
        : !(a.records ?? []).length && <p className="mt-2 text-navy-600">Nie znaleziono potwierdzenia tej informacji w dostępnych źródłach.</p>}
      <SourcesDisclosure a={a} />
    </div>
  )
  if (a.no_reliable_information) return <div className="text-sm"><p>Nie znaleziono potwierdzenia tej informacji w dostępnych źródłach. Nie wskazuję naborów ani zasad, których nie mogę potwierdzić.</p>{a.missing_information?.length ? <p className="mt-1 text-navy-600">Brakuje: {a.missing_information.join('; ')}.</p> : null}<SourcesDisclosure a={a} /></div>
  return (
    <div className="space-y-2 text-sm">
      <ul className="space-y-1.5">{a.facts?.map((f, i) => <li key={i}>{f.text} <span className="text-xs text-navy-400">[{f.source_ids.map((x) => ids.get(x) ?? 'źródło').join('; ')}]</span></li>)}</ul>
      {a.interpretations?.length ? <div><Badge tone="violet">Interpretacja</Badge><ul className="mt-1 list-disc pl-4 text-navy-700">{a.interpretations.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
      {a.missing_information?.length ? <div><Badge tone="amber">Do ustalenia</Badge><ul className="mt-1 list-disc pl-4 text-navy-700">{a.missing_information.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
      {a.uncertainty && <p className="text-xs text-navy-500">{a.uncertainty}</p>}
      <SourcesDisclosure a={a} />
    </div>
  )
}

/** Panel asystenta w kontekście (nabór, pole wniosku). Pytania-podpowiedzi zamiast pustego czatu. */
/** `request` – pytanie zadane z zewnątrz (np. przyciskiem akcji nad panelem); zmiana `n` wysyła je ponownie. */
export function AssistantPanel({ context, presets, onApplyText, title = 'Zapytaj asystenta', className, request }: { context: AssistantContextPayload; presets: string[]; onApplyText?: (t: string) => void; title?: string; className?: string; request?: { q: string; n: number } }) {
  const { state } = useStore()
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState<AssistantAnswer | null>(null)
  const [asked, setAsked] = useState('')
  async function ask(text: string) {
    if (!text.trim()) return
    setBusy(true); setAsked(text); setAnswer(null)
    try {
      const kbRes = await search(text, { limit: 3 }).catch(() => null)
      const kb = kbRes?.sufficient ? kbRes.hits.map((h) => ({ id: h.chunkId, doc: h.doc.title, page: h.page, text: h.excerpt })) : []
      setAnswer(await liveApi.assistant(text, state.profile, context, kb))
    } catch {
      setAnswer({ mode: 'niedostepny', message: 'Asystent jest chwilowo niedostępny. Spróbuj ponownie za chwilę.' })
    } finally { setBusy(false); setQ('') }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (request?.q) ask(request.q) }, [request?.n])
  return (
    <Card className={cn('p-4', className)}>
      <p className="flex items-center gap-2 text-sm font-semibold text-navy"><Bot className="h-4 w-4 text-teal-600" /> {title}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{presets.map((p) => <button key={p} onClick={() => ask(p)} disabled={busy} className="rounded-full border border-navy-100 px-2.5 py-1 text-xs text-navy-700 hover:border-teal-300 disabled:opacity-50">{p}</button>)}</div>
      <div className="mt-2 flex gap-2"><Textarea value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q) } }} className="min-h-[44px] text-sm" placeholder="Zadaj własne pytanie…" aria-label="Pytanie do asystenta" /><Button size="sm" onClick={() => ask(q)} loading={busy} aria-label="Zapytaj asystenta"><Send className="h-4 w-4" /></Button></div>
      {busy && <p className="mt-2 text-xs text-navy-500">Sprawdzam dokumenty…</p>}
      {answer && <div className="mt-3 rounded-lg bg-canvas p-3"><p className="mb-1.5 text-xs font-medium text-navy-500">{asked}</p><AnswerView a={answer} onApplyText={onApplyText} /></div>}
    </Card>
  )
}
