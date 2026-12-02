import { tr } from '@/lib/edition'
import { AlertTriangle, CheckCircle2, CircleHelp, FlaskConical, Handshake, Sparkles, UserRound, Users, XCircle, PencilLine, CircleDashed, ShieldAlert } from 'lucide-react'
import type { ApplicantMode, CheckStatus, ContentOrigin, EligibilityCheck, MatchResult, OpportunityStatus, SectionStatus } from '@/types'
import { Badge } from './ui'
import { DEMO_BANNER_TEXT, STATUS_LABELS } from '@/lib/labels'
import { cn } from '@/lib/format'

export function DemoBanner({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn('inline-flex items-center gap-1.5 rounded-md border border-sand-200 bg-sand font-medium text-navy-700', compact ? 'px-1.5 py-0.5 text-xs' : 'px-2.5 py-1 text-xs', className)}>
      <FlaskConical className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      {DEMO_BANNER_TEXT()}
    </div>
  )
}

export function OpportunityStatusBadge({ status }: { status: OpportunityStatus }) {
  const tone = status === 'otwarty' ? 'teal' : status === 'planowany' ? 'blue' : 'neutral'
  return <Badge tone={tone}>{STATUS_LABELS[status]}</Badge>
}

export function EligibilityBadge({ value, className }: { value: MatchResult['eligibility']; className?: string }) {
  if (value === 'wstepnie_ok') return <Badge tone="teal" className={className} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>{tr('Brak przeszkód formalnych (wstępnie)', 'No formal obstacles (preliminary)')}</Badge>
  if (value === 'do_weryfikacji') return <Badge tone="amber" className={className} icon={<CircleHelp className="h-3.5 w-3.5" />}>{tr('Wymogi formalne do weryfikacji', 'Formal requirements to verify')}</Badge>
  return <Badge tone="red" className={className} icon={<XCircle className="h-3.5 w-3.5" />}>{tr('Niespełniony wymóg obowiązkowy', 'Mandatory requirement not met')}</Badge>
}

export function InformalBadge({ mode, className }: { mode: ApplicantMode | 'nie_dotyczy'; className?: string }) {
  if (mode === 'direct') return <Badge tone="mint" className={className} icon={<Users className="h-3.5 w-3.5" />}>{tr('Grupa nieformalna: samodzielnie', 'Informal group: directly')}</Badge>
  if (mode === 'with_partner') return <Badge tone="violet" className={className} icon={<Handshake className="h-3.5 w-3.5" />}>{tr('Grupa nieformalna: z partnerem', 'Informal group: with a partner')}</Badge>
  return <Badge tone="neutral" className={className} icon={<XCircle className="h-3.5 w-3.5" />}>{tr('Grupa nieformalna: nie może', 'Informal group: not eligible')}</Badge>
}

export const CHECK_META: Record<CheckStatus, { label: string; icon: typeof CheckCircle2; cls: string; bg: string }> = {
  spelnione: { get label() { return tr('Spełnione', 'Met') }, icon: CheckCircle2, cls: 'text-teal-600', bg: 'bg-teal-50' },
  do_weryfikacji: { get label() { return tr('Do weryfikacji', 'To verify') }, icon: CircleHelp, cls: 'text-amber-600', bg: 'bg-amber-50' },
  niespelnione: { get label() { return tr('Niespełnione', 'Not met') }, icon: XCircle, cls: 'text-red-600', bg: 'bg-red-50' },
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
          {check.mandatory && check.status === 'niespelnione' && <Badge tone="red">{tr('Wymóg obowiązkowy', 'Mandatory requirement')}</Badge>}
          {!check.mandatory && <span className="text-xs text-navy-400">{tr('(nieobowiązkowe)', '(optional)')}</span>}
        </div>
        <p className="mt-0.5 text-sm text-navy-500">{check.detail}</p>
        <p className="mt-0.5 text-xs uppercase tracking-wide text-navy-300">{tr('Źródło', 'Source')}: {tr(check.source, check.source.replace('profil', 'profile').replace('regulamin', 'call rules'))}</p>
      </div>
    </li>
  )
}

export function OriginBadge({ origin, confirmed }: { origin: ContentOrigin; confirmed: boolean }) {
  if (origin === 'profile') return <Badge tone="blue" icon={<UserRound className="h-3.5 w-3.5" />}>{tr('Uzupełniono z profilu', 'Filled in from profile')}</Badge>
  if (origin === 'ai') return <Badge tone="violet" icon={<Sparkles className="h-3.5 w-3.5" />}>{tr('Propozycja AI', 'AI suggestion')}{confirmed ? tr(' · potwierdzona', ' · confirmed') : ''}</Badge>
  if (origin === 'user') return <Badge tone="sand" icon={<PencilLine className="h-3.5 w-3.5" />}>{tr('Twoja treść', 'Your content')}</Badge>
  return null
}

export function SectionStatusBadge({ status }: { status: SectionStatus }) {
  if (status === 'gotowe') return <Badge tone="teal" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>{tr('Gotowe', 'Done')}</Badge>
  if (status === 'wymaga_weryfikacji') return <Badge tone="amber" icon={<ShieldAlert className="h-3.5 w-3.5" />}>{tr('Wymaga weryfikacji', 'Needs verification')}</Badge>
  return <Badge tone="red" icon={<AlertTriangle className="h-3.5 w-3.5" />}>{tr('Wymaga uzupełnienia', 'Needs completing')}</Badge>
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
      <Badge tone="sand">{tr('Informacja od grantodawcy (regulamin)', 'Information from the funder (rules)')}</Badge>
      <Badge tone="blue" icon={<UserRound className="h-3.5 w-3.5" />}>{tr('Uzupełniono z profilu', 'Filled in from profile')}</Badge>
      <Badge tone="violet" icon={<Sparkles className="h-3.5 w-3.5" />}>{tr('Propozycja AI', 'AI suggestion')}</Badge>
      <Badge tone="red" icon={<AlertTriangle className="h-3.5 w-3.5" />}>{tr('Wymaga uzupełnienia', 'Needs completing')}</Badge>
      <Badge tone="amber" icon={<ShieldAlert className="h-3.5 w-3.5" />}>{tr('Wymaga weryfikacji', 'Needs verification')}</Badge>
    </div>
  )
}
