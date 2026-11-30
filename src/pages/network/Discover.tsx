import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { Button, EmptyState, PageHeader } from '@/components/ui'
import { ErrorNote, FilterBar, ListingCardView, ListingEditor, Loading, OrgCardView } from '@/components/network'
import { useNetwork } from '@/store/NetworkStore'
import { net, type Filters } from '@/lib/network/api'
import type { Listing, OrgCard } from '@/lib/network/types'
import { cn } from '@/lib/format'

function Tabs({ tabs, value, onChange }: { tabs: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div role="tablist" className="mb-4 inline-flex rounded-xl border border-navy-100 bg-surface p-1">
      {tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={value === id} onClick={() => onChange(id)} className={cn('pressable rounded-lg px-3 py-1.5 text-sm font-medium', value === id ? 'bg-navy text-white' : 'text-navy-600 hover:bg-navy-50')}>{label}</button>)}
    </div>
  )
}

/** Lista wyników. Każda zakładka ma osobny `key` – po przełączeniu nie renderujemy starych wierszy innego typu (np. ogłoszeń jako organizacji). */
function Results<T>({ load, render, empty, deps }: { load: () => Promise<T[]>; render: (x: T, reload: () => void) => React.ReactNode; empty: string; deps: unknown[] }) {
  const [rows, setRows] = useState<T[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  // liczy się tylko odpowiedź na ostatnie zapytanie – starsza (np. sprzed zmiany filtra) nie może nadpisać nowszej
  const seq = useRef(0)
  const run = useCallback(() => { const n = ++seq.current; load().then((r) => { if (n === seq.current) { setRows(r); setErr(null) } }).catch((e) => { if (n === seq.current) setErr(e.message) }) }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { run() }, [run])
  if (err) return <ErrorNote text={err} retry={run} />
  if (!rows) return <Loading />
  if (!rows.length) return <EmptyState icon={<Search className="h-5 w-5" />} title="Brak wyników" text={empty} />
  return <><p className="mb-3 text-sm text-navy-500">Wyniki: {rows.length}</p><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map((x) => render(x, run))}</div></>
}

/** Organizacje i firmy: NGO → firmy i ich oferty; firma → organizacje i ich prośby. */
export function FindPartners() {
  const { active } = useNetwork()
  const [sp, setSp] = useSearchParams()
  const [f, setF] = useState<Filters>({})
  if (!active) return null
  const ngo = active.kind === 'ngo'
  const tab = sp.get('tab') ?? 'profile'
  const key = JSON.stringify(f)
  return (
    <div>
      <PageHeader title={ngo ? 'Znajdź partnerów' : 'Odkrywaj organizacje'} description={ngo ? 'Firmy, które wspierają projekty społeczne – sprzętem, pieniędzmi, wiedzą albo wolontariatem pracowniczym.' : 'Organizacje i inicjatywy, ich projekty i konkretne potrzeby. Najpierw te, z którymi macie najwięcej wspólnego.'} />
      <Tabs tabs={ngo ? [['profile', 'Firmy'], ['ogloszenia', 'Oferty wsparcia']] : [['profile', 'Organizacje'], ['ogloszenia', 'Prośby o wsparcie']]} value={tab} onChange={(t) => setSp({ tab: t })} />
      <FilterBar value={f} onChange={setF} />
      {tab === 'profile'
        ? <Results<OrgCard> key={`org-${active.id}`} deps={[key, tab, active.id]} load={() => net.directory(ngo ? 'business' : 'ngo', f).then((r) => r.results)} empty="Zmień filtry albo wyczyść wyszukiwanie." render={(o, reload) => <OrgCardView key={o.id} org={o} onChanged={reload} />} />
        : <Results<Listing> key={`lst-${active.id}`} deps={[key, tab, active.id]} load={() => net.listings(ngo ? 'offer' : 'request', f).then((r) => r.results)} empty="Brak aktywnych ogłoszeń dla tych filtrów." render={(l, reload) => <ListingCardView key={l.id} l={l} onChanged={reload} />} />}
    </div>
  )
}

