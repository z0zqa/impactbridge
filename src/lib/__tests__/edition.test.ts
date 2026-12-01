import { afterEach, describe, expect, it } from 'vitest'
import { countryName, currency, EU27, isEU, locale, setEdition, tr } from '@/lib/edition'
import { AREA_LABELS, ORG_TYPE_LABELS, orgTypesForEdition } from '@/lib/labels'
import { formatPLN } from '@/lib/format'

afterEach(() => setEdition('pl'))
describe('edycje', () => {
  it('domyślnie polska; nieznana wartość → polska', () => {
    expect(isEU()).toBe(false)
    setEdition('xx'); expect(isEU()).toBe(false)
  })
  it('europejska: angielskie teksty, etykiety, euro i locale en-GB', () => {
    setEdition('eu')
    expect(tr('Zapisz', 'Save')).toBe('Save')
    expect(ORG_TYPE_LABELS.fundacja).toBe('Foundation')
    expect(Object.values(AREA_LABELS)).toContain('Older people')
    expect([currency(), locale()]).toEqual(['EUR', 'en-GB'])
    expect(formatPLN(40000)).toMatch(/€\s?40,000/)
    expect(orgTypesForEdition()).not.toContain('stowarzyszenie_zwykle')
  })
  it('polska: bez zmian', () => {
    expect(ORG_TYPE_LABELS.stowarzyszenie_zwykle).toBe('Stowarzyszenie zwykłe')
    expect(formatPLN(40000)).toMatch(/40\s000\s?zł/)
  })
  it('kraje: 27 państw UE i nazwy', () => {
    expect(EU27.size).toBe(27)
    expect(countryName('PT')).toBe('Portugal')
  })
})
