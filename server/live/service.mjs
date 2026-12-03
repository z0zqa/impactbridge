/**
 * USŁUGA NABORÓW NA ŻYWO
 * odkrycie (API KE, rejestr źródeł, wyszukiwarka) → pobranie oficjalnych stron i dokumentów → ekstrakcja z dowodami
 * → status na podstawie oficjalnych dowodów → deduplikacja → zapis z wersjonowaniem → weryfikacja na żądanie.
 * Agregator może pomóc odkryć nabór, ale bez źródła oficjalnego rekord ma status UNVERIFIED.
 */
import crypto from 'node:crypto'
import { SOURCES, sourceForUrl, sourcesForCountry } from './registry.mjs'
import { extractFromDocument, findThemes, verifyEvidence } from './extract.mjs'
import { determineStatus, mergeObservations, dedupeKey, isStale } from './status.mjs'
import { crawlSource } from './providers/crawl.mjs'
import { interpret } from './queries.mjs'
import { logEvent } from './diagnostics.mjs'
import { wpLeads, indexLeads, siteQueries, sameCall, cleanAggTitle, rankLeads } from './providers/aggregators.mjs'

const hash = (s) => crypto.createHash('sha1').update(s ?? '').digest('hex').slice(0, 16)
const NIW_NAMES = { proo: 'PROO – Rządowy Program Rozwoju Organizacji Obywatelskich', nowefio: 'NOWEFIO – Fundusz Inicjatyw Obywatelskich', 'korpus-solidarnosci': 'Korpus Solidarności', 'moc-malych-spolecznosci': 'Moc Małych Społeczności', 'fundusz-mlodziezowy': 'Fundusz Młodzieżowy', rohis: 'ROHiS', 'uniwersytety-ludowe': 'Uniwersytety Ludowe', 'ivy-2026': 'Fundusz Inicjatyw Międzynarodowego Roku Wolontariatu' }

function programmeFromUrl(url, title) {
  const slug = url.match(/nasze-programy\/([^/]+)/)?.[1] ?? url.match(/niw\.gov\.pl\/(ivy-2026)/)?.[1]
  const edition = url.match(/edycja-(20\d{2})/)?.[1]
  const part = url.match(/edycja-20\d{2}\/(priorytet-[0-9a-z-]+|sciezka-[0-9a-z-]+)/)?.[1]
  if (slug) return `${NIW_NAMES[slug] ?? slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())}${part ? ` – ${part.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())}` : ''}${edition ? ` – edycja ${edition}` : ''}`
  return titleName(title)
}

/** Nazwa ze strony: pierwsza część tytułu, która nie jest ogólnym słowem („Nabór wniosków – Fundusz X – Urząd” → „Fundusz X”). */
const SITE_NAME = /(instytut|urząd|urzad|ministerstw|^gmina|^miasto|starostwo|^powiat|województw|portal|serwis|\.pl\b|gov\b|^fundacja|^stowarzyszenie|\bbip\b|komisja europejska)/i
export function titleName(title) {
  const parts = String(title ?? '').split(/\s[-|–]\s/).map((x) => x.trim()).filter(Boolean)
  // ostatni człon tytułu strony to zwykle nazwa serwisu lub instytucji („… – Narodowy Instytut Wolności”), nie nazwa naboru
  const named = parts.length > 1 && SITE_NAME.test(parts[parts.length - 1]) ? parts.slice(0, -1) : parts
  return named.find((x) => !GENERIC_CALL.test(x)) ?? null
}

/** Domeny krajowe państw UE → kod kraju (strona naboru spoza katalogu). */
const CC_TLD = { at: 'AT', be: 'BE', bg: 'BG', hr: 'HR', cy: 'CY', cz: 'CZ', dk: 'DK', ee: 'EE', fi: 'FI', fr: 'FR', de: 'DE', gr: 'GR', hu: 'HU', ie: 'IE', it: 'IT', lv: 'LV', lt: 'LT', lu: 'LU', mt: 'MT', nl: 'NL', pl: 'PL', pt: 'PT', ro: 'RO', sk: 'SK', si: 'SI', es: 'ES', se: 'SE' }
/**
 * Kraj strony naboru: z katalogu źródeł, z domeny krajowej (.it, .es, .gouv.fr…), a dla domen ogólnych (.org, .com, .eu)
 * – kraj wyszukiwania, w którym ją znaleziono. Wcześniej strony zagraniczne dostawały „PL” albo nic i znikały z wyników.
 */
export { looksLikeCall }
export function countryOfUrl(url, sources, fallback = null) {
  const reg = sourceForUrl(url, sources)?.country
  if (reg) return reg
  let host = ''
  try { host = new URL(url).hostname.toLowerCase() } catch { return fallback }
  if (/(^|\.)europa\.eu$/.test(host)) return 'UE'
  const tld = host.split('.').pop()
  if (CC_TLD[tld]) return CC_TLD[tld]
  // domena krajowa spoza UE (.uk, .ch, .no, .ua, .us…) – nabór z innego kraju, nie kraju wyszukiwania
  if (/^[a-z]{2}$/.test(tld) && tld !== 'eu') return tld === 'uk' ? 'GB' : tld.toUpperCase()
  return fallback
}

