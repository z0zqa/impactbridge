/**
 * RYGORYSTYCZNY TEST NIEZMIENNOŚCI JĘZYKOWEJ
 * Ten sam profil, nabór, treść i budżet muszą dać IDENTYCZNE decyzje po polsku i po angielsku:
 * te same statusy, kody, wagi, liczby, liczba pozycji i pola obiektu – zmienia się wyłącznie tekst.
 * Do tego wyrocznia „bez polskiego w EN”: każde słowo z polskimi znakami (lub typowo polskie) w komunikatach EN
 * musi pochodzić z danych wejściowych (nazwy, cytaty, dane naboru), a nie z tekstu aplikacji.
 *
 * Przypadki: losowe (ziarno) profile × wszystkie nabory katalogu, demo i bazy wiedzy, różne stany treści i budżetu,
 * oraz syntetyczne nabory i organizacje z 27 krajów (dopasowanie „live”).
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { useFsKnowledge } from '@/knowledge/__tests__/kbsetup'
import { setRegion, type Lang } from '@/lib/edition'
import { OPPORTUNITIES, SENIOR_OPPORTUNITIES } from '@/data/opportunities'
import { KB_OPPORTUNITIES } from '@/knowledge/adapter'
import { DEMO_PROFILE, EMPTY_PROFILE } from '@/data/demoProfile'
import { SENIOR_BUDGET, SENIOR_PROFILE, seniorContent } from '@/data/demoSenior'
import { BEST_PRACTICES, formatRefs } from '@/data/bestPractices'
import { PUBLIC_BENEFIT_SPHERES } from '@/data/legal'
import { PROGRAMMES, getProgramme } from '@/knowledge/programmes'
import { matchOpportunity } from '@/lib/matching'
import { analyzeAward, validateBudget } from '@/lib/budget'
import { createDraft, emptyContent, runQualityCheck, withContent } from '@/lib/application'
import { reviewApplication, riskOf, topWeaknesses, indicativeRubric } from '@/lib/review'
import { evaluatePathways } from '@/lib/legal'
import { evaluateDraftPractices } from '@/lib/practices'
import { consistencyCheck, missingInfo, projectContext, weaknesses } from '@/lib/projectCheck'
import { allFields, fieldInfo, formProgress, evaluateRules, neededInfo } from '@/forms/compose'
import { APPLICATION_FORMS, FORM_TEMPLATES } from '@/forms/templates'
import { matchLive } from '@/lib/live/matching'
import { matchForm } from '@/knowledge/formMatch'
import { ORG_CONFIG } from '@/lib/org/config'
import { FX, TODAY, makeGrants, makeOrgs, rng } from '@/lib/live/__tests__/redteam/synthetic'
import type { BudgetLine, Opportunity, OrgProfile, ProjectContent } from '@/types'
import type { LiveOpportunity } from '@/lib/live/types'

beforeAll(() => useFsKnowledge())
afterEach(() => setRegion({ country: 'PL', lang: 'pl' }))

const SEED = Number(process.env.I18N_SEED ?? 20261202)
const r = rng(SEED)
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
const chance = (p: number) => r() < p

/** Wynik po odjęciu tekstu: zostają kody (bez spacji, małe litery), liczby, logiczne, struktura i długości tablic. */
const CODE = /^[a-z0-9_:./+-]*$/
function skeleton(x: unknown, key = ''): unknown {
  if (typeof x === 'string') return CODE.test(x) && !/^(source|text|label|title|detail|why|problem|requirement|recommendation|summary|note|question|hint|missing|matched|concepts)$/.test(key) ? x : '<text>'
  if (typeof x === 'number') return Number.isFinite(x) ? Math.round(x * 1000) / 1000 : String(x)
  if (Array.isArray(x)) return x.map((v) => skeleton(v, key))
  if (x && typeof x === 'object') return Object.fromEntries(Object.keys(x).sort().map((k) => [k, skeleton((x as Record<string, unknown>)[k], k)]))
  return x
}

/** Uruchamia f w danym języku (z czystym stanem regionu). */
function inLang<T>(lang: Lang, country: string, f: () => T): T { setRegion({ country, lang }); try { return f() } finally { setRegion({ country: 'PL', lang: 'pl' }) } }

