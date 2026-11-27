import { AlertTriangle, CheckCircle2, CircleHelp, FlaskConical, Handshake, Sparkles, UserRound, Users, XCircle, PencilLine, CircleDashed, ShieldAlert } from 'lucide-react'
import type { ApplicantMode, CheckStatus, ContentOrigin, EligibilityCheck, MatchResult, OpportunityStatus, SectionStatus } from '@/types'
import { Badge } from './ui'
import { DEMO_BANNER, STATUS_LABELS } from '@/lib/labels'
import { cn } from '@/lib/format'

export function DemoBanner({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn('inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 font-semibold uppercase tracking-wide text-amber-900', compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]', className)}>
      <FlaskConical className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      {DEMO_BANNER}
    </div>
  )
}

export function OpportunityStatusBadge({ status }: { status: OpportunityStatus }) {
  const tone = status === 'otwarty' ? 'teal' : status === 'planowany' ? 'blue' : 'neutral'
  return <Badge tone={tone}>{STATUS_LABELS[status]}</Badge>
}

export function EligibilityBadge({ value, className }: { value: MatchResult['eligibility']; className?: string }) {
  if (value === 'wstepnie_ok') return <Badge tone="teal" className={className} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Brak przeszkód formalnych (wstępnie)</Badge>
  if (value === 'do_weryfikacji') return <Badge tone="amber" className={className} icon={<CircleHelp className="h-3.5 w-3.5" />}>Wymogi formalne do weryfikacji</Badge>
  return <Badge tone="red" className={className} icon={<XCircle className="h-3.5 w-3.5" />}>Niespełniony wymóg obowiązkowy</Badge>
}

export function InformalBadge({ mode, className }: { mode: ApplicantMode | 'nie_dotyczy'; className?: string }) {
  if (mode === 'direct') return <Badge tone="mint" className={className} icon={<Users className="h-3.5 w-3.5" />}>Grupa nieformalna: samodzielnie</Badge>
  if (mode === 'with_partner') return <Badge tone="violet" className={className} icon={<Handshake className="h-3.5 w-3.5" />}>Grupa nieformalna: z partnerem</Badge>
  return <Badge tone="neutral" className={className} icon={<XCircle className="h-3.5 w-3.5" />}>Grupa nieformalna: nie może</Badge>
}

export const CHECK_META: Record<CheckStatus, { label: string; icon: typeof CheckCircle2; cls: string; bg: string }> = {
  spelnione: { label: 'Spełnione', icon: CheckCircle2, cls: 'text-teal-600', bg: 'bg-teal-50' },
  do_weryfikacji: { label: 'Do weryfikacji', icon: CircleHelp, cls: 'text-amber-600', bg: 'bg-amber-50' },
  niespelnione: { label: 'Niespełnione', icon: XCircle, cls: 'text-red-600', bg: 'bg-red-50' },
}

export function CheckRow({ check }: { check: EligibilityCheck }) {
  const m = CHECK_META[check.status]
  const Icon = m.icon
  return (
    <li className="flex gap-3 py-2.5">
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', m.cls)} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-medium text-navy">{check.label}</span>
          <span className={cn('text-xs font-semibold', m.cls)}>{m.label}</span>
          {check.mandatory && check.status === 'niespelnione' && <Badge tone="red">Wymóg obowiązkowy</Badge>}
          {!check.mandatory && <span className="text-xs text-navy-400">(nieobowiązkowe)</span>}
        </div>
        <p className="mt-0.5 text-sm text-navy-500">{check.detail}</p>
        <p className="mt-0.5 text-[11px] uppercase tracking-wide text-navy-300">Źródło: {check.source}</p>
      </div>
    </li>
  )
}

export function OriginBadge({ origin, confirmed }: { origin: ContentOrigin; confirmed: boolean }) {
  if (origin === 'profile') return <Badge tone="blue" icon={<UserRound className="h-3.5 w-3.5" />}>Uzupełniono z profilu</Badge>
  if (origin === 'ai') return <Badge tone="violet" icon={<Sparkles className="h-3.5 w-3.5" />}>Propozycja AI{confirmed ? ' · potwierdzona' : ''}</Badge>
  if (origin === 'user') return <Badge tone="sand" icon={<PencilLine className="h-3.5 w-3.5" />}>Twoja treść</Badge>
  return null
}

export function SectionStatusBadge({ status }: { status: SectionStatus }) {
  if (status === 'gotowe') return <Badge tone="teal" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>Gotowe</Badge>
  if (status === 'wymaga_weryfikacji') return <Badge tone="amber" icon={<ShieldAlert className="h-3.5 w-3.5" />}>Wymaga weryfikacji</Badge>
  return <Badge tone="red" icon={<AlertTriangle className="h-3.5 w-3.5" />}>Wymaga uzupełnienia</Badge>
}

export function SectionStatusDot({ status }: { status: SectionStatus }) {
  if (status === 'gotowe') return <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
  if (status === 'wymaga_weryfikacji') return <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" />
  return <CircleDashed className="h-4 w-4 shrink-0 text-navy-300" />
}

/** Legenda źródeł informacji – spójna w całej aplikacji. */
export function SourceLegend() {
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      <Badge tone="sand">Informacja od grantodawcy (regulamin)</Badge>
      <Badge tone="blue" icon={<UserRound className="h-3.5 w-3.5" />}>Uzupełniono z profilu</Badge>
      <Badge tone="violet" icon={<Sparkles className="h-3.5 w-3.5" />}>Propozycja AI</Badge>
      <Badge tone="red" icon={<AlertTriangle className="h-3.5 w-3.5" />}>Wymaga uzupełnienia</Badge>
      <Badge tone="amber" icon={<ShieldAlert className="h-3.5 w-3.5" />}>Wymaga weryfikacji</Badge>
    </div>
  )
}
