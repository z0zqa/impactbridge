import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Landmark } from 'lucide-react'
import { Card } from '@/components/ui'
import { liveApi } from '@/lib/live/api'
import type { FundersResponse } from '@/lib/live/types'
import { FUNDER_TYPE_ONE } from '@/lib/live/types'

/**
 * „Kto jeszcze finansuje podobne projekty” – grantodawcy z katalogu dobrani do tematów rozpoznanych w opisie projektu
 * (i województwa z profilu). To nie są otwarte nabory: prowadzimy do strony programów grantodawcy.
 */
export function SimilarFunders({ concepts, region }: { concepts: string[]; region?: string | null }) {
  const [data, setData] = useState<FundersResponse | null>(null)
  useEffect(() => { liveApi.funders().then(setData).catch(() => setData(null)) }, [])
  const top = useMemo(() => {
    if (!data || !concepts.length) return []
    const want = new Set(concepts)
    return data.funders
      .filter((f) => !f.region || f.region === region)
      .map((f) => ({ f, score: f.themes.filter((t) => want.has(t)).length * 2 + (f.region && f.region === region ? 1 : 0) + (f.type === 'korporacyjna' || f.type === 'prywatna' ? 0.5 : 0) }))
      .filter((x) => x.score >= 2)
      .sort((a, b) => b.score - a.score || a.f.name.localeCompare(b.f.name, 'pl'))
      .slice(0, 6)
  }, [data, concepts, region])
  if (!top.length || !data) return null
  return (
    <Card className="mt-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold text-navy"><Landmark className="h-5 w-5 text-teal-600" aria-hidden="true" /> Kto jeszcze finansuje podobne projekty</p>
        <Link to="/grantodawcy" className="tap inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline">Wszyscy grantodawcy <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
      </div>
      <p className="mt-1 text-sm text-navy-500">Grantodawcy z katalogu, których tematy pasują do opisu projektu. To nie są otwarte nabory – sprawdź aktualne programy na ich stronach.</p>
      <ul className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
        {top.map(({ f }) => (
          <li key={f.id}>
            <a href={f.url} target="_blank" rel="noreferrer noopener" className="pressable ib-well flex items-start justify-between gap-3 p-4 hover:bg-navy-100/70">
              <span className="min-w-0">
                <span className="block font-display text-xs text-navy-500">{FUNDER_TYPE_ONE[f.type] ?? data.types[f.type] ?? f.type}{f.region ? ` · ${f.region}` : ''}</span>
                <span className="mt-0.5 block font-medium text-navy">{f.name}</span>
                <span className="mt-1 block text-xs text-navy-600">{f.themes.filter((t) => concepts.includes(t)).map((t) => data.themes[t] ?? t).join(' · ')}</span>
              </span>
              <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-navy-400" aria-hidden="true" /><span className="sr-only">(otwiera się w nowej karcie)</span>
            </a>
          </li>
        ))}
      </ul>
    </Card>
  )
}
