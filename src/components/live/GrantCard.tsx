import { Link } from 'react-router-dom'
import { CalendarClock, Coins, Landmark, Star, Users } from 'lucide-react'
import { Badge, Button, Card, ScoreRing } from '@/components/ui'
import type { LiveOpportunity } from '@/lib/live/types'
import { INFORMAL_LABELS } from '@/lib/live/types'
import type { LiveMatch } from '@/lib/live/matching'
import { EligBadge, LiveStatusBadge, SourceButtons, StaleWarning, fmtAmount, fmtDate } from './shared'
import { cn } from '@/lib/format'

export function GrantCard({ o, m, saved, onSave, compare, onCompare, onVerified }: {
  o: LiveOpportunity; m: LiveMatch; saved: boolean; onSave: () => void; compare: boolean; onCompare: () => void
  onVerified: (o: LiveOpportunity, info: { changed: string[]; ok: boolean; error?: string }) => void
}) {
  return (
    <Card className={cn('p-5', m.eligibility === 'FAIL' && 'opacity-90')}>
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <LiveStatusBadge s={o.status} />
            <EligBadge r={m.eligibility} />
            {o.verification_status === 'konflikt_zrodel' && <Badge tone="amber">Rozbieżne źródła</Badge>}
            {(o.sources ?? []).some((s) => !s.official) && !(o.sources ?? []).some((s) => s.official) && <Badge tone="amber">Tylko źródło pośrednie</Badge>}
          </div>
          <Link to={`/granty/${o.id}`} className="mt-2 block text-[17px] font-semibold text-navy hover:text-teal-700">{o.call_name ?? o.programme_name}</Link>
          <p className="text-sm text-navy-500">{o.programme_name && o.programme_name !== o.call_name ? `${o.programme_name} · ` : ''}{o.call_reference ? `${o.call_reference} · ` : ''}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-navy-600">
            <span className="flex items-center gap-1.5"><Landmark className="h-4 w-4 text-navy-400" />{o.institution ?? 'instytucja nieznana'}</span>
            <span className="flex items-center gap-1.5"><Coins className="h-4 w-4 text-navy-400" />{fmtAmount(o)}</span>
            <span className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-navy-400" />termin: {fmtDate(o.deadline)}</span>
            <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-navy-400" />{(o.eligible_applicants ?? []).length ? o.eligible_applicants!.join(', ') : 'wnioskodawcy: brak danych'}</span>
          </div>
          {m.informalPath !== 'nie_dotyczy' && <p className="mt-1.5 text-xs font-medium text-violet-800">{INFORMAL_LABELS[m.informalPath]}</p>}
          <p className="mt-3 text-sm text-navy-700">{m.summary}</p>
          <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
            <details className="rounded-lg bg-canvas p-2.5"><summary className="cursor-pointer font-medium text-navy">Dlaczego ten grant pasuje?</summary><ul className="mt-1 space-y-0.5 text-navy-600">{m.why.length ? m.why.map((x) => <li key={x}>• {x}</li>) : <li>Brak wyraźnych podobieństw w dostępnych danych.</li>}</ul></details>
            <details className="rounded-lg bg-canvas p-2.5"><summary className="cursor-pointer font-medium text-navy">Co może stanowić problem?</summary><ul className="mt-1 space-y-0.5 text-navy-600">{m.problems.length ? m.problems.map((x) => <li key={x}>• {x}</li>) : <li>Nie wykryto potwierdzonych przeszkód.</li>}</ul></details>
            <details className="rounded-lg bg-canvas p-2.5"><summary className="cursor-pointer font-medium text-navy">Jakie informacje musisz jeszcze uzupełnić?</summary><ul className="mt-1 space-y-0.5 text-navy-600">{m.missing.length ? m.missing.map((x) => <li key={x}>• {x}</li>) : <li>Brak.</li>}</ul></details>
            <details className="rounded-lg bg-canvas p-2.5"><summary className="cursor-pointer font-medium text-navy">Jak aplikować?</summary><ul className="mt-1 space-y-0.5 text-navy-600">{m.howToApply.map((x) => <li key={x}>• {x}</li>)}</ul></details>
          </div>
          <div className="mt-3"><StaleWarning o={o} /></div>
        </div>
        <div className="flex shrink-0 flex-row items-center gap-3 md:w-40 md:flex-col md:items-stretch">
          <div className="flex flex-col items-center"><ScoreRing value={m.relevance} /><span className="mt-1 text-center text-xs text-navy-500">trafność (nie szansa na dofinansowanie)</span></div>
          <Button size="sm" variant={saved ? 'soft' : 'outline'} onClick={onSave} aria-pressed={saved}><Star className={cn('h-3.5 w-3.5', saved && 'fill-amber-400 text-amber-500')} /> {saved ? 'Zapisany' : 'Zapisz'}</Button>
          <label className="flex items-center gap-1.5 text-xs text-navy-600"><input type="checkbox" checked={compare} onChange={onCompare} className="h-4 w-4 accent-teal-600" /> Porównaj</label>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-navy-100 pt-3">
        <SourceButtons o={o} onVerified={onVerified} />
        <Link to={`/granty/${o.id}`} className="ml-auto"><Button size="sm">Szczegóły i wniosek</Button></Link>
      </div>
      <p className="mt-2 text-[11px] text-navy-400">Sprawdzono: {fmtDate(o.last_checked_at)} · {o.status_reason}</p>
    </Card>
  )
}
