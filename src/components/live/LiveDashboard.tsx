import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BellRing, CalendarClock, Radar, Star } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { liveApi } from '@/lib/live/api'
import type { LiveOpportunity } from '@/lib/live/types'
import { matchLive, type Fx } from '@/lib/live/matching'
import { LiveStatusBadge, RecBadge, fmtDate } from './shared'

/** Panel aktualnych naborów na dashboardzie. Bez serwera – krótka informacja, bez danych przykładowych. */
export function LiveDashboard() {
  const { state } = useStore()
  const [all, setAll] = useState<LiveOpportunity[] | null>(null)
  const [saved, setSaved] = useState<LiveOpportunity[]>([])
  const [alerts, setAlerts] = useState<{ funding_opportunity_id: string; created_at: string; message: string }[]>([])
  const [error, setError] = useState(false)
  const [fx, setFx] = useState<Fx | null>(null)
  useEffect(() => {
    fetch(`${((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')}/fx/eur`).then((r) => r.json()).then((j) => j.rate && setFx(j)).catch(() => {})
    liveApi.list().then((r) => setAll(r.results)).catch(() => setError(true))
    liveApi.saved().then((r) => { setSaved(r.saved.map((s) => s.opportunity)); setAlerts(r.alerts) }).catch(() => {})
  }, [])
  if (error) return <Card className="mb-6 p-4 text-sm text-navy-600"><Radar className="mr-1.5 inline h-4 w-4 text-navy-400" />Aktualne nabory chwilowo nie wczytały się. Spróbuj odświeżyć stronę za chwilę.</Card>
  if (!all) return null
  const active = all.filter((o) => o.status === 'OPEN' || o.status === 'UPCOMING')
  const recommended = active.map((o) => ({ o, m: matchLive(o, state.profile, fx) })).filter((x) => x.m.recommendation === 'polecany' || x.m.recommendation === 'do_sprawdzenia').sort((a, b) => (b.m.relevance ?? -1) - (a.m.relevance ?? -1)).slice(0, 3)
  const recent = [...all].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4)
  const deadlines = active.filter((o) => o.deadline).sort((a, b) => a.deadline!.localeCompare(b.deadline!)).slice(0, 4)
  const staleSaved = saved.filter((o) => o.stale)
  const liveApps = state.applications.filter((a) => a.opportunityId.startsWith('live:'))
  return (
    <div className="mb-6 grid gap-4 lg:grid-cols-2">
      <Card className="p-5">
        <div className="flex items-center justify-between"><p className="flex items-center gap-2 font-semibold text-navy"><Radar className="h-5 w-5 text-teal-600" /> Najlepiej dopasowane nabory</p><Link to="/finansowanie"><Button size="sm" variant="ghost">Szukaj</Button></Link></div>
        {recommended.length ? <ul className="mt-3 space-y-2 text-sm">{recommended.map(({ o, m }) => <li key={o.id} className="flex flex-wrap items-center gap-2"><Link to={`/granty/${o.id}`} className="min-w-0 flex-1 truncate font-medium text-navy hover:text-teal-700">{o.call_name ?? o.programme_name}</Link><LiveStatusBadge s={o.status} /><RecBadge r={m.recommendation} /></li>)}</ul>
          : <p className="mt-2 text-sm text-navy-500">Nie mamy jeszcze dobrze dopasowanych otwartych naborów. Uruchom wyszukiwanie w „Znajdź finansowanie”.</p>}
        <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-navy-400">Ostatnio odkryte</p>
        <ul className="mt-1 space-y-1 text-sm">{recent.map((o) => <li key={o.id} className="flex items-center gap-2"><Link to={`/granty/${o.id}`} className="min-w-0 flex-1 truncate text-navy-700 hover:text-teal-700">{o.call_name ?? o.programme_name}</Link><span className="text-xs text-navy-400">{new Date(o.created_at).toLocaleDateString('pl-PL')}</span></li>)}</ul>
      </Card>
      <Card className="p-5">
        <p className="flex items-center gap-2 font-semibold text-navy"><CalendarClock className="h-5 w-5 text-teal-600" /> Najbliższe terminy</p>
        <ul className="mt-2 space-y-1 text-sm">{deadlines.length ? deadlines.map((o) => <li key={o.id} className="flex items-center gap-2"><Link to={`/granty/${o.id}`} className="min-w-0 flex-1 truncate text-navy-700 hover:text-teal-700">{o.call_name ?? o.programme_name}</Link><span className="text-xs text-navy-500">{fmtDate(o.deadline)}</span></li>) : <li className="text-navy-500">Brak.</li>}</ul>
        <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-navy-400"><Star className="h-3.5 w-3.5" /> Zapisane ({saved.length}) · wnioski z tych naborów ({liveApps.length})</p>
        <ul className="mt-1 space-y-1 text-sm">{saved.slice(0, 3).map((o) => <li key={o.id} className="flex items-center gap-2"><Link to={`/granty/${o.id}`} className="min-w-0 flex-1 truncate text-navy-700 hover:text-teal-700">{o.call_name ?? o.programme_name}</Link><LiveStatusBadge s={o.status} /></li>)}</ul>
        {(alerts.length > 0 || staleSaved.length > 0) && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-sm text-amber-900">
            <p className="flex items-center gap-1.5 font-medium"><BellRing className="h-4 w-4" /> Wymaga uwagi</p>
            <ul className="mt-1 space-y-0.5">{alerts.slice(0, 3).map((a, i) => <li key={i}>• {a.message}</li>)}{staleSaved.map((o) => <li key={o.id}>• „{o.call_name ?? o.programme_name}” – dane wymagają ponownej weryfikacji.</li>)}</ul>
          </div>
        )}
        {!saved.length && <Badge className="mt-3">Zapisuj nabory gwiazdką, aby śledzić zmiany terminów.</Badge>}
      </Card>
    </div>
  )
}
