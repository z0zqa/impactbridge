import type { ApplicationDraft, Opportunity } from '@/types'
import { FORM_TEMPLATES } from '@/forms/templates'
import type { FormTemplate } from '@/forms/types'
import { getProgramme, type DocKind, type ProgrammeRecord } from './programmes'
import { ensureUploadedForm, getLiveForm, uploadedFormId } from '@/lib/live/adapter'

/**
 * DOPASOWANIE FORMULARZA DO NABORU
 * Formularz musi odpowiadać programowi, akcji, sektorowi, edycji i rodzajowi dokumentu (wniosek ≠ sprawozdanie).
 * Gdy nie ma potwierdzonego formularza, NIE podstawiamy ogólnego szablonu po cichu – użytkownik wybiera jedną z opcji,
 * a ręcznie wybrany szablon jest oznaczony jako „szablon alternatywny”.
 */

export type FormMatchStatus =
  | 'potwierdzony'  // szablon odpowiada oficjalnemu wzorowi formularza z bazy wiedzy
  | 'odtworzony'    // struktura odtworzona z opisu w oficjalnym poradniku (brak wzoru formularza)
  | 'wgrany'        // struktura odczytana z wzoru wgranego przez użytkownika i przez niego zatwierdzona
  | 'demo'          // formularz przypisany do fikcyjnego naboru demonstracyjnego
  | 'alternatywny'  // wybrany ręcznie przez użytkownika mimo braku potwierdzenia
  | 'niezgodny'     // wybrany formularz nie pasuje do naboru lub rodzaju dokumentu
  | 'brak'          // nie znaleziono potwierdzonego formularza

export const NO_FORM_MESSAGE = 'Nie znaleziono potwierdzonego formularza właściwego dla tego naboru.'

export interface FormMatch {
  status: FormMatchStatus
  expectedFormId: string | null
  formId: string | null
  reasons: string[]
  warnings: string[]
  sourceDocId: string | null
}

const KIND_TO_DOC: Record<FormTemplate['kind'], DocKind> = {
  ogolny: 'wniosek', online: 'wniosek', urzedowy: 'wniosek', efs: 'wniosek', ue: 'wniosek', sprawozdanie: 'sprawozdanie_koncowe', korekta: 'korekta',
}
export const docKindOfForm = (f: FormTemplate): DocKind => KIND_TO_DOC[f.kind]
const isReportKind = (k: DocKind) => k === 'sprawozdanie_czesciowe' || k === 'sprawozdanie_koncowe' || k === 'rozliczenie'
const formById = (id: string | null | undefined) => (id ? FORM_TEMPLATES.find((f) => f.id === id) ?? getLiveForm(id) ?? null : null)

const SECTOR_CHOICE: Record<string, string> = { młodzież: 'Młodzież (YOU)', 'edukacja szkolna': 'Edukacja szkolna (SCH)' }

/** Formularz przewidziany dla naboru i rodzaju dokumentu (null = brak potwierdzenia). */
export function expectedForm(o: Opportunity, d?: Pick<ApplicationDraft, 'expectedFormId' | 'docKind'>): { formId: string | null; programme: ProgrammeRecord | undefined } {
  const programme = getProgramme(o.programmeId)
  if (d && d.expectedFormId !== undefined) return { formId: d.expectedFormId, programme }
  if (programme) return { formId: programme.formId, programme }
  // nabór na żywo: tylko szablon odczytany z jego oficjalnego formularza
  if (o.liveId) return { formId: o.liveFormId ?? null, programme }
  return { formId: o.formId, programme }
}

