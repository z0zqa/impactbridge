/**
 * Komisja Europejska – oficjalne API wyszukiwarki portalu Funding & Tenders (SEDIA).
 * Publiczny punkt końcowy używany przez sam portal; zwraca terminy, statusy i budżety tematów (topics).
 * Kody statusu: 31094501 – zapowiedziany, 31094502 – otwarty, 31094503 – zamknięty.
 */
const ENDPOINT = 'https://api.tech.ec.europa.eu/search-api/prod/rest/search'
const STATUS = { 31094501: 'UPCOMING', 31094502: 'OPEN', 31094503: 'CLOSED' }
const PROGRAMMES = [[/^ERASMUS/, 'Erasmus+'], [/^ESC/, 'Europejski Korpus Solidarności'], [/^CERV/, 'CERV – Obywatele, Równość, Prawa i Wartości'], [/^LIFE/, 'LIFE'], [/^CREA/, 'Kreatywna Europa'], [/^HORIZON/, 'Horyzont Europa'], [/^AMIF/, 'AMIF'], [/^EU4H/, 'EU4Health'], [/^DIGITAL/, 'Cyfrowa Europa'], [/^SMP|^SMEP/, 'Program jednolitego rynku'], [/^JUST/, 'Sprawiedliwość'], [/^CEF/, 'CEF'], [/^EMFAF/, 'EFMRA'], [/^ISF/, 'ISF'], [/^RFCS/, 'RFCS'], [/^EUAF/, 'EUAF'], [/^EDF/, 'EDF'], [/^I3/, 'Interreg I3'], [/^SOCPL/, 'ESF+ / SOCPL']]
const first = (v) => (Array.isArray(v) ? v[0] : v)
const strip = (h) => (h ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

function budget(meta) {
  try {
    const b = JSON.parse(first(meta.budgetOverview) ?? '{}')
    const rows = Object.values(b.budgetTopicActionMap ?? {}).flat()
    const mins = rows.map((r) => r.minContribution).filter((x) => typeof x === 'number' && x > 0)
    const maxs = rows.map((r) => r.maxContribution).filter((x) => typeof x === 'number' && x > 0)
    const callBudget = rows.reduce((a, r) => a + Object.values(r.budgetYearMap ?? {}).reduce((x, y) => x + (Number(y) || 0), 0), 0) || null
    const expected = rows.map((r) => r.expectedGrants).find((x) => typeof x === 'number') ?? null
    return { callBudget, expected, min: mins.length ? Math.min(...mins) : null, max: maxs.length ? Math.max(...maxs) : null, raw: rows[0] ? `budżet tematu: ${rows[0].budgetYearMap ? JSON.stringify(rows[0].budgetYearMap) : '—'}; min. wkład UE: ${rows[0].minContribution ?? '—'}; maks. wkład UE: ${rows[0].maxContribution ?? '—'}` : null }
  } catch { return { callBudget: null, expected: null, min: null, max: null, raw: null } }
}

/** Kraje wymieniane w opisach naborów (EN) → nazwy polskie. */
const COUNTRIES = { Austria: 'Austria', Belgium: 'Belgia', Bulgaria: 'Bułgaria', Croatia: 'Chorwacja', Cyprus: 'Cypr', Czechia: 'Czechy', 'Czech Republic': 'Czechy', Denmark: 'Dania', Estonia: 'Estonia', Finland: 'Finlandia', France: 'Francja', Germany: 'Niemcy', Greece: 'Grecja', Hungary: 'Węgry', Ireland: 'Irlandia', Italy: 'Włochy', Latvia: 'Łotwa', Lithuania: 'Litwa', Luxembourg: 'Luksemburg', Malta: 'Malta', Netherlands: 'Holandia', Poland: 'Polska', Portugal: 'Portugalia', Romania: 'Rumunia', Slovakia: 'Słowacja', Slovenia: 'Słowenia', Spain: 'Hiszpania', Sweden: 'Szwecja', Albania: 'Albania', Serbia: 'Serbia', Montenegro: 'Czarnogóra', 'North Macedonia': 'Macedonia Północna', 'Bosnia and Herzegovina': 'Bośnia i Hercegowina', Kosovo: 'Kosowo', Ukraine: 'Ukraina', Moldova: 'Mołdawia', Georgia: 'Gruzja', Turkey: 'Turcja', Türkiye: 'Turcja', Norway: 'Norwegia', Iceland: 'Islandia', Liechtenstein: 'Liechtenstein' }
/** Kraje, do których skierowany jest nabór kaskadowy – tylko gdy tekst wymienia je jawnie jako zasięg. */
export function cascadeCountries(text) {
  const m = text.match(/(?:across|in|from)\s+(?:the\s+following\s+)?(?:six|five|four|three|seven|eight|nine|ten|\d+)?\s*(?:european\s+)?countries[:\s]+([^.]{5,300})/i)
  if (!m) return null
  const found = Object.keys(COUNTRIES).filter((c) => new RegExp(`\\b${c}\\b`).test(m[1]))
  return found.length ? [...new Set(found.map((c) => COUNTRIES[c]))] : null
}

export function mapEcResult(r) {
  const m = r.metadata ?? {}
  const id = first(m.identifier) ?? first(m.callIdentifier)
  const url = first(m.url) ?? r.url
  const deadlineRaw = (m.deadlineDate ?? []).slice().sort().pop() ?? null
  const startRaw = first(m.startDate) ?? null
  const b = budget(m)
  const conditions = strip(first(m.topicConditions)).slice(0, 4000)
  const description = strip(first(m.descriptionByte)).slice(0, 4000)
  const apiQuote = (label, v) => ({ quote: `${label}: ${v}`, url, api: true })
  const evidence = {}
  if (deadlineRaw) evidence.deadline = apiQuote('deadlineDate (API portalu Funding & Tenders)', deadlineRaw)
  if (startRaw) evidence.opening_date = apiQuote('startDate (API portalu Funding & Tenders)', startRaw)
  if (b.raw) { evidence.grant_max = apiQuote('budgetOverview', b.raw) }
  const status = STATUS[first(m.status)] ?? null
  if (status) evidence.status = apiQuote('status (API portalu)', `${first(m.status)} → ${status}`)
  const day = (iso) => (iso ? iso.slice(0, 10) : null)
  const actionTypes = (m.typesOfAction ?? []).join(', ')
  const family = /^(HORIZON|DIGITAL|EIC|EDF|CEF|I3|EURATOM|RFCS|EISMEA|SMP)/.test(id ?? '') || /Research and Innovation|Innovation Action|Coordination and Support|Deployment/i.test(actionTypes) ? 'badania_innowacje'
    : /^(ERASMUS|ESC)/.test(id ?? '') ? 'edukacja_mlodziez' : /^CERV|^JUST|^AMIF/.test(id ?? '') ? 'spoleczenstwo_obywatelskie' : /^LIFE/.test(id ?? '') ? 'srodowisko' : /^CREA/.test(id ?? '') ? 'kultura' : /SPORT/.test(id ?? '') ? 'sport' : 'inne'
  const consortiumText = `${conditions} ${description}`.match(/[^.]*(at least (two|three|four|2|3|4) (independent )?(legal )?(entities|applicants|organisations|partners)|consortium (must|composed|of at least)|minimum (two|three|2|3) (organisations|entities|partners))[^.]*\./i)?.[0] ?? null
  // typ 8 = nabór kaskadowy (finansowanie dla organizacji trzecich) ogłaszany przez beneficjenta projektu UE – inny organizator, budżet i zasady niż temat KE
  const cascade = first(m.type) === '8'
  const cascadeText = cascade ? strip([first(m.furtherInformation), first(m.beneficiaryAdministration), first(m.destinationDetails)].filter(Boolean).join(' ')).slice(0, 4000) : ''
  const cascadeInfo = cascade ? { project: first(m.projectAcronym) ?? null, project_name: first(m.projectName) ?? null, organizer: strip(first(m.furtherInformation)).match(/implemented by ([^.]{3,200})\./i)?.[1] ?? null, budget_total: Number(first(m.budget)) || null, duration: first(m.duration) ?? null, countries: cascadeCountries(cascadeText) } : null
  const callProfile = {
    summary: (cascade ? cascadeText : description).slice(0, 900) || null,
    cascade: cascadeInfo,
    family, action_types: actionTypes || null,
    requires_consortium: !!consortiumText, consortium_evidence: consortiumText,
    call_budget: b.callBudget, call_budget_currency: b.callBudget ? 'EUR' : null, expected_grants: b.expected,
    project_min: b.min, project_max: b.max,
    tags: m.tags ?? [],
  }
  return {
    programme_name: PROGRAMMES.find(([re]) => re.test(id ?? ''))?.[1] ?? 'Program UE (Funding & Tenders)',
    call_name: cascade ? `${first(m.title) ?? id} – cascade funding call (project ${cascadeInfo.project ?? 'EU'})` : first(m.title) ?? r.summary,
    // nabór kaskadowy ma własny identyfikator (ten sam temat KE może mieć kilka takich naborów i własny, zamknięty nabór główny)
    call_reference: cascade ? `${id}#${cascadeInfo.project ?? first(m.ccm2Id) ?? 'kaskada'}` : id,
    institution: cascade ? `${cascadeInfo.organizer ?? 'Beneficjent projektu UE'} (projekt ${cascadeInfo.project ?? 'UE'})` : 'Komisja Europejska / agencja wykonawcza',
    country: 'UE', region: null, sector: (m.typesOfAction ?? []).join(', ') || null,
    themes: [...new Set([...(m.tags ?? []), ...(m.keywords ?? []).filter((k) => !/^[A-Z0-9-]+$/.test(k))])].slice(0, 12),
    deadline: deadlineRaw ? `${day(deadlineRaw)}T21:59:00.000Z` : null, deadline_date_only: true,
    opening_date: startRaw ? `${day(startRaw)}T00:00:00.000Z` : null,
    grant_min: b.min, grant_max: b.max, currency: b.min != null || b.max != null ? 'EUR' : null,
    official_source_url: url, application_form_url: url, submission_method: cascade ? 'Zgodnie z ogłoszeniem organizatora naboru kaskadowego (szczegóły na stronie naboru w Funding & Tenders Portal).' : 'Elektronicznie przez Funding & Tenders Portal (konto EU Login).',
    api_status: status, conditions, description: cascade ? cascadeText : description, evidence, call_profile: callProfile,
    documents: [{ type: 'ogloszenie', title: 'Strona tematu w Funding & Tenders Portal', url }],
  }
}

export function createEcProvider({ fetchImpl = fetch } = {}) {
  return {
    id: 'ec-ft', label: 'API Funding & Tenders (KE)',
    async search(text, { includeClosed = false, pageSize = 15 } = {}) {
      const statuses = includeClosed ? ['31094501', '31094502', '31094503'] : ['31094501', '31094502']
      const fd = new FormData()
      fd.append('query', new Blob([JSON.stringify({ bool: { must: [{ terms: { type: ['1', '2', '8'] } }, { terms: { status: statuses } }] } })], { type: 'application/json' }))
      fd.append('languages', new Blob([JSON.stringify(['en'])], { type: 'application/json' }))
      const url = `${ENDPOINT}?apiKey=SEDIA&text=${encodeURIComponent(text)}&pageSize=${pageSize}&pageNumber=1`
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 25000)
      try {
        const res = await fetchImpl(url, { method: 'POST', body: fd, signal: ctrl.signal, headers: { Accept: 'application/json' } })
        if (!res.ok) throw new Error(`API Funding & Tenders: HTTP ${res.status}`)
        const j = await res.json()
        return (j.results ?? []).filter((r) => /topic-details|competitive-calls/.test(first(r.metadata?.url) ?? r.url ?? '')).map(mapEcResult)
      } finally { clearTimeout(t) }
    },
  }
}
