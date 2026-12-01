import { locale } from '@/lib/edition'
import type { ApplicationDraft, Opportunity, OrgType, SectionId, UploadedForm } from '@/types'
import type { FormField, FormTemplate } from '@/forms/types'
import type { LiveOpportunity, OfficialForm } from './types'
import { informalPathOf } from './matching'

/**
 * Nabór na żywo → obiekt Opportunity używany przez istniejący generator wniosków.
 * Szablon formularza powstaje WYŁĄCZNIE z oficjalnego formularza naboru (form_structure odczytane z dokumentu);
 * bez niego nabór nie ma potwierdzonego formularza i obowiązuje ścieżka „brak formularza”.
 */
export const LIVE_PREFIX = 'live:'
const liveOpps = new Map<string, Opportunity>()
const liveForms = new Map<string, FormTemplate>()

export const getLiveOpportunity = (id: string) => liveOpps.get(id)
export const getLiveForm = (id: string | undefined) => (id ? liveForms.get(id) : undefined)

const BLOCK_RULES: [RegExp, SectionId[]][] = [
  [/tytu|title|nazwa (projektu|zadania)/i, ['title']],
  [/streszcz|summary|opis (projektu|zadania) w skrócie|krótki opis|syntetyczny opis|skrócony opis|opis (projektu|inicjatywy|zadania)\b(?! (potrzeb|problemu|działań|rezultat))/i, ['summary']],
  [/diagnoz|problem|potrzeb|uzasadnien|needs analysis|relevance|rationale/i, ['problem']],
  [/cel(e|u|ów)?\b|objective|aim/i, ['objectives']],
  [/grup\w* docelow|odbiorc|uczestnik|target group|participants/i, ['target']],
  [/harmonogram|timeline|timetable|terminy/i, ['timeline']],
  [/działa|activit|work package|zadani/i, ['activities']],
  [/wskaźnik|indicator|kpi/i, ['indicators']],
  [/rezultat|result|efekt|impact|wpływ|outcome/i, ['results']],
  [/trwało|sustainab|kontynuac/i, ['sustainability']],
  [/budżet|budget|koszt|kalkulac|cost/i, ['budget']],
  [/ryzyk|risk/i, ['risks']],
  [/partner/i, ['partners']],
  [/zespół|team|kadr|doświadczeni|experience|potencjał|capacity/i, ['team']],
  [/wolontari|volunteer/i, ['volunteering']],
  [/promocj|komunikac|upowszechn|dissemination|visibility/i, ['communication']],
  [/zarządz|management|monitor/i, ['management']],
]

/** Dopasowanie pola formularza do bloku treści projektu (na podstawie etykiety i instrukcji). */
export function blocksForLabel(text: string): SectionId[] | undefined {
  // wygrywa pojęcie, które pojawia się najwcześniej w etykiecie („Opis rezultatów realizacji zadania” → rezultaty, nie działania)
  let best: { at: number; blocks: SectionId[] } | undefined
  for (const [re, blocks] of BLOCK_RULES) { const m = re.exec(text); if (m && (!best || m.index < best.at)) best = { at: m.index, blocks } }
  return best?.blocks
}

/** Identyfikator szablonu z wgranego wzoru – jeden na wniosek. */
export const uploadedFormId = (draftId: string) => `upload:${draftId}`

/**
 * Szablon z wgranego wzoru. Pola tekstowe dopasowane do bloków treści składają się z bazy treści projektu;
 * pozostałe pola tekstowe wypełnia użytkownik lub asystent (propozycja dla konkretnego pola) – nie są pomijane.
 */
export function formFromUpload(draftId: string, f: UploadedForm): FormTemplate {
  const id = uploadedFormId(draftId)
  const form: FormTemplate = {
    id, name: `${f.form_title} (wgrany wzór)`, short: 'Wgrany wzór',
    basedOn: `Wgrany plik: ${f.source_title} (odczytano ${new Date(f.read_at).toLocaleDateString(locale())}${f.method === 'ai' ? ' z pomocą asystenta' : ' na podstawie układu dokumentu'}, pola zatwierdzone przez użytkownika)`,
    kind: 'online', draftSaving: true, language: f.language,
    notes: ['Struktura pochodzi z wgranego wzoru i została zatwierdzona przez Ciebie – porównaj z oryginałem przed złożeniem.', 'Pola bez odpowiednika w bazie treści wypełniasz samodzielnie albo prosisz asystenta o propozycję.'],
    rules: [],
    sections: f.sections.map((s, si) => ({
      id: `s${si}`, title: s.title,
      fields: s.fields.map((fld, fi): FormField => {
        const text = `${fld.label} ${fld.instruction ?? ''}`
        // krótkie pola (nazwa, rodzaj, organ…) mogą przejąć tylko tytuł – nie całe opisowe bloki treści
        const found = fld.type === 'long' || fld.type === 'short' ? blocksForLabel(text) : undefined
        const blocks = fld.type === 'short' && found && found[0] !== 'title' ? undefined : found
        const type = fld.type === 'manual' ? 'short' : fld.type
        return { id: `u${si}-${fi}`, label: fld.label, instruction: fld.instruction ?? undefined, type: type as FormField['type'], charLimit: fld.char_limit ?? undefined, required: fld.required, blocks, budgetLayout: type === 'budget' ? 'grant-other' : undefined, options: type === 'choice' ? ['Tak', 'Nie'] : undefined }
      }),
    })),
  }
  liveForms.set(id, form)
  return form
}

