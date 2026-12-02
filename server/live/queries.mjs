/**
 * INTERPRETACJA OPISU PROJEKTU → ZAPYTANIA
 * Użytkownik nie musi znać nazwy programu: z opisu i profilu wyodrębniamy pojęcia (PL + odpowiedniki EN
 * dla programów międzynarodowych) i budujemy zapytania. Model AI (jeśli jest) może zaproponować dodatkowe
 * pojęcia, ale wynik jest zawsze widoczny i edytowalny przez użytkownika.
 */
const CONCEPTS = [
  { id: 'ochrona-dzieci', kw: 'krzywdzenie dzieci|przemoc', pl: 'ochrona dzieci przed krzywdzeniem', en: 'child protection', re: /krzywdzen|przemoc\p{L}* wobec dzieci|ochron\p{L}* dzieci|praw\p{L}* dziecka|child protection|child abuse|rights of the child/iu },
  { id: 'dzieci', kw: 'dzieci', pl: 'dzieci', en: 'children', re: /dzieci|dziecko|przedszkol|uczni|szkoł/i },
  { id: 'mlodziez', kw: 'młodzież', pl: 'młodzież', en: 'youth', re: /młodzież|nastolat|młodych|youth/i },
  { id: 'edukacja', kw: 'edukacja', pl: 'edukacja', en: 'education', re: /eduk|warsztat|nauk|szkoleni|umiejętnoś|zajęci/i },
  { id: 'wlaczenie', kw: 'wykluczenie|niepełnosprawn', pl: 'włączenie społeczne', en: 'social inclusion', re: /włącz|wyklucz|integrac|niepełnospraw|ubóstw/i },
  { id: 'lokalne', kw: 'inicjatywy lokalne', pl: 'inicjatywy lokalne', en: 'local community', re: /lokaln|sąsiad|osiedl|społeczność|miejscowoś|wieś|gmin/i },
  { id: 'wolontariat', kw: 'wolontariat', pl: 'wolontariat', en: 'volunteering', re: /wolontari/i },
  { id: 'retencja', kw: 'retencja|deszczówka', pl: 'retencja wody deszczowej', en: 'water retention nature-based solutions', re: /retencj|deszczów|ogr[oó]d\p{L}* deszczow|błękitno-zielon|zielon\p{L}* infrastruktur|adaptacj\p{L}* do zmian klimatu/iu },
  { id: 'bioroznorodnosc', kw: 'bioróżnorodność', pl: 'bioróżnorodność', en: 'urban biodiversity', re: /bioróżnorod|rośli\p{L}* rodzim|zapylacz/iu },
  { id: 'srodowisko', kw: 'ekologia|klimat', pl: 'ochrona środowiska', en: 'environment climate', re: /środowisk|ekolog|klimat|zielon|recykl/i },
  { id: 'gospodarka-obiegu', kw: 'recykling', pl: 'gospodarka o obiegu zamkniętym', en: 'circular economy', re: /napraw|obieg|recykl|ponowne|repair/i },
  { id: 'mobilnosc', kw: 'rower', pl: 'zrównoważona mobilność', en: 'sustainable mobility', re: /rower|mobilnoś|transport|bike/i },
  { id: 'kultura', kw: 'kultura', pl: 'kultura', en: 'culture', re: /kultur|teatr|muzyk|sztuk|festiwal|dziedzictw/i },
  { id: 'sport', kw: 'sport', pl: 'sport i rekreacja', en: 'sport', re: /sport|ruch|rekreac|aktywność fizyczn/i },
  { id: 'seniorzy', kw: 'seniorzy', pl: 'seniorzy', en: 'senior citizens', re: /senior|os[oó]b\p{L}* starsz|starsz\p{L}* (osob|ludz|mieszka)|\b[67]0\+|65\+/iu },
  { id: 'zdrowie', kw: 'zdrowie|profilaktyka', pl: 'zdrowie', en: 'health', re: /zdrow|profilakty/i },
  { id: 'infrastruktura', kw: 'świetlica', pl: 'przestrzeń społeczna', en: 'community space', re: /kiosk|świetlic|przestrzeń|lokal|remont|adaptac/i },
  { id: 'obywatelskie', kw: 'obywatel', pl: 'aktywność obywatelska', en: 'civic participation', re: /obywatel|partycypac|demokrac|rzecznictw/i },
  { id: 'rozwoj-org', kw: 'rozwój organizacji', pl: 'rozwój organizacji', en: 'capacity building', re: /rozwój organizacji|wzmocnieni|instytucjonaln|nowej organizacji/i },
  { id: 'cyfrowe', kw: 'cyfrowe', pl: 'kompetencje cyfrowe', en: 'digital skills', re: /cyfrow|komputer|internet|\bAI\b|technolog/i },
]

