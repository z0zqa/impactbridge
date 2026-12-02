import { missingMandatoryIdentifiers, profileCountry } from '@/lib/org/profile-fields'
import { tr } from '@/lib/edition'
import type { BudgetLine, OrgProfile, ProjectContent } from '@/types'
import { formatPLN } from './format'

/** Kontekst projektu dla asystenta (profil + baza treści). `illustrative` = dane scenariusza demonstracyjnego. */
export interface ProjectContext {
  title: string; mission: string; problem: string; activities: string; beneficiaries: string; location: string
  objectives: string; results: string; fundingNeeded: number | null
  budget: { name: string; amount: number }[]; budgetTotal: number; illustrative: boolean
}

const amount = (b: BudgetLine) => (b.qty ?? 0) * (b.unitPrice ?? 0)

export function projectContext(p: OrgProfile | null, c: ProjectContent, illustrative: boolean): ProjectContext | null {
  if (!p?.projectTitle) return null
  const budget = c.budget.map((b) => ({ name: b.name, amount: amount(b) })).filter((b) => b.amount > 0)
  return {
    title: p.projectTitle, mission: p.mission, problem: c.blocks.problem?.content || p.projectProblem,
    activities: c.blocks.activities?.content || p.projectActivities, beneficiaries: c.blocks.target?.content || p.projectBeneficiaries || p.targetGroups,
    location: [p.projectLocation, p.city, p.voivodeship].filter(Boolean).join(' · '),
    objectives: c.blocks.objectives?.content ?? '', results: c.blocks.results?.content || p.projectImpact,
    fundingNeeded: p.fundingNeeded, budget, budgetTotal: budget.reduce((a, b) => a + b.amount, 0), illustrative,
  }
}

export interface CheckItem { status: 'ok' | 'warn' | 'missing'; text: string }

/** Sprawdzenie reguł (bez AI): spójność budżetu z potrzebą i działaniami, rezultaty a wskaźniki. */
export function consistencyCheck(ctx: ProjectContext, c: ProjectContent): CheckItem[] {
  const out: CheckItem[] = []
  if (!ctx.budget.length) out.push({ status: 'missing', text: 'Budżet nie ma jeszcze pozycji – nie da się sprawdzić spójności kosztów z działaniami.' })
  else if (ctx.fundingNeeded && ctx.budgetTotal !== ctx.fundingNeeded) out.push({ status: 'warn', text: `Suma budżetu (${formatPLN(ctx.budgetTotal)}) różni się od potrzebnego finansowania (${formatPLN(ctx.fundingNeeded)}).` })
  else out.push({ status: 'ok', text: `Suma ${ctx.budget.length} pozycji budżetu = ${formatPLN(ctx.budgetTotal)} – zgodna z potrzebnym finansowaniem.` })
  // pozycja budżetu „wynika z działań”, gdy rdzeń któregoś z jej znaczących słów pojawia się w opisie działań
  // (porównanie bez polskich znaków: „zajęć” = „zajęcia”, „ogrodniczy” = „ogród”)
  const fold = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l')
  const acts = fold(ctx.activities)
  const GENERIC = /^(projek|koszt|zakup|inne|mater|uslug|drobn|zwiaz|potrzeb)/
  const stemsOf = (name: string) => fold(name).split(/[^a-z]+/).filter((w) => w.length >= 5).map((w) => w.slice(0, 5)).filter((w) => !GENERIC.test(w))
  for (const b of ctx.budget) {
    const stems = stemsOf(b.name)
    if (!stems.length) continue
    out.push(stems.some((w) => acts.includes(w)) ? { status: 'ok', text: `„${b.name}” wynika z opisanych działań.` } : { status: 'warn', text: `„${b.name}” – w opisie działań nie widać, czemu służy ten koszt.` })
  }
  const results = (c.blocks.results?.content ?? '').split('\n').filter((l) => /^[•\-\d]/.test(l.trim()) && /\d/.test(l))
  const indicators = (c.blocks.indicators?.content ?? '').split('\n').filter((l) => l.trim())
  if (results.length && indicators.length >= results.length) out.push({ status: 'ok', text: `Każdy z ${results.length} rezultatów ma wskaźnik i źródło weryfikacji.` })
  else if (results.length) out.push({ status: 'warn', text: `Rezultatów: ${results.length}, wskaźników: ${indicators.length} – dopisz sposób sprawdzenia każdego rezultatu.` })
  if (ctx.illustrative) out.push({ status: 'warn', text: 'Kwoty i rezultaty są ilustracyjne (scenariusz demonstracyjny) – przed złożeniem wniosku potwierdź je ofertami i realnym planem.' })
  return out
}

