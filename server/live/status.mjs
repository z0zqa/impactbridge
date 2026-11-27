/**
 * STATUS NABORU I DEDUPLIKACJA
 * Status wynika z dowodów w oficjalnych źródłach (nie z fragmentu wyników wyszukiwania):
 *  OPEN      – oficjalne źródło potwierdza trwający nabór (termin w przyszłości, otwarcie w przeszłości lub brak),
 *  UPCOMING  – oficjalne źródło potwierdza przyszłe otwarcie,
 *  CLOSED    – termin minął (czas Europe/Warsaw) lub oficjalne źródło mówi o zakończeniu,
 *  CANCELLED – oficjalne źródło potwierdza unieważnienie,
 *  UNVERIFIED– brak oficjalnego potwierdzenia aktualności (np. tylko agregator albo brak dat).
 */

const fmt = (iso) => (iso ? new Date(iso).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', dateStyle: 'long', timeStyle: 'short' }) : '—')

export function determineStatus({ official, deadline, opening_date, cancelled, closed, conflicts = [] }, now = new Date()) {
  const t = now.getTime()
  if (!official) return { status: 'UNVERIFIED', verification_status: 'tylko_zrodlo_posrednie', reason: 'Nabór znaleziono wyłącznie w źródle pośrednim (agregator) – brak potwierdzenia u grantodawcy.' }
  if (cancelled) return { status: 'CANCELLED', verification_status: 'zweryfikowany', reason: 'Oficjalne źródło informuje o unieważnieniu lub odwołaniu naboru.' }
  const vs = conflicts.length ? 'konflikt_zrodel' : 'zweryfikowany'
  if (deadline) {
    if (Date.parse(deadline) < t) return { status: 'CLOSED', verification_status: vs, reason: `Termin składania (${fmt(deadline)}, czas warszawski) już minął.` }
    if (opening_date && Date.parse(opening_date) > t) return { status: 'UPCOMING', verification_status: vs, reason: `Nabór rozpocznie się ${fmt(opening_date)}; termin: ${fmt(deadline)}.` }
    return { status: 'OPEN', verification_status: vs, reason: `Oficjalne źródło podaje termin składania ${fmt(deadline)}${opening_date ? ` (nabór od ${fmt(opening_date)})` : ''}.` }
  }
  if (closed) return { status: 'CLOSED', verification_status: vs, reason: 'Oficjalne źródło informuje o zakończeniu naboru.' }
  if (opening_date && Date.parse(opening_date) > t) return { status: 'UPCOMING', verification_status: 'czesciowo', reason: `Nabór zapowiedziany od ${fmt(opening_date)}; termin zakończenia nie jest znany.` }
  return { status: 'UNVERIFIED', verification_status: 'brak_dat', reason: 'Oficjalna strona istnieje, ale nie znaleziono terminu naboru – nie uznajemy go za otwarty.' }
}

/**
 * Łączenie informacji z wielu źródeł: wartości ze źródeł oficjalnych mają pierwszeństwo, a różnice dat
 * między źródłami są zapisywane jako konflikt (z dowodami), nie są rozstrzygane po cichu.
 */
export function mergeObservations(obs) {
  const fields = ['deadline', 'opening_date', 'grant_min', 'grant_max']
  const official = obs.filter((o) => o.official)
  const pool = official.length ? official : obs
  const merged = {}
  const conflicts = []
  for (const f of fields) {
    const withVal = pool.filter((o) => o.data[f] != null)
    if (withVal.length) {
      // preferuj stronę naboru (html) przed załącznikami, chyba że strona nie ma wartości
      const primary = withVal.find((o) => o.primary) ?? withVal[0]
      merged[f] = primary.data[f]
      merged[`${f}__evidence`] = primary.data.evidence?.[f] ?? null
    }
    const distinct = [...new Map(obs.filter((o) => o.data[f] != null).map((o) => [String(o.data[f]), o])).values()]
    if (distinct.length > 1) conflicts.push({ field: f, values: distinct.map((o) => ({ value: o.data[f], url: o.url, official: o.official, quote: o.data.evidence?.[f]?.quote ?? null })), resolution: official.length ? 'Przyjęto wartość ze strony naboru grantodawcy (źródło oficjalne).' : 'Brak źródła oficjalnego – wartość niezweryfikowana.' })
  }
  return { merged, conflicts }
}

const norm = (s) => (s ?? '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, ' ').trim()

export function canonicalUrl(u) {
  try { const x = new URL(u); return `${x.host.replace(/^www\./, '')}${x.pathname.replace(/\/$/, '')}`.toLowerCase() } catch { return norm(u) }
}

/**
 * Klucz deduplikacji: identyfikator naboru (np. ERASMUS-YOUTH-2027-…, KA210-YOU) albo oficjalny adres + nazwa naboru + rok.
 * Różne akcje, sektory i lata mają różne klucze (KA210-SCH ≠ KA210-YOU; Priorytet 1 ≠ Priorytety 2–4).
 */
export function dedupeKey(rec) {
  if (rec.call_reference) return `ref:${norm(rec.call_reference)}`
  // wiersz tabeli terminów (np. „Priorytety 2–4”) – ten sam nabór opisany na kilku stronach tej samej edycji
  if (rec.dedupe_hint) return `row:${norm(rec.dedupe_hint)}#${(rec.call_name ?? '').match(/20\d{2}/)?.[0] ?? ''}`
  // rok edycji z nazwy lub adresu (stabilny przy zmianie terminu); dopiero potem z dat
  const year = (rec.call_name ?? '').match(/20\d{2}/)?.[0] || (rec.official_source_url ?? '').match(/20\d{2}/)?.[0] || (rec.deadline ?? rec.opening_date ?? '').slice(0, 4) || ''
  return `url:${canonicalUrl(rec.official_source_url)}#${norm(rec.call_name ?? rec.programme_name)}#${year}`
}

/** Czy rekord wymaga ponownej weryfikacji (stare dane nie są pokazywane jako aktualne). */
export const isStale = (rec, maxAgeH = 72, now = Date.now()) => !rec.last_checked_at || now - Date.parse(rec.last_checked_at) > maxAgeH * 3600e3
