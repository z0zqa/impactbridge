import { formatMoney } from '@/lib/currency/format'
import { locale, tr } from '@/lib/edition'
import type { BudgetLine, Opportunity, OrgProfile } from '@/types'
import type { ProgrammeRecord, FundingModel } from '@/knowledge/programmes'
import { budgetTotals, isGrant, lineTotal } from '@/forms/compose'
import { formatPLN } from './format'

/**
 * SILNIK BUDŻETU
 * Walidacja sum, kategorii, udziałów procentowych, limitów i zgodności z wnioskowaną kwotą.
 * Nigdy nie wpisujemy kwot za użytkownika – sprawdzamy tylko to, co wpisał.
 */

export interface BudgetIssue { level: 'blad' | 'uwaga' | 'ok'; code: string; text: string; source?: string }

export interface BudgetReport {
  model: FundingModel
  totals: ReturnType<typeof budgetTotals> & { admin: number; adminShare: number; equipment: number; equipmentShare: number; ownShare: number }
  issues: BudgetIssue[]
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function budgetModel(o: Opportunity, p?: ProgrammeRecord): FundingModel {
  if (p) return p.fundingModel
  if (o.formId === 'oferta-19a' || o.formId === 'mikrodotacja-gmina' || o.formId === 'maly-grant') return 'simplified'
  if (o.formId === 'oferta-2018') return 'public-task'
  return 'itemized'
}

export function validateBudget(lines: BudgetLine[], o: Opportunity, profile: OrgProfile | null, p?: ProgrammeRecord): BudgetReport {
  const t = budgetTotals(lines)
  const admin = lines.filter((l) => l.category === 'administracyjne').reduce((a, l) => a + lineTotal(l), 0)
  const equipment = lines.filter((l) => l.isEquipment).reduce((a, l) => a + lineTotal(l), 0)
  const totals = { ...t, admin, adminShare: t.total ? (admin / t.total) * 100 : 0, equipment, equipmentShare: t.grant ? (lines.filter((l) => l.isEquipment && isGrant(l)).reduce((a, l) => a + lineTotal(l), 0) / t.grant) * 100 : 0, ownShare: t.total ? ((t.total - t.grant) / t.total) * 100 : 0 }
  const model = budgetModel(o, p)
  const issues: BudgetIssue[] = []
  const add = (level: BudgetIssue['level'], code: string, text: string, source?: string) => issues.push({ level, code, text, source })

  if (model === 'lump-sum') {
    add('uwaga', 'ryczalt', tr(`Model ryczałtowy${p?.lumpSums ? `: do wyboru ${p.lumpSums.map((x) => `${x.toLocaleString(locale())} ${p.currency}`).join(' albo ')}` : ''}. Pozycje w PLN służą tylko do oszacowania całkowitego kosztu projektu i podziału kwoty na działania – aplikacja nie przelicza walut.`, `Lump-sum model${p?.lumpSums ? `: choose ${p.lumpSums.map((x) => `${x.toLocaleString(locale())} ${p.currency}`).join(' or ')}` : ''}. Budget lines only estimate the total project cost and split the amount between activities – the app does not convert currencies.`), p ? p.facts.find((f) => /Ryczałt/.test(f.label))?.quote.join(': ') : undefined)
    if (p?.coFinancing) add('uwaga', 'ryczalt-koszt', p.coFinancing)
  }
  if (!lines.length) {
    add('blad', 'pusty', tr('Budżet nie ma pozycji. Dodaj koszty z kalkulacją (ilość × cena jednostkowa) na podstawie ofert lub cenników.', 'The budget has no lines. Add costs with a calculation (quantity × unit price) based on quotes or price lists.'))
    return { model, totals, issues }
  }

  // kompletność pozycji
  const noCalc = lines.filter((l) => l.qty == null || l.unitPrice == null || !l.name.trim())
  if (noCalc.length) add('blad', 'kalkulacja', tr(`${noCalc.length} ${noCalc.length === 1 ? 'pozycja nie ma' : 'pozycji nie ma'} nazwy, ilości lub ceny jednostkowej: ${noCalc.map((l) => l.name || '(bez nazwy)').join(', ')}.`, `${noCalc.length} ${noCalc.length === 1 ? 'line has' : 'lines have'} no name, quantity or unit price: ${noCalc.map((l) => l.name || '(untitled)').join(', ')}.`))
  const noSource = lines.filter((l) => !l.priceSource.trim() && l.costType !== 'wklad_osobowy')
  if (noSource.length) add('uwaga', 'zrodlo-ceny', tr(`Brak źródła ceny przy ${noSource.length} poz. – wpisz ofertę, cennik lub rozeznanie rynku.`, `No price source for ${noSource.length} line(s) – enter a quote, price list or market survey.`))
  const noJust = lines.filter((l) => !l.justification.trim())
  if (noJust.length) add('uwaga', 'uzasadnienie', tr(`Brak uzasadnienia przy ${noJust.length} poz. – oceniający sprawdzają, czy koszt jest niezbędny dla działań.`, `No justification for ${noJust.length} line(s) – assessors check whether each cost is necessary for the activities.`))
  const decimals = lines.filter((l) => l.unitPrice != null && round2(l.unitPrice) !== l.unitPrice)
  if (decimals.length) add('uwaga', 'zaokraglenia', tr(`Ceny z więcej niż 2 miejscami po przecinku (${decimals.map((l) => l.name).join(', ')}) – zaokrąglij do groszy, by sumy w formularzu się zgadzały.`, `Prices with more than 2 decimal places (${decimals.map((l) => l.name).join(', ')}) – round to cents so the form totals match.`))
  const noActivity = lines.filter((l) => !l.activity.trim())
  if (noActivity.length && model !== 'lump-sum') add('uwaga', 'dzialanie', tr(`${noActivity.length} poz. nie jest przypisanych do działania – formularze z kosztorysem według działań tego wymagają.`, `${noActivity.length} line(s) not assigned to an activity – forms with activity-based budgets require this.`))

  // podejrzanie jednakowe kwoty (np. 7 000 zł przy każdym działaniu)
  const counts = new Map<number, number>()
  for (const l of lines) { const v = lineTotal(l); if (v && v % 500 === 0) counts.set(v, (counts.get(v) ?? 0) + 1) }
  for (const [v, n] of counts) if (n >= 3) add('uwaga', 'jednakowe-kwoty', tr(`${n} pozycji ma identyczną, okrągłą wartość ${formatPLN(v)}. Upewnij się, że każda wynika z kalkulacji (ilość × cena), a nie z szacunku „po równo”.`, `${n} lines have the same round value ${formatPLN(v)}. Make sure each comes from a calculation (quantity × price), not an “equal split” estimate.`))

  // zgodność z wnioskowaną kwotą i zakresem naboru
  if (model !== 'lump-sum') {
    if (profile?.fundingNeeded != null && round2(t.grant) !== round2(profile.fundingNeeded)) add('blad', 'wnioskowana', tr(`Suma „z dotacji” (${formatPLN(t.grant)}) różni się od wnioskowanej kwoty w profilu (${formatPLN(profile.fundingNeeded)}).`, `The “from grant” total (${formatPLN(t.grant)}) differs from the amount requested in the profile (${formatPLN(profile.fundingNeeded)}).`))
    const unknownAmount = o.unknown?.includes('kwota')
    if (!unknownAmount && o.maxGrant && t.grant > o.maxGrant) add('blad', 'max', tr(`Suma „z dotacji” (${formatPLN(t.grant)}) przekracza maksymalną dotację (${formatMoney(o.maxGrant, o.currency ?? 'PLN')}).`, `The “from grant” total (${formatPLN(t.grant)}) exceeds the maximum grant (${formatMoney(o.maxGrant, o.currency ?? 'PLN')}).`), p?.facts.find((f) => /Kwota/.test(f.label))?.quote.join(': '))
    if (!unknownAmount && o.minGrant && t.grant && t.grant < o.minGrant) add('blad', 'min', tr(`Suma „z dotacji” (${formatPLN(t.grant)}) jest niższa niż minimalna dotacja (${formatMoney(o.minGrant, o.currency ?? 'PLN')}).`, `The “from grant” total (${formatPLN(t.grant)}) is below the minimum grant (${formatMoney(o.minGrant, o.currency ?? 'PLN')}).`))
  }

  // wkład własny
  if (o.ownContribution.required && o.ownContribution.minPercent) {
    if (totals.ownShare + 0.001 < o.ownContribution.minPercent) add('blad', 'wklad', tr(`Wkład własny i inne źródła to ${totals.ownShare.toFixed(1)}% budżetu, wymagane min. ${o.ownContribution.minPercent}%.`, `Own contribution and other sources are ${totals.ownShare.toFixed(1)}% of the budget; at least ${o.ownContribution.minPercent}% is required.`))
    if (!o.ownContribution.allowNonFinancial && t.inKind && t.ownFinancial / Math.max(1, t.total) * 100 < o.ownContribution.minPercent) add('blad', 'wklad-finansowy', tr('Nabór wymaga wkładu finansowego – wkład osobowy i rzeczowy się nie liczą.', 'The call requires a financial contribution – volunteer work and in-kind contributions do not count.'))
  }
  if (t.inKind && lines.some((l) => (l.costType === 'wklad_osobowy' || l.costType === 'wklad_rzeczowy') && !l.justification.trim())) add('uwaga', 'wycena-wkladu', tr('Wycena wkładu osobowego/rzeczowego wymaga uzasadnienia (np. stawka rynkowa, porozumienie z wolontariuszem).', 'Valuing volunteer work or in-kind contributions needs a justification (e.g. market rate, volunteer agreement).'))

  // reguły programów z bazy wiedzy
  if (p?.id === 'proo-1a-2027') {
    const invest = lines.filter((l) => l.isEquipment && (l.unitPrice ?? 0) > 10000).reduce((a, l) => a + lineTotal(l), 0)
    if (invest && t.ownFinancial < invest * 0.1) add('blad', 'proo-inwestycje', tr(`Wydatki inwestycyjne (sprzęt > 10 000 zł/szt.) wymagają min. 10% wkładu własnego finansowego: potrzeba ${formatPLN(Math.ceil(invest * 0.1))}, wpisano ${formatPLN(t.ownFinancial)}.`, `Investment costs (equipment > PLN 10,000 per item) require at least 10% own financial contribution: ${formatPLN(Math.ceil(invest * 0.1))} needed, ${formatPLN(t.ownFinancial)} entered.`), 'proo-1a-2027-podrecznik: wymagane sfinansowanie ze środków własnych min. 10% wartości wydatku')
  }
  if (p?.ineligibleCosts.some((c) => /doposażenie|remont/i.test(c)) && lines.some((l) => l.isEquipment || /remont|modernizac/i.test(l.name))) add('blad', 'niekwalifikowalne', tr(`Program wyklucza: ${p.ineligibleCosts.join(', ')}. Sprawdź pozycje oznaczone jako sprzęt lub remont.`, `The programme excludes: ${p.ineligibleCosts.join(', ')}. Check lines marked as equipment or renovation.`), `${p.docIds[0]}`)
  if (p && !p.adminCostLimit) add('uwaga', 'admin-limit', tr(`Limit kosztów administracyjnych nie występuje w dokumentach bazy wiedzy – sprawdź regulamin. Obecnie: ${totals.adminShare.toFixed(1)}% budżetu.`, `No administrative cost limit was found in the knowledge-base documents – check the call rules. Currently: ${totals.adminShare.toFixed(1)}% of the budget.`))

  if (!issues.some((i) => i.level === 'blad')) add('ok', 'sumy', tr(`Sumy się zgadzają: razem ${formatPLN(t.total)}, z dotacji ${formatPLN(t.grant)}, wkład i inne źródła ${formatPLN(t.total - t.grant)}.`, `Totals add up: total ${formatPLN(t.total)}, from grant ${formatPLN(t.grant)}, contribution and other sources ${formatPLN(t.total - t.grant)}.`))
  return { model, totals, issues }
}

// ---------- Przyznano niższą kwotę ----------

export interface AwardAnalysis {
  requested: number
  awarded: number
  difference: number
  revisionGrant: number
  remaining: number
  changed: { line: BudgetLine; before: number; after: number }[]
  removed: BudgetLine[]
  consequences: string[]
}

/**
 * Porównuje budżet pierwotny z wersją roboczą po korekcie. Nie zmniejszamy pozycji automatycznie
 * ani proporcjonalnie – użytkownik wybiera scenariusz i sam zmienia pozycje.
 */
export function analyzeAward(original: BudgetLine[], revision: BudgetLine[], awarded: number): AwardAnalysis {
  const requested = budgetTotals(original).grant
  const revisionGrant = budgetTotals(revision).grant
  const byId = new Map(revision.map((l) => [l.id, l]))
  const changed = original.filter((l) => byId.has(l.id) && lineTotal(byId.get(l.id)!) !== lineTotal(l)).map((l) => ({ line: byId.get(l.id)!, before: lineTotal(l), after: lineTotal(byId.get(l.id)!) }))
  const removed = original.filter((l) => !byId.has(l.id))
  const consequences: string[] = []
  const touchedActivities = new Set([...changed.map((c) => c.line.activity), ...removed.map((r) => r.activity)].filter(Boolean))
  if (touchedActivities.size) consequences.push(tr(`Zmienione działania: ${[...touchedActivities].join(', ')} – sprawdź, czy harmonogram, rezultaty i wskaźniki nadal są osiągalne.`, `Changed activities: ${[...touchedActivities].join(', ')} – check that the timeline, results and indicators are still achievable.`))
  if (removed.length) consequences.push(tr(`Usunięto pozycje: ${removed.map((r) => r.name).join(', ')} – opisz w korekcie, jak wpływa to na zakres zadania.`, `Removed lines: ${removed.map((r) => r.name).join(', ')} – describe in the revision how this affects the project scope.`))
  const ownBefore = budgetTotals(original), ownAfter = budgetTotals(revision)
  const shareB = ownBefore.total ? ((ownBefore.total - ownBefore.grant) / ownBefore.total) * 100 : 0
  const shareA = ownAfter.total ? ((ownAfter.total - ownAfter.grant) / ownAfter.total) * 100 : 0
  if (Math.abs(shareA - shareB) >= 0.5) consequences.push(tr(`Udział wkładu własnego i innych źródeł zmienia się z ${shareB.toFixed(1)}% na ${shareA.toFixed(1)}% – sprawdź w umowie lub regulaminie, czy wymagane jest zachowanie udziału procentowego.`, `The share of own contribution and other sources changes from ${shareB.toFixed(1)}% to ${shareA.toFixed(1)}% – check the agreement or rules on whether the percentage must be kept.`))
  consequences.push(tr('Sprawdź w regulaminie i umowie, czy zmiana zakresu wymaga zgody grantodawcy oraz w jakim trybie składa się korektę (np. korekta oferty, zaktualizowana kalkulacja kosztów).', 'Check the rules and agreement on whether a change of scope needs the funder’s consent and how to submit a revision (e.g. revised offer, updated cost calculation).'))
  return { requested, awarded, difference: round2(requested - awarded), revisionGrant, remaining: round2(revisionGrant - awarded), changed, removed, consequences }
}

export const AWARD_SCENARIOS = () => [
  { id: 'scale', label: tr('Zmniejszyć skalę działań', 'Reduce the scale of activities'), text: tr('Mniej spotkań, uczestników lub materiałów w wybranych działaniach – zmniejsz ilości w konkretnych pozycjach.', 'Fewer meetings, participants or materials in selected activities – reduce quantities in specific lines.') },
  { id: 'own', label: tr('Pokryć różnicę z innych źródeł', 'Cover the gap from other sources'), text: tr('Przenieś część kosztów do wkładu własnego lub innych źródeł (tylko jeśli faktycznie je macie).', 'Move some costs to own contribution or other sources (only if you actually have them).') },
  { id: 'remove', label: tr('Zrezygnować z pozycji lub działania', 'Drop a line or activity'), text: tr('Usuń pozycję, bez której projekt nadal osiągnie główny cel – opisz skutki w korekcie.', 'Remove a line without which the project still reaches its main goal – describe the effects in the revision.') },
  { id: 'mixed', label: tr('Połączenie powyższych', 'A combination of the above'), text: tr('Zmiany w kilku pozycjach – każda z uzasadnieniem.', 'Changes in several lines – each with a justification.') },
] as const
