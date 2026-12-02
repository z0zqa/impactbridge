/**
 * EKSTRAKCJA DANYCH NABORU (regułowa – działa bez modelu AI)
 * Każde pole ma dowód: dosłowny fragment tekstu źródła (field_evidence). Brak dowodu = pole nieznane.
 * Model AI (jeśli skonfigurowany) może uzupełnić pola, ale jego dowody są sprawdzane z tekstem źródła (verifyEvidence).
 */

// ---------- Czas: Europe/Warsaw ----------

/** Przesunięcie strefy Europe/Warsaw (w minutach) dla danej chwili. */
function warsawOffsetMin(utcMs) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Warsaw', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(utcMs)).map((p) => [p.type, p.value]))
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute)
  return Math.round((asUtc - utcMs) / 60000)
}
/** Data lokalna w Warszawie → ISO UTC. Bez godziny: dla terminu końcowego koniec dnia, dla początku – początek dnia. */
export function warsawToIso(y, m, d, time, endOfDay = false) {
  const [hh, mm] = time ? time.split(':').map(Number) : endOfDay ? [23, 59] : [0, 0]
  const guess = Date.UTC(y, m - 1, d, hh, mm)
  const off = warsawOffsetMin(guess - 60 * 60000)
  return new Date(guess - off * 60000).toISOString()
}

const MONTHS = { stycznia: 1, lutego: 2, marca: 3, kwietnia: 4, maja: 5, czerwca: 6, lipca: 7, sierpnia: 8, września: 9, wrzesnia: 9, października: 10, pazdziernika: 10, listopada: 11, grudnia: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12, jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
  // strony naborów w językach UE (DE, FR, IT, ES, PT, NL, SV/DA, CS – dopełniacz)
  januar: 1, jänner: 1, februar: 2, märz: 3, maerz: 3, mai: 5, juni: 6, juli: 7, oktober: 10, dezember: 12,
  janvier: 1, février: 2, fevrier: 2, mars: 3, avril: 4, juin: 6, juillet: 7, août: 8, aout: 8, septembre: 9, octobre: 10, novembre: 11, décembre: 12, decembre: 12,
  gennaio: 1, febbraio: 2, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8, settembre: 9, ottobre: 10, dicembre: 12,
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, septiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
  janeiro: 1, fevereiro: 2, março: 3, maio: 5, junho: 6, julho: 7, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
  januari: 1, februari: 2, maart: 3, augustus: 8, juni_: 6, januar_: 1, augusti: 8, mars_: 3,
  ledna: 1, února: 2, března: 3, dubna: 4, května: 5, června: 6, července: 7, srpna: 8, září: 9, října: 10, listopadu: 11, prosince: 12 }
for (const k of Object.keys(MONTHS)) if (k.endsWith('_')) delete MONTHS[k]

// godzina: po słowie kluczowym („godz.”, „um”, „à”, „ore”…) albo sama w formacie 12:00 (nie 10.000 z kwoty)
const TIME = /(?:,?\s*(?:(?:godz\.?|godzina|o godz\.?|do godz\.?|at|um|à|alle|ore|a las|às|om|kl\.?|klockan)\s*|(?=\d{1,2}:\d{2}))(\d{1,2})[:.h](\d{2}))?/
const DATE_RES = [
  { re: new RegExp(`\\b(20\\d{2})\\s?[–-]\\s?(\\d{1,2})\\s?[–-]\\s?(\\d{1,2})\\b${TIME.source}`, 'gi'), f: (m) => [+m[1], +m[2], +m[3], m[4] ? `${m[4]}:${m[5]}` : null] },
  { re: new RegExp(`\\b(\\d{1,2})\\.\\s?(\\d{1,2})\\.\\s?(20\\d{2})\\s*(?:r\\.)?${TIME.source}`, 'gi'), f: (m) => [+m[3], +m[2], +m[1], m[4] ? `${m[4]}:${m[5]}` : null] },
  // 19/11/2026 (IT, FR, ES, PT, IE)
  { re: new RegExp(`\\b(\\d{1,2})/(\\d{1,2})/(20\\d{2})${TIME.source}`, 'gi'), f: (m) => [+m[3], +m[2], +m[1], m[4] ? `${m[4]}:${m[5]}` : null] },
  { re: new RegExp(`(?<![\\p{L}\\d])(\\d{1,2})(?:\\.|er|º)?\\s+(?:de\\s+)?(${Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|')})\\.?\\s+(?:de\\s+)?(20\\d{2})\\s*(?:r\\.)?${TIME.source}`, 'giu'), f: (m) => [+m[3], MONTHS[m[2].toLowerCase()], +m[1], m[4] ? `${m[4]}:${m[5]}` : null] },
]

export function findDates(text) {
  const out = []
  for (const { re, f } of DATE_RES) for (const m of text.matchAll(re)) {
    const [y, mo, d, time] = f(m)
    if (!mo || mo > 12 || d > 31 || y < 2015 || y > 2040) continue
    out.push({ y, m: mo, d, time, index: m.index, raw: m[0].trim() })
  }
  return out.sort((a, b) => a.index - b.index).filter((x, i, arr) => !arr.slice(0, i).some((p) => p.index <= x.index && p.index + p.raw.length > x.index))
}

