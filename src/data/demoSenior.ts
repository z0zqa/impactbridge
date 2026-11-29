import type { BudgetLine, Opportunity, OrgProfile, ProjectContent, SectionId } from '@/types'
import { isoFromToday, monthFromToday } from '@/lib/format'
import { EMPTY_PROFILE } from './demoProfile'

/**
 * SCENARIUSZ DEMONSTRACYJNY „Srebrny Krok” – fikcyjna fundacja i fikcyjny projekt ruchu i profilaktyki zdrowia dla seniorów.
 * Nie jest to zarejestrowana organizacja: brak numerów KRS/NIP/REGON, liczby członków i doświadczenia (nie wymyślamy ich).
 * Budżet i rezultaty są wartościami ilustracyjnymi, nie wycenami ani zmierzonymi efektami.
 * Profil dobraliśmy tak, żeby prawdziwa wyszukiwarka miała dla niego aktualne nabory (np. PROO, partnerstwa Erasmus+ w edukacji dorosłych).
 */
export const SENIOR_PROFILE: OrgProfile = {
  ...EMPTY_PROFILE,
  name: 'Fundacja Srebrny Krok',
  orgType: 'fundacja',
  legalStatus: 'Fundacja – profil demonstracyjny (fikcyjny), bez numerów rejestrowych',
  city: 'Warszawa',
  voivodeship: 'mazowieckie',
  mission: 'Pomagamy osobom starszym dłużej zachować sprawność, zdrowie i kontakt z ludźmi – przez ruch, profilaktykę i spotkania w sąsiedztwie.',
  areas: ['seniorzy', 'zdrowie', 'spolecznosc'],
  targetGroups: 'Osoby starsze 65+, w tym mieszkające samotnie; ich opiekunowie',
  activities: 'Fikcyjna lokalna fundacja z warszawskiej Pragi: zajęcia ruchowe dla seniorów, spacery nordic walking, warsztaty profilaktyki zdrowia i spotkania sąsiedzkie. Zasięg: lokalny (dzielnica).',
  previousProjects: '',
  members: null, volunteers: null, employees: null, annualBudget: null,
  projectTitle: 'Srebrny Krok – ruch i profilaktyka dla seniorów z Pragi',
  projectProblem: 'Wielu starszych mieszkańców Pragi-Północ mało się rusza i rzadko wychodzi z domu. Brakuje bezpłatnych, regularnych zajęć ruchowych blisko miejsca zamieszkania, a badania profilaktyczne są odkładane. Skutkiem jest szybsza utrata sprawności i samotność.',
  projectActivities: 'Zajęcia ruchowe dla seniorów dwa razy w tygodniu; spacery nordic walking z instruktorem; konsultacje fizjoterapeuty i proste badania przesiewowe (ciśnienie, równowaga); sześć warsztatów o zdrowiu i profilaktyce; klub spacerowy prowadzony z wolontariuszami.',
  projectBeneficiaries: 'Osoby starsze 65+ z Pragi-Północ, w tym mieszkające samotnie, oraz ich opiekunowie.',
  projectImpact: 'Seniorzy regularnie ćwiczą, lepiej znają zasady profilaktyki i mają stałe miejsce spotkań. Cele ilustracyjne: 60 uczestników, 80 zajęć ruchowych, 6 warsztatów o zdrowiu, 60 konsultacji fizjoterapeuty, 1 klub spacerowy działający po projekcie.',
  projectBudget: 40000,
  fundingNeeded: 40000,
  projectLocation: 'Warszawa, Praga-Północ – sala domu kultury i park (lokalizacja przykładowa)',
  projectDurationMonths: 10,
  projectParticipants: 60,
  projectStart: '',
}

