import { describe, expect, it } from 'vitest'
import type { Funder } from '@/lib/live/types'
import type { OrgProfile } from '@/types'
import { assistantCalls, effectiveProfile, rankFunders, similarFunders, themesForAreas } from '@/lib/live/personalize'
import { matchLive } from '@/lib/live/matching'
import { EMPTY_PROFILE } from '@/data/demoProfile'

const F = (id: string, x: Partial<Funder>): Funder => ({ id, name: id, type: 'prywatna', url: 'https://example.org', region: null, themes: [], tags: [], applicants: null, note: null, tracked: false, verified: null, ...x })
const FUNDERS = [
  F('Zdrowie Senior', { themes: ['seniorzy', 'zdrowie'], type: 'korporacyjna' }),
  F('Kultura', { themes: ['kultura'] }),
  F('Pomorska Fundacja', { themes: ['lokalne'], region: 'pomorskie', type: 'samorzadowa' }),
  F('Mazowiecki Fundusz', { themes: ['seniorzy'], region: 'mazowieckie' }),
  F('Ogólny', { themes: ['edukacja', 'lokalne'], type: 'publiczna' }),
]
const P = (x: Partial<OrgProfile>): OrgProfile => ({ ...EMPTY_PROFILE, name: 'Org', ...x })

describe('katalog grantodawców: ranking według profilu', () => {
  it('najpierw grantodawcy z tematami profilu; regionalni z innego województwa ukryci', () => {
    const r = rankFunders([...FUNDERS], themesForAreas(['seniorzy', 'zdrowie']), 'mazowieckie').map((f) => f.id)
    // grantodawca z województwa profilu z pasującym tematem (mniejsza konkurencja) → przed ogólnopolskim
    expect(r.slice(0, 2)).toEqual(['Mazowiecki Fundusz', 'Zdrowie Senior'])
    expect(r).not.toContain('Pomorska Fundacja')
  })
  it('bez profilu i województwa: wszyscy, porządek typów, potem alfabet', () => {
    expect(rankFunders([...FUNDERS], new Set(), '').map((f) => f.id)).toEqual(['Zdrowie Senior', 'Kultura', 'Mazowiecki Fundusz', 'Ogólny', 'Pomorska Fundacja'])
  })
  it('„społeczność lokalna” w profilu mapuje się na temat „lokalne”, nieznane obszary są pomijane', () => {
    expect([...themesForAreas(['spolecznosc', 'nieznany'])]).toEqual(['lokalne'])
  })
  it('nie mutuje wejściowej tablicy', () => {
    const input = [...FUNDERS]
    rankFunders(input, themesForAreas(['kultura']), '')
    expect(input.map((f) => f.id)).toEqual(FUNDERS.map((f) => f.id))
  })
})

describe('podobni grantodawcy', () => {
  it('wymaga wspólnego tematu; regionalni tylko z województwa profilu', () => {
    expect(similarFunders(FUNDERS, ['seniorzy'], 'pomorskie').map((f) => f.id)).toEqual(['Zdrowie Senior'])
    expect(similarFunders(FUNDERS, ['seniorzy'], 'mazowieckie').map((f) => f.id)).toEqual(['Mazowiecki Fundusz', 'Zdrowie Senior'])
    expect(similarFunders(FUNDERS, [], 'mazowieckie')).toEqual([])
    expect(similarFunders(FUNDERS, ['sport'], null)).toEqual([])
  })
})

