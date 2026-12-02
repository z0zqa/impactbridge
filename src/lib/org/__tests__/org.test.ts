import { afterEach, describe, expect, it } from 'vitest'
import { EU27, setRegion } from '@/lib/edition'
import { ORG_CONFIG, identifierById, legalFormById } from '@/lib/org/config'
import { CHECKSUMS } from '@/lib/org/checksums'
import { getIdentifier, identifierFields, missingMandatoryIdentifiers, normalizeIdentifier, profileLegalForm, setIdentifier, validateIdentifier } from '@/lib/org/profile-fields'
import { resolveConcept } from '@/lib/org/autofill'
import { suggestIdentifiers } from '@/lib/org/documents'
import { EMPTY_PROFILE } from '@/data/demoProfile'
import { missingProfile } from '@/forms/compose'
import type { OrgProfile } from '@/types'

afterEach(() => setRegion({ country: 'PL', lang: 'pl' }))
const P = (x: Partial<OrgProfile>): OrgProfile => ({ ...EMPTY_PROFILE, name: 'Org', ...x })

describe('konfiguracja 27 krajów', () => {
  it('każde państwo UE ma organy, formy prawne (w tym grupę nieformalną) i poprawne odwołania', () => {
    expect(new Set(Object.keys(ORG_CONFIG))).toEqual(EU27)
    for (const c of Object.values(ORG_CONFIG)) {
      expect(c.legalForms.some((f) => f.personality), c.country).toBe(true)
      expect(c.legalForms.some((f) => f.category === 'informal'), c.country).toBe(true)
      for (const f of c.legalForms) {
        expect(f.country).toBe(c.country)
        for (const r of f.identifiers) expect(identifierById(r.id), `${f.id} → ${r.id}`).toBeTruthy()
        // grupa nieformalna nigdy nie dostaje pól rejestrowych, podatkowych ani VAT
        if (f.category === 'informal') expect(f.identifiers.every((r) => identifierById(r.id)!.kind === 'eu')).toBe(true)
        // VAT nigdy nie jest obowiązkowy
        for (const r of f.identifiers) if (identifierById(r.id)!.kind === 'vat') expect(r.requirement, f.id).toBe('conditional')
      }
      for (const a of c.authorities) if (a.url) expect(a.url).toMatch(/^https:\/\//)
    }
  })
  it('przykład każdego identyfikatora spełnia własny format i cyfrę kontrolną', () => {
    for (const c of Object.values(ORG_CONFIG)) for (const d of c.identifiers) {
      const r = validateIdentifier(d, d.example)
      expect(['ok', 'unchecked'], `${d.id}: ${d.example} → ${r.status}`).toContain(r.status)
    }
  })
})

describe('cyfry kontrolne (algorytmy urzędowe, wynik = ostrzeżenie)', () => {
  it('poprawne i błędne numery', () => {
    expect(CHECKSUMS.pl_nip('5260250995')).toBe(true); expect(CHECKSUMS.pl_nip('5260250996')).toBe(false)
    expect(CHECKSUMS.luhn('732829320')).toBe(true); expect(CHECKSUMS.luhn('732829321')).toBe(false)
    expect(CHECKSUMS.iso7064_11_10('12345678903')).toBe(true); expect(CHECKSUMS.iso7064_11_10('12345678904')).toBe(false)
    expect(CHECKSUMS.be_mod97('0123456749')).toBe(true); expect(CHECKSUMS.be_mod97('0123456748')).toBe(false)
  })
  it('zła cyfra kontrolna → ostrzeżenie, nie blokada; format → podpowiedź z przykładem', () => {
    const nip = identifierById('pl_nip')!
    expect(validateIdentifier(nip, '526-025-09-96')).toMatchObject({ status: 'checksum' })
    expect(validateIdentifier(nip, '526-025-09-95').status).toBe('ok')
    expect(validateIdentifier(identifierById('fr_rna')!, '12345').status).toBe('format')
    expect(validateIdentifier(identifierById('de_stnr')!, '123/456/78901').status).toBe('unchecked')
    expect(normalizeIdentifier(identifierById('be_kbo')!, '0123.456.749')).toBe('0123456749')
  })
})

describe('formularz zależny od kraju i formy prawnej', () => {
  it('polska fundacja: KRS, NIP, REGON – bez numerów innych krajów', () => {
    const ids = identifierFields(profileLegalForm(P({ country: 'PL', orgType: 'fundacja' }))).map((f) => f.def.id)
    expect(ids).toEqual(expect.arrayContaining(['pl_krs', 'pl_nip', 'pl_regon']))
    expect(ids.some((i) => /^(de|fr|es|it)_/.test(i))).toBe(false)
  })
  it('niemiecki e.V.: numer VR, bez KRS/NIP/REGON; francuskie stowarzyszenie: RNA/SIREN/SIRET', () => {
    const de = identifierFields(legalFormById('de_ev')).map((f) => f.def.id)
    expect(de).toContain('de_vr'); expect(de.some((i) => i.startsWith('pl_'))).toBe(false)
    const fr = identifierFields(legalFormById('fr_asso')).map((f) => f.def.id)
    expect(fr).toEqual(expect.arrayContaining(['fr_rna', 'fr_siren', 'fr_siret']))
    expect(identifierFields(legalFormById('es_asociacion')).map((f) => f.def.id)).toEqual(expect.arrayContaining(['es_reg', 'es_nif']))
  })
  it('grupa nieformalna: żadnych numerów obowiązkowych; organizacja w rejestracji – zapis bez numerów', () => {
    expect(missingMandatoryIdentifiers(P({ country: 'PL', orgType: 'grupa_nieformalna' }))).toEqual([])
    expect(missingMandatoryIdentifiers(P({ country: 'DE', legalForm: 'de_ev', orgType: 'stowarzyszenie', registrationStatus: 'in_registration' }))).toEqual([])
    expect(missingMandatoryIdentifiers(P({ country: 'DE', legalForm: 'de_ev', orgType: 'stowarzyszenie' })).map((d) => d.id)).toEqual(['de_vr'])
  })
  it('dawne polskie pola KRS/NIP/REGON czytane i zapisywane zgodnie', () => {
    const p0 = P({ country: 'PL', orgType: 'fundacja', registrationNumber: '0000123456' })
    expect(getIdentifier(p0, identifierById('pl_krs')!)).toBe('0000123456')
    const p1 = setIdentifier(p0, identifierById('pl_nip')!, '5260250995')
    expect([p1.nip, p1.identifiers?.pl_nip]).toEqual(['5260250995', '5260250995'])
  })
})

describe('autouzupełnianie wniosku – bez mieszania krajów', () => {
  it('polski formularz, polska fundacja → KRS wprost', () => {
    expect(resolveConcept(P({ orgType: 'fundacja', registrationNumber: '0000123456' }), 'registration_id', 'PL')).toMatchObject({ value: '0000123456', status: 'filled', needsConfirmation: false })
  })
  it('polski formularz, niemiecki e.V. → numer VR z nazwą i do potwierdzenia (nie jako KRS)', () => {
    const p = P({ country: 'DE', legalForm: 'de_ev', orgType: 'stowarzyszenie', identifiers: { de_vr: 'VR 12345 (Amtsgericht Leipzig)' } })
    const r = resolveConcept(p, 'registration_id', 'PL')
    expect(r).toMatchObject({ status: 'filled', needsConfirmation: true })
    expect(r.value).toMatch(/^Vereinsregisternummer \(VR\): VR 12345/)
    expect(resolveConcept(p, 'statistical_id', 'PL').status).toBe('not_applicable')
    // brak REGON nie jest „brakiem w profilu” dla organizacji z Niemiec
    expect(missingProfile({ id: 'x', label: 'KRS, NIP, REGON', type: 'short', required: true, profile: ['registrationNumber', 'nip', 'regon'] }, p)).toEqual(['nip'])
  })
  it('francuskie stowarzyszenie: polskie pola nie zastępują RNA/SIRET', () => {
    const p = P({ country: 'FR', legalForm: 'fr_asso', orgType: 'stowarzyszenie', identifiers: { fr_rna: 'W751234567' } })
    expect(resolveConcept(p, 'registration_id', 'FR')).toMatchObject({ value: 'W751234567', needsConfirmation: false })
    expect(resolveConcept(p, 'registration_id', 'PL').value).toMatch(/RNA.*W751234567/)
  })
  it('grupa nieformalna: „nie dotyczy”, a z patronem – dane patrona do potwierdzenia', () => {
    expect(resolveConcept(P({ orgType: 'grupa_nieformalna' }), 'tax_id', 'PL').status).toBe('not_applicable')
    const r = resolveConcept(P({ orgType: 'grupa_nieformalna', fiscalSponsor: { name: 'Fundacja Patron', country: 'PL', registrationId: 'KRS 0000654321' } }), 'registration_id', 'PL')
    expect(r).toMatchObject({ status: 'filled', needsConfirmation: true })
    expect(r.value).toMatch(/Fundacja Patron/)
  })
  it('VAT nieobowiązkowy: brak numeru VAT nie jest brakiem', () => {
    expect(resolveConcept(P({ country: 'DE', legalForm: 'de_ev', orgType: 'stowarzyszenie' }), 'vat_id', 'DE').status).toBe('not_applicable')
  })
})

describe('dokumenty – propozycje numerów', () => {
  it('rozpoznaje numery kraju organizacji i nie zapisuje ich sama', () => {
    const s = suggestIdentifiers('Amtsgericht Leipzig, Vereinsregister VR 12345. Steuernummer 231/123/45678. USt-IdNr. DE123456789', 'DE')
    expect(s.map((x) => [x.identifierId, x.value])).toEqual(expect.arrayContaining([['de_vr', 'VR 12345'], ['de_ustid', 'DE123456789']]))
    expect(suggestIdentifiers('KRS: 0000123456, NIP 526-025-09-95', 'PL').map((x) => x.identifierId)).toEqual(expect.arrayContaining(['pl_krs', 'pl_nip']))
    expect(suggestIdentifiers('KRS: 0000123456', 'FR')).toEqual([])
  })
})
