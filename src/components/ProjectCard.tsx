import { tr } from '@/lib/edition'
import { Link } from 'react-router-dom'
import { ArrowRight, FlaskConical, Handshake, Search, Sparkles } from 'lucide-react'
import { Badge, Button, Card, Progress } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { formatPLN } from '@/lib/format'
import { SENIOR_TARGETS } from '@/data/demoSenior'

/** Ilustracja projektu „Srebrny Krok” (dekoracyjna): parkowa alejka, drzewa i dwie osoby z kijkami do nordic walking. */
export function SeniorWalkArt({ className }: { className?: string }) {
  const walker = (x: number, s: number, shirt: string, k: number) => (
    <g key={k} transform={`translate(${x} 112) scale(${s})`} strokeLinecap="round" strokeLinejoin="round">
      {/* kijki */}
      <path d="M-9 -24 L-16 2" stroke="#0A1F44" strokeWidth="1.8" />
      <path d="M9 -22 L17 2" stroke="#0A1F44" strokeWidth="1.8" />
      {/* nogi w kroku */}
      <path d="M0 -12 L-7 2 M0 -12 L7 2" stroke="#12306B" strokeWidth="4" />
      {/* tułów i ręce */}
      <path d="M0 -12 L1 -32" stroke={shirt} strokeWidth="9" />
      <path d="M1 -29 L-9 -24 M1 -29 L9 -22" stroke={shirt} strokeWidth="3.5" />
      {/* głowa i siwe włosy */}
      <circle cx="1.5" cy="-39" r="5.5" fill="#F3D7C2" />
      <path d="M-4 -40 Q1.5 -48 7 -40 Q2 -43 -4 -40z" fill="#E6EAF2" />
    </g>
  )
  return (
    <svg viewBox="0 0 240 150" className={className} aria-hidden="true" role="presentation">
      <defs>
        <linearGradient id="sw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#DCE8FB" /><stop offset="1" stopColor="#F3F7FE" /></linearGradient>
        <linearGradient id="sw-path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C9D6EE" /><stop offset="1" stopColor="#AFC1E3" /></linearGradient>
      </defs>
      <rect width="240" height="150" rx="22" fill="url(#sw-sky)" />
      <circle cx="196" cy="34" r="14" fill="#F2C94C" opacity=".85" />
      {[[28, 1.1], [62, 0.8], [214, 1], [176, 0.75]].map(([x, s], i) => (
        <g key={i} transform={`translate(${x} 104) scale(${s})`}>
          <path d="M0 0 V-22" stroke="#12306B" strokeWidth="4" />
          <circle cx="0" cy="-34" r="16" fill={i % 2 ? '#41A35E' : '#2E8B57'} />
          <circle cx="-9" cy="-26" r="10" fill={i % 2 ? '#2E8B57' : '#41A35E'} />
        </g>
      ))}
      <path d="M0 104 Q60 96 120 102 T240 100 V150 H0z" fill="#41A35E" opacity=".35" />
      <path d="M40 150 Q110 112 236 106 L240 116 Q130 124 92 150z" fill="url(#sw-path)" />
      {walker(104, 1, '#2F6BFF', 0)}
      {walker(140, 0.92, '#14B8A6', 1)}
    </svg>
  )
}

/**
 * Bieżący projekt na dashboardzie: tytuł, potrzebne finansowanie, budżet z bazy treści (suma pozycji),
 * rezultaty docelowe (w scenariuszu demo – ilustracyjne) i postęp opisu projektu.
 */