/** Społeczność NGO: inne organizacje do wspólnych projektów, partnerstw grantowych i wymiany wiedzy. */
export function NgoCommunity() {
  const { active } = useNetwork()
  const [sp, setSp] = useSearchParams()
  const [f, setF] = useState<Filters>({})
  if (!active) return null
  const tab = sp.get('tab') ?? 'profile'
  const key = JSON.stringify(f)
  return (
    <div>
      <PageHeader title="Społeczność NGO" description="Inne organizacje – do wspólnego projektu, partnerstwa we wniosku grantowym, wymiany wiedzy, przestrzeni albo wolontariuszy." />
      <Tabs tabs={[['profile', 'Organizacje'], ['ogloszenia', 'Ich prośby o wsparcie']]} value={tab} onChange={(t) => setSp({ tab: t })} />
      <FilterBar value={f} onChange={setF} />
      {tab === 'profile'
        ? <Results<OrgCard> key={`org-${active.id}`} deps={[key, tab, active.id]} load={() => net.directory('ngo', f).then((r) => r.results)} empty="Zmień filtry albo wyczyść wyszukiwanie." render={(o, reload) => <OrgCardView key={o.id} org={o} onChanged={reload} />} />
        : <Results<Listing> key={`lst-${active.id}`} deps={[key, tab, active.id]} load={() => net.listings('request', f).then((r) => r.results)} empty="Brak aktywnych prośb dla tych filtrów." render={(l, reload) => <ListingCardView key={l.id} l={l} onChanged={reload} />} />}
    </div>
  )
}

/** Własne ogłoszenia (prośby NGO / oferty firmy) – tworzenie, edycja, zmiana statusu. */
function MyListings() {
  const { active } = useNetwork()
  const [rows, setRows] = useState<Listing[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [edit, setEdit] = useState<Listing | null | 'new'>(null)
  const load = useCallback(() => { net.dashboard().then((d) => { setRows(d.listings); setErr(null) }).catch((e) => setErr(e.message)) }, [])
  useEffect(() => { load() }, [load, active?.id])
  if (!active) return null
  const ngo = active.kind === 'ngo'
  return (
    <div>
      <div className="mb-4 flex justify-end"><Button onClick={() => setEdit('new')}><Plus className="h-4 w-4" /> {ngo ? 'Nowa prośba o wsparcie' : 'Nowa oferta wsparcia'}</Button></div>
      {err ? <ErrorNote text={err} retry={load} /> : !rows ? <Loading /> : !rows.length
        ? <EmptyState icon={<Plus className="h-5 w-5" />} title={ngo ? 'Nie masz jeszcze prośb o wsparcie' : 'Nie masz jeszcze ofert'} text={ngo ? 'Napisz, czego potrzebujecie i do jakiego projektu – firmy i inne organizacje zobaczą to w wyszukiwaniu.' : 'Opisz, jak możecie pomóc i na jakich warunkach.'} action={<Button size="sm" onClick={() => setEdit('new')}>Dodaj pierwsze ogłoszenie</Button>} />
        : <div className="grid gap-4 md:grid-cols-2">{rows.map((l) => <ListingCardView key={l.id} l={l} mine onEdit={() => setEdit(l)} />)}</div>}
      <ListingEditor open={edit !== null} onClose={() => setEdit(null)} kind={active.kind} listing={edit === 'new' ? null : edit} onSaved={load} />
    </div>
  )
}

export function MyRequests() {
  return <div><PageHeader title="Moje prośby o wsparcie" description="Ogłoszenia widoczne dla firm i innych organizacji. Zmieniaj status, gdy trwają rozmowy albo potrzeba została zaspokojona." /><MyListings /></div>
}

/** Firma: prośby organizacji do przejrzenia + zarządzanie własnymi ofertami. */
export function SupportOpportunities() {
  const { active } = useNetwork()
  const [sp, setSp] = useSearchParams()
  const [f, setF] = useState<Filters>({})
  if (!active) return null
  const tab = sp.get('tab') ?? 'prosby'
  return (
    <div>
      <PageHeader title="Możliwości wsparcia" description="Konkretne potrzeby organizacji, którym możecie pomóc – i Wasze własne oferty wsparcia." />
      <Tabs tabs={[['prosby', 'Prośby organizacji'], ['moje', 'Moje oferty']]} value={tab} onChange={(t) => setSp({ tab: t })} />
      {tab === 'moje' ? <MyListings /> : (
        <>
          <FilterBar value={f} onChange={setF} />
          <Results<Listing> deps={[JSON.stringify(f), active.id]} load={() => net.listings('request', f).then((r) => r.results)} empty="Brak aktywnych prośb dla tych filtrów." render={(l, reload) => <ListingCardView key={l.id} l={l} onChanged={reload} />} />
        </>
      )}
    </div>
  )
}
