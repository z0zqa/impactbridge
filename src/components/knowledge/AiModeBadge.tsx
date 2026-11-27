import { useEffect, useState } from 'react'
import { aiStatus, type AiStatus } from '@/lib/ai/server'

export function useAiStatus() {
  const [s, setS] = useState<AiStatus>({ mode: 'checking' })
  useEffect(() => { let alive = true; aiStatus().then((x) => alive && setS(x)); return () => { alive = false } }, [])
  return s
}

/**
 * Status asystenta (dostawca, model) jest informacją techniczną – pokazujemy go wyłącznie w panelu diagnostycznym
 * administratora (/#/admin). Użytkownik widzi krótką informację tylko wtedy, gdy próbuje skorzystać z niedostępnej funkcji.
 */
