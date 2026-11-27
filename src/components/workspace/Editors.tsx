import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, BookOpen, CheckCircle2, ChevronDown, FileText, Handshake, Info, ListChecks, SearchCheck, ShieldAlert, UserRound, Wand2, XCircle } from 'lucide-react'
import type { ApplicationDraft, AttachmentStatus, FeedbackItem, SectionId } from '@/types'
import { getOpportunity } from '@/data/opportunities'
import { SECTION_BY_ID } from '@/data/sections'
import { Badge, Button, Card, Select, Textarea } from '@/components/ui'
import { OriginBadge, SectionStatusBadge } from '@/components/domain'
import { FILL_RE, VERIFY_RE } from '@/lib/ai'
import { sectionStatus } from '@/lib/application'
import { EvidenceQuotes } from '@/components/EvidenceQuotes'
import { PatternBox } from '@/components/PatternBox'
import { cn, formatMonth, formatPLN } from '@/lib/format'
import { AREA_LABELS, ORG_TYPE_LABELS, OWN_CONTRIBUTION_LABELS } from '@/lib/labels'
import type { OrgProfile } from '@/types'
import { PRACTICE_SOURCES, practicesForSection } from '@/data/bestPractices'
import { blockReuse } from '@/forms/compose'
import { FORM_TEMPLATES } from '@/forms/templates'
import type { SourceRef } from '@/knowledge/types'
import { SourcesPanel } from '@/components/knowledge/SourcesPanel'
import { MessageSquareText } from 'lucide-react'

const FORM_COUNT = FORM_TEMPLATES.length

function profileSnippet(p: OrgProfile, key: keyof OrgProfile): string {
  const v = p[key]
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return ''
  if (key === 'orgType') return ORG_TYPE_LABELS[v as keyof typeof ORG_TYPE_LABELS]
  if (key === 'areas') return (v as (keyof typeof AREA_LABELS)[]).map((a) => AREA_LABELS[a]).join(', ')
  if (key === 'ownContribution') return OWN_CONTRIBUTION_LABELS[v as keyof typeof OWN_CONTRIBUTION_LABELS] ?? ''
  if (key === 'projectBudget' || key === 'fundingNeeded') return formatPLN(v as number)
  if (key === 'projectStart') return formatMonth(v as string)
  return String(v)
}

const PROFILE_FIELD_LABELS: Partial<Record<keyof OrgProfile, string>> = {
  projectTitle: 'Tytuł projektu', projectProblem: 'Problem', targetGroups: 'Grupy docelowe', projectImpact: 'Oczekiwany wpływ', mission: 'Misja',
  projectBeneficiaries: 'Odbiorcy', projectActivities: 'Planowane działania', projectStart: 'Start', projectDurationMonths: 'Czas trwania (mies.)',
  members: 'Członkowie', volunteers: 'Wolontariusze', employees: 'Pracownicy', equipment: 'Sprzęt i zasoby', previousProjects: 'Doświadczenie',
  projectBudget: 'Budżet projektu', fundingNeeded: 'Wnioskowana kwota', ownContribution: 'Wkład własny', ownContributionDetails: 'Opis wkładu',
}

