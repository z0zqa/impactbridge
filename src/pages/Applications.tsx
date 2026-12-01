import { locale } from '@/lib/edition'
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
        title="Moje wnioski"
        description="Wersje robocze wniosków zapisane w tej przeglądarce. ImpactBridge nie wysyła wniosków do instytucji – po przygotowaniu wyeksportuj je i złóż samodzielnie."
        actions={<Link to="/finansowanie"><Button><Search className="h-4 w-4" /> Znajdź finansowanie</Button></Link>}
      />
      {apps.length === 0 ? (
        <EmptyState icon={<FileText className="h-5 w-5" />} title="Nie masz jeszcze żadnych wniosków" text="Wybierz nabór i kliknij „Przygotuj wniosek”. Asystent uzupełni go danymi z Twojego profilu." action={<Link to="/finansowanie"><Button>Przeglądaj nabory</Button></Link>} />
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
                    <div className="flex flex-wrap items-center gap-2">{o.isDemo ? <DemoBanner compact /> : <Badge tone="mint">Baza wiedzy</Badge>}<OpportunityStatusBadge status={o.status} /><Badge tone="neutral">{DOC_KIND_LABELS[a.docKind ?? 'wniosek']}</Badge>{usable ? <Badge tone={match.status === 'alternatywny' ? 'amber' : 'sand'}>{form.short}{match.status === 'alternatywny' ? ' · szablon alternatywny' : ''}</Badge> : <Badge tone="red">{FORM_MATCH_LABELS[match.status]}</Badge>}</div>
                    <Link to={`/wnioski/${a.id}`} className="mt-2 block text-lg font-semibold text-navy hover:text-teal-700">{a.title}</Link>
                    <p className="text-sm text-navy-500">{o.name} · {o.funder}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-navy-600">
                      <span className={cn('flex items-center gap-1.5', days >= 0 && days < 14 && 'font-medium text-amber-700', days < 0 && 'text-red-700')}><CalendarClock className="h-4 w-4" />Termin: {formatDate(o.deadline)} ({deadlineLabel(o.deadline)})</span>
                      <span>Ostatnia zmiana: {new Date(a.updatedAt).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    </div>
                  </div>
                  <div className="w-full md:w-60">
                    <div className="mb-1 flex justify-between text-sm"><span className="text-navy-500">Zatwierdzone pola</span><b className="text-navy">{usable ? `${pr.pct}%` : '—'}</b></div>
                    <Progress value={usable ? pr.pct : 0} />
                    <p className="mt-1.5 text-xs text-navy-500">{usable ? <>Zatwierdzone {pr.approved}/{pr.total} · z profilu {pr.fromProfile} · propozycje AI {pr.aiDrafts} · do weryfikacji {pr.awaitingVerification} · czeka na dane {pr.awaitingInput}</> : 'Wybierz formularz, aby liczyć postęp.'}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-navy-100 pt-4">
                  <Link to={`/wnioski/${a.id}`}><Button size="sm"><PencilLine className="h-4 w-4" /> Kontynuuj edycję</Button></Link>
                  <Link to={`/wnioski/${a.id}/ocena`}><Button size="sm" variant="outline"><ClipboardCheck className="h-4 w-4" /> Kontrola jakości</Button></Link>
                  <Button size="sm" variant="outline" onClick={() => { downloadFile(`wniosek-${slug(a.title)}.doc`, formToHtml(form, a, ctx), 'application/msword'); notify('Pobrano dokument Word') }} disabled={!state.profile || !usable}><Download className="h-4 w-4" /> Word</Button>
                  <Button size="sm" variant="outline" onClick={() => { downloadFile(`wniosek-${slug(a.title)}.txt`, formToText(form, a, ctx), 'text/plain;charset=utf-8'); notify('Pobrano plik tekstowy') }} disabled={!state.profile || !usable}><Download className="h-4 w-4" /> Tekst</Button>
                  {(a.docKind ?? 'wniosek') === 'wniosek' && (
                    <>
                      <Button size="sm" variant="ghost" onClick={() => { const r = createReport(a.id, 'korekta'); notify('Utworzono szkic korekty – plan wniosku zapisano jako punkt odniesienia', 'info'); nav(`/wnioski/${r.id}`) }}><Scale className="h-4 w-4" /> Korekta po przyznaniu dotacji</Button>
                      <Button size="sm" variant="ghost" onClick={() => { const r = createReport(a.id, 'sprawozdanie'); notify('Utworzono szkic sprawozdania – wpisz wartości faktyczne (plan jest tylko odniesieniem)', 'info'); nav(`/wnioski/${r.id}`) }}><FileBarChart className="h-4 w-4" /> Przygotuj sprawozdanie</Button>
                    </>
                  )}
                  <Button size="sm" variant="danger" className="ml-auto" onClick={() => setToDelete(a.id)}><Trash2 className="h-4 w-4" /> Usuń</Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <Modal open={!!del} onClose={() => setToDelete(null)} title="Usunąć wersję roboczą?"
        footer={<><Button variant="ghost" onClick={() => setToDelete(null)}>Anuluj</Button><Button variant="danger" onClick={() => { deleteApplication(toDelete!); setToDelete(null); notify('Usunięto wersję roboczą', 'info') }}><Trash2 className="h-4 w-4" /> Usuń</Button></>}>
        <p className="text-sm text-navy-600">Wniosek „{del?.title}” zostanie trwale usunięty z tej przeglądarki. Jeśli chcesz zachować treść, najpierw go wyeksportuj.</p>
      </Modal>
    </div>
  )
}
