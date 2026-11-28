/**
 * ImpactBridge Network – testy API na prawdziwym serwerze HTTP i bazie SQLite w pamięci.
 * Dwa „urządzenia” (osobne ciasteczka) grają NGO i firmę; osobno sprawdzamy scenariusz demonstracyjny.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import http from 'node:http'
import { openDb } from '../live/db.mjs'
import { handleNetwork } from './routes.mjs'

let server, base
const db = openDb(':memory:')
const send = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }
const readBody = (req) => new Promise((resolve) => { const c = []; req.on('data', (x) => c.push(x)); req.on('end', () => resolve(JSON.parse(Buffer.concat(c).toString() || '{}'))) })

beforeAll(async () => {
  server = http.createServer(async (req, res) => { const url = new URL(req.url, 'http://x'); if (!(await handleNetwork(req, res, url, { db, send, readBody }))) send(res, 404, {}) })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${server.address().port}`
})
afterAll(() => server.close())

/** Klient jednego urządzenia: pamięta ciasteczko i aktywne konto. */
function device() {
  let cookie = '', account = ''
  const call = async (method, path, body) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}), ...(account ? { 'X-Network-Account': account } : {}) }, body: body ? JSON.stringify(body) : undefined })
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]
    return { status: r.status, ...(await r.json()) }
  }
  return { call, use: (id) => { account = id }, get account() { return account } }
}

const NGO = { name: 'Stowarzyszenie Testowe', description: 'Prowadzimy zajęcia dla dzieci na osiedlu.', mission: 'Więcej ruchu dla dzieci.', themes: ['dzieci', 'sport', 'nieznany'], city: 'Kraków', voivodeship: 'małopolskie', reach: 'lokalny', supportNeeded: ['sprzet', 'wolontariat'], cooperation: ['wspolny-projekt'], contactEmail: 'ngo@example.org' }
const BIZ = { name: 'Firma Testowa sp. z o.o.', description: 'Sklep sportowy wspierający lokalne kluby.', industry: 'Handel', city: 'Kraków', voivodeship: 'małopolskie', reach: 'regionalny', csrFocus: ['sport', 'dzieci'], supportTypes: ['sprzet'] }

describe('konta i profile', () => {
  const a = device()
  it('walidacja: nazwa i opis są wymagane, nieznane wartości słownika są odrzucane, e-mail sprawdzany', async () => {
    expect((await a.call('POST', '/api/network/accounts', { kind: 'ngo', profile: { name: 'X' } })).status).toBe(400)
    expect((await a.call('POST', '/api/network/accounts', { kind: 'cos', profile: NGO })).status).toBe(400)
    expect((await a.call('POST', '/api/network/accounts', { kind: 'ngo', profile: { ...NGO, contactEmail: 'zly' } })).error).toMatch(/E-mail/)
    const ok = await a.call('POST', '/api/network/accounts', { kind: 'ngo', profile: NGO })
    expect(ok.status).toBe(201)
    expect(ok.account.profile.themes).toEqual(['dzieci', 'sport'])
  })
  it('bez wybranego konta (albo z cudzym) nic nie zobaczysz', async () => {
    const b = device()
    expect((await b.call('GET', '/api/network/dashboard')).status).toBe(401)
    const me = await a.call('GET', '/api/network/me')
    b.use(me.accounts[0].id)
    expect((await b.call('GET', '/api/network/dashboard')).status).toBe(401)
  })
})

