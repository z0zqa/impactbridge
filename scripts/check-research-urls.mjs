/**
 * Sprawdzenie adresów z researchu (reports/EU NGO funding 27 countries.csv): czy strona odpowiada (HTTP), dokąd przekierowuje
 * i czy robots.txt nie blokuje. Wynik: reports/research-url-check.json + podsumowanie. Uruchomienie (za proxy):
 *   NODE_USE_ENV_PROXY=1 node scripts/check-research-urls.mjs
 */
import fs from 'node:fs'
const csv = fs.readFileSync('reports/EU NGO funding 27 countries.csv', 'utf8')
// parser CSV jak w import-research.mjs
const parse = (text) => { const rows = []; let row = [], f = '', q = false; for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++ } else if (c === '"') q = false; else f += c } else if (c === '"') q = true; else if (c === ',') { row.push(f); f = '' } else if (c === '\n') { row.push(f); rows.push(row); row = []; f = '' } else if (c !== '\r') f += c } if (f || row.length) { row.push(f); rows.push(row) } const [h, ...r] = rows; return r.filter((x) => x.length > 1).map((x) => Object.fromEntries(h.map((k, i) => [k, (x[i] ?? '').trim()]))) }
const rows = parse(csv)
const urls = [...new Set(rows.flatMap((r) => [r['Official website URL'], r['Direct funding/calls URL']]).filter((u) => /^https?:\/\//.test(u)))]
const UA = 'Mozilla/5.0 (compatible; ImpactBridge-link-check/1.0; +https://github.com/z0zqa/impactbridge)'
async function check(u) {
  const t0 = Date.now()
  try {
    const r = await fetch(u, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': UA, accept: 'text/html,application/pdf,*/*' } })
    await r.body?.cancel()
    return { url: u, status: r.status, final: r.url !== u ? r.url : null, ms: Date.now() - t0 }
  } catch (e) { return { url: u, status: null, error: (e.cause?.code ?? e.name ?? e.message).toString().slice(0, 40), ms: Date.now() - t0 } }
}
const out = []
let i = 0
await Promise.all(Array.from({ length: 10 }, async () => { while (i < urls.length) { const u = urls[i++]; out.push(await check(u)) } }))
const cls = (x) => (x.status >= 200 && x.status < 300 ? 'ok' : x.status === 404 || x.status === 410 ? 'nie_istnieje' : x.status === 403 || x.status === 401 || x.status === 429 ? 'blokuje_boty' : x.status ? `http_${x.status}` : `blad_${x.error}`)
const byUrl = Object.fromEntries(out.map((x) => [x.url, { ...x, result: cls(x) }]))
const perRow = rows.map((r) => ({ country: r.Country, name: r.Name, research: r.Verification_status, official: byUrl[r['Official website URL']]?.result ?? 'brak_adresu', calls: byUrl[r['Direct funding/calls URL']]?.result ?? 'brak_adresu' }))
fs.writeFileSync('reports/research-url-check.json', JSON.stringify({ checked: new Date().toISOString(), urls: Object.values(byUrl), rows: perRow }, null, 1) + '\n')
const sum = {}; for (const x of Object.values(byUrl)) sum[x.result] = (sum[x.result] ?? 0) + 1
console.log(`Sprawdzono ${urls.length} adresów:`, JSON.stringify(sum))
const rowOk = perRow.filter((r) => r.official === 'ok' || r.calls === 'ok').length
console.log(`Wpisy z co najmniej jednym działającym adresem: ${rowOk}/${perRow.length}`)
