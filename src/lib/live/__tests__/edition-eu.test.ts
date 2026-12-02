/** Dopasowanie w edycji europejskiej: kraj organizacji, kwoty w EUR bez przeliczania po kursie NBP, uzasadnienia po angielsku. */
import { afterEach, describe, expect, it } from 'vitest'
import { matchLive } from '@/lib/live/matching'
import type { LiveOpportunity } from '@/lib/live/types'
import type { OrgProfile } from '@/types'
import { EMPTY_PROFILE } from '@/data/demoProfile'
import { setRegion } from '@/lib/edition'

const base = (p: Partial<LiveOpportunity> = {}): LiveOpportunity => ({
  id: 'opp_eu', programme_name: 'Erasmus+', call_name: 'Small-scale partnerships in youth 2027', call_reference: null, institution: 'JUGEND für Europa', country: 'DE', region: null, sector: null,
  themes: [], eligible_applicants: ['organizacje pozarządowe'], informal_groups: { mode: 'unknown', evidence: null },
  deadline: '2027-03-05T11:00:00.000Z', opening_date: null, grant_min: 30000, grant_max: 60000, currency: 'EUR', own_contribution: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [],
  max_duration: null, partnership: null, submission_method: null, application_form_url: null, official_source_url: 'https://www.jugendfuereuropa.de/x', documents: [],
  status: 'OPEN', verification_status: 'zweryfikowany', status_reason: 'Deadline from the official source.', conflicts: [], last_checked_at: '2026-12-01T12:00:00Z', field_evidence: {}, form_structure: null,
  created_at: '2026-12-01T12:00:00Z', updated_at: '2026-12-01T12:00:00Z',
  source_metadata: { call_profile: { family: 'edukacja_mlodziez', summary: 'Supports youth organisations and volunteering projects for young people in local communities across Europe.' } }, ...p,
})
const P = (x: Partial<OrgProfile> = {}): OrgProfile => ({ ...EMPTY_PROFILE, name: 'Jugendclub', orgType: 'stowarzyszenie', country: 'DE', areas: ['mlodziez'], fundingNeeded: 40000, city: 'Leipzig', projectTitle: 'Youth volunteering club', projectActivities: 'Volunteering workshops for young people in our neighbourhood.', ...x })
const cond = (o: LiveOpportunity, p: OrgProfile, id: string) => matchLive(o, p, null).conditions.find((c) => c.id === id)!

afterEach(() => setRegion({ country: 'PL', lang: 'pl' }))

describe('edycja europejska – dopasowanie', () => {
  it('Niemcy: potrzeba 40 000 EUR mieści się w 30–60 tys. EUR bez kursu NBP; uzasadnienie po angielsku', () => {
    setRegion({ country: 'DE', lang: 'en' })
    const k = cond(base(), P(), 'kwota')
    expect(k.result).toBe('PASS')
    expect(k.detail).toMatch(/is within the range/)
    expect(k.detail).not.toMatch(/NBP|zł/)
    expect(k.label).toBe('Requested amount')
  })
  it('w Polsce ta sama kwota (w zł) wymaga kursu EUR – bez kursu wynik nieznany', () => {
    setRegion({ country: 'PL', lang: 'pl' })
    expect(cond(base(), P({ country: undefined }), 'kwota').result).toBe('UNKNOWN')
  })
  it('nabór krajowy własnego kraju nie ogranicza obszaru; nabór z innego kraju – nie dotyczy „własnego kraju”', () => {
    setRegion({ country: 'DE', lang: 'en' })
    expect(cond(base(), P(), 'lokalizacja').result).toBe('PASS')
    expect(cond(base({ country: 'UE' }), P(), 'lokalizacja').detail).toMatch(/Germany is a member state/)
  })
  it('nabór kaskadowy dla wymienionych krajów sprawdza kraj organizacji (nie Polskę)', () => {
    setRegion({ country: 'IT', lang: 'en' })
    const o = base({ country: 'UE', source_metadata: { call_profile: { family: 'inne', summary: 'x', cascade: { project: 'CoPower', project_name: null, organizer: 'Oxfam Italia', budget_total: null, duration: null, countries: ['Włochy', 'Grecja'] } } } })
    expect(cond(o, P({ country: 'IT' }), 'lokalizacja').result).toBe('PASS')
    setRegion({ country: 'FR', lang: 'en' })
    const fr = cond(o, P({ country: 'FR' }), 'lokalizacja')
    expect(fr.result).toBe('FAIL')
    expect(fr.detail).toMatch(/open to organisations from: Italy, Greece\. Organisations from France are not listed/)
  })
  it('inna waluta krajowa (SEK): bez kursu EBC – wynik nieznany; z kursem – porównanie w EUR, oryginał zachowany', () => {
    setRegion({ country: 'SE', lang: 'en' })
    const o = base({ currency: 'SEK', grant_min: 50000, grant_max: 300000, country: 'SE' })
    const k = cond(o, P({ country: 'SE' }), 'kwota')
    expect(k.result).toBe('UNKNOWN')
    expect(k.detail).toMatch(/no ECB reference rate/)
    const fx = { base: 'EUR' as const, rates: { SEK: 11.5 }, date: '2026-12-01', source: 'kurs testowy (fikcyjny)' }
    const m = matchLive(o, P({ country: 'SE', fundingNeeded: 20000 }), fx)
    expect(m.conditions.find((c) => c.id === 'kwota')!.result).toBe('PASS')
    expect(m.financial).toMatchObject({ needCurrency: 'EUR', callCurrency: 'SEK', rateDate: '2026-12-01' })
    expect(o.grant_min).toBe(50000)
    expect(m.conditions.find((c) => c.id === 'kwota')!.detail).toMatch(/SEK.*the SEK amount applies/)
  })
})
