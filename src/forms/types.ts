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
}

export interface FormSection {
  id: string
  title: string
  fields: FormField[]
}

export interface FormRule {
  id: string
  /** Komunikat pokazywany, gdy reguła nie jest spełniona. */
  check: 'maxDurationDays' | 'maxGrant' | 'inKindNotFromGrant' | 'grantMatchesRequest' | 'language'
  value?: number | string
  label: string
}

export interface FormTemplate {
  id: string
  name: string
  short: string
  /** Na podstawie jakiego dokumentu odtworzono strukturę. */
  basedOn: string
  kind: 'ogolny' | 'online' | 'urzedowy' | 'efs' | 'ue'
  /** false = formularz nie zapisuje wersji roboczej (np. Google Forms) – przygotuj odpowiedzi tutaj. */
  draftSaving: boolean
  language: 'pl' | 'en'
  notes: string[]
  sections: FormSection[]
  rules: FormRule[]
  /** Dodaj pole uzasadnienia dla każdego kryterium oceny naboru (wzorzec z wniosku LGD / EFS+). */
  criteriaFields?: boolean
}
