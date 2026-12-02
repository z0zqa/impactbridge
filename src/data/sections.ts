import { tr } from '@/lib/edition'
import type { OrgProfile, SectionId } from '@/types'

export interface SectionDef {
  id: SectionId
  number: number
  /** core – 12 podstawowych bloków; extra – bloki wymagane tylko przez niektóre formularze. */
  group: 'core' | 'extra'
  title: string
  question: string
  guidance: string
  charLimit: number
  /** Pola profilu, z których korzysta „Uzupełnij z profilu”. */
  profileFields: (keyof OrgProfile)[]
  /** Elementy, które dobra odpowiedź powinna zawierać (rubryka demonstracyjna). */
  rubric: { label: string; keywords: string[]; needsNumber?: boolean; suggestion: string }[]
}

export const CORE_SECTIONS: SectionDef[] = [
  {
    id: 'title', number: 1, group: 'core', title: 'Tytuł projektu',
    question: 'Podaj krótki tytuł projektu, który oddaje jego istotę.',
    guidance: 'Tytuł powinien być krótki (do ok. 100 znaków), zrozumiały i wskazywać, co i dla kogo robicie.',
    charLimit: 150, profileFields: ['projectTitle'],
    rubric: [{ label: 'Tytuł wskazuje działanie lub grupę docelową', keywords: ['dla', 'pracownia', 'warsztat', 'dzieci', 'młodzież', 'senior'], suggestion: 'Dodaj w tytule, dla kogo jest projekt lub co powstanie.' }],
  },
  {
    id: 'problem', number: 2, group: 'core', title: 'Diagnoza problemu',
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
    id: 'objectives', number: 3, group: 'core', title: 'Cele projektu',
    question: 'Jaki jest cel główny i jakie są cele szczegółowe projektu?',
    guidance: 'Cel główny powinien odpowiadać na opisany problem. Cele szczegółowe sformułuj tak, aby dało się sprawdzić ich osiągnięcie.',
    charLimit: 1500, profileFields: ['projectImpact', 'mission'],
    rubric: [
      { label: 'Wyodrębniono cel główny', keywords: ['cel główny', 'celem głównym', 'głównym celem'], suggestion: 'Zacznij od jednego zdania „Celem głównym projektu jest…”.' },
      { label: 'Wskazano cele szczegółowe', keywords: ['cele szczegółowe', 'cel szczegółowy', '1.', '- '], suggestion: 'Dodaj 2–4 cele szczegółowe w formie listy.' },
    ],
  },
  {
    id: 'target', number: 4, group: 'core', title: 'Grupa docelowa',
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
    id: 'activities', number: 5, group: 'core', title: 'Planowane działania',
    question: 'Jakie działania zrealizujecie w ramach projektu?',
    guidance: 'Wypisz działania w kolejności realizacji. Przy każdym wskaż, kto je realizuje i jak często.',
    charLimit: 3000, profileFields: ['projectActivities'],
    rubric: [
      { label: 'Działania wypunktowane i uporządkowane', keywords: ['1.', '- ', '•'], suggestion: 'Przedstaw działania jako numerowaną listę.' },
      { label: 'Określono częstotliwość lub skalę działań', keywords: ['tydz', 'miesiąc', 'raz', 'godzin', 'spotka'], suggestion: 'Dodaj częstotliwość (np. raz w tygodniu, 2 godziny).' },
    ],
  },
  {
    id: 'timeline', number: 6, group: 'core', title: 'Harmonogram',
    question: 'W jakim okresie i w jakiej kolejności zrealizujecie działania?',
    guidance: 'Podaj miesiące realizacji poszczególnych działań. Harmonogram musi mieścić się w okresie wskazanym w regulaminie naboru.',
    charLimit: 1500, profileFields: ['projectStart', 'projectDurationMonths'],
    rubric: [
      { label: 'Podano okres realizacji', keywords: ['miesiąc', 'styczeń', 'luty', 'marzec', 'kwiecień', 'maj', 'czerwiec', 'lipiec', 'sierpień', 'wrzesień', 'październik', 'listopad', 'grudzień', '20'], suggestion: 'Wskaż daty rozpoczęcia i zakończenia projektu.' },
    ],
  },
  {
    id: 'results', number: 7, group: 'core', title: 'Oczekiwane rezultaty',
    question: 'Jakie konkretne rezultaty osiągniecie dzięki projektowi?',
    guidance: 'Rezultaty powinny być mierzalne (liczba, zakres, termin). Odróżnij produkty (np. wyremontowany lokal) od zmiany społecznej.',
    charLimit: 1500, profileFields: ['projectImpact'],
    rubric: [
      { label: 'Rezultaty są mierzalne', keywords: [], needsNumber: true, suggestion: 'Dodaj liczby do rezultatów (np. liczba warsztatów, liczba uczestników).' },
      { label: 'Opisano zmianę społeczną', keywords: ['nauczą', 'zmian', 'umiejętn', 'wzrost', 'poprawa', 'zyska'], suggestion: 'Opisz, co zmieni się dla uczestników po projekcie.' },
    ],
  },
  {
    id: 'indicators', number: 8, group: 'core', title: 'Wskaźniki',
    question: 'Jakimi wskaźnikami zmierzycie osiągnięcie rezultatów i jak je zweryfikujecie?',
    guidance: 'Dla każdego wskaźnika podaj wartość docelową i źródło weryfikacji (np. lista obecności, ankieta, dokumentacja zdjęciowa).',
    charLimit: 2000, profileFields: [],
    rubric: [
      { label: 'Wskaźniki mają wartości docelowe', keywords: [], needsNumber: true, suggestion: 'Dodaj wartość docelową do każdego wskaźnika.' },
      { label: 'Podano źródła weryfikacji', keywords: ['lista obecności', 'listy obecności', 'ankiet', 'dokumentacj', 'zdjęci', 'protokoł', 'rejestr'], suggestion: 'Przy każdym wskaźniku dopisz źródło weryfikacji.' },
    ],
  },
  {
    id: 'sustainability', number: 9, group: 'core', title: 'Trwałość projektu',
    question: 'Co stanie się z efektami projektu po zakończeniu finansowania?',
    guidance: 'Napisz, kto i w jaki sposób będzie kontynuował działania, kto zadba o zakupiony sprzęt i lokal.',
    charLimit: 1200, profileFields: ['mission'],
    rubric: [
      { label: 'Opisano kontynuację działań', keywords: ['po zakończeniu', 'kontynu', 'nadal', 'dalej'], suggestion: 'Wyjaśnij, jak działania będą kontynuowane po zakończeniu grantu.' },
      { label: 'Wskazano, kto odpowiada za sprzęt/lokal', keywords: ['sprzęt', 'lokal', 'kiosk', 'narzędzi', 'odpowiada'], suggestion: 'Dopisz, kto będzie dbał o sprzęt i miejsce po projekcie.' },
    ],
  },
  {
    id: 'team', number: 10, group: 'core', title: 'Zespół i zasoby',
    question: 'Kto będzie realizował projekt i jakimi zasobami dysponujecie?',
    guidance: 'Opisz osoby zaangażowane, ich role i doświadczenie, a także zasoby własne (sprzęt, lokal, wolontariat). Podawaj tylko prawdziwe informacje.',
    charLimit: 1500, profileFields: ['members', 'volunteers', 'employees', 'equipment', 'previousProjects'],
    rubric: [
      { label: 'Opisano role w zespole', keywords: ['koordyn', 'rol', 'odpowiada', 'prowadz'], suggestion: 'Przypisz konkretne role członkom zespołu (np. koordynator, instruktor).' },
      { label: 'Wskazano zasoby własne', keywords: ['narzędzi', 'sprzęt', 'wolontari', 'lokal'], suggestion: 'Wymień zasoby, które wnosicie do projektu.' },
    ],
  },
  {
    id: 'budget', number: 11, group: 'core', title: 'Uzasadnienie budżetu',
    question: 'Uzasadnij planowane koszty i ich związek z działaniami.',
    guidance: 'Każda pozycja budżetu powinna wynikać z konkretnego działania. Sprawdź listę kosztów kwalifikowanych i niekwalifikowanych w regulaminie.',
    charLimit: 2000, profileFields: ['projectBudget', 'fundingNeeded', 'ownContribution', 'ownContributionDetails'],
    rubric: [
      { label: 'Podano kwoty', keywords: [], needsNumber: true, suggestion: 'Dodaj kwoty dla głównych kategorii kosztów.' },
      { label: 'Powiązano koszty z działaniami', keywords: ['remont', 'zakup', 'warsztat', 'materiał', 'narzędzi', 'działani'], suggestion: 'Przy każdej pozycji wskaż działanie, którego dotyczy.' },
    ],
  },
  {
    id: 'risks', number: 12, group: 'core', title: 'Ryzyka i sposoby ich ograniczania',
    question: 'Jakie ryzyka mogą utrudnić realizację projektu i jak im zapobiegniecie?',
    guidance: 'Wskaż 2–4 realne ryzyka (np. opóźnienia, niska frekwencja, pogoda) i dla każdego plan zaradczy.',
    charLimit: 1500, profileFields: [],
    rubric: [
      { label: 'Wskazano ryzyka', keywords: ['ryzyk', 'opóźni', 'frekwencj', 'pogod', 'brak'], suggestion: 'Wypisz konkretne ryzyka.' },
      { label: 'Wskazano działania zaradcze', keywords: ['zapobieg', 'ogranicz', 'plan', 'zaradcz', 'rezerw', 'w razie'], suggestion: 'Dla każdego ryzyka dodaj sposób jego ograniczenia.' },
    ],
  },
]

