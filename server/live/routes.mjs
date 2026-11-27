/**
 * Trasy API naborów na żywo. Dane użytkownika (zapisane nabory, historia) rozdzielone po identyfikatorze
 * z ciasteczka httpOnly (anonimowy użytkownik – bez zbędnych danych osobowych).
 */
import crypto from 'node:crypto'
import { SOURCES, CATEGORY_LABELS } from './registry.mjs'
import { isStale } from './status.mjs'

const hits = new Map()
/** Prosty limit zapytań w pamięci (na IP i rodzaj operacji). */
export function rateLimit(key, max, windowMs) {
  const t = Date.now()
  const arr = (hits.get(key) ?? []).filter((x) => t - x < windowMs)
  if (arr.length >= max) return false
  arr.push(t); hits.set(key, arr); return true
}

const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '')
const PROFILE_KEYS = ['name', 'orgType', 'city', 'voivodeship', 'mission', 'areas', 'targetGroups', 'activities', 'previousProjects', 'members', 'volunteers', 'ownContribution', 'projectTitle', 'projectProblem', 'projectActivities', 'projectBeneficiaries', 'projectImpact', 'projectBudget', 'fundingNeeded', 'projectLocation', 'projectDurationMonths', 'projectParticipants', 'projectStart', 'registrationNumber']
/** Do serwera trafiają tylko pola profilu potrzebne do dopasowania (bez danych kontaktowych, NIP, rachunku). */
export const cleanProfile = (p) => Object.fromEntries(PROFILE_KEYS.filter((k) => p && p[k] != null && p[k] !== '').map((k) => [k, typeof p[k] === 'string' ? p[k].slice(0, 2000) : p[k]]))

export function userIdFrom(req, res) {
  const m = (req.headers.cookie ?? '').match(/(?:^|;\s*)ib_uid=([a-f0-9-]{36})/)
  if (m) return m[1]
  const id = crypto.randomUUID()
  res.setHeader('Set-Cookie', `ib_uid=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`)
  return id
}

export function integrationsStatus({ hasAi, model, web, ec, directEnabled }) {
  return {
    ai: { connected: hasAi, model: hasAi ? model : null, reason: hasAi ? null : 'Brak zmiennej ANTHROPIC_API_KEY – analiza AI, Grant Copilot i odczyt formularzy są wyłączone.' },
    search: web.map((w) => ({ id: w.id, label: w.label, connected: w.connected, reason: w.reason })),
    sources: { ec: !!ec, registry: directEnabled, note: directEnabled ? 'Oficjalne źródła z rejestru (API Funding & Tenders KE, strony NIW) są odpytywane bezpośrednio.' : 'Bezpośrednie pobieranie źródeł wyłączone (LIVE_DIRECT_SOURCES=0).' },
    live: directEnabled || web.some((w) => w.connected),
  }
}

