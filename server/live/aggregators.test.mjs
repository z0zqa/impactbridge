/**
 * Serwisy dla NGO (agregatory) jako źródło tropów: API WordPressa, indeks naborów, serwisy dostępne tylko przez wyszukiwarkę.
 * Lokalny serwer udaje agregator (localhost) i grantodawcę (127.0.0.1). Trop nigdy nie jest potwierdzeniem naboru.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import http from 'node:http'
import { openDb } from './db.mjs'
import { createFetcher, robotsAllows } from './fetcher.mjs'
import { createLiveService } from './service.mjs'
import { interpret } from './queries.mjs'
import { SOURCES, sourceForUrl } from './registry.mjs'
import { cleanAggTitle, indexLeads, sameCall, siteQueries, wpLeads } from './providers/aggregators.mjs'

let server, base, agg
const page = (title, body, links = '') => `<!doctype html><html><head><title>${title}</title></head><body><main><h1>${title}</h1>${body}${links}</main></body></html>`

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x')
    const json = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)) }
    const html = (s) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(s) }
    if (u.pathname === '/robots.txt') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('User-agent: *\nDisallow: /wp-admin/\nDisallow: /*?add-to-cart=\nDisallow: /api/\nAllow: /api/search-index.json\n') }
    if (u.pathname === '/wp-json/wp/v2/posts') {
      const term = u.searchParams.get('search')
      return json(term === 'przemoc' ? [{ id: 1, link: `${agg}/artykul-fs/?utm_source=rss`, title: { rendered: 'Fundusz &#8211; granty na ochronę dzieci' }, excerpt: { rendered: '<p>Nabór dla organizacji</p>' }, date: '2026-11-20T10:00:00' }]
        : term === 'dzieci' ? [{ id: 2, link: `${agg}/artykul-2/`, title: { rendered: 'Program dla dzieci' }, excerpt: { rendered: '' }, date: '2026-11-21T10:00:00' }, { id: 1, link: `${agg}/artykul-fs/`, title: { rendered: 'Fundusz – granty na ochronę dzieci' }, excerpt: { rendered: '' }, date: '2026-11-20T10:00:00' }] : [])
    }
    if (u.pathname === '/api/search-index.json') return json([
      { id: 1, s: 'ochrona-dzieci-testowo', t: 'Otwarty konkurs ofert – przeciwdziałanie przemocy wobec dzieci Gmina Testowo 2027 — dla NGO — cały kraj — do 900 tys. zł', i: 'Gmina Testowo', seg: ['ngo-jst'], kat: ['pompa-ciepla'], reg: ['cały kraj'], kw: 900000, st: 'active', dni: 30 },
      { id: 2, s: 'first-team', t: '2.2 First Team, Fundusze Europejskie dla Nowoczesnej Gospodarki — dla NGO — cały kraj', i: 'Fundacja na rzecz Nauki Polskiej', seg: ['ngo-jst'], kat: [], reg: ['cały kraj'], kw: null, st: 'active', dni: 10 },
      { id: 3, s: 'edukacja-men', t: 'Program wsparcia', i: 'Ministerstwo Edukacji Narodowej', seg: ['ngo-jst'], kat: [], reg: ['cały kraj'], kw: null, st: 'active', dni: 10 },
      { id: 4, s: 'stary', t: 'Przemoc wobec dzieci – konkurs 2025', i: 'Gmina X', seg: ['ngo-jst'], kat: [], reg: ['cały kraj'], kw: null, st: 'monitoring' },
      { id: 5, s: 'pompy', t: 'Ochrona dzieci w domach – pompy ciepła', i: 'Gmina Y', seg: ['domy'], kat: [], reg: ['cały kraj'], kw: null, st: 'active' },
      { id: 6, s: 'lokalny', t: 'Przemoc wobec dzieci – małe granty', i: 'Gmina Z', seg: ['ngo-jst'], kat: [], reg: ['śląskie'], kw: null, st: 'active' },
    ])
    if (u.pathname === '/baza-dotacji/ochrona-dzieci-testowo/') return html(page('Otwarty konkurs ofert – przeciwdziałanie przemocy wobec dzieci Gmina Testowo 2027', '<p>Termin naboru 2027-01-31</p><p>Maksymalna kwota do 900 000 zł</p><p>Organizacje pozarządowe. Ochrona dzieci przed przemocą.</p>'))
    if (u.pathname === '/artykul-fs/') return html(page('Fundusz – granty na ochronę dzieci', '<p>Opis programu w serwisie.</p>', `<a href="${base}/nabor-fs">Strona naboru</a>`))
    if (u.pathname === '/artykul-2/') return html(page('Program dla dzieci', '<p>Zapowiedź, bez terminu.</p>'))
    if (u.pathname === '/nabor-fs') return html(page('Nabór wniosków – Fundusz Ochrony Dzieci 2027', '<p>Termin składania wniosków: do 20 stycznia 2027 r.</p><p>O dotację mogą ubiegać się fundacje i stowarzyszenia.</p><p>Ochrona dzieci przed krzywdzeniem.</p>'))
    if (u.pathname === '/konkurs-testowo') return html(page('Otwarty konkurs ofert – przeciwdziałanie przemocy wobec dzieci 2027 – Gmina Testowo', '<p>Termin składania ofert: do 31 stycznia 2027 r.</p><p>Wysokość dotacji: do 40 000 zł.</p><p>Organizacje pozarządowe. Przeciwdziałanie przemocy wobec dzieci w Gminie Testowo.</p>'))
    if (u.pathname === '/inny-konkurs') return html(page('Konkurs na remont drogi gminnej 2027', '<p>Termin: do 10 lutego 2027 r.</p><p>Przebudowa drogi.</p>'))
    if (u.pathname.startsWith('/blokada/')) { res.writeHead(403, { 'Content-Type': 'text/html' }); return res.end('Just a moment...') }
    res.writeHead(404); res.end('nie ma')
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${server.address().port}`
  agg = `http://localhost:${server.address().port}`
})
afterAll(() => server.close())

const NOW = new Date('2026-11-27T12:00:00Z')
const testSources = () => [
  { id: 'gov', name: 'Grantodawca testowy', category: 'pl_public', official: true, reliability: 1, country: 'PL', domains: ['127.0.0.1'], kind: 'search' },
  { id: 'wp', name: 'Serwis WP (agregator)', category: 'aggregator', official: false, reliability: 3, country: 'PL', domains: ['localhost'], kind: 'wp_api', api: `${agg}/wp-json/wp/v2/posts` },
  { id: 'idx', name: 'Indeks naborów (agregator)', category: 'aggregator', official: false, reliability: 3, country: 'PL', domains: ['localhost'], kind: 'index', index: `${agg}/api/search-index.json`, detail: `${agg}/baza-dotacji/` },
  { id: 'blk', name: 'Serwis zabezpieczony (agregator)', category: 'aggregator', official: false, reliability: 3, country: 'PL', domains: ['localhost'], kind: 'search', siteQuery: 'localhost' },
]
const FDDS = { mission: 'ochrona dzieci przed krzywdzeniem, przeciwdziałanie przemocy wobec dzieci', projectLocation: 'Polska (ogólnopolski)', voivodeship: 'mazowieckie', orgType: 'fundacja' }

describe('robots.txt (RFC 9309)', () => {
  it('„Disallow: /*?add-to-cart=” nie blokuje całego serwisu; wygrywa najdłuższa reguła', () => {
    const wp = [{ allow: false, path: '/wp-admin/' }, { allow: false, path: '/*?add-to-cart=' }, { allow: true, path: '/wp-admin/admin-ajax.php' }]
    expect(robotsAllows(wp, '/wp-json/wp/v2/posts?search=dzieci')).toBe(true)
    expect(robotsAllows(wp, '/sklep?add-to-cart=5')).toBe(false)
    expect(robotsAllows(wp, '/wp-admin/admin-ajax.php')).toBe(true)
    const di = [{ allow: true, path: '/' }, { allow: false, path: '/api/' }, { allow: true, path: '/api/search-index.json' }]
    expect(robotsAllows(di, '/api/search-index.json')).toBe(true)
    expect(robotsAllows(di, '/api/inne')).toBe(false)
    expect(robotsAllows([{ allow: false, path: '/public' }], '/Contest/')).toBe(true)
    expect(robotsAllows([{ allow: false, path: '/*.pdf$' }], '/a.pdf')).toBe(false)
    expect(robotsAllows([{ allow: false, path: '/*.pdf$' }], '/a.pdf?x')).toBe(true)
  })
})

describe('rejestr źródeł', () => {
  it('słowo w ścieżce („/dotacje”) nie przenosi oficjalnej strony do agregatora', () => {
    expect(sourceForUrl('https://www.gov.pl/web/kultura/dotacje-2027')).toMatchObject({ official: true, category: 'pl_public' })
    expect(sourceForUrl('https://dotacje-info.pl/baza-dotacji/x/')?.id).toBe('dotacje-info')
    expect(sourceForUrl('https://fundusze.ngo.pl/552110-program.html')?.id).toBe('ngo-pl')
    expect(sourceForUrl('https://fsusr.witkac.pl/Contest/')?.official).toBe(true)
    expect(sourceForUrl('https://granty.pl/555735/')?.category).toBe('aggregator')
    expect(sourceForUrl('https://www.gov.pl/web/nfosigw/edukacja')?.id).toBe('nfosigw')
  })
  it('każdy z pięciu serwisów ma sposób dostępu zgodny z jego zasadami', () => {
    const by = Object.fromEntries(SOURCES.map((s) => [s.id, s]))
    expect(by['granty-pl'].kind).toBe('wp_api')
    expect(by.grantowo.apiParams.categories).toBe('10')
    expect(by['dotacje-info'].kind).toBe('index')
    expect(by['ngo-pl'].siteQuery).toBe('fundusze.ngo.pl')
    expect(by.witkac.siteQuery).toBe(true)
  })
})

describe('tropy z serwisów', () => {
  it('API WordPressa: hasła na zmianę, bez duplikatów, adres bez parametrów utm', async () => {
    const f = createFetcher({ db: openDb(':memory:') })
    const leads = await wpLeads(testSources()[1], f, ['przemoc', 'dzieci'])
    expect(leads.map((l) => l.url)).toEqual([`${agg}/artykul-fs/`, `${agg}/artykul-2/`])
    expect(leads[0].title).toBe('Fundusz – granty na ochronę dzieci')
  })
  it('indeks: tylko aktywne nabory dla NGO z zasięgu projektu, dopasowane po tytule (nie po instytucji)', async () => {
    const f = createFetcher({ db: openDb(':memory:') })
    const leads = await indexLeads(testSources()[2], f, interpret({ profile: FDDS }))
    expect(leads.map((l) => l.url)).toEqual([`${agg}/baza-dotacji/ochrona-dzieci-testowo/`])
    expect(leads[0].title).toBe('Otwarty konkurs ofert – przeciwdziałanie przemocy wobec dzieci Gmina Testowo 2027')
    expect(leads[0].institution).toBe('Gmina Testowo')
  })
  it('tytuł z dopiskami serwisu i porównanie tropu ze stroną', () => {
    expect(cleanAggTitle('"Małe granty" - sport 2026 — dla NGO — śląskie — do 49,8 tys. zł')).toBe('"Małe granty" - sport 2026')
    expect(sameCall('Przeciwdziałanie przemocy wobec dzieci Gmina Testowo 2027', { title: 'Otwarty konkurs ofert – przeciwdziałanie przemocy wobec dzieci 2027 – Gmina Testowo', text: '' })).toBe(true)
    expect(sameCall('Przeciwdziałanie przemocy wobec dzieci Gmina Testowo 2027', { title: 'Konkurs na remont drogi gminnej 2027', text: 'Przebudowa drogi.' })).toBe(false)
  })
  it('zapytania site: tylko dla serwisów bez dostępu dla programów', () => {
    const q = siteQueries(SOURCES, interpret({ profile: FDDS }), 2026)
    expect(q.map((x) => x.source).sort()).toEqual(['ngo-pl', 'witkac'])
    expect(q.find((x) => x.source === 'ngo-pl').query).toMatch(/^site:fundusze\.ngo\.pl konkurs krzywdzenie dzieci przemoc/)
  })
})

describe('trop → strona grantodawcy (wyszukiwanie)', () => {
  function setup(byQuery) {
    const db = openDb(':memory:')
    const fetcher = createFetcher({ db })
    const queries = []
    const web = [{ id: 't', label: 'Wyszukiwarka testowa', connected: true, search: async (q) => { queries.push(q); return byQuery(q) } }]
    return { db, queries, service: createLiveService({ db, fetcher, ec: null, web, sources: testSources(), now: () => NOW, aggregators: true }) }
  }
  it('każdy trop kończy jako nabór potwierdzony u grantodawcy, a agregator zostaje źródłem pośrednim', async () => {
    const { service, queries } = setup((q) => {
      if (q.startsWith('site:localhost')) return [{ url: `${agg}/blokada/123-konkurs.html`, title: 'Otwarty konkurs ofert – przeciwdziałanie przemocy wobec dzieci Gmina Testowo 2027', description: 'Gmina Testowo ogłasza konkurs' }, { url: `${agg}/aktualne?page=1&cats=5`, title: 'Lista', description: '' }]
      if (/Gmina Testowo/.test(q)) return [{ url: `${agg}/baza-dotacji/ochrona-dzieci-testowo/`, title: '', description: '' }, { url: `${base}/inny-konkurs`, title: '', description: '' }, { url: `${base}/konkurs-testowo`, title: '', description: '' }]
      return []
    })
    const out = await service.search({ query: '', filters: { scope: 'krajowy' }, profile: FDDS })
    const fs = out.results.find((r) => /Fundusz Ochrony Dzieci/.test(r.call_name))
    expect(fs.status).toBe('OPEN')
    expect(fs.sources.some((s) => s.source_type === 'agregator' && /artykul-fs/.test(s.source_url))).toBe(true)
    const gm = out.results.filter((r) => /konkurs-testowo/.test(r.official_source_url))
    expect(gm).toHaveLength(1) // ten sam nabór z indeksu i z serwisu zabezpieczonego
    expect(gm[0].call_name).toBe('przeciwdziałanie przemocy wobec dzieci 2027')
    expect(gm[0].official_source_url).toBe(`${base}/konkurs-testowo`)
    expect(gm[0].grant_max).toBe(40000) // kwota grantodawcy, nie „do 900 tys. zł” z agregatora
    expect(gm[0].sources.filter((s) => s.source_type === 'agregator').length).toBeGreaterThanOrEqual(1)
    expect(out.results.some((r) => /remont drogi/.test(r.call_name))).toBe(false) // inna strona z wyników nie jest przypisana do tropu
    expect(out.results.some((r) => /artykul-2/.test(r.official_source_url))).toBe(false) // zapowiedź bez terminu nie jest naborem
    expect(out.diagnostics.aggregators.map((a) => a.source)).toEqual(['Serwis WP', 'Indeks naborów', 'Serwis zabezpieczony'])
    expect(queries.some((q) => q.startsWith('site:localhost'))).toBe(true)
  }, 60000)
  it('bez strony grantodawcy trop zostaje rekordem niepotwierdzonym, bez kwot z agregatora', async () => {
    const { service } = setup(() => [])
    const out = await service.search({ query: '', filters: { scope: 'krajowy' }, profile: FDDS })
    const gm = out.results.find((r) => /Gmina Testowo/.test(r.call_name))
    expect(gm.status).toBe('UNVERIFIED')
    expect(gm.grant_max).toBeNull()
    expect(gm.institution).toBe('Gmina Testowo')
    expect(gm.sources.every((s) => !s.official)).toBe(true)
  }, 60000)
})
