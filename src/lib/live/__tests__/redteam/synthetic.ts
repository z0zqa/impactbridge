/**
 * AUDYT RED-TEAM – SYNTETYCZNE DANE TESTOWE (NIE są prawdziwymi organizacjami ani naborami).
 *
 *  - organizacje: ≥ 4 na każde z 27 państw UE (różne formy prawne, nowe organizacje, grupy nieformalne z patronem i bez,
 *    firma komercyjna, różne waluty budżetu, opisy po polsku i angielsku),
 *  - nabory: ≥ 6 na kraj + programy UE i transgraniczne, każdy z JAWNYMI kryteriami (StructuredEligibility),
 *    a jednocześnie z polami tekstowymi w postaci, w jakiej wyprodukowałby je moduł ekstrakcji (eligible_applicants, region, status…),
 *  - wyrocznia: niezależna, prosta implementacja kryteriów – wynik „eligible / verify / ineligible / insufficient”.
 * Ziarno (REDTEAM_SEED) pozwala odtworzyć każdy przypadek.
 */
import type { LiveOpportunity, StructuredEligibility, ApplicantCategory } from '@/lib/live/types'
import type { OrgProfile, Area } from '@/types'
import { EMPTY_PROFILE } from '@/data/demoProfile'
import { ORG_CONFIG } from '@/lib/org/config'
import { COUNTRY_CURRENCIES, type CurrencyCode } from '@/lib/currency/currency-config'
import { convertRange, type RateTable } from '@/lib/currency/conversion'
import type { LegalForm } from '@/lib/org/types'

export const SEED = Number(process.env.REDTEAM_SEED ?? 20261202)
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

export const TODAY = new Date('2026-12-02T12:00:00Z')
/** Kursy testowe w formacie EBC – FIKCYJNE wartości wyłącznie do testów (aplikacja pobiera kursy z EBC). */
export const FX: RateTable = { base: 'EUR', rates: { PLN: 4.25, DKK: 7.46, SEK: 11.2, CZK: 25.1, HUF: 395, RON: 4.98 }, date: '2026-12-01', source: 'kurs testowy (fikcyjny)' }

export const COUNTRIES = Object.keys(ORG_CONFIG).sort()
export const THEMES: { id: string; area: Area; en: string; pl: string }[] = [
  { id: 'srodowisko', area: 'srodowisko', en: 'environment and climate action, urban greening', pl: 'ochrona środowiska i klimatu, zieleń miejska' },
  { id: 'zdrowie', area: 'zdrowie', en: 'health prevention and mental health support', pl: 'profilaktyka zdrowotna i wsparcie zdrowia psychicznego' },
  { id: 'mlodziez', area: 'mlodziez', en: 'youth participation and youth work', pl: 'aktywność młodzieży i praca z młodzieżą' },
  { id: 'seniorzy', area: 'seniorzy', en: 'activities for older people and senior citizens', pl: 'zajęcia dla seniorów i osób starszych' },
  { id: 'kultura', area: 'kultura', en: 'culture, theatre and local heritage', pl: 'kultura, teatr i dziedzictwo lokalne' },
  { id: 'wlaczenie', area: 'wlaczenie', en: 'social inclusion of people with disabilities and migrants', pl: 'włączenie społeczne osób z niepełnosprawnościami i migrantów' },
]

export interface SynthOrg {
  key: string
  profile: OrgProfile
  form: LegalForm | null
  category: ApplicantCategory
  ageYears: number | null
  theme: (typeof THEMES)[number]
  needCurrency: CurrencyCode
}

export interface SynthGrant {
  key: string
  kind: string
  opp: LiveOpportunity
  rules: StructuredEligibility & { applicant_countries: string[]; applicant_categories: ApplicantCategory[]; informal: 'direct' | 'via_sponsor' | 'no' }
  theme: (typeof THEMES)[number]
  deadlinePassed: boolean
}

export type Verdict = 'eligible' | 'verify' | 'ineligible' | 'insufficient'

const iso = (d: Date) => d.toISOString()
const addDays = (n: number) => new Date(TODAY.getTime() + n * 864e5)

