import type { KbChunk, KbDocument, KbManifest, RetrievalContext, RetrievalFilters, SearchHit, SourceRef } from './types'

/**
 * WYSZUKIWANIE W BAZIE WIEDZY (działa w przeglądarce, bez serwera)
 *  1. filtr metadanych (kategoria, poziom wiarygodności, dokumenty, język, pomijanie historycznych),
 *  2. pełnotekstowe BM25 na fragmentach z numerami stron,
 *  3. lekki stemming polski i angielski + słownik PL↔EN (np. „grupa docelowa” ↔ „target group”),
 *  4. wzmocnienie kontekstowe: właściwy program, edycja, akcja, sektor, formularz (np. KA210-YOU 2027),
 *  5. kara za dokumenty historyczne i przykładowe (poziom 3–4) – przykłady nie są regułami.
 * Semantyczne przeszeregowanie wykonuje serwer AI (jeśli skonfigurowany) wyłącznie na tych wynikach.
 */

// ---------- Ładowanie ----------

type Loader = (path: string) => Promise<unknown>
const browserLoader: Loader = async (p) => {
  const base = (import.meta.env?.BASE_URL as string | undefined) ?? './'
  const res = await fetch(`${base}knowledge/${p}`)
  if (!res.ok) throw new Error(`Nie udało się wczytać bazy wiedzy (${res.status})`)
  return res.json()
}
let loader: Loader = browserLoader
let manifestPromise: Promise<KbManifest> | null = null
const docCache = new Map<string, Promise<KbChunk[]>>()
let overrides: Record<string, Partial<KbDocument>> = {}

/** Testy i serwer podmieniają sposób wczytywania plików (fs zamiast fetch). */
export function setKbLoader(l: Loader) {
  loader = l
  manifestPromise = null
  docCache.clear()
  indexCache.clear()
}

/** Poprawki metadanych wprowadzone przez administratora (panel bazy wiedzy). */
export function setKbOverrides(o: Record<string, Partial<KbDocument>>) {
  overrides = o ?? {}
}

export async function loadManifest(): Promise<KbManifest> {
  manifestPromise ??= loader('manifest.json') as Promise<KbManifest>
  const m = await manifestPromise
  return { ...m, documents: m.documents.map((d) => ({ ...d, ...(overrides[d.id] ?? {}) })) }
}

export async function loadChunks(docId: string): Promise<KbChunk[]> {
  if (!docCache.has(docId)) docCache.set(docId, (loader(`docs/${docId}.json`) as Promise<{ chunks: KbChunk[] }>).then((d) => d.chunks))
  return docCache.get(docId)!
}

// ---------- Analiza tekstu ----------

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')

const STOP = new Set(('a aby albo ale bez bo by być byc co czy dla do gdy go i ich im jak jaki jakie jest je jego jej już juz kto ma mają maja może moze na nad nie niż niz o od oraz po pod przez przy się sie są sa ta tak te tego tej ten to tu w we z za ze że ze jako lub który ktory która ktora które ktore '
  + 'the of and or to in for on with by is are be an at as from that this which it its can must may will not any all into per').split(' '))

const SUFFIXES = ['owaniem', 'owania', 'owanie', 'ościami', 'osciami', 'ości', 'osci', 'ość', 'osc', 'iami', 'ami', 'ach', 'ego', 'emu', 'owa', 'owe', 'owi', 'ow', 'om', 'ie', 'ia', 'ii', 'ej', 'ym', 'im', 'ich', 'ych', 'ing', 'ies', 'ed', 'es', 'y', 'a', 'e', 'i', 'o', 'u', 's']

export function stem(t: string) {
  if (t.length <= 4 || /\d/.test(t)) return t
  for (const s of SUFFIXES) if (t.endsWith(s) && t.length - s.length >= 4) return t.slice(0, -s.length)
  return t
}

export function tokens(text: string): string[] {
  return fold(text).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem)
}

