import type { ApplicantMode, OrgType } from '@/types'
import type { RetrievalContext } from './types'

/**
 * REKORDY PROGRAMÓW Z BAZY WIEDZY
 * Strukturalne dane o programach/naborach odczytane z dokumentów w bazie wiedzy.
 * Zasady:
 *  - każdy fakt ma cytat [id dokumentu, dosłowny fragment] – testy sprawdzają, że cytat istnieje w indeksie,
 *  - wartości, których nie ma w dokumentach, mają wartość null („brak danych w bazie wiedzy”) – nie zgadujemy,
 *  - to nie są ogłoszenia naborów: przed złożeniem wniosku sprawdź aktualny regulamin u grantodawcy.
 */

export type Quote = [docId: string, text: string]

export interface ProgrammeFact {
  label: string
  value: string
  quote: Quote
}

export interface Criterion {
  name: string
  /** null = waga nie występuje w dokumentach bazy wiedzy. */
  maxPoints: number | null
  minPoints?: number | null
  /** Sekcje treści projektu, które adresują kryterium (do recenzji). */
  sections: string[]
}

export type FundingModel = 'itemized' | 'lump-sum' | 'simplified' | 'public-task'

export type DocKind = 'wniosek' | 'korekta' | 'aktualizacja_budzetu' | 'sprawozdanie_czesciowe' | 'sprawozdanie_koncowe' | 'rozliczenie' | 'opis_faktury' | 'zalaczniki'

export interface ProgrammeRecord {
  id: string
  name: string
  programme: string
  edition: string | null
  callId: string | null
  institution: string
  action: string | null
  sector: string | null
  /** Tylko na podstawie dokumentów; brak typu = nieznane (do weryfikacji). */
  applicants: { type: OrgType; mode: ApplicantMode; note: string }[]
  geography: string | null
  minGrant: number | null
  maxGrant: number | null
  /** Ryczałty do wyboru (np. Erasmus+ KA210). */
  lumpSums?: number[]
  currency: 'PLN' | 'EUR'
  fundingModel: FundingModel
  coFinancing: string | null
  eligibleCosts: string[]
  ineligibleCosts: string[]
  adminCostLimit: string | null
  deadline: string | null
  durationMonths: { min: number | null; max: number | null } | null
  language: string
  charLimits: string | null
  criteria: Criterion[]
  minTotalPoints: number | null
  attachments: { name: string; mandatory: boolean }[]
  reportingDocs: string[]
  /** Szablon formularza w aplikacji odpowiadający temu naborowi (null = brak potwierdzonego formularza). */
  formId: string | null
  /** Dokument bazy wiedzy z oficjalnym wzorem formularza. */
  formDocId: string | null
  /** Jak powstał szablon: z oficjalnego wzoru, odtworzony z opisu w poradniku, albo brak. */
  formBasis: 'wzor' | 'poradnik' | null
  docKind: DocKind
  validity: 'aktualny' | 'historyczny' | 'do_sprawdzenia'
  facts: ProgrammeFact[]
  docIds: string[]
  context: RetrievalContext
  notes: string[]
}

const GUIDE = 'erasmus-guide-2027'

