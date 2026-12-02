/**
 * Klient bezpiecznego serwera AI (server/). Frontend NIGDY nie zna klucza API – wysyła tylko zadanie
 * i dane potrzebne do jego wykonania. Bez serwera (np. statyczny build) aplikacja działa w jawnym
 * trybie demonstracyjnym, a walidacja reguł działa lokalnie.
 */
import { currentCountry, currentLang } from '@/lib/edition'

const BASE = ((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')

export type AiMode = 'ai' | 'demo' | 'checking'
export interface AiStatus { mode: AiMode; model?: string; detail?: string }

let statusPromise: Promise<AiStatus> | null = null

export function aiStatus(): Promise<AiStatus> {
  if (import.meta.env?.MODE === 'test') return Promise.resolve({ mode: 'demo', detail: 'testy' })
  statusPromise ??= fetch(`${BASE}/health`, { headers: { Accept: 'application/json' } })
    .then(async (r) => {
      if (!r.ok) return { mode: 'demo' as const, detail: `serwer AI niedostępny (${r.status})` }
      const j = (await r.json()) as { ai?: boolean; model?: string }
      return j.ai ? { mode: 'ai' as const, model: j.model } : { mode: 'demo' as const, detail: 'serwer działa bez klucza API' }
    })
    .catch(() => ({ mode: 'demo' as const, detail: 'brak serwera AI' }))
  return statusPromise
}

export type AiTask =
  | 'analyze-opportunity' | 'identify-form' | 'check-eligibility' | 'draft-field'
  | 'review-application' | 'budget-support' | 'report-assist' | 'classify-document' | 'kb-answer' | 'condense'

export class AiError extends Error {
  constructor(message: string, public status?: number) { super(message) }
}

export async function callAi<T>(task: AiTask, payload: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch(`${BASE}/ai/${task}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-IB-Lang': currentLang(), 'X-IB-Country': currentCountry() }, body: JSON.stringify(payload) })
  } catch {
    throw new AiError('Brak połączenia z serwerem AI.')
  }
  const j = (await r.json().catch(() => ({}))) as { error?: string } & T
  if (!r.ok) throw new AiError(j.error ?? `Serwer AI zwrócił błąd ${r.status}.`, r.status)
  return j
}
