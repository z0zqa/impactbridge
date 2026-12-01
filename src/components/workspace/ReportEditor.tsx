import { locale } from '@/lib/edition'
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
        <div className="flex flex-wrap items-center gap-2"><ClipboardCheck className="h-5 w-5 text-teal-600" /><p className="font-semibold text-navy">Sprawozdanie: plan i wykonanie</p><Badge tone="neutral">Dokument po realizacji – nie wniosek</Badge></div>
        <p className="mt-1 text-sm text-navy-500">
          {plan ? <>Plan pochodzi z kopii wniosku „{plan.sourceTitle}” zapisanej {new Date(plan.takenAt).toLocaleDateString(locale())}. </> : 'Brak kopii planu – utwórz sprawozdanie z poziomu „Moje wnioski”. '}
          Kolumny „wykonanie” wypełniasz wyłącznie Ty – asystent nie wpisuje wartości faktycznych i nie stwierdza, że działania się odbyły.
        </p>
        <label className="mt-3 block max-w-sm text-sm"><span className="text-xs text-navy-400">Okres sprawozdawczy</span><Input value={r.period} onChange={(e) => set({ period: e.target.value })} placeholder="np. 01.03.2027 – 31.10.2027" /></label>
      </Card>

      <Card>
        <div className="border-b border-navy-100 px-5 py-3"><p className="font-semibold text-navy">Rezultaty i wskaźniki</p></div>
        {r.results.length === 0 ? <p className="p-5 text-sm text-navy-500">W planie nie znaleziono wskaźników w formie listy (blok „Wskaźniki”).</p> : (
          <div className="divide-y divide-navy-100">
            {r.results.map((x) => (
              <div key={x.id} className="grid gap-2 px-5 py-4 md:grid-cols-6">
                <div className="md:col-span-2"><p className="text-xs text-navy-400">Wskaźnik (z planu)</p><p className="text-sm font-medium text-navy">{x.name}</p><p className="text-xs text-navy-500">Bazowa: {x.baseline || '—'} · Docelowa: {x.target || '—'}</p></div>
                <label className="text-sm"><span className="text-xs text-navy-400">Osiągnięto (faktycznie)</span><Input value={x.actual} onChange={(e) => setRes(x.id, { actual: e.target.value })} aria-label={`Osiągnięto: ${x.name}`} /></label>
                <label className="text-sm"><span className="text-xs text-navy-400">Sposób pomiaru</span><Input value={x.method} onChange={(e) => setRes(x.id, { method: e.target.value })} /></label>
                <label className="text-sm"><span className="text-xs text-navy-400">Dowód / dokument</span><Input value={x.evidence} onChange={(e) => setRes(x.id, { evidence: e.target.value })} placeholder="np. listy obecności" /></label>
                <label className="text-sm"><span className="text-xs text-navy-400">Różnica / przyczyny odstępstwa</span><Input value={x.deviation} onChange={(e) => setRes(x.id, { deviation: e.target.value })} /></label>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div className="border-b border-navy-100 px-5 py-3"><p className="font-semibold text-navy">Działania</p></div>
        <div className="divide-y divide-navy-100">
          {r.activities.map((a) => (
            <div key={a.id} className="grid gap-2 px-5 py-4 md:grid-cols-6">
              <div className="md:col-span-2"><p className="text-xs text-navy-400">Działanie (z planu)</p><p className="text-sm font-medium text-navy">{a.name}</p></div>
              <label className="text-sm"><span className="text-xs text-navy-400">Status</span>
                <Select value={a.status} onChange={(e) => setAct(a.id, { status: e.target.value as ReportActivityRow['status'] })} aria-label={`Status: ${a.name}`}>
                  <option value="">— do potwierdzenia —</option><option value="zrealizowane">zrealizowane</option><option value="czesciowo">zrealizowane częściowo</option><option value="niezrealizowane">niezrealizowane</option>
                </Select>
              </label>
              <label className="text-sm md:col-span-2"><span className="text-xs text-navy-400">Jak zrealizowano (skala, terminy, uczestnicy)</span><Textarea className="min-h-[60px]" value={a.description} onChange={(e) => setAct(a.id, { description: e.target.value })} /></label>
              <label className="text-sm"><span className="text-xs text-navy-400">Odstępstwa i przyczyny</span><Textarea className="min-h-[60px]" value={a.deviation} onChange={(e) => setAct(a.id, { deviation: e.target.value })} /></label>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="border-b border-navy-100 px-5 py-3"><p className="font-semibold text-navy">Wydatki: plan i wykonanie</p><p className="text-xs text-navy-500">Wartość faktyczną wpisz na podstawie dokumentów księgowych.</p></div>
        <div className="overflow-x-auto px-5 py-3">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wide text-navy-400"><th className="py-1">Pozycja</th><th>Plan (wniosek)</th><th>Budżet obecny</th><th>Faktycznie</th><th>Różnica</th></tr></thead>
            <tbody className="divide-y divide-navy-50">
              {state.content.budget.map((l) => {
                const planned = planBudget.get(l.id) ?? null
                return (
                  <tr key={l.id}>
                    <td className="py-1.5 pr-2">{l.name}</td>
                    <td>{planned != null ? formatPLN(planned) : <span className="text-navy-300">poza planem</span>}</td>
                    <td>{formatPLN(lineTotal(l))}</td>
                    <td><Input type="number" min={0} className="h-8 w-32" value={l.actual ?? ''} onChange={(e) => setBudget(state.content.budget.map((x) => (x.id === l.id ? { ...x, actual: e.target.value === '' ? null : Number(e.target.value) } : x)))} aria-label={`Faktycznie: ${l.name}`} /></td>
                    <td>{l.actual != null ? formatPLN(l.actual - lineTotal(l)) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className={issues.some((i) => i.level === 'blad') ? 'border-amber-200 p-5' : 'border-teal-200 p-5'}>
        <p className="flex items-center gap-2 font-semibold text-navy"><Info className="h-5 w-5 text-teal-600" /> Kontrola sprawozdania ({issues.length})</p>
        <ul className="mt-2 space-y-1 text-sm">{issues.map((i) => <li key={i.text} className="flex gap-2">{i.level === 'blad' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}<span>{i.text}</span></li>)}</ul>
        {!issues.length && <p className="text-sm text-teal-800">Wszystkie pola wykonania są wypełnione.</p>}
      </Card>
    </div>
  )
}
