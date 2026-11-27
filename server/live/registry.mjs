/**
 * REJESTR ŹRÓDEŁ FINANSOWANIA
 * Dodanie źródła = dodanie wpisu (bez zmian w silniku). Rodzaje dostępu:
 *  - 'ec_api'  – oficjalne API wyszukiwarki portalu Funding & Tenders KE (to samo, z którego korzysta portal),
 *  - 'crawl'   – publiczne strony list programów / ogłoszeń; podążamy za linkami w obrębie domeny (wzorzec `follow`),
 *  - 'rss'     – kanał RSS (jeśli jest),
 *  - 'search'  – źródło dostępne tylko przez wyszukiwarkę (np. aplikacje JS, serwisy blokujące roboty); zapytanie z `site:`.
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
  // --- agregatory (tylko odkrywanie) ---
  { id: 'ngo-pl', name: 'NGO.pl – serwis funduszy (agregator)', category: 'aggregator', official: false, reliability: 3, country: 'PL',
    domains: ['ngo.pl'], kind: 'search', note: 'Serwis blokuje automatyczne pobieranie stron (HTTP 403) – odkrywanie tylko przez wyszukiwarkę; nabór zawsze weryfikujemy u grantodawcy.' },
  { id: 'agregatory', name: 'Inne serwisy informacyjne dla NGO (agregatory, wiadomości)', category: 'aggregator', official: false, reliability: 3, country: 'PL',
    domains: ['fundusze-ue.pl', 'funduszeue.info', 'granty.pl', 'grantowo.pl', 'grantbot.pl', 'grantona.pl', 'jakdzialacspolecznie.pl', 'my3miasto.pl', 'mojafirma', 'eurodesk.pl', 'dotacje', 'fundusze.ngo.pl', 'portalsamorzadowy.pl', 'facebook.com', 'linkedin.com'], kind: 'search' },
]

/** Źródło rejestru, do którego należy adres (najdłuższe dopasowanie domeny). */
export function sourceForUrl(url, sources = SOURCES) {
  let host = ''
  try { const u = new URL(url); host = `${u.host}${u.pathname}` } catch { return null }
  let best = null, len = 0
  for (const s of sources) for (const d of s.domains) if (host.includes(d) && d.length > len) { best = s; len = d.length }
  return best
}

export const isOfficialUrl = (url, sources = SOURCES) => sourceForUrl(url, sources)?.official === true

export const CATEGORY_LABELS = { pl_public: 'Polskie finansowanie publiczne', eu: 'Unia Europejska', private: 'Fundacje prywatne i korporacyjne', aggregator: 'Agregatory (tylko odkrywanie)' }
