import { fetchRates } from '@/lib/currency/fx-provider'
import { bilingual, currency, currentCountry, isEU, locale, tr } from '@/lib/edition'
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
import { effectiveProfile } from '@/lib/live/personalize'
import { CoverageNote, EligBadge, LiveStatusBadge, RecBadge, GrantAmount, fmtDate, useCapabilities } from '@/components/live/shared'
import { VOIVODESHIPS, ORG_TYPE_LABELS } from '@/lib/labels'
import { cn } from '@/lib/format'

type Mode = 'opis' | 'filtry'
const DEFAULT_FILTERS = { voivodeship: '', applicant: '', topic: '', targetGroup: '', minAmount: '', maxAmount: '', deadlineBefore: '', programmeType: '', scope: 'wszystkie', ownContribution: '', status: 'otwarte' }

const FIELD_PL: Record<string, string> = bilingual({ deadline: ['termin', 'deadline'], opening_date: ['data otwarcia', 'opening date'], status: ['status', 'status'], grant_min: ['kwota minimalna', 'minimum amount'], grant_max: ['kwota maksymalna', 'maximum amount'], eligible_applicants: ['uprawnieni wnioskodawcy', 'eligible applicants'], documents: ['dokumenty', 'documents'], required_documents: ['wymagane dokumenty', 'required documents'], own_contribution: ['wkład własny', 'co-funding'], submission_method: ['sposób składania', 'submission method'] })

/** Postęp wyszukiwania: jakie źródła są sprawdzane i ile czasu upłynęło (bez udawanych etapów). */
function SearchProgress() {
  const [sec, setSec] = useState(0)
  useEffect(() => { const t = setInterval(() => setSec((x) => x + 1), 1000); return () => clearInterval(t) }, [])
  return (
    <span className="text-sm text-navy-500" role="status" aria-live="polite">
      {isEU() ? tr('Przeszukujemy API Komisji Europejskiej i oficjalne strony grantodawców w Twoim kraju, a terminy sprawdzamy w oficjalnych dokumentach. Zwykle trwa to do minuty · ', 'We search the European Commission’s API and official funder websites in your country, and check deadlines in official documents. This usually takes up to a minute · ') : tr('Przeszukujemy oficjalne rejestry (Komisja Europejska, NIW-CRSO), wyszukiwarkę i strony organizatorów, a terminy sprawdzamy w oficjalnych dokumentach. Zwykle trwa to do minuty · ', 'We search official registers (European Commission, NIW-CRSO), the web and organisers’ websites, and check deadlines in official documents. This usually takes up to a minute · ')}<span className="tabular-nums">{sec} s</span>
    </span>
  )
}

/** Nazwa źródła dla użytkownika (bez technicznych przyrostków). */
const srcLabel = (x: string) => x.replace(/^API /, '').replace(/ \(KE\)/, tr(' – Komisja Europejska', ' – European Commission')).replace('Brave Search API', tr('wyszukiwarka internetowa', 'web search')).replace('Wyszukiwanie w sieci przez Claude API', tr('wyszukiwarka internetowa', 'web search'))

