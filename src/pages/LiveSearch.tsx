import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Columns3, History, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { liveApi, LiveError } from '@/lib/live/api'
import type { LiveOpportunity, SearchResponse } from '@/lib/live/types'
import { INFORMAL_LABELS, STATUS_LABELS } from '@/lib/live/types'
import { matchLive } from '@/lib/live/matching'
import { GrantCard } from '@/components/live/GrantCard'
import { EligBadge, IntegrationBanner, LiveStatusBadge, fmtAmount, fmtDate, useIntegrations } from '@/components/live/shared'
import { VOIVODESHIPS, ORG_TYPE_LABELS } from '@/lib/labels'
import { cn } from '@/lib/format'

type Mode = 'opis' | 'filtry'
const DEFAULT_FILTERS = { country: 'PL', voivodeship: '', applicant: '', topic: '', targetGroup: '', minAmount: '', maxAmount: '', deadlineBefore: '', programmeType: '', scope: 'wszystkie', ownContribution: '', status: 'otwarte' }

export default function LiveSearch() {
  const { state, notify } = useStore()
  const profile = state.profile
  const { integrations, error: intError } = useIntegrations()
  const [mode, setMode] = useState<Mode>('opis')
  const [query, setQuery] = useState(() => (profile ? [profile.projectProblem, profile.projectActivities, profile.fundingNeeded ? `Potrzebujemy ok. ${profile.fundingNeeded} zł.` : '', profile.orgType === 'grupa_nieformalna' ? 'Jesteśmy grupą nieformalną.' : ''].filter(Boolean).join(' ') : ''))
  const [f, setF] = useState({ ...DEFAULT_FILTERS, voivodeship: profile?.voivodeship ?? '', applicant: profile?.orgType ?? '' })
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<SearchResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [stored, setStored] = useState<LiveOpportunity[]>([])
  const [saved, setSaved] = useState<Set<string>>(new Set())
  const [compare, setCompare] = useState<string[]>([])
  const [history, setHistory] = useState<{ id: string; search_query: string; search_timestamp: string; discovered_opportunity_ids: string[] }[]>([])
  const [queries, setQueries] = useState<{ pl: string; en: string } | null>(null)
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }))

  useEffect(() => {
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
      notify(`Znaleziono ${out.results.length} naborów w źródłach: ${out.diagnostics.providers.join(', ') || '—'}`, out.results.length ? 'ok' : 'info')
    } catch (e) {
      setError(e instanceof LiveError ? e.message : 'Nie udało się wykonać wyszukiwania.')
    } finally { setBusy(false) }
  }

  const list = useMemo(() => {
    const base = res ? res.results : stored
    return base
      .map((o) => ({ o, m: matchLive(o, profile) }))
      .filter(({ o }) => (f.status === 'otwarte' ? o.status === 'OPEN' || o.status === 'UPCOMING' : f.status === 'zweryfikowane' ? o.status !== 'UNVERIFIED' : true))
      .filter(({ o }) => !f.maxAmount || o.grant_min == null || o.currency === 'EUR' || o.grant_min <= Number(f.maxAmount))
      .filter(({ o }) => !f.minAmount || o.grant_max == null || o.currency === 'EUR' || o.grant_max >= Number(f.minAmount))
      .filter(({ o }) => !f.deadlineBefore || !o.deadline || o.deadline.slice(0, 10) <= f.deadlineBefore)
      .filter(({ o }) => f.scope === 'wszystkie' || (f.scope === 'krajowy' ? o.country === 'PL' : o.country === 'UE'))
      .filter(({ o }) => !f.ownContribution || (f.ownContribution === 'brak' ? /nie jest wymagany/.test(o.own_contribution ?? '') : true))
      .sort((a, b) => (a.m.eligibility === 'FAIL' ? 1 : 0) - (b.m.eligibility === 'FAIL' ? 1 : 0) || b.m.relevance - a.m.relevance)
  }, [res, stored, profile, f])

  const informal = profile?.orgType === 'grupa_nieformalna'
  const groups = informal ? (['direct', 'with_partner', 'unknown', 'registered_only', 'other_entity'] as const).map((k) => ({ k, items: list.filter((x) => x.m.informalPath === k) })) : null
  const toggleSave = async (id: string) => {
    try { if (saved.has(id)) { await liveApi.unsave(id); saved.delete(id) } else { await liveApi.save(id); saved.add(id) } setSaved(new Set(saved)) } catch (e) { notify((e as Error).message, 'warn') }
  }
  const replace = (o: LiveOpportunity) => { setRes((r) => (r ? { ...r, results: r.results.map((x) => (x.id === o.id ? o : x)) } : r)); setStored((s) => s.map((x) => (x.id === o.id ? o : x))) }
  const cmp = list.filter(({ o }) => compare.includes(o.id))

  const card = ({ o, m }: (typeof list)[number]) => (
    <GrantCard key={o.id} o={o} m={m} saved={saved.has(o.id)} onSave={() => toggleSave(o.id)} compare={compare.includes(o.id)} onCompare={() => setCompare((c) => (c.includes(o.id) ? c.filter((x) => x !== o.id) : [...c, o.id].slice(-3)))}
      onVerified={(n, info) => { replace(n); notify(info.ok ? (info.changed.length ? `Zaktualizowano: ${info.changed.join(', ')}` : 'Zweryfikowano – bez zmian') : `Nie udało się odświeżyć: ${info.error}`, info.ok ? 'ok' : 'warn') }} />
  )

  return (
    <div>
      <PageHeader title="Znajdź aktualne granty" description="Wyszukiwanie prawdziwych naborów w oficjalnych źródłach (Komisja Europejska, NIW-CRSO i inne źródła z rejestru) z weryfikacją terminów i statusu. Wyniki nie są danymi demonstracyjnymi." />
      <IntegrationBanner integrations={integrations} error={intError} />

      <Card className="mb-5 p-5">
        <div className="mb-3 flex gap-1 rounded-lg bg-canvas p-1" role="tablist">
          {([['opis', Sparkles, 'Opisz potrzebę'], ['filtry', SlidersHorizontal, 'Filtry zaawansowane']] as const).map(([k, Icon, label]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={cn('flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium', mode === k ? 'bg-white text-navy shadow-card' : 'text-navy-500')}><Icon className="h-4 w-4" /> {label}</button>
          ))}
        </div>
        {mode === 'opis' ? (
          <Textarea value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-[110px] text-base" placeholder="Opisz, czego potrzebuje Twoja organizacja… np. „Potrzebujemy 30 000 zł na warsztaty edukacyjne dla młodzieży w małej miejscowości.”" aria-label="Opisz, czego potrzebuje Twoja organizacja" />
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            <Field label="Kraj finansowania"><Select value={f.country} onChange={(e) => set('country', e.target.value)}><option value="PL">Polska</option><option value="UE">Unia Europejska</option><option value="">Wszystkie</option></Select></Field>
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
          <Button onClick={() => run()} loading={busy} disabled={!integrations?.live}><Search className="h-4 w-4" /> Szukaj rzeczywistych naborów</Button>
          {busy && <span className="text-sm text-navy-500">Pobieranie i weryfikacja oficjalnych stron może potrwać do 1–2 minut…</span>}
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
          <p className="mt-3 text-xs text-navy-500">Przeszukane źródła: {res.diagnostics.providers.join(', ') || 'brak'}{res.diagnostics.unavailable.length ? ` · niedostępne: ${res.diagnostics.unavailable.map((u) => u.provider).join(', ')}` : ''}{res.diagnostics.errors.length ? ` · błędy pobierania: ${res.diagnostics.errors.length}` : ''}</p>
        </Card>
      )}

      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-navy-500">{list.length} {list.length === 1 ? 'nabór' : 'naborów'} {res ? 'z tego wyszukiwania' : 'w bazie naborów (wcześniej odnalezione)'} · filtr: {f.status === 'otwarte' ? 'otwarte i zapowiedziane' : f.status}</p>
      </div>

      {list.length === 0 ? (
        <Card className="p-6 text-center text-sm text-navy-500">{res ? 'Nie znaleziono naborów spełniających kryteria w przeszukanych źródłach. Nie podstawiamy przykładowych wyników – zmień opis, filtry albo pokaż też zamknięte nabory.' : 'Uruchom wyszukiwanie, aby znaleźć aktualne nabory.'}</Card>
      ) : groups ? (
        <div className="space-y-6">
          {groups.filter((g) => g.items.length).map((g) => (
            <section key={g.k}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-navy-500">{INFORMAL_LABELS[g.k]} ({g.items.length})</h2>
              {g.k === 'with_partner' && <p className="mb-2 text-sm text-navy-600">Przed szukaniem partnera sprawdź w regulaminie: kto może być patronem/partnerem, czy partner podpisuje umowę i rozlicza dotację, czy może pobierać opłatę i czy grupa musi mieć określoną liczbę członków.</p>}
              <div className="space-y-4">{g.items.map(card)}</div>
            </section>
          ))}
        </div>
      ) : <div className="space-y-4">{list.map(card)}</div>}

      {history.length > 0 && (
        <Card className="mt-6 p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><History className="h-5 w-5 text-teal-600" /> Zapisane wyszukiwania</p>
          <ul className="mt-2 divide-y divide-navy-100 text-sm">{history.slice(0, 6).map((h) => <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="min-w-0 flex-1 truncate text-navy-700">{h.search_query || '(filtry)'}</span><span className="text-xs text-navy-400">{new Date(h.search_timestamp).toLocaleString('pl-PL')} · {h.discovered_opportunity_ids.length} wyników</span><Button size="sm" variant="ghost" onClick={() => { setQuery(h.search_query); setMode('opis') }}>Użyj</Button></li>)}</ul>
        </Card>
      )}

      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-navy-100 bg-white/95 backdrop-blur lg:left-64">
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
    ['Status', ({ o }) => <LiveStatusBadge s={o.status} />], ['Instytucja', ({ o }) => o.institution ?? '—'], ['Kwota', ({ o }) => fmtAmount(o)], ['Termin', ({ o }) => fmtDate(o.deadline)],
    ['Wnioskodawcy', ({ o }) => (o.eligible_applicants ?? []).join(', ') || 'brak danych'], ['Grupy nieformalne', ({ o, m }) => INFORMAL_LABELS[m.informalPath === 'nie_dotyczy' ? (o.informal_groups?.mode ?? 'unknown') : m.informalPath]],
    ['Kwalifikowalność', ({ m }) => <EligBadge r={m.eligibility} prefix="Wynik" />], ['Trafność', ({ m }) => `${m.relevance}/100`], ['Wkład własny', ({ o }) => o.own_contribution ?? 'brak danych'], ['Sposób składania', ({ o }) => o.submission_method ?? 'brak danych'],
  ]
  return (
    <>
      <Button size="sm" disabled={items.length < 2} onClick={() => setOpen(true)}>Porównaj</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Porównanie naborów" wide>
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
          <thead><tr><th className="w-36" />{items.map(({ o }) => <th key={o.id} className="px-2 py-1 text-left align-top"><Link to={`/granty/${o.id}`} className="font-semibold text-navy hover:text-teal-700">{o.call_name ?? o.programme_name}</Link></th>)}</tr></thead>
          <tbody className="divide-y divide-navy-100">{rows.map(([label, f]) => <tr key={label}><td className="py-2 pr-2 text-xs font-medium uppercase tracking-wide text-navy-400">{label}</td>{items.map((x) => <td key={x.o.id} className="px-2 py-2 align-top text-navy-700">{f(x)}</td>)}</tr>)}</tbody>
        </table></div>
        <p className="mt-3 text-xs text-navy-500">Statusy: {Object.values(STATUS_LABELS).join(' / ')}. Trafność nie jest prawdopodobieństwem dofinansowania.</p>
      </Modal>
    </>
  )
}
