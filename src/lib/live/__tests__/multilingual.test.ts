/** Dopasowanie tematyczne: opis projektu i strona naboru w języku kraju organizacji (nie tylko PL/EN). */
import { afterEach, describe, expect, it } from 'vitest'
import { matchLive, projectConcepts } from '@/lib/live/matching'
import { setRegion } from '@/lib/edition'
import { EMPTY_PROFILE } from '@/data/demoProfile'
import type { OrgProfile } from '@/types'
import type { LiveOpportunity } from '@/lib/live/types'

afterEach(() => setRegion({ country: 'PL', lang: 'pl' }))
const P = (country: string, projectTitle: string, projectActivities = ''): OrgProfile => ({ ...EMPTY_PROFILE, name: 'Org', orgType: 'stowarzyszenie', country, projectTitle, projectActivities, fundingNeeded: 20000 })
const ids = (p: OrgProfile) => projectConcepts(p).map((c) => c.id)

describe('pojęcia projektu w językach UE', () => {
  it.each([
    ['FR', 'Accompagnement numérique des personnes âgées isolées', ['seniorzy', 'cyfrowe']],
    ['IT', 'Laboratori per giovani su cittadinanza attiva e volontariato', ['mlodziez', 'wolontariat', 'obywatelskie']],
    ['DE', 'Inklusive Sportangebote für Kinder mit Behinderung', ['dzieci', 'sport', 'wlaczenie']],
    ['ES', 'Huerto comunitario y educación ambiental', ['srodowisko', 'edukacja']],
    ['SE', 'Fritidsverksamhet för unga i förorten', ['mlodziez', 'lokalne']],
    ['CZ', 'Volnočasové aktivity pro děti a mládež v obci', ['dzieci', 'mlodziez', 'lokalne']],
    ['NL', 'Repair café en hergebruik in de buurt', ['obieg', 'lokalne']],
  ])('%s: %s', (country, title, want) => { for (const w of want) expect(ids(P(country, title))).toContain(w) })

  it('brak fałszywych pojęć w PL/EN (obecnie, medium, konstrukcja, deportation)', () => {
    expect(ids(P('PL', 'Obecnie konstrukcja budżetu, cykl spotkań'))).toEqual([])
    expect(ids(P('IE', 'Medium-sized deportation proceedings'))).toEqual([])
  })
})

describe('niemiecki nabór × niemiecki projekt', () => {
  const opp = (summary: string): LiveOpportunity => ({
    id: 'de1', programme_name: 'Förderprogramm', call_name: 'Förderaufruf 2027', call_reference: null, institution: 'Stiftung', country: 'DE', region: null, sector: null,
    themes: [], eligible_applicants: ['Vereine'], informal_groups: { mode: 'unknown', evidence: null }, deadline: '2027-03-05T11:00:00.000Z', opening_date: null,
    grant_min: 5000, grant_max: 30000, currency: 'EUR', own_contribution: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [],
    max_duration: null, partnership: null, submission_method: null, application_form_url: null, official_source_url: 'https://www.aktion-mensch.de/x', documents: [],
    status: 'OPEN', verification_status: 'zweryfikowany', status_reason: 'x', conflicts: [], last_checked_at: '2026-12-01T12:00:00Z', field_evidence: {}, form_structure: null,
    created_at: '2026-12-01T12:00:00Z', updated_at: '2026-12-01T12:00:00Z', source_metadata: { call_profile: { family: 'spolecznosc', summary } },
  } as unknown as LiveOpportunity)
  it('temat zgodny (Inklusion, Kinder) daje wyższe dopasowanie niż temat obcy (Umwelt)', () => {
    setRegion({ country: 'DE', lang: 'en' })
    const p = P('DE', 'Inklusive Sportangebote für Kinder mit Behinderung', 'Wöchentliche Sportgruppen für Kinder mit und ohne Behinderung')
    const fit = matchLive(opp('Förderung inklusiver Freizeit- und Sportangebote für Kinder und Jugendliche mit Behinderung.'), p, null, new Date('2026-12-02'))
    const off = matchLive(opp('Förderung von Umweltbildung und Klimaschutz in Schulen.'), p, null, new Date('2026-12-02'))
    expect(fit.thematic.matched.length).toBeGreaterThan(0)
    expect(fit.relevance ?? 0).toBeGreaterThan(off.relevance ?? 0)
  })
})

describe('forma prawna przy naborach zagranicznych – bez fałszywych odrzuceń', () => {
  const opp = (ea: string[], country = 'DE'): LiveOpportunity => ({
    id: 'x', programme_name: 'P', call_name: 'C 2027', country, themes: [], eligible_applicants: ea, informal_groups: { mode: 'unknown', evidence: null }, deadline: '2027-03-05T11:00:00.000Z',
    grant_min: 5000, grant_max: 30000, currency: 'EUR', status: 'OPEN', verification_status: 'zweryfikowany', conflicts: [], field_evidence: {}, eligibility_rules: [], documents: [], source_metadata: {},
  } as unknown as LiveOpportunity)
  const legal = (ea: string[], country: string) => { setRegion({ country, lang: 'en' }); return matchLive(opp(ea, country), { ...P(country, 'Sport'), country }, null, new Date('2026-12-02')).conditions.find((c) => c.id === 'status_prawny')!.result }
  it('nierozpoznany wpis (surowy tekst) → do sprawdzenia, nie odrzucenie', () => expect(legal(['Vereine'], 'DE')).toBe('UNKNOWN'))
  it('za granicą lista bez żadnej formy NGO (tylko szkoły, samorządy) → do sprawdzenia', () => expect(legal(['szkoły i placówki oświatowe', 'jednostki samorządu terytorialnego'], 'FR')).toBe('UNKNOWN'))
  it('za granicą lista z formami NGO, ale nie moją (tylko fundacje) → odrzucenie', () => expect(legal(['fundacje'], 'FR')).toBe('FAIL'))
  it('stowarzyszenia wśród uprawnionych → spełnione', () => expect(legal(['stowarzyszenia', 'szkoły i placówki oświatowe'], 'IT')).toBe('PASS'))
  it('w Polsce lista bez NGO pozostaje odrzuceniem (polska ekstrakcja jest pełna)', () => expect(legal(['szkoły i placówki oświatowe'], 'PL')).toBe('FAIL'))
  it('wykluczona forma → odrzucenie także za granicą', () => expect(legal(['organizacje pozarządowe', 'wyłączone: stowarzyszenia'], 'DE')).toBe('FAIL'))
})
