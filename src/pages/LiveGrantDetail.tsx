import { bilingual, tr } from '@/lib/edition'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, BellRing, FileText, History, Loader2, ShieldCheck, Sparkles, Star } from 'lucide-react'
import { Badge, Button, Card, ScoreRing } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { liveApi } from '@/lib/live/api'
import type { LiveOpportunity } from '@/lib/live/types'
import { INFORMAL_LABELS, STATUS_LABELS } from '@/lib/live/types'
import { matchLive } from '@/lib/live/matching'
import { COND_META, EligBadge, LiveStatusBadge, RecBadge, SourceButtons, fmtAmount, fmtDate, useCapabilities } from '@/components/live/shared'
import { AssistantPanel } from '@/components/live/AssistantPanel'
import { prefersReducedMotion } from '@/lib/spring'
import { Modal } from '@/components/ui'
import { NO_DATA, type Fx } from '@/lib/live/matching'
import { ClipboardList, ListChecks, PlayCircle, SearchCheck } from 'lucide-react'
import { cn } from '@/lib/format'

const FIELD_LABELS: Record<string, string> = bilingual({
  deadline: [tr('Termin składania', 'Submission deadline'), 'Submission deadline'], opening_date: [tr('Otwarcie naboru', 'Call opens'), 'Call opens'], grant_min: ['Kwota minimalna', 'Minimum amount'], grant_max: ['Kwota maksymalna', 'Maximum amount'], eligible_applicants: [tr('Uprawnieni wnioskodawcy', 'Eligible applicants'), 'Eligible applicants'],
  informal_groups: [tr('Grupy nieformalne', 'Informal groups'), 'Informal groups'], own_contribution: [tr('Wkład własny', 'Co-funding'), 'Co-funding'], submission_method: [tr('Sposób składania', 'Submission method'), 'Submission method'], call_reference: ['Numer naboru', 'Call reference'], partnership: ['Partnerstwo', 'Partnership'],
  max_duration: [tr('Czas realizacji', 'Project duration'), 'Project duration'], status: ['Status (API)', 'Status (API)'], cancellation: ['Unieważnienie', 'Cancellation'], closed_marker: ['Zakończenie naboru', 'Call closed'],
})

const FIELD_PL: Record<string, string> = bilingual({ verification_status: ['stan weryfikacji', 'verification status'], conflicts: ['rozbieżności źródeł', 'source conflicts'], call_name: ['nazwa naboru', 'call name'], documents: ['dokumenty', 'documents'], themes: ['tematy', 'themes'], deadline: ['termin', 'deadline'], opening_date: ['data otwarcia', 'opening date'], status: ['status', 'status'], grant_min: ['kwota minimalna', 'minimum amount'], grant_max: ['kwota maksymalna', 'maximum amount'], eligible_applicants: ['uprawnieni wnioskodawcy', 'eligible applicants'], required_documents: ['wymagane dokumenty', 'required documents'], own_contribution: ['wkład własny', 'co-funding'], submission_method: ['sposób składania', 'submission method'] })

const FAIL_PREFIX = () => tr('Nie udało się odświeżyć', 'Could not refresh')
const FAIL_NOTE = () => tr('Nie udało się teraz sprawdzić naboru w oficjalnym źródle. Pokazujemy ostatnio zweryfikowane dane.', 'Could not check the call in the official source right now. Showing the last verified data.')

