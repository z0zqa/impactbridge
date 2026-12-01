import { locale } from '@/lib/edition'
import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, CircleHelp, ExternalLink, RefreshCw, ShieldCheck, XCircle } from 'lucide-react'
import { Badge, Button } from '@/components/ui'
import { liveApi } from '@/lib/live/api'
import type { LiveOpportunity, LiveStatus } from '@/lib/live/types'
import { STATUS_LABELS } from '@/lib/live/types'
import type { CondResult, Recommendation } from '@/lib/live/matching'
import { cn } from '@/lib/format'

export interface Capabilities { assistant: boolean; liveSearch: boolean; webSearch: boolean; officialSources: boolean }
/** Możliwości aplikacji z punktu widzenia użytkownika (bez nazw dostawców i konfiguracji). */
export function useCapabilities() {
  const [c, setC] = useState<Capabilities | null>(null)
  const [offline, setOffline] = useState(false)
  useEffect(() => { liveApi.integrations().then((x) => setC(x as unknown as Capabilities)).catch(() => setOffline(true)) }, [])
  return { capabilities: c, offline }
}

/** Krótka, zrozumiała informacja o zakresie wyszukiwania – tylko na stronie wyszukiwania. */
export function CoverageNote({ capabilities, offline }: { capabilities: Capabilities | null; offline: boolean }) {
  if (offline) return <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Wyszukiwanie aktualnych naborów jest chwilowo niedostępne. Spróbuj ponownie za chwilę – zapisane nabory i wnioski są dostępne.</p>
  if (!capabilities || capabilities.webSearch) return null
  return <p className="mb-4 flex items-start gap-2 text-sm text-navy-500"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />Przeszukujemy oficjalne bazy naborów (Komisja Europejska, NIW-CRSO). Wyszukiwanie w pozostałych serwisach jest chwilowo niedostępne, więc część naborów lokalnych i fundacji może nie pojawić się w wynikach.</p>
}

const STATUS_TONE: Record<LiveStatus, 'teal' | 'blue' | 'neutral' | 'amber' | 'red'> = { OPEN: 'teal', UPCOMING: 'blue', CLOSED: 'neutral', UNVERIFIED: 'amber', CANCELLED: 'red' }
export const LiveStatusBadge = ({ s }: { s: LiveStatus }) => <Badge tone={STATUS_TONE[s]}>{STATUS_LABELS[s]}</Badge>

export const ELIG_META: Record<CondResult, { label: string; tone: 'teal' | 'red' | 'amber'; icon: typeof CheckCircle2 }> = {
  PASS: { label: 'spełnione', tone: 'teal', icon: CheckCircle2 },
  FAIL: { label: 'niespełnione', tone: 'red', icon: XCircle },
  UNKNOWN: { label: 'niepotwierdzone', tone: 'amber', icon: CircleHelp },
}
export const COND_META: Record<CondResult, { label: string; tone: 'teal' | 'red' | 'amber'; icon: typeof CheckCircle2 }> = {
  PASS: { label: 'Spełniony', tone: 'teal', icon: CheckCircle2 },
  FAIL: { label: 'Niespełniony', tone: 'red', icon: XCircle },
  UNKNOWN: { label: 'Niepotwierdzony', tone: 'amber', icon: CircleHelp },
}
export const EligBadge = ({ r, prefix = 'Warunki formalne' }: { r: CondResult; prefix?: string }) => { const M = ELIG_META[r]; return <Badge tone={M.tone} icon={<M.icon className="h-3.5 w-3.5" />}>{prefix}: {M.label}</Badge> }

export const REC_META: Record<Recommendation, { label: string; tone: 'teal' | 'amber' | 'neutral' | 'red' | 'blue' }> = {
  bardzo_dobry: { label: 'Bardzo dobre dopasowanie', tone: 'teal' }, polecany: { label: 'Dobre dopasowanie', tone: 'teal' }, do_sprawdzenia: { label: 'Dopasowanie warunkowe', tone: 'blue' }, brak_danych: { label: 'Za mało danych', tone: 'neutral' },
  slabe: { label: 'Słabe dopasowanie', tone: 'amber' }, niedostepny: { label: 'Brak dopasowania', tone: 'red' },
}
export const RecBadge = ({ r }: { r: Recommendation }) => <Badge tone={REC_META[r].tone}>{REC_META[r].label}</Badge>

export const fmtDate = (iso: string | null | undefined, withTime = true) => (iso ? new Date(iso).toLocaleString(locale(), { timeZone: 'Europe/Warsaw', dateStyle: 'long', ...(withTime ? { timeStyle: 'short' } : {}) }) : 'nieznany')
export const fmtAmount = (o: Pick<LiveOpportunity, 'grant_min' | 'grant_max' | 'currency'>) => {
  const c = o.currency === 'EUR' ? 'EUR' : 'zł'
  if (o.grant_min == null && o.grant_max == null) return 'kwota nieznana'
  if (o.grant_min != null && o.grant_max != null) return `${o.grant_min.toLocaleString(locale())}–${o.grant_max.toLocaleString(locale())} ${c}`
  return o.grant_max != null ? `do ${o.grant_max.toLocaleString(locale())} ${c}` : `od ${o.grant_min!.toLocaleString(locale())} ${c}`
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
