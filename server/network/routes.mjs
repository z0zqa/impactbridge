import { clientIp } from '../http.mjs'
/**
 * API modułu ImpactBridge Network (/api/network/*).
 * Każde wywołanie działa „jako” jedno z kont urządzenia (nagłówek X-Network-Account); serwer sprawdza,
 * że konto należy do tego urządzenia (ciasteczko ib_uid) i ogranicza dane do zakresu konta (prawdziwe albo demo).
 * Adres e-mail kontaktowy jest widoczny dopiero po przyjęciu zaproszenia; wiadomości tylko między połączonymi kontami.
 */
import { NetError, cleanListing, cleanProfile, createNetworkStore, fitBetween } from './store.mjs'
import { seedDemo } from './demo.mjs'
import { rateLimit, userIdFrom } from '../live/routes.mjs'

const stores = new WeakMap()
const storeFor = (db) => { if (!stores.has(db)) stores.set(db, createNetworkStore(db)); return stores.get(db) }

export async function handleNetwork(req, res, url, { db, send, readBody }) {
  const p = url.pathname
  if (!p.startsWith('/api/network/')) return false
  const store = storeFor(db.raw ?? db)
  const uid = userIdFrom(req, res)
  const ip = clientIp(req)
  const m = req.method
  try {
    // ---- konta urządzenia ----
    if (p === '/api/network/me' && m === 'GET') {
      const demo = store.accountsOf(uid, `demo:${uid}`).filter((a) => a.profile.demoRole)
      return send(res, 200, { accounts: store.accountsOf(uid, 'real').map(own), demoAccounts: demo.map(own) }), true
    }
    if (p === '/api/network/accounts' && m === 'POST') {
      if (!rateLimit(`na:${ip}`, 10, 3600e3)) throw new NetError(429, 'Zbyt wiele nowych kont – spróbuj później.')
      const b = await readBody(req)
      const kind = b.kind === 'business' ? 'business' : b.kind === 'ngo' ? 'ngo' : null
      if (!kind) throw new NetError(400, 'Wybierz rodzaj konta: organizacja (NGO) albo firma.')
      if (store.accountsOf(uid, 'real').length >= 5) throw new NetError(400, 'Na jednym urządzeniu można mieć najwyżej 5 kont.')
      const a = store.createAccount({ uid, scope: 'real', kind, profile: cleanProfile(kind, b.profile) })
      return send(res, 201, { account: own(a) }), true
    }
    if (p === '/api/network/demo' && m === 'POST') {
      const b = await readBody(req)
      const demoCase = b.case === 'senior' ? 'senior' : 'rower'
      const existing = store.accountsOf(uid, `demo:${uid}`).filter((a) => a.profile.demoRole)
      const pick = (list) => ({ ngo: list.find((a) => a.kind === 'ngo' && (a.profile.demoCase ?? 'rower') === demoCase), business: list.find((a) => a.kind === 'business' && (a.profile.demoCase ?? 'rower') === demoCase) })
      let out = existing.length && !b.reset ? pick(existing) : null
      // brak kont tego scenariusza (np. świat demo sprzed aktualizacji) albo reset → świeży świat demo
      if (!out?.ngo || !out?.business) out = seedDemo(store, uid).cases[demoCase]
      const all = store.accountsOf(uid, `demo:${uid}`).filter((a) => a.profile.demoRole)
      return send(res, 200, { ngo: own(out.ngo), business: own(out.business), accounts: all.map(own) }), true
    }

    // ---- od tego miejsca: działanie jako konkretne konto ----
    const me = store.account(String(req.headers['x-network-account'] ?? ''))
    if (!me || me.ownerUid !== uid) throw new NetError(401, 'Wybierz konto, z którego chcesz działać.')
    const scope = me.scope
    const inScope = (aid) => { const a = store.account(aid); if (!a || a.scope !== scope) throw new NetError(404, 'Nie znaleziono organizacji.'); return a }

    if (p === '/api/network/profile' && m === 'PUT') {
      const b = await readBody(req)
      const profile = { ...cleanProfile(me.kind, b.profile), demoRole: me.profile.demoRole ?? null }
      return send(res, 200, { account: own(store.updateProfile(me.id, profile)) }), true
    }

    if (p === '/api/network/dashboard' && m === 'GET') {
      const cons = store.connectionsOf(me.id)
      const others = store.accountsIn(scope).filter((a) => a.id !== me.id)
      const rank = (kind) => others.filter((a) => a.kind === kind).map((a) => ({ a, fit: fitBetween(me, a) })).filter((x) => x.fit.score > 0).sort((x, y) => y.fit.score - x.fit.score).slice(0, 3).map((x) => card(store, me, x.a, x.fit))
      return send(res, 200, {
        account: own(me),
        listings: store.listingsOf(me.id),
        incoming: cons.filter((c) => c.toId === me.id && c.status === 'pending').map((c) => conn(store, me, c)),
        outgoing: cons.filter((c) => c.fromId === me.id && c.status === 'pending').map((c) => conn(store, me, c)),
        partners: cons.filter((c) => c.status === 'accepted').map((c) => conn(store, me, c)),
        unread: store.unreadCount(me),
        recommended: { business: me.kind === 'ngo' ? rank('business') : [], ngo: rank('ngo') },
      }), true
    }

    if (p === '/api/network/directory' && m === 'GET') {
      const kind = url.searchParams.get('kind') === 'business' ? 'business' : 'ngo'
      const f = filtersFrom(url)
      const rows = store.accountsIn(scope, kind).filter((a) => a.id !== me.id).map((a) => ({ a, fit: fitBetween(me, a) }))
        .filter(({ a }) => matches(f, { text: `${a.profile.name} ${a.profile.description} ${a.profile.mission ?? ''} ${a.profile.industry ?? ''} ${a.profile.projects ?? ''}`, themes: a.kind === 'ngo' ? a.profile.themes : a.profile.csrFocus, support: a.kind === 'ngo' ? a.profile.supportNeeded : a.profile.supportTypes, place: `${a.profile.city} ${a.profile.voivodeship}`, reach: a.profile.reach }))
        .sort((x, y) => y.fit.score - x.fit.score || x.a.profile.name.localeCompare(y.a.profile.name, 'pl'))
      return send(res, 200, { results: rows.map(({ a, fit }) => card(store, me, a, fit)) }), true
    }

    if (p === '/api/network/listings' && m === 'GET') {
      const kind = url.searchParams.get('kind') === 'offer' ? 'offer' : 'request'
      const f = filtersFrom(url)
      const rows = store.listingsIn(scope, kind).filter((l) => l.accountId !== me.id && !['fulfilled', 'closed'].includes(l.status)).map((l) => ({ l, a: store.account(l.accountId) }))
        .filter(({ l, a }) => matches(f, { text: `${l.title} ${l.description} ${l.project ?? ''} ${a.profile.name}`, themes: a.kind === 'ngo' ? a.profile.themes : a.profile.csrFocus, support: l.supportTypes, place: `${l.location} ${a.profile.city} ${a.profile.voivodeship}`, reach: l.reach }))
      return send(res, 200, { results: rows.map(({ l, a }) => ({ ...l, owner: card(store, me, a, fitBetween(me, a)) })) }), true
    }
    if (p === '/api/network/listings' && m === 'POST') {
      const b = await readBody(req)
      const kind = me.kind === 'ngo' ? 'request' : 'offer'
      if (!b.id && store.listingsOf(me.id).length >= 30) throw new NetError(400, 'Osiągnięto limit 30 ogłoszeń na konto.')
      const l = store.saveListing({ account: me, listingId: b.id ? String(b.id) : null, data: cleanListing(kind, b), status: b.status })
      return send(res, b.id ? 200 : 201, { listing: l }), true
    }

    const prof = p.match(/^\/api\/network\/accounts\/([a-z]+_[a-z0-9]+)$/)
    if (prof && m === 'GET') {
      const a = inScope(prof[1])
      return send(res, 200, { ...card(store, me, a, fitBetween(me, a)), listings: store.listingsOf(a.id).filter((l) => !['fulfilled', 'closed'].includes(l.status) || a.id === me.id) }), true
    }

    if (p === '/api/network/connections' && m === 'GET') {
      const cons = store.connectionsOf(me.id).map((c) => conn(store, me, c))
      return send(res, 200, { incoming: cons.filter((c) => c.direction === 'in'), outgoing: cons.filter((c) => c.direction === 'out') }), true
    }
    if (p === '/api/network/connections' && m === 'POST') {
      if (!rateLimit(`nc:${uid}`, 20, 3600e3)) throw new NetError(429, 'Wysłano bardzo dużo zaproszeń – spróbuj później.')
      const b = await readBody(req)
      const to = inScope(String(b.to ?? ''))
      const message = String(b.message ?? '').trim().slice(0, 1000)
      if (message.length < 10) throw new NetError(400, 'Napisz krótko (min. 10 znaków), dlaczego chcesz współpracować.')
      const c = store.createConnection({ from: me, to, message, listingId: b.listingId ? String(b.listingId) : null })
      return send(res, 201, { connection: conn(store, me, c) }), true
    }
    const act = p.match(/^\/api\/network\/connections\/(con_[a-z0-9]+)$/)
    if (act && m === 'POST') {
      const b = await readBody(req)
      if (!['accept', 'decline'].includes(b.action)) throw new NetError(400, 'Nieznana akcja.')
      const c = store.respond(act[1], me, b.action)
      return send(res, 200, { connection: conn(store, me, c) }), true
    }

    if (p === '/api/network/conversations' && m === 'GET') {
      const list = store.conversations(me).map((c) => ({ ...c, other: brief(store.account(c.otherId)) }))
      // połączeni partnerzy bez wiadomości też są na liście – można zacząć rozmowę
      const partners = store.connectionsOf(me.id).filter((c) => c.status === 'accepted').map((c) => (c.fromId === me.id ? c.toId : c.fromId)).filter((x) => !list.some((l) => l.otherId === x))
      return send(res, 200, { conversations: [...list, ...partners.map((x) => ({ otherId: x, other: brief(store.account(x)), lastAt: null, count: 0, unread: 0, last: null }))] }), true
    }
    const conv = p.match(/^\/api\/network\/conversations\/([a-z]+_[a-z0-9]+)$/)
    if (conv) {
      const other = inScope(conv[1])
      const link = store.activeBetween(me.id, other.id)
      const canWrite = link?.status === 'accepted'
      if (m === 'GET') {
        store.markRead(scope, me.id, other.id)
        return send(res, 200, { other: brief(other), canWrite, messages: store.messages(scope, me.id, other.id) }), true
      }
      if (m === 'POST') {
        if (!canWrite) throw new NetError(403, 'Wiadomości można wysyłać po przyjęciu zaproszenia do współpracy.')
        if (!rateLimit(`nm:${uid}`, 60, 60000)) throw new NetError(429, 'Za dużo wiadomości naraz – odczekaj chwilę.')
        const b = await readBody(req)
        const body = String(b.body ?? '').trim().slice(0, 2000)
        if (!body) throw new NetError(400, 'Wiadomość jest pusta.')
        store.addMessage({ from: me, to: other, body })
        return send(res, 201, { messages: store.messages(scope, me.id, other.id) }), true
      }
    }
    return send(res, 404, { error: 'Nie znaleziono.' }), true
  } catch (e) {
    if (e instanceof NetError) return send(res, e.status, { error: e.message }), true
    throw e
  }
}

