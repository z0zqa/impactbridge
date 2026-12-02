import { isEU, locale, tr } from '@/lib/edition'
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
  if (offline) return <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{tr('Wyszukiwanie aktualnych naborów jest chwilowo niedostępne. Spróbuj ponownie za chwilę – zapisane nabory i wnioski są dostępne.', 'Searching current calls is temporarily unavailable. Try again shortly – saved calls and applications are still available.')}</p>
  if (!capabilities || capabilities.webSearch) return null
  return <p className="mb-4 flex items-start gap-2 text-sm text-navy-500"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />{isEU() ? tr('Przeszukujemy oficjalne API Komisji Europejskiej. Wyszukiwanie stron krajowych grantodawców jest chwilowo niedostępne – sprawdź katalog „Grantodawcy”.', 'We are searching the European Commission’s official API. Searching national funders’ websites is temporarily unavailable – see the “Funders” directory for national sources.') : tr('Przeszukujemy oficjalne bazy naborów (Komisja Europejska, NIW-CRSO). Wyszukiwanie w pozostałych serwisach jest chwilowo niedostępne, więc część naborów lokalnych i fundacji może nie pojawić się w wynikach.', 'We search official call databases (European Commission, NIW-CRSO). Searching other websites is temporarily unavailable, so some local and foundation calls may not appear in the results.')}</p>
}

const STATUS_TONE: Record<LiveStatus, 'teal' | 'blue' | 'neutral' | 'amber' | 'red'> = { OPEN: 'teal', UPCOMING: 'blue', CLOSED: 'neutral', UNVERIFIED: 'amber', CANCELLED: 'red' }
export const LiveStatusBadge = ({ s }: { s: LiveStatus }) => <Badge tone={STATUS_TONE[s]}>{STATUS_LABELS[s]}</Badge>

export const ELIG_META: Record<CondResult, { label: string; tone: 'teal' | 'red' | 'amber'; icon: typeof CheckCircle2 }> = {
  PASS: { get label() { return tr('spełnione', 'met') }, tone: 'teal', icon: CheckCircle2 },
  FAIL: { get label() { return tr('niespełnione', 'not met') }, tone: 'red', icon: XCircle },
  UNKNOWN: { get label() { return tr('niepotwierdzone', 'unconfirmed') }, tone: 'amber', icon: CircleHelp },
}
export const COND_META: Record<CondResult, { label: string; tone: 'teal' | 'red' | 'amber'; icon: typeof CheckCircle2 }> = {
  PASS: { get label() { return tr('Spełniony', 'Met') }, tone: 'teal', icon: CheckCircle2 },
  FAIL: { get label() { return tr('Niespełniony', 'Not met') }, tone: 'red', icon: XCircle },
  UNKNOWN: { get label() { return tr('Niepotwierdzony', 'Unconfirmed') }, tone: 'amber', icon: CircleHelp },
}
export const EligBadge = ({ r, prefix = tr('Warunki formalne', 'Formal conditions') }: { r: CondResult; prefix?: string }) => { const M = ELIG_META[r]; return <Badge tone={M.tone} icon={<M.icon className="h-3.5 w-3.5" />}>{prefix}: {M.label}</Badge> }

export const REC_META: Record<Recommendation, { label: string; tone: 'teal' | 'amber' | 'neutral' | 'red' | 'blue' }> = {
  bardzo_dobry: { get label() { return tr('Bardzo dobre dopasowanie', 'Very good match') }, tone: 'teal' }, polecany: { get label() { return tr('Dobre dopasowanie', 'Good match') }, tone: 'teal' }, do_sprawdzenia: { get label() { return tr('Dopasowanie warunkowe', 'Conditional match') }, tone: 'blue' }, brak_danych: { get label() { return tr('Za mało danych', 'Not enough data') }, tone: 'neutral' },
  slabe: { get label() { return tr('Słabe dopasowanie', 'Weak match') }, tone: 'amber' }, niedostepny: { get label() { return tr('Brak dopasowania', 'No match') }, tone: 'red' },
}
export const RecBadge = ({ r }: { r: Recommendation }) => <Badge tone={REC_META[r].tone}>{REC_META[r].label}</Badge>

export const fmtDate = (iso: string | null | undefined, withTime = true) => (iso ? new Date(iso).toLocaleString(locale(), { timeZone: 'Europe/Warsaw', dateStyle: 'long', ...(withTime ? { timeStyle: 'short' } : {}) }) : tr('nieznany', 'unknown'))
export const fmtAmount = (o: Pick<LiveOpportunity, 'grant_min' | 'grant_max' | 'currency'>) => {
  const c = o.currency === 'EUR' ? 'EUR' : o.currency && o.currency !== 'PLN' ? o.currency : tr('zł', 'PLN')
  if (o.grant_min == null && o.grant_max == null) return tr('kwota nieznana', 'amount unknown')
  if (o.grant_min != null && o.grant_max != null) return `${o.grant_min.toLocaleString(locale())}–${o.grant_max.toLocaleString(locale())} ${c}`
  return o.grant_max != null ? `${tr('do', 'up to')} ${o.grant_max.toLocaleString(locale())} ${c}` : `${tr('od', 'from')} ${o.grant_min!.toLocaleString(locale())} ${c}`
}

export function SourceButtons({ o, onVerified, compact }: { o: LiveOpportunity; onVerified?: (o: LiveOpportunity, info: { changed: string[]; ok: boolean; error?: string }) => void; compact?: boolean }) {
  const [busy, setBusy] = useState(false)
  return (
    <div className={cn('flex flex-wrap gap-2', compact && 'gap-1.5')}>
      <a href={o.official_source_url} target="_blank" rel="noreferrer"><Button size="sm" variant="outline"><ExternalLink className="h-3.5 w-3.5" />{tr(' Otwórz oficjalne źródło', ' Open the official source')}</Button></a>
      <Button size="sm" variant="outline" loading={busy} onClick={async () => {
        setBusy(true)
        try { const r = await liveApi.verify(o.id); onVerified?.(r.opportunity, { changed: r.changed ?? [], ok: r.ok, error: r.error }) } catch (e) { onVerified?.(o, { changed: [], ok: false, error: (e as Error).message }) } finally { setBusy(false) }
      }}><RefreshCw className="h-3.5 w-3.5" />{tr(' Zweryfikuj aktualność naboru', ' Re-check this call')}</Button>
    </div>
  )
}

export function StaleWarning({ o }: { o: LiveOpportunity }) {
  if (!o.stale && !(o.conflicts?.length)) return null
  return (
    <p className="flex items-start gap-1.5 text-xs text-amber-800">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      {o.stale ? tr(`Ostatnia weryfikacja: ${fmtDate(o.last_checked_at)} – dane mogą być nieaktualne.`, `Last checked: ${fmtDate(o.last_checked_at)} – data may be out of date.`) : ''}{o.conflicts?.length ? tr(' Źródła podają rozbieżne dane – zobacz szczegóły.', ' Sources give conflicting data – see details.') : ''}
    </p>
  )
}