import { COUNTRY_SEARCH } from './national.mjs'
import ML_STEMS from '../../src/lib/live/concepts-ml.json' with { type: 'json' }

const VOIV_EN = { 'dolnośląskie': 'Lower Silesia', 'mazowieckie': 'Masovia', 'małopolskie': 'Lesser Poland', 'łódzkie': 'Łódź region' }

/** Krótkie hasła do wyszukiwarek serwisów (WordPress szuka wszystkich słów naraz – więc 1–2 słowa). */
/** Polskie nazwy pojęć (tematów) – do katalogu grantodawców i podpowiedzi. */
export const CONCEPT_LABELS = Object.fromEntries(CONCEPTS.map((c) => [c.id, c.pl]))
/** Angielskie nazwy tematów (edycja europejska). */
export const CONCEPT_LABELS_EN = { 'ochrona-dzieci': 'child protection', dzieci: 'children', mlodziez: 'youth', edukacja: 'education', wlaczenie: 'social inclusion', lokalne: 'local initiatives', wolontariat: 'volunteering', retencja: 'rainwater retention', bioroznorodnosc: 'biodiversity', srodowisko: 'environment and climate', 'gospodarka-obiegu': 'circular economy', mobilnosc: 'sustainable mobility', kultura: 'culture', sport: 'sport and recreation', seniorzy: 'older people', zdrowie: 'health', infrastruktura: 'community spaces', obywatelskie: 'civic participation', 'rozwoj-org': 'organisational development', cyfrowe: 'digital skills' }
export const conceptKeywords = (ids) => [...new Set(CONCEPTS.filter((c) => ids.includes(c.id)).flatMap((c) => c.kw.split('|')))]
export const conceptPattern = (id) => CONCEPTS.find((c) => c.id === id)?.re ?? null

/** Obszary działalności z profilu → pojęcia wyszukiwania. */
const AREA_TO_CONCEPT = { edukacja: 'edukacja', srodowisko: 'srodowisko', wlaczenie: 'wlaczenie', kultura: 'kultura', mlodziez: 'mlodziez', dzieci: 'dzieci', zdrowie: 'zdrowie', spolecznosc: 'lokalne', sport: 'sport', seniorzy: 'seniorzy', mobilnosc: 'mobilnosc' }

/** Rozpoznawanie pojęć w opisach po angielsku (edycja europejska). */
const EN_RE = {
  'ochrona-dzieci': /child (protection|abuse|safeguarding)/i, dzieci: /\bchild|\bkids?\b|pupils?|kindergarten|primary school/i, mlodziez: /youth|young people|teenager|adolescent/i,
  edukacja: /educat|workshop|training|learning|school|skills/i, wlaczenie: /inclusion|exclusion|disabilit|poverty|refugee|migrant|integration/i,
  lokalne: /local|neighbou?rhood|community|village|rural|municipal/i, wolontariat: /volunteer/i, retencja: /rainwater|water retention|rain garden|green infrastructure|climate adaptation/i,
  bioroznorodnosc: /biodiversity|pollinator|native plants/i, srodowisko: /environment|ecolog|climate|green|recycl/i, 'gospodarka-obiegu': /circular|repair|reuse|upcycl/i,
  mobilnosc: /cycling|bike|bicycle|mobility|transport/i, kultura: /cultur|theatre|theater|music|\barts?\b|festival|heritage/i, sport: /sport|physical activity|recreation/i,
  seniorzy: /senior|older (people|adults|persons)|elderly|ageing|aging/i, zdrowie: /health|prevention|wellbeing|well-being/i, infrastruktura: /community (space|centre|center)|renovat/i,
  obywatelskie: /civic|citizen|democra|participat|advocacy/i, 'rozwoj-org': /capacity building|organisational development|organizational development/i, cyfrowe: /digital|computer|internet|\bAI\b|technolog/i,
}