describe('profil efektywny (filtry wyszukiwarki)', () => {
  const base = { id: 'x', programme_name: 'P', call_name: 'N', call_reference: null, institution: 'I', country: 'PL', region: 'województwo pomorskie', sector: null, themes: [], eligible_applicants: ['stowarzyszenia'], informal_groups: { mode: 'unknown' as const, evidence: null }, deadline: '2027-01-15T15:00:00.000Z', opening_date: null, grant_min: 1000, grant_max: 50000, currency: 'PLN', own_contribution: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [], max_duration: null, partnership: null, submission_method: null, application_form_url: null, official_source_url: 'https://example.org', documents: [], status: 'OPEN' as const, verification_status: 'zweryfikowany', status_reason: '', conflicts: [], last_checked_at: '', field_evidence: {}, form_structure: null, created_at: '', updated_at: '', source_metadata: {} }
  it('bez profilu i bez filtrów → brak profilu', () => expect(effectiveProfile(null, {})).toBeNull())
  it('filtr formy prawnej działa także bez zapisanego profilu', () => {
    const who = effectiveProfile(null, { applicant: 'stowarzyszenie' })
    expect(who?.orgType).toBe('stowarzyszenie')
    expect(matchLive(base, who, null).conditions.find((c) => c.id === 'status_prawny')?.result).toBe('PASS')
  })
  it('filtr formy prawnej nadpisuje profil (fundacja sprawdza nabór „jako stowarzyszenie”)', () => {
    const p = P({ orgType: 'fundacja', voivodeship: 'pomorskie' })
    expect(matchLive(base, p, null).conditions.find((c) => c.id === 'status_prawny')?.result).toBe('FAIL')
    expect(matchLive(base, effectiveProfile(p, { applicant: 'stowarzyszenie' }), null).conditions.find((c) => c.id === 'status_prawny')?.result).toBe('PASS')
  })
  it('zmiana województwa w filtrze zeruje miasto z profilu (miasto z innego regionu nie blokuje naboru)', () => {
    const p = P({ orgType: 'stowarzyszenie', voivodeship: 'mazowieckie', city: 'Warszawa', projectLocation: 'Warszawa, Mokotów' })
    const who = effectiveProfile(p, { voivodeship: 'pomorskie' })!
    expect([who.voivodeship, who.city, who.projectLocation]).toEqual(['pomorskie', '', ''])
    expect(matchLive({ ...base, region: 'Gdańsk' }, who, null).conditions.find((c) => c.id === 'lokalizacja')?.result).toBe('UNKNOWN')
    // to samo województwo co w profilu – miasto zostaje
    expect(effectiveProfile(p, { voivodeship: 'mazowieckie' })!.city).toBe('Warszawa')
  })
  it('nie mutuje profilu', () => {
    const p = P({ orgType: 'fundacja', voivodeship: 'mazowieckie', city: 'Warszawa' })
    effectiveProfile(p, { applicant: 'stowarzyszenie', voivodeship: 'pomorskie' })
    expect([p.orgType, p.voivodeship, p.city]).toEqual(['fundacja', 'mazowieckie', 'Warszawa'])
  })
})

describe('nabory w panelu asystenta', () => {
  const O = (id: string, x: Record<string, unknown> = {}) => ({ id, programme_name: id, call_name: id, call_reference: null, institution: 'I', country: 'PL', region: null, sector: null, themes: [], eligible_applicants: ['organizacje pozarządowe'], informal_groups: { mode: 'unknown' as const, evidence: null }, deadline: '2027-01-15T15:00:00.000Z', opening_date: null, grant_min: 1000, grant_max: 50000, currency: 'PLN', own_contribution: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [], max_duration: null, partnership: null, submission_method: null, application_form_url: null, official_source_url: 'https://example.org', documents: [], status: 'OPEN' as const, verification_status: 'zweryfikowany', status_reason: '', conflicts: [], last_checked_at: '', field_evidence: {}, form_structure: null, created_at: '', updated_at: '', source_metadata: { call_profile: { family: 'inne', summary: 'Program dla seniorów: ruch i profilaktyka zdrowia.' } }, ...x })
  const p = P({ orgType: 'fundacja', voivodeship: 'mazowieckie', city: 'Warszawa', areas: ['seniorzy', 'zdrowie'], fundingNeeded: 40000, projectTitle: 'Ruch dla seniorów' })
  it('zapisane na górze, potem dopasowane; nabory niedostępne dla organizacji pominięte', () => {
    const saved = [O('zapisany')]
    const open = [O('tylko-jst', { eligible_applicants: ['jednostki samorządu terytorialnego'] }), O('seniorzy'), O('zapisany')]
    expect(assistantCalls(saved, open, p).map((o) => o.id)).toEqual(['zapisany', 'seniorzy'])
  })
  it('bez profilu – kolejność z serwera, bez duplikatów', () => {
    expect(assistantCalls([O('a')], [O('b'), O('a'), O('c')], null).map((o) => o.id)).toEqual(['a', 'b', 'c'])
  })
})
