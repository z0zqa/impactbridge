// Audyt z wyrocznią: losowe nabory i profile o ZNANEJ poprawnej odpowiedzi (kwota, forma prawna z wykluczeniami, obszar).
// Wyrocznia jest niezależną, prostą implementacją reguł z dokumentacji – każda rozbieżność z matchLive to błąd jednej ze stron.
import { describe, expect, it } from 'vitest'
import type { LiveOpportunity } from '@/lib/live/types'
import type { OrgProfile, Voivodeship } from '@/types'
import { matchLive } from '@/lib/live/matching'
import { EMPTY_PROFILE } from '@/data/demoProfile'

const SEED = Number(process.env.ORACLE_SEED ?? 20261130)
const N = Number(process.env.ORACLE_N ?? 6000)
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
const r = rng(SEED)
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]

const VOIV: [Voivodeship, string, string][] = [['dolnośląskie', 'dolnośląskiego', 'dolnośląskim'], ['kujawsko-pomorskie', 'kujawsko-pomorskiego', 'kujawsko-pomorskim'], ['lubelskie', 'lubelskiego', 'lubelskim'], ['lubuskie', 'lubuskiego', 'lubuskim'], ['łódzkie', 'łódzkiego', 'łódzkim'], ['małopolskie', 'małopolskiego', 'małopolskim'], ['mazowieckie', 'mazowieckiego', 'mazowieckim'], ['opolskie', 'opolskiego', 'opolskim'], ['podkarpackie', 'podkarpackiego', 'podkarpackim'], ['podlaskie', 'podlaskiego', 'podlaskim'], ['pomorskie', 'pomorskiego', 'pomorskim'], ['śląskie', 'śląskiego', 'śląskim'], ['świętokrzyskie', 'świętokrzyskiego', 'świętokrzyskim'], ['warmińsko-mazurskie', 'warmińsko-mazurskiego', 'warmińsko-mazurskim'], ['wielkopolskie', 'wielkopolskiego', 'wielkopolskim'], ['zachodniopomorskie', 'zachodniopomorskiego', 'zachodniopomorskim']]
const CITIES: [string, string[]][] = [['Warszawa', ['Warszawy', 'Warszawie']], ['Kraków', ['Krakowa', 'Krakowie']], ['Łódź', ['Łodzi']], ['Wrocław', ['Wrocławia', 'Wrocławiu']], ['Poznań', ['Poznania', 'Poznaniu']], ['Gdańsk', ['Gdańska', 'Gdańsku']], ['Gdynia', ['Gdyni']], ['Lublin', ['Lublina', 'Lublinie']], ['Lubliniec', ['Lublińca', 'Lublińcu']], ['Białystok', ['Białegostoku']], ['Biała Podlaska', ['Białej Podlaskiej']], ['Katowice', ['Katowic', 'Katowicach']], ['Radom', ['Radomia']], ['Radomsko', ['Radomska']], ['Toruń', ['Torunia', 'Toruniu']], ['Kielce', ['Kielc', 'Kielcach']], ['Rzeszów', ['Rzeszowa', 'Rzeszowie']], ['Opole', ['Opola', 'Opolu']], ['Zielona Góra', ['Zielonej Góry', 'Zielonej Górze']], ['Jelenia Góra', ['Jeleniej Góry', 'Jeleniej Górze']], ['Nowy Sącz', ['Nowego Sącza', 'Nowym Sączu']], ['Nowy Targ', ['Nowego Targu', 'Nowym Targu']], ['Sopot', ['Sopotu', 'Sopocie']], ['Mielec', ['Mielca', 'Mielcu']]]
const LABELS = ['organizacje pozarządowe', 'fundacje', 'stowarzyszenia', 'stowarzyszenia zwykłe', 'grupy nieformalne', 'jednostki samorządu terytorialnego', 'podmioty z art. 3 ust. 3', 'spółdzielnie socjalne']
const EXCLUDABLE: Record<string, string> = { fundacja: 'fundacje', stowarzyszenie: 'stowarzyszenia', stowarzyszenie_zwykle: 'stowarzyszenia zwykłe' }
const FX = { base: 'EUR' as const, rates: { PLN: 4.25 }, date: '2026-11-27', source: 'kurs testowy (fikcyjny)' }

