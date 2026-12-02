import { tr } from '@/lib/edition'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarClock, ChevronDown, ClipboardCheck, ClipboardList, Database, Download, FileBarChart, Info, ListChecks, Paperclip, Wallet } from 'lucide-react'
import type { ApplicationDraft } from '@/types'
import { Badge, Button, Card, Progress } from '@/components/ui'
import { DemoBanner } from '@/components/domain'
import { useStore } from '@/store/AppStore'
import { downloadFile, slug } from '@/lib/application'
import { cn, deadlineLabel, formatDate } from '@/lib/format'
import { draftContext } from '@/forms'
import { formToHtml, formToText } from '@/forms/export'
import { ContentBase, type BlockKey } from '@/components/workspace/ContentBase'
import { FormView } from '@/components/workspace/FormView'
import { BudgetPanel } from '@/components/workspace/BudgetPanel'
import { ReportEditor } from '@/components/workspace/ReportEditor'
import { AttachmentsManager, OFFICIAL_FORM_ID, attachmentList, attachmentState, missingMandatory } from '@/components/workspace/AttachmentsManager'
import { FormMatchPanel, RequirementsSheet } from '@/components/knowledge/Requirements'
import { useAiStatus } from '@/components/knowledge/AiModeBadge'
import { DOC_KIND_LABELS } from '@/knowledge/programmes'
import { saveFile } from '@/lib/files'
import { FormImportModal } from '@/components/workspace/FormImport'
import { liveApi, type ParsedForm } from '@/lib/live/api'
import { uploadedFormId } from '@/lib/live/adapter'

type Tab = 'formularz' | 'wymagania' | 'baza' | 'budzet' | 'sprawozdanie' | 'zalaczniki'

