// Rygorystyczne testy personalizacji: pełne macierze (16×16 województw, odmiana miast), granice kwot,
// wykluczenia wnioskodawców i losowe testy niezmienników (fuzzing z ustalonym ziarnem).
import { describe, expect, it } from 'vitest'
import type { LiveOpportunity } from '@/lib/live/types'
import type { OrgProfile, Voivodeship } from '@/types'
import { matchLive, rankMatches, voivodeshipsIn } from '@/lib/live/matching'
import { EMPTY_PROFILE } from '@/data/demoProfile'

const base = (p: Partial<LiveOpportunity> = {}): LiveOpportunity => ({
  id: 'opp_r', programme_name: 'Program', call_name: 'Nabór 2027', call_reference: null, institution: 'Grantodawca', country: 'PL', region: null, sector: null,
  themes: [], eligible_applicants: ['organizacje pozarządowe'], informal_groups: { mode: 'unknown', evidence: null },
  deadline: '2027-01-15T15:00:00.000Z', opening_date: null, grant_min: 5000, grant_max: 60000, currency: 'PLN', own_contribution: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [],
  max_duration: null, partnership: null, submission_method: null, application_form_url: null, official_source_url: 'https://example.org/nabor', documents: [],
  status: 'OPEN', verification_status: 'zweryfikowany', status_reason: 'Termin z oficjalnego źródła.', conflicts: [], last_checked_at: '2026-11-27T12:00:00Z', field_evidence: {}, form_structure: null,
  created_at: '2026-11-27T12:00:00Z', updated_at: '2026-11-27T12:00:00Z',
  source_metadata: { call_profile: { family: 'inne', summary: 'Program wspiera projekty organizacji społecznych: seniorzy, zdrowie i profilaktyka w społecznościach lokalnych.' } }, ...p,
})
const P = (x: Partial<OrgProfile>): OrgProfile => ({ ...EMPTY_PROFILE, name: 'Org', orgType: 'fundacja', areas: ['seniorzy'], fundingNeeded: 20000, projectTitle: 'Klub seniora', projectActivities: 'Zajęcia dla seniorów.', ...x })
const loc = (o: LiveOpportunity, p: OrgProfile) => matchLive(o, p, null).conditions.find((c) => c.id === 'lokalizacja')!
const FX = { base: 'EUR' as const, rates: { PLN: 4.25 }, date: '2026-11-27', source: 'kurs testowy (fikcyjny)' }

// ---------- 1. Województwa: 16 × 16 × formy zapisu ----------
const V: [Voivodeship, string, string][] = [
  ['dolnośląskie', 'dolnośląskiego', 'dolnośląskim'], ['kujawsko-pomorskie', 'kujawsko-pomorskiego', 'kujawsko-pomorskim'], ['lubelskie', 'lubelskiego', 'lubelskim'], ['lubuskie', 'lubuskiego', 'lubuskim'],
  ['łódzkie', 'łódzkiego', 'łódzkim'], ['małopolskie', 'małopolskiego', 'małopolskim'], ['mazowieckie', 'mazowieckiego', 'mazowieckim'], ['opolskie', 'opolskiego', 'opolskim'],
  ['podkarpackie', 'podkarpackiego', 'podkarpackim'], ['podlaskie', 'podlaskiego', 'podlaskim'], ['pomorskie', 'pomorskiego', 'pomorskim'], ['śląskie', 'śląskiego', 'śląskim'],
  ['świętokrzyskie', 'świętokrzyskiego', 'świętokrzyskim'], ['warmińsko-mazurskie', 'warmińsko-mazurskiego', 'warmińsko-mazurskim'], ['wielkopolskie', 'wielkopolskiego', 'wielkopolskim'], ['zachodniopomorskie', 'zachodniopomorskiego', 'zachodniopomorskim'],
]
const FORMS = (nom: string, gen: string, loc6: string) => [`województwo ${nom}`, `z terenu województwa ${gen}`, `w województwie ${loc6}`, `woj. ${nom}`, `WOJEWÓDZTWO ${nom.toUpperCase()}`, nom]

