// AUDYT LOSOWY (opt-in): AUDIT_POOL=<plik JSON z prawdziwymi naborami> [AUDIT_SEED=…] [AUDIT_N=…] npx vitest run src/lib/live/__tests__/audit-random.test.ts
// Losowe, realistyczne profile organizacji × prawdziwe nabory. Sprawdza powtarzalność, niezależność od kolejności,
// niezmienniki metamorficzne (nazwa, wielkość liter, spacje, polskie znaki, miasto w tym samym województwie)
// i stronniczość (nabór polecany organizacjom z niezwiązanych dziedzin).
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import type { LiveOpportunity } from '@/lib/live/types'
import type { OrgProfile, Voivodeship } from '@/types'
import { matchLive, projectConcepts, rankMatches } from '@/lib/live/matching'
import { EMPTY_PROFILE } from '@/data/demoProfile'

const POOL = process.env.AUDIT_POOL
const SEED = Number(process.env.AUDIT_SEED ?? Date.now() % 1e9)
const N = Number(process.env.AUDIT_N ?? 400)
const FX = { base: 'EUR' as const, rates: { PLN: 4.25 }, date: '2026-11-27', source: 'kurs testowy (fikcyjny)' }

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }

const TOPICS = {
  seniorzy: { areas: ['seniorzy', 'zdrowie'], title: 'Aktywny senior', acts: 'Zajęcia ruchowe dla osób starszych, warsztaty profilaktyki zdrowia, spotkania klubu seniora.' },
  dzieci: { areas: ['dzieci', 'edukacja'], title: 'Świetlica pełna pomysłów', acts: 'Zajęcia edukacyjne i pomoc w nauce dla dzieci ze szkoły podstawowej, warsztaty kreatywne.' },
  srodowisko: { areas: ['srodowisko', 'edukacja'], title: 'Zielone podwórko', acts: 'Sadzenie roślin rodzimych, łąka kwietna, edukacja ekologiczna i ochrona bioróżnorodności w mieście.' },
  kultura: { areas: ['kultura'], title: 'Festiwal sąsiedzki', acts: 'Koncerty, spektakl teatralny i warsztaty artystyczne, ochrona lokalnego dziedzictwa kulturowego.' },
  sport: { areas: ['sport', 'mlodziez'], title: 'Liga podwórkowa', acts: 'Treningi piłki nożnej i turniej sportowy dla młodzieży, zajęcia rekreacyjne.' },
  niepelnosprawnosc: { areas: ['wlaczenie', 'zdrowie'], title: 'Razem bez barier', acts: 'Warsztaty i rehabilitacja dla osób z niepełnosprawnościami, asystencja osobista, integracja społeczna.' },
  mlodziez: { areas: ['mlodziez', 'edukacja'], title: 'Młodzi decydują', acts: 'Rada młodzieżowa, warsztaty edukacji obywatelskiej i wolontariat młodzieży.' },
  lokalne: { areas: ['spolecznosc'], title: 'Sąsiedzi razem', acts: 'Spotkania sąsiedzkie, wolontariat lokalny i inicjatywy mieszkańców osiedla.' },
} as const
type Topic = keyof typeof TOPICS
const PLACES: [string, Voivodeship][] = [['Warszawa', 'mazowieckie'], ['Radom', 'mazowieckie'], ['Kraków', 'małopolskie'], ['Nowy Sącz', 'małopolskie'], ['Gdańsk', 'pomorskie'], ['Słupsk', 'pomorskie'], ['Łódź', 'łódzkie'], ['Wrocław', 'dolnośląskie'], ['Poznań', 'wielkopolskie'], ['Lublin', 'lubelskie'], ['Białystok', 'podlaskie'], ['Rzeszów', 'podkarpackie'], ['Katowice', 'śląskie'], ['Olsztyn', 'warmińsko-mazurskie'], ['Szczecin', 'zachodniopomorskie'], ['Kielce', 'świętokrzyskie'], ['Opole', 'opolskie'], ['Toruń', 'kujawsko-pomorskie'], ['Zielona Góra', 'lubuskie']]
const ORG: OrgProfile['orgType'][] = ['fundacja', 'fundacja', 'stowarzyszenie', 'stowarzyszenie', 'stowarzyszenie_zwykle', 'grupa_nieformalna', 'inna', '']