/** Strona wygląda na stronę naboru (nie ogólny opis programu). */
const GENERIC_PAGE = /^(dokumenty|konsultacje|kontakt|komitet|aktualności|archiwum|edycje archiwalne|operatorzy)/i
/**
 * Strony, które nie są naborem dla organizacji: zestawienia ofert wolontariatu dla osób („30 Fully Funded ESC Volunteering
 * Opportunities”), poradniki o terminach i bazy danych grantów – wyniki wyszukiwarki, nie ogłoszenia grantodawcy.
 */
const NOT_A_CALL = /(\b\d+\s+(fully[- ]funded|new|free)\b|\b(volunteering|volunteer)\s+(opportunities|projects|placements|positions)\b|\bdeadlines?\s+20\d{2}:|\b(grants?|funding)\s+(overview|database|guide)\b|\bhow to (apply|write)\b|\bcomplete (funding )?list\b)/i
const looksLikeCall = (doc, x) => {
  const title = (doc.title ?? '').split(/\s[-|–]\s/)[0]
  if (GENERIC_PAGE.test(title) || NOT_A_CALL.test(doc.title ?? '')) return false
  if (x.deadline || x.opening_date || x.rows.length) return true
  // strona-hub edycji bez dat nie jest osobnym naborem (nabór opisuje podstrona)
  if (/^edycja\s+20\d{2}$/i.test(title.trim())) return false
  if (/(nab[oó]r|konkurs|ogłoszeni|call for proposals)/i.test(title) && x.documents.some((d) => ['regulamin', 'ogloszenie', 'formularz'].includes(d.type))) return true
  // strony naborów w językach UE: tytuł mówi wprost o naborze, a treść o składaniu wniosków (bez dat – status „do sprawdzenia”)
  return CALL_TITLE_ML.test(doc.title ?? '') && APPLY_ML.test(doc.text ?? '')
}
const CALL_TITLE_ML = /(call for (proposals|applications|projects)|open call|ausschreibung|förderaufruf|projektaufruf|appel\s+(à|a)\s+(projets|candidatures|manifestation)|bando|avviso\s+pubblico|convocatoria|aviso\s+de\s+abertura|subsidieregeling|oproep|utlysning|udbud|výzva|výzvy|apel\s+de\s+proiecte|pályázat)/iu
const APPLY_ML = /(antrag|bewerb|einreich|candidat|dépôt|dossier|domand|presentaci|solicitud|candidatura|aanvra|ansök|ansøg|žádost|žiadost|cerer|pályáz|apply|application|submit)/iu
const GENERIC_CALL = /^(nabór wniosków|nabór|edycja 20\d{2}|konkurs|otwarty konkurs ofert|konkurs ofert|ogłoszenie|ogłoszenie o naborze|ogłoszenie o konkursie)$/i

function relevance(rec, interp) {
  const hay = `${rec.programme_name} ${rec.call_name} ${(rec.themes ?? []).join(' ')} ${rec.description ?? ''}`.toLowerCase()
  return interp.concepts.filter((c) => hay.includes(c.pl.split(' ')[0].slice(0, 6)) || hay.includes(c.en.split(' ')[0].slice(0, 6).toLowerCase())).length
}

/** Profil wezwania dla strony naboru: opis, rodzina programu, skala, wymogi partnerstwa, budżet programu (osobno od kwot na projekt). */
function pageCallProfile(doc, x, programme) {
  const text = doc.text ?? ''
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => l.length > 60 && !/cookies|newsletter|przetwarzanie|RODO/i.test(l))
  const allocation = text.match(/[^.\n]*(alokacj\w*|wysokość\s+środków|łączna\s+kwota\s+środków|budżet\s+(programu|konkursu))[^.\n]*\d[^.\n]*/i)?.[0]?.trim() ?? null
  const small = (x.grant_max != null && x.grant_max <= 60000) || /(mikrogrant|mały\s+grant|małe\s+granty|inicjatyw\w*\s+lokaln|grup\p{L}*\s+nieformaln)/iu.test(text)
  return {
    summary: lines.slice(0, 3).join(' ').slice(0, 900) || null,
    family: small ? 'male_granty_lokalne' : /niw\.gov\.pl/.test(doc.url) ? 'spoleczenstwo_obywatelskie' : 'inne',
    programme: programme ?? null,
    requires_consortium: /(konsorcj|partner\w*\s+zagraniczn|minimum\s+two\s+organisations)/i.test(x.partnership ?? ''), consortium_evidence: x.partnership ?? null,
    programme_budget_note: allocation, project_min: x.grant_min ?? null, project_max: x.grant_max ?? null,
  }
}

/**
 * Dowód musi być zdaniem z treści, a nie pozycją spisu treści („Wysokość dotacji i wkład własny 16”).
 * Pola z takim „dowodem” traktujemy jako nieznane (wartość też jest niewiarygodna).
 */