// ---------- wyrocznia: brak polskiego tekstu aplikacji w wynikach EN ----------
const SKIP_KEYS = new Set(['source', 'sourceNote', 'quote', 'evidence', 'refs', 'id', 'key', 'block', 'sections', 'url', 'official_source_url'])
const STATIC_CORPUS = JSON.stringify([BEST_PRACTICES, BEST_PRACTICES.map((b) => formatRefs(b.refs)), PUBLIC_BENEFIT_SPHERES, PROGRAMMES, FORM_TEMPLATES, ORG_CONFIG])
/**
 * Wyrocznia: polskie słowo (polskie znaki albo typowe polskie słowo funkcyjne) w komunikacie EN jest w porządku tylko wtedy,
 * gdy pochodzi z danych: występuje w danych wejściowych RAZEM z sąsiednim słowem (dwuwyraz) – sam wyraz w korpusie nie wystarcza,
 * bo korpus (poradniki, formularze) zawiera prawie każde polskie słowo. Pojedyncze słowo bez polskich sąsiadów (np. nazwa
 * formy prawnej „fundación”, miasto „Łódź”) musi wystąpić w danych jako całe słowo.
 */
function englishLeaks(out: unknown, inputs: unknown[]): string[] {
  const corpus = norm(JSON.stringify(inputs)) + ' ' + staticCorpus()
  const leaks: string[] = []
  const visit = (x: unknown, key: string) => {
    if (SKIP_KEYS.has(key)) return
    if (typeof x === 'string') {
      const words = x.split(/[\s,;:()[\]„”"“‘’«»/·–—]+/).filter(Boolean)
      words.forEach((w0, i) => {
        const w = w0.replace(/[.!?]+$/, '')
        if (!(PL_WORD_1.test(w) || PL_STOP_1.test(w))) return
        const prev = words[i - 1]?.replace(/[.!?]+$/, ''), next = words[i + 1]?.replace(/[.!?]+$/, '')
        const plNeighbour = (v?: string) => !!v && PL_WORD_1.test(v)
        // dwuwyraz z danych; pojedyncze słowo z danych tylko wtedy, gdy obok nie stoi inne polskie słowo (wtedy musi pasować cały dwuwyraz)
        const ok = (!!prev && corpus.includes(norm(`${prev} ${w}`))) || (!!next && corpus.includes(norm(`${w} ${next}`))) || (corpus.includes(` ${norm(w)} `) && !plNeighbour(prev) && !plNeighbour(next))
        if (!ok) leaks.push(`${key}: „${w}” w „${x.slice(0, 120)}”`)
      })
      return
    }
    if (Array.isArray(x)) x.forEach((v) => visit(v, key))
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) visit(v, k)
  }
  visit(out, '')
  return Array.from(new Set(leaks))
}
let STATIC_NORM: string | null = null
const staticCorpus = () => (STATIC_NORM ??= norm(STATIC_CORPUS))
const norm = (t: string) => t.toLowerCase().replace(/\\n|\\"|[\s,;:()[\]„”"“‘’«»/·–—]+/g, ' ')
const PL_WORD_1 = /[ąęśćżźńłóĄĘŚĆŻŹŃŁÓ]/
const PL_STOP_1 = /^(nie|jest|oraz|lub|albo|dla|przez|czy|jako|tylko|brak|naboru|wniosku|wniosek|profilu|projektu|dotacji|organizacji|jeśli|aby|które|który|która|należy|uzupełnij|sprawdź|wymagany|wymagane|kwota|termin)$/i

// ---------- generator przypadków ----------
const ORG_TYPES = ['fundacja', 'stowarzyszenie', 'stowarzyszenie_zwykle', 'grupa_nieformalna', 'kgw', 'spoldzielnia_socjalna', 'jst', ''] as const
const AREAS = ['dzieci', 'mlodziez', 'seniorzy', 'kultura', 'sport', 'edukacja', 'srodowisko', 'wlaczenie', 'spolecznosc', 'zdrowie', 'mobilnosc'] as const
const VOIV = ['', 'mazowieckie', 'łódzkie', 'małopolskie', 'pomorskie', 'śląskie', 'wielkopolskie'] as const
const OWN = ['finansowy', 'niefinansowy', 'oba', 'brak', ''] as const

