// ============================================================
// ImpactBridge – model domeny
// Typy są niezależne od warstwy przechowywania (localStorage w MVP,
// docelowo Supabase), dzięki czemu łatwo podmienić backend.
// ============================================================

export type OrgType =
  | 'fundacja'
  | 'stowarzyszenie'
  | 'stowarzyszenie_zwykle'
  | 'grupa_nieformalna'
  | 'inna'

export type Voivodeship =
  | 'dolnośląskie' | 'kujawsko-pomorskie' | 'lubelskie' | 'lubuskie'
  | 'łódzkie' | 'małopolskie' | 'mazowieckie' | 'opolskie'
  | 'podkarpackie' | 'podlaskie' | 'pomorskie' | 'śląskie'
  | 'świętokrzyskie' | 'warmińsko-mazurskie' | 'wielkopolskie' | 'zachodniopomorskie'

export type Area =
  | 'edukacja'
  | 'srodowisko'
  | 'wlaczenie'
  | 'kultura'
  | 'mlodziez'
  | 'dzieci'
  | 'zdrowie'
  | 'spolecznosc'
  | 'sport'
  | 'seniorzy'
  | 'mobilnosc'

export type OwnContribution = '' | 'finansowy' | 'niefinansowy' | 'oba' | 'brak' | 'nie_wiem'

/** Profil organizacji – wypełniany raz, używany w dopasowaniu i we wnioskach. */
/** Wynik sprawdzenia w publicznych rejestrach – każde pole z listą źródeł, które je potwierdzają. */
export interface RegistryCheck {
  checkedAt: string
  sources: { source: string; url: string; status: 'ok' | 'not_found' | 'unavailable'; note?: string; unavailableReason?: string; checkedAt: string }[]
  fields: Record<string, { value: string; source: string; url: string; checkedAt: string }[]>
  conflicts: string[]
}

export interface OrgProfile {
  // Podstawowe informacje
  name: string
  orgType: OrgType | ''
  legalStatus: string
  registrationNumber: string
  city: string
  voivodeship: Voivodeship | ''
  /** Kraj (kod ISO, np. 'PT') – używany w edycji europejskiej zamiast województwa. */
  country?: string
  /** Forma prawna z konfiguracji kraju (lib/org/config.ts), np. 'de_ev', 'fr_asso'. Dawne pole orgType pozostaje kategorią ogólną. */
  legalForm?: string
  /** Identyfikatory zależne od kraju (klucz = id z konfiguracji, np. 'de_vr', 'fr_rna'). Polskie KRS/NIP/REGON zapisywane też w dawnych polach. */
  identifiers?: Record<string, string>
  /** Stan rejestracji: zarejestrowana, w trakcie rejestracji, grupa nieformalna. */
  registrationStatus?: 'registered' | 'in_registration' | 'informal'
  /** Data założenia / rejestracji (YYYY-MM-DD) – niektóre nabory wymagają minimalnego okresu działania. */
  foundedOn?: string
  /** Organizacja-patron (fiscal sponsor), przez którą aplikuje grupa nieformalna lub nowa organizacja. */
  fiscalSponsor?: { name: string; country: string; legalForm?: string; registrationId?: string }
  /** Dokumenty organizacji (metadane; pliki w lokalnym magazynie przeglądarki). */
  documents?: import('@/lib/org/documents').OrgDocument[]
  website: string
  // Dane formalne i kontaktowe – potrzebne w niemal każdym formularzu
  address: string
  nip: string
  regon: string
  email: string
  phone: string
  /** Osoby upoważnione do reprezentacji (zgodnie z rejestrem). */
  representatives: string
  /** Osoba do kontaktu w sprawie wniosku. */
  contactPerson: string
  bankAccount: string
  // Misja i działalność
  mission: string
  areas: Area[]
  targetGroups: string
  activities: string
  previousProjects: string
  // Zasoby
  members: number | null
  volunteers: number | null
  employees: number | null
  annualBudget: number | null
  equipment: string
  ownContribution: OwnContribution
  ownContributionDetails: string
  // Pomysł na projekt
  projectTitle: string
  projectProblem: string
  projectActivities: string
  projectBeneficiaries: string
  projectImpact: string
  projectBudget: number | null
  fundingNeeded: number | null
  /** Waluta budżetu projektu (ISO 4217). Domyślnie PLN w Polsce, EUR w pozostałych krajach UE; zmiana nie przelicza kwot. */
  budgetCurrency?: import('@/lib/currency/currency-config').CurrencyCode
  projectLocation: string
  projectDurationMonths: number | null
  /** Planowana liczba uczestników / odbiorców. */
  projectParticipants: number | null
  projectStart: string // YYYY-MM
  updatedAt?: string
  /** Dane potwierdzone w rejestrach publicznych (KRS, wykaz VAT, wykaz OPP). */
  registry?: RegistryCheck
}