describe('ścieżka: ogłoszenie → odkrycie → zaproszenie → akceptacja → wiadomości (dwa urządzenia)', () => {
  const ngo = device(), biz = device()
  let ngoId, bizId, reqId
  beforeAll(async () => {
    ngoId = (await ngo.call('POST', '/api/network/accounts', { kind: 'ngo', profile: NGO })).account.id; ngo.use(ngoId)
    bizId = (await biz.call('POST', '/api/network/accounts', { kind: 'business', profile: BIZ })).account.id; biz.use(bizId)
  })
  it('NGO edytuje profil i publikuje prośbę; firma publikuje ofertę', async () => {
    const p = await ngo.call('PUT', '/api/network/profile', { profile: { ...NGO, description: 'Nowy opis organizacji testowej.' } })
    expect(p.account.profile.description).toBe('Nowy opis organizacji testowej.')
    expect((await ngo.call('POST', '/api/network/listings', { title: 'Piłki', description: 'Potrzebujemy piłek do zajęć.', supportTypes: [] })).status).toBe(400)
    const r = await ngo.call('POST', '/api/network/listings', { title: 'Piłki i pachołki', description: 'Potrzebujemy sprzętu do zajęć sportowych dla dzieci.', supportTypes: ['sprzet'], estimate: '20 piłek', reach: 'lokalny', location: 'Kraków' })
    expect(r.status).toBe(201); expect(r.listing.status).toBe('open'); reqId = r.listing.id
    const o = await biz.call('POST', '/api/network/listings', { title: 'Sprzęt sportowy', description: 'Przekażemy sprzęt sportowy lokalnym klubom.', supportTypes: ['sprzet'], conditions: 'Małopolska' })
    expect(o.listing.status).toBe('available')
    const e = await ngo.call('POST', '/api/network/listings', { id: reqId, title: 'Piłki i pachołki', description: 'Potrzebujemy sprzętu do zajęć sportowych dla dzieci.', supportTypes: ['sprzet'], status: 'discussion' })
    expect(e.listing.status).toBe('discussion')
    expect((await biz.call('POST', '/api/network/listings', { id: reqId, title: 'Przejęcie', description: 'Próba edycji cudzego ogłoszenia.', supportTypes: ['sprzet'] })).status).toBe(404)
  })
  it('firma odkrywa NGO i jej prośbę (filtry), NGO odkrywa firmę i ofertę', async () => {
    const d = await biz.call('GET', '/api/network/directory?kind=ngo&theme=sport&place=kraków')
    expect(d.results.map((x) => x.id)).toContain(ngoId)
    expect(d.results.find((x) => x.id === ngoId).fit.support).toEqual(['sprzet'])
    expect(d.results.find((x) => x.id === ngoId).profile.contactEmail).toBeUndefined() // e-mail dopiero po połączeniu
    expect((await biz.call('GET', '/api/network/directory?kind=ngo&theme=seniorzy')).results.map((x) => x.id)).not.toContain(ngoId)
    expect((await biz.call('GET', '/api/network/listings?kind=request&support=sprzet')).results.map((x) => x.id)).toContain(reqId)
    expect((await ngo.call('GET', '/api/network/directory?kind=business&q=sklep')).results.map((x) => x.id)).toContain(bizId)
    expect((await ngo.call('GET', '/api/network/listings?kind=offer')).results.length).toBeGreaterThan(0)
  })
  it('zaproszenie: bez wiadomości odrzucone, duplikat zablokowany w obu kierunkach, przed akceptacją brak czatu', async () => {
    expect((await biz.call('POST', '/api/network/connections', { to: ngoId, message: 'hej' })).status).toBe(400)
    const c = await biz.call('POST', '/api/network/connections', { to: ngoId, message: 'Chętnie przekażemy piłki na zajęcia.', listingId: reqId })
    expect(c.status).toBe(201); expect(c.connection.status).toBe('pending'); expect(c.connection.listing.title).toBe('Piłki i pachołki')
    expect((await biz.call('POST', '/api/network/connections', { to: ngoId, message: 'Ponownie – czy dostaliście?' })).status).toBe(409)
    expect((await ngo.call('POST', '/api/network/connections', { to: bizId, message: 'Zapraszamy do współpracy!' })).error).toMatch(/odpowiedz/)
    expect((await biz.call('POST', `/api/network/conversations/${ngoId}`, { body: 'Dzień dobry' })).status).toBe(403)
  })
  it('NGO widzi zaproszenie, firma nie może go przyjąć za NGO; po akceptacji obie strony piszą i widzą historię', async () => {
    const inc = await ngo.call('GET', '/api/network/connections')
    const c = inc.incoming.find((x) => x.other.id === bizId)
    expect(c.status).toBe('pending')
    expect((await biz.call('POST', `/api/network/connections/${c.id}`, { action: 'accept' })).status).toBe(404)
    expect((await ngo.call('POST', `/api/network/connections/${c.id}`, { action: 'accept' })).connection.status).toBe('accepted')
    expect((await ngo.call('POST', `/api/network/connections/${c.id}`, { action: 'decline' })).status).toBe(409)
    await ngo.call('POST', `/api/network/conversations/${bizId}`, { body: 'Dziękujemy! Kiedy możemy odebrać?' })
    await biz.call('POST', `/api/network/conversations/${ngoId}`, { body: 'W piątek po 15:00.' })
    const conv = await ngo.call('GET', `/api/network/conversations/${bizId}`)
    expect(conv.messages.map((x) => [x.fromId === ngoId ? 'ja' : 'oni', x.body])).toEqual([['ja', 'Dziękujemy! Kiedy możemy odebrać?'], ['oni', 'W piątek po 15:00.']])
    expect(conv.messages.every((x) => /\d{4}-\d{2}-\d{2}T/.test(x.createdAt))).toBe(true)
    const list = await biz.call('GET', '/api/network/conversations')
    expect(list.conversations[0].unread).toBe(1) // wiadomość NGO czeka na firmę, dopóki ta nie otworzy rozmowy
    await biz.call('GET', `/api/network/conversations/${ngoId}`)
    expect((await biz.call('GET', '/api/network/conversations')).conversations[0].unread).toBe(0)
    const dash = await biz.call('GET', '/api/network/dashboard')
    expect(dash.partners.map((x) => x.other.id)).toContain(ngoId)
    expect((await biz.call('GET', `/api/network/accounts/${ngoId}`)).profile.contactEmail).toBe('ngo@example.org')
  })
})