function randomProfile(): OrgProfile {
  const base = pick([DEMO_PROFILE, SENIOR_PROFILE, EMPTY_PROFILE])
  const p: OrgProfile = structuredClone(base)
  if (chance(0.7)) p.orgType = pick(ORG_TYPES) as OrgProfile['orgType']
  if (chance(0.6)) p.areas = AREAS.filter(() => chance(0.25)) as unknown as OrgProfile['areas']
  if (chance(0.5)) p.voivodeship = pick(VOIV) as OrgProfile['voivodeship']
  if (chance(0.6)) p.fundingNeeded = pick([null, 0, 4999, 10000, 15000, 40000, 100000, 250000, 1_000_000])
  if (chance(0.5)) p.projectBudget = pick([null, 0, 20000, 60000, 300000])
  if (chance(0.5)) p.projectDurationMonths = pick([null, 1, 3, 6, 12, 24, 40])
  if (chance(0.4)) p.projectStart = pick(['', '2027-01', '2027-06', '2029-01'])
  if (chance(0.4)) p.ownContribution = pick(OWN) as OrgProfile['ownContribution']
  if (chance(0.3)) p.city = pick(['', 'Warszawa', 'Gdańsk'])
  if (chance(0.3)) { p.members = pick([null, 0, 3, 40]); p.volunteers = pick([null, 0, 5]) }
  if (chance(0.2)) p.projectParticipants = pick([null, 10, 60])
  return p
}

function randomBudget(): BudgetLine[] {
  if (chance(0.15)) return []
  return SENIOR_BUDGET.filter(() => chance(0.8)).map((l, i) => ({
    ...l,
    id: `${l.id}-${i}`,
    qty: chance(0.1) ? null : l.qty,
    unitPrice: chance(0.1) ? 12.345 : chance(0.05) ? 20000 : l.unitPrice,
    justification: chance(0.2) ? '' : l.justification,
    priceSource: chance(0.2) ? '' : l.priceSource,
    activity: chance(0.15) ? '' : chance(0.1) ? 'Działanie spoza opisu' : l.activity,
    costType: chance(0.2) ? pick(['dotacja', 'wklad_finansowy', 'wklad_osobowy', 'wklad_rzeczowy', 'inne_zrodla'] as const) : l.costType,
    isEquipment: chance(0.15) || l.isEquipment,
  }))
}

function randomContent(p: OrgProfile): ProjectContent {
  const c = chance(0.2) ? emptyContent() : seniorContent(emptyContent())
  for (const id of Object.keys(c.blocks) as (keyof ProjectContent['blocks'])[]) {
    if (chance(0.15)) c.blocks[id] = { ...c.blocks[id], content: '' }
    else if (chance(0.1)) c.blocks[id] = { ...c.blocks[id], content: `${c.blocks[id].content}\n[UZUPEŁNIJ: liczba uczestników warsztatów]\n[DO WERYFIKACJI: termin]` }
  }
  c.budget = randomBudget()
  void p
  return c
}

const ALL_OPPS: Opportunity[] = [...OPPORTUNITIES, ...SENIOR_OPPORTUNITIES, ...KB_OPPORTUNITIES]
const N = Number(process.env.I18N_CASES ?? 300)

interface Case { p: OrgProfile; o: Opportunity; content: ProjectContent; formId: string }
const CASES: Case[] = Array.from({ length: N }, (_, i) => { const p = randomProfile(); return { p, o: ALL_OPPS[i % ALL_OPPS.length], content: randomContent(p), formId: pick(APPLICATION_FORMS).id } })

/** Wszystkie funkcje logiki aplikacji dla jednego przypadku – wynik w bieżącym języku. */
function evaluateAll({ p, o, content, formId }: Case) {
  const form = FORM_TEMPLATES.find((f) => f.id === formId)!
  const programme = getProgramme(o.programmeId)
  const d = withContent(createDraft(o, p), content)
  const ctx = { profile: p, content, opportunity: o }
  const review = reviewApplication(form, d, ctx)
  const pctx = projectContext(p, content, false)
  return {
    match: matchOpportunity(p, o),
    formMatch: [matchForm(o, d), matchForm(o, { ...d, formId }), matchForm(o, { ...d, formId, altFormAck: { formId } as never })],
    budget: validateBudget(content.budget, o, p, programme),
    award: content.budget.length ? analyzeAward(content.budget, content.budget.slice(1), 1000) : null,
    quality: runQualityCheck(d, o, p),
    review: review.findings.map((f) => ({ ...f, risk: riskOf(f) })),
    top: topWeaknesses(review.findings).map((x) => [x.kind, x.weight, x.f.dimension]),
    rubric: indicativeRubric(review.findings, review.programme),
    pathways: evaluatePathways(p),
    practices: evaluateDraftPractices(d, p, o),
    fields: allFields(form, o).map((f) => fieldInfo(f, d, ctx)),
    progress: formProgress(form, d, ctx),
    rules: evaluateRules(form, ctx, d),
    needed: neededInfo(form, ctx),
    project: pctx ? { consistency: consistencyCheck(pctx, content), weak: weaknesses(pctx, p) } : null,
    missing: missingInfo(p),
  }
}

