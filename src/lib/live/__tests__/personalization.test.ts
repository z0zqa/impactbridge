// Personalizacja dopasowania: różne organizacje × typowe nabory – oczekiwania osoby z organizacji (regresja audytu 29.11.2026).
import { describe, expect, it } from 'vitest'
import type { LiveOpportunity } from '@/lib/live/types'
import type { OrgProfile } from '@/types'
import { matchLive } from '@/lib/live/matching'
import { EMPTY_PROFILE } from '@/data/demoProfile'

const base = (p: Partial<LiveOpportunity>): LiveOpportunity => ({
  id: 'opp_x', programme_name: 'Program', call_name: 'Nabór 2027', call_reference: null, institution: 'Grantodawca', country: 'PL', region: null, sector: null,
  themes: [], eligible_applicants: ['organizacje pozarządowe'], informal_groups: { mode: 'unknown', evidence: null },
  deadline: '2027-01-15T15:00:00.000Z', opening_date: null, grant_min: 5000, grant_max: 60000, currency: 'PLN', own_contribution: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [],
  max_duration: null, partnership: null, submission_method: null, application_form_url: null, official_source_url: 'https://example.org/nabor', documents: [],
  status: 'OPEN', verification_status: 'zweryfikowany', status_reason: 'Termin z oficjalnego źródła.', conflicts: [], last_checked_at: '2026-11-27T12:00:00Z', field_evidence: {}, form_structure: null,
  created_at: '2026-11-27T12:00:00Z', updated_at: '2026-11-27T12:00:00Z',
  source_metadata: { call_profile: { family: 'inne', summary: 'Program wspiera projekty organizacji społecznych: seniorzy, zdrowie i profilaktyka, aktywność osób starszych w społecznościach lokalnych.' } }, ...p,
})
const P = (x: Partial<OrgProfile>): OrgProfile => ({ ...EMPTY_PROFILE, name: 'Org', ...x })

const SENIOR_WAW = P({ orgType: 'fundacja', city: 'Warszawa', voivodeship: 'mazowieckie', areas: ['seniorzy', 'zdrowie'], fundingNeeded: 40000, projectTitle: 'Zdrowy senior na Pradze', projectProblem: 'Seniorzy z Pragi są samotni i rzadko korzystają z profilaktyki zdrowotnej.', projectActivities: 'Spacery z kijkami, badania profilaktyczne, warsztaty o zdrowiu dla osób starszych.' })
const GROUP_GDA = P({ orgType: 'grupa_nieformalna', city: 'Gdańsk', voivodeship: 'pomorskie', areas: ['dzieci', 'sport'], fundingNeeded: 5000, projectTitle: 'Podwórkowa liga', projectActivities: 'Zajęcia sportowe dla dzieci na osiedlu.' })
const ZWYKLE_LDZ = P({ orgType: 'stowarzyszenie_zwykle', city: 'Łódź', voivodeship: 'łódzkie', areas: ['kultura'], fundingNeeded: 8000, projectTitle: 'Teatr na klatce', projectActivities: 'Spektakle teatralne dla mieszkańców kamienicy.' })
const INNA = P({ orgType: 'inna', city: 'Kraków', voivodeship: 'małopolskie', areas: ['seniorzy'], fundingNeeded: 20000, projectTitle: 'Klub seniora', projectActivities: 'Zajęcia dla seniorów.' })
const EMPTY_FUND = P({ orgType: 'fundacja', areas: ['seniorzy'], projectTitle: 'Seniorzy', projectActivities: 'Zajęcia dla seniorów i profilaktyka zdrowia.' })
const RICH = P({ orgType: 'stowarzyszenie', city: 'Poznań', voivodeship: 'wielkopolskie', areas: ['dzieci', 'srodowisko', 'edukacja', 'spolecznosc', 'kultura', 'sport'], fundingNeeded: 30000,
  projectTitle: 'Zielone podwórko', projectProblem: 'Na osiedlu brakuje zieleni, dzieci nie mają miejsca do zabawy, sąsiedzi się nie znają.', projectActivities: 'Ogród deszczowy, rośliny rodzime, warsztaty ekologiczne dla dzieci, festyn sąsiedzki, zajęcia sportowe, wolontariat mieszkańców.' })

