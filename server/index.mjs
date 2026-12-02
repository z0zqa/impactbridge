#!/usr/bin/env node
/**
 * ImpactBridge – bezpieczny serwer AI.
 *
 *   ANTHROPIC_API_KEY=… node server/index.mjs        (port: PORT, domyślnie 8787)
 *
 * - Klucz API wyłącznie w zmiennej środowiskowej serwera – nigdy w kodzie frontendu.
 * - Bez klucza serwer działa: /api/health zwraca ai:false, a aplikacja przechodzi w jawny tryb demonstracyjny.
 * - Każde zadanie ma osobny prompt i schemat (structured outputs); odpowiedź jest walidowana przed zwrotem.
 * - Logi zawierają tylko nazwę zadania, czas i status – bez treści wniosków i danych osobowych.
 * - Serwuje też zbudowaną aplikację z katalogu dist/ (jeden proces w produkcji).
 */
// najpierw plik .env – zanim inne moduły odczytają zmienne środowiskowe
import { createEcbProvider } from './fx/ecb.mjs'
import './env.mjs'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { SYSTEM_BASE, TASKS, keepKnownIds, unsupportedNumbers } from './tasks.mjs'
import { openDb } from './live/db.mjs'
import { createFetcher } from './live/fetcher.mjs'
import { createEcProvider } from './live/providers/ec.mjs'
import { createBraveProvider, createClaudeSearchProvider } from './live/providers/web.mjs'
import { createLiveService } from './live/service.mjs'
import { createLiveAi } from './live/ai.mjs'
import { warsawToIso } from './live/extract.mjs'
import { handleLive, integrationsStatus } from './live/routes.mjs'
import { handleNetwork } from './network/routes.mjs'
import { handleForms } from './forms/routes.mjs'
import { logEvent, recentEvents, lastSuccess } from './live/diagnostics.mjs'
import crypto from 'node:crypto'
import { clientIp, createStatic, securityHeaders } from './http.mjs'
import { rateLimit } from './live/routes.mjs'

/** Panel diagnostyczny tylko dla administratorów: nagłówek X-Admin-Token zgodny z ADMIN_TOKEN. */
function isAdmin(req) {
  const want = process.env.ADMIN_TOKEN
  const got = req.headers['x-admin-token']
  if (!want || typeof got !== 'string' || got.length !== want.length) return false
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want))
}
function adminDiagnostics(live) {
  const db = live.db.raw
  const env = ['ANTHROPIC_API_KEY', 'BRAVE_SEARCH_API_KEY', 'ADMIN_TOKEN', 'IMPACTBRIDGE_MODEL', 'IMPACTBRIDGE_DB', 'LIVE_DIRECT_SOURCES', 'SEARCH_PROVIDER', 'IMPACTBRIDGE_ANTHROPIC_BASE_URL', 'NODE_USE_ENV_PROXY'].map((k) => ({ name: k, set: !!process.env[k] }))
  let database
  try {
    database = { ok: true, opportunities: db.prepare('SELECT status, COUNT(*) AS n FROM funding_opportunities GROUP BY status').all(), sources: db.prepare('SELECT COUNT(*) AS n FROM sources').get().n, versions: db.prepare('SELECT COUNT(*) AS n FROM opportunity_versions').get().n, lastChecked: db.prepare('SELECT MAX(last_checked_at) AS t FROM funding_opportunities').get().t, cachedPages: db.prepare('SELECT COUNT(*) AS n FROM page_cache').get().n }
  } catch (e) { database = { ok: false, error: e.message } }
  const searches = db.prepare('SELECT search_timestamp, diagnostics FROM search_history ORDER BY search_timestamp DESC LIMIT 15').all().map((r) => ({ at: r.search_timestamp, ...JSON.parse(r.diagnostics ?? '{}') }))
  return { server: { node: process.version, port: PORT, apiBase: '/api', model: MODEL }, integrations: live.status(), env, database, knowledge: { indexPath: 'public/knowledge/manifest.json', present: fs.existsSync(path.resolve(here, '../public/knowledge/manifest.json')) }, lastSuccess, events: recentEvents(), searches }
}