/**
 * Rozpoznawanie pojęć w opisach w językach państw UE (DE, FR, IT, ES, PT, NL, SV, DA, CS, SK, RO, HU).
 * Rdzenie dopasowujemy od początku słowa (bez „przyklejania” w środku innych słów). Organizacja z Francji czy Włoch
 * opisuje projekt w swoim języku – bez tego wyszukiwarka nie znała tematu i szukała ogólnie „civil society”.
 */
const { _comment, ...ML } = ML_STEMS
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, (m) => (m === '.' ? '.' : `\\${m}`))
/** Wzorce wielojęzyczne: rdzeń od początku słowa (np. „kinder” łapie „Kinder”, „Kindergarten”, ale nie „Rinder”). */
// „!” na końcu = całe słowo (np. czeskie „obec” ≠ polskie „obecnie”, szwedzkie „konst” ≠ „konstrukcja”)
const stemRe = (x) => (x.endsWith('!') ? `${esc(x.slice(0, -1))}(?![\\p{L}])` : esc(x))
const ML_RE = Object.fromEntries(Object.entries(ML).map(([id, stems]) => [id, new RegExp(`(?<![\\p{L}])(${stems.map(stemRe).join('|')})`, 'iu')]))
export const conceptsInText = (t) => CONCEPTS.filter((c) => ML_RE[c.id]?.test(t)).map((c) => c.id)

const foldPl = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L')

