/**
 * IMPACTBRIDGE NETWORK – trwałe dane modułu współpracy NGO–firmy–NGO (ten sam plik SQLite co nabory).
 *
 * Konto (NGO albo firma) należy do urządzenia (ciasteczko ib_uid) – prototyp nie ma haseł; jedno urządzenie
 * może mieć kilka kont i przełączać się między nimi. Każdy rekord ma ZAKRES:
 *   - 'real'           – prawdziwe konta użytkowników, widoczne dla wszystkich prawdziwych kont,
 *   - 'demo:<ib_uid>'  – fikcyjny scenariusz demonstracyjny danego urządzenia (można go zresetować).
 * Zapytania zawsze filtrują po zakresie konta, z którego działa użytkownik – dane demo nie mieszają się z prawdziwymi.
 */
import crypto from 'node:crypto'
import VOCAB from '../../src/lib/network/vocab.json' with { type: 'json' }

const SCHEMA = `
CREATE TABLE IF NOT EXISTS net_accounts (
  id TEXT PRIMARY KEY, owner_uid TEXT NOT NULL, scope TEXT NOT NULL, kind TEXT NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 0, profile TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS net_accounts_scope ON net_accounts(scope, kind);
CREATE INDEX IF NOT EXISTS net_accounts_owner ON net_accounts(owner_uid);
CREATE TABLE IF NOT EXISTS net_listings (
  id TEXT PRIMARY KEY, account_id TEXT NOT NULL, scope TEXT NOT NULL, kind TEXT NOT NULL,
  data TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS net_listings_scope ON net_listings(scope, kind);
CREATE TABLE IF NOT EXISTS net_connections (
  id TEXT PRIMARY KEY, scope TEXT NOT NULL, from_id TEXT NOT NULL, to_id TEXT NOT NULL, listing_id TEXT,
  message TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL, responded_at TEXT
);
CREATE INDEX IF NOT EXISTS net_connections_pair ON net_connections(scope, from_id, to_id);
CREATE TABLE IF NOT EXISTS net_messages (
  id TEXT PRIMARY KEY, scope TEXT NOT NULL, pair TEXT NOT NULL, from_id TEXT NOT NULL, to_id TEXT NOT NULL,
  body TEXT NOT NULL, created_at TEXT NOT NULL, read_at TEXT
);
CREATE INDEX IF NOT EXISTS net_messages_pair ON net_messages(scope, pair, created_at);
`

export const THEMES = VOCAB.themes.map((x) => x.id)
export const SUPPORT = VOCAB.support.map((x) => x.id)
export const COOPERATION = VOCAB.cooperation.map((x) => x.id)
export const REACH = VOCAB.reach.map((x) => x.id)
export const VOIVODESHIPS = VOCAB.voivodeships
export const REQUEST_STATUS = VOCAB.requestStatus.map((x) => x.id)
export const OFFER_STATUS = VOCAB.offerStatus.map((x) => x.id)

const now = () => new Date().toISOString()
const id = (p) => `${p}${crypto.randomUUID().slice(0, 13).replace(/-/g, '')}`
const json = (s, d) => { try { return JSON.parse(s) } catch { return d } }
export const pairKey = (a, b) => [a, b].sort().join('|')

/** Błąd walidacji z komunikatem dla użytkownika (status 400/403/404/409). */
export class NetError extends Error { constructor(status, message) { super(message); this.status = status } }