/**
 * Treść pól formularza (text) i znaczniki [UZUPEŁNIJ] wstawione w tę treść należą do DOKUMENTU w języku formularza
 * (polskie wzory: PROO, NOWEFIO, oferta 2018) – nie są tekstem interfejsu, więc nie podlegają wyroczni EN.
 */
function withoutFormContent(out: ReturnType<typeof evaluateAll>) {
  return { ...out, fields: out.fields.map((f) => ({ ...f, text: '', missing: f.missing.filter((m) => !m.key.startsWith('pole-')) })) }
}

describe(`niezmienność językowa – ${N} losowych przypadków (ziarno ${SEED})`, () => {
  it('pokrycie: wszystkie nabory katalogu, demo i bazy wiedzy oraz wszystkie formularze wniosków', () => {
    expect(new Set(CASES.map((c) => c.o.id)).size).toBe(new Set(ALL_OPPS.map((o) => o.id)).size)
    expect(new Set(CASES.map((c) => c.formId)).size).toBe(APPLICATION_FORMS.length)
  })

  it('PL i EN: identyczne decyzje (statusy, kody, wagi, liczby, liczba pozycji) we wszystkich modułach', () => {
    const diffs: string[] = []
    for (const [i, c] of CASES.entries()) {
      const pl = skeleton(inLang('pl', 'PL', () => evaluateAll(c)))
      const en = skeleton(inLang('en', 'PL', () => evaluateAll(c)))
      for (const k of Object.keys(pl as object)) {
        const a = JSON.stringify((pl as Record<string, unknown>)[k]), b = JSON.stringify((en as Record<string, unknown>)[k])
        if (a !== b) diffs.push(`przypadek ${i} (${c.o.id}, ${c.formId}) moduł ${k}`)
      }
    }
    expect(diffs.slice(0, 20)).toEqual([])
  })

  it('EN: w komunikatach nie ma polskich słów spoza danych wejściowych', () => {
    const leaks = new Map<string, number>()
    for (const c of CASES) {
      const en = withoutFormContent(inLang('en', 'PL', () => evaluateAll(c)))
      for (const l of englishLeaks(en, [c.p, c.o, c.content, getProgramme(c.o.programmeId)])) leaks.set(l, (leaks.get(l) ?? 0) + 1)
    }
    expect([...leaks.keys()].slice(0, 30)).toEqual([])
  })

  it('różnicowo: komunikat identyczny w PL i EN z polskimi słowami musi być w całości wartością z danych (inaczej brak tłumaczenia)', () => {
    const PLISH = /[ąęśćżźńłóĄĘŚĆŻŹŃŁÓ]|\b(nie|jest|oraz|lub|albo|dla|przez|czy|jako|tylko|brak|naboru|wniosku|wniosek|profilu|projektu|organizacji|siedziby|adres)\b/i
    const bad = new Set<string>()
    for (const c of CASES) {
      const pl = withoutFormContent(inLang('pl', 'PL', () => evaluateAll(c)))
      const en = withoutFormContent(inLang('en', 'PL', () => evaluateAll(c)))
      const raw = JSON.stringify([c.p, c.o, c.content, getProgramme(c.o.programmeId)]) + STATIC_CORPUS
      const walk = (a: unknown, b: unknown, key: string) => {
        if (SKIP_KEYS.has(key)) return
        if (typeof a === 'string' && a === b) { if (PLISH.test(a) && !raw.includes(JSON.stringify(a).slice(1, -1))) bad.add(`${key}: ${a.slice(0, 120)}`); return }
        if (Array.isArray(a) && Array.isArray(b)) a.forEach((v, i) => walk(v, b[i], key))
        else if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of Object.keys(a)) walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], k)
      }
      walk(pl, en, '')
    }
    expect([...bad].slice(0, 30)).toEqual([])
  })

  it('PL: komunikaty nie zawierają angielskich zdań aplikacji (sprawdzenie w drugą stronę)', () => {
    const EN_STOP = /\b(the|your|should|must|cannot|please|check|missing|required)\b/i
    const bad = new Set<string>()
    for (const c of CASES.slice(0, 80)) {
      const pl = inLang('pl', 'PL', () => evaluateAll(c))
      const corpus = JSON.stringify([c.p, c.o, c.content, getProgramme(c.o.programmeId), BEST_PRACTICES, PROGRAMMES, FORM_TEMPLATES]).toLowerCase()
      const visit = (x: unknown, key: string) => {
        if (SKIP_KEYS.has(key)) return
        if (typeof x === 'string' && key !== 'status') {
          // angielskie słowo jest dozwolone, gdy pochodzi z danych (np. nazwy kryteriów Erasmus+ w oryginale): sprawdzamy jego otoczenie
          for (const m of x.matchAll(new RegExp(EN_STOP, 'gi'))) {
            const ctxWin = x.slice(m.index!, m.index! + 30).toLowerCase().split(/\s+/).slice(0, 2).map((w) => w.replace(/[^\p{L}]+$/u, '')).join(' ')
            if (!corpus.includes(ctxWin)) bad.add(`${key}: ${x.slice(0, 100)}`)
          }
        }
        else if (Array.isArray(x)) x.forEach((v) => visit(v, key))
        else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) visit(v, k)
      }
      visit(pl, '')
    }
    expect([...bad].slice(0, 20)).toEqual([])
  })

  it('wynik nie zależy od kolejności przełączania języka (brak stanu zapamiętanego w module)', () => {
    const c = CASES[7]
    const a = JSON.stringify(inLang('pl', 'PL', () => evaluateAll(c)))
    inLang('en', 'PL', () => evaluateAll(c))
    inLang('en', 'DE', () => evaluateAll(c))
    expect(JSON.stringify(inLang('pl', 'PL', () => evaluateAll(c)))).toBe(a)
  })
})

