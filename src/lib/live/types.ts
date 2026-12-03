import { bilingual, tr } from '@/lib/edition'
/** Typy naborów na żywo (z serwera) – zgodne z tabelą funding_opportunities. */
export type LiveStatus = 'OPEN' | 'UPCOMING' | 'CLOSED' | 'UNVERIFIED' | 'CANCELLED'
export type InformalMode = 'direct' | 'with_partner' | 'registered_only' | 'other_entity' | 'unknown'

export interface Evidence { quote: string; url: string; api?: boolean; ai?: boolean }

export interface LiveSource {
  source_type: string
  source_title: string | null
  source_url: string
  registry_id: string | null
  official: boolean
  publication_date: string | null
  retrieved_at: string
  source_reliability: number
  extracted_content_reference: string | null
}

export interface LiveConflict { field: string; values: { value: unknown; url: string; official: boolean; quote: string | null }[]; resolution: string }

export interface LiveOpportunity {
  id: string
  programme_name: string | null
  call_name: string | null
  call_reference: string | null
  institution: string | null
  country: string | null
  region: string | null
  sector: string | null
  themes: string[] | null
  eligible_applicants: string[] | null
  informal_groups: { mode: InformalMode; evidence: string | null } | null
  deadline: string | null
  opening_date: string | null
  grant_min: number | null
  grant_max: number | null
  currency: string | null
  own_contribution: string | null
  eligibility_rules: string[] | null
  eligible_costs: string[] | null
  ineligible_costs: string[] | null
  required_documents: string[] | null
  max_duration: string | null
  partnership: string | null
  submission_method: string | null
  application_form_url: string | null
  official_source_url: string
  documents: { type: string; title: string; url: string }[] | null
  status: LiveStatus
  verification_status: string
  status_reason: string | null
  conflicts: LiveConflict[] | null
  last_checked_at: string | null
  field_evidence: Record<string, Evidence> | null
  form_structure: OfficialForm | null
  source_metadata?: { recipe?: unknown; provider?: string; call_profile?: CallProfile } | null
  stale?: boolean
  sources?: LiveSource[]
  alerts?: { created_at: string; kind: string; message: string }[]
  relevance_hits?: number
  /** Ustrukturyzowane warunki formalne naboru (gdy są znane): twarde kryteria sprawdzane PRZED oceną tematyczną. */
  eligibility?: StructuredEligibility | null
  created_at: string
  updated_at: string
}

/** Kategorie wnioskodawców – wspólne dla wszystkich krajów (lib/org LegalCategory + podmioty spoza sektora non-profit). */
export type ApplicantCategory = 'association' | 'foundation' | 'nonprofit_company' | 'religious' | 'cooperative' | 'informal' | 'other' | 'local_authority' | 'public_body' | 'company' | 'individual'

/**
 * Ustrukturyzowane kryteria kwalifikowalności. Pole niepodane = kryterium nieznane (nie „brak ograniczenia”).
 * Kraj grantodawcy (`country` rekordu) NIE jest krajem uprawnionych wnioskodawców – służy do tego `applicant_countries`.
 */
export interface StructuredEligibility {
  /** kody ISO krajów wnioskodawcy; 'EU27' = wszystkie państwa UE; '*' = bez ograniczeń */
  applicant_countries?: string[] | null
  /** uprawnione kategorie wnioskodawcy */
  applicant_categories?: ApplicantCategory[] | null
  /** grupy nieformalne: bezpośrednio, przez patrona (fiscal sponsor), wcale */
  informal?: 'direct' | 'via_sponsor' | 'no' | null
  /** minimalny okres działania organizacji w latach (od rejestracji) */
  min_org_age_years?: number | null
  /** wymagany wpis do rejestru (osobowość prawna) */
  registration_required?: boolean | null
  /** obszar realizacji / siedziby: kody NUTS lub nazwy regionów i miast */
  regions?: string[] | null
  /** wymagane partnerstwo */
  partnership?: { min_partners?: number; min_countries?: number; lead_countries?: string[] | null } | null
}

export interface CallProfile {
  summary?: string | null
  family?: string
  action_types?: string | null
  programme?: string | null
  requires_consortium?: boolean
  consortium_evidence?: string | null
  call_budget?: number | null
  call_budget_currency?: string | null
  programme_budget_note?: string | null
  expected_grants?: number | null
  project_min?: number | null
  project_max?: number | null
  tags?: string[]
  /** Nabór kaskadowy (finansowanie organizacji trzecich przez beneficjenta projektu UE). */
  cascade?: { project: string | null; project_name: string | null; organizer: string | null; budget_total: number | null; duration: string | null; countries: string[] | null } | null
}