export const TOC_LINE = /^[\p{L}\s,()„”"'–\-/.]{3,90}\s\.{0,}\s*\d{1,3}$/u
export function dropWeakEvidence(data) {
  const ev = { ...(data.evidence ?? {}) }
  const out = { ...data }
  for (const [k, e] of Object.entries(ev)) {
    const q = String(e?.quote ?? '').trim()
    if (q && (TOC_LINE.test(q) || q.replace(/\s+/g, ' ').length < 25 || (/^[\p{Ll}]/u.test(q) && q.length < 60))) { delete ev[k]; if (k !== 'deadline' && k !== 'opening_date') out[k] = Array.isArray(out[k]) ? [] : null }
  }
  if (out.informal_groups?.evidence && (TOC_LINE.test(out.informal_groups.evidence.trim()) || out.informal_groups.evidence.trim().length < 25)) out.informal_groups = { mode: 'unknown', evidence: null }
  return { ...out, evidence: ev }
}

/** Dokumenty innego priorytetu (np. „Regulamin – Priorytet 1” dla naboru „Priorytety 2-4”) nie są źródłem dla tego naboru. */
export const priorities = (t) => { const m = String(t ?? '').match(/priorytet\p{L}*\s+([0-9]+(?:\s*[-–]\s*[0-9]+)?(?:\s*(?:,|i)\s*[0-9]+)*)/iu); if (!m) return null; const out = new Set(); for (const part of m[1].split(/,|\bi\b/)) { const [a, b] = part.split(/[-–]/).map((x) => parseInt(x, 10)); if (Number.isFinite(a)) for (let n = a; n <= (Number.isFinite(b) ? b : a); n++) out.add(n) } return out }
export const docsForRow = (docsObs, rowName) => { const rp = priorities(rowName); if (!rp) return docsObs; return docsObs.filter((o) => { const dp = priorities(o.title); return !dp || [...dp].some((n) => rp.has(n)) }) }


const SEARCH_BUDGET_MS = Number(process.env.SEARCH_BUDGET_MS ?? 45000)

/** Równoległe przetwarzanie z limitem współbieżności (odstęp między zapytaniami do jednej domeny pilnuje fetcher) i terminem. */
async function pool(items, size, deadline, fn, diag) {
  let i = 0
  const worker = async () => {
    while (i < items.length) {
      const item = items[i++]
      if (Date.now() > deadline) { diag.skipped = (diag.skipped ?? 0) + 1; continue }
      // po terminie nie czekamy na rozpoczęte pobieranie – dokończy się w tle i trafi do bazy na kolejne wyszukiwanie
      let timer
      const late = new Promise((r) => { timer = setTimeout(() => r('late'), Math.max(0, deadline - Date.now())) })
      try { if ((await Promise.race([fn(item).catch((e) => { diag.errors.push({ url: item.url, error: e.message }) }), late])) === 'late') diag.skipped = (diag.skipped ?? 0) + 1 } finally { clearTimeout(timer) }
    }
  }
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker))
}

