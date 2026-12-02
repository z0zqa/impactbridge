import { tr } from '@/lib/edition'
import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CheckCircle2, ClipboardCheck, FileWarning, PencilLine, ShieldAlert, Info } from 'lucide-react'
import { getOpportunity } from '@/data/opportunities'
import { SECTION_BY_ID } from '@/data/sections'
import { Badge, Button, Card, PageHeader } from '@/components/ui'
import { DemoBanner } from '@/components/domain'
import { useStore } from '@/store/AppStore'
import { runQualityCheck, withContent, type QualityStatus } from '@/lib/application'
import { draftContext, evaluateRules } from '@/forms'
import { cn } from '@/lib/format'
import { GENERAL_PRACTICES, formatRefs } from '@/data/bestPractices'
import { reviewApplication } from '@/lib/review'
import { ReviewerPanel } from '@/components/knowledge/Reviewer'

const META: Record<QualityStatus, { label: string; icon: typeof CheckCircle2; cls: string; bg: string; ring: string }> = {
  kompletne: { get label() { return tr('Kompletne', 'Complete') }, icon: CheckCircle2, cls: 'text-teal-700', bg: 'bg-teal-50', ring: 'border-teal-200' },
  do_poprawy: { get label() { return tr('Wymaga poprawy', 'Needs improvement') }, icon: AlertTriangle, cls: 'text-amber-700', bg: 'bg-amber-50', ring: 'border-amber-200' },
  brak_informacji: { get label() { return tr('Brak informacji', 'No information') }, icon: FileWarning, cls: 'text-red-700', bg: 'bg-red-50', ring: 'border-red-200' },
  weryfikacja: { get label() { return tr('Wymaga weryfikacji przez człowieka', 'Needs human verification') }, icon: ShieldAlert, cls: 'text-violet-700', bg: 'bg-violet-50', ring: 'border-violet-200' },
}

