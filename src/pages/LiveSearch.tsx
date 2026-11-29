import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Columns3, History, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { liveApi, LiveError } from '@/lib/live/api'
import type { LiveOpportunity, SearchResponse } from '@/lib/live/types'
import { INFORMAL_LABELS, STATUS_LABELS } from '@/lib/live/types'
import { matchLive, rankMatches, type Fx } from '@/lib/live/matching'
import { KB_OPPORTUNITIES } from '@/data/opportunities'
import { BookOpen, FlaskConical } from 'lucide-react'
import { GrantCard } from '@/components/live/GrantCard'
import { EligibilityBadge } from '@/components/domain'
import { SimilarFunders } from '@/components/live/SimilarFunders'
import { CoverageNote, EligBadge, LiveStatusBadge, RecBadge, fmtAmount, fmtDate, useCapabilities } from '@/components/live/shared'
import { VOIVODESHIPS, ORG_TYPE_LABELS } from '@/lib/labels'
import { cn } from '@/lib/format'

type Mode = 'opis' | 'filtry'
const DEFAULT_FILTERS = { voivodeship: '', applicant: '', topic: '', targetGroup: '', minAmount: '', maxAmount: '', deadlineBefore: '', programmeType: '', scope: 'wszystkie', ownContribution: '', status: 'otwarte' }

const FIELD_PL: Record<string, string> = { deadline: 'termin', opening_date: 'data otwarcia', status: 'status', grant_min: 'kwota minimalna', grant_max: 'kwota maksymalna', eligible_applicants: 'uprawnieni wnioskodawcy', documents: 'dokumenty', required_documents: 'wymagane dokumenty', own_contribution: 'wkład własny', submission_method: 'sposób składania' }

/** Postęp wyszukiwania: jakie źródła są sprawdzane i ile czasu upłynęło (bez udawanych etapów). */
function SearchProgress() {
  const [sec, setSec] = useState(0)
  useEffect(() => { const t = setInterval(() => setSec((x) => x + 1), 1000); return () => clearInterval(t) }, [])
  return (
    <span className="text-sm text-navy-500" role="status" aria-live="polite">
      Przeszukujemy oficjalne rejestry (Komisja Europejska, NIW-CRSO), wyszukiwarkę i strony organizatorów, a terminy sprawdzamy w oficjalnych dokumentach. Zwykle trwa to do minuty · <span className="tabular-nums">{sec} s</span>
    </span>
  )
}

/** Nazwa źródła dla użytkownika (bez technicznych przyrostków). */
const srcLabel = (x: string) => x.replace(/^API /, '').replace(/ \(KE\)/, ' – Komisja Europejska').replace('Brave Search API', 'wyszukiwarka internetowa')