export async function handleLive(req, res, url, { db, service, ai, send, readBody, status }) {
  const ip = req.socket.remoteAddress ?? 'x'
  const p = url.pathname
  if (!p.startsWith('/api/grants') && !p.startsWith('/api/saved') && !p.startsWith('/api/searches') && !p.startsWith('/api/copilot') && p !== '/api/sources' && p !== '/api/integrations') return false
  const userId = userIdFrom(req, res)

  if (p === '/api/integrations') { send(res, 200, status()); return true }
  if (p === '/api/sources') { send(res, 200, { categories: CATEGORY_LABELS, sources: SOURCES.map(({ follow, ...s }) => ({ ...s, follow: follow ? String(follow) : null })) }); return true }

  if (p === '/api/grants/search' && req.method === 'POST') {
    if (!status().live) { send(res, 503, { code: 'search_unavailable', error: 'Wyszukiwanie na żywo nie jest połączone: brak skonfigurowanej wyszukiwarki ani bezpośrednich źródeł.' }); return true }
    if (!rateLimit(`s:${ip}`, 6, 60000)) { send(res, 429, { error: 'Zbyt wiele wyszukiwań – spróbuj za minutę.' }); return true }
    const body = await readBody(req)
    const filters = typeof body.filters === 'object' && body.filters ? body.filters : {}
    const out = await service.search({ query: str(body.query, 1500), filters, profile: cleanProfile(body.profile), userId })
    send(res, 200, out); return true
  }
  if (p === '/api/grants' && req.method === 'GET') {
    const rows = db.listOpportunities({ status: url.searchParams.get('status') ?? undefined, q: url.searchParams.get('q') ?? undefined, limit: 200 })
    send(res, 200, { results: rows.map((r) => ({ ...r, stale: isStale(r), sources: db.sources(r.id) })) }); return true
  }
  const m = p.match(/^\/api\/grants\/(opp_[a-f0-9-]{36})(\/[a-z-]+)?$/)
  if (m) {
    const id = m[1], action = m[2] ?? ''
    const opp = db.getOpportunity(id)
    if (!opp) { send(res, 404, { error: 'Nie znaleziono naboru.' }); return true }
    if (!action && req.method === 'GET') {
      send(res, 200, { opportunity: service.withMeta(opp), versions: db.versions(id).map(({ snapshot, ...v }) => ({ ...v, deadline: snapshot.deadline, status: snapshot.status, grant_max: snapshot.grant_max })), log: db.verificationLog(id) }); return true
    }
    if (action === '/verify' && req.method === 'POST') {
      // świeży rekord nie jest odpytywany ponownie częściej niż co minutę (ochrona źródeł)
      if (!rateLimit(`v:${id}`, 1, 60000) && !isStale(opp, 0.02)) { send(res, 200, { ok: true, throttled: true, opportunity: service.withMeta(opp), changed: [] }); return true }
      send(res, 200, await service.verify(id)); return true
    }
    if (action === '/eligibility' && req.method === 'POST') {
      if (!ai) { send(res, 503, { code: 'ai_unavailable', error: 'Analiza kwalifikowalności przez AI wymaga klucza ANTHROPIC_API_KEY. Lokalna ocena reguł działa w przeglądarce.' }); return true }
      const body = await readBody(req)
      send(res, 200, await ai.eligibility(service.withMeta(opp), cleanProfile(body.profile))); return true
    }
    if (action === '/form' && req.method === 'POST') {
      if (opp.form_structure) { send(res, 200, { form: opp.form_structure, cached: true }); return true }
      if (!ai) { send(res, 503, { code: 'ai_unavailable', error: 'Odczyt struktury oficjalnego formularza wymaga modelu AI (ANTHROPIC_API_KEY).' }); return true }
      const formDoc = (opp.documents ?? []).find((d) => d.type === 'formularz' && /\.(pdf|docx?)/i.test(d.url)) ?? (opp.application_form_url && /\.(pdf|docx?)/i.test(opp.application_form_url) ? { url: opp.application_form_url, title: 'Formularz' } : null)
      if (!formDoc) { send(res, 404, { code: 'no_form', error: 'W oficjalnych źródłach tego naboru nie znaleziono pliku formularza (wniosek składa się np. w systemie online). Wgraj formularz ręcznie lub wybierz szablon alternatywny.' }); return true }
      const doc = await service.fetchDoc(formDoc.url)
      if (!doc.text) { send(res, 502, { error: `Nie udało się pobrać formularza (${doc.error ?? doc.status}).` }); return true }
      const form = { ...(await ai.readForm(doc)), source_url: formDoc.url, source_title: formDoc.title, read_at: new Date().toISOString() }
      db.setFormStructure(id, form)
      send(res, 200, { form }); return true
    }
    if (action === '/save' && req.method === 'POST') { const b = await readBody(req); db.save(userId, id, str(b.notes, 2000)); send(res, 200, { ok: true }); return true }
    if (action === '/save' && req.method === 'DELETE') { db.unsave(userId, id); send(res, 200, { ok: true }); return true }
    if (action === '/link' && req.method === 'POST') { const b = await readBody(req); db.linkApplication(userId, str(b.applicationId, 80), id, db.latestVersion(id)); send(res, 200, { ok: true, version: db.latestVersion(id) }); return true }
  }
  if (p === '/api/saved' && req.method === 'GET') {
    const saved = db.saved(userId).map((s) => ({ ...s, opportunity: db.getOpportunity(s.funding_opportunity_id) })).filter((s) => s.opportunity)
    const alerts = db.alertsFor(saved.map((s) => s.funding_opportunity_id))
    send(res, 200, { saved: saved.map((s) => ({ ...s, opportunity: { ...s.opportunity, stale: isStale(s.opportunity) } })), alerts }); return true
  }
  if (p === '/api/searches' && req.method === 'GET') { send(res, 200, { searches: db.searches(userId) }); return true }

  if (p === '/api/copilot' && req.method === 'POST') {
    if (!rateLimit(`c:${ip}`, 20, 60000)) { send(res, 429, { error: 'Zbyt wiele pytań – spróbuj za minutę.' }); return true }
    const body = await readBody(req)
    const question = str(body.question, 1500)
    if (!question.trim()) { send(res, 400, { error: 'Pusty komunikat.' }); return true }
    const ids = Array.isArray(body.opportunityIds) ? body.opportunityIds.filter((x) => typeof x === 'string').slice(0, 8) : []
    let records = ids.map((i) => db.getOpportunity(i)).filter(Boolean)
    if (!records.length) {
      const words = question.toLowerCase().split(/[^a-ząćęłńóśźż0-9]+/).filter((w) => w.length > 4)
      records = db.listOpportunities({ limit: 200 }).map((r) => ({ r, s: words.filter((w) => JSON.stringify([r.programme_name, r.call_name, r.themes, r.institution, r.call_reference]).toLowerCase().includes(w.slice(0, 6))).length })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6).map((x) => x.r)
    }
    const slim = records.map((r) => ({ id: r.id, programme_name: r.programme_name, call_name: r.call_name, call_reference: r.call_reference, institution: r.institution, status: r.status, status_reason: r.status_reason, deadline: r.deadline, opening_date: r.opening_date, grant_min: r.grant_min, grant_max: r.grant_max, currency: r.currency, eligible_applicants: r.eligible_applicants, informal_groups: r.informal_groups, own_contribution: r.own_contribution, documents: r.documents, official_source_url: r.official_source_url, field_evidence: r.field_evidence, last_checked_at: r.last_checked_at, conflicts: r.conflicts }))
    const kb = Array.isArray(body.kb) ? body.kb.slice(0, 6).map((k) => ({ id: str(k.id, 120), doc: str(k.doc, 200), page: k.page ?? null, text: str(k.text, 1200) })) : []
    if (!ai) { send(res, 200, { mode: 'bez_ai', message: 'Grant Copilot wymaga modelu AI (ANTHROPIC_API_KEY) – nie udajemy odpowiedzi. Poniżej rekordy z bazy naborów pasujące do pytania; przeczytaj ich źródła.', records: slim }); return true }
    const ans = await ai.copilot(question, { profile: cleanProfile(body.profile), records: slim, kb })
    send(res, 200, { mode: 'ai', ...ans, records: slim, kb }); return true
  }
  send(res, 404, { error: 'Nie znaleziono.' }); return true
}