const KW = {
  deadline: /(termin\w*\s+(składania|naboru|przyjmowania|zgłosze)|zakończeni\w*\s+naboru|nabór\s+(trwa|potrwa)\s+do|do\s+dnia|wnioski\s+(można|należy)\s+(składać|złożyć)\s+do|oferty\s+(można|należy)\s+(składać|złożyć)\s+do|deadline|closing date|termin\s+zgłosze|nieprzekraczalny|zgłoszenia\s+przyjmujemy\s+do|bis\s+(zum|spätestens)|entro\s+(il|e\s+non\s+oltre)|avant\s+le|au\s+plus\s+tard\s+le|hasta\s+el|antes\s+del|até\s+(ao|dia)|senast|nejpozději\s+do|antragsfrist|einreichungsfrist|bewerbungsschluss|einsendeschluss|frist\s+(endet|bis)|date\s+limite|clôture\s+(des\s+)?(candidatures|dépôts)|scadenza|termine\s+(ultimo|di\s+presentazione)|plazo\s+(de\s+presentación|hasta)|fecha\s+límite|prazo|data\s+limite|uiterlijk|sluitingsdatum|sista\s+ansökningsdag|ansøgningsfrist|uzávěrk|termín\s+(pro\s+)?podání|termen\s+limită|beadási\s+határidő)/iu,
  opening: /(rozpoczęci\w*\s+naboru|otwarci\w*\s+naboru|nabór\s+(rozpocznie|startuje|ruszy)|od\s+dnia|opening date|planned opening|start\w*\s+naboru|antragsstart|antragstellung\s+ab|ouverture\s+des\s+(candidatures|dépôts)|apertura\s+(del\s+bando|delle\s+candidature|de\s+la\s+convocatoria)|abertura\s+das\s+candidaturas|aanvragen\s+vanaf|öppnar\s+för\s+ansökan|otevření\s+výzvy)/iu,
  ignore: /(wynik|rozstrzygnię|realizac|realizowan|ogłoszenie wyników|sprawozdani|opublikowano|data publikacji|aktualizac|zmodyfikowano|okres kwalifikowalności|publié|veröffentlicht|pubblicat|publicad|gepubliceerd|publicerad|zveřejněn|graduatoria|ergebnisse)/iu,
}

const sentenceAround = (text, index, len = 0) => {
  const start = Math.max(text.lastIndexOf('\n', index), text.lastIndexOf('. ', index) + 1, index - 220)
  let end = text.indexOf('\n', index + len); if (end < 0 || end - index > 260) end = Math.min(text.length, index + len + 200)
  return text.slice(Math.max(0, start), end).replace(/\s+/g, ' ').trim()
}

/** Tabela terminów z wieloma konkursami w wierszach: „<nazwa> <data od> <data do>” (np. strona NIW). */
export function parseScheduleRows(text) {
  const rows = []
  const re = /([A-ZĄĆĘŁŃÓŚŹŻ][^\n|]{2,90}?)\s*\|?\s*(20\d{2}\s?[–-]\s?\d{2}\s?[–-]\s?\d{2})(?:,\s*godz\.\s*(\d{1,2}:\d{2}))?\s*\|?\s*(20\d{2}\s?[–-]\s?\d{2}\s?[–-]\s?\d{2})(?:,\s*godz\.\s*(\d{1,2}:\d{2}))?/g
  const head = text.search(/rozpoczęcie\s+naboru[\s|]*zakończenie\s+naboru/i)
  if (head < 0) return rows
  const seg = text.slice(head, head + 3000)
  for (const m of seg.matchAll(re)) {
    const name = m[1].replace(/^(Konkurs|Rozpoczęcie naboru|Zakończenie naboru|Ogłoszenie wyników|\||\s)+/gi, '').trim()
    if (!name || /naboru|wyników/i.test(name)) continue
    const p = (s) => s.replace(/\s/g, '').split(/[–-]/).map(Number)
    const [y1, m1, d1] = p(m[2]), [y2, m2, d2] = p(m[4])
    rows.push({ name, opening: warsawToIso(y1, m1, d1, m[3]), deadline: warsawToIso(y2, m2, d2, m[5], true), evidence: m[0].replace(/\s+/g, ' ').trim() })
  }
  return rows
}

// ---------- Kwoty ----------