/** Budżet ilustracyjny – suma 40 000 zł (nie są to wyceny rynkowe). */
const line = (id: string, name: string, activity: string, amount: number, isEquipment = false): BudgetLine => ({
  id, name, activity, unit: 'komplet', qty: 1, unitPrice: amount, costType: 'dotacja',
  justification: 'Kwota ilustracyjna scenariusza demonstracyjnego – do potwierdzenia ofertami.', priceSource: 'wartość przykładowa (demo)', category: 'programowe', isEquipment,
})
export const SENIOR_BUDGET: BudgetLine[] = [
  line('sk-instruktorzy', 'Instruktorzy zajęć ruchowych i nordic walking', 'Zajęcia ruchowe i spacery nordic walking', 12000),
  line('sk-kijki', 'Kijki do nordic walking i drobny sprzęt do ćwiczeń', 'Zajęcia ruchowe i spacery nordic walking', 6000, true),
  line('sk-fizjo', 'Konsultacje fizjoterapeuty i badania przesiewowe', 'Konsultacje fizjoterapeuty i badania przesiewowe', 8000),
  line('sk-warsztaty', 'Warsztaty o zdrowiu i materiały', 'Sześć warsztatów o zdrowiu i profilaktyce', 5000),
  line('sk-sala', 'Wynajem sali na zajęcia', 'Zajęcia ruchowe dla seniorów', 4000),
  line('sk-koordynacja', 'Koordynacja projektu i promocja wśród seniorów', 'Koordynacja, rekrutacja uczestników i klub spacerowy', 5000),
]
export const SENIOR_TARGETS = [
  { value: '60', label: 'seniorów w zajęciach' },
  { value: '80', label: 'zajęć ruchowych' },
  { value: '6', label: 'warsztatów o zdrowiu' },
  { value: '60', label: 'konsultacji fizjoterapeuty' },
  { value: '1', label: 'klub spacerowy po projekcie' },
]

const BLOCKS: Partial<Record<SectionId, string>> = {
  title: 'Srebrny Krok – ruch i profilaktyka dla seniorów z Pragi',
  problem: SENIOR_PROFILE.projectProblem,
  objectives: 'Cel główny: poprawa sprawności i zdrowia osób starszych z Pragi-Północ przez regularny ruch, profilaktykę i wspólnotę.\nCele szczegółowe: regularna aktywność fizyczna seniorów blisko domu; większa wiedza o profilaktyce zdrowia; wczesne wychwycenie problemów z ciśnieniem i równowagą; mniej samotności dzięki stałym spotkaniom.',
  target: SENIOR_PROFILE.projectBeneficiaries,
  activities: '1. Zajęcia ruchowe dla seniorów dwa razy w tygodniu.\n2. Spacery nordic walking z instruktorem.\n3. Konsultacje fizjoterapeuty i proste badania przesiewowe (ciśnienie, równowaga).\n4. Sześć warsztatów o zdrowiu i profilaktyce.\n5. Klub spacerowy prowadzony z wolontariuszami.',
  results: 'Rezultaty (wartości docelowe – ilustracyjne, nie zmierzone):\n• 60 seniorów w zajęciach,\n• 80 zajęć ruchowych,\n• 6 warsztatów o zdrowiu,\n• 60 konsultacji fizjoterapeuty,\n• 1 klub spacerowy działający po projekcie.\nNie podajemy szacunków poprawy zdrowia – nie były mierzone.',
  indicators: 'Liczba uczestników – listy obecności (cel: 60)\nLiczba zajęć ruchowych – dziennik zajęć (cel: 80)\nLiczba warsztatów – listy obecności i program (cel: 6)\nLiczba konsultacji – rejestr konsultacji (cel: 60)\nKlub spacerowy – harmonogram spotkań po projekcie (cel: 1)',
  budget: 'Budżet ilustracyjny 40 000 zł: instruktorzy zajęć ruchowych i nordic walking 12 000 zł, kijki i drobny sprzęt 6 000 zł, konsultacje fizjoterapeuty i badania przesiewowe 8 000 zł, warsztaty o zdrowiu i materiały 5 000 zł, wynajem sali 4 000 zł, koordynacja i promocja 5 000 zł. Kwoty są przykładowe – do potwierdzenia ofertami.',
}

/** Treść projektu – przyjmuje pustą bazę treści (bez importu modułu wniosków: unika cyklu importów). */
export function seniorContent(c: ProjectContent): ProjectContent {
  for (const [id, content] of Object.entries(BLOCKS) as [SectionId, string][]) c.blocks[id] = { ...c.blocks[id], content, origin: 'profile', confirmed: false, verify: id === 'results' || id === 'budget' ? ['Wartości ilustracyjne scenariusza demonstracyjnego'] : undefined }
  return { ...c, budget: SENIOR_BUDGET.map((b) => ({ ...b })) }
}

