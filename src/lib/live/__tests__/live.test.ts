import { describe, expect, it } from 'vitest'
import type { LiveOpportunity } from '@/lib/live/types'
import { matchLive } from '@/lib/live/matching'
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

describe('TEST 7 – pracownia rowerowa: trafność, warunki formalne, braki', () => {
  it('wyjaśnia trafność, wskazuje FAIL kwoty (35 000 > 20 000) i nie pozwala trafności go „nadrobić”', () => {
    const m = matchLive(base({}), DEMO_PROFILE)
    expect(m.why.join(' ')).toMatch(/edukacja|dzieci/i)
    expect(m.conditions.find((c) => c.id === 'status_prawny')!.result).toBe('PASS')
    expect(m.conditions.find((c) => c.id === 'kwota')!.result).toBe('FAIL')
    expect(m.eligibility).toBe('FAIL')
    expect(m.summary).toMatch(/niespełniony warunek obowiązkowy/)
    expect(m.relevance).toBeGreaterThan(40)
    expect(m.informalPath).toBe('direct')
  })
  it('brak danych → UNKNOWN z listą braków; grupa nieformalna ≠ stowarzyszenie', () => {
    const m = matchLive(base({ grant_min: null, grant_max: null, informal_groups: { mode: 'unknown', evidence: null }, eligible_applicants: [] }), DEMO_PROFILE)
    expect(m.conditions.find((c) => c.id === 'status_prawny')!.result).toBe('UNKNOWN')
    expect(m.conditions.find((c) => c.id === 'kwota')!.result).toBe('UNKNOWN')
    expect(m.eligibility).toBe('UNKNOWN')
    expect(m.missing.join(' ')).toMatch(/grupy nieformalne/)
    const ngoOnly = matchLive(base({ informal_groups: { mode: 'registered_only', evidence: 'Grupy nieformalne nie mogą składać wniosków.' }, eligible_applicants: ['fundacje', 'stowarzyszenia'] }), DEMO_PROFILE)
    expect(ngoOnly.conditions.find((c) => c.id === 'status_prawny')!.result).toBe('FAIL')
    expect(matchLive(base({ informal_groups: { mode: 'registered_only', evidence: '' }, eligible_applicants: ['fundacje', 'stowarzyszenia'] }), { ...DEMO_PROFILE, orgType: 'stowarzyszenie' }).conditions.find((c) => c.id === 'status_prawny')!.result).toBe('PASS')
  })
  it('nabór zamknięty → FAIL „Nabór dostępny”', () => {
    expect(matchLive(base({ status: 'CLOSED' }), DEMO_PROFILE).conditions[0].result).toBe('FAIL')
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
