/** Uprawnieni wnioskodawcy w językach UE: kategorie i wykluczenia (bez tego zagraniczne nabory dawały fałszywe odrzucenia). */
import { describe, expect, it } from 'vitest'
import { normalizeApplicants } from './extract.mjs'

describe('uprawnieni w językach UE', () => {
  it.each([
    ['Vereine und gemeinnützige Organisationen', ['organizacje pozarządowe', 'stowarzyszenia']],
    ['associations loi 1901', ['stowarzyszenia']],
    ['enti del Terzo settore e associazioni', ['organizacje pozarządowe', 'stowarzyszenia']],
    ['asociaciones y fundaciones', ['fundacje', 'stowarzyszenia']],
    ['schools, associations and local authorities', ['stowarzyszenia', 'jednostki samorządu terytorialnego', 'szkoły i placówki oświatowe']],
    ['Stiftungen, Schulen und Kommunen', ['fundacje', 'jednostki samorządu terytorialnego', 'szkoły i placówki oświatowe']],
    ['spolky a nadace', ['fundacje', 'stowarzyszenia']],
    ['non-profit organisations', ['organizacje pozarządowe']],
    ['groupes informels d’habitants', ['grupy nieformalne']],
  ])('%s', (t, want) => expect(normalizeApplicants([t]).sort()).toEqual([...want].sort()))

  it.each([
    'Vereine und Stiftungen. Unternehmen sind ausgeschlossen.',
    'associations, à l’exclusion des entreprises',
    'associazioni; le imprese non sono ammesse',
    'asociaciones, excepto empresas',
    'Vereine, mit Ausnahme von Unternehmen',
    'Eligible: NGOs. Companies are excluded.',
  ])('wykluczenie: %s', (t) => {
    const r = normalizeApplicants([t])
    expect(r).toContain('wyłączone: przedsiębiorstwa')
    expect(r).not.toContain('przedsiębiorstwa')
  })
})

import { findAmounts, findDates } from './extract.mjs'
describe('daty i kwoty w językach UE', () => {
  it.each([
    ['Antragsfrist: 5. März 2027, 12:00 Uhr', [2027, 3, 5, '12:00']],
    ['Date limite : 15 janvier 2027 à 12h00', [2027, 1, 15, '12:00']],
    ['Scadenza: 19/11/2026 ore 12:00', [2026, 11, 19, '12:00']],
    ['Plazo hasta el 3 de febrero de 2027', [2027, 2, 3, null]],
    ['prazo até 1 de março de 2027', [2027, 3, 1, null]],
    ['uiterlijk 15 januari 2027', [2027, 1, 15, null]],
    ['Sista ansökningsdag 1 mars 2027', [2027, 3, 1, null]],
    ['Uzávěrka žádostí: 3. 12. 2026', [2026, 12, 3, null]],
    ['Termin składania ofert: 5 marca 2027 r., godz. 16:00', [2027, 3, 5, '16:00']],
  ])('%s', (t, [y, m, d, time]) => expect(findDates(t)[0]).toMatchObject({ y, m, d, time }))
  it('kwota z kropką nie staje się godziną', () => expect(findDates('5 marca 2027 r. 10.000 zł')[0].time).toBeNull())
  it.each([
    ['Die Förderung beträgt bis zu 30.000 Euro pro Projekt.', 30000, 'EUR'],
    ['La subvention est plafonnée à 15 000 € par projet.', 15000, 'EUR'],
    ['Il contributo è fino a 20.000 euro.', 20000, 'EUR'],
    ['Bidrag om högst 500 000 kronor per projekt.', 500000, 'SEK'],
    ['Grant: up to €60,000 per project.', 60000, 'EUR'],
    ['Příspěvek až 200 000 Kč na projekt.', 200000, 'CZK'],
    ['Dotacja do 10 000 zł.', 10000, 'PLN'],
    ['Dotacja do 1.500.000 zł', 1500000, 'PLN'],
  ])('%s', (t, max, currency) => expect(findAmounts(t)).toMatchObject({ max, currency }))
})

import { extractFromDocument } from './extract.mjs'
describe('termin naboru ze strony w języku kraju', () => {
  it.each([
    ['Bidrag för unga.\nSista ansökningsdag: 2027-02-18', '2027-02-18'],
    ['Appel à projets 2027. Date limite de dépôt des dossiers : 15 janvier 2027 à 12h00', '2027-01-15T11:00'],
    ['Antragsfrist für Jugendbegegnungen: 5. März 2027, 12:00 Uhr', '2027-03-05T11:00'],
    ['Bando 2027 – scadenza 19/11/2026 ore 12:00', '2026-11-19T11:00'],
  ])('%s', (text, iso) => expect(extractFromDocument({ text, url: 'https://example.org' }).deadline).toContain(iso))
})

describe('termin po słowach „bis zum”, „entro il”, „avant le”, „hasta el”; data publikacji to nie termin', () => {
  it.each([
    ['Il formulario deve essere inviato online entro il 23 febbraio 2026 (ore 13.00).', '2026-02-23'],
    ['Anträge können bis zum 31. Januar 2027 eingereicht werden.', '2027-01-31'],
    ['Dossier de candidature à déposer avant le 15 mars 2027.', '2027-03-15'],
    ['Solicitudes hasta el 3 de febrero de 2027.', '2027-02-03'],
  ])('%s', (text, d) => expect(extractFromDocument({ text, url: 'https://example.org' }).deadline).toContain(d))
  it('„Publié le 22/06/2026” nie jest terminem', () => expect(extractFromDocument({ text: 'Appel à projets. Publié le 22/06/2026', url: 'https://example.org' }).deadline).toBeNull())
})
