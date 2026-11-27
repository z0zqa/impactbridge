import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, CalendarClock, CheckCircle2, ChevronDown, ClipboardCheck, Download, FileText, Handshake, Info, ListChecks, Paperclip, SearchCheck, ShieldAlert, Sparkles, UserRound, Wand2, XCircle } from 'lucide-react'
import type { ApplicationDraft, AttachmentStatus, FeedbackItem, SectionId } from '@/types'
import { getOpportunity } from '@/data/opportunities'
import { SECTIONS, SECTION_BY_ID } from '@/data/sections'
import { Badge, Button, Card, Modal, Progress, Select, Textarea } from '@/components/ui'
import { DemoBanner, EligibilityBadge, OriginBadge, SectionStatusBadge, SectionStatusDot, SourceLegend } from '@/components/domain'
import { useStore } from '@/store/AppStore'
import { assistant, FILL_RE, VERIFY_RE } from '@/lib/ai'
import { draftProgress, draftToText, draftToWordHtml, downloadFile, sectionStatus, slug } from '@/lib/application'
import { EvidenceQuotes } from '@/components/EvidenceQuotes'
import { PatternBox } from '@/components/PatternBox'
import { cn, deadlineLabel, formatDate, formatMonth, formatPLN } from '@/lib/format'
import { AREA_LABELS, ORG_TYPE_LABELS, OWN_CONTRIBUTION_LABELS } from '@/lib/labels'
import type { OrgProfile } from '@/types'
import { PRACTICE_SOURCES, formatRefs, practicesForSection } from '@/data/bestPractices'
import { OFFER_FIELD_BY_SECTION } from '@/data/legal'
import { draftToOfferHtml } from '@/lib/offerTemplate'

type Active = SectionId | 'attachments'
type Pending = { kind: 'fill' | 'draft'; content: string; missing: string[] } | null