export default function LiveSearch() {
  const { state, notify, workspace, matches } = useStore()
  const profile = state.profile
  const { capabilities, offline } = useCapabilities()
  const [fx, setFx] = useState<Fx | null>(null)
  const [showWeak, setShowWeak] = useState(false)
  const [mode, setMode] = useState<Mode>('opis')
  const [query, setQuery] = useState(() => (profile ? [profile.projectProblem, profile.projectActivities, profile.fundingNeeded ? tr(`Potrzebujemy ok. ${profile.fundingNeeded} ${currency()}.`, `We need about ${profile.fundingNeeded} ${currency()}.`) : '', profile.orgType === 'grupa_nieformalna' ? tr('Jesteśmy grupą nieformalną.', 'We are an informal group.') : ''].filter(Boolean).join(' ') : ''))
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
  // edycja europejska: zamiast polskich zapytań – zapytania o źródła krajowe (po angielsku i w języku kraju)
  const eu = isEU()
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))

  useEffect(() => {
    fetchRates().then((t) => t && setFx(t))
    liveApi.list().then((r) => setStored(r.results)).catch(() => {})
    liveApi.saved().then((r) => setSaved(new Set(r.saved.map((s) => s.funding_opportunity_id)))).catch(() => {})
    liveApi.searches().then((r) => setHistory(r.searches)).catch(() => {})
  }, [])

  async function run(customQueries?: { pl?: string[]; en: string[]; national?: string[] }) {
    setBusy(true); setError(null)
    try {
      const filters: Record<string, unknown> = { ...f, ...(customQueries ? { queries: customQueries } : {}) }
      const out = await liveApi.search(mode === 'opis' ? query : [f.topic, f.targetGroup].filter(Boolean).join(' '), filters, profile)
      setRes(out)
      setQueries({ pl: (eu ? out.interpretation.queries.national ?? [] : out.interpretation.queries.pl).join('\n'), en: out.interpretation.queries.en.join('\n') })
      setStored((s) => [...out.results, ...s.filter((x) => !out.results.some((y) => y.id === x.id))])
      liveApi.searches().then((r) => setHistory(r.searches)).catch(() => {})
      // wynik jest opisany na stronie – bez dodatkowego powiadomienia, które powtarzałoby tę samą informację
    } catch (e) {
      setError(e instanceof LiveError ? e.message : tr('Nie udało się wykonać wyszukiwania.', 'The search could not be completed.'))
    } finally { setBusy(false) }
  }

  const list = useMemo(() => {
    const base = res ? res.results : stored
    // filtry „Typ wnioskodawcy” i „Województwo” pozwalają sprawdzić inny wariant niż w profilu (np. aplikowanie jako stowarzyszenie)
    const who = effectiveProfile(profile, f)
    const kind = (o: LiveOpportunity) => (o.country === 'UE' ? 'ue' : /fundacj|fundusz lokaln|stowarzysz/i.test(o.institution ?? '') ? 'prywatny' : 'publiczny')
    return rankMatches(base
      .map((o) => ({ o, m: matchLive(o, who, fx) }))
      .filter(({ o }) => !f.programmeType || kind(o) === f.programmeType)
      .filter(({ o }) => (f.status === 'otwarte' ? o.status === 'OPEN' || o.status === 'UPCOMING' : f.status === 'zweryfikowane' ? o.status !== 'UNVERIFIED' : true))
      .filter(({ o }) => !f.maxAmount || o.grant_min == null || o.currency === 'EUR' || o.grant_min <= Number(f.maxAmount))
      .filter(({ o }) => !f.minAmount || o.grant_max == null || o.currency === 'EUR' || o.grant_max >= Number(f.minAmount))
      .filter(({ o }) => !f.deadlineBefore || !o.deadline || o.deadline.slice(0, 10) <= f.deadlineBefore)
      .filter(({ o }) => f.scope === 'wszystkie' || (f.scope === 'krajowy' ? (o.country ?? 'PL') === currentCountry() : o.country === 'UE'))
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
      onVerified={(n, info) => { replace(n); notify(info.ok ? (info.changed.length ? `${tr('Zaktualizowano dane naboru', 'Call data updated')}: ${info.changed.map((c) => FIELD_PL[c] ?? tr('inne informacje', 'other information')).filter((x, i, a) => a.indexOf(x) === i).join(', ')}.` : tr('Sprawdzono w oficjalnym źródle – bez zmian.', 'Checked in the official source – no changes.')) : tr('Nie udało się teraz sprawdzić naboru w oficjalnym źródle. Spróbuj ponownie później.', 'Could not check the call in the official source right now. Try again later.'), info.ok ? 'ok' : 'warn') }} />
  )

  return (
    <div>
      <PageHeader title={tr('Znajdź finansowanie', 'Find funding')} description={tr('Opisz projekt, a znajdziemy aktualne nabory, sprawdzimy terminy w oficjalnych źródłach i ocenimy, czy możecie aplikować.', 'Describe your project and we will find current calls, check deadlines in official sources and assess whether you can apply.')} />
      <CoverageNote capabilities={capabilities} offline={offline} />

      <Card className="mb-5 p-5">
        <div className="mb-3 flex gap-1 rounded-lg bg-canvas p-1" role="tablist">
          {([['opis', Sparkles, tr('Opisz potrzebę', 'Describe your need')], ['filtry', SlidersHorizontal, tr('Filtry zaawansowane', 'Advanced filters')]] as const).map(([k, Icon, label]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={cn('flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium', mode === k ? 'bg-surface text-navy shadow-card' : 'text-navy-500')}><Icon className="h-4 w-4" /> {label}</button>
          ))}
        </div>
        {mode === 'opis' ? (
          <Textarea value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-[110px] text-base" placeholder={tr('Opisz, czego potrzebuje Twoja organizacja… np. „Potrzebujemy 30 000 zł na warsztaty edukacyjne dla młodzieży w małej miejscowości.”', 'Describe what your organisation needs… e.g. “We need €8,000 for educational workshops for young people in a small town.”')} aria-label={tr('Opisz, czego potrzebuje Twoja organizacja', 'Describe what your organisation needs')} />
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {!eu && <Field label={tr('Województwo', 'Region')}><Select value={f.voivodeship} onChange={(e) => set('voivodeship', e.target.value)}><option value="">{tr('Dowolne', 'Any')}</option>{VOIVODESHIPS.map((v) => <option key={v} value={v}>{v}</option>)}</Select></Field>}
            <Field label={tr('Typ wnioskodawcy', 'Applicant type')}><Select value={f.applicant} onChange={(e) => set('applicant', e.target.value)}><option value="">{tr('Dowolny', 'Any')}</option>{Object.entries(ORG_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></Field>
            <Field label={tr('Temat projektu', 'Project topic')}><Input value={f.topic} onChange={(e) => set('topic', e.target.value)} placeholder={tr('np. edukacja ekologiczna', 'e.g. environmental education')} /></Field>
            <Field label={tr('Grupa docelowa', 'Target group')}><Input value={f.targetGroup} onChange={(e) => set('targetGroup', e.target.value)} placeholder={tr('np. dzieci, seniorzy', 'e.g. children, older people')} /></Field>
            <Field label={tr('Rodzaj programu', 'Programme type')}><Select value={f.programmeType} onChange={(e) => set('programmeType', e.target.value)}><option value="">{tr('Dowolny', 'Any')}</option><option value="publiczny">{tr('Publiczny (krajowy)', 'Public (national)')}</option><option value="ue">{tr('Unijny', 'EU')}</option><option value="prywatny">{tr('Fundacje i firmy', 'Foundations and companies')}</option></Select></Field>
            <Field label={`${tr('Kwota min.', 'Min. amount')} (${eu ? 'EUR' : tr('zł', 'PLN')})`}><Input type="number" min={0} value={f.minAmount} onChange={(e) => set('minAmount', e.target.value)} /></Field>
            <Field label={`${tr('Kwota maks.', 'Max. amount')} (${eu ? 'EUR' : tr('zł', 'PLN')})`}><Input type="number" min={0} value={f.maxAmount} onChange={(e) => set('maxAmount', e.target.value)} /></Field>
            <Field label={tr('Termin do', 'Deadline before')}><Input type="date" value={f.deadlineBefore} onChange={(e) => set('deadlineBefore', e.target.value)} /></Field>
            <Field label={tr('Zasięg', 'Scope')}><Select value={f.scope} onChange={(e) => set('scope', e.target.value)}><option value="wszystkie">{tr('Krajowy i międzynarodowy', 'National and international')}</option><option value="krajowy">{tr('Krajowy', 'National')}</option><option value="miedzynarodowy">{tr('Międzynarodowy', 'International')}</option></Select></Field>
            <Field label={tr('Wkład własny', 'Co-funding')}><Select value={f.ownContribution} onChange={(e) => set('ownContribution', e.target.value)}><option value="">{tr('Bez znaczenia', 'Doesn’t matter')}</option><option value="brak">{tr('Tylko bez wymaganego wkładu', 'Only without required co-funding')}</option></Select></Field>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Select value={f.status} onChange={(e) => set('status', e.target.value)} className="w-56" aria-label={tr('Status naborów', 'Call status')}><option value="otwarte">{tr('Otwarte i zapowiedziane', 'Open and upcoming')}</option><option value="zweryfikowane">{tr('Wszystkie zweryfikowane', 'All verified')}</option><option value="wszystkie">{tr('Wszystkie (też zamknięte i niezweryfikowane)', 'All (including closed and unverified)')}</option></Select>
          <Button onClick={() => run()} loading={busy} disabled={offline || capabilities?.liveSearch === false}><Search className="h-4 w-4" />{tr(' Szukaj rzeczywistych naborów', ' Search real calls')}</Button>
          {busy && <SearchProgress />}
        </div>
        {error && <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      </Card>

      {res && (
        <Card className="mb-5 p-5 text-sm">
          <p className="font-semibold text-navy">{tr('Jak zrozumieliśmy Twoją potrzebę', 'How we understood your need')}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{res.interpretation.concepts.map((c) => <Badge key={c.id} tone="mint">{tr(`${c.pl} / ${c.en}`, c.en)}</Badge>)}{res.interpretation.informal && <Badge tone="violet">{tr('grupa nieformalna', 'informal group')}</Badge>}{res.interpretation.amount && <Badge tone="sand">{tr('kwota: ', 'amount: ')}{res.interpretation.amount}</Badge>}</div>
          {queries && (
            <details className="mt-3"><summary className="cursor-pointer font-medium text-teal-800">{tr('Zapytania wyszukiwania (możesz je zmienić)', 'Search queries (you can edit them)')}</summary>
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                <Field label={eu ? tr('Źródła krajowe (po jednym w wierszu)', 'National sources (one per line)') : tr('Po polsku (po jednym w wierszu)', 'In Polish (one per line)')}><Textarea value={queries.pl} onChange={(e) => setQueries({ ...queries, pl: e.target.value })} className="min-h-[90px]" /></Field>
                <Field label={tr('Po angielsku – programy UE', 'In English – EU programmes')}><Textarea value={queries.en} onChange={(e) => setQueries({ ...queries, en: e.target.value })} className="min-h-[90px]" /></Field>
              </div>
              <Button size="sm" variant="outline" className="mt-2" onClick={() => run(eu ? { national: queries.pl.split('\n').filter(Boolean), en: queries.en.split('\n').filter(Boolean) } : { pl: queries.pl.split('\n').filter(Boolean), en: queries.en.split('\n').filter(Boolean) })}>{tr('Szukaj ponownie z tymi zapytaniami', 'Search again with these queries')}</Button>
            </details>
          )}
          {unreached.length > 0 && <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900" role="status">{tr('Nie udało się połączyć z', 'Could not connect to')}: {unreached.map(srcLabel).join(', ')}. {tr('Wyniki mogą być niepełne – spróbuj ponownie za chwilę.', 'Results may be incomplete – try again shortly.')}</p>}
          {res.diagnostics.providers.length > 4
            ? <details className="mt-3 text-xs text-navy-500"><summary className="cursor-pointer">{tr('Przeszukane źródła', 'Sources searched')}: {res.diagnostics.providers.slice(0, 3).map(srcLabel).join(', ')} {tr('i', 'and')} {res.diagnostics.providers.length - 3} {tr('innych', 'more')}</summary><p className="mt-1">{res.diagnostics.providers.map(srcLabel).join(', ')}.</p></details>
            : <p className="mt-3 text-xs text-navy-500">{tr('Przeszukane źródła', 'Sources searched')}: {res.diagnostics.providers.map(srcLabel).join(', ') || tr('brak', 'none')}.</p>}
          {!!res.diagnostics.aggregators?.length && (
            <p className="mt-1 text-xs text-navy-500">{tr('Serwisy dla NGO (tylko jako wskazówki – każdy nabór sprawdzamy u grantodawcy)', 'NGO news sites (leads only – every call is checked with the funder)')}: {res.diagnostics.aggregators.map((a) => `${a.source} – ${a.found} ${tr(a.found === 1 ? 'trop' : [2, 3, 4].includes(a.found % 10) && ![12, 13, 14].includes(a.found % 100) ? 'tropy' : 'tropów', a.found === 1 ? 'lead' : 'leads')}`).join(', ')}.</p>
          )}
        </Card>
      )}

      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-navy-500">{res ? tr('Wyniki wyszukiwania', 'Search results') : tr('Nabory sprawdzone wcześniej', 'Previously checked calls')}: {good.length} {tr('pasujących', 'matching')}{weak.length ? ` · ${weak.length} ${tr('słabiej dopasowanych', 'weaker matches')}` : ''}{unavailable.length ? ` · ${unavailable.length} ${tr('niedostępnych dla projektu', 'not available for the project')}` : ''}</p>
      </div>
      {informal && good.length > 0 && <p className="mb-3 text-sm text-violet-900">{tr('Jesteście grupą nieformalną: przy każdym naborze piszemy, czy możecie aplikować bezpośrednio, przez organizację-patrona, czy potrzebna jest rejestracja.', 'You are an informal group: for each call we state whether you can apply directly, through a host organisation, or need to register.')}</p>}

      {list.length === 0 ? (
        <Card className="p-6 text-center text-sm text-navy-500">{!res ? tr('Opisz projekt i kliknij „Szukaj rzeczywistych naborów”.', 'Describe your project and click “Search real calls”.') : unreached.length ? tr('Nie udało się połączyć z częścią oficjalnych źródeł, więc nie wiemy, czy są pasujące nabory. Spróbuj ponownie za chwilę.', 'We could not reach some official sources, so we don’t know whether matching calls exist. Try again shortly.') : tr('W sprawdzonych źródłach nie ma teraz naborów spełniających kryteria. Zmień opis lub filtry – nie pokazujemy przykładowych wyników zamiast prawdziwych.', 'The sources we checked have no calls meeting the criteria right now. Change the description or filters – we never show sample results instead of real ones.')}</Card>
      ) : (
        <div className="space-y-4">
          {good.length === 0 && (
            <Card className="p-5 text-sm text-navy-600">
              <p className="font-medium text-navy">{tr('Nie znaleźliśmy otwartego naboru, który dobrze pasuje do projektu.', 'We did not find an open call that fits the project well.')}</p>
              <p className="mt-1">{tr('Wolimy to powiedzieć wprost, niż polecać nabory, do których nie możecie aplikować.', 'We would rather say so than recommend calls you cannot apply to.')}{weak.length || unavailable.length ? ` ${tr('Poniżej', 'Below')} ${[weak.length ? tr('słabsze dopasowania', 'weaker matches') : null, unavailable.length ? tr('nabory niedostępne – z wyjaśnieniem dlaczego', 'unavailable calls – with an explanation why') : null].filter(Boolean).join(tr(' oraz ', ' and '))}.` : ''}</p>
              <p className="mt-3 font-medium text-navy">{tr('Co możecie zrobić:', 'What you can do:')}</p>
              <ul className="mt-1 space-y-1">
                <li>{tr('• Zmień status na „Wszystkie”, aby zobaczyć nabory zamknięte i niezweryfikowane – mogą wrócić w kolejnej edycji.', '• Change the status to “All” to see closed and unverified calls – they may return in the next round.')}</li>
                {profile?.orgType === 'grupa_nieformalna' && !eu && <li>• {tr('Jako grupa nieformalna możecie złożyć w gminie wniosek o', 'As an informal group you can apply to your municipality for a')} <b>{tr('inicjatywę lokalną', 'local initiative')}</b> {tr('(art. 19b ustawy o pożytku) albo poszukać organizacji-patrona, która złoży wniosek z Wami.', '(art. 19b of the Polish Public Benefit Act) or look for a host organisation to apply with you.')} <Link to="/" className="text-teal-700 underline">{tr('Ścieżki ustawowe na stronie głównej', 'Statutory routes on the dashboard')}</Link></li>}
                <li>• {tr('Zapytaj', 'Ask the')} <Link to="/asystent" className="text-teal-700 underline">{tr('asystenta grantowego', 'grant assistant')}</Link>{tr(' albo zmień opis projektu i zapytania wyszukiwania.', ' or change the project description and search queries.')}</li>
              </ul>
            </Card>
          )}
          {shownGood.map(card)}
          {good.length > shownGood.length && <p className="text-sm text-navy-500">…{tr('i', 'and')} {good.length - shownGood.length} {tr('kolejnych pasujących naborów (zawęź opis lub filtry).', 'more matching calls (narrow the description or filters).')}</p>}
          {weak.length > 0 && (
            <div>
              <Button variant="ghost" size="sm" onClick={() => setShowWeak((v) => !v)}>{showWeak ? tr('Ukryj', 'Hide') : tr('Pokaż', 'Show')} {tr('słabsze dopasowania', 'weaker matches')} ({weak.length})</Button>
              {showWeak && <div className="mt-3 space-y-4">{weak.map(card)}</div>}
            </div>
          )}
          {unavailable.length > 0 && (
            <details className="rounded-xl border border-navy-100 bg-surface p-4">
              <summary className="cursor-pointer text-sm font-medium text-navy">{tr('Brak dopasowania', 'No match')} ({unavailable.length}) – {tr('nabory z niespełnionym warunkiem obowiązkowym', 'calls with an unmet mandatory condition')}</summary>
              <ul className="mt-3 divide-y divide-navy-100 text-sm">{unavailable.map(({ o, m }) => (
                <li key={o.id} className="py-2"><Link to={`/granty/${o.id}`} className="font-medium text-navy hover:text-teal-700">{o.call_name ?? o.programme_name}</Link> <LiveStatusBadge s={o.status} /><p className="text-navy-600">{m.conditions.filter((c) => c.result === 'FAIL').map((c) => `${c.label}: ${c.detail}`).join(' · ')}</p></li>
              ))}</ul>
            </details>
          )}
        </div>
      )}

      {res && <SimilarFunders concepts={res.interpretation.concepts.map((c) => c.id)} region={profile?.voivodeship || null} />}

      {!eu && <Card className="mt-6 p-5">
        <p className="flex items-center gap-2 font-semibold text-navy"><BookOpen className="h-5 w-5 text-teal-600" /> {tr('Programy opisane w bazie wiedzy', 'Programmes described in the knowledge base')}</p>
        <p className="mt-1 text-sm text-navy-500">{tr('Zasady programów (np. PROO, NOWEFIO, Erasmus+, mały grant z art. 19a) na podstawie oficjalnych dokumentów. To opis programów, nie aktualne ogłoszenia – terminy sprawdzaj w wynikach wyszukiwania.', 'Programme rules (e.g. PROO, NOWEFIO, Erasmus+, the art. 19a small grant) based on official documents. These describe programmes, not current calls – check deadlines in the search results.')}</p>
        {/* kolejność i ocena według profilu organizacji: najpierw programy, do których możecie aplikować i które pasują tematycznie */}
        <ul className="mt-3 grid gap-2 md:grid-cols-2">{KB_OPPORTUNITIES.filter((o) => o.status !== 'zamkniety').map((o) => ({ o, m: matches[o.id] })).sort((a, b) => (a.m ? (a.m.eligibility === 'niespelnione' ? 1 : 0) : 0) - (b.m ? (b.m.eligibility === 'niespelnione' ? 1 : 0) : 0) || (b.m?.score ?? 0) - (a.m?.score ?? 0)).map(({ o, m }) => <li key={o.id} className="flex flex-wrap items-center gap-2"><Link to={`/finansowanie/${o.id}`} className="text-sm font-medium text-teal-800 hover:underline">{o.name}</Link>{m && <EligibilityBadge value={m.eligibility} />}</li>)}</ul>
      </Card>}
      {workspace === 'sample' && (
        <Card className="mt-4 border-dashed p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><FlaskConical className="h-5 w-5 text-amber-600" />{tr(' Przykładowe nabory (fikcyjne)', ' Sample calls (fictional)')}</p>
          <p className="mt-1 text-sm text-navy-500">{tr('Widoczne tylko w przykładowym projekcie – pokazują, jak działa dopasowanie. Nie są prawdziwymi naborami.', 'Visible only in the sample project – they show how matching works. They are not real calls.')}</p>
          <Link to="/przyklady/nabory"><Button size="sm" variant="outline" className="mt-2">{tr('Zobacz przykładowe nabory', 'See sample calls')}</Button></Link>
        </Card>
      )}

      {history.length > 0 && (
        <Card className="mt-6 p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><History className="h-5 w-5 text-teal-600" />{tr(' Zapisane wyszukiwania', ' Saved searches')}</p>
          <ul className="mt-2 divide-y divide-navy-100 text-sm">{history.slice(0, 6).map((h) => <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="min-w-0 flex-1 truncate text-navy-700">{h.search_query || tr('(filtry)', '(filters)')}</span><span className="text-xs text-navy-400">{new Date(h.search_timestamp).toLocaleString(locale())} · {h.discovered_opportunity_ids.length} {tr('wyników', 'results')}</span><Button size="sm" variant="ghost" onClick={() => { setQuery(h.search_query); setMode('opis') }}>{tr('Użyj', 'Use')}</Button></li>)}</ul>
        </Card>
      )}

      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 glass border-t border-navy-100/70 pb-[env(safe-area-inset-bottom)] lg:left-64">
          <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-10">
            <Columns3 className="h-5 w-5 text-teal-600" /><span className="flex-1 text-sm text-navy">{tr('Do porównania', 'To compare')}: <b>{compare.length}</b> / 3</span>
            <Button variant="ghost" size="sm" onClick={() => setCompare([])}><X className="h-4 w-4" />{tr(' Wyczyść', ' Clear')}</Button>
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
    [tr('Ocena', 'Rating'), ({ m }) => <RecBadge r={m.recommendation} />],
    ['Status', ({ o }) => <LiveStatusBadge s={o.status} />], [tr('Instytucja', 'Institution'), ({ o }) => o.institution ?? '—'], [tr('Kwota', 'Amount'), ({ o, m }) => <GrantAmount o={o} target={m.financial.needCurrency} />], [tr('Termin', 'Deadline'), ({ o }) => fmtDate(o.deadline)],
    [tr('Wnioskodawcy', 'Applicants'), ({ o }) => (o.eligible_applicants ?? []).join(', ') || tr('brak danych', 'no data')], [tr('Grupy nieformalne', 'Informal groups'), ({ o, m }) => INFORMAL_LABELS[m.informalPath === 'nie_dotyczy' ? (o.informal_groups?.mode ?? 'unknown') : m.informalPath]],
    [tr('Kwalifikowalność', 'Eligibility'), ({ m }) => <EligBadge r={m.eligibility} prefix={tr('Wynik', 'Result')} />], [tr('Dopasowanie do projektu', 'Project fit'), ({ m }) => (m.relevance != null ? `${m.relevance}/100` : '—')], [tr('Wkład własny', 'Co-funding'), ({ o }) => o.own_contribution ?? tr('brak danych', 'no data')], [tr('Sposób składania', 'Submission method'), ({ o }) => o.submission_method ?? tr('brak danych', 'no data')],
  ]
  return (
    <>
      <Button size="sm" disabled={items.length < 2} onClick={() => setOpen(true)}>{tr('Porównaj', 'Compare')}</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={tr('Porównanie naborów', 'Call comparison')} wide>
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
          <thead><tr><th className="w-36" />{items.map(({ o }) => <th key={o.id} className="px-2 py-1 text-left align-top"><Link to={`/granty/${o.id}`} className="font-semibold text-navy hover:text-teal-700">{o.call_name ?? o.programme_name}</Link></th>)}</tr></thead>
          <tbody className="divide-y divide-navy-100">{rows.map(([label, f]) => <tr key={label}><td className="py-2 pr-2 text-xs font-medium uppercase tracking-wide text-navy-400">{label}</td>{items.map((x) => <td key={x.o.id} className="px-2 py-2 align-top text-navy-700">{f(x)}</td>)}</tr>)}</tbody>
        </table></div>
        <p className="mt-3 text-xs text-navy-500">{tr('Statusy', 'Statuses')}: {Object.values(STATUS_LABELS).join(' / ')}. {tr('Dopasowanie do projektu opisuje zgodność z naborem – nie jest prognozą decyzji grantodawcy.', 'Project fit describes how well the project matches the call – it is not a prediction of the funder’s decision.')}</p>
      </Modal>
    </>
  )
}