export default function Review() {
  const { id = '' } = useParams()
  const { state, updateApplication } = useStore()
  const d = state.applications.find((a) => a.id === id)
  const o = d ? getOpportunity(d.opportunityId) : undefined
  useEffect(() => {
    if (d) updateApplication(d.id, (x) => ({ ...x, reviewedAt: new Date().toISOString() }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d?.id])
  const items = useMemo(() => (d && o && state.profile ? runQualityCheck(withContent(d, state.content), o, state.profile) : []), [d, o, state.profile, state.content])

  if (!d || !o) return <div className="py-20 text-center text-navy-500">{tr('Nie znaleziono wniosku. ', 'Application not found. ')}<Link to="/wnioski" className="text-teal-700 underline">{tr('Moje wnioski', 'My applications')}</Link></div>
  if (!state.profile) return <div className="py-20 text-center text-navy-500">{tr('Uzupełnij ', 'Complete your ')}<Link to="/profil" className="text-teal-700 underline">{tr('profil organizacji', 'organisation profile')}</Link>{tr(', aby uruchomić kontrolę jakości.', ' to run the quality check.')}</div>

  const dc = draftContext(d, state)
  const rules = evaluateRules(dc.form, dc.ctx, d)
  const counts = (Object.keys(META) as QualityStatus[]).map((k) => ({ k, n: items.filter((i) => i.status === k).length }))
  const review = reviewApplication(dc.form, d, dc.ctx)

  return (
    <div>
      <Link to={`/wnioski/${d.id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" />{tr(' Wróć do edycji wniosku', ' Back to editing')}</Link>
      <PageHeader
        eyebrow={o.isDemo ? <DemoBanner compact /> : <Badge tone="mint">{tr('Nabór z bazy wiedzy', 'Call from the knowledge base')}</Badge>}
        title={tr('Kontrola jakości wniosku', 'Application quality check')}
        description={<>„{d.title}” · {o.name}. {tr('Sprawdzamy kompletność i spójność wniosku z kryteriami programu.', 'We check the application’s completeness and consistency with the programme criteria.')}</>}
        actions={<Link to={`/wnioski/${d.id}`}><Button><PencilLine className="h-4 w-4" />{tr(' Popraw wniosek', ' Improve the application')}</Button></Link>}
      />

      <div className="mb-5 flex items-start gap-2 rounded-xl border border-navy-100 bg-surface p-3.5 text-sm text-navy-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
        <p className="flex-1">{tr('To ', 'This is an ')}<b>{tr('pomocnicza, automatyczna kontrola', 'auxiliary, automatic check')}</b>{tr(' oparta na regułach i dokumentach z bazy wiedzy. Nie jest oficjalną oceną grantodawcy i nie gwarantuje dofinansowania. Ewentualna punktacja jest orientacyjna i liczona tylko według wag potwierdzonych w dokumentach programu.', ' based on rules and knowledge-base documents. It is not the funder’s official assessment and does not guarantee funding. Any score is indicative and uses only weights confirmed in the programme documents.')}</p>
      </div>

      <div className="mb-6"><ReviewerPanel findings={review.findings} programme={review.programme} /></div>
      <p className="mb-3 text-sm font-semibold text-navy">{tr('Kontrola kompletności sekcji', 'Section completeness check')}</p>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {counts.map(({ k, n }) => {
          const M = META[k]
          return (
            <Card key={k} className={cn('flex items-center gap-3 p-4', n > 0 && M.ring)}>
              <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', M.bg)}><M.icon className={cn('h-5 w-5', M.cls)} /></div>
              <div><p className="text-2xl font-semibold text-navy">{n}</p><p className="text-xs leading-tight text-navy-500">{M.label}</p></div>
            </Card>
          )
        })}
      </div>

      <Card className="mb-5 p-5">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-semibold text-navy">Formularz: {dc.form.name}</p>
            <p className="text-sm text-navy-500">{tr('Zatwierdzone ', 'Approved ')}{dc.progress.approved}/{dc.progress.total} · {tr('z profilu', 'from profile')} {dc.progress.fromProfile} · {tr('propozycje AI', 'AI suggestions')} {dc.progress.aiDrafts} · {tr('do weryfikacji', 'to verify')} {dc.progress.awaitingVerification} · {tr('czeka na dane', 'awaiting data')} {dc.progress.awaitingInput} · {tr('za długie', 'too long')} {dc.progress.tooLong}</p>
          </div>
          <Link to={`/wnioski/${d.id}`}><Button variant="outline" size="sm">{tr('Przejdź do formularza', 'Go to the form')}</Button></Link>
        </div>
        {rules.length > 0 && (
          <ul className="mt-3 space-y-1 border-t border-navy-100 pt-3 text-sm">
            {rules.map((r) => <li key={r.id} className={cn(r.status === 'blad' ? 'text-red-700' : r.status === 'weryfikacja' ? 'text-amber-800' : 'text-teal-800')}>{r.status === 'blad' ? '✕' : r.status === 'weryfikacja' ? '?' : '✓'} {r.label} <span className="text-navy-500">{r.detail}</span></li>)}
          </ul>
        )}
      </Card>

      <div className="space-y-3">
        {items.map((it) => {
          const M = META[it.status]
          return (
            <Card key={it.id} className="overflow-hidden">
              <div className="flex items-start gap-3 p-5">
                <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', M.bg)}><M.icon className={cn('h-5 w-5', M.cls)} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-navy">{it.title}</h3>
                    <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', M.bg, M.cls)}>{M.label}</span>
                  </div>
                  <p className="mt-1 text-sm text-navy-600"><span className="font-medium text-navy">{tr('Dlaczego', 'Why')}: </span>{it.why}</p>
                  {it.fixes.length > 0 && (
                    <div className="mt-3 rounded-lg bg-canvas p-3">
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-navy-400">{tr('Proponowane poprawki', 'Suggested improvements')}</p>
                      <ul className="list-disc space-y-1 pl-5 text-sm text-navy-700">{it.fixes.map((f, i) => <li key={i}>{f}</li>)}</ul>
                    </div>
                  )}
                  {it.sections.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {Array.from(new Set(it.sections)).map((s) => (
                        <Link key={s} to={`/wnioski/${d.id}`} state={{ section: s }}><Badge tone="neutral" className="hover:bg-navy-100">{tr('Sekcja', 'Section')}: {SECTION_BY_ID[s].title}</Badge></Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <Card className="mt-6 p-5">
        <p className="font-semibold text-navy">{tr('Lista kontrolna przed złożeniem', 'Checklist before submission')}</p>
        <p className="mt-1 text-sm text-navy-500">{tr('Tych elementów nie da się sprawdzić automatycznie. Odhacz je po samodzielnej weryfikacji – zapisujemy je razem z wnioskiem.', 'These items cannot be checked automatically. Tick them after checking yourself – we save them with the application.')}</p>
        <ul className="mt-3 divide-y divide-navy-100">
          {GENERAL_PRACTICES.filter((p) => !p.automated).map((p) => (
            <li key={p.id} className="py-2.5">
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-600" checked={!!d.checklist?.[p.id]}
                  onChange={(e) => updateApplication(d.id, (x) => ({ ...x, checklist: { ...x.checklist, [p.id]: e.target.checked } }))} />
                <span className="text-sm">
                  <span className={cn('font-medium', d.checklist?.[p.id] ? 'text-navy-400 line-through' : 'text-navy')}>{p.title}</span>
                  <span className="block text-navy-500">{p.text}</span>
                  <span className="block text-xs text-navy-400">{tr('Źródło: ', 'Source: ')}{formatRefs(p.refs)}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
        <ClipboardCheck className="h-6 w-6 text-teal-600" />
        <p className="flex-1 text-sm text-navy-600">{tr('Gdy wszystkie elementy będą kompletne, wyeksportuj wersję roboczą i złóż wniosek samodzielnie w systemie grantodawcy, zgodnie z oficjalnym regulaminem.', 'When everything is complete, export the draft and submit the application yourself in the funder’s system, following the official rules.')}</p>
        <Link to={`/wnioski/${d.id}`}><Button variant="outline">{tr('Wróć do edycji', 'Back to editing')}</Button></Link>
      </Card>
    </div>
  )
}