export default function Workspace() {
  const { id = '' } = useParams()
  const { state, updateApplication, matches, notify } = useStore()
  const nav = useNavigate()
  const d = state.applications.find((a) => a.id === id)
  const o = d ? getOpportunity(d.opportunityId) : undefined
  const loc = useLocation()
  const [active, setActive] = useState<Active>(() => ((loc.state as { section?: Active } | null)?.section ?? 'title'))
  const [busy, setBusy] = useState<string | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [lastMissing, setLastMissing] = useState<string[]>([])
  const [showProfile, setShowProfile] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)

  const progress = useMemo(() => (d ? draftProgress(d) : null), [d])

  if (!d || !o || !progress) {
    return <div className="py-20 text-center text-navy-500">Nie znaleziono wniosku. <Link to="/wnioski" className="text-teal-700 underline">Moje wnioski</Link></div>
  }
  const profile = state.profile
  const m = matches[o.id]
  const partnerNeeded = profile?.orgType ? o.eligibleApplicants.find((e) => e.type === profile.orgType)?.mode === 'with_partner' : false

  const upd = (fn: (d: ApplicationDraft) => ApplicationDraft) => updateApplication(d.id, fn)
  const setSection = (sid: SectionId, patch: Partial<ApplicationDraft['sections'][SectionId]>) =>
    upd((x) => ({ ...x, sections: { ...x.sections, [sid]: { ...x.sections[sid], ...patch, updatedAt: new Date().toISOString() } } }))

  const ctx = (sid: SectionId) => ({ profile: profile!, opportunity: o, sectionId: sid, answer: d.sections[sid].content, draft: d })

  async function runGenerate(kind: 'fill' | 'draft') {
    if (active === 'attachments' || !profile) return
    setBusy(kind)
    try {
      const res = kind === 'fill' ? await assistant.fillFromProfile(ctx(active)) : await assistant.draftAnswer(ctx(active))
      setLastMissing(res.missing)
      if (!res.content) {
        notify(res.missing[0] ?? 'Brak danych w profilu dla tej sekcji', 'warn')
        return
      }
      if (d!.sections[active].content.trim()) setPending({ kind, ...res })
      else apply(kind, res.content, 'replace')
    } finally {
      setBusy(null)
    }
  }

  function apply(kind: 'fill' | 'draft', content: string, mode: 'replace' | 'append') {
    if (active === 'attachments') return
    const cur = d!.sections[active]
    const next = mode === 'append' && cur.content.trim() ? `${cur.content.trimEnd()}\n\n${content}` : content
    setSection(active, { content: next, origin: kind === 'fill' ? (mode === 'append' && cur.origin === 'ai' ? 'ai' : 'profile') : 'ai', confirmed: false, feedback: undefined })
    setPending(null)
    notify(kind === 'fill' ? 'Uzupełniono z profilu' : 'Wstawiono propozycję odpowiedzi – sprawdź ją i uzupełnij braki', kind === 'fill' ? 'ok' : 'info')
  }

  async function runCheck(kind: 'wymagania' | 'braki') {
    if (active === 'attachments' || !profile) return
    setBusy(kind)
    try {
      const items = kind === 'wymagania' ? await assistant.checkRequirements(ctx(active)) : await assistant.findGaps(ctx(active))
      setSection(active, { feedback: { kind, items, at: new Date().toISOString() } })
    } finally {
      setBusy(null)
    }
  }

  async function bulk(kind: 'fill' | 'draft') {
    if (!profile) return
    setBusy('bulk-' + kind)
    let n = 0
    const patches: Partial<ApplicationDraft['sections']> = {}
    for (const s of SECTIONS) {
      if (d!.sections[s.id].content.trim()) continue
      const c = { ...ctx(s.id), answer: '' }
      const res = kind === 'fill' ? await assistant.fillFromProfile(c) : await assistant.draftAnswer(c)
      if (res.content) {
        patches[s.id] = { ...d!.sections[s.id], content: res.content, origin: kind === 'fill' ? 'profile' : 'ai', confirmed: false, updatedAt: new Date().toISOString() }
        n++
      }
    }
    upd((x) => ({ ...x, sections: { ...x.sections, ...patches } }))
    setBusy(null)
    notify(n ? `Uzupełniono ${n} ${n === 1 ? 'pustą sekcję' : 'pustych sekcji'}` : 'Brak pustych sekcji do uzupełnienia', n ? 'ok' : 'info')
  }

  const exportAs = (fmt: 'txt' | 'doc' | 'json' | 'oferta') => {
    const base = `wniosek-${slug(d.title)}`
    if (fmt === 'txt') downloadFile(`${base}.txt`, draftToText(d, o, profile!), 'text/plain;charset=utf-8')
    else if (fmt === 'doc') downloadFile(`${base}.doc`, draftToWordHtml(d, o, profile!), 'application/msword')
    else if (fmt === 'oferta') downloadFile(`oferta-${slug(d.title)}.doc`, draftToOfferHtml(d, o, profile!), 'application/msword')
    else downloadFile(`${base}.json`, JSON.stringify({ draft: d, opportunityId: o.id, isDemo: o.isDemo }, null, 2), 'application/json')
    setExportOpen(false)
    notify('Pobrano plik z wersją roboczą wniosku')
  }

  const idx = active === 'attachments' ? SECTIONS.length : SECTIONS.findIndex((s) => s.id === active)
  const go = (i: number) => setActive(i >= SECTIONS.length ? 'attachments' : SECTIONS[Math.max(0, i)].id)

  return (
    <div>
      <Link to="/wnioski" className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" /> Moje wnioski</Link>

      {/* Nagłówek */}
      <Card className="mb-5 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><DemoBanner compact /><Badge tone="neutral">Wersja robocza – nie zostanie wysłana automatycznie</Badge></div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight text-navy md:text-2xl">{d.title}</h1>
            <p className="mt-0.5 text-sm text-navy-500">
              <Link to={`/finansowanie/${o.id}`} className="hover:text-teal-700">{o.name}</Link> · {o.funder} ·{' '}
              <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" />termin {formatDate(o.deadline)} ({deadlineLabel(o.deadline)})</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Button variant="outline" onClick={() => setExportOpen((v) => !v)} aria-expanded={exportOpen}><Download className="h-4 w-4" /> Eksportuj <ChevronDown className="h-3.5 w-3.5" /></Button>
              {exportOpen && (
                <div className="absolute right-0 z-20 mt-1 w-72 rounded-xl border border-navy-100 bg-white p-1 shadow-pop">
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('doc')}>Dokument Word (.doc)</button>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('oferta')}>Układ urzędowej oferty (.doc)<span className="block text-xs text-navy-400">wzór z rozporządzenia, Dz.U. 2018 poz. 2057</span></button>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('txt')}>Tekst (.txt)</button>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('json')}>Dane strukturalne (.json)</button>
                </div>
              )}
            </div>
            <Button variant="secondary" onClick={() => nav(`/wnioski/${d.id}/ocena`)}><ClipboardCheck className="h-4 w-4" /> Sprawdź jakość wniosku</Button>
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-sm">
              <span className="text-navy-600">Postęp: <b className="text-navy">{progress.pct}%</b> · sekcje gotowe {progress.done}/{progress.total} · do weryfikacji {progress.verify} · załączniki {progress.attDone}/{progress.attTotal}</span>
            </div>
            <Progress value={progress.pct} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="soft" onClick={() => bulk('fill')} loading={busy === 'bulk-fill'} disabled={!!busy || !profile}><UserRound className="h-4 w-4" /> Puste sekcje z profilu</Button>
            <Button size="sm" variant="soft" onClick={() => bulk('draft')} loading={busy === 'bulk-draft'} disabled={!!busy || !profile}><Sparkles className="h-4 w-4" /> Propozycje dla pustych sekcji</Button>
          </div>
        </div>
      </Card>

      {assistant.isDemo && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p><b>Tryb demonstracyjny asystenta.</b> Propozycje powstają z szablonów wypełnianych wyłącznie danymi z Twojego profilu i regulaminu naboru – bez połączenia z modelem AI. Asystent nie dopisuje faktów: brakujące informacje oznacza jako <span className="mark-fill">[UZUPEŁNIJ: …]</span>, a twierdzenia do potwierdzenia jako <span className="mark-verify">[DO WERYFIKACJI: …]</span>.</p>
        </div>
      )}
      {!profile && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><AlertTriangle className="h-4 w-4" /> Brak profilu organizacji – akcje asystenta są niedostępne. <Link to="/profil" className="font-medium underline">Uzupełnij profil</Link></div>
      )}

      <div className="grid gap-5 lg:grid-cols-[230px_1fr] xl:grid-cols-[230px_1fr_280px]">
        {/* Nawigacja sekcji */}
        <Card className="h-fit min-w-0 p-2 lg:sticky lg:top-6">
          <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-navy-400">Sekcje wniosku</p>
          <p className="hidden px-2 pb-2 text-[11px] leading-snug text-navy-400 lg:block" title={formatRefs([{ source: 'proo', pages: 's. 13–14' }])}>Zalecana kolejność: problem → działania → rezultaty, a dopiero potem harmonogram i budżet.</p>
          <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {SECTIONS.map((s) => {
              const st = sectionStatus(d.sections[s.id])
              return (
                <button key={s.id} onClick={() => setActive(s.id)} className={cn('flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors', active === s.id ? 'bg-mint font-medium text-teal-900' : 'text-navy-600 hover:bg-navy-50')}>
                  <SectionStatusDot status={st} />
                  <span className="whitespace-nowrap lg:whitespace-normal"><span className="text-navy-400">{s.number}.</span> {s.title}</span>
                </button>
              )
            })}
            <button onClick={() => setActive('attachments')} className={cn('flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors', active === 'attachments' ? 'bg-mint font-medium text-teal-900' : 'text-navy-600 hover:bg-navy-50')}>
              <Paperclip className={cn('h-4 w-4 shrink-0', progress.attDone === progress.attTotal ? 'text-teal-600' : 'text-navy-300')} />
              <span className="whitespace-nowrap">Załączniki ({progress.attDone}/{progress.attTotal})</span>
            </button>
          </nav>
        </Card>

        {/* Edytor */}
        <div className="min-w-0 space-y-4">
          {active === 'attachments' ? (
            <AttachmentsPanel d={d} onChange={(docId, st) => upd((x) => ({ ...x, attachments: { ...x.attachments, [docId]: st } }))} partnerNeeded={partnerNeeded} onPartner={(v) => upd((x) => ({ ...x, partnerNote: v }))} />
          ) : (
            <SectionEditor
              key={active}
              sid={active}
              d={d}
              profile={profile}
              guidance={o.sectionGuidance[active]}
              busy={busy}
              lastMissing={lastMissing}
              showProfile={showProfile}
              setShowProfile={setShowProfile}
              onChange={(v) => setSection(active, { content: v, origin: d.sections[active].origin === 'empty' || !d.sections[active].content.trim() ? 'user' : d.sections[active].origin })}
              onConfirm={(v) => setSection(active, { confirmed: v })}
              onFill={() => runGenerate('fill')}
              onDraft={() => runGenerate('draft')}
              onCheck={() => runCheck('wymagania')}
              onGaps={() => runCheck('braki')}
              onInsertSkeleton={(text) => {
                const cur = d.sections[active]
                setSection(active, { content: cur.content.trim() ? `${cur.content.trimEnd()}\n\n${text}` : text, origin: cur.content.trim() ? cur.origin : 'ai', confirmed: false })
                notify('Wstawiono szkielet – zastąp znaczniki [UZUPEŁNIJ] prawdziwymi informacjami', 'info')
              }}
              criteria={o.evaluationCriteria.filter((c) => c.sections.includes(active))}
            />
          )}
          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => go(idx - 1)} disabled={idx === 0}><ArrowLeft className="h-4 w-4" /> Poprzednia</Button>
            {idx < SECTIONS.length
              ? <Button variant="outline" onClick={() => go(idx + 1)}>Następna <ArrowRight className="h-4 w-4" /></Button>
              : <Button onClick={() => nav(`/wnioski/${d.id}/ocena`)}><ClipboardCheck className="h-4 w-4" /> Sprawdź jakość wniosku</Button>}
          </div>
        </div>

        {/* Panel naboru */}
        <aside className="space-y-4 lg:col-span-2 xl:col-span-1 xl:sticky xl:top-6 xl:h-fit">
          <Card className="p-4">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-navy"><BookOpen className="h-4 w-4 text-teal-600" /> Wymogi naboru</p>
            {m && <EligibilityBadge value={m.eligibility} />}
            <ul className="mt-3 space-y-1.5 text-sm text-navy-600">
              <li>Kwota: {formatPLN(o.minGrant)} – {formatPLN(o.maxGrant)}</li>
              <li>Wkład własny: {o.ownContribution.required ? `min. ${o.ownContribution.minPercent}%` : 'nie wymagany'}</li>
              <li>Realizacja: {o.minDurationMonths}–{o.maxDurationMonths} mies.</li>
            </ul>
            {m && m.checks.some((c) => c.status !== 'spelnione') && (
              <div className="mt-3 border-t border-navy-100 pt-3">
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-navy-400">Do wyjaśnienia</p>
                <ul className="space-y-1.5 text-sm">
                  {m.checks.filter((c) => c.status !== 'spelnione').map((c) => (
                    <li key={c.id} className="flex gap-1.5">{c.status === 'niespelnione' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" /> : <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}<span className="text-navy-600">{c.label}</span></li>
                  ))}
                </ul>
              </div>
            )}
            <Link to={`/finansowanie/${o.id}`} className="mt-3 inline-block text-sm font-medium text-teal-700 hover:underline">Pełny opis naboru →</Link>
          </Card>
          <Card className="p-4">
            <p className="mb-2 text-sm font-semibold text-navy">Oznaczenia</p>
            <SourceLegend />
          </Card>
        </aside>
      </div>

      <Modal open={!!pending} onClose={() => setPending(null)} title="Sekcja zawiera już treść"
        footer={<><Button variant="ghost" onClick={() => setPending(null)}>Anuluj</Button><Button variant="outline" onClick={() => pending && apply(pending.kind, pending.content, 'append')}>Dopisz na końcu</Button><Button onClick={() => pending && apply(pending.kind, pending.content, 'replace')}>Zastąp treść</Button></>}>
        <p className="mb-3 text-sm text-navy-600">Czy zastąpić obecną odpowiedź, czy dopisać nową treść na końcu? Podgląd:</p>
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-canvas p-3 font-sans text-sm text-navy-700">{pending?.content}</pre>
      </Modal>
    </div>
  )
}