/** Waluta z zapisu kwoty (zł, €, kronor, Kč…) – bez zgadywania kursu. */
const currencyOf = (t = '') => (/EUR|euro|€/i.test(t) ? 'EUR' : /SEK|kronor|^kr$/i.test(t) ? 'SEK' : /DKK/i.test(t) ? 'DKK' : /Kč|CZK/i.test(t) ? 'CZK' : /lei|RON/i.test(t) ? 'RON' : /Ft|HUF/i.test(t) ? 'HUF' : 'PLN')
/** Liczba z zapisu kwoty: separatory tysięcy „ ”, „.”, „,” (60,000 / 60.000 / 60 000); przecinek dziesiętny tylko przed 1–2 cyframi. */
const num = (s) => Number(s.replace(/[\s ]/g, '').replace(/[.,](?=\d{3}(?!\d))/g, '').replace(',', '.'))
const AMT = '(\\d{1,3}(?:[\\s\\u00a0.,]\\d{3})+|\\d+)(?:,\\d{2})?\\s*(?:tys\\.?|tysięcy)?\\s*'
export function findAmounts(text) {
  const out = { min: null, max: null, currency: null, evidence: null }
  const ctx = /(dotacj|grant|kwot|dofinansowa|wsparci|mikrograntu|subwencj|award|funding|förder|zuschuss|subvention|montant|aide|contribut|finanziament|financiaci|subvenci|ayuda|apoio|financiamento|subsidie|bijdrage|bidrag|tilskud|dotac|příspěv|finanțare|támogatás)/i
  const bad = /(alokacj|łączna kwota|budżet programu|pula|całkowita kwota środków|total budget|na realizację programu|wydatk|inwestyc|środk\w*\s+trwał|jednostkow|amortyz|wartości\s+niematerialn|w\s+tym\s+\d)/i
  const range = new RegExp(`od\\s+${AMT}(zł|złotych|PLN|EUR|euro)?\\s+do\\s+${AMT}(zł|złotych|PLN|EUR|euro)`, 'gi')
  for (const m of text.matchAll(range)) {
    const s = sentenceAround(text, m.index, m[0].length)
    if (!ctx.test(s) || bad.test(s)) continue
    const k = /tys/.test(m[0]) ? 1000 : 1
    out.min = num(m[1]) * (/tys/.test(m[0].split('do')[0]) ? 1000 : 1); out.max = num(m[3]) * k
    out.currency = /EUR|euro/i.test(m[4] ?? m[2] ?? '') ? 'EUR' : 'PLN'; out.evidence = s
    return out
  }
  const maxRe = new RegExp(`(maksymaln\\w+|max\\.?|maximum|maximal|nie\\s+(?:może\\s+)?przekracza\\w*|do|up\\s+to|bis\\s+(?:zu|max\\.?)|höchstens|jusqu.à|plafonn\\p{L}*\\s+à|fino\\s+a|massimo\\s+di|hasta|até|tot|maximaal|högst|upp\\s+till|op\\s+til|až|maximálně|până\\s+la|legfeljebb)\\s+(?:kwot\\w+\\s+|wysokości\\s+|de\\s+|di\\s+|€\\s*)?${AMT}(zł|złotych|PLN|EUR|euro|€|kronor|kr|SEK|DKK|Kč|CZK|lei|RON|Ft|HUF)`, 'giu')
  // zapis z walutą przed kwotą: „up to €60,000”, „bis zu € 30.000”
  const preRe = new RegExp(`(up\\s+to|maximum\\s+of|max\\.?|bis\\s+zu|jusqu.à|fino\\s+a|hasta|até|tot|upp\\s+till)\\s+(€|EUR)\\s*${AMT}`, 'giu')
  for (const m of text.matchAll(preRe)) {
    const s = sentenceAround(text, m.index, m[0].length)
    if (!ctx.test(s) || bad.test(s)) continue
    out.max = num(m[3]); out.currency = 'EUR'; out.evidence = s
    return out
  }
  for (const m of text.matchAll(maxRe)) {
    const s = sentenceAround(text, m.index, m[0].length)
    // słowo „dotacja/grant/dofinansowanie” musi stać tuż przed kwotą (nie gdzieś w zdaniu)
    const near = text.slice(Math.max(0, m.index - 70), m.index)
    if (!/(dotacj|grant|dofinansowa|mikrogrant|award|förder|zuschuss|subvention|montant|aide|contribut|finanziament|subvenci|ayuda|apoio|subsidie|bijdrage|bidrag|tilskud|dotac|příspěv|finanțare|támogatás)\w*[^.\n]{0,40}$/iu.test(near) || bad.test(s)) continue
    out.max = num(m[2]) * (/tys/.test(m[0]) ? 1000 : 1); out.currency = currencyOf(m[3]); out.evidence = s
    return out
  }
  return out
}

// ---------- Wnioskodawcy i grupy nieformalne ----------

