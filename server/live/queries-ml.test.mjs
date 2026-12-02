/** Rozpoznawanie tematu projektu opisanego w języku kraju organizacji (12 języków UE) + brak fałszywych trafień w PL/EN. */
import { describe, expect, it } from 'vitest'
import { conceptsInText, interpret } from './queries.mjs'

const CASES = [
  ['FR', 'Accompagnement numérique des personnes âgées isolées', ['seniorzy', 'cyfrowe']],
  ['IT', 'Laboratori per giovani su cittadinanza attiva e volontariato', ['mlodziez', 'wolontariat', 'obywatelskie']],
  ['DE', 'Digitale Bildung für Seniorinnen und Senioren', ['seniorzy', 'cyfrowe', 'edukacja']],
  ['DE', 'Inklusive Sportangebote für Kinder mit Behinderung', ['dzieci', 'wlaczenie']],
  ['ES', 'Huerto comunitario y educación ambiental', ['srodowisko', 'edukacja']],
  ['PT', 'Horta comunitária e educação ambiental para crianças', ['dzieci', 'srodowisko', 'edukacja']],
  ['NL', 'Buurtproject voor jongeren en vrijwilligerswerk', ['mlodziez', 'lokalne', 'wolontariat']],
  ['SE', 'Fritidsverksamhet för unga i förorten', ['mlodziez', 'lokalne']],
  ['DK', 'Frivillige aktiviteter for ældre i landsbyen', ['wolontariat', 'seniorzy', 'lokalne']],
  ['CZ', 'Volnočasové aktivity pro děti a mládež v obci', ['dzieci', 'mlodziez', 'lokalne']],
  ['SK', 'Dobrovoľnícky program pre mladých a seniorov', ['wolontariat', 'seniorzy']],
  ['RO', 'Educație pentru tineri și protecția mediului', ['mlodziez', 'edukacja', 'srodowisko']],
  ['HU', 'Közösségi kert és környezeti nevelés gyerekeknek', ['dzieci', 'lokalne', 'srodowisko']],
]

describe('tematy w językach UE', () => {
  it.each(CASES)('%s: „%s” → %j', (country, text, want) => {
    const got = interpret({ text, filters: { country } }).concepts.map((c) => c.id)
    for (const w of want) expect(got).toContain(w)
  })
  it('zapytanie do API UE zawiera temat projektu (nie ogólne „civil society organisations”)', () => {
    for (const [country, text] of CASES) expect(interpret({ text, filters: { country } }).queries.en[0]).not.toBe('civil society organisations')
  })
  it('brak fałszywych trafień w tekstach polskich i angielskich', () => {
    for (const t of ['medium-sized enterprises', 'Obecnie realizujemy projekt', 'cykl szkoleń dla kadry', 'konstrukcja budżetu', 'deportation proceedings', 'a taller building', 'Laboratory equipment', 'Rinderzucht und Landwirtschaft', 'Kraina Baśni', 'zaimek']) expect(conceptsInText(t), t).toEqual([])
  })
  it('polski wzorzec „AI” tylko jako osobne słowo', () => {
    expect(interpret({ text: 'Kraina daily paintball', filters: {} }).concepts.map((c) => c.id)).not.toContain('cyfrowe')
    expect(interpret({ text: 'warsztaty o AI dla seniorów', filters: {} }).concepts.map((c) => c.id)).toContain('cyfrowe')
  })
})

describe('zapytanie w języku kraju używa słów użytkownika, nie angielskich tematów', () => {
  it.each([
    ['FR', 'Accompagnement numérique des personnes âgées isolées', /appel à projets associations .*personnes âgées/],
    ['IT', 'Laboratori per giovani su cittadinanza attiva e volontariato', /bando associazioni terzo settore .*giovani/],
    ['SE', 'Fritidsverksamhet för unga i förorten', /föreningar .*unga/],
  ])('%s', (country, text, re) => {
    const q = interpret({ text, filters: { country } }).queries.national
    expect(q.some((x) => re.test(x))).toBe(true)
    expect(q.find((x) => re.test(x))).not.toMatch(/senior citizens|youth|social inclusion/)
  })
})