describe('niezmienność językowa – dopasowanie naborów „live” (27 krajów, syntetyczne organizacje i nabory)', () => {
  const rr = rng(SEED + 1)
  const orgs = makeOrgs(rr, 2)
  const grants = makeGrants(rr, 2)
  it(`${orgs.length} organizacji × ${grants.length} naborów: PL i EN dają ten sam wynik, warunki i punkty`, () => {
    const diffs: string[] = []
    const leaks = new Set<string>()
    let n = 0
    for (const o of orgs) for (const g of grants) {
      if ((n++ % 3) !== 0) continue // co trzecia para – i tak kilka tysięcy porównań
      const country = o.profile.country ?? 'PL'
      const pl = inLang('pl', country, () => matchLive(g.opp, o.profile, FX, TODAY))
      const en = inLang('en', country, () => matchLive(g.opp, o.profile, FX, TODAY))
      if (JSON.stringify(skeleton(pl)) !== JSON.stringify(skeleton(en))) diffs.push(`${o.key} × ${g.key}`)
      for (const l of englishLeaks(en, [o.profile, g.opp, g.rules])) leaks.add(l)
    }
    expect(n).toBeGreaterThan(1000)
    expect(diffs.slice(0, 20)).toEqual([])
    expect([...leaks].slice(0, 30)).toEqual([])
  })
})

/** Różnicowo: ten sam łańcuch w PL i EN z polskimi słowami musi w całości pochodzić z danych. */
const PLISH = /[ąęśćżźńłóĄĘŚĆŻŹŃŁÓ]|\b(nie|jest|oraz|lub|albo|dla|przez|czy|jako|tylko|brak|naboru|wniosku|wniosek|profilu|projektu|organizacji|siedziby|adres)\b/i
function untranslated(pl: unknown, en: unknown, inputs: unknown[]): string[] {
  const raw = JSON.stringify(inputs) + STATIC_CORPUS
  const bad: string[] = []
  const walk = (a: unknown, b: unknown, key: string) => {
    if (SKIP_KEYS.has(key)) return
    if (typeof a === 'string' && a === b) { if (PLISH.test(a) && !raw.includes(JSON.stringify(a).slice(1, -1))) bad.push(`${key}: ${a.slice(0, 120)}`); return }
    if (Array.isArray(a) && Array.isArray(b)) a.forEach((v, i) => walk(v, b[i], key))
    else if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of Object.keys(a)) walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], k)
  }
  walk(pl, en, '')
  return bad
}

