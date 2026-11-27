import type { OrgProfile, SectionId } from '@/types'

export interface SectionDef {
  id: SectionId
  number: number
  title: string
  question: string
  guidance: string
  charLimit: number
  /** Pola profilu, z których korzysta „Uzupełnij z profilu”. */
  profileFields: (keyof OrgProfile)[]
  /** Elementy, które dobra odpowiedź powinna zawierać (rubryka demonstracyjna). */
  rubric: { label: string; keywords: string[]; needsNumber?: boolean; suggestion: string }[]
}

export const SECTIONS: SectionDef[] = [
  {
    id: 'title', number: 1, title: 'Tytuł projektu',
    question: 'Podaj krótki tytuł projektu, który oddaje jego istotę.',
    guidance: 'Tytuł powinien być krótki (do ok. 100 znaków), zrozumiały i wskazywać, co i dla kogo robicie.',
    charLimit: 150, profileFields: ['projectTitle'],
    rubric: [{ label: 'Tytuł wskazuje działanie lub grupę docelową', keywords: ['dla', 'pracownia', 'warsztat', 'dzieci', 'młodzież', 'senior'], suggestion: 'Dodaj w tytule, dla kogo jest projekt lub co powstanie.' }],
  },
  {
    id: 'problem', number: 2, title: 'Diagnoza problemu',
    question: 'Jaki problem lub potrzebę społeczną rozwiązuje projekt? Skąd wiecie, że ten problem istnieje?',
    guidance: 'Opisz problem konkretnie i lokalnie. Wskaż, kogo dotyczy, i podaj źródła wiedzy (rozmowy, ankiety, obserwacje, dane gminy). Nie podawaj liczb, których nie możesz potwierdzić.',
    charLimit: 2000, profileFields: ['projectProblem', 'targetGroups'],
    rubric: [
      { label: 'Wskazano, kogo dotyczy problem', keywords: ['dzieci', 'mieszka', 'młodzież', 'senior', 'rodzin', 'osób'], suggestion: 'Napisz wprost, której grupy dotyczy problem.' },
      { label: 'Problem osadzony lokalnie', keywords: ['osiedl', 'gmin', 'dzielnic', 'wsi', 'miejscow', 'okolic'], suggestion: 'Wskaż miejsce, w którym problem występuje.' },
      { label: 'Wskazano źródło wiedzy o problemie', keywords: ['ankiet', 'rozmow', 'obserw', 'dane', 'badani', 'zgłosz', 'konsultac'], suggestion: 'Dodaj, skąd wiecie o problemie (np. rozmowy z rodzicami, obserwacje, ankieta).' },
    ],
  },
  {
    id: 'objectives', number: 3, title: 'Cele projektu',
    question: 'Jaki jest cel główny i jakie są cele szczegółowe projektu?',
    guidance: 'Cel główny powinien odpowiadać na opisany problem. Cele szczegółowe sformułuj tak, aby dało się sprawdzić ich osiągnięcie.',
    charLimit: 1500, profileFields: ['projectImpact', 'mission'],
    rubric: [
      { label: 'Wyodrębniono cel główny', keywords: ['cel główny', 'celem głównym', 'głównym celem'], suggestion: 'Zacznij od jednego zdania „Celem głównym projektu jest…”.' },
      { label: 'Wskazano cele szczegółowe', keywords: ['cele szczegółowe', 'cel szczegółowy', '1.', '- '], suggestion: 'Dodaj 2–4 cele szczegółowe w formie listy.' },
    ],
  },
  {
    id: 'target', number: 4, title: 'Grupa docelowa',
    question: 'Kto skorzysta z projektu? Jak dotrzecie do uczestników i jak ich zrekrutujecie?',
    guidance: 'Opisz odbiorców (wiek, miejsce zamieszkania, potrzeby), planowaną liczbę uczestników i sposób rekrutacji.',
    charLimit: 1500, profileFields: ['projectBeneficiaries', 'targetGroups'],
    rubric: [
      { label: 'Opisano odbiorców', keywords: ['dzieci', 'wiek', 'lat', 'mieszkańc', 'uczestni'], suggestion: 'Opisz wiek i sytuację odbiorców.' },
      { label: 'Podano planowaną liczbę uczestników', keywords: [], needsNumber: true, suggestion: 'Podaj realistyczną, planowaną liczbę uczestników.' },
      { label: 'Opisano sposób rekrutacji', keywords: ['rekrut', 'plakat', 'ogłosz', 'szkoł', 'zapis', 'informac'], suggestion: 'Napisz, jak dotrzecie do uczestników (np. plakaty, szkoła, media społecznościowe).' },
    ],
  },
  {
    id: 'activities', number: 5, title: 'Planowane działania',
    question: 'Jakie działania zrealizujecie w ramach projektu?',
    guidance: 'Wypisz działania w kolejności realizacji. Przy każdym wskaż, kto je realizuje i jak często.',
    charLimit: 3000, profileFields: ['projectActivities'],
    rubric: [
      { label: 'Działania wypunktowane i uporządkowane', keywords: ['1.', '- ', '•'], suggestion: 'Przedstaw działania jako numerowaną listę.' },
      { label: 'Określono częstotliwość lub skalę działań', keywords: ['tydz', 'miesiąc', 'raz', 'godzin', 'spotka'], suggestion: 'Dodaj częstotliwość (np. raz w tygodniu, 2 godziny).' },
    ],
  },
  {
    id: 'timeline', number: 6, title: 'Harmonogram',
    question: 'W jakim okresie i w jakiej kolejności zrealizujecie działania?',
    guidance: 'Podaj miesiące realizacji poszczególnych działań. Harmonogram musi mieścić się w okresie wskazanym w regulaminie naboru.',
    charLimit: 1500, profileFields: ['projectStart', 'projectDurationMonths'],
    rubric: [
      { label: 'Podano okres realizacji', keywords: ['miesiąc', 'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień', '20'], suggestion: 'Wskaż daty rozpoczęcia i zakończenia projektu.' },
    ],
  },
  {
    id: 'results', number: 7, title: 'Oczekiwane rezultaty',
    question: 'Jakie konkretne rezultaty osiągniecie dzięki projektowi?',
    guidance: 'Rezultaty powinny być mierzalne (liczba, zakres, termin). Odróżnij produkty (np. wyremontowany lokal) od zmiany społecznej.',
    charLimit: 1500, profileFields: ['projectImpact'],
    rubric: [
      { label: 'Rezultaty są mierzalne', keywords: [], needsNumber: true, suggestion: 'Dodaj liczby do rezultatów (np. liczba warsztatów, liczba uczestników).' },
      { label: 'Opisano zmianę społeczną', keywords: ['nauczą', 'zmian', 'umiejętn', 'wzrost', 'poprawa', 'zyska'], suggestion: 'Opisz, co zmieni się dla uczestników po projekcie.' },
    ],
  },
  {
    id: 'indicators', number: 8, title: 'Wskaźniki',
    question: 'Jakimi wskaźnikami zmierzycie osiągnięcie rezultatów i jak je zweryfikujecie?',
    guidance: 'Dla każdego wskaźnika podaj wartość docelową i źródło weryfikacji (np. lista obecności, ankieta, dokumentacja zdjęciowa).',
    charLimit: 2000, profileFields: [],
    rubric: [
      { label: 'Wskaźniki mają wartości docelowe', keywords: [], needsNumber: true, suggestion: 'Dodaj wartość docelową do każdego wskaźnika.' },
      { label: 'Podano źródła weryfikacji', keywords: ['lista obecności', 'listy obecności', 'ankiet', 'dokumentacj', 'zdjęci', 'protokoł', 'rejestr'], suggestion: 'Przy każdym wskaźniku dopisz źródło weryfikacji.' },
    ],
  },
  {
    id: 'sustainability', number: 9, title: 'Trwałość projektu',
    question: 'Co stanie się z efektami projektu po zakończeniu finansowania?',
    guidance: 'Napisz, kto i w jaki sposób będzie kontynuował działania, kto zadba o zakupiony sprzęt i lokal.',
    charLimit: 1200, profileFields: ['mission'],
    rubric: [
      { label: 'Opisano kontynuację działań', keywords: ['po zakończeniu', 'kontynu', 'nadal', 'dalej'], suggestion: 'Wyjaśnij, jak działania będą kontynuowane po zakończeniu grantu.' },
      { label: 'Wskazano, kto odpowiada za sprzęt/lokal', keywords: ['sprzęt', 'lokal', 'kiosk', 'narzędzi', 'odpowiada'], suggestion: 'Dopisz, kto będzie dbał o sprzęt i miejsce po projekcie.' },
    ],
  },
  {
    id: 'team', number: 10, title: 'Zespół i zasoby',
    question: 'Kto będzie realizował projekt i jakimi zasobami dysponujecie?',
    guidance: 'Opisz osoby zaangażowane, ich role i doświadczenie, a także zasoby własne (sprzęt, lokal, wolontariat). Podawaj tylko prawdziwe informacje.',
    charLimit: 1500, profileFields: ['members', 'volunteers', 'employees', 'equipment', 'previousProjects'],
    rubric: [
      { label: 'Opisano role w zespole', keywords: ['koordyn', 'rol', 'odpowiada', 'prowadz'], suggestion: 'Przypisz konkretne role członkom zespołu (np. koordynator, instruktor).' },
      { label: 'Wskazano zasoby własne', keywords: ['narzędzi', 'sprzęt', 'wolontari', 'lokal'], suggestion: 'Wymień zasoby, które wnosicie do projektu.' },
    ],
  },
  {
    id: 'budget', number: 11, title: 'Uzasadnienie budżetu',
    question: 'Uzasadnij planowane koszty i ich związek z działaniami.',
    guidance: 'Każda pozycja budżetu powinna wynikać z konkretnego działania. Sprawdź listę kosztów kwalifikowanych i niekwalifikowanych w regulaminie.',
    charLimit: 2000, profileFields: ['projectBudget', 'fundingNeeded', 'ownContribution', 'ownContributionDetails'],
    rubric: [
      { label: 'Podano kwoty', keywords: [], needsNumber: true, suggestion: 'Dodaj kwoty dla głównych kategorii kosztów.' },
      { label: 'Powiązano koszty z działaniami', keywords: ['remont', 'zakup', 'warsztat', 'materiał', 'narzędzi', 'działani'], suggestion: 'Przy każdej pozycji wskaż działanie, którego dotyczy.' },
    ],
  },
  {
    id: 'risks', number: 12, title: 'Ryzyka i sposoby ich ograniczania',
    question: 'Jakie ryzyka mogą utrudnić realizację projektu i jak im zapobiegniecie?',
    guidance: 'Wskaż 2–4 realne ryzyka (np. opóźnienia, niska frekwencja, pogoda) i dla każdego plan zaradczy.',
    charLimit: 1500, profileFields: [],
    rubric: [
      { label: 'Wskazano ryzyka', keywords: ['ryzyk', 'opóźni', 'frekwencj', 'pogod', 'brak'], suggestion: 'Wypisz konkretne ryzyka.' },
      { label: 'Wskazano działania zaradcze', keywords: ['zapobieg', 'ogranicz', 'plan', 'zaradcz', 'rezerw', 'w razie'], suggestion: 'Dla każdego ryzyka dodaj sposób jego ograniczenia.' },
    ],
  },
]

export const SECTION_BY_ID = Object.fromEntries(SECTIONS.map((s) => [s.id, s])) as Record<SectionId, SectionDef>