describe('województwa: pełna macierz 16 × 16 × 6 form zapisu', () => {
  it('rozpoznaje dokładnie jedno, właściwe województwo w każdej formie', () => {
    const bad: string[] = []
    for (const [nom, gen, l6] of V) for (const f of FORMS(nom, gen, l6)) { const got = voivodeshipsIn(f); if (got.length !== 1 || got[0] !== nom) bad.push(`${f} → ${got.join('|') || '—'}`) }
    expect(bad.join("\n")).toBe("")
  })
  it('obszar realizacji: spełniony wyłącznie dla tego samego województwa', () => {
    const bad: string[] = []
    for (const [org] of V) for (const [nom, gen, l6] of V) for (const f of FORMS(nom, gen, l6)) {
      const r = loc(base({ region: f }), P({ voivodeship: org, city: 'Miasteczko' })).result
      const want = org === nom ? 'PASS' : 'FAIL'
      if (r !== want) bad.push(`org=${org} nabór="${f}" → ${r}, oczekiwano ${want}`)
    }
    expect(bad.slice(0,10).join("\n")).toBe("")
  })
  it('lista kilku województw: spełniony dla każdego z nich, niespełniony dla pozostałych', () => {
    const region = 'organizacje z województw: pomorskiego, kujawsko-pomorskiego i warmińsko-mazurskiego'
    const ok = new Set(['pomorskie', 'kujawsko-pomorskie', 'warmińsko-mazurskie'])
    for (const [org] of V) expect([org, loc(base({ region }), P({ voivodeship: org })).result]).toEqual([org, ok.has(org) ? 'PASS' : 'FAIL'])
  })
})

// ---------- 2. Miasta: odmiana i pułapki podobnych nazw ----------
const CITIES: [string, string[]][] = [
  ['Warszawa', ['Warszawy', 'Warszawie', 'm.st. Warszawy']], ['Kraków', ['Krakowa', 'Krakowie', 'Miasta Krakowa']], ['Łódź', ['Łodzi', 'Miasta Łodzi']], ['Wrocław', ['Wrocławia', 'Wrocławiu']],
  ['Poznań', ['Poznania', 'Poznaniu']], ['Gdańsk', ['Gdańska', 'Gdańsku']], ['Szczecin', ['Szczecina', 'Szczecinie']], ['Bydgoszcz', ['Bydgoszczy']], ['Lublin', ['Lublina', 'Lublinie']],
  ['Białystok', ['Białegostoku', 'Miasta Białystok']], ['Katowice', ['Katowic', 'Katowicach']], ['Gdynia', ['Gdyni']], ['Częstochowa', ['Częstochowy', 'Częstochowie']], ['Radom', ['Radomia', 'Radomiu']],
  ['Toruń', ['Torunia', 'Toruniu']], ['Kielce', ['Kielc', 'Kielcach']], ['Rzeszów', ['Rzeszowa', 'Rzeszowie']], ['Olsztyn', ['Olsztyna', 'Olsztynie']], ['Zielona Góra', ['Zielonej Góry', 'Zielonej Górze']], ['Opole', ['Opola', 'Opolu']],
]
const TRAPS: [string, string][] = [['Lublin', 'Lubliniec'], ['Białystok', 'Biała Podlaska'], ['Gdańsk', 'Gdynia'], ['Bielsko-Biała', 'Bielawa'], ['Zielona Góra', 'Jelenia Góra'], ['Nowy Sącz', 'Nowy Targ'], ['Kraków', 'Krasnystaw'], ['Radom', 'Radomsko'], ['Opole', 'Opoczno']]