/** Słownik PL↔EN – grupy rdzeni traktowanych jako synonimy (waga 0,5). */
const THESAURUS: string[][] = [
  ['budzet', 'budget', 'koszt', 'cost', 'kosztorys'],
  ['cel', 'objectiv', 'aim', 'goal'],
  ['rezultat', 'result', 'outcom', 'efekt', 'output'],
  ['wskaznik', 'indicator', 'miernik'],
  ['odbiorc', 'uczestnik', 'participant', 'target', 'beneficjent', 'beneficiar'],
  ['trwal', 'sustainab', 'kontynuacj'],
  ['partner', 'partnership', 'partnerstw', 'consortium'],
  ['ocen', 'award', 'criteri', 'kryteri', 'punkt', 'point', 'scor'],
  ['ryczalt', 'lump', 'stawk'],
  ['wklad', 'contribution', 'co-financ', 'wspolfinans'],
  ['nieformaln', 'informal'],
  ['dzialani', 'activit'],
  ['harmonogram', 'timetabl', 'schedul', 'timelin'],
  ['ryzyk', 'risk'],
  ['upowszechn', 'dissemin', 'promocj'],
  ['wolontar', 'volunt'],
  ['mlodziez', 'youth', 'young'],
  ['szkol', 'school'],
  ['termin', 'deadlin'],
  ['kwalifikowaln', 'eligibl', 'uprawnion'],
  ['diagnoz', 'needs', 'potrzeb', 'analysis'],
  ['sprawozdani', 'report'],
  ['faktur', 'invoic', 'rachunk'],
  ['zalacznik', 'annex', 'attachment'],
  ['minimal', 'minimum', 'najmniej', 'least'],
  ['maksymal', 'maximum', 'najwyz'],
  ['liczb', 'number'],
  ['wniosk', 'wniosek', 'application', 'appl', 'proposal'],
  ['grup', 'group'],
  ['zloz', 'skladan', 'submit'],
  ['kwot', 'amount', 'grant', 'dotacj', 'dofinansowani'],
  ['kraj', 'countr'],
  ['organizacj', 'organisation', 'organization'],
  ['czas', 'duration', 'okres', 'month', 'miesiec'],
  ['mniejsz', 'small', 'mal'],
  ['skal', 'scale'],
  ['prog', 'threshold', 'minimum'],
]
const SYN = new Map<string, string[]>()
for (const g of THESAURUS) for (const w of g) SYN.set(w, g.filter((x) => x !== w))
/** Synonimy rdzenia – dopasowanie prefiksowe do grup słownika (np. „kryter” ~ „kryteri” ~ „criteri”). */
function synonymsOf(s: string) {
  const out = new Set<string>()
  for (const [key, syns] of SYN) if (s.startsWith(key) || key.startsWith(s)) for (const y of [key, ...syns]) if (y !== s) out.add(y)
  return [...out]
}
function expand(stems: string[]) {
  const out = new Map<string, number>()
  for (const s of stems) out.set(s, 1)
  for (const s of stems) for (const y of synonymsOf(s)) if (!out.has(y)) out.set(y, 0.5)
  return out
}

// ---------- Indeks BM25 ----------

interface ChunkIndex { tf: Map<string, number>; len: number; chunk: KbChunk }
const indexCache = new Map<string, Promise<ChunkIndex[]>>()
function indexDoc(docId: string) {
  if (!indexCache.has(docId)) indexCache.set(docId, loadChunks(docId).then((chunks) => chunks.map((chunk) => {
    const tf = new Map<string, number>()
    const ts = tokens(`${chunk.section ?? ''} ${chunk.text}`)
    for (const t of ts) tf.set(t, (tf.get(t) ?? 0) + 1)
    return { tf, len: ts.length, chunk }
  })))
  return indexCache.get(docId)!
}

/** Dopasowanie terminu do rdzeni w fragmencie – dokładne lub prefiksowe (np. „partner” ~ „partnerstw”). */
function termFreq(tf: Map<string, number>, term: string) {
  const exact = tf.get(term)
  if (exact) return exact
  if (term.length < 5) return 0
  let n = 0
  for (const [k, v] of tf) if (k.length > term.length && k.startsWith(term)) n += v
  return n
}

// ---------- Wzmocnienie kontekstowe ----------

const norm = (s: string | null | undefined) => fold(s ?? '').replace(/[^a-z0-9]+/g, ' ').trim()

