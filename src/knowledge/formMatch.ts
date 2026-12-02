import { bilingual, tr } from '@/lib/edition'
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

/** Komunikat w języku interfejsu (funkcja – język ustalany po starcie aplikacji). */
export const noFormMessage = () => tr('Nie znaleziono potwierdzonego formularza właściwego dla tego naboru.', 'No confirmed form for this call was found.')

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
    const warnings = [tr('Porównaj odczytane pola z oryginałem – odczyt automatyczny może pominąć elementy graficzne, tabele i pola wyboru.', 'Compare the extracted fields with the original – automatic reading may miss graphics, tables and checkboxes.')]
    if (expected && expected !== form.id) warnings.push(tr(`Dla tego naboru w bazie wiedzy jest szablon „${formById(expected)?.name ?? expected}”. Upewnij się, że wgrany wzór jest aktualną wersją formularza grantodawcy.`, `The knowledge base has the template “${formById(expected)?.name ?? expected}” for this call. Make sure the uploaded form is the funder’s current version.`))
    return { status: 'wgrany', expectedFormId: expected, formId: form.id, reasons: [tr(`Struktura odczytana z wgranego pliku „${d.uploadedForm.source_title}” i zatwierdzona przez Ciebie.`, `Structure read from the uploaded file “${d.uploadedForm.source_title}” and approved by you.`)], warnings, sourceDocId: programme?.formDocId ?? null }
  }
  const selected = d.formId ?? expected
  const docKind: DocKind = d.docKind ?? 'wniosek'
  const reasons: string[] = []
  const warnings: string[] = []
  const sourceDocId = programme?.formDocId ?? null
  const form = formById(selected)
  if (!form) return { status: 'brak', expectedFormId: expected, formId: null, reasons: [noFormMessage(), ...(programme?.notes ?? [])], warnings, sourceDocId }

  // 1. rodzaj dokumentu
  const kind = docKindOfForm(form)
  if (docKind === 'wniosek' && kind !== 'wniosek') {
    return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [tr(`„${form.name}” to wzór dokumentu „${kind === 'korekta' ? 'korekta' : 'sprawozdanie'}”, a przygotowujesz wniosek.`, `“${form.name}” is a ${kind === 'korekta' ? 'correction' : 'report'} template, but you are preparing an application.`)], warnings, sourceDocId }
  }
  if (isReportKind(docKind) && kind !== 'sprawozdanie_koncowe') {
    return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [tr(`„${form.name}” nie jest wzorem sprawozdania.`, `“${form.name}” is not a report template.`)], warnings, sourceDocId }
  }
  if (docKind === 'korekta' && kind !== 'korekta') {
    return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [tr(`„${form.name}” nie jest wzorem korekty.`, `“${form.name}” is not a correction template.`)], warnings, sourceDocId }
  }

  // 2. sektor (np. Erasmus+ KA210: YOU ≠ SCH)
  if (programme?.sector && form.id === 'erasmus-ka210') {
    const want = SECTOR_CHOICE[programme.sector]
    const got = d.fields?.sektor?.choice
    if (want && got && got !== want) return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [tr(`W formularzu wybrano sektor „${got}”, a nabór dotyczy sektora „${want}” (${programme.name}). Formularze KA210-SCH i KA210-YOU mają ten sam układ, ale są składane w różnych sektorach.`, `The form has the sector “${got}” selected, but the call is for the sector “${want}” (${programme.name}). KA210-SCH and KA210-YOU forms share a layout but are submitted in different sectors.`)], warnings, sourceDocId }
    if (want && !got) warnings.push(tr(`Zaznacz sektor „${want}” w polu „Sektor”.`, `Select the sector “${want}” in the “Sektor” (sector) field.`))
  }

  // 3. zgodność z naborem
  const acked = d.altFormAck?.formId === form.id
  if (expected && form.id !== expected) {
    const exp = formById(expected)
    const msg = tr(`Nabór przewiduje formularz „${exp?.name ?? expected}”, a wybrano „${form.name}”.`, `The call uses the form “${exp?.name ?? expected}”, but “${form.name}” is selected.`)
    if (!acked) return { status: 'niezgodny', expectedFormId: expected, formId: form.id, reasons: [msg, tr('Pola, limity znaków i reguły innego formularza nie odpowiadają wymaganiom tego naboru.', 'Another form’s fields, character limits and rules do not match this call’s requirements.')], warnings, sourceDocId }
    return { status: 'alternatywny', expectedFormId: expected, formId: form.id, reasons: [msg, tr('Szablon alternatywny wybrany świadomie przez użytkownika – nie odpowiada oficjalnemu formularzowi.', 'Alternative template deliberately chosen by the user – it does not match the official form.')], warnings, sourceDocId }
  }
  if (!expected) {
    if (!acked) return { status: 'brak', expectedFormId: null, formId: null, reasons: [noFormMessage(), ...(programme?.notes ?? [])], warnings, sourceDocId }
    return { status: 'alternatywny', expectedFormId: null, formId: form.id, reasons: [noFormMessage(), tr(`Wybrano „${form.name}” jako szablon alternatywny – układ pól, limity i oświadczenia mogą różnić się od formularza grantodawcy.`, `“${form.name}” was chosen as an alternative template – the fields, limits and declarations may differ from the funder’s form.`)], warnings, sourceDocId }
  }

  if (programme) {
    if (programme.formBasis === 'wzor') reasons.push(tr('Szablon odpowiada oficjalnemu wzorowi formularza z bazy wiedzy.', 'The template matches the official form template in the knowledge base.'))
    else reasons.push(tr('Szablon odtworzono z opisu rubryk w oficjalnym podręczniku – w bazie wiedzy nie ma wzoru formularza. Porównaj z formularzem w systemie naboru.', 'The template was reconstructed from the field descriptions in the official handbook – there is no form template in the knowledge base. Compare it with the form in the call system.'))
    if (programme.validity === 'historyczny') warnings.push(tr('Nabór historyczny – formularz mógł się zmienić w kolejnej edycji.', 'Historical call – the form may have changed in the next edition.'))
    return { status: programme.formBasis === 'wzor' ? 'potwierdzony' : 'odtworzony', expectedFormId: expected, formId: form.id, reasons, warnings, sourceDocId }
  }
  if (o.liveId && form.id.startsWith('live-form:')) return { status: 'potwierdzony', expectedFormId: expected, formId: form.id, reasons: [tr(`Struktura odczytana z oficjalnego formularza naboru (${form.basedOn}).`, `Structure read from the call’s official form (${form.basedOn}).`)], warnings: [tr('Porównaj pola z oryginałem przed złożeniem – odczyt automatyczny może pominąć elementy graficzne i tabele.', 'Compare the fields with the original before submitting – automatic reading may miss graphics and tables.')], sourceDocId }
  if (o.isDemo) return { status: 'demo', expectedFormId: expected, formId: form.id, reasons: [tr('Formularz przypisany do fikcyjnego naboru demonstracyjnego.', 'Form assigned to the fictional demo call.')], warnings, sourceDocId }
  return { status: 'potwierdzony', expectedFormId: expected, formId: form.id, reasons, warnings, sourceDocId }
}