export type ApplicantMode = 'direct' | 'with_partner' | 'not_eligible'

export type OpportunityStatus = 'otwarty' | 'planowany' | 'zamkniety'

export interface RequiredDocument {
  id: string
  name: string
  mandatory: boolean
  note?: string
}

export interface EvaluationCriterion {
  id: string
  name: string
  maxPoints: number
  description: string
  /** Słowa kluczowe używane przez demonstracyjny moduł sprawdzania (heurystyka). */
  keywords: string[]
  /** Sekcje wniosku, w których kryterium powinno zostać zaadresowane. */
  sections: SectionId[]
}

/** Dodatkowe wymogi formalne, których nie da się sprawdzić automatycznie z profilu. */
export interface ManualRequirement {
  id: string
  label: string
  mandatory: boolean
  hint: string
  /** Jeśli podano – wymóg dotyczy tylko wskazanych form prawnych. */
  appliesTo?: OrgType[]
}

export interface Opportunity {
  id: string
  /** Zawsze true w MVP – wszystkie nabory są fikcyjne. */
  isDemo: boolean
  name: string
  funder: string
  funderType: 'fundacja' | 'samorząd' | 'fundusz publiczny' | 'fundacja korporacyjna'
  shortDescription: string
  description: string
  status: OpportunityStatus
  opensAt?: string
  deadline: string // ISO date
  minGrant: number
  maxGrant: number
  eligibleApplicants: { type: OrgType; mode: ApplicantMode; note?: string }[]
  geography: { scope: 'cała Polska' | 'województwa'; voivodeships?: Voivodeship[]; note: string }
  areas: Area[]
  priorities: string[]
  /** Słowa kluczowe priorytetów do oceny dopasowania tematycznego. */
  keywords: string[]
  ownContribution: { required: boolean; minPercent: number; allowNonFinancial: boolean; note: string }
  minDurationMonths: number
  maxDurationMonths: number
  /** Najpóźniejszy termin zakończenia realizacji projektu. */
  latestEnd: string // YYYY-MM
  eligibleCosts: string[]
  ineligibleCosts: string[]
  requiredDocuments: RequiredDocument[]
  manualRequirements: ManualRequirement[]
  evaluationCriteria: EvaluationCriterion[]
  applicationInstructions: string[]
  sectionGuidance: Partial<Record<SectionId, string>>
  /** Szablon formularza wniosku używany przez grantodawcę. */
  formId: string
  sourceUrl: string
  sourceDocuments: { name: string; url: string }[]
  lastVerified: string // ISO date
  /** Rekord programu z bazy wiedzy, z którego zbudowano nabór (zamiast danych demonstracyjnych). */
  programmeId?: string
  /** Pola, których nie ma w dokumentach bazy wiedzy – dopasowanie oznacza je „do weryfikacji”. */
  unknown?: ('kwota' | 'termin' | 'czas' | 'geografia' | 'wnioskodawcy' | 'tematyka')[]
  /** Waluta kwot (domyślnie PLN). */
  currency?: 'PLN' | 'EUR'
  /** Nabór znaleziony na żywo (id w bazie naborów serwera). */
  liveId?: string
  /** Szablon odczytany z oficjalnego formularza naboru (null = brak potwierdzonego formularza). */
  liveFormId?: string | null
}

// ---------- Dopasowanie ----------

export type CheckStatus = 'spelnione' | 'do_weryfikacji' | 'niespelnione'

export interface EligibilityCheck {
  id: string
  label: string
  status: CheckStatus
  mandatory: boolean
  detail: string
  source: 'profil' | 'regulamin' | 'profil + regulamin'
}

export interface ScoreComponent {
  id: 'tematyka' | 'status_prawny' | 'geografia' | 'kwota' | 'harmonogram'
  label: string
  points: number
  max: number
  explanation: string
}

export interface MatchResult {
  opportunityId: string
  score: number
  components: ScoreComponent[]
  relevanceReasons: string[]
  checks: EligibilityCheck[]
  eligibility: 'wstepnie_ok' | 'do_weryfikacji' | 'niespelnione'
  informalGroup: { mode: ApplicantMode | 'nie_dotyczy'; text: string }
  nextSteps: string[]
}

// ---------- Wnioski ----------