const ka210 = (sector: 'YOU' | 'SCH'): ProgrammeRecord => ({
  id: `erasmus-ka210-${sector.toLowerCase()}-2027`,
  name: `Erasmus+ – partnerstwa na mniejszą skalę ${sector === 'YOU' ? 'w sektorze Młodzież (KA210-YOU)' : 'w sektorze Edukacja szkolna (KA210-SCH)'} – konkurs 2027, runda 1`,
  programme: 'Erasmus+',
  edition: '2027',
  callId: 'Call 2027 – Round 1',
  institution: 'Komisja Europejska / Narodowa Agencja Programu Erasmus+',
  action: 'KA210',
  sector: sector === 'YOU' ? 'młodzież' : 'edukacja szkolna',
  applicants: [
    { type: 'fundacja', mode: 'direct', note: 'Każda organizacja publiczna lub prywatna z kraju UE lub stowarzyszonego z Programem.' },
    { type: 'stowarzyszenie', mode: 'direct', note: 'Każda organizacja publiczna lub prywatna z kraju UE lub stowarzyszonego z Programem.' },
    { type: 'grupa_nieformalna', mode: 'not_eligible', note: 'Nieformalne grupy młodzieży nie są uznawane za organizację w tej akcji – nie mogą być wnioskodawcą ani partnerem.' },
  ],
  geography: 'Projekt ponadnarodowy: min. 2 organizacje z 2 różnych krajów UE lub stowarzyszonych z Programem; wniosek do Narodowej Agencji kraju wnioskodawcy.',
  minGrant: null,
  maxGrant: null,
  lumpSums: [30000, 60000],
  currency: 'EUR',
  fundingModel: 'lump-sum',
  coFinancing: 'Szacowany całkowity koszt projektu powinien być wyższy niż wybrany ryczałt (ryczałt współfinansuje projekt).',
  eligibleCosts: ['Ryczałt pokrywa działania opisane we wniosku – kwota przypisana do działań, bez kosztorysu pozycji.'],
  ineligibleCosts: [],
  adminCostLimit: null,
  deadline: '2027-03-09T12:00',
  durationMonths: { min: 6, max: 24 },
  language: 'en (formularz); dopuszczalne języki określa Narodowa Agencja',
  charLimits: null,
  criteria: [
    { name: 'Trafność projektu (relevance)', maxPoints: 30, minPoints: 21, sections: ['problem', 'objectives', 'target'] },
    { name: 'Jakość projektu i realizacji (quality of the project design and implementation)', maxPoints: 30, minPoints: 15, sections: ['activities', 'timeline', 'indicators', 'budget', 'management'] },
    { name: 'Jakość partnerstwa i współpracy (quality of the partnership and the cooperation arrangements)', maxPoints: 20, minPoints: 10, sections: ['partners', 'team'] },
    { name: 'Wpływ (impact)', maxPoints: 20, minPoints: 10, sections: ['results', 'sustainability', 'communication'] },
  ],
  minTotalPoints: 60,
  attachments: [
    { name: 'Accession and Declaration on Honour Form – podpisane przez organizacje uczestniczące', mandatory: true },
  ],
  reportingDocs: ['Raport końcowy (ocena osiągnięcia celów i jakości rezultatów)'],
  formId: 'erasmus-ka210',
  formDocId: sector === 'YOU' ? 'erasmus-ka210-you-2027-form' : 'erasmus-ka210-sch-2027-form',
  formBasis: 'wzor',
  docKind: 'wniosek',
  validity: 'aktualny',
  facts: [
    { label: 'Termin składania wniosków', value: '9 marca 2027, 12:00 (czasu brukselskiego)', quote: [sector === 'YOU' ? 'erasmus-ka210-you-2027-form' : 'erasmus-ka210-sch-2027-form', 'Deadline (Brussels Time): 09 Mar 2027 12:00:00'] },
    { label: 'Ryczałty', value: '30 000 EUR albo 60 000 EUR', quote: [GUIDE, 'There are two pre-defined lump sums grants: EUR 30 000 and EUR 60 000'] },
    { label: 'Czas trwania', value: '6–24 miesiące', quote: [GUIDE, 'Between 6 and 24 months.'] },
    { label: 'Partnerstwo', value: 'min. 2 organizacje z 2 różnych krajów', quote: [GUIDE, 'involves minimum two organisations from two different EU Member States or third countries associated to the Programme'] },
    { label: 'Grupy nieformalne', value: 'nie mogą uczestniczyć', quote: [GUIDE, 'informal groups of young people are not to be considered as an organisation and are therefore not eligible to participate'] },
    { label: 'Próg punktowy', value: 'min. 60/100, trafność min. 21 pkt, pozostałe kryteria min. 50%', quote: [GUIDE, 'proposals must score at least 60 points out of 100 in total'] },
    { label: 'Wagi kryteriów', value: 'trafność 30, jakość projektu 30, partnerstwo 20, wpływ 20', quote: [GUIDE, 'a minimum 10 points for "impact", 15 points for "quality of the project design and implementation"'] },
    { label: 'Formularz', value: sector === 'YOU' ? 'KA210-YOU-43BAF7FB' : 'KA210-SCH-16041FC8', quote: [sector === 'YOU' ? 'erasmus-ka210-you-2027-form' : 'erasmus-ka210-sch-2027-form', sector === 'YOU' ? 'Form ID: KA210-YOU-43BAF7FB' : 'Form ID: KA210-SCH-16041FC8'] },
  ],
  docIds: [GUIDE, sector === 'YOU' ? 'erasmus-ka210-you-2027-form' : 'erasmus-ka210-sch-2027-form'],
  context: { programme: 'Erasmus+', edition: '2027', action: 'KA210', topic: 'small-scale partnership', sector: sector === 'YOU' ? 'młodzież' : 'edukacja szkolna', formId: 'erasmus-ka210', programmeId: `erasmus-ka210-${sector.toLowerCase()}-2027` },
  notes: ['Kwoty w EUR – aplikacja nie przelicza walut.', 'Narodowa Agencja może dodatkowo premiować „europejskie priorytety w kontekście krajowym”.'],
})

