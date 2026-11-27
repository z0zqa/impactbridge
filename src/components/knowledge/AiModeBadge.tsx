import { useEffect, useState } from 'react'
import { Bot, FlaskConical, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui'
import { aiStatus, type AiStatus } from '@/lib/ai/server'

export function useAiStatus() {
  const [s, setS] = useState<AiStatus>({ mode: 'checking' })
  useEffect(() => { let alive = true; aiStatus().then((x) => alive && setS(x)); return () => { alive = false } }, [])
  return s
}

/** Jawna informacja, skąd pochodzą wyniki: model AI na serwerze, tryb demonstracyjny czy reguły. */
export function AiModeBadge({ withRules = true }: { withRules?: boolean }) {
  const s = useAiStatus()
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {s.mode === 'ai'
        ? <Badge tone="violet" icon={<Bot className="h-3.5 w-3.5" />}>Model AI na serwerze{s.model ? ` (${s.model})` : ''}</Badge>
        : <Badge tone="amber" icon={<FlaskConical className="h-3.5 w-3.5" />}>{s.mode === 'checking' ? 'Sprawdzanie trybu AI…' : 'Tryb demonstracyjny – szablony, bez modelu AI'}</Badge>}
      {withRules && <Badge tone="teal" icon={<ShieldCheck className="h-3.5 w-3.5" />}>Walidacja regułowa – lokalnie</Badge>}
    </span>
  )
}