export function SectionEditor(props: {
  sid: SectionId
  d: ApplicationDraft
  profile: OrgProfile | null
  guidance?: string
  busy: string | null
  sources?: SourceRef[]
  onInterview: () => void
  showProfile: boolean
  setShowProfile: (v: boolean) => void
  onChange: (v: string) => void
  onConfirm: (v: boolean) => void
  onFill: () => void
  onDraft: () => void
  onCheck: () => void
  onGaps: () => void
  onInsertSkeleton: (text: string) => void
  usedIn?: string[]
  criteria: { id: string; name: string; maxPoints: number; description: string }[]
}) {
  const { sid, d, profile, busy } = props
  const def = SECTION_BY_ID[sid]
  const s = d.sections[sid]
  const status = sectionStatus(s)
  const fills = s.content.match(FILL_RE) || []
  const verifies = s.content.match(VERIFY_RE) || []
  const len = s.content.length
  const disabled = !!busy || !profile

  return (
    <>
      <Card>
        <div className="border-b border-navy-100 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">{def.group === 'core' ? `Blok podstawowy ${def.number}` : 'Blok dodatkowy'}</span>
            <SectionStatusBadge status={status} />
            <OriginBadge origin={s.origin} confirmed={s.confirmed} />
          </div>
          <h2 className="mt-1.5 text-lg font-semibold text-navy">{def.title}</h2>
          <p className="mt-1 text-sm text-navy-600">{def.question}</p>
          <p className="mt-1.5 text-xs text-navy-400">
            {props.usedIn?.length ? <>W tym formularzu trafia do: <span className="text-navy-600">{props.usedIn.join(' · ')}</span>. </> : null}
            Blok wykorzystywany w {blockReuse(sid)} z {FORM_COUNT} szablonów formularzy – wypełniasz go raz.
          </p>
        </div>

        <div className="space-y-4 p-5">
          {/* Instrukcje */}
          <div className="rounded-xl bg-canvas p-3.5 text-sm">
            <p className="flex items-center gap-1.5 font-medium text-navy"><Info className="h-4 w-4 text-teal-600" /> Wskazówki</p>
            <p className="mt-1 text-navy-600">{def.guidance}</p>
            {props.guidance && <p className="mt-2 rounded-lg border border-sand-200 bg-sand/60 p-2.5 text-navy-700"><Badge tone="sand" className="mr-1.5">Regulamin naboru</Badge>{props.guidance}</p>}
            <PracticesHint sid={sid} onInsert={props.onInsertSkeleton} />
            {props.criteria.length > 0 && (
              <div className="mt-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">Kryteria oceny związane z tą sekcją</p>
                <ul className="mt-1 space-y-0.5 text-navy-600">{props.criteria.map((c) => <li key={c.id}>• {c.name} <span className="text-navy-400">({c.maxPoints} pkt)</span></li>)}</ul>
              </div>
            )}
          </div>

          {/* Dane z profilu */}
          {profile && def.profileFields.length > 0 && (
            <div className="rounded-xl border border-sky-100 bg-sky-50/50">
              <button onClick={() => props.setShowProfile(!props.showProfile)} className="flex w-full items-center justify-between px-3.5 py-2.5 text-sm font-medium text-sky-900" aria-expanded={props.showProfile}>
                <span className="flex items-center gap-1.5"><UserRound className="h-4 w-4" /> Informacje z profilu dla tej sekcji</span>
                <ChevronDown className={cn('h-4 w-4 transition-transform', props.showProfile && 'rotate-180')} />
              </button>
              {props.showProfile && (
                <dl className="space-y-2 border-t border-sky-100 px-3.5 py-3 text-sm">
                  {def.profileFields.map((k) => {
                    const v = profileSnippet(profile, k)
                    return (
                      <div key={k}>
                        <dt className="text-xs uppercase tracking-wide text-sky-800/70">{PROFILE_FIELD_LABELS[k] ?? k}</dt>
                        <dd className="text-navy-700">{v || <Badge tone="red">Brak w profilu – wymaga uzupełnienia</Badge>}</dd>
                      </div>
                    )
                  })}
                  <Link to="/profil" className="inline-block text-xs font-medium text-sky-800 underline">Edytuj profil</Link>
                </dl>
              )}
            </div>
          )}

          {/* Akcje asystenta */}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Button variant="outline" size="sm" className="h-auto min-h-9 whitespace-normal py-2" onClick={props.onFill} loading={busy === 'fill'} disabled={disabled}><UserRound className="h-4 w-4 shrink-0" /> Uzupełnij z profilu</Button>
            <Button variant="outline" size="sm" className="h-auto min-h-9 whitespace-normal py-2" onClick={props.onDraft} loading={busy === 'draft'} disabled={disabled}><Wand2 className="h-4 w-4 shrink-0" /> Przygotuj propozycję odpowiedzi</Button>
            <Button variant="outline" size="sm" className="h-auto min-h-9 whitespace-normal py-2" onClick={props.onCheck} loading={busy === 'wymagania'} disabled={disabled}><ListChecks className="h-4 w-4 shrink-0" /> Sprawdź wymagania</Button>
            <Button variant="outline" size="sm" className="h-auto min-h-9 whitespace-normal py-2" onClick={props.onGaps} loading={busy === 'braki'} disabled={disabled}><SearchCheck className="h-4 w-4 shrink-0" /> Wskaż braki</Button>
          </div>

          {(s.missing?.length ?? 0) > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-medium text-amber-900"><AlertTriangle className="h-4 w-4" /> Brakujące informacje w tym bloku ({s.missing!.length})</p>
                <Button size="sm" variant="outline" onClick={props.onInterview}><MessageSquareText className="h-4 w-4" /> Odpowiedz na brakujące pytania</Button>
              </div>
              <ul className="mt-1.5 space-y-0.5 text-navy-700">{s.missing!.slice(0, 6).map((m) => <li key={m.key}>• {m.question}{m.hint ? <span className="text-navy-400"> – {m.hint}</span> : null}</li>)}{s.missing!.length > 6 && <li className="text-navy-400">…i {s.missing!.length - 6} więcej</li>}</ul>
              <p className="mt-1 text-xs text-navy-500">Fragmenty bez tych informacji pominięto w propozycji – po odpowiedzi propozycja zostanie przygotowana ponownie.</p>
            </div>
          )}
          {(s.verify?.length ?? 0) > 0 && (
            <div className="rounded-lg border border-navy-100 bg-white p-3 text-sm">
              <p className="flex items-center gap-1.5 font-medium text-amber-800"><ShieldAlert className="h-4 w-4" /> Do potwierdzenia ({s.verify!.length})</p>
              <ul className="mt-1 space-y-0.5 text-navy-600">{s.verify!.map((v) => <li key={v}>• {v}</li>)}</ul>
            </div>
          )}

          {/* Edytor */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor={`ans-${sid}`} className="text-sm font-medium text-navy">Twoja odpowiedź <span className="font-normal text-navy-400">(możesz ją dowolnie edytować)</span></label>
              <span className={cn('text-xs', len > def.charLimit ? 'font-semibold text-red-600' : 'text-navy-400')}>{len} / {def.charLimit} znaków</span>
            </div>
            <Textarea
              id={`ans-${sid}`}
              value={s.content}
              onChange={(e) => props.onChange(e.target.value)}
              className={cn('min-h-[260px] font-[450]', s.origin === 'ai' && !s.confirmed && 'border-violet-200 bg-violet-50/30', s.origin === 'profile' && 'border-sky-200 bg-sky-50/20')}
              placeholder="Napisz odpowiedź lub użyj jednej z akcji asystenta powyżej…"
            />
            {(fills.length > 0 || verifies.length > 0) && (
              <div className="mt-2 space-y-1.5 rounded-lg border border-navy-100 bg-white p-3 text-sm">
                {fills.length > 0 && <p className="flex items-start gap-1.5 text-red-800"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span><b>Wymaga uzupełnienia ({fills.length}):</b> {Array.from(new Set(fills.map((f) => f.slice(12, -1).trim()))).join(' · ')}</span></p>}
                {verifies.length > 0 && <p className="flex items-start gap-1.5 text-amber-800"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /><span><b>Wymaga weryfikacji ({verifies.length}):</b> {Array.from(new Set(verifies.map((f) => f.slice(16, -1).trim()))).join(' · ')}</span></p>}
              </div>
            )}
            {s.origin === 'ai' && s.content.trim() && (
              <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900">
                <input type="checkbox" checked={s.confirmed} onChange={(e) => props.onConfirm(e.target.checked)} className="mt-0.5 h-4 w-4 accent-violet-600" />
                <span>Treść została przeze mnie sprawdzona i jest zgodna ze stanem faktycznym. <span className="text-violet-700">Propozycja AI wymaga potwierdzenia przed uznaniem sekcji za gotową.</span></span>
              </label>
            )}
          </div>
        </div>
      </Card>

      <SourcesPanel title="Źródła i podstawa odpowiedzi" refs={props.sources?.length ? props.sources : undefined} query={props.sources?.length ? undefined : `${def.title} ${def.question}`} />
      {s.feedback && <FeedbackPanel kind={s.feedback.kind} items={s.feedback.items} />}
    </>
  )
}