type Case = { name: string; o: LiveOpportunity; p: OrgProfile; expect: (m: ReturnType<typeof matchLive>) => string | null }
const cond = (m: ReturnType<typeof matchLive>, id: string) => m.conditions.find((c) => c.id === id)
const CASES: Case[] = [
  { name: 'Nabór dla woj. kujawsko-pomorskiego vs fundacja z Mazowsza', p: SENIOR_WAW, o: base({ region: 'województwo kujawsko-pomorskie' }), expect: (m) => cond(m, 'lokalizacja')?.result === 'FAIL' ? null : `lokalizacja=${cond(m, 'lokalizacja')?.result}` },
  { name: 'Nabór dla woj. kujawsko-pomorskiego vs grupa z Pomorza (podciąg „pomorskie”)', p: GROUP_GDA, o: base({ region: 'kujawsko-pomorskie', eligible_applicants: ['grupy nieformalne'], informal_groups: { mode: 'direct', evidence: 'x' } }), expect: (m) => cond(m, 'lokalizacja')?.result === 'FAIL' ? null : `lokalizacja=${cond(m, 'lokalizacja')?.result} (podciąg)` },
  { name: 'Region w dopełniaczu „województwa mazowieckiego” vs Mazowsze', p: SENIOR_WAW, o: base({ region: 'organizacje z terenu województwa mazowieckiego' }), expect: (m) => cond(m, 'lokalizacja')?.result === 'PASS' ? null : `lokalizacja=${cond(m, 'lokalizacja')?.result} (odmiana)` },
  { name: 'Region „cała Polska”', p: SENIOR_WAW, o: base({ region: 'cała Polska' }), expect: (m) => cond(m, 'lokalizacja')?.result === 'PASS' ? null : `lokalizacja=${cond(m, 'lokalizacja')?.result} (ogólnopolski odrzucony)` },
  { name: 'Nabór miejski „Łódź” vs organizacja z Warszawy', p: SENIOR_WAW, o: base({ region: 'Łódź' }), expect: (m) => cond(m, 'lokalizacja')?.result === 'FAIL' || cond(m, 'lokalizacja')?.result === 'UNKNOWN' ? null : `lokalizacja=${cond(m, 'lokalizacja')?.result} (inne miasto przeszło)` },
  { name: 'Nabór miejski „Łódź” vs organizacja z Łodzi', p: ZWYKLE_LDZ, o: base({ region: 'Łódź', eligible_applicants: ['stowarzyszenia zwykłe'] }), expect: (m) => cond(m, 'lokalizacja')?.result === 'PASS' ? null : `lokalizacja=${cond(m, 'lokalizacja')?.result} (własne miasto odrzucone)` },
  { name: 'Nabór „mieszkańców Gdańska” vs grupa z Gdańska', p: GROUP_GDA, o: base({ region: 'Gdańska', eligible_applicants: ['grupy nieformalne'], informal_groups: { mode: 'direct', evidence: 'x' } }), expect: (m) => cond(m, 'lokalizacja')?.result === 'PASS' ? null : `lokalizacja=${cond(m, 'lokalizacja')?.result} (odmiana miasta)` },
  { name: 'Nabór regionalny, profil bez województwa', p: EMPTY_FUND, o: base({ region: 'województwo pomorskie' }), expect: (m) => cond(m, 'lokalizacja')?.result === 'UNKNOWN' ? null : `lokalizacja=${cond(m, 'lokalizacja')?.result} (brak województwa w profilu)` },
  { name: 'Tylko stowarzyszenia vs fundacja', p: SENIOR_WAW, o: base({ eligible_applicants: ['stowarzyszenia'] }), expect: (m) => cond(m, 'status_prawny')?.result === 'FAIL' ? null : `status=${cond(m, 'status_prawny')?.result}` },
  { name: 'Tylko fundacje vs stowarzyszenie zwykłe', p: ZWYKLE_LDZ, o: base({ eligible_applicants: ['fundacje'] }), expect: (m) => cond(m, 'status_prawny')?.result === 'FAIL' ? null : `status=${cond(m, 'status_prawny')?.result}` },
  { name: 'Organizacje pozarządowe vs „inna forma”', p: INNA, o: base({ eligible_applicants: ['organizacje pozarządowe'] }), expect: (m) => cond(m, 'status_prawny')?.result === 'UNKNOWN' ? null : `status=${cond(m, 'status_prawny')?.result} (inna forma nie musi być NGO)` },
  { name: 'Stowarzyszenia zwykłe wprost dopuszczone', p: ZWYKLE_LDZ, o: base({ eligible_applicants: ['stowarzyszenia zwykłe'] }), expect: (m) => cond(m, 'status_prawny')?.result === 'PASS' ? null : `status=${cond(m, 'status_prawny')?.result}` },
  { name: 'Program UE max 500 000 EUR bez minimum vs potrzeba 5 000 zł', p: GROUP_GDA, o: base({ country: 'UE', grant_min: null, grant_max: 500000, currency: 'EUR', eligible_applicants: [] }), expect: (m) => m.recommendation === 'niedostepny' || /skal/i.test(cond(m, 'kwota')?.detail ?? '') ? null : `kwota=${cond(m, 'kwota')?.result}: ${cond(m, 'kwota')?.detail}` },
  { name: 'Duży budżet lokalny max 2 mln zł, potrzeba 5 000 zł', p: GROUP_GDA, o: base({ grant_min: null, grant_max: 2000000, eligible_applicants: ['grupy nieformalne'], informal_groups: { mode: 'direct', evidence: 'x' } }), expect: (m) => /skal|duż/i.test(cond(m, 'kwota')?.detail ?? '') ? null : `kwota=${cond(m, 'kwota')?.result}: ${cond(m, 'kwota')?.detail}` },
  { name: 'Obszar „zdrowie” w profilu → temat zdrowia', p: P({ ...SENIOR_WAW, projectTitle: '', projectProblem: '', projectActivities: '', mission: '' }), o: base({}), expect: (m) => m.thematic.matched.some((x) => /zdrow/i.test(x)) ? null : `dopasowane tematy: ${m.thematic.matched.join(', ') || '—'} (zdrowie zignorowane)` },
  { name: 'Bogaty profil (wiele tematów) vs program środowiskowy', p: RICH, o: base({ source_metadata: { call_profile: { family: 'srodowisko', summary: 'Konkurs na projekty ochrony środowiska i klimatu: zieleń w mieście, retencja wody, edukacja ekologiczna mieszkańców.' } } }), expect: (m) => m.recommendation === 'polecany' || m.recommendation === 'bardzo_dobry' || m.recommendation === 'do_sprawdzenia' ? null : `rekomendacja=${m.recommendation}, tematyczny=${m.thematic.score} (bogaty opis obniża wynik)` },
  { name: 'Wkład własny finansowy wymagany, organizacja ma tylko niefinansowy', p: P({ ...SENIOR_WAW, ownContribution: 'niefinansowy' }), o: base({ own_contribution: 'wymagany wkład własny finansowy w wysokości 10%' }), expect: (m) => cond(m, 'wklad')?.result === 'FAIL' || cond(m, 'wklad')?.result === 'UNKNOWN' ? null : `wkład=${cond(m, 'wklad')?.result}` },
  { name: 'Wkład własny wymagany, organizacja: brak', p: P({ ...SENIOR_WAW, ownContribution: 'brak' }), o: base({ own_contribution: 'wymagany wkład własny w wysokości 10%' }), expect: (m) => cond(m, 'wklad')?.result === 'FAIL' ? null : `wkład=${cond(m, 'wklad')?.result}` },
]

