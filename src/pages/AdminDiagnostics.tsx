import { locale } from '@/lib/edition'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { KeyRound, RefreshCw, ShieldAlert } from 'lucide-react'
import { Badge, Button, Card, Input } from '@/components/ui'
import { Logo } from '@/components/layout/AppLayout'

/**
 * PANEL DIAGNOSTYCZNY (administratorzy / zespół techniczny)
 * Szczegóły techniczne – dostawcy AI i wyszukiwania, zmienne środowiskowe, baza danych, błędy – są tylko tutaj,
 * nigdy w interfejsie użytkownika. Dostęp: token administratora weryfikowany na serwerze (ADMIN_TOKEN).
 */
const BASE = ((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')

interface Diag {
  server: { node: string; port: number; apiBase: string; model: string }
  integrations: { ai: { connected: boolean; model: string | null; reason: string | null }; search: { id: string; label: string; connected: boolean; reason: string | null }[]; sources: { ec: boolean; registry: boolean; note: string }; live: boolean }
  env: { name: string; set: boolean }[]
  database: { ok: boolean; error?: string; opportunities?: { status: string; n: number }[]; sources?: number; versions?: number; lastChecked?: string | null; cachedPages?: number }
  knowledge: { indexPath: string; present: boolean }
  lastSuccess: Record<string, string>
  events: { at: string; area: string; level: string; message: string }[]
  searches: { at: string; providers?: string[]; unavailable?: { provider: string; reason?: string }[]; errors?: { url?: string; provider?: string; error: string }[] }[]
}

export default function AdminDiagnostics() {
  const [token, setToken] = useState(() => { try { return sessionStorage.getItem('ib_admin') ?? '' } catch { return '' } })
  const [d, setD] = useState<Diag | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function load(t = token) {
    setBusy(true); setError(null)
    try {
      const r = await fetch(`${BASE}/admin/diagnostics`, { headers: { 'X-Admin-Token': t } })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) { setError(j.error ?? `HTTP ${r.status}`); setD(null); return }
      try { sessionStorage.setItem('ib_admin', t) } catch { /* brak */ }
      setD(j)
    } catch { setError('Serwer nie odpowiada.') } finally { setBusy(false) }
  }
  const ok = (b: boolean) => <Badge tone={b ? 'teal' : 'red'}>{b ? 'działa' : 'niedostępne'}</Badge>

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-6 flex items-center justify-between"><Logo /><Link to="/" className="text-sm text-teal-700 underline">Wróć do aplikacji</Link></div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-navy"><ShieldAlert className="h-6 w-6 text-teal-600" /> Diagnostyka (administrator)</h1>
        <Card className="mt-4 p-4">
          <form className="flex flex-wrap items-center gap-2 text-sm" onSubmit={(e) => { e.preventDefault(); void load() }}>
            <label className="flex items-center gap-2" htmlFor="admin-token"><KeyRound className="h-4 w-4 text-navy-400" /> Token administratora</label>
            <Input id="admin-token" type="password" value={token} onChange={(e) => setToken(e.target.value)} className="w-72" autoComplete="current-password" />
            <Button size="sm" type="submit" loading={busy}><RefreshCw className="h-4 w-4" /> Wczytaj</Button>
          </form>
          {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
        </Card>
        {d && (
          <div className="mt-4 space-y-4 text-sm">
            <Card className="p-4">
              <p className="font-semibold text-navy">Integracje</p>
              <ul className="mt-2 space-y-1">
                <li>Model AI (Anthropic): {ok(d.integrations.ai.connected)} {d.integrations.ai.model ?? ''} <span className="text-navy-500">{d.integrations.ai.reason}</span></li>
                {d.integrations.search.map((s) => <li key={s.id}>{s.label}: {ok(s.connected)} <span className="text-navy-500">{s.reason}</span></li>)}
                <li>Oficjalne źródła (API KE, strony z rejestru): {ok(d.integrations.sources.registry)} <span className="text-navy-500">{d.integrations.sources.note}</span></li>
              </ul>
              <p className="mt-2 text-xs text-navy-500">Ostatnie powodzenia: {Object.entries(d.lastSuccess).map(([k, v]) => `${k}: ${new Date(v).toLocaleString(locale())}`).join(' · ') || 'brak'}</p>
            </Card>
            <Card className="p-4">
              <p className="font-semibold text-navy">Zmienne środowiskowe serwera</p>
              <ul className="mt-2 grid gap-1 md:grid-cols-2">{d.env.map((e) => <li key={e.name}><code>{e.name}</code> {e.set ? <Badge tone="teal">ustawiona</Badge> : <Badge>brak</Badge>}</li>)}</ul>
              <p className="mt-2 text-xs text-navy-500">Serwer: Node {d.server.node}, port {d.server.port}, API pod {d.server.apiBase}, model {d.server.model}.</p>
            </Card>
            <Card className="p-4">
              <p className="font-semibold text-navy">Baza danych i baza wiedzy</p>
              {d.database.ok ? <p className="mt-1">Nabory: {d.database.opportunities?.map((o) => `${o.status}: ${o.n}`).join(', ') || '0'} · źródła: {d.database.sources} · wersje: {d.database.versions} · strony w pamięci podręcznej: {d.database.cachedPages} · ostatnia weryfikacja: {d.database.lastChecked ? new Date(d.database.lastChecked).toLocaleString(locale()) : '—'}</p> : <p className="mt-1 text-red-700">{d.database.error}</p>}
              <p className="mt-1">Indeks bazy wiedzy ({d.knowledge.indexPath}): {ok(d.knowledge.present)}</p>
            </Card>
            <Card className="p-4">
              <p className="font-semibold text-navy">Ostatnie wyszukiwania</p>
              <ul className="mt-2 space-y-2">{d.searches.map((s, i) => <li key={i}><b>{new Date(s.at).toLocaleString(locale())}</b> – źródła: {(s.providers ?? []).join(', ') || '—'}{s.unavailable?.length ? ` · niedostępne: ${s.unavailable.map((u) => `${u.provider} (${u.reason ?? ''})`).join(', ')}` : ''}{s.errors?.length ? <ul className="ml-4 list-disc text-xs text-navy-600">{s.errors.slice(0, 8).map((e, j) => <li key={j}>{e.provider ?? e.url}: {e.error}</li>)}</ul> : null}</li>)}</ul>
            </Card>
            <Card className="p-4">
              <p className="font-semibold text-navy">Dziennik błędów i ostrzeżeń ({d.events.length})</p>
              <ul className="mt-2 max-h-80 space-y-1 overflow-y-auto font-mono text-xs">{d.events.map((e, i) => <li key={i} className={e.level === 'error' ? 'text-red-700' : 'text-navy-600'}>{new Date(e.at).toLocaleString(locale())} [{e.area}] {e.message}</li>)}</ul>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