const own = (a) => (a ? { id: a.id, kind: a.kind, isDemo: a.isDemo, profile: a.profile, updatedAt: a.updatedAt } : null)
const brief = (a) => (a ? { id: a.id, kind: a.kind, isDemo: a.isDemo, name: a.profile.name, city: a.profile.city, voivodeship: a.profile.voivodeship } : null)

/** Karta organizacji: dane publiczne, status połączenia, powody dopasowania; e-mail tylko dla partnerów. */
function card(store, me, a, fit) {
  const link = store.activeBetween(me.id, a.id)
  const connected = link?.status === 'accepted'
  const { contactEmail, demoRole, ...pub } = a.profile
  return {
    id: a.id, kind: a.kind, isDemo: a.isDemo, profile: connected ? { ...pub, contactEmail } : pub,
    openListings: store.listingsOf(a.id).filter((l) => ['open', 'available', 'discussion'].includes(l.status)).length,
    connection: link ? { id: link.id, status: link.status, direction: link.fromId === me.id ? 'out' : 'in' } : null,
    fit: fit ? { themes: fit.themes, support: fit.support, cooperation: fit.cooperation, sameRegion: fit.sameRegion } : null,
  }
}
function conn(store, me, c) {
  const otherId = c.fromId === me.id ? c.toId : c.fromId
  const l = c.listingId ? store.listing(c.listingId) : null
  return { ...c, direction: c.fromId === me.id ? 'out' : 'in', other: brief(store.account(otherId)), listing: l ? { id: l.id, title: l.title } : null }
}
function filtersFrom(url) {
  const g = (k) => (url.searchParams.get(k) ?? '').trim().toLowerCase().slice(0, 100)
  return { q: g('q'), theme: g('theme'), support: g('support'), place: g('place') }
}
function matches(f, x) {
  if (f.q && !x.text.toLowerCase().includes(f.q)) return false
  if (f.theme && !(x.themes ?? []).includes(f.theme)) return false
  if (f.support && !(x.support ?? []).includes(f.support)) return false
  // „ogólnopolski” zasięg pasuje do każdego miejsca
  if (f.place && !x.place.toLowerCase().includes(f.place) && x.reach !== 'krajowy') return false
  return true
}
