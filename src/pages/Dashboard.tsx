import { locale } from '@/lib/edition'
import { LiveDashboard } from '@/components/live/LiveDashboard'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, Circle, Handshake, Sparkles } from 'lucide-react'
import { demoOpportunities, getOpportunity } from '@/data/opportunities'
import type { Opportunity } from '@/types'
import { NextSteps } from '@/components/NextSteps'
import { ArrowButton, Button, Card, CardContent, CardHeader, CardTitle, Progress } from '@/components/ui'
import { EligibilityBadge } from '@/components/domain'
import { LegalPathways } from '@/components/LegalPathways'
import { ProjectCard } from '@/components/ProjectCard'
import { NetworkSummary } from '@/components/NetworkSummary'
import { useStore } from '@/store/AppStore'
import { profileCompletion } from '@/lib/profile'
import { isMatched } from '@/lib/matching'
import { draftContext } from '@/forms'
import { daysUntil, deadlineLabel } from '@/lib/format'

export default function Dashboard() {
  const { state, matches, workspace } = useStore()
  const nav = useNavigate()
  const sample = workspace === 'sample'
  const p = state.profile
  const comp = profileCompletion(p)
  // fikcyjne nabory wyłącznie w przykładowym projekcie
  const DEMO_OPPS = demoOpportunities(state.demoCase)
  const pool = sample ? DEMO_OPPS : []
  const visible = (o: Opportunity | undefined): o is Opportunity => !!o && (sample || !o.isDemo)
  const matched = pool.filter((o) => matches[o.id] && isMatched(matches[o.id]))

  const deadlineIds = new Set([...matched.map((o) => o.id), ...state.favorites, ...state.applications.map((a) => a.opportunityId)])
  const upcoming = [...deadlineIds].map(getOpportunity).filter(visible).filter((o) => !o.unknown?.includes('termin') && daysUntil(o.deadline) >= 0).sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 4)
  const recent = state.recent.map(getOpportunity).filter(visible).slice(0, 4)
  const drafts = [...state.applications].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3)

  const anyContent = state.applications.length > 0 && Object.values(state.content.blocks).some((s) => s.content.trim())
  const anyFeedback = Object.values(state.content.blocks).some((s) => s.feedback)
  const anyReview = state.applications.some((a) => a.reviewedAt)
  const journey = [
    { label: 'Uzupełnij profil', hint: 'Uzupełnij profil organizacji – na jego podstawie sprawdzimy warunki naborów.', done: !!p && comp.missingRequired.length === 0, to: '/profil' },
    { label: 'Opisz projekt', hint: 'Opisz projekt i problem, który rozwiązuje – to podstawa dopasowania.', done: !!p?.projectTitle && !!p?.projectProblem, to: '/profil' },
    { label: 'Znajdź nabory', hint: 'Sprawdź, które aktualne nabory pasują do Waszego projektu.', done: state.recent.length > 0 || state.favorites.length > 0, to: '/finansowanie' },
    { label: 'Rozpocznij wniosek', hint: 'Wybierz nabór i rozpocznij wniosek.', done: state.applications.length > 0, to: '/finansowanie' },
    { label: 'Przygotuj odpowiedzi', hint: 'Przygotuj odpowiedzi w polach wniosku.', done: anyContent, to: drafts[0] ? `/wnioski/${drafts[0].id}` : '/wnioski' },
    { label: 'Uzupełnij braki', hint: 'Sprawdź wymagania i uzupełnij brakujące informacje.', done: anyFeedback, to: drafts[0] ? `/wnioski/${drafts[0].id}` : '/wnioski' },
    { label: 'Sprawdź jakość', hint: 'Sprawdź jakość wniosku przed złożeniem.', done: anyReview, to: drafts[0] ? `/wnioski/${drafts[0].id}/ocena` : '/wnioski' },
  ]
  const nextStep = journey.find((j) => !j.done)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 pt-2 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-[clamp(2.25rem,1.5rem+2.6vw,3.5rem)] font-normal leading-[1.05] text-navy">
            Dzień dobry{p?.name ? ',' : '!'}
            {p?.name && <span className="ib-sub block">{p.name}</span>}
          </h1>
          {sample && <p className="mt-3"><span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">DEMO · przykładowy projekt – organizacja i dane są fikcyjne</span></p>}
        </div>
        <div className="flex flex-col items-start gap-4 md:items-end">
          <p className="font-display text-sm leading-6 text-navy-500 md:text-right">{new Date().toLocaleDateString(locale(), { weekday: 'long' })}<br />{new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <ArrowButton onClick={() => nav('/finansowanie')}>Znajdź finansowanie</ArrowButton>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="flex flex-col p-2">
          <div className="ib-well flex-1 p-5">
            <div className="flex items-center justify-between"><p className="font-display text-sm text-navy-500">Gotowość organizacji</p><Building2 className="h-4 w-4 text-navy-300" /></div>
            <p className="ib-num mt-3 text-[3.25rem] font-light leading-none text-navy">{comp.pct}<span className="ib-sub">%</span></p>
            <Progress value={comp.pct} className="mt-4" />
          </div>
          <div className="px-4 pb-3 pt-3">
            <p className="text-xs leading-relaxed text-navy-500">{!p ? 'Nie masz jeszcze profilu.' : comp.missingRequired.length ? `Brakuje wymaganych: ${comp.missingRequired.slice(0, 3).map((f) => f.label.toLowerCase()).join(', ')}${comp.missingRequired.length > 3 ? '…' : ''}` : comp.missingOptional.length ? `Wymagane informacje są kompletne. Warto dodać: ${comp.missingOptional.slice(0, 2).map((f) => f.label.toLowerCase()).join(', ')}${comp.missingOptional.length > 2 ? '…' : ''}.` : 'Profil jest kompletny.'}</p>
            <Link to="/profil" className="tap mt-2 inline-block text-xs font-medium text-teal-700 hover:underline">{p ? 'Zobacz profil →' : 'Utwórz profil →'}</Link>
          </div>
        </Card>
        <NextSteps fallback={nextStep ? { text: nextStep.hint, to: nextStep.to, action: nextStep.label } : undefined} />
      </div>

      <ProjectCard />
      {sample && state.demoCase === 'senior' && <NetworkSummary />}

      {drafts.length > 0 && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Twoje wnioski</CardTitle>
            <Link to="/wnioski" className="text-sm font-medium text-teal-700 hover:underline">Wszystkie</Link>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-navy-100">
              {drafts.map((a) => {
                const o = getOpportunity(a.opportunityId)
                if (!visible(o)) return null
                const pr = draftContext(a, state).progress
                return (
                  <li key={a.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <Link to={`/wnioski/${a.id}`} className="font-medium text-navy hover:text-teal-700">{a.title}</Link>
                      <p className="truncate text-xs text-navy-500">{o.name}{!o.unknown?.includes('termin') && <> · termin {deadlineLabel(o.deadline)}</>}</p>
                    </div>
                    <div className="flex items-center gap-3 sm:w-48"><Progress value={pr.pct} /><span className="w-10 text-right text-sm font-medium tabular-nums text-navy">{pr.pct}%</span></div>
                    <Link to={`/wnioski/${a.id}`}><Button size="sm" variant="ghost">Kontynuuj <ArrowRight className="h-4 w-4" /></Button></Link>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      <LiveDashboard own={upcoming} />

      <Card className="ib-ink flex flex-col gap-4 !border-0 p-6 sm:flex-row sm:items-center">
        <Sparkles className="h-5 w-5 shrink-0 text-[#8DB4FF]" />
        <p className="flex-1 font-display text-[0.9375rem] font-light leading-relaxed text-white/85">Zapytaj asystenta grantowego, np. „Czy możemy złożyć wniosek jako grupa nieformalna?” albo „Czego brakuje w naszym wniosku?”</p>
        <Link to="/asystent"><Button size="sm" className="bg-white !text-navy hover:bg-white/90">Otwórz asystenta</Button></Link>
      </Card>

      {(recent.length > 0 || p) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {recent.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Ostatnio przeglądane</CardTitle></CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2">
                  {recent.map((o) => (
                    <Link key={o.id} to={`/finansowanie/${o.id}`} className="pressable ib-well block p-4 transition-colors hover:bg-navy-100/70">
                      <p className="font-medium text-navy">{o.name}</p>
                      <p className="mt-0.5 text-xs text-navy-500">{o.funder}</p>
                      {sample && matches[o.id] && <EligibilityBadge value={matches[o.id].eligibility} className="mt-2" />}
                    </Link>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
          {sample && p?.orgType === 'grupa_nieformalna' && (
            <Card className="p-5">
              <p className="flex items-center gap-2 font-semibold text-navy"><Handshake className="h-4 w-4 text-violet-600" /> Jesteście grupą nieformalną</p>
              <ul className="mt-3 space-y-2 text-sm text-navy-600">
                <li className="flex items-center gap-2"><Circle className="h-2.5 w-2.5 shrink-0 fill-teal-500 text-teal-500" /><span>Samodzielnie: <b>{DEMO_OPPS.filter((o) => o.status !== 'zamkniety' && matches[o.id]?.informalGroup.mode === 'direct').length}</b></span></li>
                <li className="flex items-center gap-2"><Circle className="h-2.5 w-2.5 shrink-0 fill-violet-500 text-violet-500" /><span>Z organizacją partnerską: <b>{DEMO_OPPS.filter((o) => o.status !== 'zamkniety' && matches[o.id]?.informalGroup.mode === 'with_partner').length}</b></span></li>
                <li className="flex items-center gap-2"><Circle className="h-2.5 w-2.5 shrink-0 fill-navy-300 text-navy-300" /><span>Niedostępne: <b>{DEMO_OPPS.filter((o) => o.status !== 'zamkniety' && matches[o.id]?.informalGroup.mode === 'not_eligible').length}</b></span></li>
              </ul>
              <p className="mt-2 text-xs text-navy-400">Przykładowe (fikcyjne) nabory.</p>
            </Card>
          )}
          {p && <LegalPathways profile={p} compact />}
        </div>
      )}
    </div>
  )
}
