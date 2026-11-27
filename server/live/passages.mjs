/**
 * Fragmenty oficjalnych dokumentów KONKRETNEGO naboru odpowiadające na pytanie (np. „czy możemy kupić narzędzia?”).
 * Pobiera stronę naboru i dokumenty (regulamin, ogłoszenie, FAQ, instrukcja), dzieli na akapity z numerem strony
 * i wybiera najlepiej pasujące (rdzenie słów + słownik pojęć). Działa bez modelu AI; model – jeśli jest – formułuje odpowiedź na tej podstawie.
 */
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l')
const STOP = new Set('czy jak jakie ktore ktory moze mozemy mozna oraz albo tego tych jest sa dla przez przy nad pod oraz takze sie ten ta to na w z do od po we ze o i a lub'.split(' '))
const SYN = [
  ['narzedz', 'sprzet', 'wyposazen', 'zakup', 'srodk trwal', 'inwestyc', 'amortyz', 'koszt', 'wydat', 'kwalifikowal'],
  ['wklad', 'wlasn', 'finansow', 'osobow', 'rzeczow'],
  ['grup', 'nieformal', 'wnioskodaw', 'uprawnion', 'podmiot', 'organizac'],
  ['zalacznik', 'dokument', 'oswiadczen', 'statut', 'krs'],
  ['termin', 'nabor', 'skladan', 'zakonczen'],
  ['kwot', 'dotacj', 'grant', 'wysokosc', 'maksymal', 'minimal'],
  ['remont', 'adaptac', 'modernizac', 'budowl', 'inwestyc'],
  ['partner', 'partnerstw', 'konsorcj', 'wspoln'],
]
const terms = (q) => fold(q).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.slice(0, 6))
function expand(ts) {
  const out = new Map(ts.map((t) => [t, 1]))
  for (const t of ts) for (const g of SYN) if (g.some((x) => x.startsWith(t.slice(0, 5)) || t.startsWith(x.slice(0, 5)))) for (const x of g) if (!out.has(x)) out.set(x, 0.5)
  return out
}

export function splitPassages(doc) {
  const pages = (doc.text ?? '').split('\f')
  const out = []
  pages.forEach((pg, i) => {
    const paras = pg.split(/\n\s*\n|(?=\n\s*(?:\d+[.)]|§|[a-z]\)|•)\s)/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length > 60 && !/\.{6,}/.test(x))
    let buf = ''
    for (const p of paras) { if ((buf + ' ' + p).length > 700 && buf) { out.push({ text: buf.trim(), page: pages.length > 1 ? i + 1 : null }); buf = p } else buf = buf ? `${buf} ${p}` : p }
    if (buf) out.push({ text: buf.trim(), page: pages.length > 1 ? i + 1 : null })
  })
  return out
}

export async function passagesForOpportunity(opp, question, fetcher, { limit = 4 } = {}) {
  const docs = [{ url: opp.official_source_url, title: 'Strona naboru', type: 'strona' }, ...(opp.documents ?? []).filter((d) => ['regulamin', 'ogloszenie', 'faq', 'instrukcja', 'kryteria'].includes(d.type) && /\.pdf|\.docx?/i.test(d.url) && !/raport|konsultac/i.test(d.title + d.url)).slice(0, 4)]
  const ts = expand(terms(question))
  const scored = []
  for (const d of docs) {
    const doc = await fetcher.get(d.url)
    if (!doc.text) continue
    for (const p of splitPassages(doc)) {
      const f = fold(p.text)
      let s = 0
      for (const [t, w] of ts) if (f.includes(t)) s += w
      if (s > 0) scored.push({ id: `${d.url}#${p.page ?? 0}#${scored.length}`, doc: d.title, url: d.url, type: d.type, page: p.page, text: p.text.slice(0, 900), score: s })
    }
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit)
}
