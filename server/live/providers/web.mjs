/**
 * Dostawcy wyszukiwania w internecie (wymagają klucza w zmiennej środowiskowej serwera):
 *  - Brave Search API (BRAVE_SEARCH_API_KEY),
 *  - narzędzie web_search w Claude API (ANTHROPIC_API_KEY) – zwracamy wyłącznie adresy z wyników narzędzia, nie tekst modelu.
 * Wynik: [{ url, title, description, published }]. Bez klucza dostawca jest „niepołączony” – nie symulujemy wyników.
 */
/** Państwa UE, dla których Brave Search przyjmuje parametr country (sprawdzone 12.2026). */
export const BRAVE_COUNTRIES = new Set(['AT', 'BE', 'DE', 'DK', 'ES', 'FI', 'FR', 'GR', 'IT', 'NL', 'PL', 'PT', 'SE'])

export function createBraveProvider({ apiKey = process.env.BRAVE_SEARCH_API_KEY, fetchImpl = fetch } = {}) {
  return {
    id: 'brave', label: 'Brave Search API', connected: !!apiKey,
    reason: apiKey ? null : 'Brak zmiennej BRAVE_SEARCH_API_KEY na serwerze.',
    async search(q, { count = 10, lang = 'pl', country = null } = {}) {
      if (!apiKey) throw Object.assign(new Error('Wyszukiwarka Brave nie jest skonfigurowana.'), { code: 'search_unavailable' })
      // Brave filtruje tylko część państw UE (bez m.in. CZ, IE, HU, RO, SK, BG, HR, CY, EE, LV, LT, LU, MT, SI – HTTP 422);
      // wtedy szukamy bez filtra kraju – zapytania i tak zawierają nazwę kraju i słowa w jego języku
      const cc = country && country !== 'PL' ? country.toUpperCase() : lang === 'pl' ? 'PL' : null
      const want = cc && BRAVE_COUNTRIES.has(cc) ? cc.toLowerCase() : 'all'
      const url = (c) => `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(q)}&count=${count}&search_lang=${lang}&country=${c}&freshness=py`
      let res = await fetchImpl(url(want), { headers: { 'X-Subscription-Token': apiKey, Accept: 'application/json' } })
      if (res.status === 422 && want !== 'all') res = await fetchImpl(url('all'), { headers: { 'X-Subscription-Token': apiKey, Accept: 'application/json' } })
      if (res.status === 429) throw Object.assign(new Error('Przekroczono limit zapytań wyszukiwarki.'), { code: 'rate_limited' })
      if (!res.ok) throw new Error(`Brave Search: HTTP ${res.status}`)
      const j = await res.json()
      return (j.web?.results ?? []).map((r) => ({ url: r.url, title: r.title, description: (r.description ?? '').replace(/<[^>]+>/g, ''), published: r.page_age ?? r.age ?? null }))
    },
  }
}

export function createClaudeSearchProvider({ client, model = process.env.IMPACTBRIDGE_MODEL ?? 'claude-opus-5-5' } = {}) {
  return {
    id: 'claude-web-search', label: 'Wyszukiwanie w sieci przez Claude API', connected: !!client,
    reason: client ? null : 'Brak zmiennej ANTHROPIC_API_KEY na serwerze.',
    async search(q, { allowedDomains, country = 'PL' } = {}) {
      if (!client) throw Object.assign(new Error('Wyszukiwanie przez Claude API nie jest skonfigurowane.'), { code: 'search_unavailable' })
      const tool = { type: 'web_search_20260209', name: 'web_search', max_uses: 4 }
      if (allowedDomains?.length) tool.allowed_domains = allowedDomains.slice(0, 60)
      const res = await client.messages.create({
        model, max_tokens: 4000,
        output_config: { effort: 'low' },
        system: `You search the web for official pages of grant calls for NGOs and community groups based in ${country === 'PL' ? 'Poland' : `the EU country with ISO code ${country}`}. Run searches; the application reads only the search results, so you may answer briefly.`,
        tools: [tool],
        messages: [{ role: 'user', content: country === 'PL' ? `Szukaj oficjalnych stron naborów/konkursów: ${q}` : `Find official pages of open grant calls: ${q}` }],
      })
      const out = []
      for (const b of res.content) {
        if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of b.content) if (r.type === 'web_search_result') out.push({ url: r.url, title: r.title, description: '', published: r.page_age ?? null })
      }
      return out
    },
  }
}
