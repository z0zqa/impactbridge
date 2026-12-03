/** Brave Search: kraje UE bez filtra kraju w Brave (HTTP 422) – szukamy bez filtra zamiast tracić całe wyszukiwanie. */
import { describe, expect, it } from 'vitest'
import { createBraveProvider } from './providers/web.mjs'

const fake = (supported) => { const calls = []; return { calls, fetchImpl: async (u) => { calls.push(u); const c = new URL(u).searchParams.get('country'); return c === 'all' || supported.includes(c) ? { ok: true, status: 200, json: async () => ({ web: { results: [{ url: 'https://x.example/call', title: 't', description: 'd' }] } }) } : { ok: false, status: 422 } } } }

describe('Brave – kraj', () => {
  it('Czechy: bez filtra kraju (Brave go nie obsługuje), jedno zapytanie, wyniki są', async () => {
    const f = fake(['de']); const b = createBraveProvider({ apiKey: 'k', fetchImpl: f.fetchImpl })
    expect((await b.search('grant', { lang: 'en', country: 'CZ' })).length).toBe(1)
    expect(f.calls.map((u) => new URL(u).searchParams.get('country'))).toEqual(['all'])
  })
  it('Niemcy: filtr kraju zachowany', async () => {
    const f = fake(['de']); const b = createBraveProvider({ apiKey: 'k', fetchImpl: f.fetchImpl })
    await b.search('grant', { lang: 'en', country: 'DE' })
    expect(new URL(f.calls[0]).searchParams.get('country')).toBe('de')
  })
  it('422 dla kraju z listy (Brave zmienił obsługę) → ponowienie bez filtra', async () => {
    const f = fake([]); const b = createBraveProvider({ apiKey: 'k', fetchImpl: f.fetchImpl })
    expect((await b.search('grant', { lang: 'en', country: 'FR' })).length).toBe(1)
    expect(f.calls.map((u) => new URL(u).searchParams.get('country'))).toEqual(['fr', 'all'])
  })
})

import { countryOfUrl } from './service.mjs'
import { SOURCES } from './registry.mjs'
describe('kraj strony naboru spoza katalogu', () => {
  it.each([
    ['https://giovanisi.it/bando/x', 'DE', 'IT'],
    ['https://fundacion-biodiversidad.es/convocatoria', 'FR', 'ES'],
    ['https://fse.gouv.fr/les-appels-a-projets/x', null, 'FR'],
    ['https://www.lmr-nrw.de/aktuell/detail/x', 'PL', 'DE'],
    ['https://ec.europa.eu/info/funding-tenders/x', 'IT', 'EU'],
    ['https://youthworkshub.org/30959', 'CZ', 'CZ'],
    ['https://example.com/call', null, null],
    ['https://niw.gov.pl/nasze-programy/proo', 'DE', 'PL'],
  ])('%s (wyszukiwanie: %s) → %s', (url, fb, want) => expect(countryOfUrl(url, SOURCES, fb)).toBe(want))
})

import { looksLikeCall } from './service.mjs'
describe('wyniki wyszukiwarki, które nie są naborem dla organizacji', () => {
  it('domena spoza UE nie dostaje kraju wyszukiwania', () => {
    expect(countryOfUrl('https://www.reigate-banstead.gov.uk/info/x', SOURCES, 'MT')).toBe('GB')
    expect(countryOfUrl('https://www.admin.ch/x', SOURCES, 'DE')).toBe('CH')
  })
  const x = { deadline: '2027-01-01T00:00:00Z', opening_date: null, rows: [], documents: [] }
  it.each([
    '30 Fully Funded ESC Volunteering Opportunities in Czechia, France, Italy',
    '⏰ Last Call: 5 ESC Volunteering Opportunities in Europe',
    'Erasmus+ deadlines 2027: dates, 12:00 rule and planning',
    'Dutch Grants Overview - Explore our Funding Database',
    'Church Funding & Faith-Based Grants in Italy 2026: Complete Funding List',
  ])('odrzucone: %s', (title) => expect(looksLikeCall({ title, text: 'apply' }, x)).toBe(false))
  it.each([
    'Appel à projets 2026 : Socio sport, levier d’inclusion',
    'Bando 2026 Sport e socializzazione | Fondazione Carilucca',
    'Ausschreibung: Inklusionsscheck NRW',
  ])('przyjęte: %s', (title) => expect(looksLikeCall({ title, text: 'candidature' }, x)).toBe(true))
})
