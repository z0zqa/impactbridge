/**
 * Trwała baza naborów (wbudowany SQLite w Node 22 – bez dodatkowych zależności).
 * Dane współdzielone: nabory, źródła, wersje, dziennik weryfikacji, pamięć podręczna stron.
 * Dane użytkownika (zapisane nabory, historia wyszukiwań) zawsze filtrowane po user_id.
 */
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

// node:sqlite ładowany przez require – narzędzia testowe (vite-node) nie znają jeszcze tego modułu wbudowanego
let DatabaseSync
try { ({ DatabaseSync } = createRequire(import.meta.url)('node:sqlite')) } catch {
  console.error(`\nImpactBridge: ta wersja Node.js (${process.version}) nie udostępnia wbudowanej bazy SQLite.\nUruchom serwer przez „npm start” / „npm run server” (dodają flagę --experimental-sqlite) albo zainstaluj Node.js 22.13 lub nowszy.\n`)
  process.exit(1)
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS funding_opportunities (
  id TEXT PRIMARY KEY,
  dedupe_key TEXT UNIQUE NOT NULL,
  programme_name TEXT, call_name TEXT, call_reference TEXT, institution TEXT,
  country TEXT, region TEXT, sector TEXT, themes TEXT, eligible_applicants TEXT, informal_groups TEXT,
  deadline TEXT, opening_date TEXT, grant_min REAL, grant_max REAL, currency TEXT, own_contribution TEXT,
  eligibility_rules TEXT, eligible_costs TEXT, ineligible_costs TEXT, required_documents TEXT,
  max_duration TEXT, partnership TEXT, submission_method TEXT, contact TEXT,
  application_form_url TEXT, official_source_url TEXT, documents TEXT,
  status TEXT NOT NULL, verification_status TEXT NOT NULL, status_reason TEXT, conflicts TEXT,
  last_checked_at TEXT, source_metadata TEXT, field_evidence TEXT, form_structure TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY, funding_opportunity_id TEXT NOT NULL, source_type TEXT, source_title TEXT, source_url TEXT,
  registry_id TEXT, official INTEGER, publication_date TEXT, retrieved_at TEXT, source_reliability INTEGER,
  extracted_content_reference TEXT, content_hash TEXT,
  UNIQUE(funding_opportunity_id, source_url)
);
CREATE TABLE IF NOT EXISTS opportunity_versions (
  id TEXT PRIMARY KEY, funding_opportunity_id TEXT NOT NULL, version INTEGER NOT NULL, snapshot TEXT NOT NULL,
  changed_fields TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS verification_log (
  id TEXT PRIMARY KEY, funding_opportunity_id TEXT NOT NULL, checked_at TEXT NOT NULL, outcome TEXT NOT NULL, detail TEXT
);
CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY, funding_opportunity_id TEXT NOT NULL, created_at TEXT NOT NULL, kind TEXT, message TEXT
);
CREATE TABLE IF NOT EXISTS search_history (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, search_query TEXT, filters TEXT, search_timestamp TEXT NOT NULL,
  discovered_opportunity_ids TEXT, diagnostics TEXT
);
CREATE TABLE IF NOT EXISTS saved_opportunities (
  user_id TEXT NOT NULL, funding_opportunity_id TEXT NOT NULL, saved_at TEXT NOT NULL, user_notes TEXT,
  PRIMARY KEY(user_id, funding_opportunity_id)
);
CREATE TABLE IF NOT EXISTS application_links (
  user_id TEXT NOT NULL, application_id TEXT NOT NULL, funding_opportunity_id TEXT NOT NULL, opportunity_version INTEGER, linked_at TEXT NOT NULL,
  PRIMARY KEY(user_id, application_id)
);
CREATE TABLE IF NOT EXISTS page_cache (
  url TEXT PRIMARY KEY, fetched_at TEXT NOT NULL, status INTEGER, content_type TEXT, text TEXT, links TEXT, title TEXT, published TEXT
);
CREATE INDEX IF NOT EXISTS idx_sources_opp ON sources(funding_opportunity_id);
CREATE INDEX IF NOT EXISTS idx_versions_opp ON opportunity_versions(funding_opportunity_id);
`

const JSON_FIELDS = ['themes', 'eligible_applicants', 'eligibility_rules', 'eligible_costs', 'ineligible_costs', 'required_documents', 'documents', 'conflicts', 'source_metadata', 'field_evidence', 'form_structure', 'informal_groups']
export const OPP_FIELDS = ['programme_name', 'call_name', 'call_reference', 'institution', 'country', 'region', 'sector', 'themes', 'eligible_applicants', 'informal_groups', 'deadline', 'opening_date', 'grant_min', 'grant_max', 'currency', 'own_contribution', 'eligibility_rules', 'eligible_costs', 'ineligible_costs', 'required_documents', 'max_duration', 'partnership', 'submission_method', 'contact', 'application_form_url', 'official_source_url', 'documents', 'status', 'verification_status', 'status_reason', 'conflicts', 'last_checked_at', 'source_metadata', 'field_evidence', 'form_structure']

export const uid = (p = '') => `${p}${crypto.randomUUID()}`
const now = () => new Date().toISOString()

function decode(row) {
  if (!row) return null
  const out = { ...row }
  for (const k of JSON_FIELDS) if (typeof out[k] === 'string') { try { out[k] = JSON.parse(out[k]) } catch { /* zostaw */ } }
  return out
}
const enc = (k, v) => (JSON_FIELDS.includes(k) && v != null && typeof v !== 'string' ? JSON.stringify(v) : v ?? null)

const FIELD_PL = { deadline: 'termin składania wniosków', opening_date: 'data otwarcia naboru', status: 'status naboru', grant_min: 'minimalna kwota dotacji', grant_max: 'maksymalna kwota dotacji', eligible_applicants: 'uprawnieni wnioskodawcy' }
const STATUS_PL = { OPEN: 'otwarty', UPCOMING: 'zapowiedziany', CLOSED: 'zamknięty', CANCELLED: 'anulowany', UNVERIFIED: 'niezweryfikowany' }
function fmtValue(k, v, rec) {
  if (v == null || (Array.isArray(v) && !v.length)) return 'brak danych'
  if (k === 'deadline' || k === 'opening_date') { const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  if (k === 'status') return STATUS_PL[v] ?? String(v)
  if (k === 'grant_min' || k === 'grant_max') return `${Number(v).toLocaleString('pl-PL')} ${rec.currency === 'EUR' ? 'EUR' : 'zł'}`
  return Array.isArray(v) ? v.join(', ') : String(v)
}
/** Komunikat o zmianie dla użytkownika – po polsku, bez nazw pól i surowych danych. */
export const alertText = (rec, k, before, after) => `„${rec.call_name ?? rec.programme_name ?? 'Nabór'}” – zmiana: ${FIELD_PL[k] ?? 'opis naboru'} (było: ${fmtValue(k, before, rec)}, jest: ${fmtValue(k, after, rec)}).`

/** Alerty zapisane w starszym, technicznym formacie (nazwy pól, JSON) → komunikat po polsku. */
function readableAlert(a, rec) {
  const m = a.message?.match(/^Zmiana pola „(\w+)”: (.*) → (.*)$/)
  if (m) { const parse = (x) => { try { return JSON.parse(x) } catch { return x } }; return { ...a, message: alertText(rec ?? {}, m[1], parse(m[2]), parse(m[3])) } }
  if (/^Nie udało się odświeżyć źródła:/.test(a.message ?? '')) return { ...a, message: 'Nie udało się odświeżyć źródła – dane mogą być nieaktualne. Sprawdź nabór na stronie grantodawcy.' }
  return a
}

/** Klucz „ten sam nabór”: strona źródłowa + znormalizowana nazwa naboru (bez terminu – termin może się zmienić). */
export const sameCallKey = (r) => (r.official_source_url && r.call_name ? `${String(r.official_source_url).replace(/[#?].*$/, '').replace(/\/$/, '').toLowerCase()}|${String(r.call_name).toLowerCase().replace(/\s+/g, ' ').trim()}` : null)

export function openDb(file = process.env.IMPACTBRIDGE_DB ?? path.resolve('data/impactbridge.sqlite')) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec(SCHEMA)

  const api = {
    raw: db,
    getOpportunity: (id) => decode(db.prepare('SELECT * FROM funding_opportunities WHERE id = ?').get(id)),
    getByKey: (k) => decode(db.prepare('SELECT * FROM funding_opportunities WHERE dedupe_key = ?').get(k)),
    listOpportunities({ status, q, limit = 100 } = {}) {
      let rows = db.prepare('SELECT * FROM funding_opportunities ORDER BY updated_at DESC LIMIT ?').all(limit * 3).map(decode)
      // ten sam nabór zapisany pod starszym kluczem deduplikacji (zmiana formatu klucza) – pokazujemy jeden, najświeższy rekord
      const seen = new Set()
      rows = rows.filter((r) => { const k = sameCallKey(r); if (!k) return true; if (seen.has(k)) return false; seen.add(k); return true })
      if (status) rows = rows.filter((r) => status.split(',').includes(r.status))
      if (q) { const t = q.toLowerCase(); rows = rows.filter((r) => `${r.programme_name} ${r.call_name} ${r.institution} ${(r.themes ?? []).join(' ')}`.toLowerCase().includes(t)) }
      return rows.slice(0, limit)
    },
    /** Zapis z wersjonowaniem: poprzedni stan trafia do opportunity_versions, zmiany krytyczne generują alerty. */
    upsertOpportunity(rec, { critical = ['deadline', 'opening_date', 'status', 'grant_min', 'grant_max', 'eligible_applicants'] } = {}) {
      let existing = api.getByKey(rec.dedupe_key)
      if (!existing) {
        // ten sam nabór pod innym (starszym) kluczem: ta sama strona źródłowa i nazwa naboru
        const k = sameCallKey(rec)
        // nabór kaskadowy KE ma unikalny adres – starsze rekordy (zapisane pod identyfikatorem tematu) aktualizujemy, nie dublujemy
        const cascadeTwin = /\/competitive-calls-cs\//.test(rec.official_source_url ?? '') ? db.prepare('SELECT * FROM funding_opportunities WHERE official_source_url = ?').all(rec.official_source_url).map(decode)[0] : null
        if (cascadeTwin) { db.prepare('UPDATE funding_opportunities SET dedupe_key = ? WHERE id = ?').run(rec.dedupe_key, cascadeTwin.id); existing = { ...cascadeTwin, dedupe_key: rec.dedupe_key } }
        const twin = existing ? null : k ? db.prepare('SELECT * FROM funding_opportunities WHERE official_source_url = ? ORDER BY created_at ASC').all(rec.official_source_url).map(decode).find((r) => sameCallKey(r) === k) : null
        if (twin) { db.prepare('UPDATE funding_opportunities SET dedupe_key = ? WHERE id = ?').run(rec.dedupe_key, twin.id); existing = { ...twin, dedupe_key: rec.dedupe_key } }
      }
      const ts = now()
      if (!existing) {
        const id = uid('opp_')
        const cols = ['id', 'dedupe_key', ...OPP_FIELDS, 'created_at', 'updated_at']
        db.prepare(`INSERT INTO funding_opportunities (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(id, rec.dedupe_key, ...OPP_FIELDS.map((k) => enc(k, rec[k])), ts, ts)
        api.addVersion(id, { ...rec, id }, [])
        return { id, created: true, changed: [] }
      }
      const changed = OPP_FIELDS.filter((k) => !['last_checked_at', 'source_metadata', 'field_evidence', 'form_structure', 'status_reason'].includes(k) && JSON.stringify(existing[k] ?? null) !== JSON.stringify(rec[k] ?? null) && rec[k] !== undefined)
      const merged = { ...existing, ...Object.fromEntries(Object.entries(rec).filter(([, v]) => v !== undefined)) }
      if (existing.form_structure && !rec.form_structure) merged.form_structure = existing.form_structure
      db.prepare(`UPDATE funding_opportunities SET ${OPP_FIELDS.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`).run(...OPP_FIELDS.map((k) => enc(k, merged[k])), ts, existing.id)
      if (changed.length) {
        api.addVersion(existing.id, merged, changed)
        for (const k of changed.filter((c) => critical.includes(c))) api.addAlert(existing.id, 'zmiana', alertText(merged, k, existing[k], merged[k]))
      }
      return { id: existing.id, created: false, changed }
    },
    setFormStructure: (id, form) => db.prepare('UPDATE funding_opportunities SET form_structure = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(form), now(), id),
    addVersion(id, snapshot, changed) {
      const v = (db.prepare('SELECT MAX(version) AS v FROM opportunity_versions WHERE funding_opportunity_id = ?').get(id)?.v ?? 0) + 1
      db.prepare('INSERT INTO opportunity_versions (id, funding_opportunity_id, version, snapshot, changed_fields, created_at) VALUES (?,?,?,?,?,?)').run(uid('ver_'), id, v, JSON.stringify(snapshot), JSON.stringify(changed), now())
      return v
    },
    versions: (id) => db.prepare('SELECT version, changed_fields, created_at, snapshot FROM opportunity_versions WHERE funding_opportunity_id = ? ORDER BY version DESC').all(id).map((r) => ({ ...r, changed_fields: JSON.parse(r.changed_fields ?? '[]'), snapshot: JSON.parse(r.snapshot) })),
    addAlert: (id, kind, message) => db.prepare('INSERT INTO alerts (id, funding_opportunity_id, created_at, kind, message) VALUES (?,?,?,?,?)').run(uid('al_'), id, now(), kind, message),
    alerts: (id) => { const rec = api.getOpportunity(id); return db.prepare('SELECT created_at, kind, message FROM alerts WHERE funding_opportunity_id = ? ORDER BY created_at DESC').all(id).map((a) => readableAlert(a, rec)) },
    alertsFor: (ids) => (ids.length ? db.prepare(`SELECT funding_opportunity_id, created_at, kind, message FROM alerts WHERE funding_opportunity_id IN (${ids.map(() => '?').join(',')}) ORDER BY created_at DESC`).all(...ids).map((a) => readableAlert(a, api.getOpportunity(a.funding_opportunity_id))) : []),
    logVerification: (id, outcome, detail) => db.prepare('INSERT INTO verification_log (id, funding_opportunity_id, checked_at, outcome, detail) VALUES (?,?,?,?,?)').run(uid('vl_'), id, now(), outcome, detail ?? null),
    verificationLog: (id) => db.prepare('SELECT checked_at, outcome, detail FROM verification_log WHERE funding_opportunity_id = ? ORDER BY checked_at DESC LIMIT 20').all(id),
    upsertSource(oppId, s) {
      db.prepare(`INSERT INTO sources (id, funding_opportunity_id, source_type, source_title, source_url, registry_id, official, publication_date, retrieved_at, source_reliability, extracted_content_reference, content_hash)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(funding_opportunity_id, source_url) DO UPDATE SET source_title=excluded.source_title, retrieved_at=excluded.retrieved_at, publication_date=COALESCE(excluded.publication_date, sources.publication_date), extracted_content_reference=excluded.extracted_content_reference, content_hash=excluded.content_hash`)
        .run(uid('src_'), oppId, s.source_type, s.source_title ?? null, s.source_url, s.registry_id ?? null, s.official ? 1 : 0, s.publication_date ?? null, s.retrieved_at ?? now(), s.source_reliability ?? 3, s.extracted_content_reference ?? null, s.content_hash ?? null)
    },
    sources: (id) => db.prepare('SELECT source_type, source_title, source_url, registry_id, official, publication_date, retrieved_at, source_reliability, extracted_content_reference FROM sources WHERE funding_opportunity_id = ? ORDER BY official DESC, source_reliability ASC').all(id).map((s) => ({ ...s, official: !!s.official })),
    // ---- dane użytkownika ----
    addSearch: (userId, q, filters, ids, diagnostics) => { const id = uid('srch_'); db.prepare('INSERT INTO search_history (id, user_id, search_query, filters, search_timestamp, discovered_opportunity_ids, diagnostics) VALUES (?,?,?,?,?,?,?)').run(id, userId, q, JSON.stringify(filters ?? {}), now(), JSON.stringify(ids), JSON.stringify(diagnostics ?? {})); return id },
    searches: (userId) => db.prepare('SELECT id, search_query, filters, search_timestamp, discovered_opportunity_ids FROM search_history WHERE user_id = ? ORDER BY search_timestamp DESC LIMIT 20').all(userId).map((r) => ({ ...r, filters: JSON.parse(r.filters ?? '{}'), discovered_opportunity_ids: JSON.parse(r.discovered_opportunity_ids ?? '[]') })),
    save: (userId, oppId, notes) => db.prepare('INSERT INTO saved_opportunities (user_id, funding_opportunity_id, saved_at, user_notes) VALUES (?,?,?,?) ON CONFLICT(user_id, funding_opportunity_id) DO UPDATE SET user_notes = excluded.user_notes').run(userId, oppId, now(), notes ?? null),
    unsave: (userId, oppId) => db.prepare('DELETE FROM saved_opportunities WHERE user_id = ? AND funding_opportunity_id = ?').run(userId, oppId),
    saved: (userId) => db.prepare('SELECT funding_opportunity_id, saved_at, user_notes FROM saved_opportunities WHERE user_id = ? ORDER BY saved_at DESC').all(userId),
    linkApplication: (userId, appId, oppId, version) => db.prepare('INSERT INTO application_links (user_id, application_id, funding_opportunity_id, opportunity_version, linked_at) VALUES (?,?,?,?,?) ON CONFLICT(user_id, application_id) DO UPDATE SET funding_opportunity_id=excluded.funding_opportunity_id, opportunity_version=excluded.opportunity_version').run(userId, appId, oppId, version ?? null, now()),
    latestVersion: (id) => db.prepare('SELECT MAX(version) AS v FROM opportunity_versions WHERE funding_opportunity_id = ?').get(id)?.v ?? null,
    // ---- pamięć podręczna stron ----
    cacheGet: (url, maxAgeMs) => { const r = db.prepare('SELECT * FROM page_cache WHERE url = ?').get(url); if (!r || Date.now() - Date.parse(r.fetched_at) > maxAgeMs) return null; return { ...r, links: JSON.parse(r.links ?? '[]') } },
    cachePut: (url, p) => db.prepare('INSERT INTO page_cache (url, fetched_at, status, content_type, text, links, title, published) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(url) DO UPDATE SET fetched_at=excluded.fetched_at, status=excluded.status, content_type=excluded.content_type, text=excluded.text, links=excluded.links, title=excluded.title, published=excluded.published').run(url, now(), p.status, p.contentType ?? null, p.text ?? null, JSON.stringify(p.links ?? []), p.title ?? null, p.published ?? null),
    cacheClear: (url) => db.prepare('DELETE FROM page_cache WHERE url = ?').run(url),
  }
  return api
}
