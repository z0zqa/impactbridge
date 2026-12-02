import { COND_LABELS } from '@/lib/live/matching'
import { locale, tr } from '@/lib/edition'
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
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-navy" aria-expanded={open}>{tr('Źródła i podstawa odpowiedzi', 'Sources and basis of the answer')} ({passages.length + kb.length + recs.length})<ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} /></button>
      {open && (
        <ul className="space-y-2 border-t border-navy-100 p-3 text-xs">
          {passages.map((p) => <li key={p.id}><p className="font-medium text-navy">{p.doc}{p.page ? `, ${tr('s.', 'p.')} ${p.page}` : ''} <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-teal-700 underline">{tr('otwórz', 'open')}<ExternalLink className="h-3 w-3" /></a></p><blockquote className="mt-0.5 border-l-2 border-teal-200 pl-2 text-navy-600">{p.text}</blockquote></li>)}
          {kb.map((k) => <li key={k.id}><p className="font-medium text-navy">{k.doc}{k.page ? `, ${tr('s.', 'p.')} ${k.page}` : ''} <span className="font-normal text-navy-400">({tr('baza wiedzy', 'knowledge base')})</span></p><blockquote className="mt-0.5 border-l-2 border-sand-200 pl-2 text-navy-600">{k.text}</blockquote></li>)}
          {recs.map((r) => <li key={r.id}><Link to={`/granty/${r.id}`} className="font-medium text-teal-700 underline">{r.call_name ?? r.programme_name}</Link> <span className="text-navy-400">– {tr('oficjalne źródło sprawdzone', 'official source checked')} {r.last_checked_at ? new Date(r.last_checked_at).toLocaleDateString(locale()) : ''}</span></li>)}
        </ul>
      )}
    </div>
  )
}

