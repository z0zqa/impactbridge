import { locale, tr } from '@/lib/edition'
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
    } catch { setError(tr('Serwer nie odpowiada.', 'The server does not respond.')) } finally { setBusy(false) }
  }
  const ok = (b: boolean) => <Badge tone={b ? 'teal' : 'red'}>{b ? tr('działa', 'working') : tr('niedostępne', 'unavailable')}</Badge>

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-6 flex items-center justify-between"><Logo /><Link to="/" className="text-sm text-teal-700 underline">{tr('Wróć do aplikacji', 'Back to the app')}</Link></div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-navy"><ShieldAlert className="h-6 w-6 text-teal-600" />{tr(' Diagnostyka (administrator)', ' Diagnostics (administrator)')}</h1>
        <Card className="mt-4 p-4">
          <form className="flex flex-wrap items-center gap-2 text-sm" onSubmit={(e) => { e.preventDefault(); void load() }}>
            <label className="flex items-center gap-2" htmlFor="admin-token"><KeyRound className="h-4 w-4 text-navy-400" />{tr(' Token administratora', ' Admin token')}</label>
            <Input id="admin-token" type="password" value={token} onChange={(e) => setToken(e.target.value)} className="w-72" autoComplete="current-password" />
            <Button size="sm" type="submit" loading={busy}><RefreshCw className="h-4 w-4" />{tr(' Wczytaj', ' Load')}</Button>
          </form>
          {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
        </Card>
        {d && (
          <div className="mt-4 space-y-4 text-sm">
            <Card className="p-4">
              <p className="font-semibold text-navy">{tr('Integracje', 'Integrations')}</p>
              <ul className="mt-2 space-y-1">
                <li>{tr('Model AI (Anthropic): ', 'AI model (Anthropic): ')}{ok(d.integrations.ai.connected)} {d.integrations.ai.model ?? ''} <span className="text-navy-500">{d.integrations.ai.reason}</span></li>
                {d.integrations.search.map((s) => <li key={s.id}>{s.label}: {ok(s.connected)} <span className="text-navy-500">{s.reason}</span></li>)}
                <li>{tr('Oficjalne źródła (API KE, strony z rejestru): ', 'Official sources (EC API, registry pages): ')}{ok(d.integrations.sources.registry)} <span className="text-navy-500">{d.integrations.sources.note}</span></li>
              </ul>
              <p className="mt-2 text-xs text-navy-500">{tr('Ostatnie powodzenia: ', 'Last successes: ')}{Object.entries(d.lastSuccess).map(([k, v]) => `${k}: ${new Date(v).toLocaleString(locale())}`).join(' · ') || 'brak'}</p>
            </Card>
            <Card className="p-4">
              <p className="font-semibold text-navy">{tr('Zmienne środowiskowe serwera', 'Server environment variables')}</p>
              <ul className="mt-2 grid gap-1 md:grid-cols-2">{d.env.map((e) => <li key={e.name}><code>{e.name}</code> {e.set ? <Badge tone="teal">{tr('ustawiona', 'set')}</Badge> : <Badge>{tr('brak', 'missing')}</Badge>}</li>)}</ul>
              <p className="mt-2 text-xs text-navy-500">{tr('Serwer', 'Server')}: Node {d.server.node}, port {d.server.port}, API {d.server.apiBase}, {tr('model', 'model')} {d.server.model}.</p>
            </Card>
            <Card className="p-4">
              <p className="font-semibold text-navy">{tr('Baza danych i baza wiedzy', 'Database and knowledge base')}</p>
              {d.database.ok ? <p className="mt-1">{tr('Nabory', 'Calls')}: {d.database.opportunities?.map((o) => `${o.status}: ${o.n}`).join(', ') || '0'} · {tr('źródła', 'sources')}: {d.database.sources} · {tr('wersje', 'versions')}: {d.database.versions} · {tr('strony w pamięci podręcznej', 'cached pages')}: {d.database.cachedPages} · {tr('ostatnia weryfikacja', 'last verification')}: {d.database.lastChecked ? new Date(d.database.lastChecked).toLocaleString(locale()) : '—'}</p> : <p className="mt-1 text-red-700">{d.database.error}</p>}
              <p className="mt-1">{tr('Indeks bazy wiedzy (', 'Knowledge-base index (')}{d.knowledge.indexPath}): {ok(d.knowledge.present)}</p>
            </Card>
            <Card className="p-4">
              <p className="font-semibold text-navy">{tr('Ostatnie wyszukiwania', 'Recent searches')}</p>
              <ul className="mt-2 space-y-2">{d.searches.map((s, i) => <li key={i}><b>{new Date(s.at).toLocaleString(locale())}</b>{tr(' – źródła: ', ' – sources: ')}{(s.providers ?? []).join(', ') || '—'}{s.unavailable?.length ? ` · niedostępne: ${s.unavailable.map((u) => `${u.provider} (${u.reason ?? ''})`).join(', ')}` : ''}{s.errors?.length ? <ul className="ml-4 list-disc text-xs text-navy-600">{s.errors.slice(0, 8).map((e, j) => <li key={j}>{e.provider ?? e.url}: {e.error}</li>)}</ul> : null}</li>)}</ul>
            </Card>
            <Card className="p-4">
              <p className="font-semibold text-navy">{tr('Dziennik błędów i ostrzeżeń (', 'Error and warning log (')}{d.events.length})</p>
              <ul className="mt-2 max-h-80 space-y-1 overflow-y-auto font-mono text-xs">{d.events.map((e, i) => <li key={i} className={e.level === 'error' ? 'text-red-700' : 'text-navy-600'}>{new Date(e.at).toLocaleString(locale())} [{e.area}] {e.message}</li>)}</ul>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