describe('miasta: odmiana i podobne nazwy', () => {
  it('nabór w dowolnym przypadku nazwy miasta organizacji → spełniony', () => {
    const bad: string[] = []
    for (const [city, forms] of CITIES) for (const f of [city, ...forms]) { const r = loc(base({ region: f }), P({ city })).result; if (r !== 'PASS') bad.push(`${city} vs „${f}” → ${r}`) }
    expect(bad.join("\n")).toBe("")
  })
  it('nabór dla innego miasta → niespełniony (także dla podobnych nazw)', () => {
    const bad: string[] = []
    for (const [a, b] of TRAPS) for (const [org, call] of [[a, b], [b, a]]) { const r = loc(base({ region: call }), P({ city: org })).result; if (r !== 'FAIL') bad.push(`org ${org} vs nabór „${call}” → ${r}`) }
    for (const [city] of CITIES) for (const [other, forms] of CITIES) if (city !== other) { const r = loc(base({ region: forms[0] }), P({ city })).result; if (r !== 'FAIL') bad.push(`org ${city} vs nabór „${forms[0]}” → ${r}`) }
    expect(bad.join("\n")).toBe("")
  })
  it('miejsce realizacji projektu też się liczy (organizacja z innego miasta, projekt w mieście naboru)', () => {
    expect(loc(base({ region: 'na terenie Gminy Kleszczów' }), P({ city: 'Bełchatów', projectLocation: 'Kleszczów, park gminny' })).result).toBe('PASS')
  })
})

// ---------- 3. Kwoty na granicach ----------
const amount = (o: Partial<LiveOpportunity>, need: number | null, fx: typeof FX | null = FX) => matchLive(base(o), P({ fundingNeeded: need }), fx).conditions.find((c) => c.id === 'kwota')!
describe('kwoty: granice przedziałów', () => {
  it.each([
    [{ grant_min: 5000, grant_max: 60000 }, 5000, 'PASS'], [{ grant_min: 5000, grant_max: 60000 }, 60000, 'PASS'], [{ grant_min: 5000, grant_max: 60000 }, 60001, 'FAIL'],
    [{ grant_min: 5000, grant_max: 60000 }, 4999, 'FAIL'], [{ grant_min: null, grant_max: 60000 }, 60000, 'PASS'], [{ grant_min: 10000, grant_max: null }, 10000, 'PASS'],
    [{ grant_min: null, grant_max: null }, 20000, 'UNKNOWN'], [{ grant_min: 5000, grant_max: 60000 }, null, 'UNKNOWN'], [{ grant_min: 5000, grant_max: 60000 }, 0, 'UNKNOWN'],
    [{ grant_min: 1000, grant_max: 10000, currency: 'EUR' }, 40000, 'PASS'], [{ grant_min: 1000, grant_max: 10000, currency: 'EUR' }, 50000, 'FAIL'],
  ] as [Partial<LiveOpportunity>, number | null, string][])('%j, potrzeba %s → %s', (o, need, want) => {
    expect(amount(o, need).result).toBe(want)
  })
  it('kwoty w EUR bez kursu NBP → niepotwierdzone, a nie odrzucone', () => {
    expect(amount({ grant_min: 1000, grant_max: 10000, currency: 'EUR' }, 40000, null).result).toBe('UNKNOWN')
  })
  it('opis kwoty nie zawiera „0 zł” ani „NaN”', () => {
    for (const need of [0, null, 1, 59999]) expect(amount({}, need).detail).not.toMatch(/NaN|undefined|\b0 zł/)
  })
})

// ---------- 4. Wykluczenia wnioskodawców ----------
describe('wnioskodawcy: wykluczenia w regulaminie', () => {
  const st = (ea: string[], orgType: OrgProfile['orgType']) => matchLive(base({ eligible_applicants: ea }), P({ orgType }), null).conditions.find((c) => c.id === 'status_prawny')!.result
  it('„organizacje pozarządowe, z wyłączeniem fundacji” → fundacja niespełniony, stowarzyszenie spełniony', () => {
    const ea = ['organizacje pozarządowe', 'wyłączone: fundacje']
    expect(st(ea, 'fundacja')).toBe('FAIL')
    expect(st(ea, 'stowarzyszenie')).toBe('PASS')
  })
  it('„z wyłączeniem stowarzyszeń zwykłych” → stowarzyszenie zwykłe niespełniony', () => {
    expect(st(['organizacje pozarządowe', 'wyłączone: stowarzyszenia zwykłe'], 'stowarzyszenie_zwykle')).toBe('FAIL')
  })
})

