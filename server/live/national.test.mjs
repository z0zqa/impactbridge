/**
 * Edycja europejska: katalog krajowych źródeł, zakres źródeł dla kraju organizacji, zapytania i trasy API.
 */
import { describe, expect, it } from 'vitest'
import { SOURCES, sourcesForCountry, sourceForUrl, localized } from './registry.mjs'
import { NATIONAL_FUNDERS, NATIONAL_COUNTRIES, COUNTRY_SEARCH } from './national.mjs'
import { CONCEPT_LABELS, CONCEPT_LABELS_EN, interpret } from './queries.mjs'
import { EU_CODES } from './eu.mjs'
import { openDb } from './db.mjs'
import { createLiveService } from './service.mjs'
import { handleLive, integrationsStatus, regionOf } from './routes.mjs'

describe('katalog krajowy (26 państw UE poza Polską)', () => {
  it('każde państwo UE poza Polską ma co najmniej dwa źródła, w tym agencję Erasmus+/EKS', () => {
    const others = [...EU_CODES].filter((c) => c !== 'PL')
    expect(others).toHaveLength(26)
    for (const c of others) {
      const rows = NATIONAL_FUNDERS.filter((f) => f.country === c)
      expect(rows.length, c).toBeGreaterThanOrEqual(2)
      expect(rows.some((f) => f.type === 'ue'), c).toBe(true)
    }
    expect(NATIONAL_COUNTRIES).not.toContain('PL')
  })
  it('wpisy są kompletne: unikalne id, https, domena zgodna z adresem, znane tematy, teksty po angielsku, uczciwy status weryfikacji', () => {
    const ids = SOURCES.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const f of NATIONAL_FUNDERS) {
      expect(f.url, f.id).toMatch(/^https:\/\//)
      expect(sourceForUrl(f.url)?.id, f.id).toBe(f.id)
      for (const t of f.themes) expect(CONCEPT_LABELS[t], `${f.id}: ${t}`).toBeTruthy()
      expect(f.note).not.toMatch(/[ąćęłńśźż]/)
      // ręczny katalog: niesprawdzony (null); research: data sprawdzenia adresu (HTTP 200) albo null
      if (f.verified !== null) expect(f.verified).toMatchObject({ at: expect.stringMatching(/^20\d{2}-\d{2}-\d{2}$/), how: 'http' })
      expect(f.kind).toBe('search')
    }
    expect(Object.keys(CONCEPT_LABELS_EN).sort()).toEqual(Object.keys(CONCEPT_LABELS).sort())
    for (const c of EU_CODES) expect(COUNTRY_SEARCH[c], c).toBeTruthy()
  })
})

describe('źródła właściwe dla kraju organizacji', () => {
  it('Niemcy: źródła niemieckie i ogólnoeuropejskie, bez polskich i bez programów dla innych krajów (EOG, V4)', () => {
    const de = sourcesForCountry('DE').map((s) => s.id)
    expect(de).toEqual(expect.arrayContaining(['de-jfe', 'de-aktionmensch', 'ec-ft', 'z-ecf', 'interreg']))
    expect(de).not.toContain('niw'); expect(de).not.toContain('f-orlen'); expect(de).not.toContain('fr-fdf')
    expect(de).not.toContain('z-eea'); expect(de).not.toContain('z-ivf')
    expect(sourcesForCountry('DE').every((s) => s.country === 'DE' || s.country === 'EU')).toBe(true)
  })
  it('Portugalia ma Fundusze EOG, Czechy – Fundusz Wyszehradzki; Polska bez źródeł z innych krajów', () => {
    expect(sourcesForCountry('PT').map((s) => s.id)).toContain('z-eea')
    expect(sourcesForCountry('CZ').map((s) => s.id)).toContain('z-ivf')
    const pl = sourcesForCountry('PL')
    expect(pl.map((s) => s.id)).toEqual(expect.arrayContaining(['niw', 'ec-ft', 'z-eea', 'z-ivf']))
    // programy ogólnounijne obejmujące Polskę (np. Rada Nordycka, CBSS) są dozwolone – nie źródła krajowe innych państw
    expect(pl.some((s) => NATIONAL_FUNDERS.includes(s) && s.country !== 'EU')).toBe(false)
  })
  it('wersja angielska wpisów ogólnoeuropejskich', () => {
    const ec = SOURCES.find((s) => s.id === 'ec-ft')
    expect(localized(ec, 'en').name).toMatch(/^European Commission/)
    expect(localized(ec, 'pl').name).toMatch(/^Komisja Europejska/)
  })
})

