import { locale, tr } from '@/lib/edition'
import { AlertTriangle, ClipboardCheck, Info, XCircle } from 'lucide-react'
import type { ApplicationDraft, ReportActivityRow, ReportData, ReportResultRow } from '@/types'
import { Badge, Card, Input, Select, Textarea } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { checkReport, initReport } from '@/lib/report'
import { lineTotal } from '@/forms/compose'
import { formatPLN } from '@/lib/format'

/**
 * Sprawozdanie: plan (z kopii zatwierdzonego wniosku, tylko do odczytu) obok wykonania (wpisuje użytkownik).
 * Nie kopiujemy wartości planowanych do wykonania i nie zakładamy, że działania zostały zrealizowane.
 */
export function ReportEditor({ d, upd }: { d: ApplicationDraft; upd: (fn: (x: ApplicationDraft) => ApplicationDraft) => void }) {
  const { state, setBudget } = useStore()
  const plan = d.planSnapshot
  const r: ReportData = d.report ?? (plan ? initReport(plan, state.profile) : { period: '', results: [], activities: [] })
  const set = (patch: Partial<ReportData>) => upd((x) => ({ ...x, report: { ...r, ...patch } }))
  const setRes = (id: string, patch: Partial<ReportResultRow>) => set({ results: r.results.map((x) => (x.id === id ? { ...x, ...patch } : x)) })
  const setAct = (id: string, patch: Partial<ReportActivityRow>) => set({ activities: r.activities.map((x) => (x.id === id ? { ...x, ...patch } : x)) })
  const issues = checkReport(r, state.content.budget)
  const planBudget = new Map((plan?.budget ?? []).map((l) => [l.id, lineTotal(l)]))

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2"><ClipboardCheck className="h-5 w-5 text-teal-600" /><p className="font-semibold text-navy">{tr('Sprawozdanie: plan i wykonanie', 'Report: plan and delivery')}</p><Badge tone="neutral">{tr('Dokument po realizacji – nie wniosek', 'Post-project document – not an application')}</Badge></div>
        <p className="mt-1 text-sm text-navy-500">
          {plan ? <>{tr('Plan pochodzi z kopii wniosku „', 'The plan comes from a copy of the application “')}{plan.sourceTitle}” {tr('zapisanej', 'saved on')} {new Date(plan.takenAt).toLocaleDateString(locale())}. </> : tr('Brak kopii planu – utwórz sprawozdanie z poziomu „Moje wnioski”. ', 'No copy of the plan – create the report from “My applications”. ')}
          {tr('Kolumny „wykonanie” wypełniasz wyłącznie Ty – asystent nie wpisuje wartości faktycznych i nie stwierdza, że działania się odbyły.', 'Only you fill in the “actual” columns – the assistant never enters actual values or states that activities took place.')}
        </p>
        <label className="mt-3 block max-w-sm text-sm"><span className="text-xs text-navy-400">{tr('Okres sprawozdawczy', 'Reporting period')}</span><Input value={r.period} onChange={(e) => set({ period: e.target.value })} placeholder={tr('np. 01.03.2027 – 31.10.2027', 'e.g. 01.03.2027 – 31.10.2027')} /></label>
      </Card>

      <Card>
        <div className="border-b border-navy-100 px-5 py-3"><p className="font-semibold text-navy">{tr('Rezultaty i wskaźniki', 'Results and indicators')}</p></div>
        {r.results.length === 0 ? <p className="p-5 text-sm text-navy-500">{tr('W planie nie znaleziono wskaźników w formie listy (blok „Wskaźniki”).', 'No indicators were found as a list in the plan (“Indicators” block).')}</p> : (
          <div className="divide-y divide-navy-100">
            {r.results.map((x) => (
              <div key={x.id} className="grid gap-2 px-5 py-4 md:grid-cols-6">
                <div className="md:col-span-2"><p className="text-xs text-navy-400">{tr('Wskaźnik (z planu)', 'Indicator (from the plan)')}</p><p className="text-sm font-medium text-navy">{x.name}</p><p className="text-xs text-navy-500">{tr('Bazowa', 'Baseline')}: {x.baseline || '—'} · {tr('Docelowa', 'Target')}: {x.target || '—'}</p></div>
                <label className="text-sm"><span className="text-xs text-navy-400">{tr('Osiągnięto (faktycznie)', 'Achieved (actual)')}</span><Input value={x.actual} onChange={(e) => setRes(x.id, { actual: e.target.value })} aria-label={`${tr('Osiągnięto', 'Achieved')}: ${x.name}`} /></label>
                <label className="text-sm"><span className="text-xs text-navy-400">{tr('Sposób pomiaru', 'Measurement method')}</span><Input value={x.method} onChange={(e) => setRes(x.id, { method: e.target.value })} /></label>
                <label className="text-sm"><span className="text-xs text-navy-400">{tr('Dowód / dokument', 'Evidence / document')}</span><Input value={x.evidence} onChange={(e) => setRes(x.id, { evidence: e.target.value })} placeholder={tr('np. listy obecności', 'e.g. attendance lists')} /></label>
                <label className="text-sm"><span className="text-xs text-navy-400">{tr('Różnica / przyczyny odstępstwa', 'Difference / reasons for deviation')}</span><Input value={x.deviation} onChange={(e) => setRes(x.id, { deviation: e.target.value })} /></label>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div className="border-b border-navy-100 px-5 py-3"><p className="font-semibold text-navy">{tr('Działania', 'Activities')}</p></div>
        <div className="divide-y divide-navy-100">
          {r.activities.map((a) => (
            <div key={a.id} className="grid gap-2 px-5 py-4 md:grid-cols-6">
              <div className="md:col-span-2"><p className="text-xs text-navy-400">{tr('Działanie (z planu)', 'Activity (from the plan)')}</p><p className="text-sm font-medium text-navy">{a.name}</p></div>
              <label className="text-sm"><span className="text-xs text-navy-400">Status</span>
                <Select value={a.status} onChange={(e) => setAct(a.id, { status: e.target.value as ReportActivityRow['status'] })} aria-label={`Status: ${a.name}`}>
                  <option value="">{tr('— do potwierdzenia —', '— to confirm —')}</option><option value="zrealizowane">{tr('zrealizowane', 'delivered')}</option><option value="czesciowo">{tr('zrealizowane częściowo', 'partly delivered')}</option><option value="niezrealizowane">{tr('niezrealizowane', 'not delivered')}</option>
                </Select>
              </label>
              <label className="text-sm md:col-span-2"><span className="text-xs text-navy-400">{tr('Jak zrealizowano (skala, terminy, uczestnicy)', 'How it was delivered (scale, dates, participants)')}</span><Textarea className="min-h-[60px]" value={a.description} onChange={(e) => setAct(a.id, { description: e.target.value })} /></label>
              <label className="text-sm"><span className="text-xs text-navy-400">{tr('Odstępstwa i przyczyny', 'Deviations and reasons')}</span><Textarea className="min-h-[60px]" value={a.deviation} onChange={(e) => setAct(a.id, { deviation: e.target.value })} /></label>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="border-b border-navy-100 px-5 py-3"><p className="font-semibold text-navy">{tr('Wydatki: plan i wykonanie', 'Expenses: plan and actual')}</p><p className="text-xs text-navy-500">{tr('Wartość faktyczną wpisz na podstawie dokumentów księgowych.', 'Enter the actual value based on accounting documents.')}</p></div>
        <div className="overflow-x-auto px-5 py-3">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wide text-navy-400"><th className="py-1">{tr('Pozycja', 'Item')}</th><th>{tr('Plan (wniosek)', 'Plan (application)')}</th><th>{tr('Budżet obecny', 'Current budget')}</th><th>{tr('Faktycznie', 'Actual')}</th><th>{tr('Różnica', 'Difference')}</th></tr></thead>
            <tbody className="divide-y divide-navy-50">
              {state.content.budget.map((l) => {
                const planned = planBudget.get(l.id) ?? null
                return (
                  <tr key={l.id}>
                    <td className="py-1.5 pr-2">{l.name}</td>
                    <td>{planned != null ? formatPLN(planned) : <span className="text-navy-300">{tr('poza planem', 'outside the plan')}</span>}</td>
                    <td>{formatPLN(lineTotal(l))}</td>
                    <td><Input type="number" min={0} className="h-8 w-32" value={l.actual ?? ''} onChange={(e) => setBudget(state.content.budget.map((x) => (x.id === l.id ? { ...x, actual: e.target.value === '' ? null : Number(e.target.value) } : x)))} aria-label={`${tr('Faktycznie', 'Actual')}: ${l.name}`} /></td>
                    <td>{l.actual != null ? formatPLN(l.actual - lineTotal(l)) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className={issues.some((i) => i.level === 'blad') ? 'border-amber-200 p-5' : 'border-teal-200 p-5'}>
        <p className="flex items-center gap-2 font-semibold text-navy"><Info className="h-5 w-5 text-teal-600" />{tr(' Kontrola sprawozdania (', ' Report check (')}{issues.length})</p>
        <ul className="mt-2 space-y-1 text-sm">{issues.map((i) => <li key={i.text} className="flex gap-2">{i.level === 'blad' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}<span>{i.text}</span></li>)}</ul>
        {!issues.length && <p className="text-sm text-teal-800">{tr('Wszystkie pola wykonania są wypełnione.', 'All delivery fields are filled in.')}</p>}
      </Card>
    </div>
  )
}
