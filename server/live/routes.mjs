import { clientIp, isHttps } from '../http.mjs'
/**
 * Trasy API naborów na żywo. Dane użytkownika (zapisane nabory, historia) rozdzielone po identyfikatorze
 * z ciasteczka httpOnly (anonimowy użytkownik – bez zbędnych danych osobowych).
 */
import crypto from 'node:crypto'
import { SOURCES, CATEGORY_LABELS, sourcesForCountry, localized } from './registry.mjs'
import { FUNDER_TYPES, FUNDER_TYPES_EN } from './funders.mjs'
import { CONCEPT_LABELS, CONCEPT_LABELS_EN } from './queries.mjs'
import { EU_CODES } from './eu.mjs'
import { isStale } from './status.mjs'
import { localizeAlerts, localizeOpp } from './localize.mjs'
import { passagesForOpportunity } from './passages.mjs'
import { logEvent, markSuccess } from './diagnostics.mjs'
import { verifyOrganization } from './registers.mjs'

const hits = new Map()
/** Prosty limit zapytań w pamięci (na IP i rodzaj operacji). */
export function rateLimit(key, max, windowMs) {
  const t = Date.now()
  const arr = (hits.get(key) ?? []).filter((x) => t - x < windowMs)
  if (arr.length >= max) return false
  arr.push(t); hits.set(key, arr); return true
}
// sprzątanie: wpisy starsze niż najdłuższe okno (1 h) – mapa nie rośnie bez końca przy długim działaniu serwera
setInterval(() => { const t = Date.now(); for (const [k, arr] of hits) if (!arr.length || t - arr[arr.length - 1] > 3600e3) hits.delete(k) }, 10 * 60_000).unref()

const str = (v, max = 2000) => (typeof v === 'string' ? v.slice(0, max) : '')
const PROFILE_KEYS = ['name', 'orgType', 'city', 'voivodeship', 'country', 'mission', 'areas', 'targetGroups', 'activities', 'previousProjects', 'members', 'volunteers', 'ownContribution', 'projectTitle', 'projectProblem', 'projectActivities', 'projectBeneficiaries', 'projectImpact', 'projectBudget', 'fundingNeeded', 'projectLocation', 'projectDurationMonths', 'projectParticipants', 'projectStart', 'registrationNumber']
/** Do serwera trafiają tylko pola profilu potrzebne do dopasowania (bez danych kontaktowych, NIP, rachunku). */
/** Kontekst projektu z bazy treści (tytuł, działania, rezultaty, budżet); `illustrative` = dane scenariusza demonstracyjnego. */
export function cleanProject(x) {
  if (!x || typeof x !== 'object') return null
  const t = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '')
  return {
    title: t(x.title, 200), mission: t(x.mission, 800), problem: t(x.problem, 1500), activities: t(x.activities, 1500), beneficiaries: t(x.beneficiaries, 600),
    location: t(x.location, 200), objectives: t(x.objectives, 1200), results: t(x.results, 1200), fundingNeeded: Number(x.fundingNeeded) || null,
    budget: Array.isArray(x.budget) ? x.budget.slice(0, 30).map((b) => ({ name: t(b?.name, 120), amount: Number(b?.amount) || 0 })) : [],
    budgetTotal: Number(x.budgetTotal) || 0,
    illustrative: !!x.illustrative,
    note: x.illustrative ? 'ILLUSTRATIVE DEMO DATA: this organisation, project, budget and targets are fictional. Never present them as verified facts or measured results; say they are illustrative.' : undefined,
  }
}

export const cleanProfile = (p) => Object.fromEntries(PROFILE_KEYS.filter((k) => p && p[k] != null && p[k] !== '').map((k) => [k, typeof p[k] === 'string' ? p[k].slice(0, 2000) : p[k]]))

/** Kraj organizacji (kod ISO państwa UE) i język interfejsu – z nagłówków klienta; domyślnie Polska i polski. */
export function regionOf(req) {
  const c = String(req.headers['x-ib-country'] ?? '').toUpperCase()
  return { country: EU_CODES.has(c) ? c : 'PL', lang: String(req.headers['x-ib-lang'] ?? '').toLowerCase() === 'en' ? 'en' : 'pl' }
}

