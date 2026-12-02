import { tr } from '@/lib/edition'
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
  get projectTitle() { return tr('Tytuł projektu', 'Project title') }, get projectProblem() { return tr('Problem', 'Problem') }, get targetGroups() { return tr('Grupy docelowe', 'Target groups') }, get projectImpact() { return tr('Oczekiwany wpływ', 'Expected impact') }, get mission() { return tr('Misja', 'Mission') },
  get projectBeneficiaries() { return tr('Odbiorcy', 'Beneficiaries') }, get projectActivities() { return tr('Planowane działania', 'Planned activities') }, projectStart: 'Start', get projectDurationMonths() { return tr('Czas trwania (mies.)', 'Duration (months)') },
  get members() { return tr('Członkowie', 'Members') }, get volunteers() { return tr('Wolontariusze', 'Volunteers') }, get employees() { return tr('Pracownicy', 'Staff') }, get equipment() { return tr('Sprzęt i zasoby', 'Equipment and resources') }, get previousProjects() { return tr('Doświadczenie', 'Experience') },
  get projectBudget() { return tr('Budżet projektu', 'Project budget') }, get fundingNeeded() { return tr('Wnioskowana kwota', 'Requested amount') }, get ownContribution() { return tr('Wkład własny', 'Co-funding') }, get ownContributionDetails() { return tr('Opis wkładu', 'Co-funding description') },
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
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">{def.group === 'core' ? `Blok podstawowy ${def.number}` : tr('Blok dodatkowy', 'Additional block')}</span>
            <SectionStatusBadge status={status} />
            <OriginBadge origin={s.origin} confirmed={s.confirmed} />
          </div>
          <h2 className="mt-1.5 text-lg font-semibold text-navy">{def.title}</h2>
          <p className="mt-1 text-sm text-navy-600">{def.question}</p>
          <p className="mt-1.5 text-xs text-navy-400">
            {props.usedIn?.length ? <>{tr('W tym formularzu trafia do: ', 'In this form it goes into: ')}<span className="text-navy-600">{props.usedIn.join(' · ')}</span>. </> : null}
            {tr(`Blok wykorzystywany w ${blockReuse(sid)} z ${FORM_COUNT} szablonów formularzy – wypełniasz go raz.`, `Block used in ${blockReuse(sid)} of ${FORM_COUNT} form templates – you fill it in once.`)}
          </p>
        </div>

        <div className="space-y-4 p-5">
          {/* Instrukcje */}
          <div className="rounded-xl bg-canvas p-3.5 text-sm">
            <p className="flex items-center gap-1.5 font-medium text-navy"><Info className="h-4 w-4 text-teal-600" />{tr(' Wskazówki', ' Tips')}</p>
            <p className="mt-1 text-navy-600">{def.guidance}</p>
            {props.guidance && <p className="mt-2 rounded-lg border border-sand-200 bg-sand/60 p-2.5 text-navy-700"><Badge tone="sand" className="mr-1.5">{tr('Regulamin naboru', 'Call rules')}</Badge>{props.guidance}</p>}
            <PracticesHint sid={sid} onInsert={props.onInsertSkeleton} />
            {props.criteria.length > 0 && (
              <div className="mt-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">{tr('Kryteria oceny związane z tą sekcją', 'Assessment criteria related to this section')}</p>
                <ul className="mt-1 space-y-0.5 text-navy-600">{props.criteria.map((c) => <li key={c.id}>• {c.name} <span className="text-navy-400">({c.maxPoints} {tr('pkt', 'pts')})</span></li>)}</ul>
              </div>
            )}
          </div>

          {/* Dane z profilu */}
          {profile && def.profileFields.length > 0 && (
            <div className="rounded-xl border border-sky-100 bg-sky-50/50">
              <button onClick={() => props.setShowProfile(!props.showProfile)} className="flex w-full items-center justify-between px-3.5 py-2.5 text-sm font-medium text-sky-900" aria-expanded={props.showProfile}>
                <span className="flex items-center gap-1.5"><UserRound className="h-4 w-4" />{tr(' Informacje z profilu dla tej sekcji', ' Profile information for this section')}</span>
                <ChevronDown className={cn('h-4 w-4 transition-transform', props.showProfile && 'rotate-180')} />
              </button>
              {props.showProfile && (
                <dl className="space-y-2 border-t border-sky-100 px-3.5 py-3 text-sm">
                  {def.profileFields.map((k) => {
                    const v = profileSnippet(profile, k)
                    return (
                      <div key={k}>
                        <dt className="text-xs uppercase tracking-wide text-sky-800/70">{PROFILE_FIELD_LABELS[k] ?? k}</dt>
                        <dd className="text-navy-700">{v || <Badge tone="red">{tr('Brak w profilu – wymaga uzupełnienia', 'Missing in profile – needs completing')}</Badge>}</dd>
                      </div>
                    )
                  })}
                  <Link to="/profil" className="inline-block text-xs font-medium text-sky-800 underline">{tr('Edytuj profil', 'Edit profile')}</Link>
                </dl>
              )}
            </div>
          )}

          {/* Akcje asystenta */}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Button variant="outline" size="sm" className="h-auto min-h-9 whitespace-normal py-2" onClick={props.onFill} loading={busy === 'fill'} disabled={disabled}><UserRound className="h-4 w-4 shrink-0" />{tr(' Uzupełnij z profilu', ' Fill in from profile')}</Button>
            <Button variant="outline" size="sm" className="h-auto min-h-9 whitespace-normal py-2" onClick={props.onDraft} loading={busy === 'draft'} disabled={disabled}><Wand2 className="h-4 w-4 shrink-0" />{tr(' Przygotuj propozycję odpowiedzi', ' Prepare a suggested answer')}</Button>
            <Button variant="outline" size="sm" className="h-auto min-h-9 whitespace-normal py-2" onClick={props.onCheck} loading={busy === 'wymagania'} disabled={disabled}><ListChecks className="h-4 w-4 shrink-0" />{tr(' Sprawdź wymagania', ' Check requirements')}</Button>
            <Button variant="outline" size="sm" className="h-auto min-h-9 whitespace-normal py-2" onClick={props.onGaps} loading={busy === 'braki'} disabled={disabled}><SearchCheck className="h-4 w-4 shrink-0" />{tr(' Wskaż braki', ' Show gaps')}</Button>
          </div>

          {(s.missing?.length ?? 0) > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-medium text-amber-900"><AlertTriangle className="h-4 w-4" />{tr(' Brakujące informacje w tym bloku (', ' Missing information in this block (')}{s.missing!.length})</p>
                <Button size="sm" variant="outline" onClick={props.onInterview}><MessageSquareText className="h-4 w-4" />{tr(' Odpowiedz na brakujące pytania', ' Answer the missing questions')}</Button>
              </div>
              <ul className="mt-1.5 space-y-0.5 text-navy-700">{s.missing!.slice(0, 6).map((m) => <li key={m.key}>• {m.question}{m.hint ? <span className="text-navy-400"> – {m.hint}</span> : null}</li>)}{s.missing!.length > 6 && <li className="text-navy-400">…{tr('i', 'and')} {s.missing!.length - 6} {tr('więcej', 'more')}</li>}</ul>
              <p className="mt-1 text-xs text-navy-500">{tr('Fragmenty bez tych informacji pominięto w propozycji – po odpowiedzi propozycja zostanie przygotowana ponownie.', 'Parts without this information were left out of the suggestion – after you answer, the suggestion will be prepared again.')}</p>
            </div>
          )}
          {(s.verify?.length ?? 0) > 0 && (
            <div className="rounded-lg border border-navy-100 bg-surface p-3 text-sm">
              <p className="flex items-center gap-1.5 font-medium text-amber-800"><ShieldAlert className="h-4 w-4" />{tr(' Do potwierdzenia (', ' To confirm (')}{s.verify!.length})</p>
              <ul className="mt-1 space-y-0.5 text-navy-600">{s.verify!.map((v) => <li key={v}>• {v}</li>)}</ul>
            </div>
          )}

          {/* Edytor */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor={`ans-${sid}`} className="text-sm font-medium text-navy">{tr('Twoja odpowiedź ', 'Your answer ')}<span className="font-normal text-navy-400">{tr('(możesz ją dowolnie edytować)', '(you can edit it freely)')}</span></label>
              <span className={cn('text-xs', len > def.charLimit ? 'font-semibold text-red-600' : 'text-navy-400')}>{len} / {def.charLimit} {tr('znaków', 'characters')}</span>
            </div>
            <Textarea
              id={`ans-${sid}`}
              value={s.content}
              onChange={(e) => props.onChange(e.target.value)}
              className={cn('min-h-[260px] font-[450]', s.origin === 'ai' && !s.confirmed && 'border-violet-200 bg-violet-50/30', s.origin === 'profile' && 'border-sky-200 bg-sky-50/20')}
              placeholder={tr('Napisz odpowiedź lub użyj jednej z akcji asystenta powyżej…', 'Write an answer or use one of the assistant actions above…')}
            />
            {(fills.length > 0 || verifies.length > 0) && (
              <div className="mt-2 space-y-1.5 rounded-lg border border-navy-100 bg-surface p-3 text-sm">
                {fills.length > 0 && <p className="flex items-start gap-1.5 text-red-800"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span><b>{tr('Wymaga uzupełnienia (', 'Needs completing (')}{fills.length}):</b> {Array.from(new Set(fills.map((f) => f.slice(12, -1).trim()))).join(' · ')}</span></p>}
                {verifies.length > 0 && <p className="flex items-start gap-1.5 text-amber-800"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /><span><b>{tr('Wymaga weryfikacji (', 'Needs verification (')}{verifies.length}):</b> {Array.from(new Set(verifies.map((f) => f.slice(16, -1).trim()))).join(' · ')}</span></p>}
              </div>
            )}
            {s.origin === 'ai' && s.content.trim() && (
              <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900">
                <input type="checkbox" checked={s.confirmed} onChange={(e) => props.onConfirm(e.target.checked)} className="mt-0.5 h-4 w-4 accent-violet-600" />
                <span>{tr('Treść została przeze mnie sprawdzona i jest zgodna ze stanem faktycznym. ', 'I have checked this content and it matches the facts. ')}<span className="text-violet-700">{tr('Propozycja AI wymaga potwierdzenia przed uznaniem sekcji za gotową.', 'An AI suggestion must be confirmed before the section counts as ready.')}</span></span>
              </label>
            )}
          </div>
        </div>
      </Card>

      <SourcesPanel title={tr('Źródła i podstawa odpowiedzi', 'Sources and basis of the answer')} refs={props.sources?.length ? props.sources : undefined} query={props.sources?.length ? undefined : `${def.title} ${def.question}`} />
      {s.feedback && <FeedbackPanel kind={s.feedback.kind} items={s.feedback.items} />}
    </>
  )
}

