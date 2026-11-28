/**
 * Klient API modułu Network. Każde wywołanie (poza wyborem konta) działa jako aktywne konto – nagłówek X-Network-Account.
 * Błędy serwera przychodzą jako zrozumiałe komunikaty; brak połączenia → ogólny komunikat bez szczegółów technicznych.
 */
export type DemoCase = 'rower' | 'zakatek'
import type { Account, Connection, Conversation, Dashboard, Listing, Message, OrgCard, Brief } from './types'

const BASE = ((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')
let active = ''
export const setActiveAccount = (id: string) => { active = id }

export class NetworkError extends Error { constructor(public status: number, message: string) { super(message) } }

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}/network${path}`, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...(active ? { 'X-Network-Account': active } : {}) }, body: body ? JSON.stringify(body) : undefined })
  } catch { throw new NetworkError(0, 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.') }
  const isJson = /json/i.test(res.headers.get('content-type') ?? '')
  const j = isJson ? await res.json().catch(() => ({})) : {}
  // brak odpowiedzi serwera aplikacji (np. uruchomiony sam interfejs albo serwer się zatrzymał)
  if (!isJson || [502, 503, 504].includes(res.status)) throw new NetworkError(res.status, 'Serwer ImpactBridge nie odpowiada. Uruchom aplikację poleceniem „npm start” (albo „npm run dev”) i odśwież stronę.')
  if (!res.ok) throw new NetworkError(res.status, j.error ?? 'Coś poszło nie tak. Spróbuj ponownie za chwilę.')
  return j as T
}

export interface Filters { q?: string; theme?: string; support?: string; place?: string }
const qs = (o: Record<string, string | undefined>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v) p.set(k, v); return p.toString() }

export const net = {
  me: () => call<{ accounts: Account[]; demoAccounts: Account[] }>('GET', '/me'),
  createAccount: (kind: string, profile: unknown) => call<{ account: Account }>('POST', '/accounts', { kind, profile }),
  demo: (reset = false, demoCase: DemoCase = 'rower') => call<{ ngo: Account; business: Account; accounts: Account[] }>('POST', '/demo', { reset, case: demoCase }),
  saveProfile: (profile: unknown) => call<{ account: Account }>('PUT', '/profile', { profile }),
  dashboard: () => call<Dashboard>('GET', '/dashboard'),
  directory: (kind: 'ngo' | 'business', f: Filters) => call<{ results: OrgCard[] }>('GET', `/directory?${qs({ kind, ...f })}`),
  listings: (kind: 'request' | 'offer', f: Filters) => call<{ results: Listing[] }>('GET', `/listings?${qs({ kind, ...f })}`),
  saveListing: (l: Partial<Listing>) => call<{ listing: Listing }>('POST', '/listings', l),
  org: (id: string) => call<OrgCard & { listings: Listing[] }>('GET', `/accounts/${id}`),
  connections: () => call<{ incoming: Connection[]; outgoing: Connection[] }>('GET', '/connections'),
  connect: (to: string, message: string, listingId?: string) => call<{ connection: Connection }>('POST', '/connections', { to, message, listingId }),
  respond: (id: string, action: 'accept' | 'decline') => call<{ connection: Connection }>('POST', `/connections/${id}`, { action }),
  conversations: () => call<{ conversations: Conversation[] }>('GET', '/conversations'),
  conversation: (otherId: string) => call<{ other: Brief; canWrite: boolean; messages: Message[] }>('GET', `/conversations/${otherId}`),
  send: (otherId: string, body: string) => call<{ messages: Message[] }>('POST', `/conversations/${otherId}`, { body }),
}