// ---------------------------------------------------------------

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

function SectionEditor(props: {
  sid: SectionId
  d: ApplicationDraft
  profile: OrgProfile | null
  guidance?: string
  busy: string | null
  lastMissing: string[]
  showProfile: boolean
  setShowProfile: (v: boolean) => void
  onChange: (v: string) => void
  onConfirm: (v: boolean) => void
  onFill: () => void
  onDraft: () => void
  onCheck: () => void
  onGaps: () => void
  onInsertSkeleton: (text: string) => void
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
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">Sekcja {def.number} z {SECTIONS.length}</span>
            <SectionStatusBadge status={status} />
            <OriginBadge origin={s.origin} confirmed={s.confirmed} />
          </div>
          <h2 className="mt-1.5 text-lg font-semibold text-navy">{def.title}</h2>
          <p className="mt-1 text-sm text-navy-600">{def.question}</p>
          <p className="mt-1.5 text-xs text-navy-400" title="Załącznik nr 1 do rozporządzenia z 24.10.2018 (Dz.U. 2018 poz. 2057)">W urzędowym wzorze oferty: <span className="text-navy-600">{OFFER_FIELD_BY_SECTION[sid]}</span></p>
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

          {props.lastMissing.length > 0 && s.content && (
            <p className="text-xs text-navy-500">Brakujące w profilu dane: {props.lastMissing.join(', ')}.</p>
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

function FeedbackPanel({ kind, items }: { kind: 'wymagania' | 'braki'; items: FeedbackItem[] }) {
  const ok = items.filter((i) => i.status === 'ok').length
  return (
    <Card>
      <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
        <p className="flex items-center gap-1.5 font-semibold text-navy">{kind === 'wymagania' ? <ListChecks className="h-4 w-4 text-teal-600" /> : <SearchCheck className="h-4 w-4 text-teal-600" />}{kind === 'wymagania' ? 'Sprawdzenie wymagań' : 'Wykryte braki'}</p>
        <span className="text-xs text-navy-400">{ok}/{items.length} w porządku · heurystyka demonstracyjna</span>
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

function AttachmentsPanel({ d, onChange, partnerNeeded, onPartner }: { d: ApplicationDraft; onChange: (id: string, st: AttachmentStatus) => void; partnerNeeded: boolean; onPartner: (v: string) => void }) {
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

function PracticesHint({ sid, onInsert }: { sid: SectionId; onInsert: (text: string) => void }) {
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