describe('zapytania dla kraju', () => {
  it('opis po angielsku → pojęcia; zapytania krajowe po angielsku i w języku kraju', () => {
    const r = interpret({ text: 'Workshops for older people and volunteers in our neighbourhood', filters: { country: 'FR' } })
    expect(r.concepts.map((c) => c.id)).toEqual(expect.arrayContaining(['seniorzy', 'wolontariat', 'lokalne']))
    expect(r.queries.national.some((q) => /^France grants for NGOs/.test(q))).toBe(true)
    expect(r.queries.national.some((q) => /appel à projets associations/.test(q))).toBe(true)
    expect(interpret({ text: 'seniorzy', filters: {} }).queries.national).toEqual([])
  })
})

describe('wyszukiwanie w edycji europejskiej', () => {
  it('poza Polską: bez przeglądania polskich stron, zapytania krajowe, zawężenie do domen kraju i UE', async () => {
    const db = openDb(':memory:')
    const asked = []
    const fetched = []
    const fetcher = { get: async (url) => { fetched.push(url); return { url, text: '', links: [], status: 404 } } }
    const web = [{ id: 't', label: 'Wyszukiwarka testowa', connected: true, search: async (q, o) => { asked.push({ q, o }); return [] } }]
    const service = createLiveService({ db, fetcher, ec: null, web, ai: null, sources: SOURCES, now: () => new Date('2026-12-02T12:00:00Z'), aggregators: true })
    const out = await service.search({ query: 'youth exchange about climate', filters: { country: 'AT', budgetMs: 4000 }, userId: 'u' })
    expect(fetched.filter((u) => /niw\.gov\.pl|\.pl\//.test(u))).toEqual([])
    expect(asked.length).toBeGreaterThan(0)
    expect(asked.every(({ q }) => !/organizacje pozarządowe|nabór/.test(q))).toBe(true)
    expect(asked[0].o).toMatchObject({ lang: 'en', country: 'AT' })
    expect(asked[0].o.allowedDomains).toEqual(expect.arrayContaining(['erasmusplus.at', 'europa.eu']))
    expect(asked[0].o.allowedDomains.some((d) => d.endsWith('.pl'))).toBe(false)
    expect(out.interpretation.country).toBe('AT')
  })
  it('wyniki: rekordy z innych krajów nie mieszają się (nabór polski nie trafia do wyników dla Austrii)', async () => {
    const db = openDb(':memory:')
    db.upsertOpportunity({ dedupe_key: 'pl1', programme_name: 'PL', call_name: 'Polski nabór', official_source_url: 'https://niw.gov.pl/x', status: 'OPEN', verification_status: 'zweryfikowany', country: 'PL' })
    db.upsertOpportunity({ dedupe_key: 'eu1', programme_name: 'EU', call_name: 'EU call', official_source_url: 'https://ec.europa.eu/x', status: 'OPEN', verification_status: 'zweryfikowany', country: 'UE' })
    db.upsertOpportunity({ dedupe_key: 'at1', programme_name: 'AT', call_name: 'Austrian call', official_source_url: 'https://www.erasmusplus.at/x', status: 'OPEN', verification_status: 'zweryfikowany', country: 'AT' })
    const calls = []
    const ctx = { db, service: { withMeta: (x) => x }, ai: null, send: (_r, status, body) => calls.push({ status, body }), readBody: async () => ({}), status: () => integrationsStatus({ hasAi: false, model: 'x', web: [], ec: null, directEnabled: false }) }
    const get = async (headers) => { await handleLive({ method: 'GET', headers, socket: {} }, { setHeader() {} }, new URL('http://x/api/grants'), ctx); return calls.at(-1).body.results.map((r) => r.call_name).sort() }
    expect(await get({ 'x-ib-country': 'AT' })).toEqual(['Austrian call', 'EU call'])
    expect(await get({})).toEqual(['EU call', 'Polski nabór'])
  })
  it('katalog grantodawców dla kraju i języka z nagłówków; nagłówek spoza UE → Polska', async () => {
    const calls = []
    const ctx = { db: openDb(':memory:'), service: {}, ai: null, send: (_r, status, body) => calls.push({ status, body }), readBody: async () => ({}), status: () => ({}) }
    await handleLive({ method: 'GET', headers: { 'x-ib-country': 'ie', 'x-ib-lang': 'en' }, socket: {} }, { setHeader() {} }, new URL('http://x/api/funders'), ctx)
    const b = calls.at(-1).body
    expect(b.country).toBe('IE')
    expect(b.funders.map((f) => f.id)).toEqual(expect.arrayContaining(['ie-leargas', 'ie-pobal', 'ec-ft']))
    expect(b.funders.every((f) => f.country === 'IE' || f.country === 'EU')).toBe(true)
    expect(b.types.ue).toBe('EU programmes')
    expect(b.themes.seniorzy).toBe('older people')
    expect(regionOf({ headers: { 'x-ib-country': 'NO' } })).toEqual({ country: 'PL', lang: 'pl' })
  })
})
