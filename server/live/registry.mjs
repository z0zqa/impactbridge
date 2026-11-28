/**
 * REJESTR ŹRÓDEŁ FINANSOWANIA
 * Dodanie źródła = dodanie wpisu (bez zmian w silniku). Rodzaje dostępu:
 *  - 'ec_api'  – oficjalne API wyszukiwarki portalu Funding & Tenders KE (to samo, z którego korzysta portal),
 *  - 'crawl'   – publiczne strony list programów / ogłoszeń; podążamy za linkami w obrębie domeny (wzorzec `follow`),
 *  - 'rss'     – kanał RSS (jeśli jest),
 *  - 'search'  – źródło dostępne tylko przez wyszukiwarkę (np. aplikacje JS, serwisy blokujące roboty); `siteQuery` = osobne zapytania z `site:`,
 *  - 'wp_api'  – publiczne API wyszukiwania serwisu na WordPressie (/wp-json/wp/v2/posts?search=),
 *  - 'index'   – publiczny indeks naborów (JSON) udostępniony robotom.
 * `official: false` = agregator – pomaga odkryć nabór, ale nie wystarcza do weryfikacji.
 * Domeny oficjalne służą do rozpoznania, czy znaleziony adres jest źródłem grantodawcy.
 */
export const SOURCES = [
  // --- Polska: instytucje publiczne ---
  { id: 'niw', name: 'Narodowy Instytut Wolności – CRSO (PROO, NOWEFIO, Korpus Solidarności, MMS, Fundusz Młodzieżowy…)', category: 'pl_public', official: true, reliability: 1, country: 'PL',
    domains: ['niw.gov.pl'], kind: 'crawl', seeds: ['https://niw.gov.pl/nasze-programy/'],
    follow: /niw\.gov\.pl\/(nasze-programy|ivy-2026)\/[^?#]*(edycja-202[6-9]|nabor|konkurs|ogloszenie|moc-malych|fundusz-mlodziezowy|korpus-solidarnosci|uniwersytety|rohis|inicjatywa|pamiec|organizacje-poradnicze|miedzynarodowe-domy)/i,
    maxPages: 60, depth: 2, themes: ['społeczeństwo obywatelskie', 'organizacje pozarządowe', 'inicjatywy lokalne', 'wolontariat', 'młodzież'] },
  { id: 'fundusze-europejskie', name: 'Portal Funduszy Europejskich (wyszukiwarka naborów)', category: 'pl_public', official: true, reliability: 1, country: 'PL',
    domains: ['funduszeeuropejskie.gov.pl'], kind: 'search', note: 'Wyszukiwarka naborów działa w przeglądarce (JavaScript) – dostęp przez dostawcę wyszukiwania.' },
  { id: 'gov-pl', name: 'Ministerstwa i urzędy centralne (gov.pl)', category: 'pl_public', official: true, reliability: 1, country: 'PL',
    domains: ['gov.pl'], kind: 'search' },
  { id: 'nfosigw', name: 'NFOŚiGW i wojewódzkie fundusze ochrony środowiska', category: 'pl_public', official: true, reliability: 1, country: 'PL',
    domains: ['gov.pl/web/nfosigw', 'wfos', 'wfosigw'], kind: 'search', themes: ['środowisko', 'edukacja ekologiczna'] },
  { id: 'samorzady', name: 'Urzędy marszałkowskie, wojewódzkie, powiaty i gminy (otwarte konkursy ofert)', category: 'pl_public', official: true, reliability: 1, country: 'PL',
    domains: ['.gov.pl', 'bip.', 'um.', 'mazovia.pl', 'umwd.', 'malopolska.pl', 'slaskie.pl', 'lodzkie.pl', 'pomorskie.eu', 'wielkopolskie.pl'], kind: 'search', note: 'Ogłoszenia samorządów są rozproszone – wyszukiwanie z nazwą województwa / gminy.' },
  // --- UE ---
  { id: 'ec-ft', name: 'Komisja Europejska – Funding & Tenders Portal (Erasmus+, EKS, CERV, LIFE, Kreatywna Europa, Interreg…)', category: 'eu', official: true, reliability: 1, country: 'EU',
    domains: ['ec.europa.eu', 'europa.eu'], kind: 'ec_api' },
  { id: 'erasmus-pl', name: 'Erasmus+ i Europejski Korpus Solidarności – Narodowa Agencja (FRSE)', category: 'eu', official: true, reliability: 1, country: 'PL',
    domains: ['erasmusplus.org.pl', 'frse.org.pl', 'eks.org.pl'], kind: 'search' },
  { id: 'interreg', name: 'Programy Interreg z udziałem Polski', category: 'eu', official: true, reliability: 1, country: 'EU',
    domains: ['interreg-central.eu', 'interreg-baltic.eu', 'southbaltic.eu', 'interreg.eu', 'plsk.eu', 'pl-cz.eu', 'interreg-npl.eu'], kind: 'search' },
  // --- prywatne / korporacyjne ---
  { id: 'fundacje-korporacyjne', name: 'Fundacje korporacyjne i bankowe (np. Fundacja Orlen, PZU, PKO BP, BGK, Santander)', category: 'private', official: true, reliability: 1, country: 'PL',
    domains: ['fundacja.orlen.pl', 'pzu.pl', 'fundacjapkobp.pl', 'fundacjabgk.pl', 'santander.pl', 'fundacjapge.pl', 'fundacjaenerga.pl', 'tauron.pl', 'lotto.pl'], kind: 'search' },
  { id: 'fundacje-prywatne', name: 'Fundacje prywatne i programy grantowe (np. Fundacja Batorego, PAFW, FRSI)', category: 'private', official: true, reliability: 1, country: 'PL',
    domains: ['batory.org.pl', 'pafw.pl', 'frsi.org.pl', 'dzialajlokalnie.pl', 'fundacjawspomaganiawsi.pl', 'ceo.org.pl', 'fundusze-ekologiczne'], kind: 'search', themes: ['inicjatywy lokalne', 'grupy nieformalne', 'edukacja'] },
  // --- system organizatorów konkursów (strony publikuje sam urząd / grantodawca) ---
  { id: 'witkac', name: 'Witkac.pl – generator wniosków samorządów i instytucji (ogłoszenia konkursów publikuje organizator)', category: 'pl_public', official: true, reliability: 2, country: 'PL',
    domains: ['witkac.pl'], kind: 'search', siteQuery: true,
    note: 'Publiczna tabela konkursów nie jest dostępna dla programów (HTTP 403), a robots.txt wyklucza /public – odkrywanie przez wyszukiwarkę (site:witkac.pl).' },
  // --- agregatory (tylko odkrywanie) ---
  { id: 'ngo-pl', name: 'NGO.pl – Fundusze (agregator)', category: 'aggregator', official: false, reliability: 3, country: 'PL',
    domains: ['ngo.pl'], kind: 'search', siteQuery: 'fundusze.ngo.pl',
    note: 'Serwis zabezpiecza strony przed programami (Cloudflare) – korzystamy tylko z tytułów i opisów w wynikach wyszukiwarki; nabór zawsze potwierdzamy u grantodawcy.' },
  { id: 'granty-pl', name: 'Granty.pl (agregator)', category: 'aggregator', official: false, reliability: 3, country: 'PL',
    domains: ['granty.pl'], kind: 'wp_api', api: 'https://granty.pl/wp-json/wp/v2/posts',
    note: 'Wyszukiwanie przez publiczne API serwisu (WordPress). Artykuły zwykle linkują do strony grantodawcy i dokumentów – tam weryfikujemy nabór.' },
  { id: 'grantowo', name: 'Grantowo.pl (agregator)', category: 'aggregator', official: false, reliability: 3, country: 'PL',
    domains: ['grantowo.pl'], kind: 'wp_api', api: 'https://grantowo.pl/wp-json/wp/v2/posts', apiParams: { categories: '10' },
    note: 'Tylko kategoria „Nabory, konkursy, dotacje” (bez poradników i słownika).' },
  { id: 'dotacje-info', name: 'Dotacje-info.pl – baza naborów (agregator)', category: 'aggregator', official: false, reliability: 3, country: 'PL',
    domains: ['dotacje-info.pl'], kind: 'index', index: 'https://dotacje-info.pl/api/search-index.json', detail: 'https://dotacje-info.pl/baza-dotacji/',
    note: 'Indeks naborów udostępniony robotom w robots.txt. Serwis nie linkuje do źródła, a kwoty w tytułach bywają inne niż w opisie – źródło grantodawcy szukamy osobno.' },
  { id: 'agregatory', name: 'Inne serwisy informacyjne dla NGO (agregatory, wiadomości)', category: 'aggregator', official: false, reliability: 3, country: 'PL',
    domains: ['fundusze-ue.pl', 'funduszeue.info', 'grantbot.pl', 'grantona.pl', 'jakdzialacspolecznie.pl', 'my3miasto.pl', 'mojafirma.infor.pl', 'eurodesk.pl', 'portalsamorzadowy.pl', 'facebook.com', 'linkedin.com'], kind: 'search' },
]

/** Źródło rejestru, do którego należy adres (najdłuższe dopasowanie domeny). */
export function sourceForUrl(url, sources = SOURCES) {
  let host = '', hostPath = ''
  try { const u = new URL(url); host = u.host.toLowerCase(); hostPath = `${host}${u.pathname}` } catch { return null }
  // wpis z ukośnikiem (np. 'gov.pl/web/nfosigw') porównujemy z adresem ze ścieżką, pozostałe tylko z nazwą hosta –
  // słowo w ścieżce (np. „/dotacje”) nie może przenieść oficjalnej strony do agregatora
  let best = null, len = 0
  for (const s of sources) for (const d of s.domains) if ((d.includes('/') ? hostPath.includes(d) : host.includes(d)) && d.length > len) { best = s; len = d.length }
  return best
}

export const isOfficialUrl = (url, sources = SOURCES) => sourceForUrl(url, sources)?.official === true

export const CATEGORY_LABELS = { pl_public: 'Polskie finansowanie publiczne', eu: 'Unia Europejska', private: 'Fundacje prywatne i korporacyjne', aggregator: 'Agregatory (tylko odkrywanie)' }
