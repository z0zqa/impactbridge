import { tr } from '@/lib/edition'
import { AlertOctagon, ArrowRight, CircleHelp, Lightbulb, ListChecks, CheckCircle2 } from 'lucide-react'
import type { MatchResult } from '@/types'
import { Progress } from './ui'
import { cn } from '@/lib/format'

/** Pełne, jawne uzasadnienie wyniku dopasowania (6 elementów wymaganych przez produkt). */
export function MatchExplanation({ m, compact }: { m: MatchResult; compact?: boolean }) {
  const ok = m.checks.filter((c) => c.status === 'spelnione')
  const verify = m.checks.filter((c) => c.status === 'do_weryfikacji')
  const fail = m.checks.filter((c) => c.status === 'niespelnione' && c.mandatory)
  return (
    <div className={cn('grid gap-5', compact ? 'md:grid-cols-2' : 'lg:grid-cols-2')}>
      <div>
        <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-navy"><ListChecks className="h-4 w-4 text-teal-600" />{tr(' 1. Dopasowanie do projektu: ', ' 1. Project fit: ')}{m.score}/100</p>
        <div className="space-y-2.5">
          {m.components.map((c) => (
            <div key={c.id}>
              <div className="flex justify-between text-xs"><span className="font-medium text-navy-600">{c.label}</span><span className="text-navy-500">{c.points}/{c.max}</span></div>
              <Progress value={(c.points / c.max) * 100} className="mt-1 h-1.5" tone="navy" />
              {!compact && <p className="mt-1 text-xs text-navy-400">{c.explanation}</p>}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-navy-400">{tr('Dopasowanie do projektu pokazuje, na ile nabór odpowiada Waszemu profilowi. Nie jest oceną kwalifikowalności ani prognozą decyzji grantodawcy.', 'Project fit shows how well the call matches your profile. It is not an eligibility assessment or a prediction of the funder’s decision.')}</p>
      </div>
      <div className="space-y-4 text-sm">
        <Block icon={<Lightbulb className="h-4 w-4 text-teal-600" />} title={tr('2. Dlaczego ten nabór jest istotny', '2. Why this call is relevant')} items={m.relevanceReasons.length ? m.relevanceReasons : [tr('Niewielka zbieżność z profilem.', 'Little overlap with the profile.')]} />
        <Block icon={<CheckCircle2 className="h-4 w-4 text-teal-600" />} title={tr(`3. Wymogi, które już spełniacie (${ok.length})`, `3. Requirements you already meet (${ok.length})`)} items={ok.map((c) => c.label)} empty="Brak potwierdzonych wymogów." />
        <Block icon={<CircleHelp className="h-4 w-4 text-amber-600" />} title={tr(`4. Do weryfikacji (${verify.length})`, `4. To verify (${verify.length})`)} items={verify.map((c) => c.label)} empty="Brak." />
        <Block icon={<AlertOctagon className="h-4 w-4 text-red-600" />} title={tr(`5. Niespełnione wymogi (${fail.length})`, `5. Unmet requirements (${fail.length})`)} items={fail.map((c) => `${c.label}: ${c.detail}`)} empty="Brak niespełnionych wymogów obowiązkowych." danger={fail.length > 0} />
        <Block icon={<ArrowRight className="h-4 w-4 text-navy" />} title={tr('6. Co zrobić dalej', '6. What to do next')} items={m.nextSteps} ordered />
      </div>
    </div>
  )
}

function Block({ icon, title, items, empty, ordered, danger }: { icon: React.ReactNode; title: string; items: string[]; empty?: string; ordered?: boolean; danger?: boolean }) {
  const L = ordered ? 'ol' : 'ul'
  return (
    <div>
      <p className="mb-1 flex items-center gap-1.5 font-semibold text-navy">{icon}{title}</p>
      {items.length ? (
        <L className={cn('space-y-1 pl-5 text-navy-600', ordered ? 'list-decimal' : 'list-disc', danger && 'text-red-700')}>
          {items.map((t, i) => <li key={i}>{t}</li>)}
        </L>
      ) : <p className="pl-5 text-navy-400">{empty}</p>}
    </div>
  )
}