// ---------- walidacja ----------
const text = (v, max, { required = false, label = 'Pole' } = {}) => {
  const s = typeof v === 'string' ? v.replace(/\u0000/g, '').trim() : ''
  if (required && s.length < 2) throw new NetError(400, `${label}: to pole jest wymagane.`)
  if (s.length > max) throw new NetError(400, `${label}: maksymalnie ${max} znaków.`)
  return s
}
const pick = (v, allowed, max = 12) => (Array.isArray(v) ? [...new Set(v.filter((x) => allowed.includes(x)))].slice(0, max) : [])
const one = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback)
const url = (v) => { const s = text(v, 200, { label: 'Strona internetowa' }); if (!s) return ''; const u = /^https?:\/\//i.test(s) ? s : `https://${s}`; try { new URL(u); return u } catch { throw new NetError(400, 'Strona internetowa: nieprawidłowy adres.') } }
const email = (v) => { const s = text(v, 120, { label: 'E-mail' }); if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new NetError(400, 'E-mail: nieprawidłowy adres.'); return s }

export function cleanProfile(kind, p = {}) {
  const base = {
    name: text(p.name, 120, { required: true, label: kind === 'ngo' ? 'Nazwa organizacji' : 'Nazwa firmy' }),
    description: text(p.description, 400, { required: true, label: 'Krótki opis' }),
    city: text(p.city, 80, { label: 'Miejscowość' }),
    voivodeship: one(p.voivodeship, VOIVODESHIPS, ''),
    reach: one(p.reach, REACH, 'lokalny'),
    website: url(p.website),
    contactName: text(p.contactName, 80, { label: 'Osoba kontaktowa' }),
    contactEmail: email(p.contactEmail),
  }
  if (kind === 'ngo') {
    return {
      ...base,
      mission: text(p.mission, 1000, { label: 'Misja' }),
      themes: pick(p.themes, THEMES),
      projects: text(p.projects, 2000, { label: 'Bieżące projekty' }),
      supportNeeded: pick(p.supportNeeded, SUPPORT),
      supportNote: text(p.supportNote, 600, { label: 'Opis potrzeb' }),
      cooperation: pick(p.cooperation, COOPERATION),
      legalForm: text(p.legalForm, 80, { label: 'Forma działalności' }),
    }
  }
  return {
    ...base,
    industry: text(p.industry, 80, { required: true, label: 'Branża' }),
    csrFocus: pick(p.csrFocus, THEMES),
    supportTypes: pick(p.supportTypes, SUPPORT),
    csrNote: text(p.csrNote, 600, { label: 'Opis zaangażowania CSR / ESG' }),
  }
}

export function cleanListing(kind, d = {}) {
  const base = {
    title: text(d.title, 120, { required: true, label: 'Tytuł' }),
    description: text(d.description, 1500, { required: true, label: 'Opis' }),
    supportTypes: pick(d.supportTypes, SUPPORT),
    reach: one(d.reach, REACH, 'lokalny'),
    location: text(d.location, 80, { label: 'Miejsce' }),
  }
  if (!base.supportTypes.length) throw new NetError(400, 'Wybierz co najmniej jeden rodzaj wsparcia.')
  if (kind === 'request') return { ...base, project: text(d.project, 160, { label: 'Projekt lub inicjatywa' }), estimate: text(d.estimate, 120, { label: 'Szacunkowa wartość lub ilość' }) }
  return { ...base, conditions: text(d.conditions, 600, { label: 'Warunki lub ograniczenia' }) }
}

// ---------- magazyn ----------
export function createNetworkStore(db) {
  db.exec(SCHEMA)
  const acc = (r) => (r ? { id: r.id, kind: r.kind, scope: r.scope, isDemo: !!r.is_demo, profile: json(r.profile, {}), createdAt: r.created_at, updatedAt: r.updated_at, ownerUid: r.owner_uid } : null)
  const lst = (r) => (r ? { id: r.id, accountId: r.account_id, kind: r.kind, status: r.status, ...json(r.data, {}), createdAt: r.created_at, updatedAt: r.updated_at } : null)
  const con = (r) => (r ? { id: r.id, fromId: r.from_id, toId: r.to_id, listingId: r.listing_id, message: r.message, status: r.status, createdAt: r.created_at, respondedAt: r.responded_at } : null)

  const s = {
    account: (aid) => acc(db.prepare('SELECT * FROM net_accounts WHERE id = ?').get(aid)),
    accountsOf: (uid, scope) => db.prepare('SELECT * FROM net_accounts WHERE owner_uid = ? AND scope = ? ORDER BY created_at').all(uid, scope).map(acc),
    accountsIn: (scope, kind) => db.prepare(`SELECT * FROM net_accounts WHERE scope = ?${kind ? ' AND kind = ?' : ''} ORDER BY created_at`).all(...(kind ? [scope, kind] : [scope])).map(acc),
    createAccount({ uid, scope, kind, profile, isDemo = false, at }) {
      const aid = id(kind === 'ngo' ? 'ngo_' : 'biz_'), t = at ?? now()
      db.prepare('INSERT INTO net_accounts (id, owner_uid, scope, kind, is_demo, profile, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)').run(aid, uid, scope, kind, isDemo ? 1 : 0, JSON.stringify(profile), t, t)
      return s.account(aid)
    },
    updateProfile(aid, profile) { db.prepare('UPDATE net_accounts SET profile = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(profile), now(), aid); return s.account(aid) },

    listing: (lid) => lst(db.prepare('SELECT * FROM net_listings WHERE id = ?').get(lid)),
    listingsOf: (aid) => db.prepare('SELECT * FROM net_listings WHERE account_id = ? ORDER BY updated_at DESC').all(aid).map(lst),
    listingsIn: (scope, kind) => db.prepare('SELECT * FROM net_listings WHERE scope = ? AND kind = ? ORDER BY updated_at DESC').all(scope, kind).map(lst),
    saveListing({ account, listingId, data, status, at }) {
      const kind = account.kind === 'ngo' ? 'request' : 'offer'
      const allowed = kind === 'request' ? REQUEST_STATUS : OFFER_STATUS
      const st = one(status, allowed, allowed[0]), t = at ?? now()
      if (listingId) {
        const cur = s.listing(listingId)
        if (!cur || cur.accountId !== account.id) throw new NetError(404, 'Nie znaleziono ogłoszenia.')
        db.prepare('UPDATE net_listings SET data = ?, status = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(data), st, t, listingId)
        return s.listing(listingId)
      }
      const lid = id(kind === 'request' ? 'req_' : 'off_')
      db.prepare('INSERT INTO net_listings (id, account_id, scope, kind, data, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)').run(lid, account.id, account.scope, kind, JSON.stringify(data), st, t, t)
      return s.listing(lid)
    },

    connection: (cid) => con(db.prepare('SELECT * FROM net_connections WHERE id = ?').get(cid)),
    /** Aktywne (oczekujące lub zaakceptowane) połączenie między dwoma kontami – w dowolnym kierunku. */
    activeBetween: (a, b) => con(db.prepare("SELECT * FROM net_connections WHERE ((from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?)) AND status IN ('pending','accepted') ORDER BY created_at DESC").get(a, b, b, a)),
    connectionsOf: (aid) => db.prepare('SELECT * FROM net_connections WHERE from_id = ? OR to_id = ? ORDER BY created_at DESC').all(aid, aid).map(con),
    createConnection({ from, to, message, listingId, at }) {
      if (from.id === to.id) throw new NetError(400, 'Nie można wysłać zaproszenia do własnego konta.')
      if (from.scope !== to.scope) throw new NetError(404, 'Nie znaleziono organizacji.')
      const existing = s.activeBetween(from.id, to.id)
      if (existing) throw new NetError(409, existing.status === 'accepted' ? 'Współpracujecie już z tą organizacją – napisz wiadomość.' : existing.fromId === from.id ? 'Zaproszenie do tej organizacji już czeka na odpowiedź.' : 'Ta organizacja wysłała Ci już zaproszenie – odpowiedz na nie w zakładce zaproszeń.')
      if (listingId) { const l = s.listing(listingId); if (!l || l.accountId !== to.id) listingId = null }
      const cid = id('con_')
      db.prepare('INSERT INTO net_connections (id, scope, from_id, to_id, listing_id, message, status, created_at) VALUES (?,?,?,?,?,?,?,?)').run(cid, from.scope, from.id, to.id, listingId ?? null, message, 'pending', at ?? now())
      return s.connection(cid)
    },
    respond(cid, account, action, at) {
      const c = s.connection(cid)
      if (!c || c.toId !== account.id) throw new NetError(404, 'Nie znaleziono zaproszenia.')
      if (c.status !== 'pending') throw new NetError(409, 'Na to zaproszenie już odpowiedziano.')
      db.prepare('UPDATE net_connections SET status = ?, responded_at = ? WHERE id = ?').run(action === 'accept' ? 'accepted' : 'declined', at ?? now(), cid)
      return s.connection(cid)
    },

    messages: (scope, a, b) => db.prepare('SELECT * FROM net_messages WHERE scope = ? AND pair = ? ORDER BY created_at, rowid').all(scope, pairKey(a, b)).map((r) => ({ id: r.id, fromId: r.from_id, toId: r.to_id, body: r.body, createdAt: r.created_at, readAt: r.read_at })),
    addMessage({ from, to, body, at }) {
      const mid = id('msg_')
      db.prepare('INSERT INTO net_messages (id, scope, pair, from_id, to_id, body, created_at) VALUES (?,?,?,?,?,?,?)').run(mid, from.scope, pairKey(from.id, to.id), from.id, to.id, body, at ?? now())
      return mid
    },
    markRead: (scope, me, other) => db.prepare('UPDATE net_messages SET read_at = ? WHERE scope = ? AND pair = ? AND to_id = ? AND read_at IS NULL').run(now(), scope, pairKey(me, other), me),
    conversations(account) {
      const rows = db.prepare('SELECT pair, MAX(created_at) AS last_at, COUNT(*) AS n, SUM(CASE WHEN to_id = ? AND read_at IS NULL THEN 1 ELSE 0 END) AS unread FROM net_messages WHERE scope = ? AND (from_id = ? OR to_id = ?) GROUP BY pair ORDER BY last_at DESC').all(account.id, account.scope, account.id, account.id)
      return rows.map((r) => {
        const other = r.pair.split('|').find((x) => x !== account.id)
        const last = db.prepare('SELECT * FROM net_messages WHERE scope = ? AND pair = ? ORDER BY created_at DESC, rowid DESC LIMIT 1').get(account.scope, r.pair)
        return { otherId: other, lastAt: r.last_at, count: r.n, unread: r.unread, last: { body: last.body, fromId: last.from_id } }
      })
    },
    unreadCount: (account) => db.prepare('SELECT COUNT(*) AS n FROM net_messages WHERE scope = ? AND to_id = ? AND read_at IS NULL').get(account.scope, account.id).n,

    /** Usuwa cały scenariusz demonstracyjny urządzenia (konta, ogłoszenia, zaproszenia, wiadomości). */
    clearScope(scope) {
      if (!scope.startsWith('demo:')) throw new Error('Można wyczyścić tylko zakres demonstracyjny.')
      for (const t of ['net_messages', 'net_connections', 'net_listings', 'net_accounts']) db.prepare(`DELETE FROM ${t} WHERE scope = ?`).run(scope)
    },
  }
  return s
}

/**
 * Proste, wyjaśnialne dopasowanie (bez „silnika rekomendacji”): wspólne obszary tematyczne,
 * zgodność potrzeb NGO z rodzajami wsparcia firmy, zasięg geograficzny. Zwraca też powody.
 */
export function fitBetween(me, other) {
  const a = me.profile, b = other.profile
  const myThemes = me.kind === 'ngo' ? a.themes ?? [] : a.csrFocus ?? []
  const theirThemes = other.kind === 'ngo' ? b.themes ?? [] : b.csrFocus ?? []
  const themes = myThemes.filter((t) => theirThemes.includes(t))
  let support = []
  if (me.kind === 'ngo' && other.kind === 'business') support = (a.supportNeeded ?? []).filter((x) => (b.supportTypes ?? []).includes(x))
  if (me.kind === 'business' && other.kind === 'ngo') support = (b.supportNeeded ?? []).filter((x) => (a.supportTypes ?? []).includes(x))
  const coop = me.kind === 'ngo' && other.kind === 'ngo' ? (a.cooperation ?? []).filter((x) => (b.cooperation ?? []).includes(x)) : []
  const sameRegion = !!a.voivodeship && a.voivodeship === b.voivodeship
  const national = a.reach === 'krajowy' || b.reach === 'krajowy'
  const score = themes.length * 2 + support.length * 3 + coop.length * 2 + (sameRegion ? 2 : national ? 1 : 0)
  return { score, themes, support, cooperation: coop, sameRegion }
}
