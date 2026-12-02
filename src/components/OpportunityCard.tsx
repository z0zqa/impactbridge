import { formatMoney } from '@/lib/currency/format'
import { tr } from '@/lib/edition'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, ChevronDown, Coins, MapPin, Star, ArrowRight } from 'lucide-react'
import type { MatchResult, Opportunity } from '@/types'
import { Badge, Button, Card, ScoreRing } from './ui'
import { CheckRow, DemoBanner, EligibilityBadge, InformalBadge, OpportunityStatusBadge } from './domain'
import { cn, deadlineLabel, daysUntil, formatDate } from '@/lib/format'
import { useStore } from '@/store/AppStore'
import { MatchExplanation } from './MatchExplanation'

export function OpportunityCard({ o, m, compareSelected, onToggleCompare, isInformal }: {
  o: Opportunity
  m?: MatchResult
  compareSelected: boolean
  onToggleCompare: () => void
  isInformal: boolean
}) {
  const { state, toggleFavorite } = useStore()
  const [open, setOpen] = useState(false)
  const fav = state.favorites.includes(o.id)
  const days = daysUntil(o.deadline)
  const counts = m ? {
    ok: m.checks.filter((c) => c.status === 'spelnione').length,
    verify: m.checks.filter((c) => c.status === 'do_weryfikacji').length,
    fail: m.checks.filter((c) => c.status === 'niespelnione' && c.mandatory).length,
  } : null

  return (
    <Card className={cn('overflow-hidden transition-shadow hover:shadow-pop', o.status === 'zamkniety' && 'opacity-80')}>
      <div className="p-5">
        <div className="flex items-start gap-4">
          {m && (
            <div className="hidden flex-col items-center gap-1 sm:flex">
              <ScoreRing value={m.score} />
              <span className="text-xs font-medium uppercase tracking-wide text-navy-400">{tr('dopasowanie', 'match')}</span>
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <DemoBanner compact />
              <OpportunityStatusBadge status={o.status} />
            </div>
            <Link to={`/finansowanie/${o.id}`} className="mt-2 block text-lg font-semibold leading-snug text-navy hover:text-teal-700">{o.name}</Link>
            <p className="text-sm text-navy-500">{o.funder} <span className="text-navy-300">{tr('· organizacja fikcyjna', '· fictional organisation')}</span></p>
          </div>
          <button onClick={() => toggleFavorite(o.id)} className={cn('rounded-lg p-2 transition-colors', fav ? 'text-amber-500 hover:bg-amber-50' : 'text-navy-300 hover:bg-navy-50 hover:text-navy-500')} aria-label={fav ? tr('Usuń z ulubionych', 'Unstar') : tr('Dodaj do ulubionych', 'Star')} aria-pressed={fav}>
            <Star className={cn('h-5 w-5', fav && 'fill-current')} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-navy-600">{o.shortDescription}</p>

        <div className="mt-4 grid gap-2 text-sm text-navy-600 sm:grid-cols-3">
          <span className="flex items-center gap-1.5"><Coins className="h-4 w-4 text-navy-400" />{formatMoney(o.minGrant, o.currency ?? 'PLN')} – {formatMoney(o.maxGrant, o.currency ?? 'PLN')}</span>
          <span className={cn('flex items-center gap-1.5', days >= 0 && days < 14 && 'font-medium text-amber-700')}><CalendarClock className="h-4 w-4 text-navy-400" />{formatDate(o.deadline)} ({deadlineLabel(o.deadline)})</span>
          <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-navy-400" />{o.geography.scope === 'cała Polska' ? tr('Cała Polska', 'All of Poland') : (o.geography.voivodeships ?? []).join(', ')}</span>
        </div>

        {m && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-2 sm:hidden"><ScoreRing value={m.score} size={40} /></span>
            <EligibilityBadge value={m.eligibility} />
            <InformalBadge mode={m.informalGroup.mode} className={cn(!isInformal && 'opacity-70')} />
            {counts && (
              <span className="text-xs text-navy-500">
                {tr('Wymogi', 'Requirements')}: <b className="text-teal-700">{counts.ok} {tr('spełnione', 'met')}</b> · <b className="text-amber-700">{counts.verify} {tr('do weryfikacji', 'to verify')}</b> · <b className="text-red-700">{counts.fail} {tr('niespełnione', 'not met')}</b>
              </span>
            )}
          </div>
        )}
        {m && m.relevanceReasons.length > 0 && (
          <p className="mt-3 rounded-lg bg-canvas px-3 py-2 text-sm text-navy-600"><span className="font-medium text-navy">{tr('Dlaczego pasuje: ', 'Why it fits: ')}</span>{m.relevanceReasons[0]}</p>
        )}
      </div>

      {m && open && (
        <div className="border-t border-navy-100 bg-canvas/60 p-5">
          <MatchExplanation m={m} compact />
          <div className="mt-4">
            <p className="mb-1 text-sm font-semibold text-navy">{tr('Wymogi formalne', 'Formal requirements')}</p>
            <ul className="divide-y divide-navy-100">{m.checks.map((c) => <CheckRow key={c.id} check={c} />)}</ul>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-navy-100 px-5 py-3">
        {m && (
          <Button variant="ghost" size="sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />{open ? tr('Zwiń analizę', 'Collapse analysis') : tr('Pokaż analizę dopasowania', 'Show fit analysis')}
          </Button>
        )}
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm text-navy-600">
          <input type="checkbox" checked={compareSelected} onChange={onToggleCompare} className="h-4 w-4 rounded border-navy-200 accent-teal-600" />{tr(' Porównaj', ' Compare')}
        </label>
        <Link to={`/finansowanie/${o.id}`}><Button size="sm" variant="outline">{tr('Szczegóły ', 'Details ')}<ArrowRight className="h-4 w-4" /></Button></Link>
      </div>
      {o.status === 'zamkniety' && <div className="bg-navy-50 px-5 py-2 text-xs text-navy-500"><Badge>{tr('Zamknięty', 'Closed')}</Badge>{tr(' Nabór zakończony – pokazujemy go, aby można było obserwować kolejne edycje.', ' Call ended – shown so you can follow future rounds.')}</div>}
    </Card>
  )
}
