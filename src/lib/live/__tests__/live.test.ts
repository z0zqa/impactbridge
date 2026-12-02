import { describe, expect, it } from 'vitest'
import type { LiveOpportunity } from '@/lib/live/types'
import { matchLive, rankMatches, NO_DATA } from '@/lib/live/matching'
import { liveToOpportunity } from '@/lib/live/adapter'
import { DEMO_PROFILE } from '@/data/demoProfile'
import { createDraft } from '@/lib/application'
import { matchForm, NO_FORM_MESSAGE } from '@/knowledge/formMatch'
import { getForm, allFields } from '@/forms'

const base = (p: Partial<LiveOpportunity>): LiveOpportunity => ({
  id: 'opp_00000000-0000-0000-0000-000000000001', programme_name: 'Mikrogranty dla dzieci', call_name: 'Nabór 2027', call_reference: null, institution: 'Fundacja Testowa', country: 'PL', region: null, sector: null,
  themes: ['edukacja', 'dzieci i młodzież', 'inicjatywy lokalne'], eligible_applicants: ['organizacje pozarządowe', 'grupy nieformalne'], informal_groups: { mode: 'direct', evidence: 'O dotację mogą ubiegać się organizacje pozarządowe oraz grupy nieformalne.' },
  deadline: '2027-01-15T15:00:00.000Z', opening_date: null, grant_min: 5000, grant_max: 20000, currency: 'PLN', own_contribution: 'nie jest wymagany', eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [],
  max_duration: null, partnership: null, submission_method: 'Wnioski należy złożyć poprzez generator wniosków.', application_form_url: null, official_source_url: 'https://example.org/nabor', documents: [],
  status: 'OPEN', verification_status: 'zweryfikowany', status_reason: 'Oficjalne źródło podaje termin.', conflicts: [], last_checked_at: '2026-11-27T12:00:00Z', field_evidence: { deadline: { quote: 'Termin składania wniosków: do 15 stycznia 2027 r.', url: 'https://example.org/nabor' } }, form_structure: null,
  created_at: '2026-11-27T12:00:00Z', updated_at: '2026-11-27T12:00:00Z', ...p,
})

const FX = { base: 'EUR' as const, rates: { PLN: 4.4673 }, date: '2026-11-27', source: 'kurs testowy (fikcyjny)' }
const BIKE = { ...DEMO_PROFILE, fundingNeeded: 35000 }

describe('4.0 TEST 1 – fałszywe dopasowanie (Cyfrowa Europa, cyberbezpieczeństwo)', () => {
  const cyber = base({ id: 'opp_cyber', programme_name: 'Cyfrowa Europa', call_name: 'Enhancing the NCC Network', call_reference: 'DIGITAL-ECCC-2027-DEPLOY-CYBER-11-NCC', institution: 'Komisja Europejska', country: 'UE',
    themes: ['Cybersecurity', 'Digital skills', 'education', 'community'], eligible_applicants: [], informal_groups: { mode: 'unknown', evidence: null }, grant_min: 1500000, grant_max: 5000000, currency: 'EUR',
    source_metadata: { call_profile: { family: 'badania_innowacje', action_types: 'DIGITAL Simple Grants', summary: 'Strengthening national coordination centres for cybersecurity, supporting the community of cybersecurity experts and education in cybersecurity skills.', project_min: 1500000, project_max: 5000000, requires_consortium: true } } })
  const m = matchLive(cyber, BIKE, FX)
  it('jest niedostępny: rodzaj projektu, skala (min. 1,5 mln EUR ≈ 6,7 mln zł) i status prawny', () => {
    expect(m.recommendation).toBe('niedostepny')
    expect(m.relevance).toBeNull()
    const failed = m.conditions.filter((c) => c.result === 'FAIL').map((c) => c.id)
    expect(failed).toEqual(expect.arrayContaining(['typ_projektu', 'kwota', 'status_prawny', 'konsorcjum']))
    expect(m.conditions.find((c) => c.id === 'kwota')!.detail).toMatch(/1\s?500\s?000\s?€ \(ok\. 6\s?700\s?950\s?zł\).*kursie referencyjnym EBC z 2026-11-27 \(1 EUR = 4\.4673 PLN\)/)
    expect(m.summary).toMatch(/^Nie dla tego projektu/)
  })
  it('w rankingu ląduje za małym grantem lokalnym', () => {
    const local = base({ id: 'opp_local', source_metadata: { call_profile: { family: 'male_granty_lokalne', summary: 'Mikrogranty dla inicjatyw lokalnych i sąsiedzkich: edukacja dzieci, wolontariat, ekologia.' } }, grant_max: 40000 })
    const ranked = rankMatches([{ o: cyber, m }, { o: local, m: matchLive(local, BIKE, FX) }])
    expect(ranked[0].o.id).toBe('opp_local')
    expect(['bardzo_dobry', 'polecany']).toContain(ranked[0].m.recommendation)
  })
})