// Polskie sformułowania + odpowiedniki w językach UE (EN, DE, FR, IT, ES, PT, NL, SV, DA, CS, SK, RO, HU) – strony naborów
// zagranicznych podają uprawnionych w języku kraju; bez tego „associations, schools” dawało tylko [szkoły] i fałszywe odrzucenie.
const W = '(?<![\\p{L}])'
const APPLICANTS = [
  ['organizacje pozarządowe', new RegExp(`organizacj\\w*\\s+pozarządow|art\\.?\\s*3\\s*ust\\.?\\s*2|${W}NGOs?${W.replace('<', '')}|non-governmental organi[sz]ations|${W}non-?profit organi[sz]ations|not-for-profit organi[sz]ations|civil society organi[sz]ations|gemeinnützige\\s+(organisation|träger|einrichtung)|nichtregierungsorganisation|organismes?\\s+(à|sans)\\s+but\\s+non\\s+lucratif|${W}ONGs?(?![\\p{L}])|organizzazion\\p{L}*\\s+non\\s+governativ|enti\\s+del\\s+terzo\\s+settore|organizaciones\\s+no\\s+gubernamentales|entidades\\s+sin\\s+(ánimo|fines)\\s+de\\s+lucro|organizações\\s+não\\s+governamentais|maatschappelijke\\s+organisaties|ideella\\s+organisationer|nestátní\\s+neziskov|mimovládne\\s+organizácie|organizații\\p{L}*\\s+neguvernamentale|civil\\s+szervezet|nonprofit\\s+szervezet`, 'iu')],
  ['fundacje', new RegExp(`\\bfundacj(e|i|om)\\b|${W}(foundations|stiftungen|fondations|fondazioni|fundaciones|fundações|stichtingen|stiftelser|nadace|nadácie|fundații|alapítványok)(?![\\p{L}])`, 'iu')],
  ['stowarzyszenia', new RegExp(`\\bstowarzysze(nia|ń|niom|niami)(?![\\p{L}])(?!\\s+zwykł)|${W}(associations|vereine|eingetragene\\s+vereine|associazioni|asociaciones|associações|verenigingen|föreningar|foreninger|spolky|občianske\\s+združenia|asociații|egyesületek)(?![\\p{L}])`, 'iu')],
  ['stowarzyszenia zwykłe', /stowarzysze\p{L}*\s+zwykł/iu],
  ['grupy nieformalne', /grup\p{L}*\s+nieformaln|informal group|informelle\s+gruppen|nicht\s+eingetragene|groupes?\s+informels?|collectifs?\s+d.habitants|gruppi\s+informali|grupos?\s+informa(les|is)|informele\s+groepen|informella\s+grupper|neformální\s+skupin|grupuri\s+informale|informális\s+csoport/iu],
  ['koła gospodyń wiejskich', /koł\w*\s+gospodyń/i],
  ['spółdzielnie socjalne', /spółdzielni\w*\s+socjaln/i],
  ['jednostki samorządu terytorialnego', /jednost\w*\s+samorządu|local authorit|municipalit|kommunen(?![\p{L}])|gemeinden(?![\p{L}])|collectivités\s+territoriales|enti\s+locali|entidades\s+locales|ayuntamientos|autarquias|gemeenten(?![\p{L}])|kommuner(?![\p{L}])|önkormányzat/iu],
  ['szkoły i placówki oświatowe', /\bszkoł|placówk\w*\s+oświat|school|(?<![\p{L}])schulen(?![\p{L}])|(?<![\p{L}])écoles(?![\p{L}])|(?<![\p{L}])scuole(?![\p{L}])|centros\s+educativos|(?<![\p{L}])escolas(?![\p{L}])|(?<![\p{L}])scholen(?![\p{L}])|(?<![\p{L}])skolor(?![\p{L}])/iu],
  ['osoby fizyczne', /osob\w*\s+fizyczn|individuals|natural persons|privatpersonen|natürliche\s+personen|personnes\s+physiques|persone\s+fisiche|personas\s+físicas|pessoas\s+singulares|natuurlijke\s+personen|privatpersoner|fyzické\s+osoby|persoane\s+fizice|magánszemély/iu],
  ['przedsiębiorstwa', /przedsiębior|\bSMEs?\b|enterprises|companies|(?<![\p{L}])unternehmen(?![\p{L}])|(?<![\p{L}])entreprises(?![\p{L}])|(?<![\p{L}])imprese(?![\p{L}])|(?<![\p{L}])empresas(?![\p{L}])|(?<![\p{L}])bedrijven(?![\p{L}])|(?<![\p{L}])företag(?![\p{L}])/iu],
  ['podmioty z art. 3 ust. 3', /art\.?\s*3\s*ust\.?\s*3/i],
]

const EXCL_BEFORE = /(?<![\p{L}])(z\s+wyłączeniem|z\s+wyjątkiem|wyłączając|za\s+wyjątkiem|excluding|except(\s+for)?|ausgenommen|mit\s+ausnahme|außer|à\s+l.exclusion|sauf|ad\s+eccezione|esclus[ioe]|excepto|con\s+excepción|exceto|com\s+exceção|met\s+uitzondering|uitgezonderd|med\s+undantag|undantaget|kromě|s\s+výjimkou|cu\s+excepția|kivéve|nie\s+mogą\s+(się\s+)?(ubiegać|składać|aplikować|być)|nie\s+są\s+uprawnion\p{L}*|wyłączon\p{L}*\s+(są|z)?)(?![\p{L}])/iu
const EXCL_AFTER = /^\s*(nie\s+mogą|nie\s+może|nie\s+są\s+uprawnion|są\s+wyłączon|są\s+wykluczon|are\s+not\s+eligible|cannot\s+apply|are\s+excluded|sind\s+(ausgeschlossen|nicht\s+antragsberechtigt)|können\s+nicht|ne\s+sont\s+pas\s+éligibles|sont\s+exclu|ne\s+peuvent\s+pas|non\s+(sono\s+ammess|possono)|sono\s+esclus|no\s+(son\s+elegibles|pueden|podrán)|(están|quedan)\s+excluid|não\s+(são\s+elegíveis|podem)|zijn\s+uitgesloten|komen\s+niet\s+in\s+aanmerking|(är|blir)\s+undantag|får\s+inte|kan\s+ikke|jsou\s+vyloučen|nemohou|sunt\s+exclus|nu\s+pot|nem\s+pályázhat)/iu
/**
 * Czy wzmianka o wnioskodawcy stoi w klauzuli wykluczenia („z wyłączeniem fundacji”, „fundacje nie mogą składać wniosków”).
 * Patrzymy na krótki fragment przed wzmianką w obrębie zdania – jeśli po słowie wykluczenia pada znów „mogą/uprawnione”, to już osobna klauzula pozytywna.
 */
