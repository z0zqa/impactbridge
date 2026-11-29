/**
 * Warstwa HTTP gotowa do produkcji (bez zależności zewnętrznych):
 * - nagłówki bezpieczeństwa (CSP z hashami skryptów inline z index.html, ochrona przed osadzaniem w ramce, nosniff…),
 * - serwowanie zbudowanej aplikacji z kompresją gzip, długim cache dla plików z hashem i 404 dla brakujących plików,
 * - adres klienta z uwzględnieniem zaufanego proxy (TRUST_PROXY=1 tylko za własnym reverse proxy).
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'

const TRUST_PROXY = process.env.TRUST_PROXY === '1'

/** Adres klienta do limitów zapytań. X-Forwarded-For bierzemy pod uwagę tylko za zaufanym proxy (inaczej łatwo go podrobić). */
export function clientIp(req) {
  if (TRUST_PROXY) {
    const xff = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim()
    if (xff) return xff
  }
  return req.socket?.remoteAddress ?? 'x'
}
/** Czy połączenie z przeglądarką jest szyfrowane (bezpośrednio albo przez zaufane proxy). */
export const isHttps = (req) => Boolean(req.socket?.encrypted) || (TRUST_PROXY && String(req.headers['x-forwarded-proto'] ?? '').split(',')[0].trim() === 'https')

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
}
/** Nagłówki bezpieczeństwa dla każdej odpowiedzi (API i plików). */
export function securityHeaders(req) {
  return isHttps(req) ? { ...BASE_HEADERS, 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' } : { ...BASE_HEADERS }
}

/** CSP dla strony: tylko własne skrypty (+ hash skryptu motywu inline), bez zewnętrznych źródeł. */
function cspFor(html) {
  const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`)
  return [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(' ')}`.trim(),
    // style w atrybutach (React, szerokości pasków postępu) wymagają 'unsafe-inline' dla stylów – skrypty pozostają zablokowane
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8', '.map': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.pdf': 'application/pdf', '.wasm': 'application/wasm',
}
const COMPRESSIBLE = /^(text\/|application\/(json|manifest\+json|javascript)|image\/svg\+xml)/

/** Serwowanie zbudowanej aplikacji (dist/) – wynik kompresji trzymamy w pamięci (pliki z hashem się nie zmieniają). */
export function createStatic(distDir) {
  const root = path.resolve(distDir)
  const cache = new Map() // ścieżka → { mtime, body, gz, csp }
  function load(file) {
    const st = fs.statSync(file)
    const hit = cache.get(file)
    if (hit && hit.mtime === st.mtimeMs) return hit
    const body = fs.readFileSync(file)
    const type = MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
    const gz = COMPRESSIBLE.test(type) && body.length > 1024 ? zlib.gzipSync(body, { level: 9 }) : null
    const entry = { mtime: st.mtimeMs, body, gz, type, csp: type.startsWith('text/html') ? cspFor(body.toString('utf8')) : null, etag: `"${crypto.createHash('sha1').update(body).digest('base64url').slice(0, 20)}"` }
    cache.set(file, entry)
    return entry
  }
  return function serveStatic(req, res, send) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Metoda niedozwolona.' }, { Allow: 'GET, HEAD' })
    if (!fs.existsSync(root)) return send(res, 404, { error: 'Brak zbudowanej aplikacji (npm run build).' })
    let pathname
    try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname) } catch { return send(res, 400, { error: 'Nieprawidłowy adres.' }) }
    if (pathname.includes('\0')) return send(res, 400, { error: 'Nieprawidłowy adres.' })
    const file = path.normalize(path.join(root, pathname === '/' ? 'index.html' : pathname))
    if (file !== root && !file.startsWith(root + path.sep)) return send(res, 403, { error: 'Zabroniony adres' })
    let target = file
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
      // aplikacja używa HashRouter – ścieżki bez rozszerzenia prowadzą do strony, brakujące pliki (np. stary /assets/x.js) dają 404
      if (path.extname(pathname)) return send(res, 404, { error: 'Nie znaleziono.' })
      target = path.join(root, 'index.html')
    }
    const e = load(target)
    const rel = path.relative(root, target).split(path.sep).join('/')
    const headers = { ...securityHeaders(req), 'Content-Type': e.type, ETag: e.etag, Vary: 'Accept-Encoding',
      'Cache-Control': rel.startsWith('assets/') ? 'public, max-age=31536000, immutable' : rel === 'index.html' ? 'no-cache' : 'public, max-age=3600' }
    if (e.csp) headers['Content-Security-Policy'] = e.csp
    if (req.headers['if-none-match'] === e.etag) { res.writeHead(304, headers); return res.end() }
    const gzip = e.gz && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))
    const body = gzip ? e.gz : e.body
    if (gzip) headers['Content-Encoding'] = 'gzip'
    headers['Content-Length'] = body.length
    res.writeHead(200, headers)
    res.end(req.method === 'HEAD' ? undefined : body)
  }
}