type Region = { text: string | null; kind: 'none' | 'nation' | 'voiv' | 'city'; voiv?: Voivodeship; city?: string }
function randomRegion(): Region {
  const k = pick(['none', 'nation', 'voiv', 'voiv', 'city', 'city'] as const)
  if (k === 'none') return { text: null, kind: 'none' }
  if (k === 'nation') return { text: pick(['cała Polska', 'nabór ogólnopolski', 'z terenu całej Polski']), kind: 'nation' }
  if (k === 'voiv') { const [nom, gen, loc] = pick(VOIV); return { text: pick([`województwo ${nom}`, `z terenu województwa ${gen}`, `w województwie ${loc}`, `woj. ${nom}`]), kind: 'voiv', voiv: nom } }
  const [city, forms] = pick(CITIES)
  return { text: pick([city, ...forms.map((f) => `na terenie Miasta ${f}`), ...forms.map((f) => `dla mieszkańców ${f}`)]), kind: 'city', city }
}

/** Wyrocznia: oczekiwany wynik warunków według reguł (null = warunek nie jest tu sprawdzany). */
function oracle(o: { ea: string[]; excluded: string[]; region: Region; min: number | null; max: number | null; cur: 'PLN' | 'EUR'; fx: boolean }, p: { org: string; voiv: Voivodeship | ''; city: string; need: number | null }) {
  // kwota
  let kwota: string
  const k = o.cur === 'EUR' ? (o.fx ? 4.25 : null) : 1
  const need = p.need && p.need > 0 ? p.need : null
  if (need == null) kwota = 'UNKNOWN'
  else if (o.min == null && o.max == null) kwota = 'UNKNOWN'
  else if (k == null) kwota = 'UNKNOWN'
  else {
    const min = o.min == null ? null : o.min * k, max = o.max == null ? null : o.max * k
    if (min != null && need < min) kwota = 'FAIL'
    else if (min == null && max != null && max >= need * 50) kwota = 'UNKNOWN'
    else if (max != null && need > max) kwota = 'FAIL'
    else kwota = 'PASS'
  }
  // forma prawna (bez grup nieformalnych i formy „inna” – mają osobne, szersze reguły)
  let forma: string | null = null
  if (EXCLUDABLE[p.org]) {
    const all = [...o.ea, ...o.excluded.map((x) => `wyłączone: ${x}`)]
    const has = (l: string) => o.ea.includes(l)
    if (!all.length) forma = 'UNKNOWN'
    else if (o.excluded.includes(EXCLUDABLE[p.org])) forma = 'FAIL'
    else if (p.org === 'fundacja') forma = has('organizacje pozarządowe') || has('podmioty z art. 3 ust. 3') || has('fundacje') ? 'PASS' : 'FAIL'
    else if (p.org === 'stowarzyszenie') forma = has('organizacje pozarządowe') || has('podmioty z art. 3 ust. 3') || has('stowarzyszenia') ? 'PASS' : 'FAIL'
    else forma = has('stowarzyszenia zwykłe') || has('organizacje pozarządowe') ? 'PASS' : has('stowarzyszenia') ? 'UNKNOWN' : 'FAIL'
  }
  // obszar
  let obszar: string
  const R = o.region
  if (R.kind === 'none') obszar = 'PASS' // nabór krajowy (PL) bez ograniczenia obszaru
  else if (R.kind === 'nation') obszar = 'PASS'
  else if (R.kind === 'voiv') obszar = !p.voiv ? 'UNKNOWN' : p.voiv === R.voiv ? 'PASS' : 'FAIL'
  else obszar = !p.city ? 'UNKNOWN' : p.city === R.city ? 'PASS' : 'FAIL'
  return { kwota, forma, obszar }
}

