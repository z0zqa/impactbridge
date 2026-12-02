/**
 * MODEL DANYCH PROFILU ORGANIZACJI ZALEŻNEGO OD KRAJU (konfiguracja, nie 27 osobnych formularzy)
 *
 *  countries                → CountryOrgConfig (kraj, waluta – patrz lib/currency, organy rejestrowe, formy prawne, identyfikatory)
 *  legal_forms              → LegalForm (formy prawne kraju, kategoria ogólna, osobowość prawna, wymagane identyfikatory)
 *  organisation_identifiers → IdentifierDef (rodzaj: rejestrowy / podatkowy / VAT / organizacji pożytku / UE; format; walidacja)
 *  registration_authorities → Authority (urząd / sąd rejestrowy, adres rejestru, wyszukiwarka, API)
 *  organisation_profiles    → OrgProfile (+ legalForm, identifiers, registrationStatus, fiscalSponsor) w src/types.ts
 *  organisation_documents   → OrgDocument (lib/org/documents.ts)
 *  application_field_mappings → lib/org/autofill.ts (pojęcia formularza ↔ dane profilu)
 *
 * Model nie zakłada UE: kod kraju to dowolny ISO 3166-1 alpha-2, a nowy kraj to nowy wpis konfiguracji.
 */

/** Kategoria ogólna – do porównań między krajami (NIE czyni form prawnych zamiennymi). */
export type LegalCategory = 'association' | 'foundation' | 'nonprofit_company' | 'religious' | 'cooperative' | 'informal' | 'company' | 'other'

/** Rodzaj identyfikatora. */
export type IdentifierKind = 'registration' | 'tax' | 'vat' | 'statistical' | 'charity' | 'eu'

/** Czy pole jest wymagane dla danej formy prawnej. */
export type Requirement = 'mandatory' | 'optional' | 'conditional'

export interface Authority {
  id: string
  local: string
  en: string
  url: string | null
  /** publiczna wyszukiwarka rejestru */
  searchUrl?: string | null
  /** oficjalne API / dane otwarte (tylko informacja – weryfikacja automatyczna wymaga osobnego wdrożenia) */
  api?: string | null
}

export interface IdentifierDef {
  id: string
  country: string
  kind: IdentifierKind
  /** nazwa urzędowa w języku kraju */
  local: string
  en: string
  pl: string
  authority?: string
  /** opis formatu dla użytkownika, np. „10 cyfr” */
  formatEn: string
  formatPl: string
  example: string
  /** wyrażenie regularne po normalizacji (null = brak udokumentowanego formatu → bez walidacji) */
  pattern: RegExp | null
  /** algorytm cyfry kontrolnej – tylko gdy jest oficjalnie opisany (lib/org/checksums.ts) */
  checksum?: ChecksumId
  /** gdzie znaleźć numer (podpowiedź) */
  whereEn: string
  wherePl: string
  /** jak można go sprawdzić: publiczne API, publiczna wyszukiwarka albo tylko ręcznie */
  verification: 'api' | 'public_search' | 'manual'
  /** dawne pole profilu (edycja polska) – identyfikator czyta i zapisuje to pole, żeby istniejące wnioski działały bez zmian */
  legacyKey?: 'registrationNumber' | 'nip' | 'regon'
  /** normalizacja przed walidacją (domyślnie: usunięcie spacji, myślników, kropek i ukośników) */
  keep?: RegExp
}

export interface LegalForm {
  id: string
  country: string
  category: LegalCategory
  local: string
  en: string
  pl: string
  /** osobowość prawna */
  personality: boolean
  /** identyfikatory tej formy z wymaganiem; brak na liście = pole nie jest pokazywane */
  identifiers: { id: string; requirement: Requirement; conditionEn?: string; conditionPl?: string }[]
  /** odpowiednik w dawnym modelu (OrgType) – używany przez reguły dopasowania i polskie szablony */
  orgType: 'fundacja' | 'stowarzyszenie' | 'stowarzyszenie_zwykle' | 'grupa_nieformalna' | 'inna'
  noteEn?: string
  notePl?: string
}

export interface CountryOrgConfig {
  country: string
  authorities: Authority[]
  identifiers: IdentifierDef[]
  legalForms: LegalForm[]
  /** jak zwykle aplikują grupy nieformalne */
  informalEn: string
  informalPl: string
  /** czy dane konfiguracji zostały sprawdzone w oficjalnych źródłach (wynik researchu z datą) */
  verified: { at: string; sources: string[] } | null
}

export type ChecksumId = 'pl_nip' | 'pl_regon' | 'luhn' | 'iso7064_11_10' | 'be_mod97' | 'mod11_dk_cvr' | 'fi_ytunnus' | 'cz_ico' | 'it_piva' | 'pt_nif' | 'nl_rsin' | 'ee_regcode'

export type RegistrationStatus = 'registered' | 'in_registration' | 'informal'

export interface FiscalSponsor {
  name: string
  country: string
  legalForm?: string
  registrationId?: string
}
