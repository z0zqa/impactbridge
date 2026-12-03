import { tr } from '@/lib/edition'
import { useEffect, useMemo, useState } from 'react'
import { Gauge, SearchCheck } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { DIMENSION_LABELS, FINDING_LABELS, RISK_LABELS, indicativeRubric, topWeaknesses, type Dimension, type Finding, type FindingStatus } from '@/lib/review'
import type { ProgrammeRecord } from '@/knowledge/programmes'
import { getDocument, locate } from '@/knowledge/search'
import type { SourceRef } from '@/knowledge/types'
import { cn } from '@/lib/format'

const TONE: Record<FindingStatus, 'teal' | 'amber' | 'red' | 'violet'> = { spelniono: 'teal', wymaga_poprawy: 'amber', brak_informacji: 'red', wymaga_potwierdzenia: 'violet' }

function useSources(findings: Finding[]) {
  const [refs, setRefs] = useState<Record<string, { ref: SourceRef | null; title: string }>>({})
  const key = findings.map((f) => f.source?.join('|')).join(';')
  useEffect(() => {
    let alive = true
    const uniq = Array.from(new Set(findings.filter((f) => f.source).map((f) => f.source!.join('|'))))
    Promise.all(uniq.map(async (k) => { const [d, q] = k.split('|'); return [k, { ref: await locate(d, q), title: (await getDocument(d))?.title ?? d }] as const })).then((x) => alive && setRefs(Object.fromEntries(x)))
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return refs
}

/** Recenzja A–H: każde ustalenie z polem, problemem, uzasadnieniem, wymogiem, rekomendacją i źródłem. */
export function ReviewerPanel({ findings, programme }: { findings: Finding[]; programme?: ProgrammeRecord }) {
  const refs = useSources(findings)
  const rubric = useMemo(() => indicativeRubric(findings, programme), [findings, programme])
  const dims = Object.keys(DIMENSION_LABELS) as Dimension[]
  const counts = (Object.keys(FINDING_LABELS) as FindingStatus[]).map((s) => ({ s, n: findings.filter((f) => f.status === s).length }))
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <p className="flex items-center gap-2 font-semibold text-navy"><SearchCheck className="h-5 w-5 text-teal-600" />{tr(' Recenzja merytoryczna (A–H)', ' Content review (A–H)')}</p>
        <p className="mt-1 text-sm text-navy-500">{tr('Reguły sprawdzające treść wniosku względem wymagań z bazy wiedzy. Ustalenia „Spełniono” oznaczają brak wykrytych braków – nie zastępują oceny eksperta.', 'Rules checking the application against requirements from the knowledge base. “Met” means no gaps were detected – it does not replace an expert assessment.')}</p>
        <div className="mt-3 flex flex-wrap gap-2">{counts.map(({ s, n }) => <Badge key={s} tone={TONE[s]}>{FINDING_LABELS[s]}: {n}</Badge>)}</div>
      </Card>

      {findings.some((f) => f.status !== 'spelniono') && (
        <Card className={cn('p-5', topWeaknesses(findings).some((x) => x.kind === 'formalne') ? 'border-red-200' : 'border-amber-200')}>
          <p className="font-semibold text-navy">{tr('Najpoważniejsze problemy', 'Most serious problems')}</p>
          <p className="mt-1 text-sm text-navy-500">{topWeaknesses(findings).some((x) => x.kind === 'formalne') ? tr('Nie rekomendujemy składania wniosku w obecnym kształcie – jest problem, który może spowodować odrzucenie bez oceny merytorycznej.', 'We don’t recommend submitting in the current form – there is a problem that may lead to rejection without a content assessment.') : tr('Zacznij od tych poprawek – mają największy wpływ na ocenę.', 'Start with these fixes – they have the greatest impact on the score.')}</p>
          <ol className="mt-3 space-y-2.5 text-sm">
            {topWeaknesses(findings).map(({ f, kind }, i) => (
              <li key={i} className="flex gap-2.5">
                <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold', kind === 'formalne' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800')}>{i + 1}</span>
                <span><span className={cn('text-xs font-semibold uppercase tracking-wide', kind === 'formalne' ? 'text-red-700' : 'text-amber-800')}>{RISK_LABELS[kind]}</span><span className="block font-medium text-navy">{f.field}: {f.problem}</span><span className="block text-navy-600">{tr('Co zmienić: ', 'What to change: ')}{f.recommendation}</span></span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {rubric && (
        <Card className="p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><Gauge className="h-5 w-5 text-teal-600" />{tr(' Orientacyjna samoocena według kryteriów programu', ' Indicative self-assessment against the programme criteria')}</p>
          <table className="mt-3 w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wide text-navy-400"><th className="py-1">{tr('Kryterium', 'Criterion')}</th><th>{tr('Orientacyjnie', 'Indicative')}</th><th>{tr('Maks.', 'Max.')}</th><th>{tr('Próg', 'Threshold')}</th></tr></thead>
            <tbody className="divide-y divide-navy-50">
              {rubric.rows.map((r) => <tr key={r.name} className={cn(r.belowThreshold && 'text-red-700')}><td className="py-1.5 pr-2">{r.name}</td><td>{r.indicative ?? '—'}</td><td>{r.maxPoints ?? tr('brak wagi', 'no weight')}</td><td>{r.minPoints ?? '—'}{r.belowThreshold ? ' ⚠' : ''}</td></tr>)}
            </tbody>
            <tfoot><tr className="border-t border-navy-200 font-semibold"><td className="py-1.5">{tr('Razem (kryteria z wagami)', 'Total (weighted criteria)')}</td><td>{rubric.total}</td><td>{rubric.max}</td><td>{programme?.minTotalPoints ?? '—'}</td></tr></tfoot>
          </table>
          <p className="mt-2 text-xs text-navy-500">{rubric.note}</p>
        </Card>
      )}

      {dims.map((dim) => {
        const fs = findings.filter((f) => f.dimension === dim)
        if (!fs.length) return null
        return (
          <Card key={dim}>
            <div className="border-b border-navy-100 px-5 py-3"><p className="font-semibold text-navy">{DIMENSION_LABELS[dim]}</p></div>
            <ul className="divide-y divide-navy-100">
              {fs.map((f, i) => {
                const src = f.source ? refs[f.source.join('|')] : undefined
                return (
                  <li key={i} className="px-5 py-3.5 text-sm">
                    <div className="flex flex-wrap items-center gap-2"><Badge tone={TONE[f.status]}>{FINDING_LABELS[f.status]}</Badge><span className="font-medium text-navy">{f.field}</span></div>
                    <p className="mt-1 text-navy-700"><b>Problem:</b> {f.problem}</p>
                    {f.why && <p className="text-navy-600"><b>{tr('Dlaczego to ważne:', 'Why it matters:')}</b> {f.why}</p>}
                    <p className="text-navy-600"><b>{tr('Wymóg', 'Requirement')}:</b> {f.requirement}</p>
                    {f.status !== 'spelniono' && <p className="text-navy-600"><b>{tr('Rekomendacja', 'Recommendation')}:</b> {f.recommendation}</p>}
                    {f.source && <p className="mt-1 text-xs text-navy-400">{tr('Źródło', 'Source')}: {src ? `${src.title}${src.ref ? `, ${src.ref.page != null ? `${tr('str.', 'p.')} ${src.ref.page}` : tr('bez numeracji stron', 'no page numbers')} – „${f.source[1]}”` : tr(' – nie odnaleziono cytatu w indeksie', ' – quote not found in the index')}` : tr('wyszukiwanie…', 'searching…')}</p>}
                  </li>
                )
              })}
            </ul>
          </Card>
        )
      })}
    </div>
  )
}