// ---------- organizacje ----------
export function makeOrgs(r: () => number, perCountry = 4): SynthOrg[] {
  const out: SynthOrg[] = []
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
  for (const c of COUNTRIES) {
    const forms = ORG_CONFIG[c].legalForms
    const registered = forms.filter((f) => f.category !== 'informal' && f.category !== 'company')
    const informal = forms.find((f) => f.category === 'informal')!
    const variants: { form: LegalForm; status: OrgProfile['registrationStatus']; age: number | null; sponsor?: boolean; company?: boolean }[] = [
      { form: pick(registered), status: 'registered', age: 3 + Math.floor(r() * 15) },
      { form: pick(registered), status: 'registered', age: 1 + Math.floor(r() * 3) },
      { form: informal, status: 'informal', age: null, sponsor: r() < 0.5 },
      { form: pick(registered), status: 'in_registration', age: 0 },
    ]
    while (variants.length < perCountry) variants.push({ form: pick(registered), status: 'registered', age: Math.floor(r() * 20) })
    if (c === 'PL' || c === 'DE' || r() < 0.3) variants.push({ form: forms.find((f) => f.category === 'company')!, status: 'registered', age: 6, company: true })
    variants.forEach((v, i) => {
      const theme = pick(THEMES)
      const cur = COUNTRY_CURRENCIES.find((x) => x.country === c)!
      // część organizacji spoza Polski prowadzi budżet w walucie krajowej (DKK, SEK…), a nie w EUR
      const needCurrency: CurrencyCode = c !== 'PL' && cur.currency !== 'EUR' && r() < 0.4 ? cur.currency : cur.budgetCurrency
      const need = Math.round((needCurrency === 'PLN' ? 8000 + r() * 90000 : needCurrency === 'EUR' ? 2000 + r() * 25000 : (2000 + r() * 25000) * (FX.rates[needCurrency] ?? 1)) / 100) * 100
      const founded = v.age == null ? undefined : iso(new Date(TODAY.getTime() - (v.age * 365 + 30) * 864e5)).slice(0, 10)
      const en = c !== 'PL'
      const profile: OrgProfile = {
        ...EMPTY_PROFILE,
        name: `SYNTH ${c}-${i}${v.company ? ' (firma)' : ''}`, country: c, legalForm: v.form.id, orgType: v.company ? 'inna' : v.form.orgType, registrationStatus: v.status,
        foundedOn: founded, city: `SynthCity-${c}`, voivodeship: c === 'PL' ? 'mazowieckie' : '',
        areas: [theme.area],
        mission: en ? `We work on ${theme.en}.` : `Działamy na rzecz: ${theme.pl}.`,
        projectTitle: en ? `Local project: ${theme.en}` : `Projekt lokalny: ${theme.pl}`,
        projectProblem: en ? `Our community needs more ${theme.en}.` : `Brakuje działań: ${theme.pl}.`,
        projectActivities: en ? `Workshops and activities on ${theme.en}.` : `Warsztaty i działania: ${theme.pl}.`,
        projectLocation: `SynthCity-${c}`, fundingNeeded: need, budgetCurrency: needCurrency, projectDurationMonths: 6 + Math.floor(r() * 12),
        fiscalSponsor: v.sponsor ? { name: `SYNTH Host ${c}`, country: c, registrationId: 'X-1' } : undefined,
      }
      out.push({ key: `${c}-${i}`, profile, form: v.form, category: v.company ? 'company' : v.form.category, ageYears: v.age, theme, needCurrency })
    })
  }
  return out
}

// ---------- nabory ----------
const CAT_LABEL: Partial<Record<ApplicantCategory, string>> = { association: 'stowarzyszenia', foundation: 'fundacje', local_authority: 'jednostki samorządu terytorialnego', company: 'przedsiębiorstwa', nonprofit_company: 'organizacje pozarządowe' }
const EU27 = 'EU27'

