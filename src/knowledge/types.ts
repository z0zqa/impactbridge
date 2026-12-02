import { bilingual, tr } from '@/lib/edition'
/** Kategorie dokumentów bazy wiedzy (14). */
export type DocCategory =
  | 'regulamin'              // regulamin naboru / zasady konkursu
  | 'przewodnik_programu'    // przewodnik programu (np. Erasmus+ Programme Guide)
  | 'poradnik'               // poradnik / podręcznik wnioskodawcy
  | 'formularz'              // wzór formularza wniosku
  | 'instrukcja'             // instrukcja wypełniania
  | 'ustawa'                 // akt prawny – ustawa
  | 'rozporzadzenie'         // akt prawny – rozporządzenie / urzędowe wzory
  | 'decyzja_ocena'          // decyzja o dofinansowaniu, wyniki, karty oceny
  | 'przyklad_dofinansowany' // przykład wniosku, który otrzymał finansowanie
  | 'przyklad_wypelnienia'   // przykładowo wypełniony formularz
  | 'sprawozdanie'           // wzór sprawozdania
  | 'korekta_aktualizacja'   // korekta oferty, aktualizacja kalkulacji
  | 'rozliczenie_finansowe'  // opis faktury, zasady rozliczeń
  | 'material_informacyjny'  // prezentacja, webinar, FAQ

/** Hierarchia wiarygodności: 1 – wiążące oficjalne, 2 – oficjalne wyjaśniające, 3 – przykłady praktyczne, 4 – pomocnicze. */
export type ReliabilityLevel = 1 | 2 | 3 | 4

export type Validity = 'aktualny' | 'historyczny' | 'do_sprawdzenia'

export interface KbDocument {
  id: string
  title: string
  institution: string | null
  programme: string | null
  edition: string | null
  action: string | null
  sector: string | null
  country: string | null
  category: DocCategory
  language: string
  publicationDate: string | null
  applicablePeriod: string | null
  version: string | null
  officialStatus: string | null
  level: ReliabilityLevel
  sourceUrl: string | null
  validity: Validity
  relatedForms: string[]
  relatedProgrammes: string[]
  containsPersonalData: boolean
  notes: string | null
  originalFile: string
  format: string
  pages: number | null
  chunks: number
  chars: number
}

export interface KbChunk {
  id: string
  /** Numer strony w PDF; null dla dokumentów bez podziału na strony (.doc/.docx). */
  page: number | null
  section: string | null
  text: string
}

export interface KbConflict {
  id: string
  docs: string[]
  title: string
  description: string
  quotes: [string, string][]
}

export interface KbManifest {
  builtAt: string
  documents: KbDocument[]
  similar: { a: string; b: string; containment: number }[]
  conflicts: KbConflict[]
}

/** Odwołanie do źródła – zawsze wskazuje istniejący fragment bazy wiedzy. */
export interface SourceRef {
  docId: string
  chunkId: string
  page: number | null
  section: string | null
  excerpt: string
}

/** Kontekst, który priorytetyzuje właściwe dokumenty (np. KA210-YOU 2027 → formularz YOU, przewodnik 2027). */
export interface RetrievalContext {
  programme?: string
  edition?: string
  action?: string
  sector?: string
  formId?: string
  programmeId?: string
  /** Temat akcji w treści dokumentu (np. „small-scale partnership”) – wzmacnia fragmenty z właściwej sekcji przewodnika. */
  topic?: string
}

export interface RetrievalFilters {
  categories?: DocCategory[]
  levels?: ReliabilityLevel[]
  docIds?: string[]
  language?: string
  excludeHistorical?: boolean
}

export interface SearchHit extends SourceRef {
  score: number
  doc: KbDocument
}

export const CATEGORY_LABELS: Record<DocCategory, string> = bilingual<DocCategory>({
  regulamin: ['Regulamin naboru', 'Call rules'],
  przewodnik_programu: ['Przewodnik programu', 'Programme guide'],
  poradnik: ['Poradnik / podręcznik', 'Guide / handbook'],
  formularz: ['Wzór formularza', 'Form template'],
  instrukcja: ['Instrukcja wypełniania', 'Completion instructions'],
  ustawa: ['Ustawa', 'Act (law)'],
  rozporzadzenie: ['Rozporządzenie / urzędowy wzór', 'Regulation / official template'],
  decyzja_ocena: ['Decyzja / wyniki oceny', 'Decision / assessment results'],
  przyklad_dofinansowany: ['Przykład dofinansowanego wniosku', 'Example of a funded application'],
  przyklad_wypelnienia: ['Przykład wypełnienia', 'Completed example'],
  sprawozdanie: ['Wzór sprawozdania', 'Report template'],
  korekta_aktualizacja: ['Korekta / aktualizacja', 'Correction / update'],
  rozliczenie_finansowe: ['Rozliczenie finansowe', 'Financial reporting'],
  material_informacyjny: ['Materiał informacyjny', 'Information material'],
})

export const LEVEL_LABELS = bilingual<`${ReliabilityLevel}`>({
  '1': ['Poziom 1 – wiążący dokument oficjalny', 'Level 1 – binding official document'],
  '2': ['Poziom 2 – oficjalny materiał wyjaśniający', 'Level 2 – official explanatory material'],
  '3': ['Poziom 3 – przykład praktyczny (nie reguła)', 'Level 3 – practical example (not a rule)'],
  '4': ['Poziom 4 – materiał pomocniczy', 'Level 4 – supporting material'],
})

export const VALIDITY_LABELS: Record<Validity, string> = bilingual<Validity>({
  aktualny: ['aktualny', 'current'],
  historyczny: ['historyczny – nie stosuj jako aktualnej reguły', 'historical – do not apply as a current rule'],
  do_sprawdzenia: ['aktualność do sprawdzenia', 'currency to be checked'],
})

export const NO_SOURCE_MESSAGE = 'Nie znaleziono wystarczającego potwierdzenia w bazie wiedzy.'
/** Komunikat w języku interfejsu. */
export const noSourceMessage = () => tr(NO_SOURCE_MESSAGE, 'Not enough confirmation was found in the knowledge base.')
