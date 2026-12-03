import { tr } from '@/lib/edition'
import { Link } from 'react-router-dom'
import { CalendarClock, Coins, Landmark, Star, Users } from 'lucide-react'
import { Badge, Button, Card, ScoreRing } from '@/components/ui'
import type { LiveOpportunity } from '@/lib/live/types'
import { INFORMAL_LABELS, applicantList } from '@/lib/live/types'
import { NO_DATA, type LiveMatch } from '@/lib/live/matching'
import { EligBadge, LiveStatusBadge, RecBadge, SourceButtons, StaleWarning, GrantAmount, fmtDate } from './shared'
import { cn } from '@/lib/format'

export function GrantCard({ o, m, saved, onSave, compare, onCompare, onVerified }: {
  o: LiveOpportunity; m: LiveMatch; saved: boolean; onSave: () => void; compare: boolean; onCompare: () => void
  onVerified: (o: LiveOpportunity, info: { changed: string[]; ok: boolean; error?: string }) => void
}) {
  const unavailable = m.recommendation === 'niedostepny'
  return (
    <Card className={cn('p-5', unavailable && 'bg-surface/70')}>
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <RecBadge r={m.recommendation} />
            <LiveStatusBadge s={o.status} />
            {!unavailable && <EligBadge r={m.eligibility} />}
            {o.verification_status === 'konflikt_zrodel' && <Badge tone="amber">{tr('Rozbieżne źródła', 'Conflicting sources')}</Badge>}
            {!(o.sources ?? []).some((s) => s.official) && (o.sources ?? []).length > 0 && <Badge tone="amber">{tr('Niepotwierdzone u grantodawcy', 'Not confirmed with the funder')}</Badge>}
          </div>
          <Link to={`/granty/${o.id}`} className="mt-2 block text-lg font-semibold text-navy hover:text-teal-700">{o.call_name ?? o.programme_name}</Link>
          <p className="text-sm text-navy-500">{[o.programme_name !== o.call_name ? o.programme_name : null, o.call_reference].filter(Boolean).join(' · ')}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-navy-600">
            <span className="flex items-center gap-1.5"><Landmark className="h-4 w-4 text-navy-400" />{o.institution ?? 'instytucja nieznana'}</span>
            <span className="flex items-center gap-1.5"><Coins className="h-4 w-4 text-navy-400" /><GrantAmount o={o} target={m.financial.needCurrency} />{o.grant_min != null || o.grant_max != null ? tr(' na projekt', ' per project') : ''}</span>
            <span className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-navy-400" />{tr('termin: ', 'deadline: ')}{o.deadline ? fmtDate(o.deadline) : 'niepotwierdzony'}</span>
            <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-navy-400" />{(o.eligible_applicants ?? []).length ? applicantList(o.eligible_applicants) : tr('wnioskodawcy: do sprawdzenia w regulaminie', 'applicants: check the rules')}</span>
          </div>
          {m.informalPath !== 'nie_dotyczy' && <p className="mt-1.5 text-xs font-medium text-violet-800">{INFORMAL_LABELS[m.informalPath]}</p>}
          <p className={cn('mt-3 text-sm', unavailable ? 'text-red-800' : 'text-navy-700')}>{m.summary}</p>
          {!unavailable && (
            <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
              <details className="rounded-lg bg-canvas p-2.5"><summary className="cursor-pointer font-medium text-navy">{tr('Dlaczego pasuje?', 'Why it fits')}</summary><ul className="mt-1 space-y-0.5 text-navy-600">{m.why.length ? m.why.map((x) => <li key={x}>• {x}</li>) : <li>{tr('Brak wyraźnych podobieństw w dostępnych danych.', 'No clear similarities in the available data.')}</li>}</ul></details>
              <details className="rounded-lg bg-canvas p-2.5"><summary className="cursor-pointer font-medium text-navy">{tr('Co może być problemem?', 'What could be a problem?')}</summary><ul className="mt-1 space-y-0.5 text-navy-600">{m.problems.length ? m.problems.map((x) => <li key={x}>• {x}</li>) : <li>{tr('Nie wykryto potwierdzonych przeszkód.', 'No confirmed obstacles found.')}</li>}</ul></details>
              <details className="rounded-lg bg-canvas p-2.5"><summary className="cursor-pointer font-medium text-navy">{tr('Co trzeba sprawdzić?', 'What needs checking?')}</summary><ul className="mt-1 space-y-0.5 text-navy-600">{m.missing.length ? m.missing.map((x) => <li key={x}>• {x}</li>) : <li>{tr('Nic – wszystkie warunki są potwierdzone.', 'Nothing – all conditions are confirmed.')}</li>}</ul></details>
              <details className="rounded-lg bg-canvas p-2.5"><summary className="cursor-pointer font-medium text-navy">{tr('Jak aplikować?', 'How to apply?')}</summary><ul className="mt-1 space-y-0.5 text-navy-600">{m.howToApply.map((x) => <li key={x}>• {x}</li>)}</ul></details>
            </div>
          )}
          <div className="mt-3"><StaleWarning o={o} /></div>
        </div>
        <div className="flex shrink-0 flex-row items-center gap-3 md:w-40 md:flex-col md:items-stretch">
          {m.relevance != null
            ? <div className="flex flex-col items-center"><ScoreRing value={m.relevance} /><span className="mt-1 text-center text-xs text-navy-500">{tr('dopasowanie do projektu', 'project fit')}</span></div>
            : <p className="text-center text-xs text-navy-500">{unavailable ? tr('Bez oceny dopasowania – warunek obowiązkowy niespełniony.', 'No match score – a mandatory condition is not met.') : NO_DATA}</p>}
          <Button size="sm" variant={saved ? 'soft' : 'outline'} onClick={onSave} aria-pressed={saved}><Star className={cn('h-3.5 w-3.5', saved && 'fill-amber-400 text-amber-500')} /> {saved ? 'Zapisany' : tr('Zapisz', 'Save')}</Button>
          <label className="flex items-center gap-1.5 text-xs text-navy-600"><input type="checkbox" checked={compare} onChange={onCompare} className="h-4 w-4 accent-teal-600" />{tr(' Porównaj', ' Compare')}</label>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-navy-100 pt-3">
        <SourceButtons o={o} onVerified={onVerified} />
        <Link to={`/granty/${o.id}`} className="ml-auto"><Button size="sm">{unavailable ? tr('Szczegóły', 'Details') : tr('Szczegóły i wniosek', 'Details and application')}</Button></Link>
      </div>
      <p className="mt-2 text-xs text-navy-400">{tr('Sprawdzono', 'Checked')}: {fmtDate(o.last_checked_at)} · {o.status_reason}</p>
    </Card>
  )
}
