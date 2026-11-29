/**
 * Przeglądanie publicznych stron źródeł z rejestru (kind: 'crawl'): od stron startowych, po linkach pasujących do wzorca,
 * w obrębie domeny źródła, z limitem stron i głębokości. Szanuje robots.txt (przez fetcher).
 */
export async function crawlSource(source, fetcher, { fresh = false, onError, deadline = Infinity } = {}) {
  const seen = new Set()
  const pages = []
  let frontier = source.seeds.map((u) => ({ url: u, depth: 0 }))
  while (frontier.length && pages.length < (source.maxPages ?? 25)) {
    const next = []
    for (const { url, depth } of frontier) {
      if (seen.has(url) || pages.length >= (source.maxPages ?? 25)) continue
      // limit czasu wyszukiwania: kończymy na stronach już pobranych (świeże wpisy z pamięci podręcznej i tak są dostępne)
      if (Date.now() > deadline) return pages
      seen.add(url)
      const doc = await fetcher.get(url, { fresh })
      if (!doc.text) { onError?.({ url, error: doc.error ?? `http_${doc.status}` }); continue }
      pages.push(doc)
      if (depth >= (source.depth ?? 1)) continue
      for (const l of doc.links) {
        const href = l.href.split('#')[0]
        if (!seen.has(href) && source.follow.test(href) && source.domains.some((d) => href.includes(d)) && !/\.(pdf|docx?|jpg|png|zip)$/i.test(href)) next.push({ url: href, depth: depth + 1 })
      }
    }
    // najpierw bieżące i przyszłe edycje, starsze na końcu (limit stron nie jest zużywany na archiwum)
    const y = new Date().getFullYear()
    const rank = (u) => { const m = u.match(/20(\d{2})/); if (!m) return 1; const yy = 2000 + Number(m[1]); return yy >= y ? 0 : yy === y - 1 ? 2 : 9 }
    frontier = next.filter((n, i, a) => a.findIndex((x) => x.url === n.url) === i).sort((a, b) => rank(a.url) - rank(b.url)).filter((n) => rank(n.url) < 9)
  }
  return pages
}
