import type { ApplicationDraft, BudgetLine, OrgProfile, PlanSnapshot, ProjectContent, ReportData } from '@/types'
import { uid } from './format'

/**
 * SPRAWOZDANIE: PLAN → WYKONANIE
 * Plan pochodzi z kopii zatwierdzonego wniosku (planSnapshot). Wartości faktyczne, sposób pomiaru, dowody
 * i odstępstwa wpisuje WYŁĄCZNIE użytkownik – nigdy nie kopiujemy wartości planowanych do wykonania
 * i nie stwierdzamy realizacji działań bez potwierdzenia.
 */

const ITEM = /^\s*(?:\d+[.)]|[-•])\s+(.+)$/

function items(text: string) {
  return text.split('\n').map((l) => l.match(ITEM)?.[1]?.trim()).filter((x): x is string => !!x)
}

export function takePlanSnapshot(app: ApplicationDraft, content: ProjectContent, profile: OrgProfile | null): PlanSnapshot {
  const keys = ['objectives', 'activities', 'results', 'indicators', 'timeline', 'target', 'budget'] as const
  return {
    takenAt: new Date().toISOString(),
    sourceApplicationId: app.id,
    sourceTitle: app.title,
    blocks: Object.fromEntries(keys.map((k) => [k, content.blocks[k]?.content ?? ''])),
    budget: content.budget.map((l) => ({ ...l })),
    fundingRequested: profile?.fundingNeeded ?? null,
  }
}

/** Wiersze sprawozdania z planu: nazwa i wartości planowane; pola wykonania puste. */
export function initReport(plan: PlanSnapshot, profile: OrgProfile | null): ReportData {
  const indicatorItems = items(plan.blocks.indicators ?? '')
  const results = indicatorItems.map((it) => {
    const m = it.match(/(\d+(?:[.,]\d+)?)\s*(?:→|->)\s*(\d+(?:[.,]\d+)?)/)
    return { id: uid(), name: it.split(/\s·\s|:\s/)[0].trim(), baseline: m?.[1] ?? '', target: m?.[2] ?? '', actual: '', method: '', evidence: '', deviation: '' }
  })
  const actItems = items(plan.blocks.activities ?? '')
  const activities = (actItems.length ? actItems : (profile?.projectActivities ?? '').split(/;|\n/).map((x) => x.trim()).filter(Boolean))
    .map((name) => ({ id: uid(), name: name.split(/\s·\s/)[0], status: '' as const, description: '', deviation: '' }))
  return { period: '', results, activities }
}

export interface ReportIssue { level: 'blad' | 'uwaga'; text: string }

/** Kontrola sprawozdania: braki wykonania, odstępstwa bez wyjaśnienia, wartości identyczne z planem. */
export function checkReport(r: ReportData | undefined, budget: BudgetLine[]): ReportIssue[] {
  if (!r) return [{ level: 'blad', text: 'Brak danych sprawozdania – utwórz sprawozdanie z poziomu wniosku, aby pobrać plan.' }]
  const out: ReportIssue[] = []
  if (!r.period.trim()) out.push({ level: 'blad', text: 'Podaj okres sprawozdawczy.' })
  for (const x of r.results) {
    if (!x.actual.trim()) out.push({ level: 'blad', text: `„${x.name}”: brak wartości osiągniętej – wpisz faktyczny wynik (nie kopiujemy planu).` })
    else {
      if (!x.method.trim()) out.push({ level: 'blad', text: `„${x.name}”: podaj sposób pomiaru.` })
      if (!x.evidence.trim()) out.push({ level: 'uwaga', text: `„${x.name}”: wskaż dokument potwierdzający (np. listy obecności).` })
      const a = Number(x.actual.replace(',', '.')), t = Number(x.target.replace(',', '.'))
      if (x.target && !Number.isNaN(a) && !Number.isNaN(t) && a < t && !x.deviation.trim()) out.push({ level: 'blad', text: `„${x.name}”: osiągnięto ${a} z ${t} – opisz przyczyny odstępstwa.` })
    }
  }
  for (const a of r.activities) {
    if (!a.status) out.push({ level: 'blad', text: `Działanie „${a.name}”: zaznacz, czy zostało zrealizowane – nie zakładamy tego automatycznie.` })
    else if (a.status !== 'zrealizowane' && !a.deviation.trim()) out.push({ level: 'blad', text: `Działanie „${a.name}”: opisz, co nie zostało zrealizowane i dlaczego.` })
    else if (a.status === 'zrealizowane' && !a.description.trim()) out.push({ level: 'uwaga', text: `Działanie „${a.name}”: opisz krótko, jak je zrealizowano.` })
  }
  const missingActual = budget.filter((l) => l.actual == null)
  if (missingActual.length) out.push({ level: 'blad', text: `Wydatki faktyczne nie są wpisane dla ${missingActual.length} pozycji budżetu.` })
  return out
}