/** Bloki treści projektu: 12 podstawowych + dodatkowe, wymagane tylko przez niektóre formularze. */
export type SectionId =
  | 'summary'
  | 'volunteering'
  | 'community'
  | 'partners'
  | 'management'
  | 'communication'
  | 'equality'
  | 'accessibility'
  | 'environment'
  | 'sdg'
  | 'otherFunding'
  | 'title'
  | 'problem'
  | 'objectives'
  | 'target'
  | 'activities'
  | 'timeline'
  | 'results'
  | 'indicators'
  | 'sustainability'
  | 'team'
  | 'budget'
  | 'risks'

export type ContentOrigin = 'empty' | 'profile' | 'ai' | 'user'

export interface FeedbackItem {
  status: 'ok' | 'popraw' | 'brak' | 'weryfikacja'
  label: string
  explanation: string
  suggestion?: string
  /** Źródło dobrej praktyki (poradnik, strona), jeśli uwaga z niej wynika. */
  source?: string
}

export interface SectionState {
  content: string
  origin: ContentOrigin
  /** Użytkownik potwierdził, że treść jest zgodna z prawdą (wymagane dla propozycji AI). */
  confirmed: boolean
  feedback?: { kind: 'wymagania' | 'braki'; items: FeedbackItem[]; at: string }
  /** Informacje, których zabrakło przy przygotowaniu propozycji (pytania – nie znaczniki w tekście). */
  missing?: MissingItem[]
  /** Elementy do potwierdzenia (np. dane liczbowe, zgoda partnera). */
  verify?: string[]
  updatedAt?: string
}

export interface MissingItem {
  key: string
  question: string
  /** Podpowiedź (np. przykłady z szablonu). */
  hint?: string
  /** true = odpowiedź zastępuje całe zdanie (pytanie typu „dokończ zdanie”). */
  sentence?: boolean
}

export type AttachmentStatus = 'gotowy' | 'brak' | 'nie_dotyczy'

export interface ApplicationDraft {
  id: string
  opportunityId: string
  title: string
  createdAt: string
  updatedAt: string
  /**
   * Od wersji z szablonami formularzy treść projektu jest wspólna dla wszystkich wniosków (ProjectContent).
   * To pole jest wypełniane widokiem wspólnej treści w chwili użycia (patrz withContent) – nie edytuj go bezpośrednio.
   */
  sections: Record<SectionId, SectionState>
  attachments: Record<string, AttachmentStatus>
  /** Notatka o partnerze, jeśli nabór wymaga organizacji partnerskiej. */
  partnerNote: string
  /** Szablon formularza, w którym przygotowywany jest wniosek. */
  formId?: string
  /** Wartości pól formularza (gdy pole edytowano ręcznie lub wymaga decyzji użytkownika). */
  fields?: Record<string, FieldState>
  /** Data ostatniego uruchomienia kontroli jakości. */
  reviewedAt?: string
  /** Lista kontrolna przed złożeniem (id praktyki → odhaczone). */
  checklist?: Record<string, boolean>
  /** Rodzaj dokumentu: wniosek, korekta, sprawozdanie, rozliczenie… (domyślnie wniosek). */
  docKind?: import('@/knowledge/programmes').DocKind
  /** Formularz przewidziany dla tego dokumentu (null = brak potwierdzonego formularza). */
  expectedFormId?: string | null
  /** Świadomy wybór szablonu alternatywnego przez użytkownika. */
  altFormAck?: { formId: string; at: string }
  /** Wzór formularza wgrany przez użytkownika (Word/PDF), odczytany i zatwierdzony w podglądzie. */
  uploadedForm?: UploadedForm
  /** Wniosek, do którego odnosi się korekta / sprawozdanie. */
  parentId?: string
  /** Zatwierdzony plan z wniosku – punkt odniesienia dla sprawozdania i korekty (kopia z chwili utworzenia). */
  planSnapshot?: PlanSnapshot
  /** Dane sprawozdania: plan vs wykonanie (wartości faktyczne wpisuje wyłącznie użytkownik). */
  report?: ReportData
  /** Przyznana kwota i scenariusze dostosowania budżetu. */
  award?: AwardState
  /** Opisy dokumentów księgowych. */
  invoices?: InvoiceDraft[]
  /** Załączniki: status i powiązane pliki. */
  attachmentItems?: Record<string, AttachmentItem>
  /** Wersja rekordu naboru na żywo, na której oparto wniosek. */
  liveVersion?: number
}

export interface PlanSnapshot {
  takenAt: string
  sourceApplicationId: string
  sourceTitle: string
  blocks: Partial<Record<SectionId, string>>
  budget: BudgetLine[]
  fundingRequested: number | null
}

