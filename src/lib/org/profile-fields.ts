/**
 * Pola identyfikacyjne profilu dla kraju i formy prawnej + walidacja.
 *
 * Wynik walidacji to podpowiedź dla użytkownika (format, cyfra kontrolna), nigdy blokada zapisu
 * i nigdy „zweryfikowano w rejestrze” – to wymaga osobnego sprawdzenia w rejestrze (np. KRS, ARES, CVR).
 */
import type { OrgProfile } from '@/types'
import { tr } from '@/lib/edition'
import { CHECKSUMS } from './checksums'
import { countryConfig, identifierById, legalFormById, legalFormFor } from './config'
import type { IdentifierDef, LegalForm, Requirement } from './types'

export interface ProfileIdentifierField {
  def: IdentifierDef
  requirement: Requirement
  condition: string | undefined
}

/** Kraj organizacji: z profilu, w przeciwnym razie Polska (dotychczasowe profile). */
export const profileCountry = (p: Pick<OrgProfile, 'country'> | null | undefined, fallback = 'PL') => (p?.country || fallback).toUpperCase()

/** Forma prawna profilu: zapisana albo wyprowadzona z dawnego pola orgType (zgodność z istniejącymi profilami). */
export function profileLegalForm(p: Pick<OrgProfile, 'country' | 'orgType' | 'legalForm'> | null | undefined, fallbackCountry = 'PL'): LegalForm | null {
  if (!p) return null
  const country = profileCountry(p, fallbackCountry)
  const saved = legalFormById(p.legalForm)
  if (saved && saved.country === country) return saved
  return legalFormFor(country, p.orgType)
}

/** Pola identyfikatorów do pokazania – tylko te, które dotyczą formy prawnej w danym kraju. */
export function identifierFields(form: LegalForm | null): ProfileIdentifierField[] {
  if (!form) return []
  return form.identifiers.map((r) => {
    const def = identifierById(r.id)
    return def ? { def, requirement: r.requirement, condition: r.conditionEn ? tr(r.conditionPl ?? r.conditionEn, r.conditionEn) : undefined } : null
  }).filter((x): x is ProfileIdentifierField => !!x)
}

/** Wartość identyfikatora: nowe pole `identifiers` albo dawne pola polskiego profilu (KRS / NIP / REGON). */
export function getIdentifier(p: OrgProfile, def: IdentifierDef): string {
  const v = p.identifiers?.[def.id]
  if (v != null && v !== '') return v
  if (def.legacyKey) return String(p[def.legacyKey] ?? '')
  return ''
}

/** Zapis identyfikatora (dawne pola polskie aktualizowane równolegle – istniejące wnioski działają bez zmian). */
export function setIdentifier(p: OrgProfile, def: IdentifierDef, value: string): OrgProfile {
  const next: OrgProfile = { ...p, identifiers: { ...(p.identifiers ?? {}), [def.id]: value } }
  if (def.legacyKey) (next as unknown as Record<string, unknown>)[def.legacyKey] = value
  return next
}

export const normalizeIdentifier = (def: IdentifierDef, raw: string) => {
  const keep = def.keep ?? /[A-Za-z0-9]/
  return raw.trim().toUpperCase().split('').filter((ch) => keep.test(ch)).join('').trim()
}

export type ValidationResult = { status: 'empty' | 'ok' | 'format' | 'checksum' | 'unchecked'; message: string | null }

export function validateIdentifier(def: IdentifierDef, raw: string): ValidationResult {
  if (!raw || !raw.trim()) return { status: 'empty', message: null }
  const v = normalizeIdentifier(def, raw)
  const fmt = tr(def.formatPl, def.formatEn)
  if (def.pattern && !def.pattern.test(v)) return { status: 'format', message: tr(`Oczekiwany format: ${fmt} (np. ${def.example}). Sprawdź numer – możesz go zapisać mimo to.`, `Expected format: ${fmt} (e.g. ${def.example}). Please check the number – you can still save it.`) }
  if (def.checksum) {
    const digitsOnly = def.checksum === 'fi_ytunnus' ? v : v.replace(/^[A-Z]+/, '').replace(/[^0-9]/g, '')
    if (!CHECKSUMS[def.checksum](digitsOnly)) return { status: 'checksum', message: tr('Cyfra kontrolna się nie zgadza – możliwa literówka.', 'The check digit does not match – possibly a typo.') }
    return { status: 'ok', message: tr('Format i cyfra kontrolna poprawne (to nie jest potwierdzenie w rejestrze).', 'Format and check digit are correct (this is not a register confirmation).') }
  }
  if (def.pattern) return { status: 'ok', message: tr('Format poprawny (to nie jest potwierdzenie w rejestrze).', 'Format is correct (this is not a register confirmation).') }
  return { status: 'unchecked', message: null }
}

/** Braki identyfikatorów obowiązkowych dla formy prawnej (grupy nieformalne nie mają takich pól). */
export function missingMandatoryIdentifiers(p: OrgProfile): IdentifierDef[] {
  if (p.registrationStatus === 'in_registration') return []
  return identifierFields(profileLegalForm(p)).filter((f) => f.requirement === 'mandatory' && !getIdentifier(p, f.def).trim()).map((f) => f.def)
}

export const identifierLabel = (def: IdentifierDef) => tr(def.pl, def.en)
export const legalFormLabel = (f: LegalForm) => tr(`${f.pl}${f.local && f.local !== f.pl ? ` – ${f.local}` : ''}`, `${f.en}${f.local && f.local !== f.en ? ` – ${f.local}` : ''}`)
export const countryLegalForms = (country: string) => countryConfig(country)?.legalForms ?? []