export function matchForm(o: Opportunity, d: Pick<ApplicationDraft, 'formId' | 'expectedFormId' | 'docKind' | 'altFormAck' | 'fields'> & Partial<Pick<ApplicationDraft, 'id' | 'uploadedForm'>>): FormMatch {
  const { formId: expected, programme } = expectedForm(o, d)
  // wzór wgrany przez użytkownika – ma pierwszeństwo, bo to użytkownik wskazał formularz grantodawcy
  if (d.id && d.uploadedForm && d.formId === uploadedFormId(d.id)) {
    const form = ensureUploadedForm({ id: d.id, uploadedForm: d.uploadedForm })!
    const warnings = ['Porównaj odczytane pola z oryginałem – odczyt automatyczny może pominąć elementy graficzne, tabele i pola wyboru.']
    if (expected && expected !== form.id) warnings.push(`Dla tego naboru w bazie wiedzy jest szablon „${formById(expected)?.name ?? expected}”. Upewnij się, że wgrany wzór jest aktualną wersją formularza grantodawcy.`)
    return { status: 'wgrany', expectedFormId: expected, formId: form.id, reasons: [`Struktura odczytana z wgranego pliku „${d.uploadedForm.source_title}” i zatwierdzona przez Ciebie.`], warnings, sourceDocId: programme?.formDocId ?? null }
  }
  const selected = d.formId ?? expected
  const docKind: DocKind = d.docKind ?? 'wniosek'
  const reasons: string[] = []
  const warnings: string[] = []
  const sourceDocId = programme?.formDocId ?? null
  const form = formById(selected)
  if (!form) return { status: 'brak', expectedFormId: expected, formId: null, reasons: [NO_FORM_MESSAGE, ...(programme?.notes ?? [])], warnings, sourceDocId }

  // 1. rodzaj dokumentu
  const kind = docKindOfForm(form)
  if (docKind === 'wniosek' && kind !== 'wniosek') {
    return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [`„${form.name}” to wzór dokumentu „${kind === 'korekta' ? 'korekta' : 'sprawozdanie'}”, a przygotowujesz wniosek.`], warnings, sourceDocId }
  }
  if (isReportKind(docKind) && kind !== 'sprawozdanie_koncowe') {
    return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [`„${form.name}” nie jest wzorem sprawozdania.`], warnings, sourceDocId }
  }
  if (docKind === 'korekta' && kind !== 'korekta') {
    return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [`„${form.name}” nie jest wzorem korekty.`], warnings, sourceDocId }
  }

  // 2. sektor (np. Erasmus+ KA210: YOU ≠ SCH)
  if (programme?.sector && form.id === 'erasmus-ka210') {
    const want = SECTOR_CHOICE[programme.sector]
    const got = d.fields?.sektor?.choice
    if (want && got && got !== want) return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [`W formularzu wybrano sektor „${got}”, a nabór dotyczy sektora „${want}” (${programme.name}). Formularze KA210-SCH i KA210-YOU mają ten sam układ, ale są składane w różnych sektorach.`], warnings, sourceDocId }
    if (want && !got) warnings.push(`Zaznacz sektor „${want}” w polu „Sektor”.`)
  }

  // 3. zgodność z naborem
  const acked = d.altFormAck?.formId === form.id
  if (expected && form.id !== expected) {
    const exp = formById(expected)
    const msg = `Nabór przewiduje formularz „${exp?.name ?? expected}”, a wybrano „${form.name}”.`
    if (!acked) return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [msg, 'Pola, limity znaków i reguły innego formularza nie odpowiadają wymaganiom tego naboru.'], warnings, sourceDocId }
    return { status: 'alternatywny', expectedFormId: expected, formId: form.id, reasons: [msg, 'Szablon alternatywny wybrany świadomie przez użytkownika – nie odpowiada oficjalnemu formularzowi.'], warnings, sourceDocId }
  }
  if (!expected) {
    if (!acked) return { status: 'brak', expectedFormId: null, formId: null, reasons: [NO_FORM_MESSAGE, ...(programme?.notes ?? [])], warnings, sourceDocId }
    return { status: 'alternatywny', expectedFormId: null, formId: form.id, reasons: [NO_FORM_MESSAGE, `Wybrano „${form.name}” jako szablon alternatywny – układ pól, limity i oświadczenia mogą różnić się od formularza grantodawcy.`], warnings, sourceDocId }
  }

  if (programme) {
    if (programme.formBasis === 'wzor') reasons.push(`Szablon odpowiada oficjalnemu wzorowi formularza z bazy wiedzy${programme.formDocId ? '' : ''}.`)
    else reasons.push('Szablon odtworzono z opisu rubryk w oficjalnym podręczniku – w bazie wiedzy nie ma wzoru formularza. Porównaj z formularzem w systemie naboru.')
    if (programme.validity === 'historyczny') warnings.push('Nabór historyczny – formularz mógł się zmienić w kolejnej edycji.')
    return { status: programme.formBasis === 'wzor' ? 'potwierdzony' : 'odtworzony', expectedFormId: expected, formId: form.id, reasons, warnings, sourceDocId }
  }
  if (o.liveId && form.id.startsWith('live-form:')) return { status: 'potwierdzony', expectedFormId: expected, formId: form.id, reasons: [`Struktura odczytana z oficjalnego formularza naboru (${form.basedOn}).`], warnings: ['Porównaj pola z oryginałem przed złożeniem – odczyt automatyczny może pominąć elementy graficzne i tabele.'], sourceDocId }
  if (o.isDemo) return { status: 'demo', expectedFormId: expected, formId: form.id, reasons: ['Formularz przypisany do fikcyjnego naboru demonstracyjnego.'], warnings, sourceDocId }
  return { status: 'potwierdzony', expectedFormId: expected, formId: form.id, reasons, warnings, sourceDocId }
}

export const FORM_MATCH_LABELS: Record<FormMatchStatus, string> = {
  potwierdzony: 'Formularz potwierdzony w bazie wiedzy',
  odtworzony: 'Formularz odtworzony z oficjalnego podręcznika',
  wgrany: 'Wzór formularza wgrany przez Ciebie',
  demo: 'Formularz naboru demonstracyjnego',
  alternatywny: 'Szablon alternatywny (wybrany ręcznie)',
  niezgodny: 'Formularz niezgodny z naborem',
  brak: 'Brak potwierdzonego formularza',
}

/** Formularz sprawozdania / korekty właściwy dla formularza wniosku (null = brak potwierdzonego wzoru). */
export function followUpForm(applicationFormId: string, kind: 'sprawozdanie' | 'korekta'): string | null {
  if (kind === 'korekta') return applicationFormId === 'oferta-2018' || applicationFormId === 'oferta-19a' ? 'korekta-2018' : null
  if (applicationFormId === 'oferta-19a') return 'sprawozdanie-19a'
  if (applicationFormId === 'oferta-2018') return 'sprawozdanie-18'
  return null
}