const FB_META: Record<FeedbackItem['status'], { icon: typeof CheckCircle2; cls: string; label: string }> = {
  ok: { icon: CheckCircle2, cls: 'text-teal-600', get label() { return tr('W porządku', 'OK') } },
  popraw: { icon: AlertTriangle, cls: 'text-amber-600', get label() { return tr('Do poprawy', 'To improve') } },
  brak: { icon: XCircle, cls: 'text-red-600', get label() { return tr('Brak', 'Missing') } },
  weryfikacja: { icon: ShieldAlert, cls: 'text-amber-600', get label() { return tr('Wymaga weryfikacji', 'Needs verification') } },
}

export function FeedbackPanel({ kind, items }: { kind: 'wymagania' | 'braki'; items: FeedbackItem[] }) {
  const ok = items.filter((i) => i.status === 'ok').length
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
        <p className="flex items-center gap-1.5 font-semibold text-navy">{kind === 'wymagania' ? <ListChecks className="h-4 w-4 text-teal-600" /> : <SearchCheck className="h-4 w-4 text-teal-600" />}{kind === 'wymagania' ? tr('Sprawdzenie wymagań', 'Requirements check') : tr('Wykryte braki', 'Gaps found')}</p>
        <span className="text-xs text-navy-400">{ok}/{items.length} {tr('w porządku · ocena automatyczna – sprawdź ręcznie', 'OK · automatic check – verify manually')}</span>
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
                {it.suggestion && <p className="mt-0.5 text-navy-500"><span className="font-medium text-teal-700">{tr('Sugestia', 'Suggestion')}: </span>{it.suggestion}</p>}
                {it.source && <p className="mt-1 text-xs uppercase tracking-wide text-navy-300">{tr('Źródło', 'Source')}: {it.source}</p>}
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
        <h2 className="flex items-center gap-2 text-lg font-semibold text-navy"><FileText className="h-5 w-5 text-teal-600" />{tr(' Załączniki', ' Attachments')}</h2>
        <p className="mt-1 text-sm text-navy-600">{tr('Lista wymaganych dokumentów pochodzi z regulaminu naboru. Oznacz, które masz już przygotowane. ImpactBridge nie przechowuje plików w wersji demo.', 'The list of required documents comes from the call rules. Mark the ones you already have. ImpactBridge does not store files in the demo.')}</p>
      </div>
      <ul className="divide-y divide-navy-100 px-5">
        {o.requiredDocuments.map((doc) => {
          const st = d.attachments[doc.id] ?? 'brak'
          return (
            <li key={doc.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <p className="font-medium text-navy">{doc.name} {doc.mandatory ? <Badge tone="red" className="ml-1">{tr('Obowiązkowy', 'Mandatory')}</Badge> : <Badge className="ml-1">{tr('Opcjonalny', 'Optional')}</Badge>}</p>
                {doc.note && <p className="text-navy-500">{doc.note}</p>}
              </div>
              <Select value={st} onChange={(e) => onChange(doc.id, e.target.value as AttachmentStatus)} className={cn('w-full sm:w-44', st === 'gotowy' ? 'border-teal-300 text-teal-800' : st === 'brak' && doc.mandatory ? 'border-red-200 text-red-700' : '')} aria-label={`Status: ${doc.name}`}>
                <option value="brak">{tr('Brak', 'Missing')}</option>
                <option value="gotowy">{tr('Gotowy', 'Ready')}</option>
                <option value="nie_dotyczy">{tr('Nie dotyczy', 'Not applicable')}</option>
              </Select>
            </li>
          )
        })}
      </ul>
      {partnerNeeded && (
        <div className="border-t border-navy-100 p-5">
          <label className="flex items-center gap-1.5 text-sm font-medium text-navy" htmlFor="partner"><Handshake className="h-4 w-4 text-violet-600" />{tr(' Organizacja partnerska (wymagana dla grup nieformalnych)', ' Partner organisation (required for informal groups)')}</label>
          <p className="mb-2 mt-0.5 text-xs text-navy-500">{tr('Wpisz tylko organizację, która faktycznie zgodziła się z Wami współpracować.', 'Only enter an organisation that has actually agreed to work with you.')}</p>
          <Textarea id="partner" value={d.partnerNote} onChange={(e) => onPartner(e.target.value)} className="min-h-[72px]" placeholder={tr('Nazwa, osoba kontaktowa, status rozmów…', 'Name, contact person, status of talks…')} />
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
    <div className="mt-2 rounded-lg border border-teal-100 bg-surface">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-2.5 py-2 text-left text-sm font-medium text-teal-800" aria-expanded={open}>
        <span className="flex items-center gap-1.5"><BookOpen className="h-4 w-4" />{tr(' Dobre praktyki z poradników (', ' Good practices from guides (')}{list.length})</span>
        <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ul className="space-y-2.5 border-t border-teal-100 px-2.5 py-2.5">
          {list.map((pr) => (
            <li key={pr.id}>
              <p className="font-medium text-navy">{pr.title}{pr.automated && <Badge tone="mint" className="ml-1.5">{tr('sprawdzane automatycznie', 'checked automatically')}</Badge>}</p>
              <p className="text-navy-600">{pr.text}</p>
              <EvidenceQuotes items={pr.evidence} />
              <PatternBox pattern={pr.pattern} onInsert={onInsert} />
              <p className="mt-0.5 text-xs text-navy-400">{tr('Źródło', 'Source')}: {pr.refs.map((r) => `${PRACTICE_SOURCES[r.source].short}, ${r.pages}`).join('; ')}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
