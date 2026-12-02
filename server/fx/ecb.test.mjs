/** Dostawca kursów EBC: parser eurofxref, dni bez publikacji, pamięć podręczna, awarie. Dane w testach to fikcyjny plik w formacie EBC. */
import { describe, expect, it } from 'vitest'
import { createEcbProvider, parseEurofxref, pickRates } from './ecb.mjs'

const XML = `<?xml version="1.0" encoding="UTF-8"?><gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01" xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref"><gesmes:subject>Reference rates</gesmes:subject><Cube>
<Cube time='2026-11-27'><Cube currency='PLN' rate='4.2500'/><Cube currency='DKK' rate='7.4600'/><Cube currency='SEK' rate='11.500'/></Cube>
<Cube time='2026-11-26'><Cube currency='PLN' rate='4.2600'/><Cube currency='DKK' rate='7.4610'/></Cube>
</Cube></gesmes:Envelope>`

describe('kursy EBC', () => {
  it('parser: dni i kursy (jednostki waluty za 1 EUR)', () => {
    const s = parseEurofxref(XML)
    expect(Object.keys(s).sort()).toEqual(['2026-11-26', '2026-11-27'])
    expect(s['2026-11-27']).toEqual({ PLN: 4.25, DKK: 7.46, SEK: 11.5 })
  })
  it('sobota/niedziela → kurs z piątku, z faktyczną datą kursu; brak danych w 7 dniach → null', () => {
    const s = parseEurofxref(XML)
    expect(pickRates(s, '2026-11-29')).toMatchObject({ date: '2026-11-27', requestedDate: '2026-11-29', rates: { PLN: 4.25 } })
    expect(pickRates(s, '2026-11-26')).toMatchObject({ date: '2026-11-26', rates: { PLN: 4.26 } })
    expect(pickRates(s, '2026-12-20')).toBeNull()
    expect(pickRates(s, '2026-11-01')).toBeNull()
  })
  it('kurs historyczny z pliku 90-dniowego; najnowszy z dziennego; pamięć podręczna', async () => {
    const calls = []
    const fetchImpl = async (u) => { calls.push(u); return { ok: true, text: async () => XML } }
    const fx = createEcbProvider({ fetchImpl, now: () => new Date('2026-12-02T12:00:00Z') })
    expect(await fx.rates('2026-11-28')).toMatchObject({ date: '2026-11-27' })
    expect(calls.at(-1)).toMatch(/hist-90d/)
    expect(await fx.rates()).toMatchObject({ date: '2026-11-27', base: 'EUR' })
    expect(calls.at(-1)).toMatch(/daily/)
    await fx.rates(); expect(calls.filter((u) => /daily/.test(u))).toHaveLength(1)
  })
  it('awaria EBC → wyjątek (trasa zwraca { rates: null }) – nigdy kurs zastępczy', async () => {
    const fx = createEcbProvider({ fetchImpl: async () => ({ ok: false, status: 503 }) })
    await expect(fx.rates()).rejects.toThrow(/503/)
  })
})

describe('trasa /api/fx', async () => {
  const { handleLive } = await import('../live/routes.mjs')
  const { openDb } = await import('../live/db.mjs')
  const call = async (fx, q = '') => { const out = []; await handleLive({ method: 'GET', headers: {}, socket: {} }, { setHeader() {} }, new URL(`http://x/api/fx${q}`), { db: openDb(':memory:'), service: {}, ai: null, send: (_r, st, b) => out.push({ st, b }), readBody: async () => ({}), status: () => ({}), fx }); return out[0] }
  it('kurs z datą i źródłem; awaria → rates: null z powodem; zła data → 400', async () => {
    const fx = { rates: async (d) => ({ base: 'EUR', date: '2026-11-27', requestedDate: d, rates: { PLN: 4.25 }, source: 'EBC' }) }
    expect((await call(fx, '?date=2026-11-29')).b).toMatchObject({ date: '2026-11-27', requestedDate: '2026-11-29' })
    expect((await call({ rates: async () => { throw new Error('x') } })).b).toEqual({ rates: null, reason: 'unavailable', requestedDate: null })
    expect((await call(null)).b).toMatchObject({ rates: null, reason: 'not_configured' })
    expect((await call(fx, '?date=jutro')).st).toBe(400)
  })
})
