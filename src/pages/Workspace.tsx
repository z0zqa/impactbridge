import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CalendarClock, ChevronDown, ClipboardCheck, ClipboardList, Database, Download, Info, Paperclip } from 'lucide-react'
import type { ApplicationDraft } from '@/types'
import { Badge, Button, Card, Progress, Select } from '@/components/ui'
import { DemoBanner } from '@/components/domain'
import { useStore } from '@/store/AppStore'
import { downloadFile, slug } from '@/lib/application'
import { cn, deadlineLabel, formatDate } from '@/lib/format'
import { APPLICATION_FORMS, FOLLOW_UP_FORMS, draftContext } from '@/forms'
import { formToHtml, formToText } from '@/forms/export'
import { assistant } from '@/lib/ai'
import { ContentBase, type BlockKey } from '@/components/workspace/ContentBase'
import { FormView } from '@/components/workspace/FormView'
import { AttachmentsPanel } from '@/components/workspace/Editors'

type Tab = 'formularz' | 'baza' | 'zalaczniki'

export default function Workspace() {
  const { id = '' } = useParams()
  const { state, updateApplication, notify } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const d = state.applications.find((a) => a.id === id)
  const initialBlock = (loc.state as { section?: BlockKey } | null)?.section
  const [tab, setTab] = useState<Tab>(initialBlock ? 'baza' : 'formularz')
  const [block, setBlock] = useState<BlockKey>(initialBlock ?? 'title')
  const [exportOpen, setExportOpen] = useState(false)

  if (!d) return <div className="py-20 text-center text-navy-500">Nie znaleziono wniosku. <Link to="/wnioski" className="text-teal-700 underline">Moje wnioski</Link></div>
  const { opportunity: o, form, ctx, progress } = draftContext(d, state)
  const profile = state.profile
  const partnerNeeded = profile?.orgType ? o.eligibleApplicants.find((e) => e.type === profile.orgType)?.mode === 'with_partner' : false
  const upd = (fn: (x: ApplicationDraft) => ApplicationDraft) => updateApplication(d.id, fn)
  const goToBlock = (k: BlockKey) => { setBlock(k); setTab('baza'); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  const exportAs = (fmt: 'txt' | 'doc' | 'json') => {
    const base = `wniosek-${slug(d.title)}-${form.id}`
    if (fmt === 'txt') downloadFile(`${base}.txt`, formToText(form, d, ctx), 'text/plain;charset=utf-8')
    else if (fmt === 'doc') downloadFile(`${base}.doc`, formToHtml(form, d, ctx), 'application/msword')
    else downloadFile(`${base}.json`, JSON.stringify({ draft: d, formId: form.id, content: state.content, opportunityId: o.id, isDemo: o.isDemo }, null, 2), 'application/json')
    setExportOpen(false)
    notify('Pobrano plik z wersją roboczą wniosku')
  }
  const attTotal = Object.keys(d.attachments).length
  const attDone = Object.values(d.attachments).filter((a) => a !== 'brak').length

  return (
    <div>
      <Link to="/wnioski" className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" /> Moje wnioski</Link>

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
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('doc')}>Formularz w układzie naboru (.doc)</button>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('txt')}>Pole po polu do przeklejenia (.txt)</button>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('json')}>Dane strukturalne (.json)</button>
                </div>
              )}
            </div>
            <Button variant="secondary" onClick={() => nav(`/wnioski/${d.id}/ocena`)}><ClipboardCheck className="h-4 w-4" /> Sprawdź jakość wniosku</Button>
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="mb-1.5 text-sm text-navy-600">Gotowość formularza: <b className="text-navy">{progress.pct}%</b> · pola gotowe {progress.done}/{progress.total} · do uzupełnienia {progress.fill} · do weryfikacji {progress.verify}{progress.tooLong ? ` · za długie ${progress.tooLong}` : ''} · do Twojej decyzji {progress.decision}</p>
            <Progress value={progress.pct} />
          </div>
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-navy-500">Formularz wniosku</span>
            <Select value={form.id} onChange={(e) => upd((x) => ({ ...x, formId: e.target.value }))} className="min-w-[260px]" aria-label="Formularz wniosku">
              {(form.kind === 'sprawozdanie' || form.kind === 'korekta' ? FOLLOW_UP_FORMS : APPLICATION_FORMS).map((f) => <option key={f.id} value={f.id}>{f.name}{f.id === o.formId ? ' (formularz naboru)' : ''}</option>)}
            </Select>
          </label>
        </div>
        {form.id !== o.formId && form.kind !== 'sprawozdanie' && form.kind !== 'korekta' && <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700"><AlertTriangle className="h-3.5 w-3.5" /> Wybrano inny formularz niż przewiduje nabór – przydatne np. gdy ten sam projekt składasz jako ofertę 19a w gminie.</p>}
      </Card>

      {assistant.isDemo && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p><b>Tryb demonstracyjny asystenta.</b> Propozycje powstają z szablonów wypełnianych wyłącznie danymi z profilu i regulaminu – bez modelu AI. Braki oznaczamy jako <span className="mark-fill">[UZUPEŁNIJ: …]</span>, twierdzenia do potwierdzenia jako <span className="mark-verify">[DO WERYFIKACJI: …]</span>. Zbyt długie pola skracamy przez obcięcie akapitów, a nie streszczenie.</p>
        </div>
      )}

      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-card" role="tablist">
        {([['formularz', ClipboardList, `Formularz: ${form.short}`], ['baza', Database, 'Baza treści projektu'], ['zalaczniki', Paperclip, `Załączniki (${attDone}/${attTotal})`]] as const).map(([k, Icon, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn('flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors', tab === k ? 'bg-navy text-white' : 'text-navy-600 hover:bg-navy-50')}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'formularz' && (
        <FormView form={form} d={d} ctx={ctx} onGoToBlock={goToBlock}
          onUpdateField={(fid, st) => upd((x) => { const fields = { ...(x.fields ?? {}) }; if (st) fields[fid] = st; else delete fields[fid]; return { ...x, fields } })} />
      )}
      {tab === 'baza' && <ContentBase draft={d} opportunity={o} form={form} active={block} setActive={setBlock} />}
      {tab === 'zalaczniki' && (
        <AttachmentsPanel d={d} onChange={(docId, st) => upd((x) => ({ ...x, attachments: { ...x.attachments, [docId]: st } }))} partnerNeeded={partnerNeeded} onPartner={(v) => upd((x) => ({ ...x, partnerNote: v }))} />
      )}
    </div>
  )
}
