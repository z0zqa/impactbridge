/** Uruchomienie audytu: każda organizacja × każdy nabór, porównanie silnika (matchLive) z wyrocznią, metryki i przykłady błędów. */
import { matchLive, type LiveMatch } from '@/lib/live/matching'
import { setRegion } from '@/lib/edition'
import { FX, makeGrants, makeOrgs, oracle, rng, SEED, type SynthGrant, type SynthOrg, type Verdict } from './synthetic'

export function engineVerdict(m: LiveMatch): Verdict {
  if (m.recommendation === 'niedostepny') return 'ineligible'
  if (m.eligibility === 'UNKNOWN' || m.recommendation === 'do_sprawdzenia' || m.recommendation === 'brak_danych') return 'verify'
  return 'eligible'
}

export interface Failure { kind: string; org: string; grant: string; orgCountry: string; grantCountry: string; expected: Verdict; got: Verdict; reasons: string[]; failedConditions: string[] }

export function runAudit(seed = SEED) {
  const r = rng(seed)
  const orgs = makeOrgs(r)
  const grants = makeGrants(r)
  const failures: Failure[] = []
  const perCountry: Record<string, { n: number; critFP: number; fn: number; countryErr: number }> = {}
  const c = { scenarios: 0, oracleIneligible: 0, oracleEligible: 0, critFP: 0, softFP: 0, fn: 0, countryErr: 0, legalFormErr: 0, currencyErr: 0, crossBorderErr: 0, thematicFP: 0, deadlineErr: 0, ageErr: 0, informalFN: 0 }
  for (const o of orgs) {
    // region aplikacji = kraj organizacji (tak działa interfejs po wyborze kraju)
    setRegion({ country: o.profile.country!, lang: 'en' })
    for (const g of grants) {
      const m = matchLive(g.opp, o.profile, FX)
      const exp = oracle(o, g)
      const got = engineVerdict(m)
      c.scenarios++
      const pc = (perCountry[o.profile.country!] ??= { n: 0, critFP: 0, fn: 0, countryErr: 0 }); pc.n++
      const add = (kind: string) => failures.push({ kind, org: o.key, grant: g.key, orgCountry: o.profile.country!, grantCountry: g.opp.country!, expected: exp.verdict, got, reasons: exp.reasons, failedConditions: m.conditions.filter((x) => x.result === 'FAIL').map((x) => x.id) })
      if (exp.verdict === 'ineligible') c.oracleIneligible++
      if (exp.verdict === 'eligible') c.oracleEligible++
      if (exp.verdict === 'ineligible' && got === 'eligible') { c.critFP++; pc.critFP++; add('critical_false_positive') }
      if (exp.verdict === 'ineligible' && got === 'verify') c.softFP++
      if (exp.verdict !== 'ineligible' && got === 'ineligible') { c.fn++; pc.fn++; add('false_negative'); if (o.category === 'informal') c.informalFN++ }
      if (exp.reasons.includes('country') && got !== 'ineligible') { c.countryErr++; pc.countryErr++; if (g.kind === 'cross_border' || g.kind === 'eu') c.crossBorderErr++ }
      if (!exp.reasons.includes('country') && m.conditions.some((x) => x.id === 'lokalizacja' && x.result === 'FAIL') && !exp.reasons.includes('region')) { c.countryErr++; pc.countryErr++; if (g.kind === 'cross_border' || g.kind === 'eu') c.crossBorderErr++; add('wrong_country_rejection') }
      if (exp.reasons.includes('legal_form') && got !== 'ineligible') c.legalFormErr++
      if (!exp.reasons.includes('legal_form') && m.conditions.some((x) => x.id === 'status_prawny' && x.result === 'FAIL')) { c.legalFormErr++; add('wrong_legal_form_rejection') }
      if (exp.reasons.includes('deadline') && got !== 'ineligible') c.deadlineErr++
      if (exp.reasons.includes('org_age') && got !== 'ineligible') c.ageErr++
      // waluta: porównanie w walucie budżetu organizacji, nigdy PLN jako EUR
      if (m.financial.needCurrency && m.financial.needCurrency !== o.needCurrency) { c.currencyErr++; add('currency_mismatch') }
      if (!exp.reasons.includes('amount') && !exp.reasons.includes('amount_unknown') && m.conditions.some((x) => x.id === 'kwota' && x.result === 'FAIL')) { c.currencyErr++; add('amount_wrongly_rejected') }
      if (exp.reasons.includes('amount') && !m.conditions.some((x) => x.id === 'kwota' && x.result === 'FAIL')) { c.currencyErr++; add('amount_not_rejected') }
      if (!exp.themeMatch && (m.recommendation === 'bardzo_dobry' || m.recommendation === 'polecany')) { c.thematicFP++; add('thematic_false_positive') }
    }
  }
  setRegion({ country: 'PL', lang: 'pl' })
  const rate = (a: number, b: number) => (b ? Math.round((a / b) * 10000) / 100 : 0)
  return {
    seed, orgs: orgs.length, grants: grants.length, ...c,
    falsePositiveRate: rate(c.critFP, c.oracleIneligible), softFalsePositiveRate: rate(c.softFP, c.oracleIneligible), falseNegativeRate: rate(c.fn, c.scenarios - c.oracleIneligible),
    perCountry, failures,
  }
}

export type AuditResult = ReturnType<typeof runAudit>
export type { SynthGrant, SynthOrg }
