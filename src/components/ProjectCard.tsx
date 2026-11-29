import { Link } from 'react-router-dom'
import { ArrowRight, FlaskConical, Handshake, Search, Sparkles } from 'lucide-react'
import { Badge, Button, Card, Progress } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { formatPLN } from '@/lib/format'
import { ZAKATEK_TARGETS } from '@/data/demoZakatek'

/** Ilustracja ogrodu deszczowego (dekoracyjna): krople, rośliny rodzime, warstwa wody w podłożu. */
export function RainGardenArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 150" className={className} aria-hidden="true" role="presentation">
      <defs>
        <linearGradient id="rg-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#DCE8FB" /><stop offset="1" stopColor="#F3F7FE" /></linearGradient>
        <linearGradient id="rg-soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#12306B" /><stop offset="1" stopColor="#0A1F44" /></linearGradient>
        <linearGradient id="rg-water" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2F6BFF" stopOpacity=".9" /><stop offset="1" stopColor="#8DB4FF" stopOpacity=".9" /></linearGradient>
      </defs>
      <rect width="240" height="150" rx="22" fill="url(#rg-sky)" />
      {[[40, 18], [78, 30], [120, 14], [160, 26], [200, 16], [60, 46], [180, 44]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} q4 7 0 10 q-4 -3 0 -10z`} fill="#2F6BFF" opacity=".55" />
      ))}
      <path d="M0 104 Q60 92 120 100 T240 98 V150 H0z" fill="url(#rg-soil)" />
      <path d="M58 112 Q120 132 182 112 Q120 124 58 112z" fill="url(#rg-water)" />
      {[[48, 0.9], [70, 1.1], [96, 0.8], [146, 1], [170, 1.2], [194, 0.85]].map(([x, s], i) => (
        <g key={i} transform={`translate(${x} 104) scale(${s})`}>
          <path d="M0 0 C-2 -14 -10 -20 -16 -22 C-8 -14 -6 -8 0 0z" fill="#41A35E" />
          <path d="M0 0 C2 -16 10 -22 16 -24 C8 -15 6 -8 0 0z" fill="#2E8B57" />
          <path d="M0 0 V-26" stroke="#2E8B57" strokeWidth="2" />
          <circle cx="0" cy="-28" r="3.2" fill={i % 2 ? '#8DB4FF' : '#F2C94C'} />
        </g>
      ))}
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
  const zakatek = workspace === 'sample' && state.demoCase === 'zakatek'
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
            <p className="ib-eyebrow">Bieżący projekt</p>
            {zakatek && <Badge tone="amber" icon={<FlaskConical className="h-3 w-3" />}>Demo – dane ilustracyjne</Badge>}
          </div>
          <h2 className="mt-2 text-2xl font-bold leading-tight text-navy">{p.projectTitle}</h2>
          {p.projectLocation && <p className="mt-1 text-sm text-navy-500">{p.projectLocation}</p>}
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div><p className="text-xs font-semibold uppercase tracking-[0.08em] text-navy-500">Potrzebne finansowanie</p><p className="mt-1 text-2xl font-bold tabular-nums text-navy">{p.fundingNeeded ? formatPLN(p.fundingNeeded) : '—'}</p></div>
            <div><p className="text-xs font-semibold uppercase tracking-[0.08em] text-navy-500">Budżet w bazie treści</p><p className="mt-1 text-2xl font-bold tabular-nums text-navy">{total ? formatPLN(total) : '—'}</p>{total > 0 && <p className="text-xs text-navy-500">{lines.length} pozycji{p.fundingNeeded && total === p.fundingNeeded ? ' · zgodny z potrzebą' : ''}</p>}</div>
            <div><p className="text-xs font-semibold uppercase tracking-[0.08em] text-navy-500">Opis projektu</p><p className="mt-1 text-2xl font-bold tabular-nums text-navy">{pct}%</p><Progress value={pct} className="mt-1.5" /></div>
          </div>
          {total > 0 && (
            <ul className="mt-5 space-y-1.5" aria-label="Budżet projektu">
              {lines.map((l) => (
                <li key={l.name} className="grid grid-cols-[1fr_auto] items-center gap-3 text-sm">
                  <span className="min-w-0"><span className="block truncate text-navy-700">{l.name}</span><span className="mt-1 block h-1.5 rounded bg-navy-100"><i className="ib-grad-progress block h-full rounded" style={{ width: `${Math.round((l.amount / total) * 100)}%` }} /></span></span>
                  <span className="tabular-nums font-medium text-navy">{formatPLN(l.amount)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <Link to="/finansowanie"><Button size="sm"><Search className="h-4 w-4" /> Szukaj finansowania</Button></Link>
            <Link to="/asystent"><Button size="sm" variant="outline"><Sparkles className="h-4 w-4" /> Asystent projektu</Button></Link>
            {zakatek && <Link to="/siec"><Button size="sm" variant="outline"><Handshake className="h-4 w-4" /> Partnerzy biznesowi</Button></Link>}
          </div>
        </div>
        {zakatek && (
          <div className="flex flex-col gap-4 border-t border-white/60 bg-white/40 p-6 lg:border-l lg:border-t-0">
            <RainGardenArt className="w-full" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-navy-500">Rezultaty docelowe (ilustracyjne)</p>
              <ul className="mt-2 space-y-1.5 text-sm">{ZAKATEK_TARGETS.map((t) => <li key={t.label} className="flex items-baseline gap-2"><b className="whitespace-nowrap tabular-nums text-navy">{t.value}</b><span className="text-navy-600">{t.label}</span></li>)}</ul>
              <p className="mt-2 text-xs text-navy-400">Cele, nie zmierzone efekty.</p>
            </div>
            <Link to="/przyklady/nabory" className="tap inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline">Przykładowe nabory dla projektu <ArrowRight className="h-4 w-4" /></Link>
          </div>
        )}
      </div>
    </Card>
  )
}