describe('TEST 7 / 4.0 TEST 2 – pracownia rowerowa: trafność, warunki formalne, braki', () => {
  it('mały grant lokalny dla grup nieformalnych: polecany, wyjaśnienie i kwota', () => {
    const m = matchLive(base({ grant_max: 40000, source_metadata: { call_profile: { family: 'male_granty_lokalne', summary: 'Granty dla inicjatyw lokalnych i sąsiedzkich: edukacja dzieci, wolontariat, ekologia, naprawa i ponowne użycie.' } } }), BIKE, FX)
    expect(['bardzo_dobry', 'polecany']).toContain(m.recommendation)
    expect(m.relevance).toBeGreaterThan(60)
    expect(m.why.join(' ')).toMatch(/dzieci|lokaln/)
    expect(m.why.join(' ')).toMatch(/Grupy nieformalne mogą aplikować bezpośrednio/)
  })
  it('kwota przekracza maksimum → niedostępny, bez wyniku trafności', () => {
    const m = matchLive(base({}), BIKE)
    expect(m.conditions.find((c) => c.id === 'kwota')!.result).toBe('FAIL')
    expect(m.recommendation).toBe('niedostepny')
    expect(m.relevance).toBeNull()
  })
  it('brak danych → niepotwierdzone warunki z listą braków; grupa nieformalna ≠ stowarzyszenie', () => {
    const m = matchLive(base({ grant_min: null, grant_max: null, informal_groups: { mode: 'unknown', evidence: null }, eligible_applicants: [] }), BIKE)
    expect(m.conditions.find((c) => c.id === 'status_prawny')!.result).toBe('UNKNOWN')
    expect(m.eligibility).toBe('UNKNOWN')
    expect(m.missing.join(' ')).toMatch(/grupy nieformalne/)
    const ngoOnly = base({ informal_groups: { mode: 'registered_only', evidence: 'Grupy nieformalne nie mogą składać wniosków.' }, eligible_applicants: ['fundacje', 'stowarzyszenia'], grant_max: 40000 })
    expect(matchLive(ngoOnly, BIKE).conditions.find((c) => c.id === 'status_prawny')!.result).toBe('FAIL')
    expect(matchLive(ngoOnly, { ...BIKE, orgType: 'stowarzyszenie' }).conditions.find((c) => c.id === 'status_prawny')!.result).toBe('PASS')
  })
  it('brak opisu programu → komunikat o braku danych zamiast liczby', () => {
    const m = matchLive(base({ programme_name: 'P', call_name: 'X', themes: [], grant_max: 40000 }), BIKE)
    expect(m.relevance).toBeNull()
    expect(m.thematic.explanation).toBe(NO_DATA)
  })
  it('nabór zamknięty → warunek „Nabór dostępny” niespełniony', () => {
    expect(matchLive(base({ status: 'CLOSED' }), BIKE).conditions[0].result).toBe('FAIL')
  })
})

describe('TEST 8 – wniosek z prawdziwego naboru', () => {
  it('z oficjalnym formularzem: szablon z jego pól (bez niepowiązanego szablonu), status „potwierdzony”', () => {
    const o = liveToOpportunity(base({ id: 'opp_00000000-0000-0000-0000-000000000002', form_structure: { form_title: 'Wniosek o mikrogrant', language: 'pl', source_url: 'https://example.org/wniosek.pdf', source_title: 'Wzór wniosku', read_at: '2026-11-27T12:00:00Z', sections: [{ title: 'I. Projekt', fields: [{ label: 'Tytuł projektu', instruction: null, type: 'short', char_limit: 100, required: true, quote: 'Tytuł projektu' }, { label: 'Opis problemu i potrzeb', instruction: 'Opisz problem', type: 'long', char_limit: 1500, required: true, quote: 'Opis problemu i potrzeb' }, { label: 'Numer konta bankowego', instruction: null, type: 'short', char_limit: null, required: true, quote: 'Numer konta' }] }] } }))
    const d = createDraft(o, DEMO_PROFILE)
    expect(d.formId).toBe('live-form:opp_00000000-0000-0000-0000-000000000002')
    const m = matchForm(o, d)
    expect(m.status).toBe('potwierdzony')
    const fields = allFields(getForm(d.formId), o)
    expect(fields.map((f) => f.label)).toEqual(['Tytuł projektu', 'Opis problemu i potrzeb', 'Numer konta bankowego'])
    expect(fields[1].charLimit).toBe(1500)
    expect(fields[1].blocks).toEqual(['problem'])
    expect(fields[2].type).toBe('manual')
  })
  it('bez oficjalnego formularza: brak cichego szablonu – komunikat i wybór użytkownika', () => {
    const o = liveToOpportunity(base({ id: 'opp_00000000-0000-0000-0000-000000000003' }))
    const d = createDraft(o, DEMO_PROFILE)
    expect(d.formId).toBeUndefined()
    const m = matchForm(o, d)
    expect(m.status).toBe('brak')
    expect(m.reasons[0]).toBe(NO_FORM_MESSAGE)
    expect(matchForm(o, { ...d, formId: 'ib-ogolny' }).status).toBe('brak')
  })
})