function isExcluded(text, index, length) {
  const before = text.slice(Math.max(0, index - 70), index).split(/[.;:\n]/).pop()
  const ex = before.match(new RegExp(EXCL_BEFORE.source + '(?![\\s\\S]*(mogą|może|uprawnion|zapraszamy|can apply|are eligible))[\\s\\S]*$', 'iu'))
  // reguła etykiety dopasowuje rdzeń („organizacje pozarządow”) – resztę wyrazu pomijamy, zanim sprawdzimy „nie mogą”
  const after = text.slice(index + length, index + length + 90).replace(/^\p{L}*(?:\s+terytorialn\p{L}*)?/u, '')
  // „fundacje nie mogą złożyć więcej niż jednego wniosku” to limit, nie wykluczenie
  return Boolean(ex) || (EXCL_AFTER.test(after) && !/więcej\s+niż|ponad|kolejn|jednocześnie|drugiego|\bmore than/iu.test(after))
}
/** Etykiety z tekstu: zwykłe („fundacje”) albo wykluczone („wyłączone: fundacje”). Wykluczenie ma pierwszeństwo przed wzmianką pozytywną. */
function labelsIn(text) {
  const out = new Map()
  for (const [label, re] of APPLICANTS) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')
    for (const m of text.matchAll(g)) {
      const excluded = isExcluded(text, m.index, m[0].length)
      const prev = out.get(label)
      if (!prev || (excluded && !prev.excluded)) out.set(label, { label, excluded, index: m.index, length: m[0].length })
    }
  }
  return [...out.values()]
}
const asLabel = (x) => (x.excluded ? `wyłączone: ${x.label}` : x.label)

/** Wartości opisowe (np. z modelu AI: „fundacje i stowarzyszenia z Pomorza”) → te same etykiety co reguły; nierozpoznane pomijamy (wynik „do sprawdzenia”, nie odrzucenie). */
export function normalizeApplicants(values) {
  const text = (Array.isArray(values) ? values : [values]).filter(Boolean).join(' ; ')
  return labelsIn(text).sort((a, b) => APPLICANTS.findIndex(([l]) => l === a.label) - APPLICANTS.findIndex(([l]) => l === b.label)).map(asLabel)
}

export function findApplicants(text) {
  const found = []
  // typowe sformułowania regulaminów i ogłoszeń: „o dotację mogą ubiegać się”, „oferty mogą składać”, „konkurs skierowany jest do”…
  const scope = text.match(/(o\s+(dotację|dofinansowanie|grant|wsparcie)\w*\s+mo(gą|że)\s+(ubiegać\s+się|wnioskować)|uprawnion\w*\s+(do\s+(składania|udziału|złożenia)|wnioskodawc|podmiot)|kto\s+może\s+(złożyć|aplikować|się\s+ubiegać|wziąć\s+udział)|wnioskodawcą\s+mo(że|gą)\s+być|wnioskodawcami\s+mogą\s+być|(oferty|wnioski|zgłoszenia)\s+mo(gą|że)\s+(składać|złożyć)|do\s+konkursu\s+mogą\s+przystąpić|(konkurs|program|nab[oó]r)\w*\s+(jest\s+)?(skierowan\w*|adresowan\w*|przeznaczon\w*)\s+(jest\s+)?(do|dla)|(granty|dotacje|środki)\s+(są\s+)?przeznaczone\s+(są\s+)?dla|eligible applicants|who can apply|are eligible|can apply|antragsberechtigt|antrag\s+stellen\s+können|können\s+(sich\s+)?bewerben|peuvent\s+(candidater|déposer|bénéficier)|sont\s+éligibles|bénéficiaires\s+éligibles|possono\s+(partecipare|presentare)|soggetti\s+ammissibili|pueden\s+(solicitar|presentar|participar)|podrán\s+(ser\s+beneficiari|solicitar)|podem\s+candidatar|entidades\s+elegíveis|kunnen\s+(aanvragen|een\s+aanvraag)|komen\s+in\s+aanmerking|kan\s+söka|får\s+söka|kan\s+ansøge|oprávnění\s+žadatelé|žádat\s+mohou|oprávnení\s+žiadatelia|solicitanți\s+eligibili|pályázhatnak)[\s\S]{0,900}/iu)?.[0] ?? ''
  for (const x of labelsIn(scope).sort((a, b) => APPLICANTS.findIndex(([l]) => l === a.label) - APPLICANTS.findIndex(([l]) => l === b.label))) found.push({ label: asLabel(x), evidence: sentenceAround(scope, x.index, x.length) })
  // wykluczenia bywają w innym miejscu regulaminu („Z udziału w konkursie wyłączone są fundacje…”)
  const head = text.slice(0, 30000)
  for (const m of head.matchAll(/[^.;\n]*(wyłącz\p{L}*|wyklucz\p{L}*|wyjątki\p{L}*|nie\s+mogą\s+(się\s+)?(ubiegać|składać|aplikować)|nie\s+są\s+uprawnion\p{L}*)[^.;\n]*/giu)) {
    if (!/wnios|ofert|dotac|dofinans|konkurs|grant|ubiega|udział/i.test(m[0])) continue
    for (const x of labelsIn(m[0])) if (x.excluded) {
      const i = found.findIndex((f) => f.label === x.label || f.label === `wyłączone: ${x.label}`)
      const item = { label: `wyłączone: ${x.label}`, evidence: m[0].trim() }
      if (i >= 0) found[i] = item; else found.push(item)
    }
  }
  return found
}

// ---------- Obszar naboru ----------

