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
