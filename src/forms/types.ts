import type { OrgProfile, SectionId } from '@/types'

/**
 * SZABLONY FORMULARZY
 * Każdy grantodawca ma inny formularz: inne pytania, łączenie zagadnień, limity znaków, tabele i oświadczenia.
 * Dlatego treść projektu przechowujemy raz (bloki w ProjectContent), a formularz opisujemy deklaratywnie:
 * z jakich bloków i pól profilu składa się każde pole i w jakim formacie.
 * Docelowo szablony mogą powstawać z parsowania dokumentów naboru (patrz docs/FORMS.md).
 */
export type FieldType =
  | 'short'      // krótki tekst (nazwa, tytuł)
  | 'long'       // tekst opisowy z limitem
  | 'amount'     // kwota
  | 'number'     // liczba z profilu (np. liczba uczestników, wolontariuszy)
  | 'dates'      // daty realizacji
  | 'choice'     // wybór – zawsze decyzja użytkownika
  | 'consent'    // oświadczenie / zgoda – nigdy nie zaznaczamy automatycznie
  | 'budget'     // tabela budżetu w układzie formularza
  | 'manual'     // pole, którego nie da się wypełnić z bazy (np. organ, do którego kierujemy ofertę)

export type BudgetLayout =
  | 'summary'     // opis tekstowy z kluczowymi pozycjami (np. formularz online z limitem 1000 znaków)
  | 'grant-other' // Lp. · rodzaj kosztu z kalkulacją · wartość · z dotacji · z innych źródeł (oferta 19a)
  | 'by-activity' // koszty pogrupowane według działań: miara · koszt jedn. · liczba · wartość (wzór oferty 2018)
  | 'total-grant' // nazwa kosztu · wydatki ogółem · dofinansowanie (wniosek EFS+)
  | 'categories'  // koszty programowe / administracyjne / pozostałe z kalkulacją (mały grant)
  | 'planned-actual' // sprawozdanie: koszty zgodnie z umową · faktycznie poniesione
  | 'sources-actual' // sprawozdanie: rozliczenie według źródeł finansowania
  | 'grant-other-actual' // uproszczone sprawozdanie: umowa i wykonanie, każde z podziałem na dotację i inne źródła
  | 'activity-calc' // opis działań z kalkulacją kosztów przy każdym działaniu (mikrodotacje)
  | 'activity-lumpsum' // działania z opisem i kwotą ryczałtu przypisaną do działania (Erasmus+ KA210)

export interface FormField {
  id: string
  label: string
  /** Instrukcja z formularza (parafraza) – pokazywana przy polu. */
  instruction?: string
  type: FieldType
  charLimit?: number
  required: boolean
  /** Bloki treści projektu, z których składa się pole (kolejność = priorytet przy skracaniu). */
  blocks?: SectionId[]
  /** Pola profilu wstawiane do pola (dane formalne). */
  profile?: (keyof OrgProfile)[]
  /** Nagłówki przed treścią poszczególnych bloków, gdy pole łączy kilka pytań. */
  headings?: string[]
  budgetLayout?: BudgetLayout
  options?: string[]
  /** Pole sprawozdania: szkielet budowany z planu zapisanego w blokach (plan → wykonanie). */
  reportFrom?: SectionId
  /** Pola, które pokazujemy jako odniesienie (np. plan z wniosku) obok pola sprawozdania. */
  reference?: SectionId[]
  /** Wartość domyślna (np. „nie dotyczy”). */
  defaultText?: string
}

export interface FormSection {
  id: string
  title: string
  fields: FormField[]
}

export interface FormRule {
  id: string
  /** Komunikat pokazywany, gdy reguła nie jest spełniona. */
  check: 'maxDurationDays' | 'maxGrant' | 'grantRange' | 'maxEquipmentShare' | 'inKindNotFromGrant' | 'grantMatchesRequest' | 'language' | 'authorship' | 'maxGoals' | 'minActivities' | 'grantMatchesAward' | 'internationalPartner'
  value?: number | string
  label: string
}

export interface FormTemplate {
  id: string
  name: string
  short: string
  /** Na podstawie jakiego dokumentu odtworzono strukturę. */
  basedOn: string
  kind: 'ogolny' | 'online' | 'urzedowy' | 'efs' | 'ue' | 'sprawozdanie' | 'korekta'
  /** false = formularz nie zapisuje wersji roboczej (np. Google Forms) – przygotuj odpowiedzi tutaj. */
  draftSaving: boolean
  language: 'pl' | 'en'
  notes: string[]
  sections: FormSection[]
  rules: FormRule[]
  /** Dodaj pole uzasadnienia dla każdego kryterium oceny naboru (wzorzec z wniosku LGD / EFS+). */
  criteriaFields?: boolean
}
