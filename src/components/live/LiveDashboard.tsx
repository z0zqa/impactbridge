import { tr } from '@/lib/edition'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BellRing, CalendarClock, Radar, Star } from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import type { Opportunity } from '@/types'
import { DEFAULT_PREFS } from '@/lib/storage'
import { useStore } from '@/store/AppStore'
import { liveApi } from '@/lib/live/api'
import type { LiveOpportunity } from '@/lib/live/types'
import { matchLive, rankMatches, type Fx } from '@/lib/live/matching'
import { LiveStatusBadge, RecBadge, fmtDate } from './shared'

/** Panel aktualnych naborów na dashboardzie. Bez serwera – krótka informacja, bez danych przykładowych. */
const title = (o: LiveOpportunity) => o.call_name ?? o.programme_name ?? tr('Nabór', 'Call')
/** Usuwa powtórzenia tego samego naboru (ta sama nazwa i termin) – na wypadek zdublowanych rekordów źródłowych. */
export function uniqueCalls<T extends LiveOpportunity>(list: T[]): T[] {
  const seen = new Set<string>()
  return list.filter((o) => { const k = `${title(o).toLowerCase()}|${o.deadline ?? ''}`; if (seen.has(k)) return false; seen.add(k); return true })
}

export function LiveDashboard({ own = [] }: { own?: Opportunity[] }) {
  const { state, workspace } = useStore()
  const [all, setAll] = useState<LiveOpportunity[] | null>(null)
  const [saved, setSaved] = useState<LiveOpportunity[]>([])
  const [alerts, setAlerts] = useState<{ funding_opportunity_id: string; created_at: string; message: string }[]>([])
  const [error, setError] = useState(false)
  const [fx, setFx] = useState<Fx | null>(null)
  const prefs = { ...DEFAULT_PREFS, ...state.prefs }
  useEffect(() => {
    fetch(`${((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')}/fx/eur`).then((r) => r.json()).then((j) => j.rate && setFx(j)).catch(() => {})
    liveApi.list().then((r) => setAll(uniqueCalls(r.results))).catch(() => setError(true))
    liveApi.saved().then((r) => { setSaved(r.saved.map((s) => s.opportunity)); setAlerts(r.alerts) }).catch(() => {})
  }, [])
  if (error) return <Card className="p-4 text-sm text-navy-600"><Radar className="mr-1.5 inline h-4 w-4 text-navy-400" />{tr('Aktualne nabory chwilowo nie wczytały się. Spróbuj odświeżyć stronę za chwilę.', 'Current calls could not be loaded. Try refreshing the page in a moment.')}</Card>
  if (!all) return <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" aria-busy="true"><div className="skeleton h-48 rounded-2xl" /><div className="skeleton h-48 rounded-2xl" /></div>
  const active = all.filter((o) => o.status === 'OPEN' || o.status === 'UPCOMING')
  // ten sam ranking co w wyszukiwarce: najpierw rekomendacja (polecany przed „do sprawdzenia”), potem trafność
  const recommended = rankMatches(active.map((o) => ({ o, m: matchLive(o, state.profile, fx) })).filter((x) => ['bardzo_dobry', 'polecany', 'do_sprawdzenia'].includes(x.m.recommendation))).slice(0, 4)
  const ownLive = uniqueCalls(saved).filter((o) => o.deadline && new Date(o.deadline) >= new Date())
  const ownRows = [
    ...own.map((o) => ({ id: o.id, name: o.name, deadline: o.deadline, to: `/finansowanie/${o.id}`, fictional: workspace === 'sample' && !o.liveId && !o.id.startsWith('kb:') })),
    ...ownLive.filter((o) => !own.some((x) => x.liveId === o.id)).map((o) => ({ id: o.id, name: title(o), deadline: o.deadline!, to: `/granty/${o.id}`, fictional: false })),
  ].sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 5)
  const deadlines = active.filter((o) => o.deadline).sort((a, b) => a.deadline!.localeCompare(b.deadline!)).slice(0, 4)
  const staleSaved = saved.filter((o) => o.stale)
  const showAlerts = prefs.notifyChanges && (alerts.length > 0 || staleSaved.length > 0)
  const days = (d: string) => Math.ceil((new Date(d).getTime() - Date.now()) / 864e5)
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="min-w-0 p-5">
        <div className="flex items-center justify-between"><p className="flex items-center gap-2 font-semibold text-navy"><Radar className="h-5 w-5 text-teal-600" />{tr(' Najlepiej dopasowane nabory', ' Best-matching calls')}</p><Link to="/finansowanie"><Button size="sm" variant="ghost">{tr('Szukaj', 'Search')}</Button></Link></div>
        {recommended.length ? <ul className="mt-3 space-y-2 text-sm">{recommended.map(({ o, m }) => <li key={o.id} className="flex flex-wrap items-center gap-2"><Link to={`/granty/${o.id}`} className="tap min-w-0 flex-1 truncate font-medium text-navy hover:text-teal-700">{title(o)}</Link><LiveStatusBadge s={o.status} /><RecBadge r={m.recommendation} /></li>)}</ul>
          : <p className="mt-2 text-sm text-navy-500">{state.profile ? tr('Nie mamy jeszcze dobrze dopasowanych otwartych naborów. Uruchom wyszukiwanie w „Znajdź finansowanie”.', 'We don’t have well-matched open calls yet. Run a search in “Find funding”.') : tr('Uzupełnij profil, aby zobaczyć dopasowane nabory.', 'Complete your profile to see matching calls.')}</p>}
        {workspace === 'sample' && <p className="mt-3 text-xs text-navy-400">{tr('To prawdziwe nabory – nie są częścią przykładowego projektu.', 'These are real calls – not part of the sample project.')}</p>}
      </Card>
      <Card className="min-w-0 p-5">
        <p className="flex items-center gap-2 font-semibold text-navy"><CalendarClock className="h-5 w-5 text-teal-600" /> {ownRows.length ? tr('Twoje terminy', 'Your deadlines') : tr('Najbliższe terminy naborów', 'Upcoming call deadlines')}</p>
        <ul className="mt-2 space-y-1.5 text-sm">
          {ownRows.length
            ? ownRows.map((o) => <li key={o.id} className="flex items-center gap-2"><Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" /><Link to={o.to} className="tap min-w-0 flex-1 truncate text-navy-700 hover:text-teal-700">{o.name}</Link>{o.fictional && <Badge tone="sand" className="shrink-0">{tr('przykład', 'example')}</Badge>}<span className={`shrink-0 text-xs tabular-nums ${days(o.deadline) <= prefs.deadlineReminderDays ? 'font-semibold text-amber-700' : 'text-navy-500'}`}>{days(o.deadline)} {tr('dni', 'days')}</span></li>)
            : deadlines.length ? deadlines.map((o) => <li key={o.id} className="flex items-center gap-2"><Link to={`/granty/${o.id}`} className="tap min-w-0 flex-1 truncate text-navy-700 hover:text-teal-700">{title(o)}</Link><span className="shrink-0 text-xs text-navy-500">{fmtDate(o.deadline)}</span></li>)
            : <li className="text-navy-500">{tr('Brak nadchodzących terminów.', 'No upcoming deadlines.')}</li>}
        </ul>
        {!ownRows.length && <p className="mt-3 text-xs text-navy-500">{tr('Zapisz nabór gwiazdką albo rozpocznij wniosek, aby widzieć tu swoje terminy.', 'Star a call or start an application to see your deadlines here.')}</p>}
        {showAlerts && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-sm text-amber-900">
            <p className="flex items-center gap-1.5 font-medium"><BellRing className="h-4 w-4" />{tr(' Zmiany w zapisanych naborach', ' Changes in saved calls')}</p>
            <ul className="mt-1 space-y-0.5">{alerts.slice(0, 3).map((a, i) => <li key={i}>• {a.message}</li>)}{staleSaved.map((o) => <li key={o.id}>• „{title(o)}” – {tr('dane wymagają ponownej weryfikacji.', 'data needs re-verification.')}</li>)}</ul>
          </div>
        )}
      </Card>
    </div>
  )
}
