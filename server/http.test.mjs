// Warstwa HTTP: odporność na złośliwe adresy, nagłówki bezpieczeństwa, kompresja i cache, adres klienta.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { createStatic, securityHeaders } from './http.mjs'

const send = (res, status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', ...headers }); res.end(JSON.stringify(body)) }
let server, base, dir
beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ib-dist-'))
  fs.mkdirSync(path.join(dir, 'assets'))
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><html><head><script>window.t=1</script></head><body><div id="root"></div><script type="module" src="./assets/app-abc123.js"></script></body></html>')
  fs.writeFileSync(path.join(dir, 'assets', 'app-abc123.js'), 'console.log("x");'.repeat(400))
  fs.writeFileSync(path.join(os.tmpdir(), 'ib-secret.txt'), 'SEKRET')
  const serve = createStatic(dir)
  server = http.createServer((req, res) => { for (const [k, v] of Object.entries(securityHeaders(req))) res.setHeader(k, v); serve(req, res, send) })
  await new Promise((r) => server.listen(0, r))
  base = `http://127.0.0.1:${server.address().port}`
})
afterAll(() => server.close())
const raw = (p, { method = 'GET', headers = {} } = {}) => new Promise((resolve) => {
  const req = http.request(`${base}${p}`, { method, headers }, (res) => { const c = []; res.on('data', (d) => c.push(d)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(c) })) })
  req.path = p // bez normalizacji ścieżki przez klienta
  req.end()
})

describe('serwowanie aplikacji (produkcja)', () => {
  it('złośliwe adresy nie zatrzymują serwera i nie wychodzą poza katalog aplikacji', async () => {
    for (const p of ['/%E0%A4%A', '/a%00b', '/%2e%2e/%2e%2e/ib-secret.txt', '/..%2f..%2fib-secret.txt', '/assets/..%2f..%2f..%2fib-secret.txt']) {
      const r = await raw(p)
      expect([p, r.status < 500]).toEqual([p, true])
      expect(r.body.toString()).not.toContain('SEKRET')
    }
    expect((await raw('/')).status).toBe(200) // serwer dalej działa
  })
  it('strona: CSP z hashem skryptu inline, ochrona przed ramką, bez cache', async () => {
    const r = await raw('/')
    expect(r.headers['content-security-policy']).toMatch(/script-src 'self' 'sha256-[A-Za-z0-9+/=]+'/)
    expect(r.headers['content-security-policy']).toMatch(/frame-ancestors 'none'/)
    expect(r.headers['x-frame-options']).toBe('DENY')
    expect(r.headers['x-content-type-options']).toBe('nosniff')
    expect(r.headers['cache-control']).toBe('no-cache')
  })
  it('pliki z hashem: kompresja gzip i cache na rok; ETag → 304', async () => {
    const r = await raw('/assets/app-abc123.js', { headers: { 'accept-encoding': 'gzip, br' } })
    expect(r.headers['content-encoding']).toBe('gzip')
    expect(r.headers['cache-control']).toMatch(/max-age=31536000, immutable/)
    expect(zlib.gunzipSync(r.body).toString()).toContain('console.log')
    expect((await raw('/assets/app-abc123.js', { headers: { 'if-none-match': r.headers.etag } })).status).toBe(304)
  })
  it('brakujący plik → 404 (nie strona HTML); ścieżka aplikacji bez rozszerzenia → strona', async () => {
    expect((await raw('/assets/stary-plik.js')).status).toBe(404)
    const r = await raw('/jakas/sciezka')
    expect(r.status).toBe(200)
    expect(r.headers['content-type']).toMatch(/text\/html/)
  })
  it('tylko GET i HEAD', async () => {
    expect((await raw('/', { method: 'POST' })).status).toBe(405)
    const h = await raw('/', { method: 'HEAD' })
    expect(h.status).toBe(200)
    expect(h.body.length).toBe(0)
  })
})

describe('serwer aplikacji: żadne zapytanie nie zatrzymuje procesu', () => {
  it('nieprawidłowe adresy API i strony → odpowiedź z błędem, serwer działa dalej; nagłówki bezpieczeństwa także w API', async () => {
    const { createAppServer, createLiveDeps } = await import('./index.mjs')
    const app = createAppServer(createLiveDeps({ dbFile: ':memory:', ai: null, ec: null, web: [], directEnabled: false }))
    await new Promise((r) => app.listen(0, r))
    const b = `http://127.0.0.1:${app.address().port}`
    const get = (p, method = 'GET') => new Promise((resolve) => { const q = http.request(`${b}${p}`, { method }, (res) => { res.resume(); res.on('end', () => resolve(res)) }); q.path = p; q.end() })
    for (const p of ['/%E0%A4%A', '/api/%E0%A4%A', '/api/grants/%ZZ', '/api/network/organizacja/%E0']) expect([p, (await get(p)).statusCode < 500]).toEqual([p, true])
    const post = (p, body) => new Promise((resolve) => { const q = http.request(`${b}${p}`, { method: 'POST', headers: { 'content-type': 'application/json' } }, (res) => { res.resume(); res.on('end', () => resolve(res.statusCode)) }); q.end(body) })
    for (const body of ['null', '[]', '123', '"x"', '{']) for (const p of ['/api/network/accounts', '/api/forms/parse', '/api/grants/search', '/api/registry/verify']) { const st = await post(p, body); expect([p, body, st < 500 || st === 503]).toEqual([p, body, true]) }
    for (const body of ['null', '[]', '123']) expect(await post('/api/network/accounts', body)).toBe(400)
    expect(await post('/api/forms/parse', 'null')).toBe(400)
    const h = await get('/api/health')
    expect(h.statusCode).toBe(200)
    expect(h.headers['x-content-type-options']).toBe('nosniff')
    expect(h.headers['x-frame-options']).toBe('DENY')
    app.close()
  })
})