const VOIV_STEMS = ['dolnośląsk', 'kujawsko-pomorsk', 'lubelsk', 'lubusk', 'łódzk', 'małopolsk', 'mazowieck', 'opolsk', 'podkarpack', 'podlask', 'pomorsk', 'śląsk', 'świętokrzysk', 'warmińsko-mazursk', 'wielkopolsk', 'zachodniopomorsk']
const VOIV_NAME = Object.fromEntries(VOIV_STEMS.map((st) => [st, `${st}ie`]))
const CALL_WORDS = /konkurs|nab[oó]r|wniosk|ofert|grant|dotac|dofinansow|uprawni|mogą|może\s+(się\s+)?ubiegać|zgłosze|projekt\w*\s+realizowan/i
const VOIV_RE = new RegExp(`(?<![\\p{L}-])(${VOIV_STEMS.join('|')})(ie|iego|im|a|iej)?(?![\\p{L}-])`, 'giu')
/**
 * Obszar, którego dotyczy nabór – tylko z kontekstu uprawnień lub realizacji („z terenu województwa…”, „na terenie Gminy…”,
 * „dla mieszkańców…”, „ogólnopolski”). Zwraca krótki opis obszaru i zdanie-dowód; bez kontekstu – nic (nie zgadujemy).
 */
/** Jedno zdanie wokół dopasowania (do kropki lub końca wiersza) – kontekst naboru nie może pochodzić z sąsiedniego zdania. */
const sentenceStrict = (text, index, len = 0) => {
  const start = Math.max(text.lastIndexOf('\n', index), text.lastIndexOf('. ', index) + 1, index - 300)
  const ends = [text.indexOf('. ', index + len), text.indexOf('.\n', index + len), text.indexOf('\n', index + len)].filter((x) => x >= 0)
  const end = ends.length ? Math.min(...ends) + 1 : text.length
  return text.slice(Math.max(0, start), Math.min(end, index + len + 300)).replace(/\s+/g, ' ').trim()
}
export function findRegion(text) {
  const head = text.slice(0, 30000)
  const nationwide = head.match(/(konkurs|nab[oó]r|program)\w*\s+(ma\s+charakter\s+)?ogólnopolsk\w*|z\s+terenu\s+całej\s+polski|na\s+terenie\s+całego\s+kraju|z\s+całej\s+polski/i)
  const ctx = /(z\s+terenu|na\s+terenie|działając\w*\s+(na\s+terenie|w)|siedzib\w*\s+(na\s+terenie|w)|dla\s+mieszkańców|mieszkańc\w+|realizowan\w*\s+(na\s+terenie|w)|w\s+województwie|z\s+województwa|obszar\w*\s+(realizacji|naboru))/i
  for (const m of head.matchAll(/(z\s+terenu|na\s+terenie|dla\s+mieszkańców|z\s+województwa|w\s+województwie|siedzib\w*\s+na\s+terenie)\s+([^.;:\n]{3,90})/gi)) {
    const sentence = sentenceStrict(head, m.index, m[0].length)
    // zdanie musi dotyczyć naboru (a nie np. historii grantodawcy: „nasza fundacja działa na terenie całego kraju”)
    if (!ctx.test(sentence) || !CALL_WORDS.test(sentence)) continue
    const tail = m[2]
    if (/całego\s+kraju|całej\s+polski|polski\b/i.test(tail) && !VOIV_RE.test(tail)) { VOIV_RE.lastIndex = 0; return { region: 'cała Polska', evidence: sentence } }
    VOIV_RE.lastIndex = 0
    const voivs = [...tail.matchAll(VOIV_RE)].map((x) => x[0])
    VOIV_RE.lastIndex = 0
    if (voivs.length && /wojew/i.test(m[0] + tail)) return { region: `województwo ${[...new Set(voivs.map((v) => VOIV_NAME[VOIV_STEMS.find((st) => v.toLowerCase().startsWith(st))] ?? v))].join(', ')}`, evidence: sentence }
    // gmina / miasto / powiat z nazwą własną (wielka litera)
    const place = tail.match(/^(?:(?:gminy|miasta|powiatu|m\.\s*st\.|miasta\s+stołecznego|gminy\s+miejskiej|gminy\s+wiejskiej|dzielnicy)\s+)?((?:\p{Lu}[\p{L}-]+)(?:\s+\p{Lu}[\p{L}-]+)?)/iu)
    if (place && /\p{Lu}/u.test(place[1]) && !/^(Polski|Rzeczypospolitej|RP|Unii|UE)\b/.test(place[1])) return { region: tail.slice(0, place.index + place[0].length).trim(), evidence: sentence }
  }
  if (nationwide && (nationwide[1] || CALL_WORDS.test(sentenceStrict(head, nationwide.index, nationwide[0].length)))) return { region: 'cała Polska', evidence: sentenceStrict(head, nationwide.index, nationwide[0].length) }
  return null
}

