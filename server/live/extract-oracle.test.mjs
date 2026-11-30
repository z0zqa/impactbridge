// Audyt z wyrocznią dla odczytu regulaminów: losowo składane zdania o ZNANEJ treści (uprawnieni, wykluczeni, obszar).
import { describe, expect, it } from 'vitest'
import { findApplicants, findRegion } from './extract.mjs'

const SEED = Number(process.env.ORACLE_SEED ?? 20261130)
const N = Number(process.env.ORACLE_N ?? 3000)
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 } }
const r = rng(SEED)
const pick = (xs) => xs[Math.floor(r() * xs.length)]
const shuffle = (xs) => [...xs].sort(() => r() - 0.5)

// etykieta → [mianownik, dopełniacz]
const FORMS = {
  'organizacje pozarządowe': ['organizacje pozarządowe', 'organizacji pozarządowych'],
  fundacje: ['fundacje', 'fundacji'],
  stowarzyszenia: ['stowarzyszenia', 'stowarzyszeń'],
  'stowarzyszenia zwykłe': ['stowarzyszenia zwykłe', 'stowarzyszeń zwykłych'],
  'grupy nieformalne': ['grupy nieformalne', 'grup nieformalnych'],
  'jednostki samorządu terytorialnego': ['jednostki samorządu terytorialnego', 'jednostek samorządu terytorialnego'],
  'spółdzielnie socjalne': ['spółdzielnie socjalne', 'spółdzielni socjalnych'],
}
const NOM_START = ['Oferty mogą składać', 'O dotację mogą ubiegać się', 'Wnioski mogą składać', 'Do konkursu mogą przystąpić', 'Wnioskodawcami mogą być']
const GEN_START = ['Konkurs skierowany jest do', 'Program jest adresowany do', 'Konkurs jest przeznaczony dla', 'Granty przeznaczone są dla']
const join = (xs) => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${pick(['i', 'oraz'])} ${xs[xs.length - 1]}`
const FILLER = ['Celem programu jest wzmocnienie społeczności lokalnych.', 'Regulamin został zatwierdzony przez Zarząd.', 'Szczegóły znajdują się w załączniku nr 2.', 'Zapraszamy do zapoznania się z dokumentacją.']
const VOIV = [['pomorskie', 'pomorskiego'], ['kujawsko-pomorskie', 'kujawsko-pomorskiego'], ['małopolskie', 'małopolskiego'], ['opolskie', 'opolskiego'], ['śląskie', 'śląskiego'], ['dolnośląskie', 'dolnośląskiego'], ['mazowieckie', 'mazowieckiego'], ['warmińsko-mazurskie', 'warmińsko-mazurskiego'], ['zachodniopomorskie', 'zachodniopomorskiego'], ['podlaskie', 'podlaskiego']]

describe(`odczyt regulaminów: ${N} losowych dokumentów o znanej treści (ziarno ${SEED})`, () => {
  it('uprawnieni i wykluczeni odczytani dokładnie; limity wniosków nie są wykluczeniem', () => {
    const bad = []
    for (let i = 0; i < N; i++) {
      const labels = Object.keys(FORMS)
      const pos = shuffle(labels).slice(0, 1 + Math.floor(r() * 3))
      const rest = labels.filter((l) => !pos.includes(l))
      const excl = r() < 0.4 ? [pick(rest)] : []
      const limitNoise = r() < 0.3 ? pick(pos) : null
      const gen = r() < 0.5
      let main = gen ? `${pick(GEN_START)} ${join(pos.map((l) => FORMS[l][1]))}` : `${pick(NOM_START)} ${join(pos.map((l) => FORMS[l][0]))}`
      const sentences = [pick(FILLER)]
      if (excl.length && r() < 0.5) main += `, z wyłączeniem ${FORMS[excl[0]][1]}`
      else if (excl.length) sentences.push(`${FORMS[excl[0]][0][0].toUpperCase()}${FORMS[excl[0]][0].slice(1)} nie mogą ubiegać się o dotację w tym konkursie.`)
      sentences.splice(1, 0, `${main}.`)
      if (limitNoise) sentences.push(`${FORMS[limitNoise][0][0].toUpperCase()}${FORMS[limitNoise][0].slice(1)} nie mogą złożyć więcej niż jednego wniosku.`)
      sentences.push(pick(FILLER))
      const text = sentences.join(' ')
      const got = findApplicants(text).map((a) => a.label).sort()
      const want = [...pos, ...excl.map((x) => `wyłączone: ${x}`)].sort()
      if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${JSON.stringify(got)} ≠ ${JSON.stringify(want)}\n      „${text}”`)
    }
    if (bad.length) console.log(`\n✗ wnioskodawcy: ${bad.length}/${N}\n  ${bad.slice(0, 8).join('\n  ')}`)
    expect(bad.length).toBe(0)
  })
  it('obszar naboru: województwo z kontekstu naboru, bez zgadywania z siedziby i historii', () => {
    const bad = []
    for (let i = 0; i < N; i++) {
      const [nom, gen] = pick(VOIV)
      const [onom, ogen] = pick(VOIV.filter((v) => v[0] !== nom))
      const kind = pick(['voiv', 'voiv', 'nation', 'noise'])
      const call = kind === 'voiv' ? pick([`Konkurs skierowany jest do organizacji z terenu województwa ${gen}.`, `O dotację mogą ubiegać się stowarzyszenia z województwa ${gen}.`, `Projekty muszą być realizowane na terenie województwa ${gen}; wnioski składają fundacje.`])
        : kind === 'nation' ? pick(['Program ma charakter ogólnopolski.', 'Konkurs ma charakter ogólnopolski i jest skierowany do organizacji pozarządowych.', 'O dotację mogą ubiegać się organizacje z terenu całej Polski.'])
        : pick(['Zapraszamy do udziału.', 'Termin składania wniosków upływa 15 stycznia.'])
      // szum: siedziba grantodawcy i historia w innym województwie – nie mogą wpływać na wynik
      const noise = shuffle([`Fundacja ma siedzibę w województwie ${onom.replace(/ie$/, 'im')}.`, `Od 2005 roku działamy na terenie województwa ${ogen}.`, pick(FILLER)]).slice(0, 2)
      const text = shuffle([call, ...noise]).join(' ')
      const got = findRegion(text)?.region ?? null
      const want = kind === 'voiv' ? `województwo ${nom}` : kind === 'nation' ? 'cała Polska' : null
      if (got !== want) bad.push(`${got} ≠ ${want}\n      „${text}”`)
    }
    if (bad.length) console.log(`\n✗ obszar: ${bad.length}/${N}\n  ${bad.slice(0, 8).join('\n  ')}`)
    expect(bad.length).toBe(0)
  })
})