describe('scenariusz demonstracyjny', () => {
  const a = device(), b = device()
  it('każde urządzenie ma własny, fikcyjny świat; nie miesza się z prawdziwymi kontami ani z innym urządzeniem', async () => {
    const demo = await a.call('POST', '/api/network/demo', {})
    expect(demo.ngo.profile.name).toBe('Sąsiedzka Pracownia Rowerowa')
    expect(demo.ngo.isDemo).toBe(true)
    a.use(demo.business.id)
    const ngos = await a.call('GET', '/api/network/directory?kind=ngo')
    expect(ngos.results.every((x) => x.isDemo)).toBe(true)
    expect(ngos.results.some((x) => x.profile.name === 'Stowarzyszenie Testowe')).toBe(false)
    const req = (await a.call('GET', '/api/network/listings?kind=request')).results.find((x) => x.owner.profile.name === 'Sąsiedzka Pracownia Rowerowa')
    expect(req.estimate).toMatch(/35 000 zł/)
    expect(req.supportTypes).toEqual(['sprzet', 'rzeczowe', 'finansowe', 'wolontariat'])
    // urządzenie B nie widzi i nie może użyć kont demo urządzenia A
    const realB = (await b.call('POST', '/api/network/accounts', { kind: 'business', profile: BIZ })).account.id
    b.use(realB)
    expect((await b.call('GET', `/api/network/accounts/${demo.ngo.id}`)).status).toBe(404)
    expect((await b.call('GET', '/api/network/directory?kind=ngo')).results.some((x) => x.isDemo)).toBe(false)
    b.use(demo.ngo.id)
    expect((await b.call('GET', '/api/network/dashboard')).status).toBe(401)
  })
  it('pełna ścieżka 1–6 w demo i reset przywraca stan początkowy', async () => {
    const { ngo, business } = await a.call('POST', '/api/network/demo', {})
    a.use(business.id)
    const c = await a.call('POST', '/api/network/connections', { to: ngo.id, message: 'Przekażemy narzędzia i przyjdziemy pomóc przy remoncie kiosku.' })
    expect(c.status).toBe(201)
    a.use(ngo.id)
    const dashN = await a.call('GET', '/api/network/dashboard')
    expect(dashN.incoming.map((x) => x.other.name)).toContain('Warsztatownia – narzędzia i serwis (firma fikcyjna)')
    await a.call('POST', `/api/network/connections/${c.connection.id}`, { action: 'accept' })
    await a.call('POST', `/api/network/conversations/${business.id}`, { body: 'Dziękujemy! Zapraszamy w sobotę.' })
    a.use(business.id)
    expect((await a.call('GET', `/api/network/conversations/${ngo.id}`)).messages.at(-1).body).toBe('Dziękujemy! Zapraszamy w sobotę.')
    expect((await a.call('GET', '/api/network/dashboard')).partners.map((x) => x.other.id)).toContain(ngo.id)
    const fresh = await a.call('POST', '/api/network/demo', { reset: true })
    a.use(fresh.business.id)
    expect((await a.call('GET', '/api/network/dashboard')).partners.map((x) => x.other.name)).not.toContain('Sąsiedzka Pracownia Rowerowa')
    expect((await a.call('GET', '/api/network/me')).demoAccounts).toHaveLength(4) // dwa scenariusze: pracownia rowerowa i Zielony Zakątek
  })
  it('scenariusz „Zielony Zakątek”: EcoGarden znajduje prośbę fundacji, zaproszenie, akceptacja i rozmowa', async () => {
    const { ngo, business } = await a.call('POST', '/api/network/demo', { case: 'zakatek' })
    expect(ngo.profile.name).toBe('Fundacja Zielony Zakątek')
    expect(business.profile.name).toBe('EcoGarden Solutions (firma fikcyjna)')
    expect(ngo.isDemo && business.isDemo).toBe(true)
    a.use(business.id)
    const req = (await a.call('GET', '/api/network/listings?kind=request&q=deszczowy')).results.find((x) => x.owner.id === ngo.id)
    expect(req.title).toBe('Pomóż nam stworzyć osiedlowy ogród deszczowy!')
    expect(req.estimate).toMatch(/15 000 zł/)
    expect(req.supportTypes.sort()).toEqual(['finansowe', 'rzeczowe', 'sprzet', 'wolontariat'])
    const card = (await a.call('GET', '/api/network/directory?kind=ngo')).results.find((x) => x.id === ngo.id)
    expect(card.fit.support.length).toBeGreaterThanOrEqual(3)
    const c = await a.call('POST', '/api/network/connections', { to: ngo.id, message: 'Chętnie wesprzemy Wasz ogród deszczowy roślinami rodzimymi i wolontariatem.', listingId: req.id })
    expect(c.connection.listing.title).toBe(req.title)
    a.use(ngo.id)
    await a.call('POST', `/api/network/connections/${c.connection.id}`, { action: 'accept' })
    a.use(business.id)
    await a.call('POST', `/api/network/conversations/${ngo.id}`, { body: 'Dzień dobry! Chętnie wesprzemy Wasz projekt ogrodu deszczowego.' })
    a.use(ngo.id)
    await a.call('POST', `/api/network/conversations/${business.id}`, { body: 'Dziękujemy! Wasze wsparcie naprawdę wiele zmieni.' })
    const conv = await a.call('GET', `/api/network/conversations/${business.id}`)
    expect(conv.messages.map((m) => m.fromId === ngo.id ? 'fundacja' : 'firma')).toEqual(['firma', 'fundacja'])
    // scenariusz rowerowy nadal dostępny w tym samym świecie demo
    const rower = await a.call('POST', '/api/network/demo', { case: 'rower' })
    expect(rower.ngo.profile.name).toBe('Sąsiedzka Pracownia Rowerowa')
  })
})