/** Grupy nieformalne: bezpośrednio / przez organizację-patrona / tylko zarejestrowane / nieznane – zawsze z dowodem. */
export function informalGroups(text) {
  const re = /grup\p{L}*\s+nieformaln\p{L}*|informal groups?/giu
  for (const m of text.matchAll(re)) {
    const s = sentenceAround(text, m.index, m[0].length)
    if (/(nie\s+mogą|nie\s+są\s+uprawnion|wyłączon|nie\s+może\s+być|are not eligible|not eligible|nie\s+przysługuje)/i.test(s)) return { mode: 'registered_only', evidence: s }
    if (/(za\s+pośrednictwem|wraz\s+z\s+organizacj|patron|opiekun|organizacj\w*\s+(wspierając|partnersk)|reprezentowan|w\s+partnerstwie\s+z|through a (sponsoring|host)|via an organisation)/i.test(s)) return { mode: 'with_partner', evidence: s }
    if (/(mogą|może|uprawnion|zapraszamy|ubiegać|can apply|are eligible|wnioskodawc)/i.test(s)) return { mode: 'direct', evidence: s }
  }
  return { mode: 'unknown', evidence: null }
}

// ---------- Inne pola ----------

/** Pierwsze zdanie z dopasowaniem, z pominięciem linii spisu treści („Wkład własny ........ 19”). */
const sentenceWith = (text, re) => {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')
  for (const m of text.matchAll(g)) { const s = sentenceAround(text, m.index, m[0].length); if (!/\.{5,}|…{2,}|\.\s?\.\s?\.\s?\./.test(s)) return s }
  return null
}
const sentenceWithStrict = (text, re) => { const s = sentenceWith(text, re); return s && !/(może|mogą|w\s+przypadku|jeżeli|jeśli)/i.test(s) ? s : null }

export function ownContribution(text) {
  const s = sentenceWith(text, /wkład\w*\s+własn\w*|co-?financing|own contribution/i)
  return s ? { value: /(nie\s+jest\s+(wymagan|obowiązkow)|nie\s+wymag|not required)/i.test(s) ? 'nie jest wymagany' : (s.match(/(\d{1,2})\s?%/)?.[0] ? `min. ${s.match(/(\d{1,2})\s?%/)[0]}` : 'wymagany lub dopuszczalny – patrz dowód'), evidence: s } : null
}

const DOC_TYPES = [
  ['regulamin', /regulamin|rules|guide for applicants|programme guide|wytyczne/i],
  ['ogloszenie', /ogłoszeni|ogloszenie|announcement|call document|call text/i],
  ['formularz', /wzór\s+(wniosku|oferty)|formularz|application form|wniosek|oferta|template/i],
  ['instrukcja', /instrukcj|podręcznik|handbook|manual/i],
  ['faq', /\bfaq\b|pytania\s+i\s+odpowiedzi|najczęściej/i],
  ['kryteria', /kryteri|karta\s+oceny|award criteria/i],
]
export function findDocuments(links) {
  const docs = []
  for (const l of links) {
    const name = `${l.text} ${decodeURIComponent(l.href.split('/').pop() ?? '')}`
    if (!/\.(pdf|docx?|odt|xlsx?)($|\?)/i.test(l.href) && !/generator|witkac|system obsługi dotacji|sod\.niw|funding-tenders\/.*submission/i.test(name + l.href)) continue
    const type = DOC_TYPES.find(([, re]) => re.test(name))?.[0] ?? 'inny'
    if (!docs.some((d) => d.url === l.href)) docs.push({ type, title: l.text || name.trim(), url: l.href })
  }
  return docs
}

export function submissionMethod(text) {
  return sentenceWith(text, /(System\s+Obsługi\s+Dotacji|generator\s+wniosków|witkac|Funding\s+&\s+Tenders|elektronicznie|ePUAP|online application|złożyć\s+(poprzez|za\s+pośrednictwem))/i)
}

export const isCancelled = (text) => {
  // tylko stwierdzenia faktu, nie klauzule regulaminu („Dyrektor może unieważnić konkurs”)
  const re = /(konkurs|nabór|naboru|konkursu)\s+(został[aoy]?\s+)?(unieważnion\w*|odwołan\w*|anulowan\w*)|informujemy\s+o\s+(unieważnieniu|odwołaniu|anulowaniu)|unieważnia\s+się\s+(konkurs|nabór)|call (has been )?cancelled/gi
  for (const m of text.matchAll(re)) {
    const s = sentenceAround(text, m.index, m[0].length)
    if (!/(może|mogą|zastrzega|w\s+przypadku|jeżeli|jeśli|prawo\s+do|may be)/i.test(s)) return s
  }
  return null
}
export const closedMarker = (text) => sentenceWithStrict(text, /(nabór|konkurs)\s+(został\s+)?(zakończony|zamknięty|zakończył\s+się)|nabór\s+wniosków\s+zakończ|call (is )?closed|applications are closed/i)

const THEMES = {
  'edukacja': /edukacj|warsztat|szkoleni|education|learning/i, 'dzieci i młodzież': /dzieci|młodzież|youth|children|young/i, 'inicjatywy lokalne': /lokaln|sąsiedzk|społeczność|community/i,
  'wolontariat': /wolontari|volunteer/i, 'środowisko': /środowisk|ekolog|klimat|environment|climate|LIFE/i, 'kultura': /kultur|sztuk|culture|creative/i,
  'włączenie społeczne': /włączeni|wykluczen|inclusion|integracj/i, 'zdrowie i sport': /zdrow|sport|aktywność fizyczn|health/i, 'seniorzy': /senior/i,
  'demokracja i społeczeństwo obywatelskie': /obywatel|demokrac|civil society|citizen|rzecznictw/i, 'mobilność i transport': /rower|mobilnoś|transport|bike|cycling/i, 'rozwój organizacji': /rozwój\s+instytucjonaln|rozwoju\s+organizacji|capacity/i,
}
export const findThemes = (text) => Object.entries(THEMES).filter(([, re]) => re.test(text)).map(([k]) => k)

