import { FileCheck2, Plus } from 'lucide-react'
import type { Pattern } from '@/data/bestPractices'
import { PRACTICE_SOURCES } from '@/data/bestPractices'
import { Button } from './ui'

/** Zamienia [pole] na [UZUPEŁNIJ: pole], żeby wstawiony szkielet był wykrywany jako brak do uzupełnienia. */
export const skeletonToDraft = (skeleton: string) => skeleton.replace(/\[([^\]]+)\]/g, '[UZUPEŁNIJ: $1]')

/** Szkielet odpowiedzi odtworzony z dofinansowanego wniosku. */
export function PatternBox({ pattern, onInsert }: { pattern?: Pattern; onInsert?: (text: string) => void }) {
  if (!pattern) return null
  return (
    <div className="mt-1.5 rounded-md border border-sky-100 bg-sky-50/60 px-2 py-1.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1 font-medium text-sky-900"><FileCheck2 className="h-3.5 w-3.5" /> Wzorzec z dofinansowanego wniosku ({PRACTICE_SOURCES[pattern.from].short})</p>
        {onInsert && <Button variant="ghost" size="sm" className="h-6 px-1.5 text-xs text-sky-800" onClick={() => onInsert(skeletonToDraft(pattern.skeleton))}><Plus className="h-3 w-3" /> Wstaw szkielet</Button>}
      </div>
      <p className="mt-0.5 whitespace-pre-line font-mono text-[11px] leading-relaxed text-sky-900/80">{pattern.skeleton}</p>
    </div>
  )
}