describe('niezmienność językowa – siatka wariantów naborów „live” (Polska, UE, inne kraje)', () => {
  const live = (x: Partial<LiveOpportunity>): LiveOpportunity => ({
    id: 'opp_grid', programme_name: 'Program grantowy', call_name: 'Konkurs dla organizacji 2027', call_reference: null, institution: 'Fundacja Testowa', country: 'PL', region: null, sector: null,
    themes: [], eligible_applicants: ['organizacje pozarządowe'], informal_groups: { mode: 'unknown', evidence: null },
    deadline: '2027-03-05T11:00:00.000Z', opening_date: null, grant_min: 5000, grant_max: 50000, currency: 'PLN', own_contribution: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [],
    max_duration: null, partnership: null, submission_method: null, application_form_url: null, official_source_url: 'https://example.org/x', documents: [],
    status: 'OPEN', verification_status: 'zweryfikowany', status_reason: 'Termin z oficjalnego źródła.', conflicts: [], last_checked_at: '2026-12-01T12:00:00Z', field_evidence: {}, form_structure: null,
    created_at: '2026-12-01T12:00:00Z', updated_at: '2026-12-01T12:00:00Z',
    source_metadata: { call_profile: { family: 'spolecznosc', summary: 'Wsparcie lokalnych inicjatyw sąsiedzkich i aktywności mieszkańców.' } }, ...x,
  } as LiveOpportunity)
  const REGIONS = [null, 'cała Polska', 'ogólnopolski', 'mazowieckie', 'woj. łódzkie i mazowieckie', 'Europa Wschodnia', 'Gmina Testowo']
  const COUNTRIES_O = ['PL', 'UE', 'DE', null]
  const INFORMAL = ['unknown', 'direct', 'with_partner', 'not_eligible'] as const
  const MONEY: [number | null, number | null, string | null][] = [[5000, 50000, 'PLN'], [null, null, null], [30000, 60000, 'EUR'], [100000, 500000, 'SEK'], [null, 10000, 'PLN']]
  const DEADLINES = ['2027-03-05T11:00:00.000Z', '2026-11-01T11:00:00.000Z', null]
  const CASCADE = [undefined, { project: 'CERV', organizer: 'Fundacja X', countries: ['Polska', 'Czechy'] }, { project: 'CERV', countries: ['Niemcy'] }]
  const profiles: OrgProfile[] = [
    { ...DEMO_PROFILE },
    { ...SENIOR_PROFILE, voivodeship: 'łódzkie' as OrgProfile['voivodeship'] },
    { ...EMPTY_PROFILE, orgType: 'grupa_nieformalna', country: 'PL', city: 'Gdańsk', areas: ['spolecznosc'] as OrgProfile['areas'], fundingNeeded: 8000 },
    { ...EMPTY_PROFILE, name: 'Verein', orgType: 'stowarzyszenie', country: 'DE', areas: ['mlodziez'] as OrgProfile['areas'], fundingNeeded: 40000, city: 'Leipzig', projectTitle: 'Youth club' },
  ]
  it('wszystkie kombinacje: ten sam wynik PL/EN, brak polskich komunikatów aplikacji w EN', () => {
    const diffs: string[] = [], bad = new Set<string>()
    let n = 0
    for (const region of REGIONS) for (const country of COUNTRIES_O) for (const mode of INFORMAL) for (const [mn, mx, cur] of MONEY) for (const dl of DEADLINES) for (const cascade of CASCADE) {
      if (r() > 0.25) continue
      const o = live({ region, country, informal_groups: { mode, evidence: null }, grant_min: mn, grant_max: mx, currency: cur, deadline: dl, source_metadata: { call_profile: { family: 'spolecznosc', summary: 'Wsparcie lokalnych inicjatyw sąsiedzkich i aktywności mieszkańców.', ...(cascade ? { cascade } : {}) } } } as Partial<LiveOpportunity>)
      for (const p of profiles) {
        n++
        const c = p.country ?? 'PL'
        const pl = inLang('pl', c, () => matchLive(o, p, FX, TODAY)), en = inLang('en', c, () => matchLive(o, p, FX, TODAY))
        if (JSON.stringify(skeleton(pl)) !== JSON.stringify(skeleton(en))) diffs.push(`${region}|${country}|${mode}|${cur}|${dl}|${p.name}`)
        for (const b of untranslated(pl, en, [o, p])) bad.add(b)
        for (const l of englishLeaks(en, [o, p])) bad.add(l)
      }
    }
    expect(n).toBeGreaterThan(500)
    expect(diffs.slice(0, 10)).toEqual([])
    expect([...bad].slice(0, 30)).toEqual([])
  })
})
