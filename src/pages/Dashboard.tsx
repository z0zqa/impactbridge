import { LiveDashboard } from '@/components/live/LiveDashboard'
import { Link } from 'react-router-dom'
import { ArrowRight, Building2, CalendarClock, Check, Circle, Clock3, FileText, Handshake, Search, Sparkles, Star } from 'lucide-react'
import { OPPORTUNITIES, getOpportunity } from '@/data/opportunities'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Progress, ScoreRing } from '@/components/ui'
import { DemoBanner, EligibilityBadge } from '@/components/domain'
import { LegalPathways } from '@/components/LegalPathways'
import { useStore } from '@/store/AppStore'
import { profileCompletion } from '@/lib/profile'
import { isMatched } from '@/lib/matching'
import { draftContext } from '@/forms'
import { cn, daysUntil, deadlineLabel, formatPLN, formatShortDate } from '@/lib/format'

export default function Dashboard() {
  const { state, matches } = useStore()
  const p = state.profile
  const comp = profileCompletion(p)
  const matched = OPPORTUNITIES.filter((o) => matches[o.id] && isMatched(matches[o.id]))
  const withPartner = matched.filter((o) => matches[o.id].informalGroup.mode === 'with_partner' && p?.orgType === 'grupa_nieformalna').length

  const deadlineIds = new Set([...matched.map((o) => o.id), ...state.favorites, ...state.applications.map((a) => a.opportunityId)])
  const upcoming = OPPORTUNITIES.filter((o) => deadlineIds.has(o.id) && daysUntil(o.deadline) >= 0).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 4)
  const recent = state.recent.map(getOpportunity).filter(Boolean).slice(0, 4) as typeof OPPORTUNITIES
  const drafts = [...state.applications].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3)

  const anyContent = state.applications.length > 0 && Object.values(state.content.blocks).some((s) => s.content.trim())
  const anyFeedback = Object.values(state.content.blocks).some((s) => s.feedback)
  const anyReview = state.applications.some((a) => a.reviewedAt)
  const journey = [
    { label: 'Utwórz profil inicjatywy', done: !!p && comp.pct >= 70, to: '/profil' },
    { label: 'Opisz projekt i jego cel społeczny', done: !!p?.projectTitle && !!p?.projectProblem, to: '/profil' },
    { label: 'Znajdź i porównaj pasujące nabory', done: state.recent.length > 0, to: '/finansowanie' },
    { label: 'Wybierz nabór i utwórz wniosek', done: state.applications.length > 0, to: '/finansowanie' },
    { label: 'Przygotuj edytowalny szkic odpowiedzi', done: anyContent, to: drafts[0] ? `/wnioski/${drafts[0].id}` : '/wnioski' },
    { label: 'Wskaż braki i sprawdź wymagania', done: anyFeedback, to: drafts[0] ? `/wnioski/${drafts[0].id}` : '/wnioski' },
    { label: 'Sprawdź jakość wniosku', done: anyReview, to: drafts[0] ? `/wnioski/${drafts[0].id}/ocena` : '/wnioski' },
  ]
  const nextStep = journey.find((j) => !j.done)

  return (
    <div className="space-y-6">
      {/* Powitanie */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-navy-500">{new Date().toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-navy md:text-[28px]">
            {p?.name ? <>Dzień dobry, {p.name}!</> : 'Dzień dobry!'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-navy-500 md:text-[15px]">
            {nextStep ? <>Następny krok: <Link to={nextStep.to} className="font-medium text-teal-700 hover:underline">{nextStep.label.toLowerCase()}</Link>.</> : 'Wszystkie kroki ścieżki zostały wykonane. Wyeksportuj wniosek i złóż go samodzielnie u grantodawcy.'}
          </p>
        </div>
        <Link to="/finansowanie"><Button size="lg"><Search className="h-4 w-4" /> Znajdź finansowanie</Button></Link>
      </div>

      {/* Statystyki */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-navy-500">Profil organizacji</p><Building2 className="h-4 w-4 text-navy-300" /></div>
          <p className="mt-2 text-3xl font-semibold text-navy">{comp.pct}%</p>
          <Progress value={comp.pct} className="mt-2" />
          <Link to="/profil" className="mt-2 inline-block text-xs font-medium text-teal-700 hover:underline">{comp.missingRequired.length ? `Uzupełnij ${comp.missingRequired.length} wymaganych pól →` : 'Zobacz profil →'}</Link>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-navy-500">Dopasowane nabory</p><Sparkles className="h-4 w-4 text-navy-300" /></div>
          <p className="mt-2 text-3xl font-semibold text-navy">{p ? matched.length : '—'}<span className="ml-1 text-base font-normal text-navy-400">/ {OPPORTUNITIES.length}</span></p>
          <p className="mt-2 text-xs text-navy-500">{p ? `Trafność ≥ 50 i brak niespełnionych wymogów obowiązkowych.${withPartner ? ` ${withPartner} wymaga partnera.` : ''}` : 'Uzupełnij profil, aby zobaczyć dopasowanie.'}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-navy-500">Najbliższy termin</p><CalendarClock className="h-4 w-4 text-navy-300" /></div>
          {upcoming[0] ? (
            <>
              <p className={cn('mt-2 text-3xl font-semibold', daysUntil(upcoming[0].deadline) < 14 ? 'text-amber-700' : 'text-navy')}>{daysUntil(upcoming[0].deadline)} <span className="text-base font-normal text-navy-400">dni</span></p>
              <p className="mt-2 truncate text-xs text-navy-500">{upcoming[0].name}</p>
            </>
          ) : <p className="mt-2 text-sm text-navy-400">Brak obserwowanych terminów</p>}
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between"><p className="text-sm font-medium text-navy-500">Wersje robocze</p><FileText className="h-4 w-4 text-navy-300" /></div>
          <p className="mt-2 text-3xl font-semibold text-navy">{state.applications.length}</p>
          <Link to="/wnioski" className="mt-2 inline-block text-xs font-medium text-teal-700 hover:underline">Moje wnioski →</Link>
        </Card>
      </div>

      <LiveDashboard />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          {/* Wersje robocze */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Bieżące wnioski</CardTitle>
              <Link to="/wnioski" className="text-sm font-medium text-teal-700 hover:underline">Wszystkie</Link>
            </CardHeader>
            <CardContent>
              {drafts.length === 0 ? (
                <EmptyState icon={<FileText className="h-5 w-5" />} title="Brak wersji roboczych" text="Wybierz dopasowany nabór i kliknij „Przygotuj wniosek”." action={<Link to="/finansowanie"><Button size="sm" variant="outline">Przeglądaj nabory</Button></Link>} />
              ) : (
                <ul className="divide-y divide-navy-100">
                  {drafts.map((a) => {
                    const o = getOpportunity(a.opportunityId)!
                    const pr = draftContext(a, state).progress
                    return (
                      <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                        <div className="min-w-0 flex-1">
                          <Link to={`/wnioski/${a.id}`} className="font-medium text-navy hover:text-teal-700">{a.title}</Link>
                          <p className="truncate text-xs text-navy-500">{o.name} · termin {deadlineLabel(o.deadline)}</p>
                        </div>
                        <div className="flex items-center gap-3 sm:w-48"><Progress value={pr.pct} /><span className="w-10 text-right text-sm font-medium text-navy">{pr.pct}%</span></div>
                        <Link to={`/wnioski/${a.id}`}><Button size="sm" variant="ghost">Kontynuuj <ArrowRight className="h-4 w-4" /></Button></Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Najbliższe terminy */}
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div><CardTitle>Nadchodzące terminy</CardTitle><p className="text-xs text-navy-400">Dopasowane, ulubione i nabory z wnioskami</p></div>
              <DemoBanner compact className="hidden sm:inline-flex" />
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? <p className="text-sm text-navy-400">Brak terminów do wyświetlenia.</p> : (
                <ul className="divide-y divide-navy-100">
                  {upcoming.map((o) => {
                    const days = daysUntil(o.deadline)
                    return (
                      <li key={o.id} className="flex items-center gap-4 py-3">
                        <div className={cn('flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-center', days < 14 ? 'bg-amber-50 text-amber-800' : 'bg-mint text-teal-800')}>
                          <span className="text-xs leading-none">{formatShortDate(o.deadline).split(' ')[1]}</span>
                          <span className="text-lg font-semibold leading-tight">{formatShortDate(o.deadline).split(' ')[0]}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link to={`/finansowanie/${o.id}`} className="font-medium text-navy hover:text-teal-700">{o.name}</Link>
                          <p className="text-xs text-navy-500">{formatPLN(o.minGrant)} – {formatPLN(o.maxGrant)} · {deadlineLabel(o.deadline)}{o.status === 'planowany' ? ' · nabór planowany' : ''}</p>
                        </div>
                        {state.favorites.includes(o.id) && <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-label="Ulubiony" />}
                        {matches[o.id] && <ScoreRing value={matches[o.id].score} size={40} />}
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Ostatnio przeglądane */}
          <Card>
            <CardHeader><CardTitle>Ostatnio przeglądane</CardTitle></CardHeader>
            <CardContent>
              {recent.length === 0 ? <p className="text-sm text-navy-400">Nie przeglądano jeszcze żadnych naborów.</p> : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {recent.map((o) => (
                    <Link key={o.id} to={`/finansowanie/${o.id}`} className="rounded-xl border border-navy-100 p-3.5 transition-colors hover:border-teal-200 hover:bg-mint/40">
                      <p className="font-medium text-navy">{o.name}</p>
                      <p className="mt-0.5 text-xs text-navy-500">{o.funder}</p>
                      {matches[o.id] && <EligibilityBadge value={matches[o.id].eligibility} className="mt-2" />}
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Ścieżka */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Ścieżka do wniosku</CardTitle>
              <p className="text-xs text-navy-400">{journey.filter((j) => j.done).length} z {journey.length} kroków</p>
            </CardHeader>
            <CardContent>
              <ol className="space-y-1">
                {journey.map((j, i) => (
                  <li key={i}>
                    <Link to={j.to} className={cn('flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-navy-50', j === nextStep && 'bg-mint/60')}>
                      {j.done ? <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white"><Check className="h-3.5 w-3.5" /></span> : <span className="flex h-6 w-6 items-center justify-center rounded-full border border-navy-200 text-xs text-navy-400">{i + 1}</span>}
                      <span className={cn(j.done ? 'text-navy-400 line-through decoration-navy-200' : 'text-navy')}>{j.label}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
          {p?.orgType === 'grupa_nieformalna' && (
            <Card className="p-5">
              <p className="flex items-center gap-2 font-semibold text-navy"><Handshake className="h-4 w-4 text-violet-600" /> Jesteście grupą nieformalną</p>
              <ul className="mt-3 space-y-2 text-sm text-navy-600">
                <li className="flex items-center gap-2"><Circle className="h-2.5 w-2.5 shrink-0 fill-teal-500 text-teal-500" /><span>Samodzielnie: <b>{OPPORTUNITIES.filter((o) => o.status !== 'zamkniety' && matches[o.id]?.informalGroup.mode === 'direct').length}</b></span></li>
                <li className="flex items-center gap-2"><Circle className="h-2.5 w-2.5 shrink-0 fill-violet-500 text-violet-500" /><span>Z organizacją partnerską: <b>{OPPORTUNITIES.filter((o) => o.status !== 'zamkniety' && matches[o.id]?.informalGroup.mode === 'with_partner').length}</b></span></li>
                <li className="flex items-center gap-2"><Circle className="h-2.5 w-2.5 shrink-0 fill-navy-300 text-navy-300" /><span>Niedostępne: <b>{OPPORTUNITIES.filter((o) => o.status !== 'zamkniety' && matches[o.id]?.informalGroup.mode === 'not_eligible').length}</b></span></li>
              </ul>
              <p className="mt-2 text-xs text-navy-400">Otwarte i planowane nabory w bazie demo.</p>
              <Link to="/finansowanie" className="mt-2 inline-block text-sm font-medium text-teal-700 hover:underline">Zobacz szczegóły →</Link>
            </Card>
          )}
          {p && <LegalPathways profile={p} compact />}
          <Card className="p-5 text-sm text-navy-600">
            <p className="flex items-center gap-2 font-semibold text-navy"><Clock3 className="h-4 w-4 text-teal-600" /> Pamiętaj</p>
            <p className="mt-2">Wynik dopasowania to wskazówka, a nie decyzja grantodawcy. Zawsze sprawdź oficjalny regulamin przed złożeniem wniosku.</p>
            <Badge tone="amber" className="mt-3">Wszystkie nabory w wersji demo są fikcyjne</Badge>
          </Card>
        </div>
      </div>
    </div>
  )
}