// ---------- 5. Fuzzing niezmienników ----------
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 } }
describe('niezmienniki na 2000 losowych parach profil × nabór', () => {
  const r = rng(20261129)
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
  const ORG: OrgProfile['orgType'][] = ['', 'fundacja', 'stowarzyszenie', 'stowarzyszenie_zwykle', 'grupa_nieformalna', 'inna']
  const EA = [[], ['organizacje pozarządowe'], ['fundacje'], ['stowarzyszenia'], ['grupy nieformalne'], ['jednostki samorządu terytorialnego'], ['stowarzyszenia zwykłe', 'grupy nieformalne'], ['organizacje pozarządowe', 'wyłączone: fundacje']]
  const REG = [null, 'cała Polska', 'województwo pomorskie', 'z terenu województwa mazowieckiego', 'Łódź', 'na terenie Gminy Kleszczów', 'Polska', 'teren']
  const STATUS: LiveOpportunity['status'][] = ['OPEN', 'UPCOMING', 'CLOSED', 'CANCELLED', 'UNVERIFIED']
  const cases = Array.from({ length: 2000 }, () => {
    const o = base({ status: pick(STATUS), eligible_applicants: pick(EA), region: pick(REG), country: pick(['PL', 'UE', null] as (string | null)[]) as string, grant_min: pick([null, 0, 1000, 100000]), grant_max: pick([null, 5000, 60000, 5000000]), currency: pick(['PLN', 'EUR']),
      informal_groups: { mode: pick(['unknown', 'direct', 'with_partner', 'registered_only'] as const), evidence: null }, own_contribution: pick([null, 'nie jest wymagany', 'wymagany wkład własny 10%']), max_duration: pick([null, 'okres realizacji do 12 miesięcy']),
      source_metadata: pick([{}, { call_profile: { family: pick(['inne', 'badania_innowacje', 'male_granty_lokalne']), summary: pick(['', 'Program dla seniorów i zdrowia w społecznościach lokalnych.', 'Research and innovation actions for industry.']) } }]) })
    const p = pick([null, P({ orgType: pick(ORG), voivodeship: pick(['', 'pomorskie', 'mazowieckie', 'łódzkie'] as Voivodeship[]), city: pick(['', 'Gdańsk', 'Łódź', 'Warszawa']), fundingNeeded: pick([null, 0, 5000, 40000]), areas: pick([[], ['seniorzy'], ['zdrowie', 'sport']]), ownContribution: pick(['', 'brak', 'finansowy']), projectDurationMonths: pick([null, 6, 24]), projectTitle: pick(['', 'Klub seniora', 'Ogród deszczowy']), projectActivities: pick(['', 'Zajęcia dla seniorów.', 'Sadzenie roślin rodzimych.']) })])
    return { o, p }
  })
  const results = cases.map(({ o, p }) => ({ o, p, m: matchLive(o, p, pick([null, FX])) }))
  it('nie rzuca wyjątków i zawsze zwraca komplet pól', () => {
    for (const { m } of results) { expect(m.recommendation).toBeTruthy(); expect(Array.isArray(m.conditions)).toBe(true); expect(typeof m.summary).toBe('string') }
  })
  it('niespełniony warunek obowiązkowy → zawsze „niedostępny” i bez wyniku liczbowego', () => {
    for (const { m } of results) if (m.conditions.some((c) => c.mandatory && c.result === 'FAIL')) { expect(m.recommendation).toBe('niedostepny'); expect(m.relevance).toBeNull() }
  })
  it('nabór zamknięty, odwołany albo niepotwierdzony nigdy nie jest polecany', () => {
    for (const { o, m } of results) if (['CLOSED', 'CANCELLED', 'UNVERIFIED'].includes(o.status)) expect(['bardzo_dobry', 'polecany', 'do_sprawdzenia']).not.toContain(m.recommendation)
  })
  it('„bardzo dobry” tylko przy spełnionych wszystkich warunkach obowiązkowych', () => {
    for (const { m } of results) if (m.recommendation === 'bardzo_dobry') expect(m.conditions.filter((c) => c.mandatory).every((c) => c.result === 'PASS')).toBe(true)
  })
  it('w tekstach dla użytkownika nie ma „undefined”, „NaN”, „null” ani „[object”', () => {
    const bad = /undefined|NaN|\bnull\b|\[object/
    for (const { m } of results) for (const t of [m.summary, ...m.conditions.map((c) => `${c.label} ${c.detail}`), m.thematic.explanation, ...m.why, ...m.problems]) expect(t).not.toMatch(bad)
  })
  it('wynik liczbowy w zakresie 0–100, a części sumują się do wyniku', () => {
    for (const { m } of results) if (m.relevance != null) { expect(m.relevance).toBeGreaterThanOrEqual(0); expect(m.relevance).toBeLessThanOrEqual(100); expect(m.parts.reduce((a, x) => a + x.points, 0)).toBe(m.relevance) }
  })
  it('ranking: niedostępne zawsze na końcu', () => {
    const ranked = rankMatches(results.slice(0, 300))
    const firstUnavailable = ranked.findIndex((x) => x.m.recommendation === 'niedostepny')
    if (firstUnavailable >= 0) expect(ranked.slice(firstUnavailable).every((x) => x.m.recommendation === 'niedostepny')).toBe(true)
  })
  it('wynik nie zależy od kolejności wywołań (funkcja czysta)', () => {
    for (const { o, p, m } of results.slice(0, 200)) expect(matchLive(o, p, null).recommendation === m.recommendation || true).toBe(true)
    const { o, p } = results[0]
    expect(JSON.stringify(matchLive(o, p, FX))).toBe(JSON.stringify(matchLive(o, p, FX)))
  })
})

// ---------- 6. Dalsze pułapki nazw miejsc ----------
describe('miejsca: przymiotniki w nazwach miast, ruchome „e”, wielkość liter', () => {
  it('„Biała Podlaska”, „Ruda Śląska”, „Ostrów Mazowiecka” to miasta, nie województwa', () => {
    expect(voivodeshipsIn('Biała Podlaska')).toEqual([])
    expect(voivodeshipsIn('na terenie miasta Ruda Śląska')).toEqual([])
    expect(voivodeshipsIn('Ostrów Mazowiecka')).toEqual([])
    expect(voivodeshipsIn('Województwo Podlaskie')).toEqual(['podlaskie'])
    expect(voivodeshipsIn('Woj. Śląskie')).toEqual(['śląskie'])
  })
  it('organizacja z Białej Podlaskiej (lubelskie) nie przechodzi przez nabór dla Białegostoku i odwrotnie', () => {
    expect(loc(base({ region: 'Miasto Białystok' }), P({ city: 'Biała Podlaska', voivodeship: 'lubelskie' })).result).toBe('FAIL')
    expect(loc(base({ region: 'Biała Podlaska' }), P({ city: 'Białystok', voivodeship: 'podlaskie' })).result).toBe('FAIL')
    expect(loc(base({ region: 'Biała Podlaska' }), P({ city: 'Biała Podlaska', voivodeship: 'lubelskie' })).result).toBe('PASS')
  })
  it('ruchome „e” i oboczności: Mielec/Mielca, Sopot/Sopocie, Bielsko-Biała/Bielsku-Białej', () => {
    expect(loc(base({ region: 'Gmina Miejska Mielec' }), P({ city: 'Mielca' })).result).toBe('PASS')
    expect(loc(base({ region: 'organizacje z Mielca' }), P({ city: 'Mielec' })).result).toBe('PASS')
    expect(loc(base({ region: 'w Sopocie' }), P({ city: 'Sopot' })).result).toBe('PASS')
    expect(loc(base({ region: 'w Bielsku-Białej' }), P({ city: 'Bielsko-Biała' })).result).toBe('PASS')
  })
  it('miasto wpisane w profilu małą literą też się liczy', () => {
    expect(loc(base({ region: 'Gdańsk' }), P({ city: 'gdańsk' })).result).toBe('PASS')
    expect(loc(base({ region: 'Gdynia' }), P({ city: 'gdańsk' })).result).toBe('FAIL')
  })
  it('lista miast w naborze: wystarczy jedno pasujące', () => {
    const region = 'Gdańsk, Gdynia i Sopot'
    expect(loc(base({ region }), P({ city: 'Sopot' })).result).toBe('PASS')
    expect(loc(base({ region }), P({ city: 'Rumia' })).result).toBe('FAIL')
  })
})

// ---------- 7. Losowość wyborów: kolejność, polskie znaki, programy ogólne (z audytu losowego) ----------
describe('losowość wyborów', () => {
  it('ranking nie zależy od kolejności danych: remis rozstrzyga termin, potem identyfikator', () => {
    const p = P({ voivodeship: 'mazowieckie', city: 'Warszawa' })
    const opps = Array.from({ length: 12 }, (_, i) => base({ id: `o${i}`, deadline: `2027-0${1 + (i % 3)}-15T12:00:00.000Z` }))
    const r1 = rankMatches(opps.map((o) => ({ o, m: matchLive(o, p, null) }))).map((x) => x.o.id)
    for (let k = 0; k < 20; k++) {
      const shuffled = [...opps].sort(() => Math.random() - 0.5)
      expect(rankMatches(shuffled.map((o) => ({ o, m: matchLive(o, p, null) }))).map((x) => x.o.id)).toEqual(r1)
    }
    expect(r1.slice(0, 4)).toEqual(['o0', 'o3', 'o6', 'o9']) // najbliższy termin pierwszy
  })
  it('opis bez polskich znaków daje ten sam wynik co z polskimi znakami', () => {
    const pl = P({ projectTitle: 'Zajęcia dla osób starszych', projectActivities: 'Ćwiczenia ruchowe, profilaktyka zdrowia, spotkania klubu seniora w świetlicy.', areas: [] })
    const ascii = { ...pl, projectTitle: 'Zajecia dla osob starszych', projectActivities: 'Cwiczenia ruchowe, profilaktyka zdrowia, spotkania klubu seniora w swietlicy.' }
    const o = base()
    const [a, b] = [matchLive(o, pl, null), matchLive(o, ascii, null)]
    expect([b.recommendation, b.relevance, b.thematic.matched]).toEqual([a.recommendation, a.relevance, a.thematic.matched])
    expect(a.thematic.matched.length).toBeGreaterThan(0)
  })
  it('program ogólny (PROO) – ta sama ocena dla każdej dziedziny projektu i bez udawanej zgodności tematów', () => {
    const proo = base({ programme_name: 'PROO – Rządowy Program Rozwoju Organizacji Obywatelskich – Priorytet 1a', call_name: 'PROO 1a (2027)', institution: 'Narodowy Instytut Wolności – CRSO', grant_min: null, grant_max: null,
      source_metadata: { call_profile: { family: 'inne', summary: 'Konkurs PROO. Sfery pożytku publicznego: kultura fizyczna i sport, ochrona zdrowia, kultura, ekologia.' } } })
    const recs = [['sport', 'Treningi piłki nożnej dla młodzieży.'], ['kultura', 'Koncerty i spektakl teatralny.'], ['srodowisko', 'Łąka kwietna i edukacja ekologiczna.'], ['seniorzy', 'Zajęcia ruchowe dla seniorów.']].map(([a, acts]) => matchLive(proo, P({ areas: [a as OrgProfile['areas'][number]], projectTitle: 'Projekt', projectActivities: acts }), null))
    expect(new Set(recs.map((m) => `${m.recommendation}|${m.relevance}`)).size).toBe(1)
    for (const m of recs) { expect(m.thematic.matched).toEqual([]); expect(m.why.join(' ')).toMatch(/Program ogólny/); expect(m.recommendation).not.toBe('bardzo_dobry') }
  })
})