export interface ReportResultRow {
  id: string
  name: string
  /** Z planu – tylko do odczytu. */
  baseline: string
  target: string
  /** Wpisuje użytkownik – nigdy nie kopiujemy wartości planowanych. */
  actual: string
  method: string
  evidence: string
  deviation: string
}

export interface ReportActivityRow {
  id: string
  name: string
  status: '' | 'zrealizowane' | 'czesciowo' | 'niezrealizowane'
  description: string
  deviation: string
}

export interface ReportData {
  period: string
  results: ReportResultRow[]
  activities: ReportActivityRow[]
}

export interface AwardState {
  awarded: number | null
  /** Wersja robocza budżetu po korekcie – stosowana dopiero po zatwierdzeniu. */
  revision: BudgetLine[] | null
  /** Budżet sprzed korekty (zachowany po zatwierdzeniu). */
  originalBudget: BudgetLine[] | null
  appliedAt?: string
  scenario?: 'scale' | 'own' | 'remove' | 'mixed' | ''
  notes?: string
}

export interface InvoiceDraft {
  id: string
  budgetLineId: string
  number: string
  date: string
  seller: string
  grossAmount: number | null
  grantAmount: number | null
  otherAmount: number | null
  agreementNo: string
  activity: string
  confirmations: { delivered: boolean; paid: boolean; paidDate: string; checkedMerit: boolean; checkedFormal: boolean; eligible: boolean }
}

export type AttachmentState = 'wymagany' | 'opcjonalny' | 'dodany' | 'brak' | 'wymaga_aktualizacji' | 'nie_dotyczy'

export interface AttachmentItem {
  status: AttachmentState
  /** Identyfikatory plików w lokalnym magazynie (IndexedDB). */
  fileIds: string[]
  note?: string
}

export type SectionStatus = 'gotowe' | 'wymaga_uzupelnienia' | 'wymaga_weryfikacji'

// ---------- Wspólna baza treści projektu ----------

export type CostType = 'dotacja' | 'wklad_finansowy' | 'wklad_osobowy' | 'wklad_rzeczowy' | 'inne_zrodla'

/** Pozycja budżetu w postaci strukturalnej – formularze prezentują ją w różnych układach. */
export interface BudgetLine {
  id: string
  name: string
  activity: string
  unit: string
  qty: number | null
  unitPrice: number | null
  costType: CostType
  justification: string
  priceSource: string
  /** Kategoria kosztu wymagana przez część formularzy. */
  category?: 'programowe' | 'administracyjne' | 'pozostale'
  /** Sprzęt lub wyposażenie – niektóre nabory limitują jego udział. */
  isEquipment?: boolean
  /** Faktycznie poniesiony wydatek – do sprawozdania. */
  actual?: number | null
}

/** Treść projektu wspólna dla wszystkich wniosków – wypełniana raz, wykorzystywana w wielu formularzach. */
export interface ProjectContent {
  blocks: Record<SectionId, SectionState>
  budget: BudgetLine[]
  /** Bank odpowiedzi na brakujące informacje (klucz = identyfikator pytania). */
  answers?: Record<string, AnswerEntry>
  updatedAt?: string
}

/** Stan pola formularza. „auto” = treść składana na bieżąco z bazy treści. */
export interface FieldState {
  mode: 'auto' | 'edited'
  content?: string
  choice?: string
  checked?: boolean
  /** Użytkownik zatwierdził treść pola (sygnatura treści w chwili zatwierdzenia). */
  approvedHash?: string
  approvedAt?: string
  /** Pole nie dotyczy tego projektu (decyzja użytkownika). */
  notApplicable?: boolean
  /** Brakujące informacje zgłoszone przy przygotowaniu propozycji dla tego pola. */
  missing?: MissingItem[]
}

/** Struktura wgranego wzoru formularza – sekcje i pola zatwierdzone przez użytkownika. */
export interface UploadedForm {
  form_title: string
  language: 'pl' | 'en'
  source_title: string
  read_at: string
  method: 'ai' | 'reguly'
  sections: { title: string; fields: { label: string; instruction: string | null; type: 'short' | 'long' | 'amount' | 'dates' | 'choice' | 'consent' | 'budget' | 'manual'; char_limit: number | null; required: boolean; quote: string }[] }[]
}

/** Odpowiedź na brakujące pytanie – zapisana raz, używana we wszystkich formularzach. */
export interface AnswerEntry {
  question: string
  answer: string
  updatedAt: string
}