export interface OfficialForm {
  form_title: string
  language: 'pl' | 'en'
  source_url: string
  source_title: string
  read_at: string
  sections: { title: string; fields: { label: string; instruction: string | null; type: 'short' | 'long' | 'amount' | 'dates' | 'choice' | 'consent' | 'budget' | 'manual'; char_limit: number | null; required: boolean; quote: string }[] }[]
}

export interface Integrations {
  ai: { connected: boolean; model: string | null; reason: string | null }
  search: { id: string; label: string; connected: boolean; reason: string | null }[]
  sources: { ec: boolean; registry: boolean; note: string }
  live: boolean
}

export interface Interpretation {
  concepts: { id: string; pl: string; en: string }[]
  informal: boolean
  region: string | null
  amount: string | null
  scope: string
  queries: { pl: string[]; en: string[]; national?: string[] }
}

export interface SearchResponse {
  searchId: string | null
  interpretation: Interpretation
  results: LiveOpportunity[]
  diagnostics: { providers: string[]; unavailable: { provider: string; reason?: string; connection?: boolean }[]; errors: { url?: string; provider?: string; error: string }[]; aggregators?: { source: string; found: number }[] }
}

export const STATUS_LABELS: Record<LiveStatus, string> = bilingual<LiveStatus>({
  OPEN: ['Otwarty', 'Open'], UPCOMING: ['Zapowiedziany', 'Upcoming'], CLOSED: ['Zamknięty', 'Closed'], UNVERIFIED: ['Niezweryfikowany', 'Unverified'], CANCELLED: ['Unieważniony', 'Cancelled'],
})
export const INFORMAL_LABELS: Record<InformalMode, string> = bilingual<InformalMode>({
  direct: ['Grupy nieformalne mogą aplikować bezpośrednio', 'Informal groups can apply directly'],
  with_partner: ['Grupy nieformalne – przez organizację-patrona lub partnera', 'Informal groups – through a host organisation or partner'],
  registered_only: ['Wymagana zarejestrowana organizacja', 'A registered organisation is required'],
  other_entity: ['Wymagany inny rodzaj podmiotu', 'A different type of applicant is required'],
  unknown: ['Brak informacji o grupach nieformalnych', 'No information about informal groups'],
})

/** Grantodawca z katalogu (zweryfikowane źródło finansowania). */
export interface Funder {
  id: string; name: string; type: string; url: string; region: string | null
  themes: string[]; tags: string[]; applicants: string | null; note: string | null
  /** strona programów śledzona automatycznie przez serwer */
  tracked: boolean
  verified: { at: string; how: 'strona' | 'indeks' } | null
  /** kraj źródła (kod ISO albo 'EU') */
  country?: string
}
export interface FundersResponse { funders: Funder[]; types: Record<string, string>; themes: Record<string, string> }

/** Rodzaj grantodawcy w liczbie pojedynczej (etykieta karty). */
export const FUNDER_TYPE_ONE: Record<string, string> = bilingual({ korporacyjna: ['Fundacja korporacyjna', 'Corporate foundation'], prywatna: ['Fundacja prywatna / operator programu', 'Private foundation / programme operator'], publiczna: ['Instytucja publiczna', 'Public institution'], ue: ['Unia Europejska', 'EU programme'], samorzadowa: ['Samorządy', 'Local government'], zagraniczna: ['Współpraca międzynarodowa', 'International cooperation'] })

/** Kategorie uprawnionych wnioskodawców (kanoniczne etykiety z ekstrakcji – po polsku, bo na nich opiera się dopasowanie) → tekst w języku interfejsu. */
const APPLICANT_EN: Record<string, string> = {
  'organizacje pozarządowe': 'non-governmental organisations', fundacje: 'foundations', stowarzyszenia: 'associations', 'stowarzyszenia zwykłe': 'unregistered (ordinary) associations',
  'grupy nieformalne': 'informal groups', 'koła gospodyń wiejskich': 'rural women’s associations (KGW)', 'spółdzielnie socjalne': 'social cooperatives',
  'jednostki samorządu terytorialnego': 'local authorities', 'szkoły i placówki oświatowe': 'schools and educational institutions', 'osoby fizyczne': 'individuals',
  przedsiębiorstwa: 'companies', 'podmioty z art. 3 ust. 3': 'entities under art. 3(3) of the Polish Act',
}
export const applicantLabel = (l: string) => {
  const excluded = l.startsWith('wyłączone: ')
  const base = excluded ? l.slice('wyłączone: '.length) : l
  const name = tr(base, APPLICANT_EN[base] ?? base)
  return excluded ? tr(`wyłączone: ${base}`, `excluded: ${name}`) : name
}
export const applicantList = (ea: string[] | null | undefined) => (ea ?? []).map(applicantLabel).join(', ')