function randomProfile(r: () => number, i: number): { p: OrgProfile; topic: Topic } {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(r() * xs.length)]
  const topic = pick(Object.keys(TOPICS) as Topic[])
  const t = TOPICS[topic]
  const [city, voiv] = pick(PLACES)
  const need = r() < 0.08 ? null : Math.round(Math.exp(Math.log(3000) + r() * (Math.log(500000) - Math.log(3000))) / 500) * 500
  return { topic, p: { ...EMPTY_PROFILE, name: `Organizacja ${i}`, orgType: pick(ORG), city: r() < 0.1 ? '' : city, voivodeship: r() < 0.1 ? '' : voiv,
    areas: [...t.areas], fundingNeeded: need, projectTitle: t.title, projectActivities: t.acts, projectLocation: r() < 0.15 ? 'Polska – działania ogólnopolskie' : '',
    projectDurationMonths: pick([null, 6, 12, 24]), ownContribution: pick(['', 'brak', 'finansowy', 'niefinansowy']) } }
}
const key = (m: ReturnType<typeof matchLive>) => `${m.recommendation}|${m.relevance}|${m.conditions.map((c) => `${c.id}:${c.result}`).join(',')}`
const strip = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L')

describe.skipIf(!POOL)('audyt losowy: losowe profile × prawdziwe nabory', () => {
  const pool: LiveOpportunity[] = POOL ? JSON.parse(fs.readFileSync(POOL, 'utf8')) : []
  const r = rng(SEED)
  const profiles = Array.from({ length: N }, (_, i) => randomProfile(r, i))
  const findings: Record<string, string[]> = {}
  const note = (k: string, s: string) => { (findings[k] ??= []).length < 6 && findings[k].push(s); (findings[`#${k}`] ??= []).push('') }

  it(`ziarno ${SEED}: ${N} profili × ${pool.length} naborów`, () => {
    const recCount: Record<string, Record<string, number>> = {}
    const strongFor: Record<string, Set<Topic>> = {}
    const generalRec: Record<string, Set<string>> = {}
    for (const { p, topic } of profiles) {
      const res = pool.map((o) => ({ o, m: matchLive(o, p, FX) }))
      // 1. powtarzalność
      for (const { o, m } of res.slice(0, 15)) if (key(matchLive(o, p, FX)) !== key(m)) note('niedeterministyczny wynik', `${o.call_name} dla ${p.name}`)
      // 2. niezależność od kolejności wejścia
      const ranked = rankMatches(res).map((x) => x.o.id)
      const shuffled = [...res].sort(() => r() - 0.5)
      const ranked2 = rankMatches(shuffled).map((x) => x.o.id)
      if (ranked.join() !== ranked2.join()) note('ranking zależy od kolejności wejścia', `${p.name} (${topic}): pierwsza różnica na pozycji ${ranked.findIndex((id, i) => id !== ranked2[i])}`)
      // 3. metamorfika
      const variants: [string, OrgProfile][] = [
        ['inna nazwa organizacji', { ...p, name: 'Zupełnie Inna Nazwa' }],
        ['WIELKIE LITERY w opisie', { ...p, projectTitle: p.projectTitle.toUpperCase(), projectActivities: p.projectActivities.toUpperCase() }],
        ['dodatkowe spacje i nowe linie', { ...p, projectActivities: `  ${p.projectActivities.replace(/ /g, '  ').replace(/, /g, ',\n')}  ` }],
        ['opis bez polskich znaków', { ...p, projectTitle: strip(p.projectTitle), projectActivities: strip(p.projectActivities) }],
      ]
      const same = PLACES.find(([c, v]) => v === p.voivodeship && c !== p.city)
      if (same && p.city) variants.push(['inne miasto w tym samym województwie', { ...p, city: same[0] }])
      for (const [label, q] of variants) for (const { o, m } of res) {
        if (label.startsWith('inne miasto') && o.region && !/wojew|cał|polsk/i.test(o.region)) continue // nabór miejski – zmiana miasta może zmienić wynik
        const m2 = matchLive(o, q, FX)
        if (m2.recommendation !== m.recommendation || m2.relevance !== m.relevance) note(`zmiana wyniku: ${label}`, `${(o.call_name ?? '').slice(0, 50)} – ${m.recommendation}/${m.relevance} → ${m2.recommendation}/${m2.relevance} (${topic})`)
      }
      // 4. sensowność rekomendacji
      const pc = new Set(projectConcepts(p).map((c) => c.id))
      for (const { o, m } of res) {
        recCount[o.id] ??= {}; recCount[o.id][m.recommendation] = (recCount[o.id][m.recommendation] ?? 0) + 1
        if (m.recommendation === 'bardzo_dobry' || m.recommendation === 'polecany') {
          if (!/niezależnie od tematu/.test(m.thematic.explanation)) (strongFor[o.id] ??= new Set()).add(topic)
          const general = /niezależnie od tematu/.test(m.thematic.explanation)
          if (general) (generalRec[o.id] ??= new Set()).add(`${p.orgType}:${m.recommendation}`)
          else if (!m.thematic.matched.length) note('polecany bez wspólnego tematu', `${o.call_name} dla ${topic}`)
          if (m.conditions.some((c) => c.mandatory && c.result === 'FAIL')) note('polecany mimo niespełnionego warunku', `${o.call_name}`)
          if (['CLOSED', 'CANCELLED', 'UNVERIFIED'].includes(o.status)) note('polecany zamknięty/niepotwierdzony', `${o.call_name} [${o.status}]`)
        }
        if (!pc.size) continue
      }
    }
    // 5. stronniczość: nabór polecany organizacjom z bardzo wielu różnych dziedzin
    const broad = Object.entries(strongFor).filter(([, s]) => s.size >= 6).map(([id, s]) => `${pool.find((o) => o.id === id)?.call_name} → ${[...s].join(', ')}`)
    // 6. programy ogólne (PROO, NOWEFIO): ta sama forma prawna → ta sama rekomendacja, niezależnie od tematu projektu
    for (const { p, topic } of profiles) for (const o of pool) {
      const m = matchLive(o, p, FX)
      if (!/niezależnie od tematu/.test(m.thematic.explanation) || m.recommendation === 'niedostepny') continue
      const twin = matchLive(o, { ...p, areas: ['kultura'], projectTitle: 'Festiwal', projectActivities: 'Koncerty i spektakl teatralny.' }, FX)
      if (twin.recommendation !== m.recommendation) note('program ogólny ocenia temat projektu', `${o.call_name}: ${topic} ${m.recommendation} ≠ kultura ${twin.recommendation}`)
    }
    // raport
    const dist: Record<string, number> = {}
    for (const c of Object.values(recCount)) for (const [k, v] of Object.entries(c)) dist[k] = (dist[k] ?? 0) + v
    console.log(`\nZIARNO ${SEED} · ${N} profili × ${pool.length} naborów = ${N * pool.length} ocen`)
    console.log('Rozkład rekomendacji:', JSON.stringify(dist))
    console.log('Nabory polecane w ≥6 z 8 dziedzin:', broad.length ? `\n  ${broad.join('\n  ')}` : 'brak')
    for (const [k, v] of Object.entries(findings)) if (!k.startsWith('#')) console.log(`\n✗ ${k} (${findings[`#${k}`].length}×)\n  ${v.join('\n  ')}`)
    // twarde niezmienniki
    expect(findings['niedeterministyczny wynik']).toBeUndefined()
    expect(findings['polecany mimo niespełnionego warunku']).toBeUndefined()
    expect(findings['polecany zamknięty/niepotwierdzony']).toBeUndefined()
    expect(findings['zmiana wyniku: inna nazwa organizacji']).toBeUndefined()
    expect(findings['zmiana wyniku: WIELKIE LITERY w opisie']).toBeUndefined()
    expect(findings['zmiana wyniku: dodatkowe spacje i nowe linie']).toBeUndefined()
    expect(findings['zmiana wyniku: opis bez polskich znaków']).toBeUndefined()
    expect(findings['ranking zależy od kolejności wejścia']).toBeUndefined()
    expect(findings['polecany bez wspólnego tematu']).toBeUndefined()
    expect(findings['program ogólny ocenia temat projektu']).toBeUndefined()
    expect(broad).toEqual([])
  })
})
