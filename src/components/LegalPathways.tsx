import { tr } from '@/lib/edition'
import { useState } from 'react'
import { ChevronDown, Landmark, Scale } from 'lucide-react'
import type { OrgProfile } from '@/types'
import { Badge, Card } from './ui'
import { evaluatePathways, FIT_LABEL, type PathwayFit } from '@/lib/legal'
import { LEGAL_DISCLAIMER } from '@/data/legal'
import { cn } from '@/lib/format'

const TONE: Record<PathwayFit, 'teal' | 'violet' | 'amber' | 'neutral'> = {
  dostepna: 'teal',
  przez_organizacje: 'violet',
  czesciowo: 'amber',
  do_weryfikacji: 'neutral',
}

/** Ścieżki finansowania wynikające z ustawy – poza konkursami grantodawców. */
export function LegalPathways({ profile, compact }: { profile: OrgProfile; compact?: boolean }) {
  const paths = evaluatePathways(profile)
  const [open, setOpen] = useState<string | null>(compact ? null : paths[0]?.id ?? null)
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-navy-700"><Landmark className="h-5 w-5" /></div>
        <div>
          <p className="font-semibold text-navy">{tr('Ścieżki ustawowe poza konkursami', 'Statutory routes outside competitions')}</p>
          <p className="mt-0.5 text-sm text-navy-500">{tr('Tryby z ustawy o działalności pożytku publicznego i o wolontariacie. To nie są nabory – to możliwości współpracy z samorządem, które warto sprawdzić w swojej gminie.', 'Procedures under the Polish Act on Public Benefit Activity and Volunteering. These are not calls – they are ways of working with local government worth checking in your municipality.')}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {paths.map((p) => {
          const isOpen = open === p.id
          return (
            <li key={p.id} className="rounded-xl border border-navy-100">
              <button onClick={() => setOpen(isOpen ? null : p.id)} className="flex w-full flex-wrap items-center gap-2 px-3.5 py-3 text-left" aria-expanded={isOpen}>
                <span className="font-medium text-navy">{p.name}</span>
                <span className="text-xs text-navy-400">{p.article}</span>
                <Badge tone={TONE[p.fit]} className="ml-auto">{FIT_LABEL[p.fit]}</Badge>
                <ChevronDown className={cn('h-4 w-4 text-navy-400 transition-transform', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <div className="space-y-3 border-t border-navy-100 px-3.5 py-3 text-sm">
                  <p className="text-navy-600">{p.summary}</p>
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-navy-400">{tr('Dlaczego taka ocena', 'Why this assessment')}</p>
                    <ul className="list-disc space-y-1 pl-5 text-navy-600">{p.reasons.map((r, i) => <li key={i}>{r}</li>)}</ul>
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-navy-400">{tr('Jak zacząć', 'How to start')}</p>
                    <ol className="list-decimal space-y-1 pl-5 text-navy-600">{p.steps.map((r, i) => <li key={i}>{r}</li>)}</ol>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <p className="mt-3 flex gap-1.5 text-xs leading-relaxed text-navy-400"><Scale className="mt-0.5 h-3.5 w-3.5 shrink-0" />{LEGAL_DISCLAIMER()}</p>
    </Card>
  )
}