export function ProjectCard() {
  const { state, workspace } = useStore()
  const p = state.profile
  if (!p?.projectTitle) return null
  const showcase = workspace === 'sample' && state.demoCase === 'senior'
  const lines = state.content.budget.map((b) => ({ name: b.name, amount: (b.qty ?? 0) * (b.unitPrice ?? 0) })).filter((b) => b.amount > 0)
  const total = lines.reduce((a, b) => a + b.amount, 0)
  const basic = ['title', 'problem', 'objectives', 'target', 'activities', 'timeline', 'results', 'indicators', 'sustainability', 'team', 'budget', 'risks'] as const
  const filled = basic.filter((id) => state.content.blocks[id]?.content.trim()).length
  const pct = Math.round((filled / basic.length) * 100)
  return (
    <Card className="overflow-hidden p-0">
      <div className="grid gap-0 lg:grid-cols-[1fr_280px]">
        <div className="p-6">
          <div className="flex flex-wrap items-center gap-2">
            <p className="ib-eyebrow">{tr('Bieżący projekt', 'Current project')}</p>
            {showcase && <Badge tone="amber" icon={<FlaskConical className="h-3 w-3" />}>{tr('Demo – dane ilustracyjne', 'Demo – illustrative data')}</Badge>}
          </div>
          <h2 className="mt-2 text-[1.75rem] font-normal leading-tight text-navy">{p.projectTitle}</h2>
          {p.projectLocation && <p className="mt-1 text-sm text-navy-500">{p.projectLocation}</p>}
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div><p className="font-display text-sm text-navy-500">{tr('Potrzebne finansowanie', 'Funding needed')}</p><p className="ib-num mt-1 text-[2rem] font-light leading-tight text-navy">{p.fundingNeeded ? formatPLN(p.fundingNeeded) : '—'}</p></div>
            <div><p className="font-display text-sm text-navy-500">{tr('Budżet w bazie treści', 'Budget in the content base')}</p><p className="ib-num mt-1 text-[2rem] font-light leading-tight text-navy">{total ? formatPLN(total) : '—'}</p>{total > 0 && <p className="text-xs text-navy-500">{lines.length} {tr('pozycji', 'items')}{p.fundingNeeded && total === p.fundingNeeded ? tr(' · zgodny z potrzebą', ' · matches the need') : ''}</p>}</div>
            <div><p className="font-display text-sm text-navy-500">{tr('Opis projektu', 'Project description')}</p><p className="ib-num mt-1 text-[2rem] font-light leading-tight text-navy">{pct}%</p><Progress value={pct} className="mt-1.5" /></div>
          </div>
          {total > 0 && (
            <ul className="mt-5 space-y-1.5" aria-label={tr('Budżet projektu', 'Project budget')}>
              {lines.map((l) => (
                <li key={l.name} className="grid grid-cols-[1fr_auto] items-center gap-3 text-sm">
                  <span className="min-w-0"><span className="block truncate text-navy-700">{l.name}</span><span className="mt-1.5 block h-1 rounded-full bg-navy-100"><i className="ib-grad-progress block h-full rounded-full" style={{ width: `${Math.round((l.amount / total) * 100)}%` }} /></span></span>
                  <span className="tabular-nums font-medium text-navy">{formatPLN(l.amount)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/finansowanie"><Button size="sm"><Search className="h-4 w-4" />{tr(' Szukaj finansowania', ' Find funding')}</Button></Link>
            <Link to="/asystent"><Button size="sm" variant="outline"><Sparkles className="h-4 w-4" />{tr(' Asystent projektu', ' Project assistant')}</Button></Link>
            {showcase && <Link to="/siec"><Button size="sm" variant="outline"><Handshake className="h-4 w-4" />{tr(' Partnerzy biznesowi', ' Business partners')}</Button></Link>}
          </div>
        </div>
        {showcase && (
          <div className="ib-well m-2 flex flex-col gap-4 p-5">
            <SeniorWalkArt className="w-full rounded-[1.25rem]" />
            <div>
              <p className="font-display text-sm text-navy-500">{tr('Rezultaty docelowe (ilustracyjne)', 'Target results (illustrative)')}</p>
              <ul className="mt-2 space-y-1.5 text-sm">{SENIOR_TARGETS.map((t) => <li key={t.label} className="flex items-baseline gap-2"><b className="whitespace-nowrap tabular-nums text-navy">{t.value}</b><span className="text-navy-600">{t.label}</span></li>)}</ul>
              <p className="mt-2 text-xs text-navy-400">{tr('Cele, nie zmierzone efekty.', 'Targets, not measured results.')}</p>
            </div>
            <Link to="/przyklady/nabory" className="tap inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline">{tr('Przykładowe nabory dla projektu ', 'Sample calls for the project ')}<ArrowRight className="h-4 w-4" /></Link>
          </div>
        )}
      </div>
    </Card>
  )
}
