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
import { ALL_FUNDERS } from './funders.mjs'
import { NATIONAL_FUNDERS } from './national.mjs'

export const SOURCES = [
  // --- Polska: instytucje publiczne ---
  { id: 'niw', name: 'Narodowy Instytut Wolności – CRSO (PROO, NOWEFIO, Korpus Solidarności, MMS, Fundusz Młodzieżowy…)', category: 'pl_public', official: true, reliability: 1, country: 'PL', core: true,
    domains: ['niw.gov.pl'], kind: 'crawl', seeds: ['https://niw.gov.pl/nasze-programy/'],
    follow: /niw\.gov\.pl\/(nasze-programy|ivy-2026)\/[^?#]*(edycja-202[6-9]|nabor|konkurs|ogloszenie|moc-malych|fundusz-mlodziezowy|korpus-solidarnosci|uniwersytety|rohis|inicjatywa|pamiec|organizacje-poradnicze|miedzynarodowe-domy)/i,
    maxPages: 60, depth: 2, themes: ['obywatelskie', 'rozwoj-org', 'lokalne', 'wolontariat', 'mlodziez'], type: 'publiczna', url: 'https://niw.gov.pl/nasze-programy/',
    applicants: 'organizacje pozarządowe, w części programów grupy nieformalne (przez operatorów)', note: 'Programy rządowe dla społeczeństwa obywatelskiego: PROO, NOWEFIO, Korpus Solidarności, Fundusz Młodzieżowy i inne.', verified: { at: '2026-11-29', how: 'strona' } },
  { id: 'fundusze-europejskie', name: 'Portal Funduszy Europejskich (wyszukiwarka naborów)', category: 'pl_public', official: true, reliability: 1, country: 'PL',
    domains: ['funduszeeuropejskie.gov.pl'], kind: 'search', note: 'Wyszukiwarka naborów z programów unijnych w Polsce (krajowych i regionalnych).', type: 'publiczna', url: 'https://funduszeeuropejskie.gov.pl/wyszukiwarka/', themes: ['rozwoj-org', 'wlaczenie', 'edukacja', 'srodowisko'], applicants: 'zależnie od naboru (często organizacje, samorządy, firmy)', verified: { at: '2026-11-29', how: 'strona' } },
  { id: 'gov-pl', name: 'Ministerstwa i urzędy centralne (gov.pl)', category: 'pl_public', official: true, reliability: 1, country: 'PL',
    domains: ['gov.pl'], kind: 'search' },
  { id: 'nfosigw', name: 'NFOŚiGW i wojewódzkie fundusze ochrony środowiska', category: 'pl_public', official: true, reliability: 1, country: 'PL',
    domains: ['gov.pl/web/nfosigw', 'wfos', 'wfosigw'], kind: 'search', themes: ['srodowisko', 'edukacja', 'retencja'], type: 'publiczna', url: 'https://www.gov.pl/web/nfosigw', applicants: 'zależnie od programu', note: 'Narodowy fundusz – programy ochrony środowiska i edukacji ekologicznej (wojewódzkie fundusze w katalogu osobno).', verified: { at: '2026-11-29', how: 'strona' } },
  { id: 'samorzady', name: 'Urzędy marszałkowskie, wojewódzkie, powiaty i gminy (otwarte konkursy ofert)', category: 'pl_public', official: true, reliability: 1, country: 'PL',
    domains: ['.gov.pl', 'bip.', 'um.', 'mazovia.pl', 'umwd.', 'malopolska.pl', 'slaskie.pl', 'lodzkie.pl', 'pomorskie.eu', 'wielkopolskie.pl'], kind: 'search', note: 'Ogłoszenia samorządów są rozproszone – wyszukiwanie z nazwą województwa / gminy.' },
  // --- UE ---
  { id: 'ec-ft', name: 'Komisja Europejska – Funding & Tenders Portal (Erasmus+, EKS, CERV, LIFE, Kreatywna Europa, Interreg…)', category: 'eu', official: true, reliability: 1, country: 'EU',
    domains: ['ec.europa.eu', 'europa.eu'], kind: 'ec_api', type: 'ue', url: 'https://ec.europa.eu/info/funding-tenders/opportunities/portal/', themes: ['obywatelskie', 'kultura', 'edukacja', 'mlodziez', 'srodowisko'], applicants: 'organizacje z UE, często w partnerstwach międzynarodowych', note: 'Konkursy programów UE zarządzanych centralnie (CERV, Kreatywna Europa, LIFE, Erasmus+ – część akcji). Przeszukiwane przez oficjalne API.', verified: { at: '2026-11-29', how: 'strona' },
    en: { name: 'European Commission – Funding & Tenders Portal (Erasmus+, ESC, CERV, LIFE, Creative Europe…)', applicants: 'organisations from EU countries, often in international partnerships', note: 'Calls of centrally managed EU programmes (CERV, Creative Europe, LIFE, parts of Erasmus+). Searched through the official API.' } },
  { id: 'erasmus-pl', name: 'Erasmus+ i Europejski Korpus Solidarności – Narodowa Agencja (FRSE)', category: 'eu', official: true, reliability: 1, country: 'PL',
    domains: ['erasmusplus.org.pl', 'frse.org.pl', 'eks.org.pl'], kind: 'search', type: 'ue', url: 'https://erasmusplus.org.pl/', themes: ['mlodziez', 'edukacja', 'wolontariat'], applicants: 'szkoły, organizacje, grupy młodzieży (EKS: projekty solidarnościowe)', note: 'Erasmus+ i Europejski Korpus Solidarności w Polsce – nabory prowadzi FRSE.', verified: { at: '2026-11-29', how: 'strona' } },
  { id: 'interreg', name: 'Programy Interreg z udziałem Polski', category: 'eu', official: true, reliability: 1, country: 'EU',
    domains: ['interreg-central.eu', 'interreg-baltic.eu', 'southbaltic.eu', 'interreg.eu', 'plsk.eu', 'pl-cz.eu', 'interreg-npl.eu'], kind: 'search', type: 'ue', url: 'https://interreg.eu/', themes: ['srodowisko', 'kultura', 'lokalne'], applicants: 'partnerstwa z regionów przygranicznych i transnarodowe', note: 'Programy współpracy transgranicznej (np. Polska–Czechy, Polska–Słowacja, Południowy Bałtyk).', verified: { at: '2026-11-29', how: 'strona' },
    en: { name: 'Interreg – European Territorial Cooperation programmes', applicants: 'cross-border and transnational partnerships of public bodies and NGOs', note: 'Cross-border, transnational and interregional cooperation programmes – check the programmes covering your region.' } },
  // --- grantodawcy: fundacje korporacyjne i prywatne, instytucje publiczne, źródła zagraniczne (zweryfikowany katalog) ---
  ...ALL_FUNDERS,
  // --- edycja europejska: krajowe agencje Erasmus+/EKS, fundusze publiczne i fundacje w 26 pozostałych państwach UE ---
  ...NATIONAL_FUNDERS,
  // --- system organizatorów konkursów (strony publikuje sam urząd / grantodawca) ---
  { id: 'witkac', name: 'Witkac.pl – generator wniosków samorządów i instytucji (ogłoszenia konkursów publikuje organizator)', category: 'pl_public', official: true, reliability: 2, country: 'PL',
    domains: ['witkac.pl'], kind: 'search', siteQuery: true, type: 'samorzadowa', url: 'https://witkac.pl/', themes: ['lokalne', 'kultura', 'sport', 'wlaczenie', 'edukacja'], applicants: 'organizacje pozarządowe (konkursy samorządów)', verified: { at: '2026-11-29', how: 'strona' },
    // technicznie: publiczna tabela konkursów zwraca programom HTTP 403, a robots.txt wyklucza /public – odkrywanie przez wyszukiwarkę (site:witkac.pl)
    note: 'System, w którym wiele gmin, powiatów i województw ogłasza otwarte konkursy ofert – wyszukaj w nim swój samorząd.' },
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

/**
 * Źródła właściwe dla kraju organizacji: Polska → katalog polski (+ UE), inny kraj UE → jego źródła krajowe
 * i źródła ogólnoeuropejskie (z pominięciem tych, które obejmują tylko część krajów, np. Fundusze EOG).
 */
export function sourcesForCountry(country = 'PL', sources = SOURCES) {
  const c = String(country || 'PL').toUpperCase()
  return sources.filter((s) => (s.country === 'EU' ? !s.countries || s.countries.includes(c) : s.country === c))
}

/** Wersja wpisu w języku interfejsu (pola `en` dla edycji europejskiej). */
export const localized = (s, lang = 'pl') => (lang === 'en' && s.en ? { ...s, ...s.en } : s)

export const CATEGORY_LABELS = { national_public: 'Krajowe finansowanie publiczne', pl_public: 'Polskie finansowanie publiczne', eu: 'Unia Europejska', private: 'Fundacje prywatne i korporacyjne', foreign: 'Współpraca międzynarodowa', aggregator: 'Agregatory (tylko odkrywanie)' }