/** Informacje, których brakuje do typowego wniosku – asystent pyta zamiast zakładać. */
export function missingInfo(p: OrgProfile): CheckItem[] {
  const out: CheckItem[] = []
  const ask = (cond: boolean, text: string) => { if (cond) out.push({ status: 'missing', text }) }
  ask(!p.projectDurationMonths || !p.projectStart, 'Kiedy projekt się zacznie i ile potrwa? (harmonogram jest wymagany w większości formularzy)')
  // numery wymagane dla formy prawnej w KRAJU organizacji (KRS w Polsce, VR w Niemczech, RNA we Francji…); grupy nieformalne – żadnych
  const missingIds = missingMandatoryIdentifiers(p)
  ask(missingIds.length > 0, missingIds.some((d) => d.id === 'pl_krs') && missingIds.length <= 3 && profileCountry(p) === 'PL' ? 'Numer KRS fundacji – potrzebny do wniosku i weryfikacji uprawnień (w demo celowo pusty).' : tr(`Brakuje numerów organizacji: ${missingIds.map((d) => d.pl).join(', ')}.`, `Organisation numbers missing: ${missingIds.map((d) => d.en).join(', ')}.`))
  ask(!p.address || !p.email, 'Adres siedziby i e-mail kontaktowy organizacji.')
  ask(!p.previousProjects, 'Doświadczenie organizacji – czy realizowaliście podobne projekty? Część naborów to punktuje.')
  ask(!p.ownContribution, 'Czy możecie wnieść wkład własny (finansowy albo pracę wolontariuszy)?')
  out.push({ status: 'missing', text: 'Miejsce realizacji: zgoda lub umowa z właścicielem sali albo terenu (np. dom kultury, park) – zwykle wymagany załącznik.' })
  return out
}

/** Słabe strony propozycji – reguły na podstawie treści (bez oceny merytorycznej AI). */
export function weaknesses(ctx: ProjectContext, p: OrgProfile): CheckItem[] {
  const out: CheckItem[] = []
  if (!/\d/.test(ctx.problem)) out.push({ status: 'warn', text: 'Diagnoza problemu nie ma danych (np. liczba mieszkańców w grupie docelowej, dane z ośrodka pomocy społecznej, wyniki ankiety) – komisje premiują konkretne, lokalne dane.' })
  if (!p.previousProjects) out.push({ status: 'warn', text: 'Brak opisu doświadczenia i zespołu – warto wskazać, kto poprowadzi prace i warsztaty.' })
  if (!/utrzym|pielęgn|trwało|po zakończeniu|po projekcie/i.test(ctx.activities + ctx.results)) out.push({ status: 'warn', text: 'Nie opisano, co zostanie po zakończeniu projektu i kto to utrzyma (trwałość rezultatów).' })
  if (!/partner|spółdzielni|gmin|szkoł|ośrod|przychodni|bibliotek/i.test(ctx.activities + ctx.beneficiaries)) out.push({ status: 'warn', text: 'Nie wskazano partnerów lokalnych (np. dom kultury, ośrodek pomocy społecznej, przychodnia, rada osiedla) – wzmacniają wiarygodność.' })
  return out
}