const base = (x: Partial<LiveOpportunity>): LiveOpportunity => ({
  id: 'x', programme_name: 'Program Testowy', call_name: 'Nabór testowy 2027', call_reference: null, institution: 'Fundacja Testowa', country: 'PL', region: null, sector: null,
  themes: [], eligible_applicants: [], informal_groups: { mode: 'unknown', evidence: null }, deadline: '2027-03-01T12:00:00.000Z', opening_date: null, grant_min: null, grant_max: null, currency: 'PLN',
  own_contribution: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [], max_duration: null, partnership: null, submission_method: null, application_form_url: null,
  official_source_url: 'https://example.org', documents: [], status: 'OPEN', verification_status: 'zweryfikowany', status_reason: '', conflicts: [], last_checked_at: '', field_evidence: {}, form_structure: null,
  created_at: '', updated_at: '', source_metadata: { call_profile: { family: 'inne', summary: 'Program dla organizacji społecznych.' } }, ...x,
})

describe(`wyrocznia: ${N} losowych par nabór × profil (ziarno ${SEED})`, () => {
  it('kwota, forma prawna (z wykluczeniami) i obszar zgodne z regułami w 100% przypadków', () => {
    const bad: Record<string, string[]> = { kwota: [], forma: [], obszar: [] }
    for (let i = 0; i < N; i++) {
      const ea = LABELS.filter(() => r() < 0.25)
      const excluded = r() < 0.2 ? [pick(Object.values(EXCLUDABLE))] : []
      const region = randomRegion()
      const cur = r() < 0.2 ? 'EUR' : 'PLN'
      const min = r() < 0.3 ? null : pick([1000, 5000, 10000, 30000, 100000])
      const max = r() < 0.2 ? null : (min ?? 0) + pick([0, 5000, 20000, 60000, 500000, 2000000])
      const fx = r() < 0.7
      const [city] = pick(CITIES)
      const org = pick(['fundacja', 'stowarzyszenie', 'stowarzyszenie_zwykle'])
      const voiv = r() < 0.15 ? '' : pick(VOIV)[0]
      const pcity = r() < 0.15 ? '' : city
      const need = pick([null, 0, 999, 1000, 5000, 9999, 10000, 15000, 30000, 30001, 99999, 100000, 250000])
      const o = base({ eligible_applicants: [...ea, ...excluded.map((x) => `wyłączone: ${x}`)], region: region.text, grant_min: min, grant_max: max, currency: cur })
      const p: OrgProfile = { ...EMPTY_PROFILE, name: 'Org', orgType: org as OrgProfile['orgType'], voivodeship: voiv as Voivodeship, city: pcity, fundingNeeded: need, areas: ['spolecznosc'], projectTitle: 'Projekt sąsiedzki', projectActivities: 'Spotkania mieszkańców.' }
      const m = matchLive(o, p, fx ? FX : null)
      const got = (id: string) => m.conditions.find((c) => c.id === id)?.result ?? '—'
      const want = oracle({ ea, excluded, region, min, max, cur, fx }, { org, voiv: voiv as Voivodeship | '', city: pcity, need })
      const desc = `ea=[${ea.join('|')}] wył=[${excluded}] region="${region.text}" kwoty=${min}–${max} ${cur}${cur === 'EUR' ? (fx ? '+kurs' : ' bez kursu') : ''} | org=${org} woj=${voiv || '—'} miasto=${pcity || '—'} potrzeba=${need}`
      if (got('kwota') !== want.kwota) bad.kwota.push(`kwota ${got('kwota')}≠${want.kwota}: ${desc}`)
      if (want.forma && got('status_prawny') !== want.forma) bad.forma.push(`forma ${got('status_prawny')}≠${want.forma}: ${desc}`)
      if (got('lokalizacja') !== want.obszar) bad.obszar.push(`obszar ${got('lokalizacja')}≠${want.obszar}: ${desc}`)
    }
    for (const [k, v] of Object.entries(bad)) if (v.length) console.log(`\n✗ ${k}: ${v.length} rozbieżności\n  ${v.slice(0, 8).join('\n  ')}`)
    expect({ kwota: bad.kwota.length, forma: bad.forma.length, obszar: bad.obszar.length }).toEqual({ kwota: 0, forma: 0, obszar: 0 })
  })
})