export function findReference(text, url) {
  return text.match(/\b(ERASMUS|ESC|CERV|LIFE|CREA|HORIZON|INTERREG)[-A-Z0-9]{6,}\b/)?.[0]
    ?? text.match(/\b(?:nr|numer)\s+(?:naboru|konkursu|ogłoszenia)\s*:?\s*([A-Z0-9][A-Z0-9./_-]{3,40})/i)?.[1]
    ?? (url.match(/topic-details\/([A-Z0-9-]+)/)?.[1] ?? null)
}

// ---------- Ekstrakcja całej strony ----------

/**
 * Wyodrębnia jeden lub więcej naborów z dokumentu.
 * Daty z kontekstem „termin składania / zakończenie naboru” → termin; „rozpoczęcie naboru / od dnia” → otwarcie.
 * Daty publikacji, realizacji i wyników są pomijane.
 */
export function extractFromDocument(doc) {
  const text = doc.text ?? ''
  const evidence = {}
  const ev = (field, quote) => { if (quote) evidence[field] = { quote: quote.slice(0, 400), url: doc.url } }
  let deadline = null, opening = null
  for (const d of findDates(text)) {
    const before = text.slice(Math.max(0, d.index - 220), d.index)
    // kontekst: od ostatniego końca zdania/wiersza przed datą (z małym zapasem)
    const cut = Math.max(before.lastIndexOf('\n'), before.lastIndexOf('. '))
    const ctx = before.slice(cut + 1)
    const sentence = sentenceAround(text, d.index, d.raw.length)
    if (KW.ignore.test(ctx) || /(rejestr|zarejestrowan|realizac|kwalifikowal|okres\s+realizacji)/i.test(ctx)) continue
    const iso = (end) => warsawToIso(d.y, d.m, d.d, d.time, end)
    const callCtx = /(nab[oó]r|skład|zgłosz|wniosk|ofert|aplikac|deadline|applications?|antrag|anträg|formular|invia|bewerb|einreich|candidat|dépôt|dossier|domand|presentaci|solicitud|candidatur|aanvra|ansök|ansøg|žádost|žiadost|uzávěrk|cerer|pályáz|scadenza|plazo|prazo|frist)/iu.test(ctx + sentence)
    if (KW.deadline.test(ctx) && callCtx) { if (!deadline) { deadline = iso(true); ev('deadline', sentence) } }
    else if (KW.opening.test(ctx) && callCtx && !/\bdo\s+(maksymalnie\s+|dnia\s+)?$/i.test(ctx.slice(-25)) && !/złożenia\s+wniosku/i.test(ctx)) { if (!opening) { opening = iso(false); ev('opening_date', sentence) } }
  }
  const amounts = findAmounts(text)
  if (amounts.evidence) { ev('grant_max', amounts.evidence); if (amounts.min != null) ev('grant_min', amounts.evidence) }
  const applicants = findApplicants(text)
  if (applicants.length) ev('eligible_applicants', applicants.map((a) => a.evidence).filter((x, i, a) => a.indexOf(x) === i).join(' … '))
  const informal = informalGroups(text)
  if (informal.evidence) ev('informal_groups', informal.evidence)
  const own = ownContribution(text)
  if (own) ev('own_contribution', own.evidence)
  const area = findRegion(text)
  if (area) ev('region', area.evidence)
  const sub = submissionMethod(text)
  if (sub) ev('submission_method', sub)
  const cancelled = isCancelled(text)
  const closed = closedMarker(text)
  if (cancelled) ev('cancellation', cancelled)
  if (closed) ev('closed_marker', closed)
  const documents = findDocuments(doc.links ?? [])
  const form = documents.find((d) => d.type === 'formularz')
  const rows = parseScheduleRows(text)
  const reference = findReference(text, doc.url ?? '')
  if (reference) ev('call_reference', sentenceWith(text, new RegExp(reference.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))) ?? reference)
  const partnership = sentenceWith(text, /partner\w*\s+(zagraniczn|z\s+innego\s+kraju)|w\s+partnerstwie|minimum\s+two\s+organisations|consortium/i)
  if (partnership) ev('partnership', partnership)
  const duration = sentenceWith(text, /(okres|czas)\s+realizacji[^.\n]{0,80}\d+\s*(miesięcy|dni|miesiące)|between \d+ and \d+ months|maksymaln\w+\s+czas\s+trwania[^.\n]{0,40}\d/i)
  if (duration) ev('max_duration', duration)
  return {
    deadline, opening_date: opening, grant_min: amounts.min, grant_max: amounts.max, currency: amounts.currency,
    eligible_applicants: applicants.map((a) => a.label), informal_groups: informal, own_contribution: own?.value ?? null, region: area?.region ?? null,
    submission_method: sub, partnership, max_duration: duration, documents, application_form_url: form?.url ?? null,
    cancelled: !!cancelled, closed: !!closed, themes: findThemes(text.slice(0, 20000)), call_reference: reference, rows, evidence,
  }
}

/** Sprawdza, że dowód (cytat) rzeczywiście występuje w tekście źródła – używane dla wyników modelu AI. */
export function verifyEvidence(quote, text) {
  if (!quote || !text) return false
  const n = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim()
  return n(text).includes(n(quote).slice(0, 300))
}