/* Fikcyjne nabory scenariusza (widoczne tylko w przykładowym projekcie, oznaczone „Przykładowy nabór (fikcyjny)”).
 * Pokazują trzy wyniki oceny: pasuje, nie pasuje kwotą, nie pasuje obszarem. Nie są prawdziwymi naborami. */

const base = (o: Partial<Opportunity> & Pick<Opportunity, 'id' | 'name' | 'funder'>, template: Opportunity): Opportunity => ({
  ...template,
  isDemo: true,
  funderType: 'fundacja',
  status: 'otwarty',
  priorities: [], keywords: [], manualRequirements: [], sectionGuidance: {},
  requiredDocuments: [
    { id: 'statut', name: 'Statut lub odpis z KRS organizacji', mandatory: true },
    { id: 'miejsce', name: 'Porozumienie z miejscem zajęć (np. dom kultury) albo umowa najmu sali', mandatory: true },
    { id: 'budzet', name: 'Budżet projektu (wzór programu)', mandatory: true },
  ],
  applicationInstructions: ['Wniosek składa się przez generator programu (w demo – brak rzeczywistego generatora).'],
  sourceUrl: `https://example.org/demo/${o.id}`,
  sourceDocuments: [{ name: 'Regulamin (przykładowy dokument – nie istnieje)', url: `https://example.org/demo/${o.id}/regulamin` }],
  lastVerified: isoFromToday(-2),
  ...o,
})