describe('personalizacja dopasowania do profilu organizacji', () => {
  it.each(CASES.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    const m = matchLive({ ...c.o, id: `opp_${c.name.length}` }, c.p, { base: 'EUR' as const, rates: { PLN: 4.25 }, date: '2026-11-27', source: 'kurs testowy (fikcyjny)' })
    expect(c.expect(m)).toBeNull()
  })
})

describe('personalizacja: ogólne słowa, programy rozwoju organizacji, skala europejska', () => {
  const ECO = P({ orgType: 'stowarzyszenie', city: 'Poznań', voivodeship: 'wielkopolskie', areas: ['srodowisko', 'edukacja', 'spolecznosc'], fundingNeeded: 30000, projectTitle: 'Zielone podwórko', projectActivities: 'Ogród deszczowy, rośliny rodzime, warsztaty ekologiczne.' })
  it('program młodzieżowej sieci UE nie pasuje do ogrodu deszczowego przez ogólne słowa „lokalne, edukacja”', () => {
    const eyt = base({ country: 'UE', call_name: 'European Youth Together 2027', eligible_applicants: [], grant_min: null, grant_max: null, source_metadata: { call_profile: { family: 'edukacja_mlodziez', summary: 'Networks of youth organisations working on local grassroots participation and non-formal education across Europe.' } } })
    expect(matchLive(eyt, ECO, null).recommendation).toBe('slabe')
  })
  it('wydarzenie europejskie na dużą skalę jest niedostępne dla lokalnego projektu', () => {
    const big = base({ country: 'UE', call_name: 'Large scale not-for-profit European sport event', eligible_applicants: [], grant_min: null, grant_max: null })
    expect(matchLive(big, SENIOR_WAW, null).recommendation).toBe('niedostepny')
  })
})
