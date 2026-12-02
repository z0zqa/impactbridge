/**
 * AUDYT RED-TEAM – testy regresyjne (dane syntetyczne, oznaczone „SYNTH”; nie świadczą o poprawności prawdziwych naborów).
 * Ziarno: REDTEAM_SEED (domyślnie 20261202) – każdy błąd można odtworzyć.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { matchLive, rankMatches } from '@/lib/live/matching'
import type { LiveOpportunity } from '@/lib/live/types'
import type { OrgProfile } from '@/types'
import { EMPTY_PROFILE } from '@/data/demoProfile'
import { setRegion } from '@/lib/edition'
import { ORG_CONFIG } from '@/lib/org/config'
import { identifierFields, missingMandatoryIdentifiers, profileLegalForm } from '@/lib/org/profile-fields'
import { resolveConcept } from '@/lib/org/autofill'
import { uniqueCalls } from '@/components/live/LiveDashboard'
import { runAudit, engineVerdict } from './redteam/run'
import { FX, SEED, TODAY, makeGrants, rng } from './redteam/synthetic'

afterEach(() => setRegion({ country: 'PL', lang: 'pl' }))

const opp = (x: Partial<LiveOpportunity> = {}): LiveOpportunity => ({
  id: 'opp_t', programme_name: 'SYNTH', call_name: 'SYNTH call – environment and climate action', call_reference: null, institution: 'SYNTH', country: 'PL', region: null, sector: null,
  themes: ['environment and climate'], eligible_applicants: [], informal_groups: { mode: 'unknown', evidence: null }, deadline: '2027-03-01T12:00:00Z', opening_date: null,
  grant_min: 1000, grant_max: 50000, currency: 'EUR', own_contribution: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [], max_duration: null, partnership: null,
  submission_method: null, application_form_url: null, official_source_url: 'https://example.invalid/x', documents: [], status: 'OPEN', verification_status: 'zweryfikowany', status_reason: null, conflicts: [],
  last_checked_at: null, field_evidence: {}, form_structure: null, created_at: '', updated_at: '',
  source_metadata: { call_profile: { family: 'srodowisko', summary: 'SYNTHETIC. Supports environment and climate action, urban greening and biodiversity in local communities.' } }, ...x,
})
const org = (x: Partial<OrgProfile> = {}): OrgProfile => ({ ...EMPTY_PROFILE, name: 'SYNTH org', country: 'PL', orgType: 'fundacja', legalForm: 'pl_fundacja', registrationStatus: 'registered', foundedOn: '2015-01-01', areas: ['srodowisko'],
  mission: 'Environment and climate action in our town.', projectTitle: 'Urban greening', projectActivities: 'Tree planting and climate workshops.', fundingNeeded: 20000, budgetCurrency: 'EUR', city: 'Testville', ...x })
const cond = (o: LiveOpportunity, p: OrgProfile, id: string) => matchLive(o, p, FX, TODAY).conditions.find((c) => c.id === id)

describe('audyt losowy z wyrocznią – kryteria akceptacji', () => {
  const seeds = [SEED, SEED + 1, SEED + 2]
  for (const s of seeds) it(`ziarno ${s}: brak krytycznych błędów (kraj, forma prawna, termin, staż, waluta, fałszywe odrzucenia)`, () => {
    const a = runAudit(s)
    expect(a.scenarios).toBeGreaterThan(20000)
    expect({ critFP: a.critFP, fn: a.fn, countryErr: a.countryErr, legalFormErr: a.legalFormErr, currencyErr: a.currencyErr, deadlineErr: a.deadlineErr, ageErr: a.ageErr, crossBorderErr: a.crossBorderErr, thematicFP: a.thematicFP },
      JSON.stringify(a.failures.slice(0, 3))).toEqual({ critFP: 0, fn: 0, countryErr: 0, legalFormErr: 0, currencyErr: 0, deadlineErr: 0, ageErr: 0, crossBorderErr: 0, thematicFP: 0 })
    // wszystkie 27 krajów obecne w wynikach
    expect(Object.keys(a.perCountry)).toHaveLength(27)
  })
  it('powtarzalność: to samo ziarno → identyczne wyniki', () => {
    const a = runAudit(SEED), b = runAudit(SEED)
    expect(JSON.stringify({ ...a, failures: a.failures.length })).toBe(JSON.stringify({ ...b, failures: b.failures.length }))
  })
})

describe('testy A–G: mieszanie krajów', () => {
  it('A: polska fundacja – bez pól VR (Niemcy) ani SIRET (Francja)', () => {
    const ids = identifierFields(profileLegalForm(org())).map((f) => f.def.id)
    expect(ids.some((i) => i.startsWith('de_') || i.startsWith('fr_'))).toBe(false)
  })
  it('B: niemiecki e.V. – kontekst niemiecki, nie polska fundacja', () => {
    const p = org({ country: 'DE', legalForm: 'de_ev', orgType: 'stowarzyszenie', identifiers: { de_vr: 'VR 1 (Amtsgericht Leipzig)' } })
    expect(profileLegalForm(p)!.id).toBe('de_ev')
    expect(resolveConcept(p, 'registration_id', 'DE')).toMatchObject({ value: 'VR 1 (Amtsgericht Leipzig)', needsConfirmation: false })
    expect(missingMandatoryIdentifiers(p)).toEqual([])
  })
  it('C/D: Francja i Hiszpania – bez KRS/NIP/REGON i bez pól niemieckich czy włoskich', () => {
    for (const [c, f] of [['FR', 'fr_asso'], ['ES', 'es_asociacion']] as const) {
      const ids = identifierFields(profileLegalForm(org({ country: c, legalForm: f, orgType: 'stowarzyszenie' }))).map((x) => x.def.id)
      expect(ids.every((i) => i.startsWith(`${c.toLowerCase()}_`) || i.startsWith('eu_'))).toBe(true)
    }
  })
  it('E: polska NGO i program UE w EUR – nie odrzucona z powodu waluty', () => {
    const o = opp({ country: 'UE', eligibility: { applicant_countries: ['EU27'], applicant_categories: ['association', 'foundation'], informal: 'no' } })
    const m = matchLive(o, org({ budgetCurrency: 'PLN', fundingNeeded: 80000 }), FX, TODAY)
    expect(m.conditions.find((c) => c.id === 'kraj')!.result).toBe('PASS')
    expect(m.conditions.find((c) => c.id === 'kwota')!.result).toBe('PASS')
    expect(engineVerdict(m)).not.toBe('ineligible')
  })
  it('F: duński nabór w DKK – kwoty nie są traktowane jako EUR ani PLN', () => {
    const o = opp({ country: 'DK', currency: 'DKK', grant_min: 30000, grant_max: 100000, eligibility: { applicant_countries: ['DK'], applicant_categories: ['association'], informal: 'no' } })
    const m = matchLive(o, org({ country: 'DK', legalForm: 'dk_forening', orgType: 'stowarzyszenie', fundingNeeded: 10000, budgetCurrency: 'EUR' }), FX, TODAY)
    expect([o.grant_min, o.grant_max, o.currency]).toEqual([30000, 100000, 'DKK'])
    expect(m.financial).toMatchObject({ needCurrency: 'EUR', callCurrency: 'DKK' })
    expect(Math.round(m.financial.maxPln!)).toBe(Math.round(100000 / FX.rates.DKK!))
    expect(m.conditions.find((c) => c.id === 'kwota')!.result).toBe('PASS')
    // 50 000 EUR > 100 000 DKK – gdyby DKK potraktować jak EUR, nabór byłby błędnie dopuszczony
    expect(cond(o, org({ country: 'DK', legalForm: 'dk_forening', orgType: 'stowarzyszenie', fundingNeeded: 50000 }), 'kwota')!.result).toBe('FAIL')
  })
  it('G: polska grupa nieformalna – mikrogrant bez KRS/NIP/REGON', () => {
    const p = org({ orgType: 'grupa_nieformalna', legalForm: 'pl_informal', registrationStatus: 'informal', foundedOn: undefined, budgetCurrency: 'PLN', fundingNeeded: 5000 })
    expect(missingMandatoryIdentifiers(p)).toEqual([])
    const o = opp({ currency: 'PLN', grant_min: null, grant_max: 6000, eligibility: { applicant_countries: ['PL'], applicant_categories: ['informal', 'association'], informal: 'direct' } })
    expect(engineVerdict(matchLive(o, p, FX, TODAY))).toBe('eligible')
  })
})

describe('każdy z 27 krajów', () => {
  for (const c of Object.keys(ORG_CONFIG)) it(`${c}: nabór krajowy własnego kraju dostępny; nabór krajowy innego kraju – niedostępny z jasnym powodem; program UE – kraj spełniony`, () => {
    const form = ORG_CONFIG[c].legalForms.find((f) => f.category === 'association') ?? ORG_CONFIG[c].legalForms[0]
    const p = org({ country: c, legalForm: form.id, orgType: form.orgType, budgetCurrency: 'EUR' })
    const other = c === 'DE' ? 'FR' : 'DE'
    const base = { applicant_categories: [form.category], informal: 'no' as const }
    expect(engineVerdict(matchLive(opp({ country: c, eligibility: { ...base, applicant_countries: [c] } }), p, FX, TODAY))).not.toBe('ineligible')
    const foreign = matchLive(opp({ country: other, eligibility: { ...base, applicant_countries: [other] } }), p, FX, TODAY)
    expect(engineVerdict(foreign)).toBe('ineligible')
    expect(foreign.conditions.find((x) => x.id === 'kraj')!.detail).toMatch(/funder’s country does not decide|Kraj grantodawcy nie decyduje/)
    // nabór niemieckiej fundacji dla organizacji z całej UE – kraj grantodawcy ≠ kraje wnioskodawców
    expect(cond(opp({ country: other, eligibility: { ...base, applicant_countries: ['EU27'] } }), p, 'kraj')!.result).toBe('PASS')
  })
})

describe('testy metamorficzne', () => {
  const o = opp({ country: 'PL', eligibility: { applicant_countries: ['PL'], applicant_categories: ['foundation'], informal: 'no', min_org_age_years: 2 } })
  it('zmiana tylko kraju zmienia warunek kraju, nie zmienia oceny tematycznej', () => {
    const a = matchLive(o, org(), FX, TODAY), b = matchLive(o, org({ country: 'CZ', legalForm: 'cz_nadace' }), FX, TODAY)
    expect([a.conditions.find((c) => c.id === 'kraj')!.result, b.conditions.find((c) => c.id === 'kraj')!.result]).toEqual(['PASS', 'FAIL'])
    expect(a.thematic.score).toBe(b.thematic.score)
  })
  it('zmiana tylko formy prawnej zmienia uprawnienia, nie kraj', () => {
    const b = matchLive(o, org({ legalForm: 'pl_stowarzyszenie', orgType: 'stowarzyszenie' }), FX, TODAY)
    expect(b.conditions.find((c) => c.id === 'status_prawny')!.result).toBe('FAIL')
    expect(b.conditions.find((c) => c.id === 'kraj')!.result).toBe('PASS')
  })
  it('zmiana tylko misji zmienia ocenę tematyczną, nie warunki formalne', () => {
    const a = matchLive(o, org(), FX, TODAY)
    const b = matchLive(o, org({ areas: ['zdrowie'], mission: 'Mental health support.', projectTitle: 'Mental health', projectActivities: 'Counselling for teenagers with depression.' }), FX, TODAY)
    expect(b.thematic.score).toBeLessThan(a.thematic.score!)
    const formal = (m: typeof a) => m.conditions.filter((c) => c.dimension === 'formalny').map((c) => [c.id, c.result])
    expect(formal(b)).toEqual(formal(a))
  })
  it('wysoka trafność słów nigdy nie przykrywa niespełnionego warunku obowiązkowego', () => {
    const m = matchLive(opp({ eligibility: { applicant_countries: ['PL'], applicant_categories: ['local_authority'], informal: 'no' } }), org(), FX, TODAY)
    expect(m.recommendation).toBe('niedostepny'); expect(m.relevance).toBeNull()
  })
})

describe('fałszywe trafienia i odrzucenia (przykłady z planu audytu)', () => {
  it('polska firma komercyjna nie pasuje do naboru tylko dla niemieckich zarejestrowanych organizacji charytatywnych', () => {
    const m = matchLive(opp({ country: 'DE', eligibility: { applicant_countries: ['DE'], applicant_categories: ['association', 'foundation'], informal: 'no' } }), org({ legalForm: 'pl_company', orgType: 'inna' }), FX, TODAY)
    expect(m.conditions.filter((c) => c.result === 'FAIL').map((c) => c.id).sort()).toEqual(['kraj', 'status_prawny'])
  })
  it('nowa grupa nieformalna nie pasuje do naboru wymagającego 3 lat działalności i rejestracji', () => {
    const m = matchLive(opp({ eligibility: { applicant_countries: ['PL'], applicant_categories: ['association'], informal: 'no', min_org_age_years: 3, registration_required: true } }), org({ legalForm: 'pl_informal', orgType: 'grupa_nieformalna', registrationStatus: 'informal', foundedOn: undefined }), FX, TODAY)
    expect(engineVerdict(m)).toBe('ineligible')
  })
  it('organizacja środowiskowa nie dostaje dobrego dopasowania do naboru zdrowotnego tylko przez ogólne słowa', () => {
    const m = matchLive(opp({ call_name: 'SYNTH health call', themes: ['health'], source_metadata: { call_profile: { family: 'male_granty_lokalne', summary: 'SYNTHETIC. Health prevention and mental health services in local communities, sustainable and community-based.' } } }), org(), FX, TODAY)
    expect(['bardzo_dobry', 'polecany']).not.toContain(m.recommendation)
  })
  it('grupa nieformalna z patronem nie jest wykluczana, gdy regulamin dopuszcza patrona – także przy partnerstwie', () => {
    const m = matchLive(opp({ eligibility: { applicant_countries: ['PL'], applicant_categories: ['association', 'informal'], informal: 'via_sponsor', partnership: { min_partners: 2 } } }), org({ legalForm: 'pl_informal', orgType: 'grupa_nieformalna', registrationStatus: 'informal', fiscalSponsor: { name: 'SYNTH host', country: 'PL' } }), FX, TODAY)
    expect(engineVerdict(m)).not.toBe('ineligible')
  })
  it('organizacja spoza kraju lidera programu transgranicznego – uprawniona, gdy jej kraj jest na liście', () => {
    expect(cond(opp({ country: 'DE', eligibility: { applicant_countries: ['DE', 'PL'], applicant_categories: ['foundation'], informal: 'no', partnership: { min_countries: 2 } } }), org(), 'kraj')!.result).toBe('PASS')
  })
})

describe('przypadki brzegowe – bezpieczne niepowodzenie', () => {
  it('termin w przeszłości przy statusie OPEN → niedostępny (dane do odświeżenia)', () => {
    expect(cond(opp({ deadline: '2026-11-01T12:00:00Z' }), org(), 'termin_minal')!.result).toBe('FAIL')
  })
  it('nieobsługiwana waluta → kwota „do sprawdzenia”, nie odrzucenie i nie zgadywanie kursu', () => {
    expect(cond(opp({ currency: 'XYZ' }), org(), 'kwota')!.result).toBe('UNKNOWN')
  })
  it('brak kraju w profilu → kraj z wybranego regionu; brak kryteriów → „do sprawdzenia”, nie „uprawniony”', () => {
    setRegion({ country: 'AT', lang: 'en' })
    const m = matchLive(opp({ country: 'DE' }), org({ country: undefined, legalForm: undefined, orgType: 'stowarzyszenie' }), FX, TODAY)
    expect(m.conditions.find((c) => c.id === 'lokalizacja')!.result).toBe('UNKNOWN')
  })
  it('podobne kody krajów (SK/SI) nie są mylone', () => {
    expect(cond(opp({ country: 'SK', eligibility: { applicant_countries: ['SK'], applicant_categories: ['association'], informal: 'no' } }), org({ country: 'SI', legalForm: 'si_drustvo', orgType: 'stowarzyszenie' }), 'kraj')!.result).toBe('FAIL')
  })
  it('zdublowane nabory są usuwane', () => {
    const a = opp({ id: 'a' }), b = opp({ id: 'b' })
    expect(uniqueCalls([a, b])).toHaveLength(1)
  })
})

describe('wydajność', () => {
  it('1000+ naborów dopasowanych i uszeregowanych w rozsądnym czasie', () => {
    const r = rng(SEED)
    const grants = Array.from({ length: 6 }, () => makeGrants(r)).flat().map((g, i) => ({ ...g.opp, id: `opp_perf_${i}` }))
    expect(grants.length).toBeGreaterThan(1000)
    const t = performance.now()
    const ranked = rankMatches(grants.map((o) => ({ o, m: matchLive(o, org(), FX, TODAY) })))
    expect(ranked).toHaveLength(grants.length)
    expect(performance.now() - t).toBeLessThan(4000)
  })
})
