import { tr } from '@/lib/edition'
import { ThumbsDown, ThumbsUp } from 'lucide-react'
import type { Evidence } from '@/data/bestPractices'
import { cn } from '@/lib/format'

/** Cytaty z uzasadnień ocen eksperckich ilustrujące praktykę. */
export function EvidenceQuotes({ items }: { items?: Evidence[] }) {
  if (!items?.length) return null
  return (
    <ul className="mt-1.5 space-y-1">
      {items.map((e, i) => (
        <li key={i} className={cn('flex gap-1.5 rounded-md px-2 py-1 text-xs italic', e.tone === 'plus' ? 'bg-teal-50 text-teal-900' : 'bg-amber-50 text-amber-900')}>
          {e.tone === 'plus' ? <ThumbsUp className="mt-0.5 h-3 w-3 shrink-0 not-italic" /> : <ThumbsDown className="mt-0.5 h-3 w-3 shrink-0 not-italic" />}
          <span>„{e.quote}” <span className="not-italic opacity-70">{tr('– uzasadnienie oceny, NOWEFIO 2026,', '– assessment comment, NOWEFIO 2026,')} {e.page}</span></span>
        </li>
      ))}
    </ul>
  )
}