export function interpret({ text = '', profile = {}, filters = {} }) {
  const corpus = `${text} ${profile.projectTitle ?? ''} ${profile.projectProblem ?? ''} ${profile.projectActivities ?? ''} ${profile.projectBeneficiaries ?? ''} ${profile.mission ?? ''} ${profile.targetGroups ?? ''} ${profile.activities ?? ''} ${filters.topic ?? ''} ${filters.targetGroup ?? ''}`
  // najpierw pojęcia konkretne (np. retencja), potem ogólne (edukacja, lokalne, dzieci) – zapytania mają mieć temat projektu
  const GENERAL = new Set(['edukacja', 'lokalne', 'dzieci'])
  // obszary działalności wybrane w profilu też są tematami – nawet przy krótkim opisie projektu
  const fromAreas = new Set((Array.isArray(profile.areas) ? profile.areas : []).map((a) => AREA_TO_CONCEPT[a]).filter(Boolean))
  // opis wpisany bez polskich znaków („zajecia dla osob starszych”) rozpoznajemy tak samo
  const folded = foldPl(corpus)
  const concepts = CONCEPTS.filter((c) => c.re.test(corpus) || new RegExp(foldPl(c.re.source), c.re.flags).test(folded) || EN_RE[c.id]?.test(corpus) || ML_RE[c.id]?.test(corpus) || fromAreas.has(c.id))
  const ranked = [...concepts].sort((a, b) => (GENERAL.has(a.id) ? 1 : 0) - (GENERAL.has(b.id) ? 1 : 0))
  const amount = filters.maxAmount ?? text.match(/(\d{1,3}(?:[\s.]\d{3})+|\d+)\s*(?:tys\.?\s*)?(zł|pln)/i)?.[0] ?? (profile.fundingNeeded ? `${profile.fundingNeeded} zł` : null)
  const informal = /grup\p{L}*\s+nieformaln|nie\s+mamy\s+(osobowości|rejestracji|stowarzyszenia)|niezarejestrowan|bez\s+(osobowości\s+prawnej|rejestracji)|sąsiad\p{L}*\s+bez/iu.test(text) || profile.orgType === 'grupa_nieformalna'
  const region = filters.voivodeship || profile.voivodeship || null
  const plKeys = ranked.slice(0, 4).map((c) => c.pl)
  const y = new Date().getFullYear()
  const specific = concepts.filter((c) => !['lokalne', 'edukacja'].includes(c.id)).map((c) => c.pl)
  // zapytania „gminne” tylko dla projektów lokalnych – organizacja ogólnopolska nie szuka mikrograntów osiedlowych
  const national = (/^\s*polska\b|ogólnopolsk|cały kraj|całej polsce/i.test(profile.projectLocation ?? '') || /ogólnopolsk|zasięg\p{L}* krajow/iu.test(text)) && !informal
  const city = national ? null : (filters.city || profile.city || '').trim() || null
  // od października szukamy także naborów na kolejny rok (wtedy ogłaszane są nabory na rok następny)
  const yy = new Date().getMonth() >= 9 ? `${y} ${y + 1}` : `${y}`
  // od najbardziej lokalnych (gmina, województwo) do ogólnokrajowych; osobno fundacje prywatne i firmowe
  const pl = [
    city ? `${city} inicjatywa lokalna ${yy} wniosek mieszkańcy` : null,
    city ? `${city} mikrogranty ${yy} ${informal ? 'grupy nieformalne' : 'organizacje pozarządowe'}` : null,
    region && !national ? `otwarty konkurs ofert ${yy} województwo ${region} ${plKeys[0] ?? ''}` : null,
    informal ? `Działaj Lokalnie ${yy} ${region ?? ''} grupy nieformalne` : `konkurs dotacje organizacje pozarządowe ${yy} ${plKeys.slice(0, 2).join(' ')}`,
    national ? `ogólnopolski otwarty konkurs ofert ${yy} ministerstwo ${specific[0] ?? plKeys[0] ?? ''}` : null,
    `nabór wniosków ${y} ${y + 1} konkurs grantowy ${plKeys.slice(0, 3).join(' ')}`,
    national ? `ogólnopolski konkurs grantowy ${yy} ${specific.slice(0, 2).join(' ') || plKeys[0] || ''} organizacje pozarządowe` : `mikrogranty inicjatywy lokalne ${yy} ${specific[0] ?? plKeys[0] ?? ''}`,
    `program grantowy fundacji ${yy} ${specific[0] ?? plKeys[0] ?? ''} ${informal ? 'grupy nieformalne' : 'organizacje pozarządowe'}`,
    `regulamin konkursu grantowego ${y} ${informal ? 'grupy nieformalne' : 'organizacje pozarządowe'} ${specific[1] ?? plKeys[0] ?? ''}`,
  ].filter(Boolean).map((q) => q.replace(/\s+/g, ' ').trim())
  const enKeys = concepts.slice(0, 4).map((c) => c.en)
  const en = enKeys.length ? [enKeys.slice(0, 3).join(' '), enKeys.slice(0, 2).join(' ') + ' civil society'] : ['civil society organisations']
  // edycja europejska: zapytania o źródła krajowe (po angielsku i w języku kraju) + programy UE
  const country = String(filters.country ?? profile.country ?? 'PL').toUpperCase()
  const cs = COUNTRY_SEARCH[country]
  const local = (filters.city || profile.city || '').trim()
  const enR = ranked.slice(0, 4).map((c) => c.en)
  // do zapytania w języku kraju: słowa z opisu użytkownika, które wyznaczyły temat (np. „personnes âgées”), a nie angielskie odpowiedniki
  const localTerms = [...new Set(ranked.slice(0, 3).map((c) => { const m = ML_RE[c.id]?.exec(corpus); return m ? corpus.slice(m.index).match(/^[\p{L}'’-]+(\s+(âgées|mayores|idosas|fisica|física|physique)\b)?/iu)?.[0] : null }).filter(Boolean))]
  const locR = localTerms.length ? localTerms : enR
  const nationalQ = country !== 'PL' && cs ? [
    `${cs[0]} grants for NGOs ${yy} ${enR.slice(0, 2).join(' ')}`,
    `${cs[0]} call for proposals ${y} ${informal ? 'informal groups' : 'non-profit organisations'} ${enR[0] ?? ''}`,
    // od października szukamy też naborów na kolejny rok (jak w zapytaniach polskich)
    `${cs[1]} ${yy} ${locR.slice(0, 2).join(' ')}`,
    local ? `${local} ${cs[1]} ${y} ${locR[0] ?? ''}` : null,
    `Erasmus+ ${cs[0]} national agency call ${y} ${enR.some((k) => /youth/.test(k)) ? 'youth' : 'adult education'}`,
    `European Solidarity Corps solidarity projects ${cs[0]} ${y}`,
    `foundation grant programme ${cs[0]} ${yy} ${enR.slice(0, 2).join(' ')}`,
  ].filter(Boolean).map((q) => q.replace(/\s+/g, ' ').trim()) : []
  return {
    country,
    concepts: concepts.map((c) => ({ id: c.id, pl: c.pl, en: c.en })),
    keywords: [...new Set(ranked.flatMap((c) => c.kw.split('|')))].slice(0, 5), national, city,
    informal, region, regionEn: region ? VOIV_EN[region] ?? region : null, amount,
    scope: filters.scope ?? 'wszystkie',
    queries: { pl, en, national: nationalQ },
  }
}