export function docBoost(doc: KbDocument, ctx: RetrievalContext = {}) {
  let b = ({ 1: 1.25, 2: 1.1, 3: 0.8, 4: 0.65 } as const)[doc.level]
  if (doc.validity === 'historyczny') b *= 0.7
  if (ctx.programme && norm(doc.programme).includes(norm(ctx.programme))) b *= 1.6
  if (ctx.edition && doc.edition && doc.edition.includes(ctx.edition)) b *= 1.3
  if (ctx.edition && doc.edition && !doc.edition.includes(ctx.edition) && ctx.programme && norm(doc.programme).includes(norm(ctx.programme))) b *= 0.7
  if (ctx.action && doc.action && norm(doc.action).includes(norm(ctx.action))) b *= 1.5
  if (ctx.sector && doc.sector) b *= norm(doc.sector).includes(norm(ctx.sector)) ? 1.5 : 0.55
  if (ctx.formId && doc.relatedForms.includes(ctx.formId)) b *= 1.3
  if (ctx.programmeId && doc.relatedProgrammes.includes(ctx.programmeId)) b *= 1.8
  // zasady innego programu nie mogą odpowiadać na pytanie o ten program (akty prawne ogólne – bez kary)
  if (ctx.programme && doc.programme && !norm(doc.programme).includes(norm(ctx.programme)) && !norm(ctx.programme).includes(norm(doc.programme)) && !(ctx.programmeId && doc.relatedProgrammes.includes(ctx.programmeId))) b *= 0.25
  return b
}

function passFilters(d: KbDocument, f: RetrievalFilters = {}) {
  if (f.docIds && !f.docIds.includes(d.id)) return false
  if (f.categories && !f.categories.includes(d.category)) return false
  if (f.levels && !f.levels.includes(d.level)) return false
  if (f.language && d.language !== f.language) return false
  if (f.excludeHistorical && d.validity === 'historyczny') return false
  return true
}

export function excerptFor(text: string, terms: string[], size = 320) {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= size) return clean
  const words = clean.split(' ')
  const stems = words.map((w) => stem(fold(w).replace(/[^a-z0-9]/g, '')))
  let best = 0, bestScore = -1
  const win = 45
  for (let i = 0; i < words.length; i += 5) {
    const s = stems.slice(i, i + win).filter((x) => terms.some((t) => x.startsWith(t))).length
    if (s > bestScore) { bestScore = s; best = i }
  }
  let out = words.slice(best, best + win).join(' ')
  if (out.length > size) out = out.slice(0, size).replace(/\s+\S*$/, '')
  return `${best > 0 ? '… ' : ''}${out}${best + win < words.length ? ' …' : ''}`
}

export interface SearchOptions { filters?: RetrievalFilters; context?: RetrievalContext; limit?: number; perDoc?: number }
/**
 * Przykłady wniosków (dofinansowane, przykładowo wypełnione) to materiał, z którego asystent uczy się struktury odpowiedzi –
 * nie są źródłem zasad ani odpowiedzią dla użytkownika. Trafiają do wyników tylko na wyraźne żądanie (filtr kategorii albo poziomu 3–4).
 */
export const isExampleDoc = (d: { category: string }) => d.category === 'przyklad_dofinansowany' || d.category === 'przyklad_wypelnienia'
export interface SearchResult { hits: SearchHit[]; sufficient: boolean; queryTerms: string[] }

/** Minimalne pokrycie zapytania przez najlepszy fragment, by uznać odpowiedź za potwierdzoną. */
const MIN_COVERAGE = 0.6
const MIN_SCORE = 4

/**
 * Rozszerzenie pytania o słownictwo dokumentów (regulaminy nie mówią „czy możemy aplikować”, tylko „podmioty uprawnione”).
 * Dodane terminy mają mniejszą wagę i nie liczą się do pokrycia pytania.
 */
const INTENTS: [RegExp, string][] = [
  [/grup\p{L}* nieformaln|kto mo[żz]e|uprawnion|aplikowa|z[łl]o[żz]y[ćc] wniosek|wnioskodawc|mo[żz]emy (si[ęe] )?(ubiega|aplikowa)/iu, 'uprawnieni wnioskodawcy podmioty uprawnione zarejestrowane organizacje pozarządowe osobowość prawna eligible applicants informal groups'],
  [/narz[ęe]dzi|sprz[ęe]t|kupi[ćc]|zakup|remont|wyremontowa|kiosk|wyposa[żz]/iu, 'środki trwałe zakup sprzętu wyposażenie remont inwestycje koszty kwalifikowalne wydatki kwalifikowalne'],
  [/wk[łl]ad w[łl]asn/iu, 'wkład własny finansowy osobowy rzeczowy współfinansowanie'],
  [/kryteri|punkt|ocen/iu, 'kryteria oceny punkty ocena merytoryczna award criteria points'],
  [/dokument|za[łl][ąa]cznik/iu, 'załączniki wymagane dokumenty oświadczenia'],
  [/termin|do kiedy|nab[óo]r trwa/iu, 'termin składania wniosków nabór'],
]