/** Rejestruje szablon wgranego wzoru (idempotentnie) – wywoływane przy dopasowaniu formularza. */
export function ensureUploadedForm(d: Pick<ApplicationDraft, 'id' | 'uploadedForm'>) {
  if (!d.uploadedForm) return undefined
  const id = uploadedFormId(d.id)
  const cur = liveForms.get(id) as (FormTemplate & { _src?: UploadedForm }) | undefined
  if (cur && cur._src === d.uploadedForm) return cur
  const f = formFromUpload(d.id, d.uploadedForm) as FormTemplate & { _src?: UploadedForm }
  f._src = d.uploadedForm
  return f
}

export function formFromOfficial(o: LiveOpportunity, f: OfficialForm): FormTemplate {
  const id = `live-form:${o.id}`
  const sections = f.sections.map((s, si) => ({
    id: `s${si}`, title: s.title,
    fields: s.fields.map((fld, fi): FormField => {
      const blocks = fld.type === 'long' || fld.type === 'short' ? blocksForLabel(`${fld.label} ${fld.instruction ?? ''}`) : undefined
      const type = fld.type === 'budget' ? 'budget' : fld.type === 'choice' ? 'choice' : fld.type === 'consent' ? 'consent' : fld.type === 'amount' ? 'amount' : fld.type === 'dates' ? 'dates' : blocks ? fld.type : 'manual'
      return { id: `f${si}-${fi}`, label: fld.label, instruction: fld.instruction ?? undefined, type: type as FormField['type'], charLimit: fld.char_limit ?? undefined, required: fld.required, blocks, budgetLayout: type === 'budget' ? 'grant-other' : undefined, options: type === 'choice' ? ['Tak', 'Nie'] : undefined }
    }),
  }))
  return {
    id, name: `${f.form_title} (oficjalny formularz naboru)`, short: 'Formularz naboru',
    basedOn: `Oficjalny formularz: ${f.source_title} – ${f.source_url} (odczytano ${new Date(f.read_at).toLocaleDateString(locale())})`,
    kind: 'online', draftSaving: true, language: f.language,
    notes: ['Struktura odczytana z oficjalnego formularza naboru – porównaj z oryginałem przed złożeniem.', 'Pola, których nie da się wypełnić z bazy treści, uzupełniasz samodzielnie.'],
    rules: o.currency !== 'EUR' && o.grant_max ? [{ id: 'max', check: 'maxGrant', value: o.grant_max, label: `Maksymalna dotacja według źródła: ${o.grant_max.toLocaleString(locale())} zł.` }] : [],
    sections,
  }
}

export function liveToOpportunity(o: LiveOpportunity): Opportunity {
  const form = o.form_structure ? formFromOfficial(o, o.form_structure) : null
  if (form) liveForms.set(form.id, form)
  const mode = informalPathOf(o)
  const applicants: { type: OrgType; mode: 'direct' | 'with_partner' | 'not_eligible'; note?: string }[] = []
  const ea = (o.eligible_applicants ?? []).join(' ')
  if (/organizacje pozarządowe|fundacje/.test(ea)) applicants.push({ type: 'fundacja', mode: 'direct' })
  if (/organizacje pozarządowe|stowarzyszenia/.test(ea)) applicants.push({ type: 'stowarzyszenie', mode: 'direct' })
  if (mode !== 'unknown') applicants.push({ type: 'grupa_nieformalna', mode: mode === 'direct' ? 'direct' : mode === 'with_partner' ? 'with_partner' : 'not_eligible', note: o.informal_groups?.evidence ?? undefined })
  const unknown: NonNullable<Opportunity['unknown']> = ['tematyka']
  if (o.grant_max == null && o.grant_min == null) unknown.push('kwota')
  if (o.currency === 'EUR') unknown.push('kwota')
  if (!o.deadline) unknown.push('termin')
  unknown.push('czas')
  if (!applicants.length) unknown.push('wnioskodawcy')
  const opp: Opportunity = {
    id: `${LIVE_PREFIX}${o.id}`, liveId: o.id, isDemo: false, currency: o.currency === 'EUR' ? 'EUR' : 'PLN', unknown: Array.from(new Set(unknown)),
    name: o.call_name ?? o.programme_name ?? 'Nabór', funder: o.institution ?? '—', funderType: 'fundusz publiczny',
    shortDescription: o.status_reason ?? '', description: '', status: o.status === 'OPEN' ? 'otwarty' : o.status === 'UPCOMING' ? 'planowany' : 'zamkniety',
    deadline: o.deadline ?? '2999-12-31', minGrant: o.grant_min ?? 0, maxGrant: o.grant_max ?? 0,
    eligibleApplicants: applicants, geography: { scope: o.region ? 'województwa' : 'cała Polska', note: o.region ?? (o.country === 'UE' ? 'Program UE' : 'Brak ograniczeń w dostępnych danych') },
    areas: [], priorities: [], keywords: [], ownContribution: { required: false, minPercent: 0, allowNonFinancial: true, note: o.own_contribution ?? 'Brak informacji.' },
    minDurationMonths: 1, maxDurationMonths: 120, latestEnd: '2099-12', eligibleCosts: o.eligible_costs ?? [], ineligibleCosts: o.ineligible_costs ?? [],
    requiredDocuments: (o.required_documents ?? []).map((d, i) => ({ id: `live-${i}`, name: d, mandatory: true })), manualRequirements: [], evaluationCriteria: [],
    applicationInstructions: [], sectionGuidance: {}, formId: form?.id ?? 'ib-ogolny', liveFormId: form?.id ?? null,
    sourceUrl: o.official_source_url, sourceDocuments: (o.documents ?? []).map((d) => ({ name: d.title, url: d.url })), lastVerified: o.last_checked_at ?? '',
  }
  liveOpps.set(opp.id, opp)
  return opp
}