export default function LiveGrantDetail() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const { state, notify, createApplicationFromLive, updateLiveSnapshot, updateApplication } = useStore()
  const { capabilities } = useCapabilities()
  const [fx, setFx] = useState<Fx | null>(null)
  const [docsOpen, setDocsOpen] = useState(false)
  const [askReq, setAskReq] = useState({ q: '', n: 0 })
  const [o, setO] = useState<LiveOpportunity | null>(null)
  const [versions, setVersions] = useState<Awaited<ReturnType<typeof liveApi.get>>['versions']>([])
  const [log, setLog] = useState<Awaited<ReturnType<typeof liveApi.get>>['log']>([])
  const [error, setError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [refreshNote, setRefreshNote] = useState<string | null>(null)
  const [ai, setAi] = useState<Awaited<ReturnType<typeof liveApi.eligibility>> | null>(null)
  const [aiBusy, setAiBusy] = useState(false)
  const [starting, setStarting] = useState(false)
  const [saved, setSaved] = useState(false)

  const load = async () => { const r = await liveApi.get(id); setO(r.opportunity); setVersions(r.versions); setLog(r.log); return r.opportunity }
  const verify = async () => {
    setChecking(true)
    try {
      const r = await liveApi.verify(id)
      setO(r.opportunity); updateLiveSnapshot(r.opportunity)
      setRefreshNote(r.throttled ? tr('Sprawdzono przed chwilą.', 'Checked a moment ago.') : r.ok ? (r.changed.length ? `${tr('Zmiany po weryfikacji', 'Changes after verification')}: ${r.changed.map((c) => FIELD_PL[c] ?? tr('inne informacje', 'other information')).filter((x, i, a) => a.indexOf(x) === i).join(', ')} ${tr('(poprzednia wersja zachowana w historii).', '(previous version kept in history).')}` : tr('Zweryfikowano w oficjalnym źródle – bez zmian.', 'Verified in the official source – no changes.')) : FAIL_NOTE())
      await load()
      return r
    } catch (e) { setRefreshNote(`${FAIL_PREFIX()}: ${(e as Error).message}`); return null } finally { setChecking(false) }
  }

  useEffect(() => { fetch(`${((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')}/fx/eur`).then((r) => r.json()).then((j) => j.rate && setFx(j)).catch(() => {}) }, [])
  useEffect(() => {
    let alive = true
    load().then(() => { if (alive) void verify() }).catch((e) => alive && setError((e as Error).message)) // weryfikacja przy każdym otwarciu
    liveApi.saved().then((r) => alive && setSaved(r.saved.some((s) => s.funding_opportunity_id === id))).catch(() => {})
    return () => { alive = false }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <div className="py-16 text-center text-navy-500">{error} <Link to="/granty" className="text-teal-700 underline">{tr('Wróć do wyszukiwania', 'Back to search')}</Link></div>
  if (!o) return <div className="flex items-center justify-center gap-2 py-16 text-navy-500"><Loader2 className="h-5 w-5 animate-spin" /> Wczytywanie naboru…</div>
  const m = matchLive(o, state.profile, fx)
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  const askAssistant = (q: string) => { setAskReq((r) => ({ q, n: r.n + 1 })); scrollTo('asystent') }
  const existing = state.applications.find((a) => a.opportunityId === `live:${o.id}`)

  async function start() {
    if (existing) return nav(`/wnioski/${existing.id}`)
    setStarting(true)
    try {
      const r = await verify() // ponowna weryfikacja przed generowaniem wniosku
      let fresh = r?.opportunity ?? o!
      if (fresh.status === 'CLOSED' || fresh.status === 'CANCELLED') { notify(tr('Nabór jest zamknięty lub unieważniony – wniosek nie zostanie utworzony.', 'The call is closed or cancelled – no application will be created.'), 'warn'); return }
      if (capabilities?.assistant && !fresh.form_structure) {
        try { const f = await liveApi.form(fresh.id); fresh = { ...fresh, form_structure: f.form } } catch (e) { notify(`${(e as Error).message}`, 'warn') }
      }
      const d = createApplicationFromLive(fresh)
      liveApi.link(fresh.id, d.id).then((l) => updateApplication(d.id, (x) => ({ ...x, liveVersion: l.version ?? undefined }))).catch(() => {})
      notify(fresh.form_structure ? tr('Utworzono wniosek w strukturze oficjalnego formularza naboru', 'Application created using the structure of the official call form') : tr('Utworzono wniosek – formularz naboru nie jest jeszcze potwierdzony (wybierz opcję w zakładce Formularz)', 'Application created – the call form is not confirmed yet (choose an option in the Form tab)'), fresh.form_structure ? 'ok' : 'info')
      nav(`/wnioski/${d.id}`)
    } finally { setStarting(false) }
  }

  const evidence = Object.entries(o.field_evidence ?? {})
  return (
    <div>
      <Link to="/finansowanie" className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" />{tr(' Znajdź finansowanie', ' Find funding')}</Link>
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><RecBadge r={m.recommendation} /><LiveStatusBadge s={o.status} /><EligBadge r={m.eligibility} />{o.verification_status === 'konflikt_zrodel' && <Badge tone="amber">{tr('Rozbieżne źródła', 'Conflicting sources')}</Badge>}</div>
          <h1 className="mt-2 text-display font-semibold text-navy">{o.call_name ?? o.programme_name}</h1>
          <p className="text-sm text-navy-500">{o.programme_name}{o.call_reference ? ` · ${o.call_reference}` : ''} · {o.institution}</p>
        </div>
        <Button variant="outline" onClick={async () => { try { if (saved) await liveApi.unsave(o.id); else await liveApi.save(o.id); setSaved(!saved) } catch (e) { notify((e as Error).message, 'warn') } }} aria-pressed={saved}><Star className={cn('h-4 w-4', saved && 'fill-amber-400 text-amber-500')} /> {saved ? tr('Zapisany', 'Saved') : tr('Zapisz nabór', 'Save call')}</Button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => scrollTo('warunki')}><SearchCheck className="h-4 w-4" />{tr(' Sprawdź, czy możemy aplikować', ' Check whether we can apply')}</Button>
        <Button variant="outline" onClick={() => askAssistant(tr('Wyjaśnij warunki naboru: kto może aplikować, ile można dostać, do kiedy i na co można wydać środki.', 'Explain the call conditions: who can apply, how much you can get, by when, and what the money can be spent on.'))}><ListChecks className="h-4 w-4" />{tr(' Wyjaśnij warunki naboru', ' Explain the call conditions')}</Button>
        <Button variant="outline" onClick={() => setDocsOpen(true)}><ClipboardList className="h-4 w-4" />{tr(' Przygotuj listę dokumentów', ' Prepare a document checklist')}</Button>
        <Button onClick={start} loading={starting} disabled={!state.profile || o.status === 'CLOSED' || o.status === 'CANCELLED' || m.recommendation === 'niedostepny'}><PlayCircle className="h-4 w-4" /> {existing ? tr('Kontynuuj wniosek', 'Continue application') : tr('Rozpocznij wniosek', 'Start application')}</Button>
      </div>
      <Modal open={docsOpen} onClose={() => setDocsOpen(false)} title="Dokumenty do przygotowania" wide>
        <p className="text-sm text-navy-600">{tr('Lista z oficjalnych źródeł naboru. Przeczytaj regulamin – może wymagać dodatkowych załączników, których nie udało się automatycznie odczytać.', 'List from the call’s official sources. Read the rules – they may require additional attachments we could not read automatically.')}</p>
        <ul className="mt-3 space-y-1.5 text-sm">
          {(o.required_documents ?? []).map((d) => <li key={d}>☐ {d}</li>)}
          {(o.documents ?? []).filter((d) => ['formularz', 'regulamin', 'ogloszenie', 'instrukcja', 'faq', 'kryteria'].includes(d.type)).map((d) => <li key={d.url}>☐ {d.type === 'formularz' ? tr('Wypełnij: ', 'Fill in: ') : tr('Przeczytaj: ', 'Read: ')}<a href={d.url} target="_blank" rel="noreferrer" className="text-teal-700 underline">{d.title}</a></li>)}
          {m.informalPath === 'with_partner' && <li>{tr('☐ Porozumienie z organizacją-patronem / partnerem (zgodnie z regulaminem)', '☐ Agreement with the host organisation / partner (as required by the rules)')}</li>}
          {o.submission_method && <li className="text-navy-600">{tr('Sposób złożenia: ', 'Submission: ')}{o.submission_method}</li>}
        </ul>
        {!(o.required_documents ?? []).length && !(o.documents ?? []).length && <p className="mt-2 text-sm text-navy-500">{tr('W źródłach nie znaleziono listy dokumentów – sprawdź ogłoszenie naboru.', 'No document list found in the sources – check the call announcement.')}</p>}
      </Modal>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-600" /><p className="font-semibold text-navy">{tr('Status i weryfikacja', 'Status and verification')}</p>
              {checking && <span className="flex items-center gap-1 text-xs text-navy-500"><Loader2 className="h-3.5 w-3.5 animate-spin" />{tr(' sprawdzanie oficjalnego źródła…', ' checking the official source…')}</span>}
            </div>
            <p className="mt-2 text-sm text-navy-700">{o.status_reason}</p>
            <p className="mt-1 text-xs text-navy-500">{tr('Ostatnia weryfikacja', 'Last verified')}: {fmtDate(o.last_checked_at)} {tr('(czas warszawski)', '(Warsaw time)')}</p>
            {refreshNote && <p className={cn('mt-2 rounded-lg p-2 text-sm', (refreshNote.startsWith(FAIL_PREFIX()) || refreshNote === FAIL_NOTE()) ? 'bg-amber-50 text-amber-900' : 'bg-mint/60 text-teal-900')}>{refreshNote}</p>}
            <div className="mt-3"><SourceButtons o={o} onVerified={() => verify()} /></div>
          </Card>

          <Card className="p-5">
            <p className="font-semibold text-navy">{tr('Najważniejsze informacje', 'Key information')}</p>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm md:grid-cols-2">
              <div><dt className="text-navy-400">{tr('Termin składania', 'Submission deadline')}</dt><dd>{fmtDate(o.deadline)}</dd></div>
              <div><dt className="text-navy-400">{tr('Otwarcie naboru', 'Call opens')}</dt><dd>{fmtDate(o.opening_date)}</dd></div>
              <div><dt className="text-navy-400">Kwota</dt><dd>{fmtAmount(o)}</dd></div>
              <div><dt className="text-navy-400">{tr('Wkład własny', 'Co-funding')}</dt><dd>{o.own_contribution ?? <i className="text-navy-300">{tr('nieznany', 'unknown')}</i>}</dd></div>
              <div className="md:col-span-2"><dt className="text-navy-400">{tr('Uprawnieni wnioskodawcy', 'Eligible applicants')}</dt><dd>{(o.eligible_applicants ?? []).join(', ') || <i className="text-navy-300">{tr('nie znaleziono w źródle – sprawdź regulamin', 'not found in the source – check the rules')}</i>}</dd></div>
              <div className="md:col-span-2"><dt className="text-navy-400">{tr('Grupy nieformalne', 'Informal groups')}</dt><dd>{INFORMAL_LABELS[o.informal_groups?.mode ?? 'unknown']}</dd></div>
              <div className="md:col-span-2"><dt className="text-navy-400">{tr('Sposób składania', 'Submission method')}</dt><dd>{o.submission_method ?? <i className="text-navy-300">{tr('nieznany', 'unknown')}</i>}</dd></div>
              {o.partnership && <div className="md:col-span-2"><dt className="text-navy-400">Partnerstwo</dt><dd>{o.partnership}</dd></div>}
              {o.max_duration && <div className="md:col-span-2"><dt className="text-navy-400">{tr('Czas realizacji', 'Project duration')}</dt><dd>{o.max_duration}</dd></div>}
              {o.themes?.length ? <div className="md:col-span-2"><dt className="text-navy-400">Tematy</dt><dd className="flex flex-wrap gap-1">{o.themes.map((t) => <Badge key={t}>{t}</Badge>)}</dd></div> : null}
            </dl>
            {(o.eligibility_rules ?? []).length > 0 && <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium text-teal-800">{tr('Warunki z oficjalnej dokumentacji', 'Conditions from the official documentation')}</summary><p className="mt-1 whitespace-pre-line text-navy-600">{o.eligibility_rules!.join('\n')}</p></details>}
          </Card>

          <Card className="p-5">
            <p className="font-semibold text-navy">{tr('Dowody dla poszczególnych pól', 'Evidence for each field')}</p>
            <p className="mt-1 text-xs text-navy-500">{tr('Dosłowne fragmenty oficjalnych źródeł. Pola bez dowodu traktujemy jako nieznane.', 'Verbatim excerpts from official sources. Fields without evidence are treated as unknown.')}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {evidence.length ? evidence.map(([k, e]) => (
                <li key={k} className="rounded-lg border border-navy-100 p-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">{FIELD_LABELS[k] ?? k}{e.api ? tr(' · oficjalne API', ' · official API') : ''}{e.ai ? tr(' · wyodrębnione przez AI, cytat sprawdzony', ' · extracted by AI, quote checked') : ''}</p>
                  <blockquote className="mt-1 border-l-2 border-teal-200 pl-2 text-navy-700">{e.quote}</blockquote>
                  <a href={e.url} target="_blank" rel="noreferrer" className="text-xs text-teal-700 underline">{e.url}</a>
                </li>
              )) : <li className="text-navy-500">{tr('Brak dowodów – dane nie zostały potwierdzone.', 'No evidence – the data has not been confirmed.')}</li>}
            </ul>
          </Card>

          {(o.conflicts ?? []).length > 0 && (
            <Card className="border-amber-200 p-5">
              <p className="flex items-center gap-2 font-semibold text-navy"><AlertTriangle className="h-5 w-5 text-amber-500" />{tr(' Rozbieżności między źródłami', ' Conflicts between sources')}</p>
              <ul className="mt-2 space-y-3 text-sm">{o.conflicts!.map((c, i) => (
                <li key={i}><p className="font-medium text-navy">{FIELD_LABELS[c.field] ?? c.field}</p>
                  <ul className="mt-1 space-y-1">{c.values.map((v, j) => <li key={j} className="text-navy-600">• {typeof v.value === 'string' && /T\d\d:/.test(v.value) ? fmtDate(v.value) : String(v.value)} – {v.official ? tr('źródło oficjalne', 'official source') : tr('źródło pośrednie', 'secondary source')}: <a href={v.url} target="_blank" rel="noreferrer" className="text-teal-700 underline">{v.url}</a>{v.quote ? <span className="block text-xs text-navy-500">„{v.quote}”</span> : null}</li>)}</ul>
                  <p className="mt-1 text-xs text-amber-900">{c.resolution} {tr('Przed złożeniem wniosku potwierdź termin u grantodawcy.', 'Confirm the deadline with the funder before applying.')}</p></li>
              ))}</ul>
            </Card>
          )}

          <Card className="p-5">
            <p className="flex items-center gap-2 font-semibold text-navy"><FileText className="h-5 w-5 text-teal-600" />{tr(' Oficjalna dokumentacja i źródła', ' Official documentation and sources')}</p>
            <ul className="mt-2 space-y-1.5 text-sm">{(o.documents ?? []).map((d) => <li key={d.url}><Badge className="mr-1.5">{d.type}</Badge><a href={d.url} target="_blank" rel="noreferrer" className="text-teal-700 underline">{d.title}</a></li>)}</ul>
            <ul className="mt-3 divide-y divide-navy-100 text-sm">{(o.sources ?? []).map((s) => (
              <li key={s.source_url} className="py-2"><div className="flex flex-wrap items-center gap-2"><Badge tone={s.official ? 'teal' : 'amber'}>{s.official ? tr('oficjalne', 'official') : tr('pośrednie', 'secondary')}</Badge><a href={s.source_url} target="_blank" rel="noreferrer" className="font-medium text-navy hover:text-teal-700">{s.source_title ?? s.source_url}</a></div>
                <p className="text-xs text-navy-500">{s.source_type === 'agregator' ? tr('serwis dla NGO – tylko wskazówka, nie potwierdza naboru', 'NGO news site – a lead only, does not confirm the call') : s.source_type} · {tr('pobrano', 'retrieved')} {fmtDate(s.retrieved_at)}{s.publication_date ? ` · ${tr('opublikowano', 'published')} ${fmtDate(s.publication_date, false)}` : ''}</p></li>
            ))}</ul>
          </Card>

          <Card className="p-5">
            <p className="flex items-center gap-2 font-semibold text-navy"><History className="h-5 w-5 text-teal-600" /> Historia wersji i alerty</p>
            {(o.alerts ?? []).length > 0 && <ul className="mt-2 space-y-1 text-sm">{o.alerts!.map((a, i) => <li key={i} className="flex gap-1.5 text-amber-900"><BellRing className="mt-0.5 h-4 w-4 shrink-0" />{fmtDate(a.created_at)}: {a.message}</li>)}</ul>}
            <table className="mt-3 w-full text-sm"><thead><tr className="text-left text-xs uppercase tracking-wide text-navy-400"><th className="py-1">{tr('Wersja', 'Version')}</th><th>{tr('Data', 'Date')}</th><th>{tr('Termin', 'Deadline')}</th><th>Status</th><th>{tr('Zmienione pola', 'Changed fields')}</th></tr></thead>
              <tbody className="divide-y divide-navy-50">{versions.map((v) => <tr key={v.version}><td className="py-1.5">{v.version}</td><td>{fmtDate(v.created_at)}</td><td>{fmtDate(v.deadline, false)}</td><td>{STATUS_LABELS[v.status as keyof typeof STATUS_LABELS] ?? v.status}</td><td>{v.changed_fields.map((c) => FIELD_PL[c] ?? 'inne informacje').filter((x, i, a) => a.indexOf(x) === i).join(', ') || '—'}</td></tr>)}</tbody></table>
            <details className="mt-2 text-xs text-navy-500"><summary className="cursor-pointer">{tr('Dziennik weryfikacji', 'Verification log')} ({log.length})</summary><ul className="mt-1 space-y-0.5">{log.map((l, i) => <li key={i}>{fmtDate(l.checked_at)} – {l.outcome}: {l.detail}</li>)}</ul></details>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5" id="warunki">
            <div className="flex items-center gap-3">{m.relevance != null ? <ScoreRing value={m.relevance} /> : null}<div><RecBadge r={m.recommendation} /><p className="mt-1 text-xs text-navy-500">{m.relevance != null ? tr('Dopasowanie do projektu (0–100) – nie jest prognozą decyzji grantodawcy.', 'Project fit (0–100) – not a prediction of the funder’s decision.') : m.recommendation === 'niedostepny' ? tr('Bez oceny dopasowania – warunek obowiązkowy niespełniony.', 'No match score – a mandatory condition is not met.') : NO_DATA}</p></div></div>
            <p className="mt-3 text-sm text-navy-700">{m.summary}</p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-navy-400">{tr('Warunki obowiązkowe', 'Mandatory conditions')}</p>
            <ul className="mt-1 space-y-1.5 text-sm">{m.conditions.map((c) => { const M = COND_META[c.result]; return <li key={c.id} className="flex gap-2"><M.icon className={cn('mt-0.5 h-4 w-4 shrink-0', c.result === 'PASS' ? 'text-teal-600' : c.result === 'FAIL' ? 'text-red-600' : 'text-amber-500')} /><span><b className="text-navy">{c.label}{c.mandatory ? '' : tr(' (dodatkowo)', ' (additional)')}</b> <span className={cn('text-xs font-semibold', c.result === 'PASS' ? 'text-teal-700' : c.result === 'FAIL' ? 'text-red-700' : 'text-amber-700')}>{M.label}</span><span className="block text-navy-600">{c.detail}</span></span></li> })}</ul>
            {m.parts.length > 0 && <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium text-navy">{tr('Jak policzono dopasowanie', 'How the match was calculated')}</summary><ul className="mt-1 space-y-0.5 text-navy-600">{m.parts.map((p) => <li key={p.id}>{p.label}: {p.points}/{p.max} – {p.explanation}</li>)}</ul></details>}
            <Button className="mt-4 w-full" size="lg" onClick={start} loading={starting} disabled={!state.profile || o.status === 'CLOSED' || o.status === 'CANCELLED' || m.recommendation === 'niedostepny'}><Sparkles className="h-4 w-4" /> {existing ? tr('Kontynuuj wniosek', 'Continue application') : tr('Przygotuj wniosek', 'Prepare application')}</Button>
            <p className="mt-2 text-xs text-navy-500">{tr('Przed utworzeniem wniosku nabór jest ponownie weryfikowany. Wniosek nie jest składany automatycznie.', 'The call is re-verified before the application is created. Nothing is submitted automatically.')}</p>
          </Card>
          {capabilities?.assistant && (
            <Card className="p-5">
              <p className="font-semibold text-navy">{tr('Szczegółowa analiza warunków', 'Detailed condition analysis')}</p>
              <p className="mt-1 text-xs text-navy-500">{tr('Asystent sprawdzi warunki na podstawie dokumentów naboru i Waszego profilu.', 'The assistant checks the conditions against the call documents and your profile.')}</p>
              <Button size="sm" variant="outline" className="mt-2" loading={aiBusy} onClick={async () => { setAiBusy(true); try { setAi(await liveApi.eligibility(o.id, state.profile)) } catch { notify(tr('Analiza jest chwilowo niedostępna – powyżej masz ocenę warunków.', 'The analysis is temporarily unavailable – the condition check above still applies.'), 'warn') } finally { setAiBusy(false) } }}>{tr('Przeanalizuj nabór', 'Analyse the call')}</Button>
              {ai && <ul className="mt-3 space-y-1.5 text-sm">{ai.conditions.map((c, i) => <li key={i}><Badge tone={c.result === 'PASS' ? 'teal' : c.result === 'FAIL' ? 'red' : 'amber'}>{COND_META[c.result].label}</Badge> <b>{c.label}</b> – {c.detail}{c.quote && <span className="block text-xs text-navy-500">„{c.quote}”</span>}</li>)}{ai.missing_information.map((x) => <li key={x} className="text-navy-500">• {tr('Do ustalenia', 'To clarify')}: {x}</li>)}</ul>}
            </Card>
          )}
          <div id="asystent"><AssistantPanel request={askReq} rules={m.conditions.map((c) => ({ label: c.label, result: COND_META[c.result].label, detail: c.detail }))} context={{ page: 'nabor', opportunityId: o.id }} presets={[tr('Czy możemy aplikować?', 'Can we apply?'), tr('Czy możemy kupić narzędzia z dotacji?', 'Can we buy equipment with the grant?'), tr('Czy wymagany jest wkład własny?', 'Is co-funding required?'), tr('Jakie dokumenty musimy przygotować?', 'Which documents do we need to prepare?'), tr('Znajdź podobne możliwości finansowania', 'Find similar funding opportunities')]} /></div>
        </div>
      </div>
    </div>
  )
}