const FB_META: Record<FeedbackItem['status'], { icon: typeof CheckCircle2; cls: string; label: string }> = {
  ok: { icon: CheckCircle2, cls: 'text-teal-600', label: 'W porządku' },
  popraw: { icon: AlertTriangle, cls: 'text-amber-600', label: 'Do poprawy' },
  brak: { icon: XCircle, cls: 'text-red-600', label: 'Brak' },
  weryfikacja: { icon: ShieldAlert, cls: 'text-amber-600', label: 'Wymaga weryfikacji' },
}

export function FeedbackPanel({ kind, items }: { kind: 'wymagania' | 'braki'; items: FeedbackItem[] }) {
  const ok = items.filter((i) => i.status === 'ok').length
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
        <p className="flex items-center gap-1.5 font-semibold text-navy">{kind === 'wymagania' ? <ListChecks className="h-4 w-4 text-teal-600" /> : <SearchCheck className="h-4 w-4 text-teal-600" />}{kind === 'wymagania' ? 'Sprawdzenie wymagań' : 'Wykryte braki'}</p>
        <span className="text-xs text-navy-400">{ok}/{items.length} w porządku · ocena automatyczna – sprawdź ręcznie</span>
      </div>
      <ul className="divide-y divide-navy-100 px-5">
        {items.map((it, i) => {
          const M = FB_META[it.status]
          return (
            <li key={i} className="flex gap-3 py-3">
              <M.icon className={cn('mt-0.5 h-5 w-5 shrink-0', M.cls)} />
              <div className="text-sm">
                <p className="font-medium text-navy">{it.label} <span className={cn('ml-1 text-xs font-semibold', M.cls)}>{M.label}</span></p>
                <p className="text-navy-600">{it.explanation}</p>
                {it.suggestion && <p className="mt-0.5 text-navy-500"><span className="font-medium text-teal-700">Sugestia: </span>{it.suggestion}</p>}
                {it.source && <p className="mt-1 text-[11px] uppercase tracking-wide text-navy-300">Źródło: {it.source}</p>}
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export function AttachmentsPanel({ d, onChange, partnerNeeded, onPartner }: { d: ApplicationDraft; onChange: (id: string, st: AttachmentStatus) => void; partnerNeeded: boolean; onPartner: (v: string) => void }) {
  const o = getOpportunity(d.opportunityId)!
  return (
    <Card>
      <div className="border-b border-navy-100 p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-navy"><FileText className="h-5 w-5 text-teal-600" /> Załączniki</h2>
        <p className="mt-1 text-sm text-navy-600">Lista wymaganych dokumentów pochodzi z regulaminu naboru. Oznacz, które masz już przygotowane. ImpactBridge nie przechowuje plików w wersji demo.</p>
      </div>
      <ul className="divide-y divide-navy-100 px-5">
        {o.requiredDocuments.map((doc) => {
          const st = d.attachments[doc.id] ?? 'brak'
          return (
            <li key={doc.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <p className="font-medium text-navy">{doc.name} {doc.mandatory ? <Badge tone="red" className="ml-1">Obowiązkowy</Badge> : <Badge className="ml-1">Opcjonalny</Badge>}</p>
                {doc.note && <p className="text-navy-500">{doc.note}</p>}
              </div>
              <Select value={st} onChange={(e) => onChange(doc.id, e.target.value as AttachmentStatus)} className={cn('w-full sm:w-44', st === 'gotowy' ? 'border-teal-300 text-teal-800' : st === 'brak' && doc.mandatory ? 'border-red-200 text-red-700' : '')} aria-label={`Status: ${doc.name}`}>
                <option value="brak">Brak</option>
                <option value="gotowy">Gotowy</option>
                <option value="nie_dotyczy">Nie dotyczy</option>
              </Select>
            </li>
          )
        })}
      </ul>
      {partnerNeeded && (
        <div className="border-t border-navy-100 p-5">
          <label className="flex items-center gap-1.5 text-sm font-medium text-navy" htmlFor="partner"><Handshake className="h-4 w-4 text-violet-600" /> Organizacja partnerska (wymagana dla grup nieformalnych)</label>
          <p className="mb-2 mt-0.5 text-xs text-navy-500">Wpisz tylko organizację, która faktycznie zgodziła się z Wami współpracować.</p>
          <Textarea id="partner" value={d.partnerNote} onChange={(e) => onPartner(e.target.value)} className="min-h-[72px]" placeholder="Nazwa, osoba kontaktowa, status rozmów…" />
        </div>
      )}
    </Card>
  )
}

export function PracticesHint({ sid, onInsert }: { sid: SectionId; onInsert: (text: string) => void }) {
  const [open, setOpen] = useState(false)
  const list = practicesForSection(sid)
  if (!list.length) return null
  return (
    <div className="mt-2 rounded-lg border border-teal-100 bg-white">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-2.5 py-2 text-left text-sm font-medium text-teal-800" aria-expanded={open}>
        <span className="flex items-center gap-1.5"><BookOpen className="h-4 w-4" /> Dobre praktyki z poradników ({list.length})</span>
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ul className="space-y-2.5 border-t border-teal-100 px-2.5 py-2.5">
          {list.map((pr) => (
            <li key={pr.id}>
              <p className="font-medium text-navy">{pr.title}{pr.automated && <Badge tone="mint" className="ml-1.5">sprawdzane automatycznie</Badge>}</p>
              <p className="text-navy-600">{pr.text}</p>
              <EvidenceQuotes items={pr.evidence} />
              <PatternBox pattern={pr.pattern} onInsert={onInsert} />
              <p className="mt-0.5 text-[11px] text-navy-400">Źródło: {pr.refs.map((r) => `${PRACTICE_SOURCES[r.source].short}, ${r.pages}`).join('; ')}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