export const PROGRAMMES: ProgrammeRecord[] = [
  {
    id: 'proo-1a-2027',
    name: 'PROO – Priorytet 1a, edycja 2027 (Ścieżka 1)',
    programme: 'PROO',
    edition: '2027',
    callId: null,
    institution: 'NIW-CRSO',
    action: 'Priorytet 1a',
    sector: 'rozwój instytucjonalny',
    applicants: [
      { type: 'fundacja', mode: 'direct', note: 'Ścieżka 1: organizacje zarejestrowane przed 1 listopada 2024 r.' },
      { type: 'stowarzyszenie', mode: 'direct', note: 'Ścieżka 1: organizacje zarejestrowane przed 1 listopada 2024 r.' },
      { type: 'stowarzyszenie_zwykle', mode: 'direct', note: 'Stowarzyszenia zwykłe są w katalogu podmiotów uprawnionych.' },
      { type: 'grupa_nieformalna', mode: 'not_eligible', note: 'Katalog podmiotów uprawnionych nie obejmuje grup nieformalnych.' },
    ],
    geography: 'cała Polska',
    minGrant: 30000,
    maxGrant: 50000,
    currency: 'PLN',
    fundingModel: 'public-task',
    coFinancing: 'Wkład własny finansowy wymagany tylko przy wydatkach inwestycyjnych (min. 10% wartości wydatku).',
    eligibleCosts: ['Regulamin nie określa zamkniętego katalogu wydatków kwalifikowalnych.'],
    ineligibleCosts: [],
    adminCostLimit: null,
    deadline: '2026-12-16T12:00',
    durationMonths: null,
    language: 'pl',
    charLimits: null,
    criteria: [
      { name: 'Diagnoza sytuacji – adekwatność wniosku do celów Programu', maxPoints: 25, sections: ['problem'] },
      { name: 'Działania i ich uzasadnienie', maxPoints: null, sections: ['activities', 'objectives'] },
      { name: 'Wpływ działań na interesariuszy i organizację', maxPoints: 20, sections: ['results', 'indicators'] },
      { name: 'Możliwość (wykonalność) realizacji działań', maxPoints: 20, sections: ['team', 'risks', 'management'] },
      { name: 'Zasadność planowanych wydatków', maxPoints: 10, sections: ['budget'] },
    ],
    minTotalPoints: null,
    attachments: [],
    reportingDocs: ['Sprawozdanie częściowe za okres finansowania (jeśli dotyczy)', 'Sprawozdanie końcowe'],
    formId: 'proo-1a',
    formDocId: null,
    formBasis: 'poradnik',
    docKind: 'wniosek',
    validity: 'aktualny',
    facts: [
      { label: 'Nabór', value: '16.11.2026, 12:00 – 16.12.2026, 12:00 (System Obsługi Dotacji)', quote: ['proo-1a-2027-podrecznik', '2026 – 12 - 16, godz. 12:00'] },
      { label: 'Kwota – Ścieżka 1', value: '30 000–50 000 zł', quote: ['proo-1a-2027-podrecznik', 'Od 30 000 zł do 50 000 zł'] },
      { label: 'Realizacja – Ścieżka 1', value: '1.04–31.12.2027', quote: ['proo-1a-2027-podrecznik', 'Ścieżka 1 od dnia 1 kwietnia do dnia 31 grudnia 2027 roku'] },
      { label: 'Uprawnieni', value: 'organizacje zarejestrowane przed 1.11.2024 (Ścieżka 1)', quote: ['proo-1a-2027-podrecznik', 'zarejestrowane przed 1 listopada 2024 r., niezależnie od wysokości'] },
      { label: 'Wkład własny', value: 'finansowy tylko przy wydatkach inwestycyjnych (min. 10%)', quote: ['proo-1a-2027-podrecznik', 'wymagane sfinansowanie ze środków własnych min. 10% wartości wydatku'] },
      { label: 'Kryterium „Diagnoza”', value: '25 pkt', quote: ['proo-1a-2027-podrecznik', 'w ramach 1 kryterium merytorycznego, za które można otrzymać 25 punktów'] },
      { label: 'Kryterium „Wpływ”', value: '20 pkt', quote: ['proo-1a-2027-podrecznik', 'zawartych we wniosku na interesariuszy, organizację za które można otrzymać 20 punktów'] },
      { label: 'Kryterium „Wykonalność”', value: '20 pkt', quote: ['proo-1a-2027-podrecznik', 'działań zaplanowanych we wniosku, za które można otrzymać 20 punktów'] },
      { label: 'Kryterium „Budżet”', value: '10 pkt', quote: ['proo-1a-2027-podrecznik', 'wniosek, za które można otrzymać 10 punktów'] },
      { label: 'Liczba wniosków', value: 'organizacja składa tylko jeden wniosek', quote: ['proo-1a-2027-podrecznik', 'Organizacja może złożyć tylko jeden wniosek.'] },
    ],
    docIds: ['proo-1a-2027-podrecznik'],
    context: { programme: 'PROO', edition: '2027', programmeId: 'proo-1a-2027', formId: 'proo-1a' },
    notes: ['Formularz wypełnia się w Systemie Obsługi Dotacji – w bazie wiedzy nie ma wzoru formularza; szablon w aplikacji odtworzono z opisu rubryk w podręczniku.', 'Liczba punktów za kryterium „Działania” nie występuje w podręczniku.', 'Podręcznik zawiera niespójny termin ogłoszenia wyników – patrz konflikty w bazie wiedzy.'],
  },
  {
    id: 'nowefio-2027-p2',
    name: 'NOWEFIO 2027 – Priorytet 2: Organizacje obywatelskie na rzecz dobra wspólnego',
    programme: 'NOWEFIO',
    edition: '2027',
    callId: null,
    institution: 'NIW-CRSO',
    action: 'Priorytet 2',
    sector: null,
    applicants: [
      { type: 'fundacja', mode: 'direct', note: 'Zarejestrowane do 31 grudnia 2025 r.' },
      { type: 'stowarzyszenie', mode: 'direct', note: 'Zarejestrowane do 31 grudnia 2025 r.' },
      { type: 'stowarzyszenie_zwykle', mode: 'direct', note: 'Stowarzyszenia zwykłe są na liście uprawnionych.' },
      { type: 'grupa_nieformalna', mode: 'not_eligible', note: 'Lista uprawnionych nie obejmuje grup nieformalnych.' },
    ],
    geography: 'cała Polska (alokacja w podziale na województwa)',
    minGrant: 100000,
    maxGrant: 300000,
    currency: 'PLN',
    fundingModel: 'public-task',
    coFinancing: 'Wkład własny nie jest obowiązkowy i nie wpływa na ocenę budżetu.',
    eligibleCosts: ['działania społeczne, projekty miękkie, wsparcie lokalnych społeczności'],
    ineligibleCosts: ['doposażenie', 'remonty i modernizacje', 'prowadzenie działalności gospodarczej', 'rozwój instytucjonalny wyłącznie własnej organizacji'],
    adminCostLimit: null,
    deadline: null,
    durationMonths: null,
    language: 'pl',
    charLimits: null,
    criteria: [
      { name: 'Adekwatność oferty', maxPoints: 28, sections: ['problem', 'objectives'] },
      { name: 'Jakość planu działań', maxPoints: 28, sections: ['activities', 'timeline'] },
      { name: 'Wpływ działań na grupy docelowe', maxPoints: 20, sections: ['results', 'indicators', 'target'] },
      { name: 'Możliwość realizacji', maxPoints: 20, sections: ['team', 'risks'] },
      { name: 'Zasadność kosztów', maxPoints: 4, sections: ['budget'] },
    ],
    minTotalPoints: null,
    attachments: [],
    reportingDocs: [],
    formId: null,
    formDocId: null,
    formBasis: null,
    docKind: 'wniosek',
    validity: 'aktualny',
    facts: [
      { label: 'Kwota dotacji', value: '100 000–300 000 zł (rocznie 50 000–150 000 zł w projektach wieloletnich)', quote: ['nowefio-2027-webinar', 'Dotacje mogą wynosić od 100 tysięcy do 300 tysięcy zł'] },
      { label: 'Uprawnieni', value: 'organizacje zarejestrowane do 31.12.2025', quote: ['nowefio-2027-webinar', 'Aby wziąć udział w konkursie organizacje muszą być zarejestrowane do 31 grudnia 2025 r.'] },
      { label: 'Wkład własny', value: 'nieobowiązkowy', quote: ['nowefio-2027-webinar', 'Wkład własny nie jest obowiązkowy'] },
      { label: 'Ocena merytoryczna', value: 'łącznie 100 pkt', quote: ['nowefio-2027-webinar', 'Łącznie 100 punktów'] },
      { label: 'Kryteria (z wykresu prezentacji)', value: 'adekwatność 28, plan działań 28, wpływ 20, możliwość realizacji 20, koszty 4', quote: ['nowefio-2027-webinar', 'Adekwatność oferty'] },
    ],
    docIds: ['nowefio-2027-webinar'],
    context: { programme: 'NOWEFIO', edition: '2027', programmeId: 'nowefio-2027-p2' },
    notes: ['W bazie wiedzy jest tylko prezentacja z webinarium – brak regulaminu i wzoru formularza.', 'Wagi kryteriów odczytano z wykresu w prezentacji – zweryfikuj w regulaminie.'],
  },
  ka210('YOU'),
  ka210('SCH'),
  {
    id: 'esc30-2027',
    name: 'Europejski Korpus Solidarności – projekty solidarnościowe (ESC30-SOL) – konkurs 2027, runda 1',
    programme: 'Europejski Korpus Solidarności',
    edition: '2027',
    callId: 'Call 2027 – Round 1',
    institution: 'Komisja Europejska / Narodowa Agencja',
    action: 'ESC30-SOL',
    sector: 'młodzież',
    applicants: [],
    geography: null,
    minGrant: null,
    maxGrant: null,
    currency: 'EUR',
    fundingModel: 'lump-sum',
    coFinancing: null,
    eligibleCosts: [],
    ineligibleCosts: [],
    adminCostLimit: null,
    deadline: '2027-02-18T12:00',
    durationMonths: null,
    language: 'en (formularz)',
    charLimits: null,
    criteria: [],
    minTotalPoints: null,
    attachments: [],
    reportingDocs: [],
    formId: 'esc30',
    formDocId: 'esc30-2027-form',
    formBasis: 'wzor',
    docKind: 'wniosek',
    validity: 'aktualny',
    facts: [
      { label: 'Termin', value: '18 lutego 2027, 12:00 (czasu brukselskiego)', quote: ['esc30-2027-form', 'Deadline (Brussels Time): 18 Feb 2027 12:00:00'] },
      { label: 'Formularz', value: 'ESC30-SOL-236FC38A', quote: ['esc30-2027-form', 'Form ID: ESC30-SOL-236FC38A'] },
    ],
    docIds: ['esc30-2027-form'],
    context: { programme: 'Europejski Korpus Solidarności', edition: '2027', action: 'ESC30', formId: 'esc30', programmeId: 'esc30-2027' },
    notes: ['W bazie wiedzy brak przewodnika Europejskiego Korpusu Solidarności – uprawnieni wnioskodawcy, kwoty i kryteria wymagają weryfikacji w przewodniku programu.'],
  },
  {
    id: 'maly-grant-19a',
    name: 'Mały grant z pominięciem konkursu (art. 19a ustawy o pożytku publicznym)',
    programme: 'mały grant (art. 19a ustawy o pożytku)',
    edition: null,
    callId: null,
    institution: 'organ wykonawczy jednostki samorządu terytorialnego',
    action: 'art. 19a',
    sector: null,
    applicants: [
      { type: 'fundacja', mode: 'direct', note: 'Organizacje pozarządowe i podmioty z art. 3 ust. 3.' },
      { type: 'stowarzyszenie', mode: 'direct', note: 'Organizacje pozarządowe i podmioty z art. 3 ust. 3.' },
      { type: 'stowarzyszenie_zwykle', mode: 'direct', note: 'Stowarzyszenie zwykłe jest organizacją pozarządową w rozumieniu ustawy – potwierdź w urzędzie.' },
      { type: 'grupa_nieformalna', mode: 'not_eligible', note: 'Ofertę składa organizacja pozarządowa lub podmiot z art. 3 ust. 3 – grupa nieformalna może działać przez organizację lub skorzystać z inicjatywy lokalnej.' },
    ],
    geography: 'zadanie o charakterze lokalnym lub regionalnym',
    minGrant: null,
    maxGrant: 10000,
    currency: 'PLN',
    fundingModel: 'simplified',
    coFinancing: null,
    eligibleCosts: [],
    ineligibleCosts: [],
    adminCostLimit: null,
    deadline: null,
    durationMonths: { min: null, max: 3 },
    language: 'pl',
    charLimits: null,
    criteria: [],
    minTotalPoints: null,
    attachments: [],
    reportingDocs: ['Uproszczone sprawozdanie z realizacji zadania publicznego'],
    formId: 'oferta-19a',
    formDocId: 'oferta-19a-docx',
    formBasis: 'wzor',
    docKind: 'wniosek',
    validity: 'do_sprawdzenia',
    facts: [
      { label: 'Maksymalna kwota', value: '10 000 zł', quote: ['ustawa-pozytek-2019', 'nie przekracza kwoty 10 000 zł'] },
      { label: 'Maksymalny czas realizacji', value: '90 dni', quote: ['ustawa-pozytek-2019', 'w okresie nie dłuższym niż 90 dni'] },
      { label: 'Wnioskodawcy', value: 'organizacje pozarządowe lub podmioty z art. 3 ust. 3', quote: ['ustawa-pozytek-2019', 'złożonej przez organizacje pozarządowe lub podmioty wymienione w art. 3 ust. 3'] },
    ],
    docIds: ['ustawa-pozytek-2019', 'oferta-19a-docx', 'oferta-19a-instrukcja'],
    context: { action: 'art. 19a', formId: 'oferta-19a', programmeId: 'maly-grant-19a' },
    notes: ['Tekst ustawy w bazie wiedzy pochodzi z 2019 r. – sprawdź aktualny tekst jednolity.'],
  },
  {
    id: 'konkurs-ofert-art14',
    name: 'Otwarty konkurs ofert samorządu (art. 14 ustawy o pożytku – wzór oferty z 2018 r.)',
    programme: 'otwarty konkurs ofert (ustawa o pożytku)',
    edition: null,
    callId: null,
    institution: 'organ administracji publicznej ogłaszający konkurs',
    action: 'art. 14',
    sector: null,
    applicants: [
      { type: 'fundacja', mode: 'direct', note: 'Organizacje pozarządowe i podmioty z art. 3 ust. 3.' },
      { type: 'stowarzyszenie', mode: 'direct', note: 'Organizacje pozarządowe i podmioty z art. 3 ust. 3.' },
      { type: 'grupa_nieformalna', mode: 'not_eligible', note: 'Ofertę składa organizacja pozarządowa lub podmiot z art. 3 ust. 3.' },
    ],
    geography: null,
    minGrant: null,
    maxGrant: null,
    currency: 'PLN',
    fundingModel: 'public-task',
    coFinancing: null,
    eligibleCosts: [],
    ineligibleCosts: [],
    adminCostLimit: null,
    deadline: null,
    durationMonths: null,
    language: 'pl',
    charLimits: null,
    criteria: [],
    minTotalPoints: null,
    attachments: [],
    reportingDocs: ['Sprawozdanie z wykonania zadania publicznego (częściowe / końcowe)', 'Korekta oferty po przyznaniu niższej kwoty (jeśli wymaga jej organ)'],
    formId: 'oferta-2018',
    formDocId: 'oferta-2018-docx',
    formBasis: 'wzor',
    docKind: 'wniosek',
    validity: 'do_sprawdzenia',
    facts: [
      { label: 'Wzór oferty', value: 'rozporządzenie z 24.10.2018 (Dz.U. 2018 poz. 2057)', quote: ['rozporzadzenie-2057-2018', 'w sprawie wzorów ofert i ramowych wzorów umów'] },
    ],
    docIds: ['rozporzadzenie-2057-2018', 'oferta-2018-docx', 'oferta-2018-instrukcja'],
    context: { action: 'art. 14', formId: 'oferta-2018', programmeId: 'konkurs-ofert-art14' },
    notes: ['Kwoty, terminy i kryteria określa ogłoszenie konkretnego konkursu – nie ma ich w bazie wiedzy.'],
  },
  {
    id: 'wolontariat-blisko-nas-2026',
    name: 'Fundusz Inicjatyw Międzynarodowego Roku Wolontariatu – mały grant, Makroregion 2 (2026)',
    programme: 'Fundusz Inicjatyw Międzynarodowego Roku Wolontariatu',
    edition: '2026',
    callId: null,
    institution: 'NIW-CRSO (finansowanie), operatorzy regionalni',
    action: 'mały grant',
    sector: 'wolontariat',
    applicants: [],
    geography: 'warmińsko-mazurskie, mazowieckie, podlaskie',
    minGrant: 3000,
    maxGrant: 5000,
    currency: 'PLN',
    fundingModel: 'simplified',
    coFinancing: null,
    eligibleCosts: [],
    ineligibleCosts: [],
    adminCostLimit: null,
    deadline: '2026-09-04T15:00',
    durationMonths: null,
    language: 'pl',
    charLimits: 'Limity znaków przy każdym polu formularza (np. 500, 800, 1000 znaków ze spacjami).',
    criteria: [],
    minTotalPoints: null,
    attachments: [],
    reportingDocs: [],
    formId: 'maly-grant',
    formDocId: 'wolontariat-blisko-nas-2026',
    formBasis: 'wzor',
    docKind: 'wniosek',
    validity: 'historyczny',
    facts: [
      { label: 'Kwota', value: '3 000–5 000 zł', quote: ['wolontariat-blisko-nas-2026', 'Kwota małego grantu: od 3 000 zł do 5 000 zł.'] },
      { label: 'Termin (zakończony)', value: '4 września 2026, 15:00', quote: ['wolontariat-blisko-nas-2026', 'Wnioski można składać do 4 września 2026 r. do godz. 15.00.'] },
      { label: 'Realizacja', value: '1.10–15.11.2026', quote: ['wolontariat-blisko-nas-2026', 'Projekt może być realizowany od 1 października do 15 listopada 2026 r.'] },
    ],
    docIds: ['wolontariat-blisko-nas-2026'],
    context: { programme: 'Fundusz Inicjatyw Międzynarodowego Roku Wolontariatu', edition: '2026', formId: 'maly-grant', programmeId: 'wolontariat-blisko-nas-2026' },
    notes: ['Nabór zakończony – rekord historyczny, przydatny jako przykład struktury formularza.'],
  },
]

export const getProgramme = (id: string | undefined | null) => PROGRAMMES.find((p) => p.id === id)

export const FUNDING_MODEL_LABELS: Record<FundingModel, string> = {
  itemized: 'kosztorys pozycji',
  'lump-sum': 'ryczałt',
  simplified: 'uproszczony mały grant',
  'public-task': 'zadanie publiczne (dotacja + wkład własny)',
}

export const DOC_KIND_LABELS: Record<DocKind, string> = {
  wniosek: 'Wniosek (pierwotny)',
  korekta: 'Korekta wniosku / oferty',
  aktualizacja_budzetu: 'Aktualizacja budżetu po przyznaniu dotacji',
  sprawozdanie_czesciowe: 'Sprawozdanie częściowe',
  sprawozdanie_koncowe: 'Sprawozdanie końcowe',
  rozliczenie: 'Rozliczenie finansowe',
  opis_faktury: 'Opis faktury / dokumentu księgowego',
  zalaczniki: 'Oświadczenia i załączniki',
}
