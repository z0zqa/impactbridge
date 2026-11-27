import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, CircleHelp, ExternalLink, PlugZap, RefreshCw, ShieldCheck, XCircle } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { liveApi } from '@/lib/live/api'
import type { Integrations, LiveOpportunity, LiveStatus } from '@/lib/live/types'
import { STATUS_LABELS } from '@/lib/live/types'
import type { CondResult } from '@/lib/live/matching'
import { cn } from '@/lib/format'

export function useIntegrations() {
  const [s, setS] = useState<Integrations | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { liveApi.integrations().then(setS).catch((e) => setError((e as Error).message)) }, [])
  return { integrations: s, error }
}

/** Jawny stan integracji: co działa naprawdę, czego brakuje i dlaczego. */
export function IntegrationBanner({ integrations, error }: { integrations: Integrations | null; error: string | null }) {
  if (error) return (
    <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-900">
      <PlugZap className="mt-0.5 h-4 w-4 shrink-0" />
      <p><b>Wyszukiwanie na żywo jest niedostępne.</b> {error} Uruchom serwer ImpactBridge (<code>npm run server</code>). Nie pokazujemy w tym trybie żadnych przykładowych naborów jako prawdziwych.</p>
    </div>
  )
  if (!integrations) return <div className="mb-5 h-12 animate-pulse rounded-xl bg-white" />
  const web = integrations.search
  return (
    <div className="mb-5 rounded-xl border border-navy-100 bg-white p-3.5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-navy">Stan integracji:</span>
        <Badge tone={integrations.sources.registry ? 'teal' : 'red'} icon={<ShieldCheck className="h-3.5 w-3.5" />}>Oficjalne źródła z rejestru: {integrations.sources.registry ? 'połączone' : 'wyłączone'}</Badge>
        {web.map((w) => <Badge key={w.id} tone={w.connected ? 'teal' : 'amber'}>{w.label}: {w.connected ? 'połączone' : 'niepołączone'}</Badge>)}
        <Badge tone={integrations.ai.connected ? 'violet' : 'amber'}>Model AI: {integrations.ai.connected ? integrations.ai.model : 'niepołączony'}</Badge>
      </div>
      <ul className="mt-1.5 space-y-0.5 text-xs text-navy-500">
        <li>{integrations.sources.note}</li>
        {web.filter((w) => !w.connected).map((w) => <li key={w.id}>{w.label}: {w.reason} Bez wyszukiwarki ogólnej przeszukujemy tylko źródła z rejestru.</li>)}
        {!integrations.ai.connected && <li>{integrations.ai.reason}</li>}
      </ul>
    </div>
  )
}

const STATUS_TONE: Record<LiveStatus, 'teal' | 'blue' | 'neutral' | 'amber' | 'red'> = { OPEN: 'teal', UPCOMING: 'blue', CLOSED: 'neutral', UNVERIFIED: 'amber', CANCELLED: 'red' }
export const LiveStatusBadge = ({ s }: { s: LiveStatus }) => <Badge tone={STATUS_TONE[s]}>{STATUS_LABELS[s]}</Badge>

export const ELIG_META: Record<CondResult, { label: string; tone: 'teal' | 'red' | 'amber'; icon: typeof CheckCircle2 }> = {
  PASS: { label: 'Spełnione', tone: 'teal', icon: CheckCircle2 },
  FAIL: { label: 'Niespełnione', tone: 'red', icon: XCircle },
  UNKNOWN: { label: 'Do sprawdzenia', tone: 'amber', icon: CircleHelp },
}
export const EligBadge = ({ r, prefix = 'Kwalifikowalność' }: { r: CondResult; prefix?: string }) => { const M = ELIG_META[r]; return <Badge tone={M.tone} icon={<M.icon className="h-3.5 w-3.5" />}>{prefix}: {M.label}</Badge> }

export const fmtDate = (iso: string | null | undefined, withTime = true) => (iso ? new Date(iso).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', dateStyle: 'long', ...(withTime ? { timeStyle: 'short' } : {}) }) : 'nieznany')
export const fmtAmount = (o: Pick<LiveOpportunity, 'grant_min' | 'grant_max' | 'currency'>) => {
  const c = o.currency === 'EUR' ? 'EUR' : 'zł'
  if (o.grant_min == null && o.grant_max == null) return 'kwota nieznana'
  if (o.grant_min != null && o.grant_max != null) return `${o.grant_min.toLocaleString('pl-PL')}–${o.grant_max.toLocaleString('pl-PL')} ${c}`
  return o.grant_max != null ? `do ${o.grant_max.toLocaleString('pl-PL')} ${c}` : `od ${o.grant_min!.toLocaleString('pl-PL')} ${c}`
}

export function SourceButtons({ o, onVerified, compact }: { o: LiveOpportunity; onVerified?: (o: LiveOpportunity, info: { changed: string[]; ok: boolean; error?: string }) => void; compact?: boolean }) {
  const [busy, setBusy] = useState(false)
  return (
    <div className={cn('flex flex-wrap gap-2', compact && 'gap-1.5')}>
      <a href={o.official_source_url} target="_blank" rel="noreferrer"><Button size="sm" variant="outline"><ExternalLink className="h-3.5 w-3.5" /> Otwórz oficjalne źródło</Button></a>
      <Button size="sm" variant="outline" loading={busy} onClick={async () => {
        setBusy(true)
        try { const r = await liveApi.verify(o.id); onVerified?.(r.opportunity, { changed: r.changed ?? [], ok: r.ok, error: r.error }) } catch (e) { onVerified?.(o, { changed: [], ok: false, error: (e as Error).message }) } finally { setBusy(false) }
      }}><RefreshCw className="h-3.5 w-3.5" /> Zweryfikuj aktualność naboru</Button>
    </div>
  )
}

export function StaleWarning({ o }: { o: LiveOpportunity }) {
  if (!o.stale && !(o.conflicts?.length)) return null
  return (
    <p className="flex items-start gap-1.5 text-xs text-amber-800">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      {o.stale ? `Ostatnia weryfikacja: ${fmtDate(o.last_checked_at)} – dane mogą być nieaktualne.` : ''}{o.conflicts?.length ? ' Źródła podają rozbieżne dane – zobacz szczegóły.' : ''}
    </p>
  )
}
