import type { Integrations, LiveOpportunity, SearchResponse } from './types'
import type { OrgProfile } from '@/types'
import { currentCountry, currentLang, tr } from '@/lib/edition'

/** Klient API naborów na żywo. Bez serwera zwraca jawny błąd – nigdy nie podstawia danych demonstracyjnych. */
const BASE = ((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')

export class LiveError extends Error {
  constructor(message: string, public status = 0, public code?: string) { super(message) }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  let r: Response
  try { r = await fetch(`${BASE}${path}`, { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-IB-Country': currentCountry(), 'X-IB-Lang': currentLang(), ...(init?.headers ?? {}) } }) } catch { throw new LiveError(tr('Brak połączenia z serwerem ImpactBridge. Sprawdź połączenie z internetem i spróbuj ponownie.', 'No connection to the ImpactBridge server. Check your internet connection and try again.'), 0, 'offline') }
  const j = (await r.json().catch(() => ({}))) as { error?: string; code?: string } & T
  if (!r.ok) throw new LiveError(j.error ?? tr(`Błąd serwera (${r.status}).`, `Server error (${r.status}).`), r.status, j.code)
  return j
}

export interface ParsedForm { form: Omit<import('@/types').UploadedForm, 'source_title' | 'read_at' | 'method'>; method: 'ai' | 'reguly'; warnings: string[]; stats: { kind: string; chars: number; fields: number } }

const toBase64 = (file: File) => new Promise<string>((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(String(r.result).split(',')[1] ?? '')
  r.onerror = () => reject(new LiveError('Nie udało się odczytać pliku z dysku.', 0))
  r.readAsDataURL(file)
})

export const liveApi = {
  /** Odczyt struktury wgranego wzoru formularza (PDF z tekstem, DOCX, ODT, DOC). Plik nie jest zapisywany na serwerze. */
  parseForm: async (file: File) => req<ParsedForm>('/forms/parse', { method: 'POST', body: JSON.stringify({ name: file.name, data: await toBase64(file) }) }),
  integrations: () => req<Integrations>('/integrations'),
  funders: () => req<import('./types').FundersResponse>('/funders'),
  search: (query: string, filters: Record<string, unknown>, profile: OrgProfile | null) => req<SearchResponse>('/grants/search', { method: 'POST', body: JSON.stringify({ query, filters, profile }) }),
  list: (status?: string) => req<{ results: LiveOpportunity[] }>(`/grants${status ? `?status=${status}` : ''}`),
  get: (id: string) => req<{ opportunity: LiveOpportunity; versions: { version: number; changed_fields: string[]; created_at: string; deadline: string | null; status: string; grant_max: number | null }[]; log: { checked_at: string; outcome: string; detail: string }[] }>(`/grants/${id}`),
  verify: (id: string) => req<{ ok: boolean; error?: string; throttled?: boolean; opportunity: LiveOpportunity; changed: string[]; previousStatus?: string }>(`/grants/${id}/verify`, { method: 'POST', body: '{}' }),
  eligibility: (id: string, profile: OrgProfile | null) => req<{ conditions: { id: string; label: string; result: 'PASS' | 'FAIL' | 'UNKNOWN'; mandatory: boolean; detail: string; quote: string | null }[]; missing_information: string[] }>(`/grants/${id}/eligibility`, { method: 'POST', body: JSON.stringify({ profile }) }),
  form: (id: string) => req<{ form: NonNullable<LiveOpportunity['form_structure']>; cached?: boolean }>(`/grants/${id}/form`, { method: 'POST', body: '{}' }),
  save: (id: string, notes = '') => req<{ ok: boolean }>(`/grants/${id}/save`, { method: 'POST', body: JSON.stringify({ notes }) }),
  unsave: (id: string) => req<{ ok: boolean }>(`/grants/${id}/save`, { method: 'DELETE' }),
  saved: () => req<{ saved: { funding_opportunity_id: string; saved_at: string; user_notes: string | null; opportunity: LiveOpportunity }[]; alerts: { funding_opportunity_id: string; created_at: string; kind: string; message: string }[] }>('/saved'),
  searches: () => req<{ searches: { id: string; search_query: string; filters: Record<string, unknown>; search_timestamp: string; discovered_opportunity_ids: string[] }[] }>('/searches'),
  link: (id: string, applicationId: string) => req<{ ok: boolean; version: number | null }>(`/grants/${id}/link`, { method: 'POST', body: JSON.stringify({ applicationId }) }),
  assistant: (question: string, profile: OrgProfile | null, context: AssistantContextPayload, kb: KbPassage[] = [], opportunityIds: string[] = []) =>
    req<AssistantAnswer>('/assistant', { method: 'POST', body: JSON.stringify({ question, profile, context, kb, opportunityIds }) }),
}

export interface KbPassage { id: string; doc: string; page: number | null; text: string }
export interface DocPassage { id: string; doc: string; url: string; type: string; page: number | null; text: string }
export interface AssistantContextPayload { page: string; opportunityId?: string; field?: { label: string; text: string; limit?: number | null }; project?: import('@/lib/projectCheck').ProjectContext }

export interface AssistantAnswer {
  /** Fragmenty bazy wiedzy dobrane słabo (nie potwierdzają odpowiedzi – pokazywane z zastrzeżeniem). */
  kbWeak?: boolean
  mode: 'ai' | 'zrodla' | 'popraw' | 'niedostepny'
  message?: string
  passages?: DocPassage[]
  focusId?: string | null
  text?: string
  changes?: string[]
  questions?: string[]
  warnings?: string[]
  field?: string
  facts?: { text: string; source_ids: string[] }[]
  interpretations?: string[]
  missing_information?: string[]
  uncertainty?: string
  no_reliable_information?: boolean
  records?: Partial<LiveOpportunity>[]
  kb?: KbPassage[]
}