const here = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(here, '../dist')
const PORT = Number(process.env.PORT ?? 8787)
/** Edycja: 'pl' (domyślna) albo 'eu' – europejska, po angielsku, tylko źródła UE i ogólnoeuropejskie. */
export const EDITION = process.env.EDITION === 'eu' ? 'eu' : 'pl'
const MODEL = process.env.IMPACTBRIDGE_MODEL ?? 'claude-opus-5-5'
const HAS_KEY = !!process.env.ANTHROPIC_API_KEY
// baseURL podany jawnie: zmienna ANTHROPIC_BASE_URL bywa ustawiona w środowiskach narzędziowych i nie może przekierować ruchu aplikacji
const client = HAS_KEY ? new Anthropic({ baseURL: process.env.IMPACTBRIDGE_ANTHROPIC_BASE_URL ?? 'https://api.anthropic.com' }) : null
const MAX_BODY = 1024 * 1024
const DIRECT = process.env.LIVE_DIRECT_SOURCES !== '0'

/** Zależności usług na żywo – w testach podmieniane (createAppServer), w produkcji z konfiguracji środowiska. */
export function createLiveDeps(over = {}) {
  const db = over.db ?? openDb(over.dbFile)
  const fetcher = over.fetcher ?? createFetcher({ db })
  const ec = over.ec !== undefined ? over.ec : DIRECT ? createEcProvider() : null
  const web = over.web ?? [createBraveProvider(), createClaudeSearchProvider({ client: (process.env.SEARCH_PROVIDER ?? 'auto') !== 'brave' ? client : null })]
  const ai = over.ai !== undefined ? over.ai : createLiveAi({ client, model: MODEL, warsawToIso })
  // serwisy dla NGO odpytujemy tylko z prawdziwym pobieraniem (w testach z podstawionym fetcherem – na żądanie)
  const service = createLiveService({ db, fetcher, ec, web, ai, sources: over.sources, now: over.now, aggregators: over.aggregators ?? (over.fetcher ? false : DIRECT) })
  const directEnabled = over.directEnabled ?? DIRECT
  // tylko w prawdziwym uruchomieniu (nie w testach z podstawionym fetcherem): pierwsze wyszukiwanie nie czeka na wolne strony źródłowe
  if (DIRECT && !over.fetcher && !over.db && process.env.LIVE_WARMUP !== '0') {
    setTimeout(() => { service.warmup().catch(() => {}) }, 1500).unref()
    // strony grantodawców w pamięci podręcznej żyją 6 h – odświeżamy je w tle, żeby wyszukiwanie korzystało z gotowych stron
    setInterval(() => { service.warmup().catch(() => {}) }, 6 * 3600e3 - 5 * 60e3).unref()
  }
  const status = () => integrationsStatus({ hasAi: !!ai, model: MODEL, web, ec, directEnabled })
  // kursy walut: EBC (domyślnie); w testach podmieniane
  const fx = over.fx !== undefined ? over.fx : createEcbProvider()
  return { db, fetcher, service, ai, status, fx }
}

const log = (o) => console.log(JSON.stringify({ t: new Date().toISOString(), ...o }))

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
  res.end(JSON.stringify(body))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error('Za duże zapytanie'), { status: 413 })); req.destroy() } else chunks.push(c) })
    req.on('end', () => {
      let v
      try { v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') } catch { return reject(Object.assign(new Error('Nieprawidłowy JSON'), { status: 400 })) }
      // API przyjmuje tylko obiekty JSON – null, tablica czy liczba to błąd zapytania, a nie błąd serwera
      if (!v || typeof v !== 'object' || Array.isArray(v)) return reject(Object.assign(new Error('Treść zapytania musi być obiektem JSON.'), { status: 400 }))
      resolve(v)
    })
    req.on('error', reject)
  })
}

/** Walidacja i porządkowanie wyniku modelu przed zwróceniem do aplikacji. */
function postValidate(task, out, input) {
  if (task === 'draft-field') {
    const sources = keepKnownIds(out.sources, input)
    const nums = unsupportedNumbers(out.content, { profile: input.profile, project: input.project, answers: input.answers, requirements: input.requirements, field: input.field })
    const verify = [...out.verify, ...nums.map((n) => `Liczba „${n}” nie występuje w danych projektu ani w źródłach – potwierdź ją lub usuń.`)]
    const limit = input.field?.charLimit
    if (limit && out.content.length > limit) verify.push(`Treść ma ${out.content.length} znaków przy limicie ${limit} – użyj „Przeredaguj do limitu”.`)
    return { ...out, sources, verify }
  }
  if (task === 'kb-answer') {
    const citations = keepKnownIds(out.citations, input)
    return citations.length ? { ...out, citations } : { answer: '', citations: [], sufficient: false }
  }
  if (task === 'condense') {
    const fits = out.content.length <= Number(input.limit)
    const nums = unsupportedNumbers(out.content, { text: input.text })
    return { ...out, fits, warnings: nums.map((n) => `Liczba „${n}” nie występowała w tekście źródłowym.`) }
  }
  if (task === 'review-application') return { findings: out.findings.map((f) => ({ ...f, sources: keepKnownIds(f.sources, input) })) }
  if (task === 'budget-support') return { ...out, issues: out.issues.map((i) => ({ ...i, sources: keepKnownIds(i.sources, input) })) }
  if (task === 'check-eligibility') return { checks: out.checks.map((c) => ({ ...c, sources: keepKnownIds(c.sources, input) })) }
  if (task === 'analyze-opportunity') return { ...out, sources: keepKnownIds(out.sources, input) }
  return out
}

