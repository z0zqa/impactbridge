import { locale, tr } from '@/lib/edition'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarClock, ClipboardCheck, Download, FileBarChart, FileText, Scale, PencilLine, Search, Trash2 } from 'lucide-react'
import { getOpportunity } from '@/data/opportunities'
import { Badge, Button, Card, EmptyState, Modal, PageHeader, Progress } from '@/components/ui'
import { DemoBanner, OpportunityStatusBadge } from '@/components/domain'
import { useStore } from '@/store/AppStore'
import { downloadFile, slug } from '@/lib/application'
import { draftContext } from '@/forms'
import { formToHtml, formToText } from '@/forms/export'
import { cn, daysUntil, deadlineLabel, formatDate } from '@/lib/format'
import { FORM_MATCH_LABELS } from '@/knowledge/formMatch'
import { DOC_KIND_LABELS } from '@/knowledge/programmes'

export default function Applications() {
  const { state, deleteApplication, createReport, notify } = useStore()
  const nav = useNavigate()
  const [toDelete, setToDelete] = useState<string | null>(null)
  const apps = [...state.applications].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const del = apps.find((a) => a.id === toDelete)

  return (
    <div>
      <PageHeader
        title={tr('Moje wnioski', 'My applications')}
        description={tr('Wersje robocze wniosków zapisane w tej przeglądarce. ImpactBridge nie wysyła wniosków do instytucji – po przygotowaniu wyeksportuj je i złóż samodzielnie.', 'Application drafts saved in this browser. ImpactBridge does not send applications to funders – export them when ready and submit them yourself.')}
        actions={<Link to="/finansowanie"><Button><Search className="h-4 w-4" />{tr(' Znajdź finansowanie', ' Find funding')}</Button></Link>}
      />
      {apps.length === 0 ? (
        <EmptyState icon={<FileText className="h-5 w-5" />} title={tr('Nie masz jeszcze żadnych wniosków', 'You don’t have any applications yet')} text={tr('Wybierz nabór i kliknij „Przygotuj wniosek”. Asystent uzupełni go danymi z Twojego profilu.', 'Choose a call and click “Prepare application”. The assistant fills it in with data from your profile.')} action={<Link to="/finansowanie"><Button>{tr('Przeglądaj nabory', 'Browse calls')}</Button></Link>} />
      ) : (
        <div className="space-y-4">
          {apps.map((a) => {
            const o = getOpportunity(a.opportunityId)
            if (!o) return null
            const { form, ctx, progress: pr, match, usable } = draftContext(a, state)
            const days = daysUntil(o.deadline)
            return (
              <Card key={a.id} className="p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">{o.isDemo ? <DemoBanner compact /> : <Badge tone="mint">{tr('Baza wiedzy', 'Knowledge base')}</Badge>}<OpportunityStatusBadge status={o.status} /><Badge tone="neutral">{DOC_KIND_LABELS[a.docKind ?? 'wniosek']}</Badge>{usable ? <Badge tone={match.status === 'alternatywny' ? 'amber' : 'sand'}>{form.short}{match.status === 'alternatywny' ? tr(' · szablon alternatywny', ' · alternative template') : ''}</Badge> : <Badge tone="red">{FORM_MATCH_LABELS[match.status]}</Badge>}</div>
                    <Link to={`/wnioski/${a.id}`} className="mt-2 block text-lg font-semibold text-navy hover:text-teal-700">{a.title}</Link>
                    <p className="text-sm text-navy-500">{o.name} · {o.funder}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-navy-600">
                      <span className={cn('flex items-center gap-1.5', days >= 0 && days < 14 && 'font-medium text-amber-700', days < 0 && 'text-red-700')}><CalendarClock className="h-4 w-4" />{tr('Termin', 'Deadline')}: {formatDate(o.deadline)} ({deadlineLabel(o.deadline)})</span>
                      <span>{tr('Ostatnia zmiana: ', 'Last change: ')}{new Date(a.updatedAt).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    </div>
                  </div>
                  <div className="w-full md:w-60">
                    <div className="mb-1 flex justify-between text-sm"><span className="text-navy-500">{tr('Zatwierdzone pola', 'Approved fields')}</span><b className="text-navy">{usable ? `${pr.pct}%` : '—'}</b></div>
                    <Progress value={usable ? pr.pct : 0} />
                    <p className="mt-1.5 text-xs text-navy-500">{usable ? <>{tr('Zatwierdzone ', 'Approved ')}{pr.approved}/{pr.total} · {tr('z profilu', 'from profile')} {pr.fromProfile} · {tr('propozycje AI', 'AI suggestions')} {pr.aiDrafts} · {tr('do weryfikacji', 'to verify')} {pr.awaitingVerification} · {tr('czeka na dane', 'awaiting input')} {pr.awaitingInput}</> : tr('Wybierz formularz, aby liczyć postęp.', 'Choose a form to track progress.')}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-navy-100 pt-4">
                  <Link to={`/wnioski/${a.id}`}><Button size="sm"><PencilLine className="h-4 w-4" />{tr(' Kontynuuj edycję', ' Continue editing')}</Button></Link>
                  <Link to={`/wnioski/${a.id}/ocena`}><Button size="sm" variant="outline"><ClipboardCheck className="h-4 w-4" />{tr(' Kontrola jakości', ' Quality check')}</Button></Link>
                  <Button size="sm" variant="outline" onClick={() => { downloadFile(`wniosek-${slug(a.title)}.doc`, formToHtml(form, a, ctx), 'application/msword'); notify(tr('Pobrano dokument Word', 'Word document downloaded')) }} disabled={!state.profile || !usable}><Download className="h-4 w-4" /> Word</Button>
                  <Button size="sm" variant="outline" onClick={() => { downloadFile(`wniosek-${slug(a.title)}.txt`, formToText(form, a, ctx), 'text/plain;charset=utf-8'); notify(tr('Pobrano plik tekstowy', 'Text file downloaded')) }} disabled={!state.profile || !usable}><Download className="h-4 w-4" />{tr(' Tekst', ' Text')}</Button>
                  {(a.docKind ?? 'wniosek') === 'wniosek' && (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => { const r = createReport(a.id, 'korekta'); notify(tr('Utworzono szkic korekty – plan wniosku zapisano jako punkt odniesienia', 'Revision draft created – the application plan was saved as a reference'), 'info'); nav(`/wnioski/${r.id}`) }}><Scale className="h-4 w-4" />{tr(' Korekta po przyznaniu dotacji', ' Revision after the grant award')}</Button>
                      <Button size="sm" variant="ghost" onClick={() => { const r = createReport(a.id, 'sprawozdanie'); notify(tr('Utworzono szkic sprawozdania – wpisz wartości faktyczne (plan jest tylko odniesieniem)', 'Report draft created – enter the actual values (the plan is only a reference)'), 'info'); nav(`/wnioski/${r.id}`) }}><FileBarChart className="h-4 w-4" />{tr(' Przygotuj sprawozdanie', ' Prepare report')}</Button>
                    </>
                  )}
                  <Button size="sm" variant="danger" className="ml-auto" onClick={() => setToDelete(a.id)}><Trash2 className="h-4 w-4" />{tr(' Usuń', ' Delete')}</Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <Modal open={!!del} onClose={() => setToDelete(null)} title={tr('Usunąć wersję roboczą?', 'Delete the draft?')}
        footer={<><Button variant="ghost" onClick={() => setToDelete(null)}>{tr('Anuluj', 'Cancel')}</Button><Button variant="danger" onClick={() => { deleteApplication(toDelete!); setToDelete(null); notify(tr('Usunięto wersję roboczą', 'Draft deleted'), 'info') }}><Trash2 className="h-4 w-4" />{tr(' Usuń', ' Delete')}</Button></>}>
        <p className="text-sm text-navy-600">{tr('Wniosek „', 'Application “')}{del?.title}” {tr('zostanie trwale usunięty z tej przeglądarki. Jeśli chcesz zachować treść, najpierw go wyeksportuj.', 'will be permanently deleted from this browser. Export it first if you want to keep the content.')}</p>
      </Modal>
    </div>
  )
}