export async function search(query: string, opts: SearchOptions = {}): Promise<SearchResult> {
  const q = Array.from(new Set(tokens(query)))
  if (!q.length) return { hits: [], sufficient: false, queryTerms: [] }
  const weights = expand(q)
  for (const [re, extra] of INTENTS) if (re.test(query)) for (const t of tokens(extra)) if (!weights.has(t)) weights.set(t, 0.6)
  const manifest = await loadManifest()
  const wantsExamples = opts.filters?.categories?.some((c) => isExampleDoc({ category: c })) || opts.filters?.levels?.some((l) => l >= 3)
  const docs = manifest.documents.filter((d) => passFilters(d, opts.filters) && (wantsExamples || !isExampleDoc(d)))
  const indexed = await Promise.all(docs.map(async (d) => ({ doc: d, idx: await indexDoc(d.id) })))
  const N = indexed.reduce((a, x) => a + x.idx.length, 0) || 1
  const avg = indexed.reduce((a, x) => a + x.idx.reduce((s, c) => s + c.len, 0), 0) / N || 1
  const df = new Map<string, number>()
  for (const term of weights.keys()) {
    let n = 0
    for (const x of indexed) for (const c of x.idx) if (termFreq(c.tf, term)) n++
    df.set(term, n)
  }
  const k1 = 1.4, b = 0.75
  const scored: (SearchHit & { coverage: number })[] = []
  for (const { doc, idx } of indexed) {
    const boost = docBoost(doc, opts.context)
    const topic = opts.context?.topic ? fold(opts.context.topic) : null
    for (const c of idx) {
      let s = 0
      let covered = 0
      for (const [term, w] of weights) {
        const f = termFreq(c.tf, term)
        if (!f) continue
        if (w === 1) covered++
        const n = df.get(term) ?? 0
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5))
        s += w * idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * c.len) / avg)))
      }
      // synonim pokrywa termin zapytania
      if (covered < q.length) covered += q.filter((t) => !termFreq(c.tf, t) && synonymsOf(t).some((y) => termFreq(c.tf, y))).length
      if (s <= 0) continue
      const topicBoost = topic && fold(`${c.chunk.section ?? ''} ${c.chunk.text}`).includes(topic) ? 2.5 : 1
      scored.push({ docId: doc.id, chunkId: c.chunk.id, page: c.chunk.page, section: c.chunk.section, excerpt: '', score: s * boost * topicBoost, doc, coverage: covered / q.length })
    }
  }
  scored.sort((x, y) => y.score - x.score)
  const perDoc = opts.perDoc ?? 3
  const counts = new Map<string, number>()
  const hits: SearchHit[] = []
  for (const h of scored) {
    if ((counts.get(h.docId) ?? 0) >= perDoc) continue
    counts.set(h.docId, (counts.get(h.docId) ?? 0) + 1)
    const chunk = (await loadChunks(h.docId)).find((c) => c.id === h.chunkId)!
    hits.push({ ...h, excerpt: excerptFor(chunk.text, [...weights.keys()]) })
    if (hits.length >= (opts.limit ?? 6)) break
  }
  const top = scored[0]
  const sufficient = !!top && top.score >= MIN_SCORE && scored.slice(0, 3).some((h) => h.coverage >= MIN_COVERAGE)
  return { hits, sufficient, queryTerms: q }
}

// ---------- Lokalizacja cytatu ----------

const squash = (s: string) => fold(s).replace(/[^a-z0-9]+/g, ' ').trim()

/**
 * Znajduje fragment zawierający cytat i zwraca odwołanie ze stroną.
 * Używane przez rekordy programów – każdy fakt musi mieć potwierdzony cytat (inaczej null, nie zgadujemy).
 */
export async function locate(docId: string, quote: string): Promise<SourceRef | null> {
  let chunks: KbChunk[]
  try { chunks = await loadChunks(docId) } catch { return null }
  const q = squash(quote)
  const c = chunks.find((x) => squash(x.text).includes(q))
  if (!c) return null
  const flat = c.text.replace(/\s+/g, ' ')
  const i = squash(flat).indexOf(q)
  const ratio = i / Math.max(1, squash(flat).length)
  const pos = Math.floor(ratio * flat.length)
  const start = Math.max(0, pos - 120)
  const excerpt = `${start > 0 ? '… ' : ''}${flat.slice(start, pos + quote.length + 160).trim()}${pos + quote.length + 160 < flat.length ? ' …' : ''}`
  return { docId, chunkId: c.id, page: c.page, section: c.section, excerpt }
}

export async function getDocument(id: string) {
  return (await loadManifest()).documents.find((d) => d.id === id) ?? null
}