export const FORM_MATCH_LABELS: Record<FormMatchStatus, string> = bilingual<FormMatchStatus>({
  potwierdzony: ['Formularz potwierdzony w bazie wiedzy', 'Form confirmed in the knowledge base'],
  odtworzony: ['Formularz odtworzony z oficjalnego podręcznika', 'Form reconstructed from the official handbook'],
  wgrany: ['Wzór formularza wgrany przez Ciebie', 'Form template uploaded by you'],
  demo: ['Formularz naboru demonstracyjnego', 'Demo call form'],
  alternatywny: ['Szablon alternatywny (wybrany ręcznie)', 'Alternative template (chosen manually)'],
  niezgodny: ['Formularz niezgodny z naborem', 'Form does not match the call'],
  brak: ['Brak potwierdzonego formularza', 'No confirmed form'],
})

/** Formularz sprawozdania / korekty właściwy dla formularza wniosku (null = brak potwierdzonego wzoru). */
export function followUpForm(applicationFormId: string, kind: 'sprawozdanie' | 'korekta'): string | null {
  if (kind === 'korekta') return applicationFormId === 'oferta-2018' || applicationFormId === 'oferta-19a' ? 'korekta-2018' : null
  if (applicationFormId === 'oferta-19a') return 'sprawozdanie-19a'
  if (applicationFormId === 'oferta-2018') return 'sprawozdanie-18'
  return null
}
