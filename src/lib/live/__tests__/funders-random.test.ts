// Losowy test katalogu grantodawców na prawdziwych 70 wpisach: ranking według profilu jest sensowny i stabilny.
import { describe, expect, it } from 'vitest'
// @ts-expect-error – moduł serwera w JS bez deklaracji typów
import { ALL_FUNDERS } from '../../../../server/live/funders.mjs'
import type { Funder } from '@/lib/live/types'
import { rankFunders, similarFunders, themesForAreas } from '@/lib/live/personalize'

const funders: Funder[] = (ALL_FUNDERS as Record<string, unknown>[]).filter((s) => s.url && s.type).map((s) => ({ id: String(s.id), name: String(s.name), type: String(s.type), url: String(s.url), region: (s.region as string) ?? null, themes: (s.themes as string[]) ?? [], tags: (s.tags as string[]) ?? [], applicants: null, note: null, tracked: false, verified: null }))
function rng(seed: number) { let x = seed >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296 } }
const AREAS = ['edukacja', 'srodowisko', 'wlaczenie', 'kultura', 'mlodziez', 'dzieci', 'zdrowie', 'spolecznosc', 'sport', 'seniorzy', 'mobilnosc']
const VOIV = ['', 'mazowieckie', 'pomorskie', 'śląskie', 'wielkopolskie', 'małopolskie', 'lubelskie', 'podlaskie']

describe('katalog grantodawców: 500 losowych profili', () => {
  const r = rng(20261129)
  const cases = Array.from({ length: 500 }, () => ({ areas: AREAS.filter(() => r() < 0.25), region: VOIV[Math.floor(r() * VOIV.length)] }))
  it('katalog ma ≥ 60 grantodawców z tematami', () => {
    expect(funders.length).toBeGreaterThanOrEqual(60)
    expect(funders.filter((f) => f.themes.length).length).toBeGreaterThan(50)
  })
  it('pierwszy w rankingu dzieli temat z profilem, jeśli taki grantodawca istnieje; regionalni z innych województw ukryci', () => {
    for (const c of cases) {
      const mine = themesForAreas(c.areas)
      const ranked = rankFunders([...funders], mine, c.region)
      if (c.region) expect(ranked.every((f) => !f.region || f.region === c.region)).toBe(true)
      const anyShared = ranked.some((f) => f.themes.some((t) => mine.has(t)))
      if (anyShared && !ranked[0].region) expect(ranked[0].themes.some((t) => mine.has(t))).toBe(true)
    }
  })
  it('ranking stabilny: ta sama kolejność niezależnie od kolejności wejścia', () => {
    for (const c of cases.slice(0, 50)) {
      const mine = themesForAreas(c.areas)
      const a = rankFunders([...funders], mine, c.region).map((f) => f.id)
      const b = rankFunders([...funders].reverse(), mine, c.region).map((f) => f.id)
      expect(b).toEqual(a)
    }
  })
  it('podobni grantodawcy zawsze mają wspólny temat i nie powtarzają się', () => {
    for (const c of cases) {
      const concepts = [...themesForAreas(c.areas)]
      const sim = similarFunders(funders, concepts, c.region)
      expect(new Set(sim.map((f) => f.id)).size).toBe(sim.length)
      for (const f of sim) expect(f.themes.some((t) => concepts.includes(t))).toBe(true)
    }
  })
  it('różne dziedziny dostają różne listy (brak jednego zestawu „dla wszystkich”)', () => {
    const tops = new Set(AREAS.map((a) => rankFunders([...funders], themesForAreas([a]), '').slice(0, 3).map((f) => f.id).join()))
    expect(tops.size).toBeGreaterThanOrEqual(7)
  })
})
