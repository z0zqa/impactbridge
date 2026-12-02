import { afterEach, describe, expect, it } from 'vitest'
import { countryName, currency, currentCountry, currentLang, edition, EU27, isEU, loadRegion, locale, regionChosen, saveRegion, setRegion, tr } from '@/lib/edition'
import { AREA_LABELS, ORG_TYPE_LABELS, orgTypesForEdition } from '@/lib/labels'
import { formatPLN, deadlineLabel, isoFromToday } from '@/lib/format'
import { PROFILE_STEPS } from '@/lib/profile'
import { STATUS_LABELS } from '@/lib/live/types'

// środowisko testów to node – prosta atrapa localStorage
const mem = new Map<string, string>()
Object.assign(globalThis, { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } })

afterEach(() => { setRegion({ country: 'PL', lang: 'pl' }); try { localStorage.removeItem('ib_region') } catch { /* brak localStorage w środowisku testów */ } })

describe('region: kraj i język', () => {
  it('domyślnie Polska po polsku; nieznany kraj (spoza UE) → Polska', () => {
    expect([isEU(), currentCountry(), currentLang()]).toEqual([false, 'PL', 'pl'])
    setRegion({ country: 'US' }); expect(currentCountry()).toBe('PL')
    setRegion({ country: 'GB' }); expect(currentCountry()).toBe('PL')
  })
  it('inny kraj UE → edycja europejska, domyślnie po angielsku, euro i locale en-GB', () => {
    setRegion({ country: 'pt' })
    expect([edition(), currentCountry(), currentLang(), currency(), locale()]).toEqual(['eu', 'PT', 'en', 'EUR', 'en-GB'])
    expect(tr('Zapisz', 'Save')).toBe('Save')
    expect(ORG_TYPE_LABELS.fundacja).toBe('Foundation')
    expect(Object.values(AREA_LABELS)).toContain('Older people')
    expect(formatPLN(40000)).toMatch(/€\s?40,000/)
    expect(orgTypesForEdition()).not.toContain('stowarzyszenie_zwykle')
    expect(STATUS_LABELS.OPEN).toBe('Open')
    expect(deadlineLabel(isoFromToday(3))).toBe('in 3 days')
  })
  it('język niezależny od kraju: Niemcy po polsku, Polska po angielsku', () => {
    setRegion({ country: 'DE', lang: 'pl' })
    expect([isEU(), currentLang(), ORG_TYPE_LABELS.fundacja, currency()]).toEqual([true, 'pl', 'Fundacja', 'EUR'])
    setRegion({ country: 'PL', lang: 'en' })
    expect([isEU(), ORG_TYPE_LABELS.fundacja, currency()]).toEqual([false, 'Foundation', 'PLN'])
  })
  it('polska edycja: bez zmian', () => {
    expect(ORG_TYPE_LABELS.stowarzyszenie_zwykle).toBe('Stowarzyszenie zwykłe')
    expect(formatPLN(40000)).toMatch(/40\s000\s?zł/)
  })
  it('profil: poza Polską kraj zamiast województwa i bez REGON-u', () => {
    const keys = () => PROFILE_STEPS[0].fields.map((f) => f.key)
    expect(keys()).toContain('voivodeship'); expect(keys()).not.toContain('country')
    setRegion({ country: 'FR' })
    expect(keys()).toContain('country'); expect(keys()).not.toContain('voivodeship'); expect(keys()).not.toContain('regon')
    expect(PROFILE_STEPS[0].title).toBe('Basic information')
  })
  it('zapis wyboru przeżywa ponowne wczytanie; bez zapisu – ekran wyboru', () => {
    loadRegion(null); expect(regionChosen()).toBe(false)
    saveRegion({ country: 'IE', lang: 'en' })
    setRegion({ country: 'PL', lang: 'pl' })
    loadRegion(null)
    expect([regionChosen(), currentCountry(), currentLang()]).toEqual([true, 'IE', 'en'])
  })
  it('kraje: tylko 27 państw UE, nazwy w języku interfejsu', () => {
    expect(EU27.size).toBe(27)
    expect(EU27.has('NO')).toBe(false)
    expect(countryName('PT')).toBe('Portugalia')
    setRegion({ country: 'PT' })
    expect(countryName('PT')).toBe('Portugal')
  })
})