/** `rules` – ocena warunków naboru wyliczona regułami (bez modelu AI), pokazywana, gdy asystent nie może sformułować odpowiedzi. */
export function AnswerView({ a, onApplyText, rules }: { a: AssistantAnswer; onApplyText?: (t: string) => void; rules?: { label: string; result: string; detail: string }[] }) {
  const ids = new Map([...(a.records ?? []).map((r) => [r.id, r.call_name ?? r.programme_name] as const), ...(a.passages ?? []).map((p) => [p.id, `${p.doc}${p.page ? `, s. ${p.page}` : ''}`] as const), ...(a.kb ?? []).map((k) => [k.id, `${k.doc}${k.page ? `, ${tr('s.', 'p.')} ${k.page}` : ''}`] as const)])
  if (a.mode === 'niedostepny') return <p className="text-sm text-navy-700">{a.message}</p>
  if (a.mode === 'popraw') return (
    <div className="space-y-2 text-sm">
      <p className="whitespace-pre-line rounded-lg bg-surface p-3 text-navy-800">{a.text}</p>
      {a.changes?.length ? <ul className="list-disc pl-4 text-xs text-navy-600">{a.changes.map((c) => <li key={c}>{c}</li>)}</ul> : null}
      {a.warnings?.map((w) => <p key={w} className="text-xs text-amber-800">⚠ {w}</p>)}
      {a.questions?.length ? <div><p className="text-xs font-medium text-navy">{tr('Aby tekst był pełny, odpowiedz:', 'To complete the text, answer:')}</p><ul className="list-disc pl-4 text-xs text-navy-600">{a.questions.map((q) => <li key={q}>{q}</li>)}</ul></div> : null}
      {onApplyText && a.text && <Button size="sm" onClick={() => onApplyText(a.text!)}>{tr('Wstaw poprawioną wersję', 'Insert the improved version')}</Button>}
    </div>
  )
  if (a.mode === 'zrodla') return (
    <div className="text-sm">
      <p className="text-navy-700">{a.message}</p>
      {rules?.length ? (
        <div className="mt-2 rounded-lg border border-navy-100 bg-surface p-2.5">
          <p className="text-xs font-semibold text-navy">{tr('Ocena warunków tego naboru (reguły ImpactBridge, bez modelu AI)', 'Condition check for this call (ImpactBridge rules, no AI model)')}</p>
          <ul className="mt-1 space-y-1">{rules.map((r) => <li key={r.label} className="text-navy-700"><b className={r.result === COND_LABELS.FAIL ? 'text-red-700' : r.result === COND_LABELS.PASS ? 'text-teal-700' : 'text-amber-700'}>{r.result}</b> – {r.label}: {r.detail}</li>)}</ul>
        </div>
      ) : null}
      {!(a.passages ?? []).length && (a.kb ?? []).length > 0 && (
        <div className="mt-2">
          <p className="text-xs font-medium text-navy-500">{a.kbWeak ? tr('Fragmenty bazy wiedzy, które mogą dotyczyć pytania – nie potwierdzają odpowiedzi; sprawdź, czy odnoszą się do Waszego naboru:', 'Knowledge-base excerpts that may relate to the question – they do not confirm the answer; check whether they apply to your call:') : tr('Fragmenty bazy wiedzy:', 'Knowledge-base excerpts:')}</p>
          <ul className="mt-1 space-y-2">{a.kb!.map((k) => <li key={k.id} className="rounded-lg bg-surface p-2.5"><p className="text-xs font-medium text-navy">{k.doc}{k.page ? `, ${tr('s.', 'p.')} ${k.page}` : ''}</p><p className="mt-0.5 text-navy-700">{k.text}</p></li>)}</ul>
        </div>
      )}
      {(a.passages ?? []).length > 0 ? <ul className="mt-2 space-y-2">{a.passages!.slice(0, 3).map((p) => <li key={p.id} className="rounded-lg bg-surface p-2.5"><p className="text-xs font-medium text-navy">{p.doc}{p.page ? `, ${tr('s.', 'p.')} ${p.page}` : ''}</p><p className="mt-0.5 text-navy-700">{p.text.slice(0, 500)}{p.text.length > 500 ? '…' : ''}</p></li>)}</ul>
        : !(a.records ?? []).length && <p className="mt-2 text-navy-600">{tr('Nie znaleziono potwierdzenia tej informacji w dostępnych źródłach. Jeśli pytanie dotyczy konkretnego naboru, zaznacz go – odpowiemy na podstawie jego dokumentów.', 'No confirmation of this information was found in the available sources. If the question is about a specific call, select it – we will answer based on its documents.')}</p>}
      <SourcesDisclosure a={a} />
    </div>
  )
  if (a.no_reliable_information) return <div className="text-sm"><p>{tr('Nie znaleziono potwierdzenia tej informacji w dostępnych źródłach. Nie wskazuję naborów ani zasad, których nie mogę potwierdzić.', 'No confirmation of this information was found in the available sources. I don’t point to calls or rules I cannot confirm.')}</p>{a.missing_information?.length ? <p className="mt-1 text-navy-600">{tr('Brakuje', 'Missing')}: {a.missing_information.join('; ')}.</p> : null}<SourcesDisclosure a={a} /></div>
  return (
    <div className="space-y-2 text-sm">
      <ul className="space-y-1.5">{a.facts?.map((f, i) => <li key={i}>{f.text} <span className="text-xs text-navy-400">[{f.source_ids.map((x) => ids.get(x) ?? tr('źródło', 'source')).join('; ')}]</span></li>)}</ul>
      {a.interpretations?.length ? <div><Badge tone="violet">{tr('Interpretacja', 'Interpretation')}</Badge><ul className="mt-1 list-disc pl-4 text-navy-700">{a.interpretations.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
      {a.missing_information?.length ? <div><Badge tone="amber">{tr('Do ustalenia', 'To clarify')}</Badge><ul className="mt-1 list-disc pl-4 text-navy-700">{a.missing_information.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
      {a.uncertainty && <p className="text-xs text-navy-500">{a.uncertainty}</p>}
      <SourcesDisclosure a={a} />
    </div>
  )
}

/** Panel asystenta w kontekście (nabór, pole wniosku). Pytania-podpowiedzi zamiast pustego czatu. */
/** `request` – pytanie zadane z zewnątrz (np. przyciskiem akcji nad panelem); zmiana `n` wysyła je ponownie. */
export function AssistantPanel({ context, presets, onApplyText, title, className, request, rules }: { context: AssistantContextPayload; presets: string[]; onApplyText?: (t: string) => void; title?: string; className?: string; request?: { q: string; n: number }; rules?: { label: string; result: string; detail: string }[] }) {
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
      // przy słabym dopasowaniu fragmenty nie trafiają do modelu jako podstawa odpowiedzi; pokazujemy je tylko z zastrzeżeniem
      const kbAll = (kbRes?.hits ?? []).slice(0, 3).map((h) => ({ id: h.chunkId, doc: h.doc.title, page: h.page, text: h.excerpt }))
      const kb = kbRes?.sufficient ? kbAll : []
      const raw = await liveApi.assistant(text, state.profile, context, kb)
      setAnswer(raw.mode === 'zrodla' && !(raw.passages ?? []).length && !(raw.kb ?? []).length && kbAll.length ? { ...raw, kb: kbAll, kbWeak: true } : raw)
    } catch {
      setAnswer({ mode: 'niedostepny', message: tr('Asystent jest chwilowo niedostępny. Spróbuj ponownie za chwilę.', 'The assistant is temporarily unavailable. Try again in a moment.') })
    } finally { setBusy(false); setQ('') }
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (request?.q) ask(request.q) }, [request?.n])
  return (
    <Card className={cn('p-4', className)}>
      <p className="flex items-center gap-2 text-sm font-semibold text-navy"><Bot className="h-4 w-4 text-teal-600" /> {title ?? tr('Zapytaj asystenta', 'Ask the assistant')}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">{presets.map((p) => <button key={p} onClick={() => ask(p)} disabled={busy} className="rounded-full border border-navy-100 px-2.5 py-1 text-xs text-navy-700 hover:border-teal-300 disabled:opacity-50">{p}</button>)}</div>
      <div className="mt-2 flex gap-2"><Textarea value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q) } }} className="min-h-[44px] text-sm" placeholder={tr('Zadaj własne pytanie…', 'Ask your own question…')} aria-label={tr('Pytanie do asystenta', 'Question for the assistant')} /><Button size="sm" onClick={() => ask(q)} loading={busy} aria-label={tr('Zapytaj asystenta', 'Ask the assistant')}><Send className="h-4 w-4" /></Button></div>
      {busy && <p className="mt-2 text-xs text-navy-500">{tr('Sprawdzam dokumenty…', 'Checking documents…')}</p>}
      {answer && <div className="mt-3 rounded-lg bg-canvas p-3"><p className="mb-1.5 text-xs font-medium text-navy-500">{asked}</p><AnswerView a={answer} onApplyText={onApplyText} rules={rules} /></div>}
    </Card>
  )
}