export const EXTRA_SECTIONS: SectionDef[] = [
  {
    id: 'summary', number: 13, group: 'extra', title: 'Streszczenie projektu',
    question: 'Opisz projekt w kilku zdaniach: co, dla kogo, gdzie, jakimi działaniami i jaką zmianę przyniesie.',
    guidance: 'Streszczenie pojawia się w wielu formularzach jako „opis projektu”. Pisz prosto i konkretnie – osoba z zewnątrz ma zrozumieć pomysł po jednym czytaniu.',
    charLimit: 2000, profileFields: ['projectTitle', 'projectProblem', 'projectActivities', 'projectBeneficiaries', 'projectLocation'],
    rubric: [{ label: 'Wskazano miejsce realizacji', keywords: ['osiedl', 'gmin', 'w ', 'miejscow'], suggestion: 'Dodaj, gdzie odbędzie się projekt.' }],
  },
  {
    id: 'volunteering', number: 14, group: 'extra', title: 'Zaangażowanie wolontariuszy',
    question: 'Co będą robić wolontariusze, jak ich zaprosicie, przygotujecie i wesprzecie?',
    guidance: 'Opisz realne role wolontariuszy (nie tylko drobną pomoc), sposób rekrutacji, przygotowanie, wsparcie i formalności (porozumienia, ubezpieczenie).',
    charLimit: 1500, profileFields: ['volunteers'],
    rubric: [{ label: 'Opisano role wolontariuszy', keywords: ['wolontari'], suggestion: 'Napisz, co konkretnie będą robić wolontariusze.' }],
  },
  {
    id: 'community', number: 14, group: 'extra', title: 'Zaangażowanie społeczności lokalnej',
    question: 'Jak zaangażujecie mieszkańców w przygotowanie i realizację projektu?',
    guidance: 'Opisz realny udział mieszkańców i wolontariuszy – w planowaniu, realizacji i utrzymaniu efektów.',
    charLimit: 1500, profileFields: ['volunteers', 'members'],
    rubric: [{ label: 'Opisano formy udziału mieszkańców', keywords: ['mieszkań', 'wolontari', 'sąsiad', 'rodzic'], suggestion: 'Napisz, w jaki sposób mieszkańcy będą uczestniczyć.' }],
  },
  {
    id: 'partners', number: 15, group: 'extra', title: 'Partnerstwo',
    question: 'Z kim realizujecie projekt i jaka jest rola każdego partnera?',
    guidance: 'Wpisz tylko partnerów, którzy faktycznie zgodzili się współpracować. Przy każdym podaj rolę na kolejnych etapach projektu.',
    charLimit: 2000, profileFields: [],
    rubric: [{ label: 'Opisano rolę partnera', keywords: ['rol', 'odpowiada', 'zapewni', 'udostępni'], suggestion: 'Dopisz, za co odpowiada partner.' }],
  },
  {
    id: 'management', number: 16, group: 'extra', title: 'Zarządzanie projektem',
    question: 'Kto zarządza projektem, jak podejmujecie decyzje i jak monitorujecie postępy?',
    guidance: 'Opisz koordynację, podział obowiązków, monitorowanie działań, wskaźników i budżetu oraz sposób rozliczenia.',
    charLimit: 1500, profileFields: [],
    rubric: [{ label: 'Opisano monitorowanie', keywords: ['monitor', 'spotkan', 'harmonogram', 'kontrol'], suggestion: 'Dodaj, jak będziecie sprawdzać postępy.' }],
  },
  {
    id: 'communication', number: 17, group: 'extra', title: 'Komunikacja i promocja',
    question: 'Jak będziecie informować o projekcie i jego rezultatach?',
    guidance: 'Wskaż kanały, odbiorców komunikacji i sposób oznaczania źródła finansowania.',
    charLimit: 1500, profileFields: ['website'],
    rubric: [{ label: 'Wskazano kanały komunikacji', keywords: ['media', 'plakat', 'strona', 'facebook', 'ulotk'], suggestion: 'Wymień konkretne kanały.' }],
  },
  {
    id: 'equality', number: 18, group: 'extra', title: 'Równość szans i niedyskryminacja',
    question: 'Jak projekt zapewnia równy dostęp i przeciwdziała dyskryminacji (w tym ze względu na płeć)?',
    guidance: 'Wymagane m.in. we wnioskach z funduszy UE. Opisz konkretne rozwiązania w rekrutacji i realizacji – nie ogólne deklaracje.',
    charLimit: 2000, profileFields: [],
    rubric: [{ label: 'Opisano konkretne rozwiązania', keywords: ['rekrut', 'równ', 'dostęp', 'płeć', 'dziewcz'], suggestion: 'Dodaj konkretne rozwiązania, np. w rekrutacji.' }],
  },
  {
    id: 'accessibility', number: 19, group: 'extra', title: 'Dostępność dla osób ze szczególnymi potrzebami',
    question: 'Jak zapewnicie dostępność architektoniczną, cyfrową i informacyjną?',
    guidance: 'Opisz, czy miejsce i materiały są dostępne, a jeśli nie – jakie usprawnienia zapewnicie.',
    charLimit: 1500, profileFields: ['projectLocation'],
    rubric: [{ label: 'Odniesiono się do dostępności miejsca', keywords: ['dostęp', 'próg', 'architekton', 'wejści'], suggestion: 'Napisz, czy miejsce jest dostępne.' }],
  },
  {
    id: 'environment', number: 20, group: 'extra', title: 'Zrównoważony rozwój i środowisko',
    question: 'Jak projekt uwzględnia ochronę środowiska i zrównoważony rozwój?',
    guidance: 'Opisz realne praktyki: ograniczanie odpadów, naprawa zamiast wyrzucania, transport, materiały.',
    charLimit: 1500, profileFields: ['areas'],
    rubric: [{ label: 'Wskazano konkretne praktyki', keywords: ['napraw', 'odpad', 'rower', 'recykl', 'ponown'], suggestion: 'Wymień konkretne praktyki.' }],
  },
  {
    id: 'sdg', number: 21, group: 'extra', title: 'Cele zrównoważonego rozwoju (Agenda 2030)',
    question: 'Na które cele Agendy 2030 odpowiada projekt i w jaki sposób?',
    guidance: 'Wskaż tylko cele, z którymi projekt ma realny związek, i krótko uzasadnij każdy.',
    charLimit: 2000, profileFields: ['areas'],
    rubric: [{ label: 'Wskazano konkretne cele', keywords: ['cel '], suggestion: 'Wymień numery celów i uzasadnij.' }],
  },
  {
    id: 'otherFunding', number: 22, group: 'extra', title: 'Inne źródła finansowania i wkład własny',
    question: 'Jakie inne źródła sfinansują projekt i jaki jest ich udział?',
    guidance: 'Podaj wkład własny (finansowy i niefinansowy) oraz inne źródła z kwotą lub udziałem procentowym.',
    charLimit: 1000, profileFields: ['projectBudget', 'fundingNeeded', 'ownContribution', 'ownContributionDetails'],
    rubric: [{ label: 'Podano udział lub kwotę', keywords: [], needsNumber: true, suggestion: 'Podaj kwoty lub udział procentowy.' }],
  },
]

