/**
 * Pobieranie publicznych stron i dokumentów źródłowych.
 * - szanuje robots.txt (User-agent: * oraz własny), nie omija logowania ani zabezpieczeń,
 * - limit czasu, rozmiaru i tempo zapytań na domenę,
 * - HTML → tekst + linki, PDF → tekst (pdftotext, jeśli dostępny),
 * - pamięć podręczna w bazie (TTL), by nie obciążać serwisów źródłowych.
 * Treść stron jest NIEZAUFANA – traktujemy ją wyłącznie jako dane.
 */
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const USER_AGENT = 'ImpactBridgeBot/1.0 (+https://github.com/; wyszukiwanie publicznych naborów grantowych dla NGO)'
const TIMEOUT = 20000
const MAX_BYTES = 12 * 1024 * 1024
const HOST_GAP_MS = 800

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', oacute: 'ó', Oacute: 'Ó', ndash: '–', mdash: '—', bdquo: '„', rdquo: '”', ldquo: '“', hellip: '…', raquo: '»', laquo: '«', rsquo: '’', lsquo: '‘', sbquo: '‚', bull: '•', middot: '·', euro: '€', copy: '©', reg: '®', shy: '' }
export const decodeEntities = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m }
  return ENT[e] ?? m
})

export function htmlToDoc(html, baseUrl) {
  const clean = (t) => decodeEntities((t ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
  let title = clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1])
  // uszkodzony tytuł (np. komunikat systemu CMS zamiast nazwy) – bierzemy og:title albo pierwszy nagłówek
  if (!title || /<|meta name|are set by|\$\{|undefined/i.test(title)) title = clean(html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i)?.[1]) || clean(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1])
  const published = html.match(/<meta[^>]+property=["']article:(?:published|modified)_time["'][^>]+content=["']([^"']+)/i)?.[1]
    ?? html.match(/<time[^>]+datetime=["']([^"']+)/i)?.[1] ?? null
  const links = []
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const href = new URL(decodeEntities(m[1]), baseUrl).toString()
      const text = decodeEntities(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 200)
      if (/^https?:/.test(href)) links.push({ href, text })
    } catch { /* zły adres */ }
  }
  let body = html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html.match(/<article[\s\S]*?<\/article>/i)?.[0] ?? html
  body = body.replace(/<(script|style|noscript|svg|nav|header|footer|form)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|li|tr|h[1-6]|table|section|br)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ')
  const text = decodeEntities(body.replace(/<[^>]+>/g, ' ')).replace(/[ \t ]+/g, ' ').replace(/\s*\n\s*/g, '\n').replace(/\n{2,}/g, '\n').trim()
  return { title, text, links, published }
}

export function pdfToText(buf) {
  return new Promise((resolve) => {
    const tmp = path.join(os.tmpdir(), `ib-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`)
    fs.writeFileSync(tmp, buf)
    execFile('pdftotext', ['-layout', tmp, '-'], { maxBuffer: 32 * 1024 * 1024, timeout: 30000 }, (err, out) => {
      fs.rmSync(tmp, { force: true })
      resolve(err ? null : out.replace(/(\p{L})-\n\s*(\p{Ll})/gu, '$1$2').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n'))
    })
  })
}

/**
 * Reguły robots.txt wg RFC 9309: `*` = dowolny ciąg znaków, `$` = koniec adresu; wygrywa najdłuższa pasująca reguła,
 * przy remisie – Allow. (Wcześniej `Disallow: /*?add-to-cart=` było obcinane do `/` i blokowało cały serwis.)
 */
export function robotsAllows(rules, p) {
  const toRe = (path) => new RegExp('^' + path.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$').replace(/(?<!\.\*)\$(?!$)/g, '\\$'))
  let best = null
  for (const r of rules) {
    if (!toRe(r.path).test(p)) continue
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow)) best = r
  }
  return !best || best.allow
}

export function createFetcher({ db, fetchImpl = fetch, cacheTtlMs = 6 * 3600e3 } = {}) {
  const robotsCache = new Map()
  const lastHit = new Map()

  async function raw(url, accept = '*/*') {
    const host = new URL(url).host
    const wait = (lastHit.get(host) ?? 0) + HOST_GAP_MS - Date.now()
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    lastHit.set(host, Date.now())
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), TIMEOUT)
    try {
      const res = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT, Accept: accept, 'Accept-Language': 'pl,en;q=0.8' }, redirect: 'follow', signal: ctrl.signal })
      const len = Number(res.headers.get('content-length') ?? 0)
      if (len > MAX_BYTES) return { status: 413, url: res.url, contentType: res.headers.get('content-type') ?? '', body: null }
      const buf = Buffer.from(await res.arrayBuffer())
      return { status: res.status, url: res.url || url, contentType: res.headers.get('content-type') ?? '', body: buf.length > MAX_BYTES ? null : buf }
    } finally { clearTimeout(t) }
  }

  /** Reguły robots.txt dla User-agent: * – zwraca true, jeśli ścieżka jest dozwolona. */
  async function allowed(url) {
    const u = new URL(url)
    if (!robotsCache.has(u.origin)) {
      let rules = []
      try {
        const r = await raw(`${u.origin}/robots.txt`, 'text/plain')
        if (r.status === 200 && r.body) {
          let applies = false
          for (const line of r.body.toString('utf8').split('\n')) {
            const [k, ...rest] = line.split(':'); const v = rest.join(':').trim(); const key = k.trim().toLowerCase()
            if (key === 'user-agent') applies = v === '*' || /impactbridge/i.test(v)
            else if (applies && (key === 'disallow' || key === 'allow') && v) rules.push({ allow: key === 'allow', path: v })
          }
        } else if (r.status >= 500) rules = [{ allow: false, path: '/' }] // RFC 9309: 5xx = wstrzymaj; 4xx = brak ograniczeń
      } catch { rules = [] }
      robotsCache.set(u.origin, rules)
    }
    return robotsAllows(robotsCache.get(u.origin), u.pathname + u.search)
  }

  /** Pobiera dokument (HTML lub PDF) jako tekst. `fresh` pomija pamięć podręczną (weryfikacja aktualności). */
  async function get(url, { fresh = false } = {}) {
    if (!fresh && db) { const c = db.cacheGet(url, cacheTtlMs); if (c) return { url, status: c.status, contentType: c.content_type, text: c.text, links: c.links, title: c.title, published: c.published, cached: true } }
    if (!(await allowed(url))) return { url, status: 0, error: 'robots', text: null, links: [] }
    let r
    try { r = await raw(url, 'text/html,application/pdf;q=0.9,*/*;q=0.5') } catch (e) { return { url, status: 0, error: e.name === 'AbortError' ? 'timeout' : 'network', text: null, links: [] } }
    if (r.status >= 400 || !r.body) return { url: r.url, status: r.status, error: r.status === 413 ? 'too_large' : `http_${r.status}`, text: null, links: [] }
    let doc
    if (/pdf/i.test(r.contentType) || /\.pdf($|\?)/i.test(r.url)) {
      const text = await pdfToText(r.body)
      doc = { title: decodeURIComponent(r.url.split('/').pop() ?? ''), text, links: [], published: null }
      if (text == null) return { url: r.url, status: r.status, error: 'pdf_unreadable', text: null, links: [] }
    } else if (/json/i.test(r.contentType)) {
      doc = { title: '', text: r.body.toString('utf8'), links: [], published: null }
    } else {
      doc = htmlToDoc(r.body.toString('utf8'), r.url)
    }
    const out = { url: r.url, status: r.status, contentType: r.contentType, ...doc }
    db?.cachePut(url, out)
    return out
  }

  return { get, allowed, raw }
}