export function seniorOpportunities(template: Opportunity): Opportunity[] {
  return [
    base({
      id: 'sk-aktywny-senior', name: 'Granty „Aktywny Senior w mieście”', funder: 'Fundacja Zdrowej Starości (fikcyjna)',
      shortDescription: 'Granty na regularne zajęcia ruchowe, profilaktykę zdrowia i przeciwdziałanie samotności osób starszych.',
      description: 'Program (fikcyjny) wspiera organizacje, które prowadzą bezpłatne zajęcia ruchowe i działania profilaktyczne dla seniorów blisko ich miejsca zamieszkania. Premiowane są działania trwałe po zakończeniu projektu i udział wolontariuszy.',
      deadline: isoFromToday(34), minGrant: 10000, maxGrant: 50000,
      eligibleApplicants: [
        { type: 'fundacja', mode: 'direct' }, { type: 'stowarzyszenie', mode: 'direct' }, { type: 'stowarzyszenie_zwykle', mode: 'direct' },
        { type: 'grupa_nieformalna', mode: 'with_partner', note: 'Wniosek składa organizacja partnerska.' }, { type: 'inna', mode: 'not_eligible' },
      ],
      geography: { scope: 'cała Polska', note: 'Projekty z całej Polski.' },
      areas: ['seniorzy', 'zdrowie', 'spolecznosc'],
      priorities: ['Regularna aktywność fizyczna osób starszych', 'Profilaktyka zdrowia', 'Przeciwdziałanie samotności i trwałość działań'],
      keywords: ['senior', 'starsz', 'ruch', 'nordic', 'profilakty', 'zdrow', 'fizjoterap', 'samotn', 'wolontari'],
      ownContribution: { required: false, minPercent: 0, allowNonFinancial: true, note: 'Wkład własny nie jest wymagany (dodatkowo punktowany wkład pracy wolontariuszy).' },
      minDurationMonths: 4, maxDurationMonths: 12, latestEnd: monthFromToday(16),
      eligibleCosts: ['Wynagrodzenia instruktorów i specjalistów', 'Sprzęt do ćwiczeń', 'Wynajem sali', 'Materiały edukacyjne', 'Koordynacja projektu (do 15%)'],
      ineligibleCosts: ['Leczenie i zakup leków', 'Koszty poniesione przed umową'],
      evaluationCriteria: [
        { id: 'ruch', name: 'Regularność i dostępność zajęć', maxPoints: 30, description: 'Czy zajęcia są regularne, bezpłatne i blisko miejsca zamieszkania seniorów.', keywords: ['tydzień', 'regularn', 'zajęcia', 'nordic'], sections: ['objectives', 'activities'] },
        { id: 'profilaktyka', name: 'Profilaktyka zdrowia', maxPoints: 25, description: 'Działania profilaktyczne i edukacja zdrowotna.', keywords: ['profilakty', 'fizjoterap', 'badani', 'warsztat'], sections: ['activities', 'target'] },
        { id: 'mierzalnosc', name: 'Mierzalne rezultaty', maxPoints: 25, description: 'Konkretne, weryfikowalne rezultaty i wskaźniki.', keywords: ['liczba', 'lista obecności', 'dziennik', 'rejestr'], sections: ['results', 'indicators'] },
        { id: 'budzet', name: 'Spójny budżet', maxPoints: 20, description: 'Koszty wynikają z działań.', keywords: ['instruktor', 'kijki', 'fizjoterap', 'sala'], sections: ['budget'] },
      ],
    }, template),
    base({
      id: 'sk-centra-zdrowia', name: 'Centra Zdrowia Senioralnego – program infrastrukturalny', funder: 'Fundusz Długowieczności (fikcyjny)',
      shortDescription: 'Duże granty na tworzenie i wyposażenie centrów aktywności dla seniorów.',
      description: 'Program (fikcyjny) finansuje remonty i wyposażenie stałych centrów aktywności senioralnej o wartości od 150 000 zł.',
      deadline: isoFromToday(52), minGrant: 150000, maxGrant: 600000,
      eligibleApplicants: [{ type: 'fundacja', mode: 'direct' }, { type: 'stowarzyszenie', mode: 'direct' }, { type: 'stowarzyszenie_zwykle', mode: 'not_eligible' }, { type: 'grupa_nieformalna', mode: 'not_eligible' }, { type: 'inna', mode: 'not_eligible' }],
      geography: { scope: 'cała Polska', note: 'Projekty z całej Polski.' },
      areas: ['seniorzy', 'zdrowie'],
      keywords: ['senior', 'centrum', 'remont', 'wyposażeni'],
      ownContribution: { required: true, minPercent: 20, allowNonFinancial: false, note: 'Wymagany wkład finansowy min. 20%.' },
      minDurationMonths: 12, maxDurationMonths: 36, latestEnd: monthFromToday(40),
      eligibleCosts: ['Remont i adaptacja pomieszczeń', 'Wyposażenie', 'Personel centrum'], ineligibleCosts: ['Zakup nieruchomości'],
      evaluationCriteria: [{ id: 'skala', name: 'Skala i trwałość centrum', maxPoints: 50, description: 'Zakres oferty i plan utrzymania.', keywords: ['centrum', 'trwał'], sections: ['results'] }, { id: 'budzet', name: 'Budżet', maxPoints: 50, description: 'Efektywność kosztowa.', keywords: ['koszt'], sections: ['budget'] }],
    }, template),
    base({
      id: 'sk-senior-w-regionie', name: 'Senior w regionie – małe granty', funder: 'Regionalny Fundusz Seniora (fikcyjny)',
      shortDescription: 'Małe granty na aktywność seniorów – tylko dla organizacji z województwa małopolskiego.',
      description: 'Program (fikcyjny) wspiera zajęcia ruchowe, kluby seniora i warsztaty w województwie małopolskim.',
      deadline: isoFromToday(21), minGrant: 5000, maxGrant: 45000,
      eligibleApplicants: [{ type: 'fundacja', mode: 'direct' }, { type: 'stowarzyszenie', mode: 'direct' }, { type: 'stowarzyszenie_zwykle', mode: 'direct' }, { type: 'grupa_nieformalna', mode: 'not_eligible' }, { type: 'inna', mode: 'not_eligible' }],
      geography: { scope: 'województwa', voivodeships: ['małopolskie'], note: 'Tylko województwo małopolskie.' },
      areas: ['seniorzy', 'zdrowie'],
      keywords: ['senior', 'ruch', 'klub', 'warsztat'],
      ownContribution: { required: false, minPercent: 0, allowNonFinancial: true, note: 'Wkład własny nie jest wymagany.' },
      minDurationMonths: 3, maxDurationMonths: 12, latestEnd: monthFromToday(16),
      eligibleCosts: ['Instruktorzy', 'Materiały', 'Wynajem sali'], ineligibleCosts: ['Zakup nieruchomości'],
      evaluationCriteria: [{ id: 'aktywnosc', name: 'Aktywizacja seniorów', maxPoints: 100, description: 'Wpływ na aktywność osób starszych.', keywords: ['senior', 'ruch'], sections: ['objectives'] }],
    }, template),
  ]
}