/** Język odpowiedzi modelu z nagłówka klienta (interfejs angielski → odpowiedzi po angielsku). */
export const langOf = (req) => (String(req.headers['x-ib-lang'] ?? '').toLowerCase() === 'en' ? 'en' : 'pl')
const LANG_NOTE = { en: 'LANGUAGE: the user interface is in English. Write every user-facing string (content, explanations, questions, warnings) in English, regardless of the language of these instructions. Keep verbatim quotes from source documents in their original language.', pl: '' }

async function runTask(task, input, lang = 'pl') {
  const def = TASKS[task]
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: def.effort, format: betaZodOutputFormat(def.schema) },
    system: [{ type: 'text', text: `${SYSTEM_BASE}\n\n${def.instructions}`, cache_control: { type: 'ephemeral' } }, ...(LANG_NOTE[lang] ? [{ type: 'text', text: LANG_NOTE[lang] }] : [])],
    messages: [{ role: 'user', content: `Input (JSON):\n${JSON.stringify(input)}` }],
  })
  if (response.stop_reason === 'refusal') throw Object.assign(new Error('Model odmówił wykonania zadania. Spróbuj przeformułować treść lub skorzystaj z trybu demonstracyjnego.'), { status: 422 })
  if (response.stop_reason === 'max_tokens') throw Object.assign(new Error('Odpowiedź modelu była zbyt długa i została przerwana. Spróbuj dla mniejszego zakresu.'), { status: 502 })
  if (!response.parsed_output) throw Object.assign(new Error('Model zwrócił odpowiedź w nieoczekiwanym formacie.'), { status: 502 })
  return postValidate(task, response.parsed_output, input)
}

function errorStatus(e) {
  if (e instanceof Anthropic.AuthenticationError) return [500, 'Serwer AI ma nieprawidłowy klucz API.']
  if (e instanceof Anthropic.RateLimitError) return [429, 'Przekroczono limit zapytań do modelu AI – spróbuj za chwilę.']
  if (e instanceof Anthropic.BadRequestError) return [502, 'Model AI odrzucił zapytanie.']
  if (e instanceof Anthropic.APIConnectionError) return [503, 'Brak połączenia z dostawcą modelu AI.']
  if (e instanceof Anthropic.APIError) return [502, `Błąd dostawcy modelu AI (${e.status ?? 'nieznany'}).`]
  return [e.status ?? 500, e.status ? e.message : 'Wewnętrzny błąd serwera AI.']
}

const serveStatic = createStatic(DIST)

