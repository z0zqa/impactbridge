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
  if (!ctx.budget.length) out.push({ status: 'missing', text: tr('Budżet nie ma jeszcze pozycji – nie da się sprawdzić spójności kosztów z działaniami.', 'The budget has no lines yet – cost consistency with activities cannot be checked.') })
  else if (ctx.fundingNeeded && ctx.budgetTotal !== ctx.fundingNeeded) out.push({ status: 'warn', text: tr(`Suma budżetu (${formatPLN(ctx.budgetTotal)}) różni się od potrzebnego finansowania (${formatPLN(ctx.fundingNeeded)}).`, `The budget total (${formatPLN(ctx.budgetTotal)}) differs from the funding needed (${formatPLN(ctx.fundingNeeded)}).`) })
  else out.push({ status: 'ok', text: tr(`Suma ${ctx.budget.length} pozycji budżetu = ${formatPLN(ctx.budgetTotal)} – zgodna z potrzebnym finansowaniem.`, `Total of ${ctx.budget.length} budget lines = ${formatPLN(ctx.budgetTotal)} – matches the funding needed.`) })
  // pozycja budżetu „wynika z działań”, gdy rdzeń któregoś z jej znaczących słów pojawia się w opisie działań
  // (porównanie bez polskich znaków: „zajęć” = „zajęcia”, „ogrodniczy” = „ogród”)
  const fold = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l')
  const acts = fold(ctx.activities)
  const GENERIC = /^(projek|koszt|zakup|inne|mater|uslug|drobn|zwiaz|potrzeb)/
  const stemsOf = (name: string) => fold(name).split(/[^a-z]+/).filter((w) => w.length >= 5).map((w) => w.slice(0, 5)).filter((w) => !GENERIC.test(w))
  for (const b of ctx.budget) {
    const stems = stemsOf(b.name)
    if (!stems.length) continue
    out.push(stems.some((w) => acts.includes(w)) ? { status: 'ok', text: tr(`„${b.name}” wynika z opisanych działań.`, `“${b.name}” follows from the described activities.`) } : { status: 'warn', text: tr(`„${b.name}” – w opisie działań nie widać, czemu służy ten koszt.`, `“${b.name}” – the activity description does not show what this cost is for.`) })
  }
  const results = (c.blocks.results?.content ?? '').split('\n').filter((l) => /^[•\-\d]/.test(l.trim()) && /\d/.test(l))
  const indicators = (c.blocks.indicators?.content ?? '').split('\n').filter((l) => l.trim())
  if (results.length && indicators.length >= results.length) out.push({ status: 'ok', text: tr(`Każdy z ${results.length} rezultatów ma wskaźnik i źródło weryfikacji.`, `Each of the ${results.length} results has an indicator and a means of verification.`) })
  else if (results.length) out.push({ status: 'warn', text: tr(`Rezultatów: ${results.length}, wskaźników: ${indicators.length} – dopisz sposób sprawdzenia każdego rezultatu.`, `Results: ${results.length}, indicators: ${indicators.length} – add how each result will be verified.`) })
  if (ctx.illustrative) out.push({ status: 'warn', text: tr('Kwoty i rezultaty są ilustracyjne (scenariusz demonstracyjny) – przed złożeniem wniosku potwierdź je ofertami i realnym planem.', 'Amounts and results are illustrative (demo scenario) – confirm them with quotes and a real plan before applying.') })
  return out
}

/** Informacje, których brakuje do typowego wniosku – asystent pyta zamiast zakładać. */
export function missingInfo(p: OrgProfile): CheckItem[] {
  const out: CheckItem[] = []
  const ask = (cond: boolean, text: string) => { if (cond) out.push({ status: 'missing', text }) }
  ask(!p.projectDurationMonths || !p.projectStart, tr('Kiedy projekt się zacznie i ile potrwa? (harmonogram jest wymagany w większości formularzy)', 'When will the project start and how long will it last? (most forms require a timeline)'))
  // numery wymagane dla formy prawnej w KRAJU organizacji (KRS w Polsce, VR w Niemczech, RNA we Francji…); grupy nieformalne – żadnych
  const missingIds = missingMandatoryIdentifiers(p)
  ask(missingIds.length > 0, missingIds.some((d) => d.id === 'pl_krs') && missingIds.length <= 3 && profileCountry(p) === 'PL' ? tr('Numer KRS fundacji – potrzebny do wniosku i weryfikacji uprawnień (w demo celowo pusty).', 'The foundation’s KRS number – needed for the application and eligibility checks (deliberately empty in the demo).') : tr(`Brakuje numerów organizacji: ${missingIds.map((d) => d.pl).join(', ')}.`, `Organisation numbers missing: ${missingIds.map((d) => d.en).join(', ')}.`))
  ask(!p.address || !p.email, tr('Adres siedziby i e-mail kontaktowy organizacji.', 'The organisation’s registered address and contact e-mail.'))
  ask(!p.previousProjects, tr('Doświadczenie organizacji – czy realizowaliście podobne projekty? Część naborów to punktuje.', 'Organisation experience – have you run similar projects? Some calls award points for this.'))
  ask(!p.ownContribution, tr('Czy możecie wnieść wkład własny (finansowy albo pracę wolontariuszy)?', 'Can you provide own contribution (financial or volunteer work)?'))
  out.push({ status: 'missing', text: tr('Miejsce realizacji: zgoda lub umowa z właścicielem sali albo terenu (np. dom kultury, park) – zwykle wymagany załącznik.', 'Venue: consent or agreement with the owner of the room or site (e.g. community centre, park) – usually a required attachment.') })
  return out
}

/** Słabe strony propozycji – reguły na podstawie treści (bez oceny merytorycznej AI). */
export function weaknesses(ctx: ProjectContext, p: OrgProfile): CheckItem[] {
  const out: CheckItem[] = []
  if (!/\d/.test(ctx.problem)) out.push({ status: 'warn', text: tr('Diagnoza problemu nie ma danych (np. liczba mieszkańców w grupie docelowej, dane z ośrodka pomocy społecznej, wyniki ankiety) – komisje premiują konkretne, lokalne dane.', 'The problem analysis has no data (e.g. number of residents in the target group, social-welfare centre data, survey results) – panels reward concrete local data.') })
  if (!p.previousProjects) out.push({ status: 'warn', text: tr('Brak opisu doświadczenia i zespołu – warto wskazać, kto poprowadzi prace i warsztaty.', 'No description of experience and team – say who will lead the work and workshops.') })
  if (!/utrzym|pielęgn|trwało|po zakończeniu|po projekcie/i.test(ctx.activities + ctx.results)) out.push({ status: 'warn', text: tr('Nie opisano, co zostanie po zakończeniu projektu i kto to utrzyma (trwałość rezultatów).', 'It does not say what will remain after the project and who will sustain it (sustainability).') })
  if (!/partner|spółdzielni|gmin|szkoł|ośrod|przychodni|bibliotek/i.test(ctx.activities + ctx.beneficiaries)) out.push({ status: 'warn', text: tr('Nie wskazano partnerów lokalnych (np. dom kultury, ośrodek pomocy społecznej, przychodnia, rada osiedla) – wzmacniają wiarygodność.', 'No local partners named (e.g. community centre, social-welfare centre, clinic, neighbourhood council) – they strengthen credibility.') })
  return out
}