export function createLiveService({ db, fetcher, ec, web = [], ai = null, sources = SOURCES, now = () => new Date(), aggregators = false }) {
  const crawlSources = sources.filter((s) => s.kind === 'crawl')
  const isAggregator = (url) => { const s = sourceForUrl(url, sources); return s?.category === 'aggregator' || s?.official === false }
  // domeny administracji publicznej w państwach UE (np. .gov.pl, .gouv.fr, .gob.es, .gv.at, .bund.de, .gov.ie)
  const looksOfficial = (url) => !isAggregator(url) && (sourceForUrl(url, sources)?.official || /\.gov\.[a-z]{2}\b|\.gouv\.fr|\.gob\.es|\.gv\.at|\.bund\.de|\.govt?\.(ie|mt|lv|lt|si|hr)|europa\.eu|bip\./.test(url))

  function persist(rec, observations, meta) {
    const { merged, conflicts } = mergeObservations(observations)
    const official = observations.some((o) => o.official)
    const evidence = Object.assign({}, ...observations.slice().reverse().map((o) => o.data.evidence ?? {}))
    for (const f of ['deadline', 'opening_date', 'grant_min', 'grant_max']) if (merged[`${f}__evidence`]) evidence[f] = merged[`${f}__evidence`]
    // dowód bez wartości (pole puste w rekordzie) nie jest pokazywany – nie sugerujemy, że coś potwierdzono
    for (const k of Object.keys(evidence)) { const v = merged[k] ?? rec[k]; if (v == null || (Array.isArray(v) && !v.length)) delete evidence[k] }
    const base = {
      ...rec,
      deadline: merged.deadline ?? null, opening_date: merged.opening_date ?? null,
      grant_min: merged.grant_min ?? rec.grant_min ?? null, grant_max: merged.grant_max ?? rec.grant_max ?? null,
      conflicts, field_evidence: evidence, last_checked_at: now().toISOString(),
    }
    const st = determineStatus({ official, deadline: base.deadline, opening_date: base.opening_date, cancelled: observations.some((o) => o.official && o.primary && o.data.cancelled), closed: observations.some((o) => o.official && o.primary && o.data.closed), conflicts }, now())
    // status z oficjalnego API ma pierwszeństwo przed brakiem dat, ale termin w przeszłości zawsze zamyka nabór
    if (rec.api_status && st.status !== 'CLOSED' && st.status !== 'CANCELLED') { st.status = rec.api_status; st.reason = `${st.reason} Status w oficjalnym API portalu: ${rec.api_status}.` }
    const full = { ...base, status: st.status, verification_status: st.verification_status, status_reason: st.reason, source_metadata: meta }
    delete full.api_status; delete full.call_profile; delete full.description; delete full.conditions; delete full.deadline_date_only; delete full.rows; delete full.evidence; delete full.cancelled; delete full.closed
    full.dedupe_key = dedupeKey(full)
    delete full.dedupe_hint
    const res = db.upsertOpportunity(full)
    for (const o of observations) db.upsertSource(res.id, { source_type: o.type, source_title: o.title, source_url: o.url, registry_id: sourceForUrl(o.url, sources)?.id ?? null, official: o.official, publication_date: o.published ?? null, retrieved_at: now().toISOString(), source_reliability: o.official ? 1 : 3, extracted_content_reference: o.excerpt ?? null, content_hash: o.hash ?? null })
    db.logVerification(res.id, st.status, st.reason)
    return res.id
  }

  const obsFromDoc = (doc, data, { primary = false, type, official } = {}) => {
    const src = sourceForUrl(doc.url, sources)
    return { url: doc.url, title: doc.title || doc.url, official: official ?? !!src?.official, primary, type: type ?? (/pdf/i.test(doc.contentType ?? '') ? 'dokument' : 'strona'), published: doc.published, data, hash: hash(doc.text), excerpt: (doc.text ?? '').slice(0, 600) }
  }

  /** Uzupełnia dane strony naboru dokumentami (ogłoszenie, regulamin) – maks. 2 PDF na nabór. */
  async function enrichWithDocs(x, { fresh = false } = {}) {
    const picks = x.documents.filter((d) => ['ogloszenie', 'regulamin'].includes(d.type) && /\.pdf/i.test(d.url) && !/raport|konsultac/i.test(d.title + d.url)).slice(0, 2)
    const out = []
    for (const d of picks) {
      const doc = await fetcher.get(d.url, { fresh })
      if (doc.text) {
        let data = extractFromDocument(doc)
        if (ai?.extract) data = await ai.extract(doc, data).catch(() => data)
        data = dropWeakEvidence(data)
        // regulaminy opisują też okresy realizacji – terminy naboru bierzemy tylko ze strony naboru i z ogłoszenia
        if (d.type === 'regulamin') data = { ...data, deadline: null, opening_date: null }
        out.push(obsFromDoc({ ...doc, title: d.title }, data, { type: d.type }))
      }
    }
    return out
  }

  async function recordsFromPage(doc, { fresh = false, official, country = null } = {}) {
    let x = extractFromDocument(doc)
    // model AI (płatny) tylko dla stron, które w ogóle mówią o naborze – przy wielu śledzonych grantodawcach to istotny koszt
    if (ai?.extract && /nab[oó]r|konkurs|termin|wnios|grant|dotacj/i.test(doc.text ?? '')) x = await ai.extract(doc, x).catch(() => x)
    x = dropWeakEvidence(x)
    if (!looksLikeCall(doc, x)) return []
    const allDocsObs = await enrichWithDocs(x, { fresh })
    let docsObs = allDocsObs
    const programme = programmeFromUrl(doc.url, doc.title)
    const commonFor = (docsObs) => {
    // pusta lista na stronie naboru (np. brak sekcji o wnioskodawcach) nie zasłania danych z regulaminu
    const present = (v) => v != null && (!Array.isArray(v) || v.length)
    const pick = (f) => (present(x[f]) ? x[f] : null) ?? docsObs.map((o) => o.data[f]).find(present) ?? null
    return {
      programme_name: programme, institution: sourceForUrl(doc.url, sources)?.name?.split(' (')[0] ?? new URL(doc.url).host,
      country: countryOfUrl(doc.url, sources, country), region: pick('region'), themes: [...new Set([...x.themes, ...docsObs.flatMap((o) => o.data.themes)])].slice(0, 10),
      eligible_applicants: pick('eligible_applicants') ?? [], informal_groups: [x.informal_groups, ...docsObs.map((o) => o.data.informal_groups)].find((i) => i && i.mode !== 'unknown') ?? { mode: 'unknown', evidence: null },
      own_contribution: pick('own_contribution'), submission_method: pick('submission_method'), partnership: pick('partnership'), max_duration: pick('max_duration'),
      currency: pick('currency'), grant_min: pick('grant_min'), grant_max: pick('grant_max'),
      official_source_url: doc.url, application_form_url: x.application_form_url ?? x.documents.find((d) => /generator|witkac|system obsługi dotacji/i.test(d.title + d.url))?.url ?? null,
      documents: x.documents, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: x.documents.filter((d) => d.type === 'formularz').map((d) => d.title),
    }
    }
    let common = commonFor(docsObs)
    const ids = []
    if (x.rows.length) {
      for (const row of x.rows) {
        docsObs = docsForRow(allDocsObs, row.name)
        common = commonFor(docsObs)
        const rowData = { ...x, deadline: row.deadline, opening_date: row.opening, evidence: { ...x.evidence, deadline: { quote: row.evidence, url: doc.url }, opening_date: { quote: row.evidence, url: doc.url } } }
        const rec = { ...common, dedupe_hint: `${new URL(doc.url).host}#${doc.url.match(/nasze-programy\/([^/]+)/)?.[1] ?? ''}#${row.name}`, call_name: `${row.name}${programme && /edycja (20\d{2})/.test(programme) && !/20\d{2}/.test(row.name) ? ` (${programme.match(/edycja (20\d{2})/)[1]})` : ''}`, call_reference: null }
        ids.push(persist(rec, [obsFromDoc(doc, rowData, { primary: true, official }), ...docsObs.map((o) => (official ? { ...o, official } : o))], { recipe: { kind: 'page', url: doc.url, row: row.name, official }, provider: official ? 'organizator' : 'rejestr', call_profile: pageCallProfile(doc, rowData, programme) }))
      }
    } else {
      const t = titleName(doc.title)
      const rec = { ...common, call_name: !t || GENERIC_CALL.test(t.trim()) ? programme : t, call_reference: x.call_reference }
      ids.push(persist(rec, [obsFromDoc(doc, x, { primary: true, official }), ...docsObs.map((o) => (official ? { ...o, official } : o))], { recipe: { kind: 'page', url: doc.url, official }, provider: official ? 'organizator' : 'rejestr', call_profile: pageCallProfile(doc, x, programme) }))
    }
    return ids
  }

  function persistEc(r) {
    const observation = { url: r.official_source_url, title: `Funding & Tenders: ${r.call_reference}`, official: true, primary: true, type: 'api', data: { deadline: r.deadline, opening_date: r.opening_date, grant_min: r.grant_min, grant_max: r.grant_max, evidence: r.evidence }, excerpt: (r.conditions || r.description || '').slice(0, 600) }
    const informal = /informal groups? of young people/i.test(r.conditions + r.description) ? { mode: /not eligible|not to be considered/i.test(r.conditions + r.description) ? 'registered_only' : 'with_partner', evidence: (r.conditions + ' ' + r.description).match(/[^.]*informal groups?[^.]*\./i)?.[0] ?? null } : { mode: 'unknown', evidence: null }
    return persist({ ...r, informal_groups: informal, eligible_applicants: [], eligibility_rules: r.conditions ? [r.conditions.slice(0, 1500)] : [], eligible_costs: [], ineligible_costs: [], required_documents: [], themes: r.themes }, [observation], { recipe: { kind: 'ec', reference: r.call_reference }, provider: 'ec-ft', call_profile: r.call_profile })
  }

  /** Strona organizatora spoza rejestru: nie agregator, a regulamin/ogłoszenie/formularz są na tej samej domenie (lub to sam dokument PDF). */
  function organizerPage(doc, x) {
    const src = sourceForUrl(doc.url, sources)
    if (src?.category === 'aggregator' || src?.official === false) return false
    const host = new URL(doc.url).host
    if (/pdf/i.test(doc.contentType ?? '') || /\.pdf($|\?)/i.test(doc.url)) return /(regulamin|ogłoszeni|ogloszenie|nabór|konkurs)/i.test(doc.text.slice(0, 3000))
    return x.documents.some((d) => { try { return new URL(d.url).host === host && ['regulamin', 'ogloszenie', 'formularz'].includes(d.type) } catch { return false } })
  }

  /** Dopisuje agregator jako źródło pośrednie i zapisuje rozbieżne daty (źródło oficjalne wygrywa). */
  function attachAggregator(ids, doc, aggData) {
    // strona z kilkoma naborami (np. NOWEFIO P1 i P2–4): artykuł dotyczy tylko naborów o tych samych priorytetach
    const aggPr = priorities(`${doc.title ?? ''} ${(doc.text ?? '').slice(0, 1500)}`)
    for (const id of ids) {
      const rec = db.getOpportunity(id)
      if (!rec) continue
      if (ids.length > 1) { const rp = priorities(rec.call_name); if (!aggPr || !rp || ![...rp].some((n) => aggPr.has(n))) continue }
      db.upsertSource(id, { source_type: 'agregator', source_title: doc.title, source_url: doc.url, official: false, source_reliability: 3, publication_date: doc.published ?? null, extracted_content_reference: (doc.text ?? '').slice(0, 600) })
      const conf = []
      for (const f of ['deadline', 'opening_date']) if (aggData?.[f] && rec[f] && aggData[f].slice(0, 10) !== rec[f].slice(0, 10)) conf.push({ field: f, values: [{ value: rec[f], url: rec.official_source_url, official: true, quote: rec.field_evidence?.[f]?.quote ?? null }, { value: aggData[f], url: doc.url, official: false, quote: aggData.evidence?.[f]?.quote ?? null }], resolution: 'Przyjęto wartość ze źródła oficjalnego; agregator podaje inną datę.' })
      if (conf.length) db.upsertOpportunity({ ...rec, conflicts: [...(rec.conflicts ?? []), ...conf], verification_status: 'konflikt_zrodel' })
    }
  }

  /**
   * Szukanie strony grantodawcy dla tropu z agregatora: zapytanie z nazwą naboru (i instytucją) w wyszukiwarce,
   * tylko adresy spoza agregatorów, a strona musi dotyczyć tego samego naboru (wspólne słowa tytułu).
   */
  async function resolveViaSearch(lead, diag, budget) {
    const engine = web.find((w) => w.connected)
    // zapytanie wyszukiwarki kosztuje – tylko dla tropów wyraźnie związanych z projektem
    if (!engine || budget.left <= 0 || !lead.title || (lead.score != null && lead.score < 3)) return []
    budget.left--
    const q = `${cleanAggTitle(lead.title)} ${lead.institution ?? ''}`.replace(/\s+/g, ' ').trim().slice(0, 180)
    let results = []
    try { results = await engine.search(q, { count: 6 }) } catch (e) { diag.errors.push({ provider: engine.label, error: e.message }); return [] }
    diag.queries.push({ provider: engine.label, query: q, results: results.length, purpose: 'źródło dla tropu z agregatora' })
    for (const r of results.filter((x) => !isAggregator(x.url)).slice(0, 3)) {
      const od = await fetcher.get(r.url)
      if (!od.text || !sameCall(lead.title, od)) continue
      if (!(looksOfficial(od.url) || organizerPage(od, extractFromDocument(od)))) continue
      const ids = await recordsFromPage(od, { official: true })
      if (ids.length) return ids
    }
    return []
  }

  /** Rekord tylko z agregatora (status UNVERIFIED – nie potwierdzamy naboru, pokazujemy go jako trop do sprawdzenia). */
  function persistAggregatorOnly(doc, aggData, lead, country = 'PL') {
    return persist({ programme_name: cleanAggTitle(lead?.title ?? doc.title?.split(/\s[-|–]\s/)[0]) || null, call_name: cleanAggTitle(lead?.title ?? doc.title) || null, institution: lead?.institution ?? null, country: countryOfUrl(doc.url, sources, country), themes: aggData.themes, eligible_applicants: aggData.eligible_applicants, informal_groups: aggData.informal_groups, official_source_url: doc.url, documents: aggData.documents, currency: aggData.currency, grant_min: null, grant_max: null, eligibility_rules: [], eligible_costs: [], ineligible_costs: [], required_documents: [] }, [obsFromDoc(doc, { ...aggData, grant_min: null, grant_max: null }, { type: 'agregator', official: false })], { recipe: { kind: 'page', url: doc.url }, provider: lead?.source ?? 'wyszukiwarka', note: 'tylko źródło pośrednie' })
  }

  async function fromWebResult(item, diag, budget = { left: 0 }) {
    const doc = await fetcher.get(item.url)
    if (!doc.text) {
      // strona agregatora niedostępna dla programów (np. Cloudflare) – szukamy źródła po tytule z wyników wyszukiwarki
      if (isAggregator(item.url) && item.title) {
        const ids = await resolveViaSearch(item, diag, budget)
        if (ids.length) { attachAggregator(ids, { url: item.url, title: item.title, text: item.description ?? '', published: item.published }, null); return ids }
      }
      diag.errors.push({ url: item.url, error: doc.error ?? `http_${doc.status}` }); diag.rejected?.push({ url: item.url, reason: doc.error === 'robots' ? 'serwis nie pozwala na automatyczne pobieranie (robots.txt)' : 'nie udało się pobrać strony' }); return []
    }
    const sc = item.searchCountry ?? null
    if (looksOfficial(doc.url)) return recordsFromPage(doc, { official: true, country: sc })
    const aggData = extractFromDocument(doc)
    if (organizerPage(doc, aggData)) return recordsFromPage(doc, { official: true, country: sc })
    // agregator / nieznana domena: szukamy linku do źródła grantodawcy (jeden krok) i weryfikujemy tam
    const host = new URL(doc.url).host
    const officialLinks = doc.links.filter((l) => { try { const h = new URL(l.href).host; return h !== host && !isAggregator(l.href) && (looksOfficial(l.href) || /(nabor|konkurs|regulamin|grant|dotacj|program)/i.test(l.href + ' ' + l.text)) } catch { return false } }).slice(0, 3)
    for (const l of officialLinks) {
      const od = await fetcher.get(l.href)
      if (!od.text) continue
      if (!(looksOfficial(od.url) || organizerPage(od, extractFromDocument(od)))) continue
      const ids = await recordsFromPage(od, { official: true, country: sc })
      if (ids.length) { attachAggregator(ids, doc, aggData); return ids }
    }
    // brak linku do źródła (np. dotacje-info) – szukamy strony grantodawcy po nazwie naboru
    if (isAggregator(doc.url)) {
      const ids = await resolveViaSearch({ ...item, title: item.title || doc.title }, diag, budget)
      if (ids.length) { attachAggregator(ids, doc, aggData); return ids }
    }
    if (!looksLikeCall(doc, aggData)) { diag.rejected?.push({ url: item.url, reason: 'strona nie wygląda na ogłoszenie naboru (brak terminu, regulaminu lub formularza)' }); return [] }
    return [persistAggregatorOnly(doc, aggData, item.source ? item : null, sc ?? 'PL')]
  }

  /** Tropy z serwisów dla NGO: API granty.pl / grantowo.pl, indeks dotacje-info.pl, zapytania site: (fundusze.ngo.pl, witkac.pl). */
  async function aggregatorLeads(interp, diag) {
    const leads = []
    const onError = (e) => diag.errors.push(e)
    for (const s of sources.filter((x) => x.kind === 'wp_api' || x.kind === 'index')) {
      try {
        const found = s.kind === 'wp_api' ? await wpLeads(s, fetcher, interp.keywords, { onError }) : await indexLeads(s, fetcher, interp, { onError })
        diag.aggregators.push({ source: s.name.split(' (')[0].split(' – ')[0], found: found.length })
        leads.push(...found)
      } catch (e) { diag.errors.push({ provider: s.id, error: e.message }) }
    }
    const engine = web.find((w) => w.connected)
    if (engine) {
      for (const { source, query } of siteQueries(sources, interp)) {
        try {
          const r = await engine.search(query, { count: 8 })
          diag.queries.push({ provider: engine.label, query, results: r.length, purpose: 'serwis dostępny tylko przez wyszukiwarkę' })
          // listy i wyniki wyszukiwania serwisu to nie ogłoszenia – zostawiamy strony pojedynczych naborów
          const items = r.filter((x) => !/\/(aktualne|szukaj|search)\b|[?&](page|cats)/i.test(x.url) && !/witkac\.pl\/(strona|Account|offer)/i.test(x.url)).map((x) => ({ ...x, source }))
          diag.aggregators.push({ source: sources.find((x) => x.id === source)?.name.split(' (')[0].split(' – ')[0] ?? source, found: items.length })
          leads.push(...items)
        } catch (e) { diag.errors.push({ provider: engine.label, error: e.message }) }
      }
    }
    return leads
  }

  async function search({ query = '', filters = {}, profile = {}, userId }) {
    const interp = interpret({ text: query, profile, filters })
    if (filters.queries?.pl?.length) interp.queries.pl = filters.queries.pl.slice(0, 8)
    if (filters.queries?.en?.length) interp.queries.en = filters.queries.en.slice(0, 4)
    if (filters.queries?.national?.length) interp.queries.national = filters.queries.national.slice(0, 8)
    const diag = { providers: [], unavailable: [], errors: [], queries: [], rejected: [], aggregators: [] }
    const t0 = Date.now(); diag.timings = {}
    // limit czasu: po jego upływie nie pobieramy kolejnych stron – zwracamy to, co już zweryfikowano
    const deadline = t0 + (Number(filters.budgetMs) > 0 ? Math.min(Number(filters.budgetMs), 300000) : SEARCH_BUDGET_MS)
    const mark = (k) => { diag.timings[k] = Date.now() - t0 }
    const budget = { left: 8 } // wyszukiwania źródła dla tropów z agregatorów (limit zapytań wyszukiwarki)
    const seen = new Set()
    const ids = new Set()
    const scope = filters.scope ?? 'wszystkie'
    // kraj organizacji: Polska = pełna edycja polska; inny kraj UE = jego źródła krajowe + programy UE (bez polskich źródeł i agregatorów)
    const country = String(filters.country ?? 'PL').toUpperCase()
    const foreign = country !== 'PL'
    const inScope = new Set(sourcesForCountry(country, sources).map((s) => s.id))
    // 1. UE – oficjalne API
    if (scope !== 'krajowy' && ec) {
      try {
        for (const q of interp.queries.en.slice(0, 2)) for (const r of await ec.search(q, { includeClosed: filters.status === 'wszystkie' })) ids.add(persistEc(r))
        diag.providers.push(ec.label)
      } catch (e) { diag.errors.push({ provider: ec.label, error: e.message }); diag.unavailable.push({ provider: ec.label, reason: 'connection', connection: true }) }
    }
    mark('ue')
    // 2. Rejestr: oficjalne strony programów (Polska)
    if (scope !== 'miedzynarodowy') {
      // najpierw główne źródła, potem grantodawcy pasujący tematycznie do projektu (limit czasu nie starcza na wszystkich przy zimnej pamięci)
      const want = new Set((interp.concepts ?? []).map((c) => c.id))
      const rel = (s) => (s.core ? 100 : (s.themes ?? []).filter((t) => want.has(t)).length)
      for (const s of crawlSources.filter((x) => inScope.has(x.id)).sort((a, b) => rel(b) - rel(a))) {
        const name = s.name.split(' (')[0]
        try {
          let failed = 0
          const pages = await crawlSource(s, fetcher, { onError: (e) => { failed++; diag.errors.push(e) }, deadline: t0 + (deadline - t0) * 0.6 })
          for (const p of pages) for (const id of await recordsFromPage(p)) ids.add(id)
          // źródło „przeszukane” tylko wtedy, gdy udało się pobrać choć jedną stronę – inaczej mówimy o braku połączenia
          if (pages.length || !failed) diag.providers.push(name)
          // ostrzeżenie dla użytkownika tylko przy głównych źródłach; niedostępna strona pojedynczej fundacji trafia do diagnostyki
          else if (s.core) diag.unavailable.push({ provider: name, reason: 'connection', connection: true })
        } catch (e) { diag.errors.push({ provider: s.id, error: e.message }); if (s.core) diag.unavailable.push({ provider: name, reason: 'connection', connection: true }) }
      }
    }
    mark('rejestr')
    // 3. Wyszukiwarka internetowa (jeśli skonfigurowana)
    const connected = web.filter((w) => w.connected)
    for (const w of web.filter((x) => !x.connected)) diag.unavailable.push({ provider: w.label, reason: w.reason })
    for (const w of connected) {
      try {
        const perQuery = []
        const qs = foreign ? (interp.queries.national ?? []) : interp.queries.pl
        // w edycji europejskiej wyszukiwarka może zawęzić wyniki do oficjalnych domen kraju i UE (Claude web search)
        // domeny z katalogu (także z researchu); wpis ze ścieżką („gov.ie/en/…”) → sama domena – API wyszukiwarki przyjmuje domeny
        const allowedDomains = foreign ? [...new Set([...sources.filter((x) => inScope.has(x.id)).flatMap((x) => [...x.domains, x.searchDomain].filter(Boolean).map((d) => d.split('/')[0]).filter((d) => /\./.test(d) && !d.startsWith('.'))), 'europa.eu'])] : undefined
        for (const q of qs.slice(0, 8)) { const r = await w.search(q, { lang: foreign ? 'en' : 'pl', allowedDomains, country }); perQuery.push(r); diag.queries.push({ provider: w.label, query: q, results: r.length }) }
        mark('zapytania')
        // na zmianę z każdego zapytania (żeby lokalne zapytania nie zostały wyparte przez ogólne), bez agregatorów na początku
        const isAgg = (r) => sourceForUrl(r.url, sources)?.category === 'aggregator'
        const interleaved = []
        for (let i = 0; i < 10; i++) for (const list of perQuery) if (list[i]) interleaved.push(list[i])
        const uniq = [...new Map(interleaved.map((r) => [r.url, r])).values()].sort((a, b) => (isAgg(a) ? 1 : 0) - (isAgg(b) ? 1 : 0)).slice(0, 16)
        for (const r of uniq) seen.add(r.url)
        await pool(uniq, 4, Math.min(deadline, t0 + (deadline - t0) * 0.65), async (r) => { for (const id of await fromWebResult({ ...r, searchCountry: country }, diag, budget)) ids.add(id) }, diag)
        diag.providers.push(w.label)
      } catch (e) { diag.errors.push({ provider: w.label, error: e.message }) }
    }
    mark('wyszukiwarka')
    // 4. Serwisy dla NGO (agregatory): tylko odkrywanie – każdy trop weryfikujemy u grantodawcy
    if (aggregators && !foreign && scope !== 'miedzynarodowy' && deadline - Date.now() > 8000) {
      const errBefore = diag.errors.length
      // pobranie list tropów też mieści się w limicie (zostawiamy ~3 s na weryfikację i odpowiedź)
      let leadTimer
      const raw = await Promise.race([aggregatorLeads(interp, diag), new Promise((r) => { leadTimer = setTimeout(() => r([]), Math.max(0, deadline - Date.now() - 3000)) })]).finally(() => clearTimeout(leadTimer))
      // żaden serwis nie odpowiedział (same błędy pobierania) – to brak połączenia, a nie „0 tropów”
      if (!raw.length && diag.errors.length > errBefore) { diag.aggregators = []; diag.unavailable.push({ provider: 'Serwisy dla NGO', reason: 'connection', connection: true }) }
      const leads = rankLeads(raw.filter((l) => !seen.has(l.url)), interp).slice(0, 16)
      for (const l of leads) seen.add(l.url)
      await pool(leads, 4, deadline, async (l) => { for (const id of await fromWebResult(l, diag, budget)) ids.add(id) }, diag)
      if (diag.aggregators.length) diag.providers.push('Serwisy dla NGO (granty.pl, grantowo.pl, dotacje-info.pl, fundusze.ngo.pl, witkac.pl)')
    }
    mark('agregatory')
    const records = [...ids].map((id) => db.getOpportunity(id)).filter(Boolean)
      .map((r) => ({ ...r, relevance_hits: relevance(r, interp) }))
      // strony krajowe w języku kraju (np. niemieckim) nie zawierają polskich ani angielskich słów kluczowych – oficjalne źródła kraju zostają
      .filter((r) => r.relevance_hits > 0 || !interp.concepts.length || (foreign && r.country === country))
      // rekordy z innych krajów (z wcześniejszych wyszukiwań w bazie) nie trafiają do wyników tego kraju
      .filter((r) => !r.country || r.country === 'UE' || r.country === 'EU' || r.country === country)
    const searchId = userId ? db.addSearch(userId, query, filters, records.map((r) => r.id), diag) : null
    return { searchId, interpretation: interp, results: records.map((r) => withMeta(r)), diagnostics: diag }
  }

  function withMeta(r) {
    return { ...r, stale: isStale(r), sources: db.sources(r.id), alerts: db.alerts(r.id).slice(0, 5) }
  }

  /** Ponowna weryfikacja: pobranie źródeł na nowo (bez pamięci podręcznej), wersjonowanie i alerty zmian. */
  async function verify(id) {
    const rec = db.getOpportunity(id)
    if (!rec) return null
    const recipe = rec.source_metadata?.recipe
    try {
      if (recipe?.kind === 'ec' && ec) {
        const found = (await ec.search(recipe.reference, { includeClosed: true, pageSize: 5 })).find((r) => r.call_reference === recipe.reference)
        if (!found) throw new Error('Temat nie został odnaleziony w API portalu.')
        persistEc(found)
      } else if (recipe?.kind === 'page') {
        const doc = await fetcher.get(recipe.url, { fresh: true })
        if (!doc.text) throw new Error(`Nie udało się pobrać strony (${doc.error ?? doc.status}).`)
        await recordsFromPage(doc, { fresh: true, official: recipe.official })
      } else throw new Error('Brak informacji, jak odświeżyć ten rekord.')
      const after = db.getOpportunity(id)
      const changed = db.versions(id)[0]?.changed_fields ?? []
      return { ok: true, opportunity: withMeta(after), changed, previousStatus: rec.status }
    } catch (e) {
      db.logVerification(id, 'blad_odswiezenia', e.message)
      logEvent('weryfikacja', 'error', `Odświeżenie ${id}: ${e.message}`); db.addAlert(id, 'odswiezenie', 'Nie udało się odświeżyć źródła – dane mogą być nieaktualne. Sprawdź nabór na stronie grantodawcy.')
      return { ok: false, error: e.message, opportunity: withMeta(db.getOpportunity(id)) }
    }
  }

  /** Rozgrzewka (po starcie i co ~6 h): strony NIW i śledzonych grantodawców trafiają do pamięci podręcznej przed wyszukiwaniem. */
  async function warmup() {
    const t = Date.now()
    for (const s of crawlSources) {
      try { const pages = await crawlSource(s, fetcher, {}); for (const p of pages) await recordsFromPage(p) } catch (e) { logEvent('rozgrzewka', 'warn', `${s.id}: ${e.message}`) }
    }
    logEvent('rozgrzewka', 'info', `Oficjalne źródła wczytane do pamięci podręcznej w ${Math.round((Date.now() - t) / 1000)} s.`)
  }

  return { search, verify, withMeta, warmup, recordsFromPage, persistEc, fetcher, fetchDoc: (u) => fetcher.get(u, { fresh: true }) }
}

export { verifyEvidence }
