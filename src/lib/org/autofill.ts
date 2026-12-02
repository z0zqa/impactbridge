/**
 * MAPOWANIE PÓL WNIOSKU ↔ DANE PROFILU (application_field_mappings)
 *
 * Formularz pyta o POJĘCIE (numer rejestrowy, numer podatkowy, numer statystyczny, VAT, PIC…), a profil przechowuje
 * identyfikatory konkretnego kraju. Rozwiązanie:
 *  - organizacja z tego samego kraju co formularz → wartość identyfikatora wprost (np. KRS dla polskiego formularza),
 *  - organizacja z innego kraju → jej własny odpowiednik Z NAZWĄ (np. „Vereinsregister: VR 12345 (Amtsgericht Leipzig)”)
 *    i oznaczenie „do potwierdzenia” – nigdy nie wpisujemy numeru niemieckiego jako „KRS”,
 *  - pojęcie, które w kraju organizacji nie istnieje (np. polski REGON dla organizacji z Francji) → „nie dotyczy” z wyjaśnieniem,
 *    a nie brak danych,
 *  - grupa nieformalna → „nie dotyczy”; jeśli aplikuje przez patrona – dane patrona do potwierdzenia.
 */
import type { OrgProfile } from '@/types'
import { countryName, tr } from '@/lib/edition'
import { getIdentifier, identifierFields, profileCountry, profileLegalForm } from './profile-fields'
import type { IdentifierKind } from './types'

export type ApplicationConcept = 'registration_id' | 'tax_id' | 'statistical_id' | 'vat_id' | 'charity_status' | 'eu_pic' | 'eu_oid'

/** Dawne pola profilu używane w szablonach formularzy → pojęcia. */
export const LEGACY_FIELD_CONCEPT: Record<'registrationNumber' | 'nip' | 'regon', ApplicationConcept> = { registrationNumber: 'registration_id', nip: 'tax_id', regon: 'statistical_id' }

const KINDS: Record<ApplicationConcept, IdentifierKind[]> = {
  registration_id: ['registration'], tax_id: ['tax'], statistical_id: ['statistical'], vat_id: ['vat'], charity_status: ['charity'], eu_pic: ['eu'], eu_oid: ['eu'],
}
const CONCEPT_NAME: Record<ApplicationConcept, [string, string]> = {
  registration_id: ['numer rejestrowy', 'registration number'], tax_id: ['numer podatkowy', 'tax number'], statistical_id: ['numer statystyczny', 'statistical number'],
  vat_id: ['numer VAT', 'VAT number'], charity_status: ['status pożytku publicznego', 'charitable status'], eu_pic: ['numer PIC', 'PIC number'], eu_oid: ['numer OID', 'OID number'],
}
/** Nazwy identyfikatorów, o które pytają formularze danego kraju (tylko do komunikatu). */
const FORM_NAMES: Record<string, Partial<Record<ApplicationConcept, string>>> = {
  PL: { registration_id: 'KRS / ewidencja', tax_id: 'NIP', statistical_id: 'REGON' },
}

export interface ConceptValue {
  concept: ApplicationConcept
  /** tekst do wstawienia (z nazwą identyfikatora, gdy pochodzi z innego kraju) */
  value: string | null
  status: 'filled' | 'missing' | 'not_applicable'
  /** wymaga ręcznego potwierdzenia (inny kraj niż formularz, dane patrona) */
  needsConfirmation: boolean
  note: string | null
}

export function resolveConcept(p: OrgProfile, concept: ApplicationConcept, formCountry: string | null = 'PL'): ConceptValue {
  const country = profileCountry(p)
  const form = profileLegalForm(p)
  const [namePl, nameEn] = CONCEPT_NAME[concept]
  const formName = formCountry ? FORM_NAMES[formCountry]?.[concept] : undefined
  const informal = form?.category === 'informal' || p.registrationStatus === 'informal' || p.orgType === 'grupa_nieformalna'
  if (informal && concept !== 'eu_oid') {
    const s = p.fiscalSponsor
    if (s?.name && (concept === 'registration_id' || concept === 'tax_id')) {
      return { concept, value: `${tr('Organizacja-patron', 'Host organisation')}: ${s.name}${s.registrationId ? ` (${s.registrationId})` : ''}`, status: 'filled', needsConfirmation: true, note: tr('Wpisano dane organizacji-patrona – potwierdź, że regulamin dopuszcza składanie wniosku przez patrona.', 'Host organisation details were inserted – confirm that the rules allow applying through a host organisation.') }
    }
    return { concept, value: null, status: 'not_applicable', needsConfirmation: false, note: tr(`Grupa nieformalna nie ma numeru (${formName ?? namePl}).`, `An informal group has no ${formName ?? nameEn}.`) }
  }
  const candidates = identifierFields(form).filter((f) => KINDS[concept].includes(f.def.kind) && (concept === 'eu_pic' ? f.def.id === 'eu_pic' : concept === 'eu_oid' ? f.def.id === 'eu_oid' : true))
  if (!form) return { concept, value: null, status: 'missing', needsConfirmation: false, note: tr('Wybierz w profilu kraj i formę prawną.', 'Choose your country and legal form in the profile.') }
  if (!candidates.length) {
    return { concept, value: null, status: 'not_applicable', needsConfirmation: false, note: tr(`${formName ?? namePl} nie występuje dla tej formy prawnej (${countryName(country)}).`, `${formName ?? nameEn} does not exist for this legal form (${countryName(country)}).`) }
  }
  const filled = candidates.map((f) => ({ f, v: getIdentifier(p, f.def).trim() })).filter((x) => x.v)
  if (!filled.length) {
    const optional = candidates.every((c) => c.requirement !== 'mandatory')
    return { concept, value: null, status: optional && concept === 'vat_id' ? 'not_applicable' : 'missing', needsConfirmation: false, note: optional ? tr(`Brak w profilu (${candidates.map((c) => c.def.pl).join(' / ')}) – uzupełnij, jeśli organizacja go ma.`, `Not in your profile (${candidates.map((c) => c.def.en).join(' / ')}) – add it if your organisation has one.`) : null }
  }
  const sameCountry = !formCountry || formCountry === country
  const text = filled.map(({ f, v }) => (sameCountry && filled.length === 1 ? v : `${f.def.local}: ${v}`)).join('; ')
  return {
    concept, value: text, status: 'filled', needsConfirmation: !sameCountry,
    note: sameCountry ? null : tr(`Formularz pyta o ${formName ?? namePl} (${countryName(formCountry!)}). Wasza organizacja jest zarejestrowana w kraju: ${countryName(country)} – wstawiono jej odpowiednik. Potwierdź u grantodawcy, że przyjmuje zagraniczną rejestrację.`, `The form asks for ${formName ?? nameEn} (${countryName(formCountry!)}). Your organisation is registered in ${countryName(country)} – we inserted its equivalent. Confirm with the funder that a foreign registration is accepted.`),
  }
}
