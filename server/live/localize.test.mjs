/** Rekordy naborów w odpowiedzi dla interfejsu angielskiego: żadnych polskich tekstów generowanych przez serwer. */
import { describe, expect, it } from 'vitest'
import { determineStatus } from './status.mjs'
import { alertText } from './db.mjs'
import { alertToEn, datesToEn, localizeOpp, reasonToEn } from './localize.mjs'

const POLISH = /[ąęśćżźńłóĄĘŚĆŻŹŃŁÓ]|\b(nabór|naboru|termin|składania|minął|źródło|oficjalne|czas warszawski|projekt|zmiana|było|jest)\b/i
const now = new Date('2026-12-02T12:00:00Z')
const STATUS_CASES = [
  { official: false },
  { official: true, cancelled: true },
  { official: true, deadline: '2026-04-03T21:59:00Z' },
  { official: true, deadline: '2027-03-05T11:00:00Z', opening_date: '2027-01-10T08:00:00Z' },
  { official: true, deadline: '2027-03-05T11:00:00Z', opening_date: '2026-10-01T08:00:00Z' },
  { official: true, deadline: '2027-03-05T11:00:00Z' },
  { official: true, closed: true },
  { official: true, opening_date: '2027-01-10T08:00:00Z' },
  { official: true },
]

describe('powód statusu po angielsku – każda gałąź determineStatus', () => {
  it.each(STATUS_CASES.map((c, i) => [i, c]))('przypadek %i', (_, c) => {
    const pl = determineStatus(c, now).reason
    const en = reasonToEn(`${pl} Status w oficjalnym API portalu: OPEN.`)
    expect(en, en).not.toMatch(POLISH)
    expect(en).not.toBe(pl)
  })
  it('data i godzina po angielsku', () => expect(reasonToEn('Termin składania (3 kwietnia 2026 23:59, czas warszawski) już minął.')).toBe('The submission deadline (3 April 2026, 23:59, Warsaw time) has passed.'))
  it('daty liczbowe', () => expect(datesToEn('03.04.2026, 23:59')).toBe('3 April 2026, 23:59'))
})

describe('rekord naboru UE (Funding & Tenders) po angielsku', () => {
  const ec = {
    programme_name: 'Cyfrowa Europa', institution: 'Beneficjent projektu UE (projekt PHORTIFY)', status_reason: 'Oficjalne źródło podaje termin składania 5 marca 2027 12:00 (nabór od 10 stycznia 2027 09:00). Status w oficjalnym API portalu: OPEN.',
    submission_method: 'Zgodnie z ogłoszeniem organizatora naboru kaskadowego (szczegóły na stronie naboru w Funding & Tenders Portal).', own_contribution: 'nie jest wymagany',
    conflicts: [{ field: 'deadline', values: [], resolution: 'Przyjęto wartość ze strony naboru grantodawcy (źródło oficjalne).' }],
    alerts: [{ kind: 'zmiana', message: alertText({ call_name: 'X', currency: 'PLN' }, 'deadline', '2027-03-05T11:00:00Z', '2027-03-12T11:00:00Z') }, { kind: 'odswiezenie', message: 'Nie udało się odświeżyć źródła – dane mogą być nieaktualne. Sprawdź nabór na stronie grantodawcy.' }],
    field_evidence: { deadline: { quote: 'Termin składania wniosków: 5 marca 2027', url: 'https://x' } },
  }
  it('pola generowane przez serwer po angielsku, dowody bez zmian', () => {
    const o = localizeOpp(ec, 'en')
    for (const k of ['programme_name', 'institution', 'status_reason', 'submission_method', 'own_contribution']) expect(o[k], `${k}: ${o[k]}`).not.toMatch(POLISH)
    expect(o.programme_name).toBe('Digital Europe')
    expect(o.institution).toBe('EU project beneficiary (project PHORTIFY)')
    expect(o.conflicts[0].resolution).not.toMatch(POLISH)
    for (const a of o.alerts) expect(a.message, a.message).not.toMatch(POLISH)
    expect(o.field_evidence).toEqual(ec.field_evidence)
  })
  it('po polsku bez zmian', () => expect(localizeOpp(ec, 'pl')).toBe(ec))
  it('alert o zmianie kwoty', () => expect(alertToEn(alertText({ call_name: 'X', currency: 'PLN' }, 'grant_max', 10000, 20000))).toMatch(/^“X” – change: maximum grant \(was: PLN 10.000, now: PLN 20.000\)\.$/))
})

describe('instytucje i rozbieżności', () => {
  it('nazwa z katalogu z wersją angielską', () => expect(localizeOpp({ institution: 'Międzynarodowy Fundusz Wyszehradzki' }, 'en').institution).toBe('International Visegrad Fund'))
  it('rozbieżność z agregatorem', () => expect(localizeOpp({ conflicts: [{ field: 'deadline', values: [], resolution: 'Przyjęto wartość ze źródła oficjalnego; agregator podaje inną datę.' }] }, 'en').conflicts[0].resolution).not.toMatch(POLISH))
  it('nazwa własna bez wersji angielskiej zostaje w oryginale', () => expect(localizeOpp({ institution: 'Narodowy Instytut Wolności – CRSO' }, 'en').institution).toBe('Narodowy Instytut Wolności – CRSO'))
})
