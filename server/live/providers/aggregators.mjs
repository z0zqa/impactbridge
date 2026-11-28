/**
 * ODKRYWANIE NABORÓW W SERWISACH DLA NGO (agregatory) – tylko „tropy”, nigdy potwierdzenie naboru.
 *  - 'wp_api' (granty.pl, grantowo.pl): publiczne API wyszukiwania WordPressa (/wp-json/wp/v2/posts?search=),
 *  - 'index'  (dotacje-info.pl): publiczny indeks naborów udostępniony robotom w robots.txt,
 *  - 'search' z `siteQuery` (fundusze.ngo.pl, witkac.pl): zapytania `site:` w skonfigurowanej wyszukiwarce –
 *    serwisy, które nie pozwalają programom pobierać list (Cloudflare, HTTP 403), odczytujemy wyłącznie z wyników wyszukiwarki.
 * Pobieranie idzie przez wspólny fetcher (robots.txt, limit tempa na domenę, pamięć podręczna).
 * Tytuły, opisy i kwoty z agregatorów są NIEZAUFANE: służą do znalezienia strony grantodawcy.
 */
import { decodeEntities } from '../fetcher.mjs'
import { conceptPattern } from '../queries.mjs'

const strip = (s) => decodeEntities(String(s ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const parse = (text) => { try { return JSON.parse(text) } catch { return null } }

/** Granty.pl / Grantowo.pl: wyszukiwanie po słowach kluczowych (każde hasło osobno – WordPress łączy słowa przez „i”). */
export async function wpLeads(source, fetcher, keywords, { perTerm = 6, onError } = {}) {
  const out = []
  const after = new Date(Date.now() - 365 * 864e5).toISOString().slice(0, 19)
  for (const term of keywords.slice(0, 4)) {
    const params = new URLSearchParams({ search: term, per_page: String(perTerm), orderby: 'date', after, _fields: 'id,link,title,date,excerpt', ...(source.apiParams ?? {}) })
    const url = `${source.api}?${params}`
    const doc = await fetcher.get(url)
    const rows = doc.text ? parse(doc.text) : null
    if (!Array.isArray(rows)) { onError?.({ url, error: doc.error ?? 'nie_json' }); continue }
    for (const r of rows) {
      const link = String(r.link ?? '').replace(/\?utm_[^#]*$/, '')
      if (!/^https?:\/\//.test(link)) continue
      out.push({ url: link, title: strip(r.title?.rendered), description: strip(r.excerpt?.rendered).slice(0, 400), published: r.date ?? null, source: source.id, term })
    }
  }
  // na zmianę z każdego hasła – pierwsze hasło nie wypiera pozostałych
  const byTerm = keywords.map((t) => out.filter((x) => x.term === t))
  const mixed = []
  for (let i = 0; i < perTerm; i++) for (const list of byTerm) if (list[i]) mixed.push(list[i])
  return dedupe(mixed)
}

/** Tytuł z dotacje-info zawiera dopiski serwisu („— dla NGO — śląskie — do 49,8 tys. zł”), które nie są nazwą naboru. */
export const cleanAggTitle = (t) => String(t ?? '').split(/\s+—\s+dla\s+/i)[0].replace(/\s+—\s+do\s+[\d,\s]+(tys\.|mln)?\s*zł.*$/i, '').trim()

/**
 * Dotacje-info.pl: indeks naborów. Wybieramy aktywne i zapowiedziane nabory dla NGO z regionu projektu (albo „cały kraj”),
 * których tytuł lub instytucja pasuje do pojęć z opisu projektu albo do miejscowości. Kategorie serwisu pomijamy –
 * bywają przypisane błędnie (np. „pompa ciepła” przy naborze z pieczy zastępczej).
 */
export async function indexLeads(source, fetcher, interp, { limit = 8, onError } = {}) {
  const doc = await fetcher.get(source.index)
  const rows = doc.text ? parse(doc.text) : null
  if (!Array.isArray(rows)) { onError?.({ url: source.index, error: doc.error ?? 'nie_json' }); return [] }
  const regions = interp.national ? ['cały kraj'] : [interp.region, 'cały kraj'].filter(Boolean)
  // pojęcia ogólne (dzieci, edukacja, lokalne) liczą się słabiej; dopasowujemy tylko tytuł – nazwa instytucji
  // („Ministerstwo Edukacji”) nie mówi nic o tematyce naboru
  const weighted = interp.concepts.map((c) => ({ re: conceptPattern(c.id), w: GENERIC.has(c.id) ? 1 : 2 })).filter((x) => x.re)
  const city = interp.city?.toLowerCase() ?? null
  const scored = []
  for (const r of rows) {
    if (!(r.seg ?? []).includes('ngo-jst') || !['active', 'planned'].includes(r.st)) continue
    if (!(r.reg ?? []).some((g) => regions.includes(g))) continue
    if (NOT_NGO.test(r.t)) continue
    const theme = weighted.reduce((a, x) => a + (x.re.test(r.t) ? x.w : 0), 0)
    // nabór ogólny dla NGO w miejscowości projektu (małe granty, art. 19a, inicjatywy) też jest tropem
    const local = city && `${r.t} ${r.i ?? ''}`.toLowerCase().includes(city) ? (GENERAL_NGO.test(r.t) ? 2 : theme ? 1 : 0) : 0
    const score = theme + local
    if (score < 2) continue
    scored.push({ hits: score, r })
  }
  return scored.sort((a, b) => b.hits - a.hits || (a.r.dni ?? 999) - (b.r.dni ?? 999)).slice(0, limit).map(({ r }) => ({
    url: `${source.detail}${encodeURIComponent(r.s)}/`, title: cleanAggTitle(r.t), institution: r.i ?? null,
    description: [r.i, (r.reg ?? []).join(', ')].filter(Boolean).join(' · '), published: null, source: source.id,
  }))
}

const GENERIC = new Set(['dzieci', 'edukacja', 'lokalne'])
const GENERAL_NGO = /(mał\p{L}* grant|art\.?\s*19a|inicjatyw\p{L}* (lokaln|własn)|mikrogrant|zadań publicznych w \d{4})/iu
const NOT_NGO = /(nowoczesnej gospodarki|first team|geologiczn|przedsiębiorc|grupa rybacka|grupy rybackiej|rolnik|termomodernizac|fotowolta|pomp\p{L}* ciepła|nieodpłatn\p{L}* (pomocy prawnej|poradnictwa))/iu

/** Zapytania `site:` dla serwisów dostępnych tylko przez wyszukiwarkę. */
export function siteQueries(sources, interp, year = new Date().getFullYear()) {
  const yy = new Date().getMonth() >= 9 ? `${year} ${year + 1}` : `${year}`
  const kw = interp.keywords.slice(0, 2).join(' ')
  const out = []
  for (const s of sources.filter((x) => x.siteQuery)) {
    const site = typeof s.siteQuery === 'string' ? s.siteQuery : s.domains[0]
    out.push({ source: s.id, query: `site:${site} konkurs ${kw} ${yy}`.replace(/\s+/g, ' ').trim() })
  }
  return out
}

const dedupe = (rows) => [...new Map(rows.map((r) => [r.url, r])).values()]

/**
 * Czy strona należy do tego samego naboru co trop z agregatora: wspólne znaczące słowa tytułu
 * (bez słów ogólnych). Chroni przed przypisaniem tropu do innej strony z wyników wyszukiwarki.
 */
const STOP = new Set(['konkurs', 'konkursu', 'ofert', 'otwarty', 'nabór', 'naboru', 'wniosków', 'roku', 'program', 'programu', 'grant', 'granty', 'grantów', 'dotacje', 'dotacji', 'realizację', 'realizacji', 'zadań', 'zadania', 'publicznych', 'publicznego', 'zakresie', 'ramach', 'organizacji', 'pozarządowych', 'oraz', 'dla', 'się', 'jest', 'przez'])
export const titleTokens = (t) => [...new Set(String(t ?? '').toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && !STOP.has(w)))]
export function sameCall(leadTitle, page) {
  const want = titleTokens(leadTitle)
  if (want.length < 2) return false
  const hay = `${page.title ?? ''} ${(page.text ?? '').slice(0, 4000)}`.toLowerCase()
  const got = want.filter((w) => hay.includes(w)).length
  return got / want.length >= 0.6
}

/**
 * Kolejność tropów: najpierw te, których tytuł (i opis) pasuje do pojęć z opisu projektu i wygląda na nabór.
 * Tropy bez związku z projektem nie zużywają limitu pobrań ani zapytań wyszukiwarki.
 */
export function rankLeads(leads, interp) {
  const weighted = interp.concepts.map((c) => ({ re: conceptPattern(c.id), w: GENERIC.has(c.id) ? 1 : 2 })).filter((x) => x.re)
  const city = interp.city?.toLowerCase() ?? null
  return leads.map((l, i) => {
    const title = l.title ?? '', desc = l.description ?? ''
    let score = weighted.reduce((a, x) => a + (x.re.test(title) ? 2 * x.w : x.re.test(desc) ? x.w : 0), 0)
    if (/(konkurs|nab[óo]r|grant|dotacj|program|fundusz|oferty)/i.test(title)) score += 1
    if (city && `${title} ${desc}`.toLowerCase().includes(city)) score += 2
    if (NOT_NGO.test(title)) score = 0
    return { ...l, score, i }
  }).filter((l) => l.score > 0).sort((a, b) => b.score - a.score || a.i - b.i).map(({ i, ...l }) => l)
}