export default function Workspace() {
  const { id = '' } = useParams()
  const { state, updateApplication, notify } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const ai = useAiStatus()
  const d = state.applications.find((a) => a.id === id)
  const initialBlock = (loc.state as { section?: BlockKey } | null)?.section
  const isReport = d?.docKind === 'sprawozdanie_koncowe' || d?.docKind === 'sprawozdanie_czesciowe'
  const [tab, setTab] = useState<Tab>(initialBlock ? 'baza' : 'formularz')
  const [block, setBlock] = useState<BlockKey>(initialBlock ?? 'title')
  const [exportOpen, setExportOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  const [imported, setImported] = useState<{ parsed: ParsedForm; name: string } | null>(null)
  const exportRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!exportOpen) return
    const out = (e: PointerEvent) => { if (!exportRef.current?.contains(e.target as Node)) setExportOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setExportOpen(false) }
    document.addEventListener('pointerdown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', esc) }
  }, [exportOpen])

  if (!d) return <div className="py-20 text-center text-navy-500">{tr('Nie znaleziono wniosku. ', 'Application not found. ')}<Link to="/wnioski" className="text-teal-700 underline">{tr('Moje wnioski', 'My applications')}</Link></div>
  const { opportunity: o, form, ctx, progress, match, usable } = draftContext(d, state)
  const profile = state.profile
  const partnerNeeded = profile?.orgType ? o.eligibleApplicants.find((e) => e.type === profile.orgType)?.mode === 'with_partner' : false
  const upd = (fn: (x: ApplicationDraft) => ApplicationDraft) => updateApplication(d.id, fn)
  const goToBlock = (k: BlockKey) => {
    if (k === 'budget-lines') { setTab('budzet') } else { setBlock(k); setTab('baza') }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const exportAs = (fmt: 'txt' | 'doc' | 'json') => {
    const base = `${slug(d.title)}-${form.id}`
    if (fmt === 'txt') downloadFile(`${base}.txt`, formToText(form, d, ctx, match.status), 'text/plain;charset=utf-8')
    else if (fmt === 'doc') downloadFile(`${base}.doc`, formToHtml(form, d, ctx, match.status), 'application/msword')
    else downloadFile(`${base}.json`, JSON.stringify({ draft: d, formId: form.id, formMatch: match.status, content: state.content, opportunityId: o.id, isDemo: o.isDemo }, null, 2), 'application/json')
    setExportOpen(false)
    notify(tr('Pobrano plik z wersją roboczą', 'Draft file downloaded'))
  }
  const atts = attachmentList(o, d)
  const attDone = atts.filter((a) => ['dodany', 'nie_dotyczy'].includes(attachmentState(d, a.id, a.mandatory))).length
  const missingAtt = missingMandatory(o, d)

  const tabs: [Tab, typeof ClipboardList, string][] = [
    ['formularz', ClipboardList, usable ? `${tr('Formularz', 'Form')}: ${form.short}` : tr('Formularz – wymaga decyzji', 'Form – decision needed')],
    ['wymagania', ListChecks, tr('Wymagania naboru', 'Call requirements')],
    ['baza', Database, tr('Baza treści projektu', 'Project content base')],
    ['budzet', Wallet, tr('Budżet', 'Budget')],
    ...(isReport ? [['sprawozdanie', FileBarChart, tr('Plan i wykonanie', 'Plan and delivery')] as [Tab, typeof ClipboardList, string]] : []),
    ['zalaczniki', Paperclip, tr(`Załączniki (${attDone}/${atts.length})`, `Attachments (${attDone}/${atts.length})`)],
  ]

  return (
    <div>
      <Link to="/wnioski" className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" />{tr(' Moje wnioski', ' My applications')}</Link>

      <Card className="mb-5 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            {(o.isDemo || (d.docKind && d.docKind !== 'wniosek')) && <div className="flex flex-wrap items-center gap-2">{o.isDemo && <DemoBanner compact />}{d.docKind && d.docKind !== 'wniosek' && <Badge tone="neutral">{DOC_KIND_LABELS[d.docKind]}</Badge>}</div>}
            <h1 className="mt-2 text-display font-semibold text-navy">{d.title}</h1>
            <p className="mt-0.5 text-sm text-navy-500">
              <Link to={`/finansowanie/${o.id}`} className="hover:text-teal-700">{o.name}</Link> · {o.funder}
              {!o.unknown?.includes('termin') && <> · <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" />{tr('termin', 'deadline')} {formatDate(o.deadline)} ({deadlineLabel(o.deadline)})</span></>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative" ref={exportRef}>
              <Button variant="outline" onClick={() => setExportOpen((v) => !v)} aria-expanded={exportOpen} disabled={!usable}><Download className="h-4 w-4" />{tr(' Eksportuj ', ' Export ')}<ChevronDown className="h-3.5 w-3.5" /></Button>
              {exportOpen && (
                <div className="pop-in absolute right-0 z-20 mt-1 w-72 origin-top-right rounded-xl border border-navy-100 bg-surface p-1 shadow-pop" role="menu">
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('doc')}>{tr('Formularz w układzie naboru (.doc)', 'Form in the call’s layout (.doc)')}</button>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('txt')}>{tr('Pole po polu do przeklejenia (.txt)', 'Field by field for copy-paste (.txt)')}</button>
                  <button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-navy-50" onClick={() => exportAs('json')}>{tr('Dane strukturalne (.json)', 'Structured data (.json)')}</button>
                  <p className="border-t border-navy-100 px-3 py-2 text-xs text-navy-500">{tr('ImpactBridge nie wysyła wniosku – składasz go samodzielnie u grantodawcy.', 'ImpactBridge does not submit the application – you submit it yourself to the funder.')}</p>
                </div>
              )}
            </div>
            <Button variant="secondary" onClick={() => nav(`/wnioski/${d.id}/ocena`)}><ClipboardCheck className="h-4 w-4" />{tr(' Sprawdź jakość wniosku', ' Check application quality')}</Button>
          </div>
        </div>
        {usable ? (
          <div className="mt-4">
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <p className="text-navy-600">{tr('Zatwierdzone pola: ', 'Approved fields: ')}<b className="tabular-nums text-navy">{progress.approved} z {progress.total}</b></p>
              <p className="text-navy-500">{[
                progress.awaitingInput ? tr(`${progress.awaitingInput} ${progress.awaitingInput === 1 ? 'pole czeka' : 'pól czeka'} na Wasze informacje`, `${progress.awaitingInput} ${progress.awaitingInput === 1 ? 'field is' : 'fields are'} waiting for your information`) : null,
                progress.awaitingVerification ? tr(`${progress.awaitingVerification} do przeczytania i zatwierdzenia`, `${progress.awaitingVerification} to read and approve`) : null,
                missingAtt ? tr(`${missingAtt} ${missingAtt === 1 ? 'brakujący załącznik' : 'brakujące załączniki'}`, `${missingAtt} missing ${missingAtt === 1 ? 'attachment' : 'attachments'}`) : null,
              ].filter(Boolean).join(' · ') || (progress.approved === progress.total ? tr('Wszystkie pola zatwierdzone – możesz sprawdzić jakość i wyeksportować wniosek.', 'All fields approved – you can check quality and export the application.') : tr('Przeczytaj propozycje i zatwierdź pola.', 'Read the suggestions and approve the fields.'))}</p>
            </div>
            <Progress value={progress.pct} />
          </div>
        ) : <p className="mt-4 text-sm text-red-700">{tr('Postęp nie jest liczony, dopóki formularz nie zostanie potwierdzony lub świadomie wybrany.', 'Progress is not counted until the form is confirmed or deliberately chosen.')}</p>}
      </Card>

      <div className="mb-5 flex items-start gap-2 rounded-xl border border-navy-100 bg-surface p-3 text-sm text-navy-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
        <p className="flex-1">{ai.mode === 'ai'
          ? tr('Propozycje odpowiedzi powstają na podstawie Waszego profilu, opisu projektu i wymagań naboru. Gdy czegoś brakuje, zadamy konkretne pytanie zamiast zgadywać. Każdą propozycję przeczytaj i zatwierdź.', 'Suggested answers are based on your profile, project description and call requirements. When something is missing we ask a specific question instead of guessing. Read and approve every suggestion.')
          : tr('Pola uzupełniamy danymi z Waszego profilu i odpowiedziami na pytania. Gdy czegoś brakuje, zobaczysz konkretne pytanie przy polu. Każdą odpowiedź przeczytaj i zatwierdź.', 'We fill fields with data from your profile and your answers. When something is missing you will see a specific question next to the field. Read and approve every answer.')}</p>
      </div>

      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-surface p-1 shadow-card" role="tablist">
        {tabs.map(([k, Icon, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn('flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors', tab === k ? 'bg-navy text-white' : 'text-navy-600 hover:bg-navy-50')}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'formularz' && (
        <div className="space-y-5">
          {(
            <FormMatchPanel o={o} d={d} match={match}
              onChoose={(formId) => { upd((x) => ({ ...x, formId, altFormAck: { formId, at: new Date().toISOString() } })); notify(tr('Wybrano szablon alternatywny – jest oznaczony w nagłówku i eksporcie', 'Alternative template chosen – it is marked in the header and in the export'), 'info') }}
              uploading={importing}
              onRevertUpload={() => { upd((x) => ({ ...x, formId: undefined, uploadedForm: undefined })); notify(tr('Przywrócono szablon naboru. Treść projektu została bez zmian.', 'Call template restored. Project content unchanged.'), 'info') }}
              onUploadOfficial={async (file) => {
                setImporting(true)
                try {
                  // kopia pliku w załącznikach (na tym urządzeniu) – do porównania z oryginałem
                  const meta = await saveFile(file).catch(() => null)
                  if (meta) upd((x) => ({ ...x, attachmentItems: { ...(x.attachmentItems ?? {}), [OFFICIAL_FORM_ID]: { status: 'dodany', fileIds: [...(x.attachmentItems?.[OFFICIAL_FORM_ID]?.fileIds ?? []), meta.id], note: tr('wzór formularza grantodawcy', 'funder’s form template') } } }))
                  const parsed = await liveApi.parseForm(file)
                  setImported({ parsed, name: file.name })
                } catch (e) { notify((e as Error).message, 'warn') } finally { setImporting(false) }
              }} />
          )}
          <FormImportModal open={!!imported} onClose={() => setImported(null)} parsed={imported?.parsed ?? null} fileName={imported?.name ?? ''}
            onConfirm={(f) => { upd((x) => ({ ...x, uploadedForm: f, formId: uploadedFormId(x.id) })); setImported(null); notify(tr(`Utworzono szablon z wgranego wzoru (${f.sections.reduce((a, s) => a + s.fields.length, 0)} pól). Dotychczasowa treść projektu została zachowana.`, `Template created from the uploaded form (${f.sections.reduce((a, s) => a + s.fields.length, 0)} fields). Existing project content was kept.`)) }} />
          {usable && (
            <FormView form={form} d={d} ctx={ctx} onGoToBlock={goToBlock}
              onUpdateField={(fid, st) => upd((x) => { const fields = { ...(x.fields ?? {}) }; if (st) fields[fid] = st; else delete fields[fid]; return { ...x, fields } })} />
          )}
        </div>
      )}
      {tab === 'wymagania' && <RequirementsSheet o={o} match={match} />}
      {tab === 'baza' && <ContentBase draft={d} opportunity={o} form={usable ? form : undefined} active={block === 'budget-lines' ? 'title' : block} setActive={(k) => (k === 'budget-lines' ? setTab('budzet') : setBlock(k))} />}
      {tab === 'budzet' && <BudgetPanel d={d} o={o} upd={upd} />}
      {tab === 'sprawozdanie' && isReport && <ReportEditor d={d} upd={upd} />}
      {tab === 'zalaczniki' && <AttachmentsManager d={d} o={o} upd={upd} partnerNeeded={partnerNeeded} />}
    </div>
  )
}