export function createAppServer(live = createLiveDeps()) {
 const server = http.createServer(async (req, res) => {
  // nagłówki bezpieczeństwa dla każdej odpowiedzi; żaden błąd w obsłudze zapytania nie może zatrzymać procesu
  for (const [k, v] of Object.entries(securityHeaders(req))) res.setHeader(k, v)
  try { await handle(req, res) } catch (e) {
    log({ route: req.url?.slice(0, 120), status: 500, error: e?.constructor?.name, msg: String(e?.message ?? e).slice(0, 200) })
    if (!res.headersSent) send(res, 500, { error: 'Coś poszło nie tak. Spróbuj ponownie za chwilę.' }); else res.destroy()
  }
 })
 // wolni lub zawieszeni klienci nie trzymają połączeń w nieskończoność
 // keep-alive dłuższy niż u typowych load balancerów (60 s) – inaczej balancer trafia na zamknięte połączenie i zwraca 502
 server.keepAliveTimeout = 65_000
 server.headersTimeout = 66_000
 server.requestTimeout = 120_000
 return server

 async function handle(req, res) {
  let url
  try { url = new URL(req.url, 'http://x') } catch { return send(res, 400, { error: 'Nieprawidłowy adres.' }) }
  if (url.pathname === '/api/health') return send(res, 200, { ok: true, ai: HAS_KEY, edition: EDITION })
  if (url.pathname === '/api/admin/diagnostics') {
    if (!process.env.ADMIN_TOKEN) return send(res, 403, { error: 'Panel administratora nie jest skonfigurowany (ustaw ADMIN_TOKEN na serwerze).' })
    if (!isAdmin(req)) return send(res, 401, { error: 'Brak uprawnień.' })
    return send(res, 200, adminDiagnostics(live))
  }
  try {
    if (await handleForms(req, res, url, { ai: live.ai, send })) return
    if (await handleNetwork(req, res, url, { db: live.db, send, readBody })) return
    if (await handleLive(req, res, url, { ...live, send, readBody })) return
  } catch (e) {
    const [st, message] = errorStatus(e)
    log({ route: url.pathname, status: st, error: e?.constructor?.name })
    logEvent('api', 'error', `${url.pathname}: ${e?.message ?? e}`)
    return send(res, st, { error: st >= 500 ? 'Coś poszło nie tak. Spróbuj ponownie za chwilę.' : message })
  }
  const m = url.pathname.match(/^\/api\/ai\/([a-z-]+)$/)
  if (m) {
    const task = m[1]
    const started = Date.now()
    if (req.method !== 'POST') return send(res, 405, { error: 'Użyj metody POST.' })
    if (!TASKS[task]) return send(res, 404, { error: 'Nieznane zadanie AI.' })
    // każde zadanie to płatne wywołanie modelu – limit na adres, żeby jeden klient nie wyczerpał budżetu
    if (!rateLimit(`ai:${clientIp(req)}`, 30, 10 * 60_000)) return send(res, 429, { error: 'Zbyt wiele zapytań do asystenta – spróbuj za kilka minut.' })
    if (!HAS_KEY) return send(res, 503, { code: 'ai_unavailable', error: 'Ta funkcja asystenta jest teraz niedostępna. Spróbuj ponownie później.' })
    try {
      const input = await readBody(req)
      const out = await runTask(task, input, langOf(req))
      log({ task, ms: Date.now() - started, status: 200 })
      return send(res, 200, out)
    } catch (e) {
      const [status, message] = errorStatus(e)
      log({ task, ms: Date.now() - started, status, error: e?.constructor?.name })
      return send(res, status, { error: message })
    }
  }
  if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'Nie znaleziono.' })
  return serveStatic(req, res, send)
 }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // Za serwerem proxy (firmowa sieć, kontener w chmurze) wbudowany fetch Node'a nie korzysta z HTTPS_PROXY,
  // a wtedy oficjalne źródła (API KE, strony NIW) są nieosiągalne. Uruchamiamy się ponownie z NODE_USE_ENV_PROXY=1
  // (respektuje też NO_PROXY). Wyłączenie: NODE_USE_ENV_PROXY=0.
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy
  if (proxy && process.env.NODE_USE_ENV_PROXY === undefined) {
    const { spawn } = await import('node:child_process')
    const child = spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } })
    for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig))
    child.on('exit', (code, sig) => process.exit(code ?? (sig ? 1 : 0)))
  } else {
    const live = createLiveDeps()
    const server = createAppServer(live)
    server.listen(PORT, () => log({ msg: `ImpactBridge server :${PORT}`, ai: HAS_KEY, model: HAS_KEY ? MODEL : null, proxy: process.env.NODE_USE_ENV_PROXY === '1' }))
    // błąd poza obsługą zapytania (np. w zadaniu w tle) zapisujemy w dzienniku zamiast zatrzymywać serwer
    process.on('unhandledRejection', (e) => log({ msg: 'unhandledRejection', error: String(e?.message ?? e).slice(0, 300) }))
    // łagodne zamknięcie (restart kontenera, wdrożenie): nie przyjmujemy nowych połączeń, kończymy trwające, zamykamy bazę
    let closing = false
    const shutdown = (sig) => {
      if (closing) return
      closing = true
      log({ msg: `Zamykanie (${sig})` })
      server.close(() => { try { live.db.raw?.close?.() } catch { /* baza już zamknięta */ } process.exit(0) })
      server.closeIdleConnections?.()
      setTimeout(() => process.exit(0), 10_000).unref()
    }
    for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => shutdown(sig))
  }
}