export function userIdFrom(req, res) {
  const m = (req.headers.cookie ?? '').match(/(?:^|;\s*)ib_uid=([a-f0-9-]{36})/)
  if (m) return m[1]
  const id = crypto.randomUUID()
  res.setHeader('Set-Cookie', `ib_uid=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${isHttps(req) ? '; Secure' : ''}`)
  return id
}

export function integrationsStatus({ hasAi, model, web, ec, directEnabled }) {
  return {
    ai: { connected: hasAi, model: hasAi ? model : null, reason: hasAi ? null : 'Brak zmiennej ANTHROPIC_API_KEY – analiza AI, Asystent grantowy i odczyt formularzy są wyłączone.' },
    search: web.map((w) => ({ id: w.id, label: w.label, connected: w.connected, reason: w.reason })),
    sources: { ec: !!ec, registry: directEnabled, note: directEnabled ? 'Oficjalne źródła z rejestru (API Funding & Tenders KE, strony NIW) są odpytywane bezpośrednio.' : 'Bezpośrednie pobieranie źródeł wyłączone (LIVE_DIRECT_SOURCES=0).' },
    live: directEnabled || web.some((w) => w.connected),
  }
}

export async function handleLive(req, res, url, { db, service, ai, send, readBody, status, fx = null }) {
  const ip = clientIp(req)
  const p = url.pathname
  if (!p.startsWith('/api/grants') && p !== '/api/fx' && !p.startsWith('/api/saved') && !p.startsWith('/api/searches') && !p.startsWith('/api/copilot') && p !== '/api/assistant' && p !== '/api/sources' && p !== '/api/funders' && p !== '/api/integrations' && p !== '/api/registry/verify') return false
  const userId = userIdFrom(req, res)
  const { country, lang } = regionOf(req)
  const t = (pl, en) => (lang === 'en' ? en : pl)

  if (p === '/api/fx') {
    // kursy referencyjne EBC (jednostki waluty za 1 EUR) z datą i źródłem; ?date=YYYY-MM-DD → kurs historyczny.
    // Brak kursu lub awaria źródła → { rates: null } i powód – klient pokazuje ostrzeżenie zamiast zgadywać kurs.
    const date = url.searchParams.get('date')
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) { send(res, 400, { error: t('Nieprawidłowa data.', 'Invalid date.') }); return true }
    if (!fx) { send(res, 200, { rates: null, reason: 'not_configured' }); return true }
    try {
      const table = await fx.rates(date)
      send(res, 200, table ? table : { rates: null, reason: 'missing', requestedDate: date })
    } catch (e) { logEvent('kursy', 'warn', `EBC: ${e.message}`); send(res, 200, { rates: null, reason: 'unavailable', requestedDate: date }) }
    return true
  }
  if (p === '/api/registry/verify' && req.method === 'POST') {
    // tylko publiczne numery rejestrowe organizacji (NIP, KRS) – bez danych osobowych
    if (!rateLimit(`r:${ip}`, 10, 60000)) { send(res, 429, { error: 'Zbyt wiele sprawdzeń – spróbuj za minutę.' }); return true }
    const b = await readBody(req)
    const out = await verifyOrganization({ nip: str(b.nip, 20), krs: str(b.krs, 20) })
    for (const s2 of out.sources.filter((x) => x.status === 'unavailable')) logEvent('rejestry', 'warn', `${s2.source}: ${s2.reason}`)
    send(res, 200, { ...out, sources: out.sources.map(({ reason, ...x }) => ({ ...x, unavailableReason: x.status === 'unavailable' ? (/przerwa techniczna/.test(reason ?? '') ? 'przerwa techniczna w rejestrze' : 'rejestr chwilowo niedostępny') : undefined })) })
    return true
  }
  if (p === '/api/integrations') {
    // dla użytkownika tylko informacja, CO działa – bez nazw dostawców, modeli i zmiennych środowiskowych (te są w panelu administratora)
    const st = status()
    send(res, 200, { assistant: !!st.ai.connected, liveSearch: !!st.live, webSearch: st.search.some((x) => x.connected), officialSources: !!st.sources.registry })
    return true
  }
  if (p === '/api/funders') {
    // katalog grantodawców dla użytkownika: tylko źródła z adresem strony (bez agregatorów i szczegółów technicznych)
    // tylko źródła właściwe dla kraju organizacji (Polska: katalog polski + UE; inny kraj: źródła krajowe + UE)
    const funders = sourcesForCountry(country).filter((s) => s.url && s.type).map((x) => localized(x, lang)).map((s) => ({ id: s.id, name: s.name, type: s.type, url: s.url, region: s.region ?? null, country: s.country, themes: s.themes ?? [], tags: s.tags ?? [], applicants: s.applicants ?? null, note: s.note ?? null, tracked: s.kind === 'crawl' || s.kind === 'ec_api', verified: s.verified ?? null }))
    send(res, 200, { country, funders, types: lang === 'en' ? FUNDER_TYPES_EN : FUNDER_TYPES, themes: lang === 'en' ? CONCEPT_LABELS_EN : CONCEPT_LABELS }); return true
  }
  if (p === '/api/sources') { send(res, 200, { categories: CATEGORY_LABELS, sources: SOURCES.map(({ follow, ...s }) => ({ ...s, follow: follow ? String(follow) : null })) }); return true }

  if (p === '/api/grants/search' && req.method === 'POST') {
    if (!status().live) { send(res, 503, { code: 'search_unavailable', error: t('Wyszukiwanie naborów jest teraz niedostępne. Spróbuj ponownie później.', 'Grant search is unavailable right now. Please try again later.') }); return true }
    if (!rateLimit(`s:${ip}`, 6, 60000)) { send(res, 429, { error: t('Zbyt wiele wyszukiwań – spróbuj za minutę.', 'Too many searches – try again in a minute.') }); return true }
    const body = await readBody(req)
    const filters = { ...(typeof body.filters === 'object' && body.filters ? body.filters : {}), country }
    const out = await service.search({ query: str(body.query, 1500), filters, profile: cleanProfile(body.profile), userId })
    logEvent('wyszukiwanie', 'info', `Czas etapów (ms): ${JSON.stringify(out.diagnostics.timings ?? {})}`)
    for (const e of out.diagnostics.errors) logEvent('wyszukiwanie', 'warn', `${e.provider ?? e.url}: ${e.error}`)
    markSuccess('wyszukiwanie')
    // użytkownik dostaje wyniki i zakres przeszukanych źródeł – bez szczegółów technicznych
    out.diagnostics = { providers: out.diagnostics.providers, unavailable: out.diagnostics.unavailable.map((u) => ({ provider: u.provider, ...(u.connection ? { connection: true } : {}) })), errors: [], queries: (out.diagnostics.queries ?? []).map((q) => ({ query: q.query, results: q.results })), rejected: (out.diagnostics.rejected ?? []).length, aggregators: out.diagnostics.aggregators ?? [] }
    // teksty generowane przez serwer (powód statusu, program UE, instytucja…) w języku interfejsu
    out.results = out.results.map((r) => localizeOpp(r, lang))
    send(res, 200, out); return true
  }
  if (p === '/api/grants' && req.method === 'GET') {
    // nabory właściwe dla kraju organizacji: krajowe (ten kraj) i programy UE; rekordy bez kraju traktujemy jak polskie (dane sprzed edycji europejskiej)
    const inCountry = (r) => r.country === 'UE' || r.country === 'EU' || (r.country ?? 'PL') === country
    const rows = db.listOpportunities({ status: url.searchParams.get('status') ?? undefined, q: url.searchParams.get('q') ?? undefined, limit: 400 }).filter(inCountry).slice(0, 200)
    send(res, 200, { results: rows.map((r) => localizeOpp({ ...r, stale: isStale(r), sources: db.sources(r.id) }, lang)) }); return true
  }
  const m = p.match(/^\/api\/grants\/(opp_[a-f0-9-]{36})(\/[a-z-]+)?$/)
  if (m) {
    const id = m[1], action = m[2] ?? ''
    const opp = db.getOpportunity(id)
    if (!opp) { send(res, 404, { error: t('Nie znaleziono naboru.', 'Call not found.') }); return true }
    if (!action && req.method === 'GET') {
      send(res, 200, { opportunity: localizeOpp(service.withMeta(opp), lang), versions: db.versions(id).map(({ snapshot, ...v }) => ({ ...v, deadline: snapshot.deadline, status: snapshot.status, grant_max: snapshot.grant_max })), log: db.verificationLog(id) }); return true
    }
    if (action === '/verify' && req.method === 'POST') {
      // świeży rekord nie jest odpytywany ponownie częściej niż co minutę (ochrona źródeł)
      if (!rateLimit(`v:${id}`, 1, 60000) && !isStale(opp, 0.02)) { send(res, 200, { ok: true, throttled: true, opportunity: localizeOpp(service.withMeta(opp), lang), changed: [] }); return true }
      const v = await service.verify(id)
      send(res, 200, { ...v, opportunity: localizeOpp(v.opportunity, lang) }); return true
    }
    if (action === '/eligibility' && req.method === 'POST') {
      if (!ai) { send(res, 503, { code: 'ai_unavailable', error: 'Szczegółowa analiza jest teraz niedostępna. Ocena warunków na stronie naboru nadal działa.' }); return true }
      const body = await readBody(req)
      send(res, 200, await ai.eligibility(service.withMeta(opp), cleanProfile(body.profile), lang)); return true
    }
    if (action === '/form' && req.method === 'POST') {
      if (opp.form_structure) { send(res, 200, { form: opp.form_structure, cached: true }); return true }
      if (!ai) { send(res, 503, { code: 'ai_unavailable', error: 'Automatyczne odczytanie formularza jest teraz niedostępne. Możesz skorzystać z szablonu alternatywnego.' }); return true }
      const formDoc = (opp.documents ?? []).find((d) => d.type === 'formularz' && /\.(pdf|docx?)/i.test(d.url)) ?? (opp.application_form_url && /\.(pdf|docx?)/i.test(opp.application_form_url) ? { url: opp.application_form_url, title: 'Formularz' } : null)
      if (!formDoc) { send(res, 404, { code: 'no_form', error: 'W oficjalnych źródłach tego naboru nie znaleziono pliku formularza (wniosek składa się np. w systemie online). Wgraj formularz ręcznie lub wybierz szablon alternatywny.' }); return true }
      const doc = await service.fetchDoc(formDoc.url)
      if (!doc.text) { logEvent('formularz', 'error', `Pobranie formularza nie powiodło się: ${formDoc.url} (${doc.error ?? doc.status})`); send(res, 502, { error: 'Nie udało się pobrać formularza ze strony grantodawcy. Spróbuj ponownie później.' }); return true }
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
    send(res, 200, { saved: saved.map((s) => ({ ...s, opportunity: localizeOpp({ ...s.opportunity, stale: isStale(s.opportunity) }, lang) })), alerts: localizeAlerts(alerts, lang) }); return true
  }
  if (p === '/api/searches' && req.method === 'GET') { send(res, 200, { searches: db.searches(userId) }); return true }

  if ((p === '/api/assistant' || p === '/api/copilot') && req.method === 'POST') {
    if (!rateLimit(`c:${ip}`, 20, 60000)) { send(res, 429, { error: t('Zbyt wiele pytań – spróbuj za minutę.', 'Too many questions – try again in a minute.') }); return true }
    const body = await readBody(req)
    const question = str(body.question, 1500)
    if (!question.trim()) { send(res, 400, { error: t('Pusty komunikat.', 'Empty message.') }); return true }
    const ctx = typeof body.context === 'object' && body.context ? body.context : {}
    const profile = cleanProfile(body.profile)
    const field = ctx.field && typeof ctx.field === 'object' ? { label: str(ctx.field.label, 300), text: str(ctx.field.text, 6000), limit: Number(ctx.field.limit) || null } : null
    // poprawa konkretnego fragmentu wniosku
    if (field?.text && /(popraw|przeredaguj|skróć|ulepsz|zredaguj|uprość|improve|rewrite|shorten|edit|simplify|polish)/i.test(question)) {
      if (!ai) { send(res, 200, { mode: 'niedostepny', message: t('Poprawianie tekstu przez asystenta jest teraz niedostępne. Możesz edytować odpowiedź ręcznie – kontrola jakości wskaże ogólniki i przekroczony limit.', 'Text improvement by the assistant is unavailable right now. You can edit the answer manually – the quality check will flag vague wording and exceeded limits.') }); return true }
      try { const out = await ai.improveText(field.text, question, { profile, limit: field.limit, lang }); markSuccess('ai'); send(res, 200, { mode: 'popraw', field: field.label, ...out }) } catch (e) { logEvent('ai', 'error', e.message, { route: p }); send(res, 200, { mode: 'niedostepny', message: t('Asystent jest chwilowo niedostępny. Spróbuj ponownie za chwilę.', 'The assistant is temporarily unavailable. Try again in a moment.') }) }
      return true
    }
    const ids = [...new Set([...(Array.isArray(body.opportunityIds) ? body.opportunityIds : []), ...(typeof ctx.opportunityId === 'string' ? [ctx.opportunityId] : [])])].filter((x) => typeof x === 'string').slice(0, 8)
    let records = ids.map((i) => db.getOpportunity(i)).filter(Boolean)
    if (!records.length) {
      const words = question.toLowerCase().split(/[^a-ząćęłńóśźżäöüßéèàùâêîôûçñõãáíóú0-9]+/).filter((w) => w.length > 4)
      records = db.listOpportunities({ limit: 400 }).filter((r) => r.country === 'UE' || r.country === 'EU' || (r.country ?? 'PL') === country).map((r) => ({ r, s: words.filter((w) => JSON.stringify([r.programme_name, r.call_name, r.themes, r.institution, r.call_reference]).toLowerCase().includes(w.slice(0, 6))).length })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 6).map((x) => x.r)
    }
    const focus = typeof ctx.opportunityId === 'string' ? db.getOpportunity(ctx.opportunityId) : records.length === 1 ? records[0] : null
    let passages = []
    if (focus) { try { passages = await passagesForOpportunity(focus, question, service.fetcher) } catch (e) { logEvent('dokumenty', 'error', e.message) } }
    const slim = records.map((r) => ({ id: r.id, programme_name: r.programme_name, call_name: r.call_name, call_reference: r.call_reference, institution: r.institution, status: r.status, status_reason: r.status_reason, deadline: r.deadline, opening_date: r.opening_date, grant_min: r.grant_min, grant_max: r.grant_max, currency: r.currency, eligible_applicants: r.eligible_applicants, informal_groups: r.informal_groups, own_contribution: r.own_contribution, documents: r.documents, official_source_url: r.official_source_url, field_evidence: r.field_evidence, last_checked_at: r.last_checked_at, conflicts: r.conflicts }))
    const kb = Array.isArray(body.kb) ? body.kb.slice(0, 6).map((k) => ({ id: str(k.id, 120), doc: str(k.doc, 200), page: k.page ?? null, text: str(k.text, 1200) })) : []
    if (!ai) { send(res, 200, { mode: 'zrodla', message: focus ? t('Asystent nie może teraz sformułować odpowiedzi. Poniżej fragmenty oficjalnych dokumentów tego naboru, które dotyczą pytania.', 'The assistant cannot formulate an answer right now. Below are excerpts from this call’s official documents relevant to the question.') : t('Asystent nie może teraz sformułować odpowiedzi. Poniżej nabory i fragmenty dokumentów, które dotyczą pytania.', 'The assistant cannot formulate an answer right now. Below are calls and document excerpts relevant to the question.'), records: slim, passages, kb, focusId: focus?.id ?? null }); return true }
    try {
      const ans = await ai.copilot(question, { profile, records: slim, kb, passages, context: { page: str(ctx.page, 60), field: field?.label ?? null, focus: focus?.call_name ?? null, project: cleanProject(ctx.project) }, lang })
      markSuccess('ai')
      send(res, 200, { mode: 'ai', ...ans, records: slim, kb, passages, focusId: focus?.id ?? null })
    } catch (e) {
      logEvent('ai', 'error', e.message, { route: p })
      send(res, 200, { mode: 'zrodla', message: t('Asystent jest chwilowo niedostępny. Poniżej fragmenty dokumentów, które dotyczą pytania.', 'The assistant is temporarily unavailable. Below are document excerpts relevant to the question.'), records: slim, passages, kb, focusId: focus?.id ?? null })
    }
    return true
  }
  send(res, 404, { error: 'Nie znaleziono.' }); return true
}