/** Angielskie nazwy, pytania i wskazówki bloków – wybierane przez getter zależnie od języka interfejsu. */
const SECTION_EN: Record<SectionId, [string, string, string]> = {
  "title": [
    "Project title",
    "Give a short project title that captures its essence.",
    "The title should be short (up to about 100 characters), clear and say what you do and for whom."
  ],
  "problem": [
    "Problem analysis",
    "What social problem or need does the project address? How do you know the problem exists?",
    "Describe the problem concretely and locally. Say who it affects and give your sources (conversations, surveys, observation, municipal data). Do not give numbers you cannot confirm."
  ],
  "objectives": [
    "Project objectives",
    "What is the main objective and what are the specific objectives?",
    "The main objective should respond to the problem described. Phrase specific objectives so that their achievement can be checked."
  ],
  "target": [
    "Target group",
    "Who will benefit from the project? How will you reach and recruit participants?",
    "Describe the beneficiaries (age, where they live, needs), the planned number of participants and how you will recruit them."
  ],
  "activities": [
    "Planned activities",
    "What activities will you carry out in the project?",
    "List activities in the order they will happen. For each, say who delivers it and how often."
  ],
  "timeline": [
    "Timeline",
    "When and in what order will you carry out the activities?",
    "Give the months for each activity. The timeline must fit within the period set by the call rules."
  ],
  "results": [
    "Expected results",
    "What concrete results will the project achieve?",
    "Results should be measurable (number, scope, date). Distinguish outputs (e.g. a renovated room) from social change."
  ],
  "indicators": [
    "Indicators",
    "Which indicators will measure the results and how will you verify them?",
    "For each indicator give a target value and a means of verification (e.g. attendance list, survey, photo documentation)."
  ],
  "sustainability": [
    "Sustainability",
    "What will happen to the project’s results after the funding ends?",
    "Explain who will continue the activities and how, and who will look after equipment and premises."
  ],
  "team": [
    "Team and resources",
    "Who will deliver the project and what resources do you have?",
    "Describe the people involved, their roles and experience, and your own resources (equipment, premises, volunteers). Give true information only."
  ],
  "budget": [
    "Budget justification",
    "Justify the planned costs and how they relate to activities.",
    "Every budget line should follow from a specific activity. Check the eligible and ineligible costs in the call rules."
  ],
  "risks": [
    "Risks and mitigation",
    "What risks could hinder the project and how will you prevent them?",
    "Name 2–4 real risks (e.g. delays, low attendance, weather) and a mitigation plan for each."
  ],
  "summary": [
    "Project summary",
    "Describe the project in a few sentences: what, for whom, where, through which activities and what change it will bring.",
    "Many forms use the summary as the “project description”. Write simply and concretely – an outsider should understand the idea after one reading."
  ],
  "volunteering": [
    "Volunteer involvement",
    "What will volunteers do, and how will you recruit, prepare and support them?",
    "Describe real volunteer roles (not just small tasks), recruitment, preparation, support and formalities (agreements, insurance)."
  ],
  "community": [
    "Community involvement",
    "How will you involve local residents in preparing and delivering the project?",
    "Describe the real involvement of residents and volunteers – in planning, delivery and sustaining results."
  ],
  "partners": [
    "Partnership",
    "Who are you working with and what is each partner’s role?",
    "List only partners who have actually agreed to cooperate. For each, give their role at each stage of the project."
  ],
  "management": [
    "Project management",
    "Who manages the project, how are decisions made and how do you monitor progress?",
    "Describe coordination, division of tasks, monitoring of activities, indicators and budget, and how you will report."
  ],
  "communication": [
    "Communication and promotion",
    "How will you inform people about the project and its results?",
    "Name the channels, the audiences and how you will acknowledge the funding source."
  ],
  "equality": [
    "Equal opportunities and non-discrimination",
    "How does the project ensure equal access and prevent discrimination (including on grounds of gender)?",
    "Required e.g. in applications for EU funds. Describe concrete measures in recruitment and delivery – not general statements."
  ],
  "accessibility": [
    "Accessibility for people with special needs",
    "How will you ensure physical, digital and information accessibility?",
    "Describe whether the venue and materials are accessible and, if not, what adjustments you will provide."
  ],
  "environment": [
    "Sustainability and the environment",
    "How does the project take environmental protection and sustainable development into account?",
    "Describe real practices: reducing waste, repairing instead of discarding, transport, materials."
  ],
  "sdg": [
    "Sustainable Development Goals (Agenda 2030)",
    "Which Agenda 2030 goals does the project address, and how?",
    "Name only goals the project is really linked to and briefly justify each."
  ],
  "otherFunding": [
    "Other funding and own contribution",
    "What other sources will fund the project and what is their share?",
    "Give your own contribution (financial and in-kind) and other sources with an amount or percentage."
  ]
}

for (const sec of [...CORE_SECTIONS, ...EXTRA_SECTIONS]) {
  const en = SECTION_EN[sec.id]
  if (!en) continue
  const pl = { title: sec.title, question: sec.question, guidance: sec.guidance }
  ;(['title', 'question', 'guidance'] as const).forEach((k, i) => Object.defineProperty(sec, k, { get: () => tr(pl[k], en[i]), enumerable: true, configurable: true }))
}

export const SECTIONS: SectionDef[] = [...CORE_SECTIONS, ...EXTRA_SECTIONS]

export const SECTION_BY_ID = Object.fromEntries(SECTIONS.map((s) => [s.id, s])) as Record<SectionId, SectionDef>