export function makeGrants(r: () => number, perCountry = 6): SynthGrant[] {
  const out: SynthGrant[] = []
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
  const KINDS = ['national', 'regional', 'private', 'corporate', 'micro', 'operating', 'youth', 'local_authority_only', 'eu', 'cross_border'] as const
  let n = 0
  const make = (provider: string, kind: (typeof KINDS)[number]) => {
    const theme = pick(THEMES)
    const cur = provider === 'UE' ? 'EUR' : COUNTRY_CURRENCIES.find((x) => x.country === provider)!.currency
    const scale = cur === 'EUR' ? 1 : FX.rates[cur as keyof typeof FX.rates] ?? 1
    const micro = kind === 'micro' || kind === 'youth'
    const min = micro ? null : Math.round((r() < 0.5 ? 1000 : 10000) * scale)
    const max = Math.round((micro ? 2000 + r() * 6000 : 20000 + r() * 80000) * scale)
    const informal: SynthGrant['rules']['informal'] = micro ? pick(['direct', 'via_sponsor'] as const) : pick(['no', 'no', 'via_sponsor'] as const)
    const cats: ApplicantCategory[] = kind === 'local_authority_only' ? ['local_authority'] : pick([['association', 'foundation'], ['association'], ['foundation'], ['association', 'foundation', 'nonprofit_company']] as ApplicantCategory[][])
    if (informal !== 'no' && !cats.includes('informal')) cats.push('informal')
    const countries = provider === 'UE' ? [EU27] : kind === 'cross_border' ? [provider, pick(COUNTRIES.filter((c) => c !== provider))] : [provider]
    const deadlinePassed = r() < 0.12
    const deadline = deadlinePassed ? addDays(-3 - Math.floor(r() * 40)) : addDays(10 + Math.floor(r() * 120))
    const rules: SynthGrant['rules'] = {
      applicant_countries: countries, applicant_categories: cats, informal,
      min_org_age_years: kind === 'operating' ? 2 : r() < 0.2 ? 1 : null,
      registration_required: informal === 'no',
      regions: kind === 'regional' ? [`SynthRegion-${provider}`] : null,
      partnership: kind === 'cross_border' || (provider === 'UE' && r() < 0.5) ? { min_partners: 2, min_countries: 2 } : null,
    }
    const id = `opp_synth_${String(++n).padStart(4, '0')}`
    // status w rekordzie: zwykle zgodny z terminem, ale część rekordów jest „przeterminowana” (OPEN mimo minionego terminu)
    const status = deadlinePassed && r() < 0.5 ? 'OPEN' : deadlinePassed ? 'CLOSED' : 'OPEN'
    const ea = [...cats.map((c) => CAT_LABEL[c]).filter(Boolean) as string[], ...(informal === 'direct' ? ['grupy nieformalne'] : [])]
    const opp: LiveOpportunity = {
      id, programme_name: `SYNTH programme T${KINDS.indexOf(kind)} ${provider}`, call_name: `SYNTH call ${n} – ${theme.en}`, call_reference: null, institution: `SYNTH funder ${provider}`,
      country: provider, region: rules.regions ? rules.regions[0] : null, sector: null, themes: [theme.en],
      eligible_applicants: [...new Set(ea)], informal_groups: { mode: informal === 'direct' ? 'direct' : informal === 'via_sponsor' ? 'with_partner' : 'registered_only', evidence: 'synthetic' },
      deadline: iso(deadline), opening_date: null, grant_min: min, grant_max: max, currency: cur, own_contribution: null,
      eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [], max_duration: null,
      partnership: rules.partnership ? `Partnership of at least ${rules.partnership.min_partners} organisations from ${rules.partnership.min_countries} countries.` : null,
      submission_method: null, application_form_url: null, official_source_url: `https://example.invalid/${id}`, documents: [], status,
      verification_status: 'zweryfikowany', status_reason: 'synthetic', conflicts: [], last_checked_at: iso(TODAY), field_evidence: {}, form_structure: null,
      source_metadata: { call_profile: { family: micro ? 'male_granty_lokalne' : 'inne', summary: `SYNTHETIC TEST CALL. Supports ${theme.en}. ${theme.pl}. Open to applicants from ${countries.join(', ')}.`, requires_consortium: !!rules.partnership } },
      eligibility: rules, created_at: iso(TODAY), updated_at: iso(TODAY),
    }
    out.push({ key: id, kind, opp, rules, theme, deadlinePassed })
  }
  for (const c of COUNTRIES) for (let i = 0; i < perCountry; i++) make(c, KINDS[(i + COUNTRIES.indexOf(c)) % 8])
  for (let i = 0; i < 12; i++) make('UE', 'eu')
  for (let i = 0; i < 8; i++) make(pick(COUNTRIES), 'cross_border')
  return out
}

// ---------- wyrocznia ----------
export interface OracleResult { verdict: Verdict; reasons: string[]; themeMatch: boolean }

export function oracle(o: SynthOrg, g: SynthGrant): OracleResult {
  const R = g.rules
  const fail: string[] = [], verify: string[] = []
  const country = o.profile.country!
  if (g.deadlinePassed) fail.push('deadline')
  if (!R.applicant_countries.includes('*') && !R.applicant_countries.includes(country) && !(R.applicant_countries.includes(EU27) && ORG_CONFIG[country])) fail.push('country')
  const informal = o.category === 'informal'
  if (informal) {
    if (R.informal === 'no') fail.push('legal_form')
    else if (R.informal === 'via_sponsor' && !o.profile.fiscalSponsor?.name) verify.push('needs_sponsor')
  } else if (!R.applicant_categories.includes(o.category)) fail.push('legal_form')
  if (!informal && o.profile.registrationStatus === 'in_registration' && R.registration_required) verify.push('registration_pending')
  if (R.min_org_age_years != null && !informal) {
    if (o.ageYears == null) verify.push('age_unknown')
    else if (o.ageYears < R.min_org_age_years) fail.push('org_age')
  }
  if (R.min_org_age_years != null && informal && R.informal !== 'no') verify.push('age_unknown')
  if (R.regions?.length) fail.push('region') // syntetyczne organizacje nigdy nie leżą w SynthRegion-*
  if (R.partnership) { if (informal && R.informal === 'no') fail.push('partnership'); else verify.push('partnership') }
  // kwota (tylko porównanie w walucie budżetu organizacji, kursy testowe)
  const need = o.profile.fundingNeeded!
  const conv = convertRange(g.opp.grant_min, g.opp.grant_max, g.opp.currency!, o.needCurrency, FX)
  if (!conv.ok) verify.push('amount_unknown')
  else if ((conv.max != null && need > conv.max) || (conv.min != null && need < conv.min)) fail.push('amount')
  const themeMatch = o.theme.id === g.theme.id
  const verdict: Verdict = fail.length ? 'ineligible' : verify.length ? 'verify' : 'eligible'
  return { verdict, reasons: [...fail, ...verify], themeMatch }
}