export default function LiveSearch() {
  const { state, notify, workspace, matches } = useStore()
  const profile = state.profile
  const { capabilities, offline } = useCapabilities()
  const [fx, setFx] = useState<Fx | null>(null)
  const [showWeak, setShowWeak] = useState(false)
  const [mode, setMode] = useState<Mode>('opis')
  const [query, setQuery] = useState(() => (profile ? [profile.projectProblem, profile.projectActivities, profile.fundingNeeded ? `Potrzebujemy ok. ${profile.fundingNeeded} zł.` : '', profile.orgType === 'grupa_nieformalna' ? 'Jesteśmy grupą nieformalną.' : ''].filter(Boolean).join(' ') : ''))
  const [f, setF] = useState({ ...DEFAULT_FILTERS, voivodeship: profile?.voivodeship ?? '', applicant: profile?.orgType ?? '' })
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<SearchResponse | null>(null)
  // źródła, z którymi nie udało się połączyć (a nie te wyłączone w konfiguracji)
  const unreached = (res?.diagnostics.unavailable ?? []).filter((u) => u.connection).map((u) => u.provider)
  const [error, setError] = useState<string | null>(null)
  const [stored, setStored] = useState<LiveOpportunity[]>([])
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [compare, setCompare] = useState<string[]>([])
  const [history, setHistory] = useState<{ id: string; search_query: string; search_timestamp: string; discovered_opportunity_ids: string[] }[]>([])
  const [queries, setQueries] = useState<{ pl: string; en: string } | null>(null)
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))

  useEffect(() => {
    fetch(`${((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')}/fx/eur`).then((r) => r.json()).then((j) => j.rate && setFx(j)).catch(() => {})
    liveApi.list().then((r) => setStored(r.results)).catch(() => {})
    liveApi.saved().then((r) => setSaved(new Set(r.saved.map((s) => s.funding_opportunity_id)))).catch(() => {})
    liveApi.searches().then((r) => setHistory(r.searches)).catch(() => {})
  }, [])

  async function run(customQueries?: { pl: string[]; en: string[] }) {
    setBusy(true); setError(null)
    try {
      const filters: Record<string, unknown> = { ...f, ...(customQueries ? { queries: customQueries } : {}) }
      const out = await liveApi.search(mode === 'opis' ? query : [f.topic, f.targetGroup].filter(Boolean).join(' '), filters, profile)
      setRes(out)
      setQueries({ pl: out.interpretation.queries.pl.join('\n'), en: out.interpretation.queries.en.join('\n') })
      setStored((s) => [...out.results, ...s.filter((x) => !out.results.some((y) => y.id === x.id))])
      liveApi.searches().then((r) => setHistory(r.searches)).catch(() => {})
      // wynik jest opisany na stronie – bez dodatkowego powiadomienia, które powtarzałoby tę samą informację
    } catch (e) {
      setError(e instanceof LiveError ? e.message : 'Nie udało się wykonać wyszukiwania.')
    } finally { setBusy(false) }
  }

  const list = useMemo(() => {
    const base = res ? res.results : stored
    // filtry „Typ wnioskodawcy” i „Województwo” pozwalają sprawdzić inny wariant niż w profilu (np. aplikowanie jako stowarzyszenie)
    const who = profile ? { ...profile, orgType: (f.applicant || profile.orgType) as typeof profile.orgType, voivodeship: (f.voivodeship || profile.voivodeship) as typeof profile.voivodeship } : null
    const kind = (o: LiveOpportunity) => (o.country === 'UE' ? 'ue' : /fundacj|fundusz lokaln|stowarzysz/i.test(o.institution ?? '') ? 'prywatny' : 'publiczny')
    return rankMatches(base
      .map((o) => ({ o, m: matchLive(o, who, fx) }))
      .filter(({ o }) => !f.programmeType || kind(o) === f.programmeType)
      .filter(({ o }) => (f.status === 'otwarte' ? o.status === 'OPEN' || o.status === 'UPCOMING' : f.status === 'zweryfikowane' ? o.status !== 'UNVERIFIED' : true))
      .filter(({ o }) => !f.maxAmount || o.grant_min == null || o.currency === 'EUR' || o.grant_min <= Number(f.maxAmount))
      .filter(({ o }) => !f.minAmount || o.grant_max == null || o.currency === 'EUR' || o.grant_max >= Number(f.minAmount))
      .filter(({ o }) => !f.deadlineBefore || !o.deadline || o.deadline.slice(0, 10) <= f.deadlineBefore)
      .filter(({ o }) => f.scope === 'wszystkie' || (f.scope === 'krajowy' ? o.country === 'PL' : o.country === 'UE'))
      .filter(({ o }) => !f.ownContribution || (f.ownContribution === 'brak' ? /nie jest wymagany/.test(o.own_contribution ?? '') : true))
    )
  }, [res, stored, profile, f, fx])

  const informal = profile?.orgType === 'grupa_nieformalna'
  const good = list.filter((x) => ['bardzo_dobry', 'polecany', 'do_sprawdzenia'].includes(x.m.recommendation))
  const weak = list.filter((x) => x.m.recommendation === 'slabe' || x.m.recommendation === 'brak_danych')
  const unavailable = list.filter((x) => x.m.recommendation === 'niedostepny')
  const shownGood = good.slice(0, 8)
  const toggleSave = async (id: string) => {
    try { if (saved.has(id)) { await liveApi.unsave(id); saved.delete(id) } else { await liveApi.save(id); saved.add(id) } setSaved(new Set(saved)) } catch (e) { notify((e as Error).message, 'warn') }
  }
  const replace = (o: LiveOpportunity) => { setRes((r) => (r ? { ...r, results: r.results.map((x) => (x.id === o.id ? o : x)) } : r)); setStored((s) => s.map((x) => (x.id === o.id ? o : x))) }
  const cmp = list.filter(({ o }) => compare.includes(o.id))

  const card = ({ o, m }: (typeof list)[number]) => (
    <GrantCard key={o.id} o={o} m={m} saved={saved.has(o.id)} onSave={() => toggleSave(o.id)} compare={compare.includes(o.id)} onCompare={() => setCompare((c) => (c.includes(o.id) ? c.filter((x) => x !== o.id) : [...c, o.id].slice(-3)))}
      onVerified={(n, info) => { replace(n); notify(info.ok ? (info.changed.length ? `Zaktualizowano dane naboru: ${info.changed.map((c) => FIELD_PL[c] ?? 'inne informacje').filter((x, i, a) => a.indexOf(x) === i).join(', ')}.` : 'Sprawdzono w oficjalnym źródle – bez zmian.') : 'Nie udało się teraz sprawdzić naboru w oficjalnym źródle. Spróbuj ponownie później.', info.ok ? 'ok' : 'warn') }} />
  )

  return (
    <div>
      <PageHeader title="Znajdź finansowanie" description="Opisz projekt, a znajdziemy aktualne nabory, sprawdzimy terminy w oficjalnych źródłach i ocenimy, czy możecie aplikować." />
      <CoverageNote capabilities={capabilities} offline={offline} />

      <Card className="mb-5 p-5">
        <div className="mb-3 flex gap-1 rounded-lg bg-canvas p-1" role="tablist">
          {([['opis', Sparkles, 'Opisz potrzebę'], ['filtry', SlidersHorizontal, 'Filtry zaawansowane']] as const).map(([k, Icon, label]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={cn('flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium', mode === k ? 'bg-surface text-navy shadow-card' : 'text-navy-500')}><Icon className="h-4 w-4" /> {label}</button>
          ))}
        </div>
        {mode === 'opis' ? (
          <Textarea value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-[110px] text-base" placeholder="Opisz, czego potrzebuje Twoja organizacja… np. „Potrzebujemy 30 000 zł na warsztaty edukacyjne dla młodzieży w małej miejscowości.”" aria-label="Opisz, czego potrzebuje Twoja organizacja" />
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Województwo"><Select value={f.voivodeship} onChange={(e) => set('voivodeship', e.target.value)}><option value="">Dowolne</option>{VOIVODESHIPS.map((v) => <option key={v} value={v}>{v}</option>)}</Select></Field>
            <Field label="Typ wnioskodawcy"><Select value={f.applicant} onChange={(e) => set('applicant', e.target.value)}><option value="">Dowolny</option>{Object.entries(ORG_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            <Field label="Temat projektu"><Input value={f.topic} onChange={(e) => set('topic', e.target.value)} placeholder="np. edukacja ekologiczna" /></Field>
            <Field label="Grupa docelowa"><Input value={f.targetGroup} onChange={(e) => set('targetGroup', e.target.value)} placeholder="np. dzieci, seniorzy" /></Field>
            <Field label="Rodzaj programu"><Select value={f.programmeType} onChange={(e) => set('programmeType', e.target.value)}><option value="">Dowolny</option><option value="publiczny">Publiczny (krajowy)</option><option value="ue">Unijny</option><option value="prywatny">Fundacje i firmy</option></Select></Field>
            <Field label="Kwota min. (zł)"><Input type="number" min={0} value={f.minAmount} onChange={(e) => set('minAmount', e.target.value)} /></Field>
            <Field label="Kwota maks. (zł)"><Input type="number" min={0} value={f.maxAmount} onChange={(e) => set('maxAmount', e.target.value)} /></Field>
            <Field label="Termin do"><Input type="date" value={f.deadlineBefore} onChange={(e) => set('deadlineBefore', e.target.value)} /></Field>
            <Field label="Zasięg"><Select value={f.scope} onChange={(e) => set('scope', e.target.value)}><option value="wszystkie">Krajowy i międzynarodowy</option><option value="krajowy">Krajowy</option><option value="miedzynarodowy">Międzynarodowy</option></Select></Field>
            <Field label="Wkład własny"><Select value={f.ownContribution} onChange={(e) => set('ownContribution', e.target.value)}><option value="">Bez znaczenia</option><option value="brak">Tylko bez wymaganego wkładu</option></Select></Field>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Select value={f.status} onChange={(e) => set('status', e.target.value)} className="w-56" aria-label="Status naborów"><option value="otwarte">Otwarte i zapowiedziane</option><option value="zweryfikowane">Wszystkie zweryfikowane</option><option value="wszystkie">Wszystkie (też zamknięte i niezweryfikowane)</option></Select>
          <Button onClick={() => run()} loading={busy} disabled={offline || capabilities?.liveSearch === false}><Search className="h-4 w-4" /> Szukaj rzeczywistych naborów</Button>
          {busy && <SearchProgress />}
        </div>
        {error && <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      </Card>

      {res && (
        <Card className="mb-5 p-5 text-sm">
          <p className="font-semibold text-navy">Jak zrozumieliśmy Twoją potrzebę</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{res.interpretation.concepts.map((c) => <Badge key={c.id} tone="mint">{c.pl} / {c.en}</Badge>)}{res.interpretation.informal && <Badge tone="violet">grupa nieformalna</Badge>}{res.interpretation.amount && <Badge tone="sand">kwota: {res.interpretation.amount}</Badge>}</div>
          {queries && (
            <details className="mt-3"><summary className="cursor-pointer font-medium text-teal-800">Zapytania wyszukiwania (możesz je zmienić)</summary>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                <Field label="Po polsku (po jednym w wierszu)"><Textarea value={queries.pl} onChange={(e) => setQueries({ ...queries, pl: e.target.value })} className="min-h-[90px]" /></Field>
                <Field label="Po angielsku – programy UE"><Textarea value={queries.en} onChange={(e) => setQueries({ ...queries, en: e.target.value })} className="min-h-[90px]" /></Field>
              </div>
              <Button size="sm" variant="outline" className="mt-2" onClick={() => run({ pl: queries.pl.split('\n').filter(Boolean), en: queries.en.split('\n').filter(Boolean) })}>Szukaj ponownie z tymi zapytaniami</Button>
            </details>
          )}
          {unreached.length > 0 && <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900" role="status">Nie udało się połączyć z: {unreached.map(srcLabel).join(', ')}. Wyniki mogą być niepełne – spróbuj ponownie za chwilę.</p>}
          {res.diagnostics.providers.length > 4
            ? <details className="mt-3 text-xs text-navy-500"><summary className="cursor-pointer">Przeszukane źródła: {res.diagnostics.providers.slice(0, 3).map(srcLabel).join(', ')} i {res.diagnostics.providers.length - 3} innych</summary><p className="mt-1">{res.diagnostics.providers.map(srcLabel).join(', ')}.</p></details>
            : <p className="mt-3 text-xs text-navy-500">Przeszukane źródła: {res.diagnostics.providers.map(srcLabel).join(', ') || 'brak'}.</p>}
          {!!res.diagnostics.aggregators?.length && (
            <p className="mt-1 text-xs text-navy-500">Serwisy dla NGO (tylko jako wskazówki – każdy nabór sprawdzamy u grantodawcy): {res.diagnostics.aggregators.map((a) => `${a.source} – ${a.found} ${a.found === 1 ? 'trop' : [2, 3, 4].includes(a.found % 10) && ![12, 13, 14].includes(a.found % 100) ? 'tropy' : 'tropów'}`).join(', ')}.</p>
          )}
        </Card>
      )}

      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-navy-500">{res ? 'Wyniki wyszukiwania' : 'Nabory sprawdzone wcześniej'}: {good.length} pasujących{weak.length ? ` · ${weak.length} słabiej dopasowanych` : ''}{unavailable.length ? ` · ${unavailable.length} niedostępnych dla projektu` : ''}</p>
      </div>
      {informal && good.length > 0 && <p className="mb-3 text-sm text-violet-900">Jesteście grupą nieformalną: przy każdym naborze piszemy, czy możecie aplikować bezpośrednio, przez organizację-patrona, czy potrzebna jest rejestracja.</p>}

      {list.length === 0 ? (
        <Card className="p-6 text-center text-sm text-navy-500">{!res ? 'Opisz projekt i kliknij „Szukaj rzeczywistych naborów”.' : unreached.length ? 'Nie udało się połączyć z częścią oficjalnych źródeł, więc nie wiemy, czy są pasujące nabory. Spróbuj ponownie za chwilę.' : 'W sprawdzonych źródłach nie ma teraz naborów spełniających kryteria. Zmień opis lub filtry – nie pokazujemy przykładowych wyników zamiast prawdziwych.'}</Card>
      ) : (
        <div className="space-y-4">
          {good.length === 0 && (
            <Card className="p-5 text-sm text-navy-600">
              <p className="font-medium text-navy">Nie znaleźliśmy otwartego naboru, który dobrze pasuje do projektu.</p>
              <p className="mt-1">Wolimy to powiedzieć wprost, niż polecać nabory, do których nie możecie aplikować.{weak.length || unavailable.length ? ` Poniżej ${[weak.length ? 'słabsze dopasowania' : null, unavailable.length ? 'nabory niedostępne – z wyjaśnieniem dlaczego' : null].filter(Boolean).join(' oraz ')}.` : ''}</p>
              <p className="mt-3 font-medium text-navy">Co możecie zrobić:</p>
              <ul className="mt-1 space-y-1">
                <li>• Zmień status na „Wszystkie”, aby zobaczyć nabory zamknięte i niezweryfikowane – mogą wrócić w kolejnej edycji.</li>
                {profile?.orgType === 'grupa_nieformalna' && <li>• Jako grupa nieformalna możecie złożyć w gminie wniosek o <b>inicjatywę lokalną</b> (art. 19b ustawy o pożytku) albo poszukać organizacji-patrona, która złoży wniosek z Wami. <Link to="/" className="text-teal-700 underline">Ścieżki ustawowe na stronie głównej</Link></li>}
                <li>• Zapytaj <Link to="/asystent" className="text-teal-700 underline">asystenta grantowego</Link> albo zmień opis projektu i zapytania wyszukiwania.</li>
              </ul>
            </Card>
          )}
          {shownGood.map(card)}
          {good.length > shownGood.length && <p className="text-sm text-navy-500">…i {good.length - shownGood.length} kolejnych pasujących naborów (zawęź opis lub filtry).</p>}
          {weak.length > 0 && (
            <div>
              <Button variant="ghost" size="sm" onClick={() => setShowWeak((v) => !v)}>{showWeak ? 'Ukryj' : 'Pokaż'} słabsze dopasowania ({weak.length})</Button>
              {showWeak && <div className="mt-3 space-y-4">{weak.map(card)}</div>}
            </div>
          )}
          {unavailable.length > 0 && (
            <details className="rounded-xl border border-navy-100 bg-surface p-4">
              <summary className="cursor-pointer text-sm font-medium text-navy">Brak dopasowania ({unavailable.length}) – nabory z niespełnionym warunkiem obowiązkowym</summary>
              <ul className="mt-3 divide-y divide-navy-100 text-sm">{unavailable.map(({ o, m }) => (
                <li key={o.id} className="py-2"><Link to={`/granty/${o.id}`} className="font-medium text-navy hover:text-teal-700">{o.call_name ?? o.programme_name}</Link> <LiveStatusBadge s={o.status} /><p className="text-navy-600">{m.conditions.filter((c) => c.result === 'FAIL').map((c) => `${c.label}: ${c.detail}`).join(' · ')}</p></li>
              ))}</ul>
            </details>
          )}
        </div>
      )}

      {res && <SimilarFunders concepts={res.interpretation.concepts.map((c) => c.id)} region={profile?.voivodeship || null} />}

      <Card className="mt-6 p-5">
        <p className="flex items-center gap-2 font-semibold text-navy"><BookOpen className="h-5 w-5 text-teal-600" /> Programy opisane w bazie wiedzy</p>
        <p className="mt-1 text-sm text-navy-500">Zasady programów (np. PROO, NOWEFIO, Erasmus+, mały grant z art. 19a) na podstawie oficjalnych dokumentów. To opis programów, nie aktualne ogłoszenia – terminy sprawdzaj w wynikach wyszukiwania.</p>
        {/* kolejność i ocena według profilu organizacji: najpierw programy, do których możecie aplikować i które pasują tematycznie */}
        <ul className="mt-3 grid gap-2 md:grid-cols-2">{KB_OPPORTUNITIES.filter((o) => o.status !== 'zamkniety').map((o) => ({ o, m: matches[o.id] })).sort((a, b) => (a.m ? (a.m.eligibility === 'niespelnione' ? 1 : 0) : 0) - (b.m ? (b.m.eligibility === 'niespelnione' ? 1 : 0) : 0) || (b.m?.score ?? 0) - (a.m?.score ?? 0)).map(({ o, m }) => <li key={o.id} className="flex flex-wrap items-center gap-2"><Link to={`/finansowanie/${o.id}`} className="text-sm font-medium text-teal-800 hover:underline">{o.name}</Link>{m && <EligibilityBadge value={m.eligibility} />}</li>)}</ul>
      </Card>
      {workspace === 'sample' && (
        <Card className="mt-4 border-dashed p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><FlaskConical className="h-5 w-5 text-amber-600" /> Przykładowe nabory (fikcyjne)</p>
          <p className="mt-1 text-sm text-navy-500">Widoczne tylko w przykładowym projekcie – pokazują, jak działa dopasowanie. Nie są prawdziwymi naborami.</p>
          <Link to="/przyklady/nabory"><Button size="sm" variant="outline" className="mt-2">Zobacz przykładowe nabory</Button></Link>
        </Card>
      )}

      {history.length > 0 && (
        <Card className="mt-6 p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><History className="h-5 w-5 text-teal-600" /> Zapisane wyszukiwania</p>
          <ul className="mt-2 divide-y divide-navy-100 text-sm">{history.slice(0, 6).map((h) => <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="min-w-0 flex-1 truncate text-navy-700">{h.search_query || '(filtry)'}</span><span className="text-xs text-navy-400">{new Date(h.search_timestamp).toLocaleString('pl-PL')} · {h.discovered_opportunity_ids.length} wyników</span><Button size="sm" variant="ghost" onClick={() => { setQuery(h.search_query); setMode('opis') }}>Użyj</Button></li>)}</ul>
        </Card>
      )}

      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 glass border-t border-navy-100/70 pb-[env(safe-area-inset-bottom)] lg:left-64">
          <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <Columns3 className="h-5 w-5 text-teal-600" /><span className="flex-1 text-sm text-navy">Do porównania: <b>{compare.length}</b> / 3</span>
            <Button variant="ghost" size="sm" onClick={() => setCompare([])}><X className="h-4 w-4" /> Wyczyść</Button>
            <CompareButton items={cmp} />
          </div>
        </div>
      )}
    </div>
  )
}

function CompareButton({ items }: { items: { o: LiveOpportunity; m: ReturnType<typeof matchLive> }[] }) {
  const [open, setOpen] = useState(false)
  const rows: [string, (x: (typeof items)[number]) => React.ReactNode][] = [
    ['Ocena', ({ m }) => <RecBadge r={m.recommendation} />],
    ['Status', ({ o }) => <LiveStatusBadge s={o.status} />], ['Instytucja', ({ o }) => o.institution ?? '—'], ['Kwota', ({ o }) => fmtAmount(o)], ['Termin', ({ o }) => fmtDate(o.deadline)],
    ['Wnioskodawcy', ({ o }) => (o.eligible_applicants ?? []).join(', ') || 'brak danych'], ['Grupy nieformalne', ({ o, m }) => INFORMAL_LABELS[m.informalPath === 'nie_dotyczy' ? (o.informal_groups?.mode ?? 'unknown') : m.informalPath]],
    ['Kwalifikowalność', ({ m }) => <EligBadge r={m.eligibility} prefix="Wynik" />], ['Dopasowanie do projektu', ({ m }) => (m.relevance != null ? `${m.relevance}/100` : '—')], ['Wkład własny', ({ o }) => o.own_contribution ?? 'brak danych'], ['Sposób składania', ({ o }) => o.submission_method ?? 'brak danych'],
  ]
  return (
    <>
      <Button size="sm" disabled={items.length < 2} onClick={() => setOpen(true)}>Porównaj</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Porównanie naborów" wide>
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
          <thead><tr><th className="w-36" />{items.map(({ o }) => <th key={o.id} className="px-2 py-1 text-left align-top"><Link to={`/granty/${o.id}`} className="font-semibold text-navy hover:text-teal-700">{o.call_name ?? o.programme_name}</Link></th>)}</tr></thead>
          <tbody className="divide-y divide-navy-100">{rows.map(([label, f]) => <tr key={label}><td className="py-2 pr-2 text-xs font-medium uppercase tracking-wide text-navy-400">{label}</td>{items.map((x) => <td key={x.o.id} className="px-2 py-2 align-top text-navy-700">{f(x)}</td>)}</tr>)}</tbody>
        </table></div>
        <p className="mt-3 text-xs text-navy-500">Statusy: {Object.values(STATUS_LABELS).join(' / ')}. Dopasowanie do projektu opisuje zgodność z naborem – nie jest prognozą decyzji grantodawcy.</p>
      </Modal>
    </>
  )
}
