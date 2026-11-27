import { describe, expect, it } from 'vitest'
import { DEMO_PROFILE, EMPTY_PROFILE } from '@/data/demoProfile'
import { OPPORTUNITIES, getOpportunity } from '@/data/opportunities'
import { matchOpportunity } from '@/lib/matching'
import { demoProvider } from '@/lib/ai/demoProvider'
import { createDraft, emptyContent, runQualityCheck, sectionStatus } from '@/lib/application'
import { SECTIONS } from '@/data/sections'
import { BEST_PRACTICES } from '@/data/bestPractices'
import { evaluateSectionPractices } from '@/lib/practices'
import { evaluatePathways } from '@/lib/legal'
import { spheresForAreas } from '@/data/legal'
import { formToHtml, formToText } from '@/forms/export'
import { getForm, formProgress, composeField, evaluateRules, neededInfo, fieldStatus, budgetTable, allFields, shorten } from '@/forms'
import type { ProjectContent } from '@/types'
import { skeletonToDraft } from '@/components/PatternBox'
import { invoiceDescription } from '@/lib/invoice'

const op = (id: string) => getOpportunity(id)!

describe('dopasowanie', () => {
  it('wszystkie nabory są oznaczone jako demonstracyjne', () => {
    expect(OPPORTUNITIES.length).toBeGreaterThanOrEqual(3)
    expect(OPPORTUNITIES.every((o) => o.isDemo)).toBe(true)
  })

  it('grupa nieformalna: z partnerem / samodzielnie / niedozwolone', () => {
    expect(matchOpportunity(DEMO_PROFILE, op('aktywne-dziecinstwo')).informalGroup.mode).toBe('with_partner')
    expect(matchOpportunity(DEMO_PROFILE, op('sasiedzka-przestrzen')).informalGroup.mode).toBe('direct')
    expect(matchOpportunity(DEMO_PROFILE, op('zielona-mobilnosc')).informalGroup.mode).toBe('not_eligible')
  })

  it('wysoka trafność nie oznacza kwalifikowalności – wymogi są oceniane osobno', () => {
    const m = matchOpportunity(DEMO_PROFILE, op('zielona-mobilnosc'))
    expect(m.eligibility).toBe('niespelnione')
    expect(m.checks.find((c) => c.id === 'legal')?.status).toBe('niespelnione')
  })

  it('kwota powyżej maksimum jest flagowana jako niespełniona', () => {
    const m = matchOpportunity(DEMO_PROFILE, op('lokalne-iskry'))
    expect(m.checks.find((c) => c.id === 'amount')?.status).toBe('niespelnione')
  })

  it('brak danych w profilu → „do weryfikacji”, nigdy „spełnione”', () => {
    const m = matchOpportunity(EMPTY_PROFILE, op('aktywne-dziecinstwo'))
    for (const id of ['legal', 'amount', 'duration', 'own']) expect(m.checks.find((c) => c.id === id)?.status).toBe('do_weryfikacji')
    expect(m.eligibility).not.toBe('wstepnie_ok')
  })

  it('wynik reaguje na zmiany profilu', () => {
    const base = matchOpportunity(DEMO_PROFILE, op('senior-w-ruchu')).score
    const changed = matchOpportunity({ ...DEMO_PROFILE, areas: ['seniorzy', 'zdrowie'], orgType: 'fundacja' }, op('senior-w-ruchu')).score
    expect(changed).toBeGreaterThan(base)
  })

  it('wymogi ręczne zawsze wymagają weryfikacji', () => {
    const m = matchOpportunity(DEMO_PROFILE, op('aktywne-dziecinstwo'))
    const manual = m.checks.filter((c) => c.id.startsWith('manual-'))
    expect(manual.length).toBeGreaterThan(0)
    expect(manual.every((c) => c.status === 'do_weryfikacji')).toBe(true)
  })
})

describe('asystent demonstracyjny – zabezpieczenia', () => {
  const o = op('aktywne-dziecinstwo')
  const draft = createDraft(o, DEMO_PROFILE)

  it('propozycje nie zawierają liczb spoza profilu (poza datami)', async () => {
    for (const s of SECTIONS) {
      const res = await demoProvider.draftAnswer({ profile: DEMO_PROFILE, opportunity: o, sectionId: s.id, answer: '', draft })
      const gaps = await demoProvider.findGaps({ profile: DEMO_PROFILE, opportunity: o, sectionId: s.id, answer: res.content, draft })
      expect(gaps.find((g) => g.label === 'Liczby spoza profilu'), `sekcja ${s.id}`).toBeUndefined()
    }
  })

  it('brakujące dane oznaczane są jako [UZUPEŁNIJ]', async () => {
    const res = await demoProvider.draftAnswer({ profile: DEMO_PROFILE, opportunity: o, sectionId: 'target', answer: '', draft })
    expect(res.content).toContain('[UZUPEŁNIJ:')
  })

  it('partner wymagany → nie wymyślamy partnera, tylko oznaczamy do weryfikacji', async () => {
    const res = await demoProvider.draftAnswer({ profile: DEMO_PROFILE, opportunity: o, sectionId: 'team', answer: '', draft })
    expect(res.content).toMatch(/\[UZUPEŁNIJ: nazwa partnera\]/)
    expect(res.content).toContain('[DO WERYFIKACJI:')
  })

  it('wykrywa niepotwierdzone twierdzenia i liczby', async () => {
    const gaps = await demoProvider.findGaps({ profile: DEMO_PROFILE, opportunity: o, sectionId: 'problem', answer: 'Mamy wieloletnie doświadczenie, a badania pokazują, że 87% dzieci nie ma roweru.', draft })
    const labels = gaps.map((g) => g.label)
    expect(labels).toContain('Liczby spoza profilu')
    expect(labels).toContain('Twierdzenie o doświadczeniu organizacji')
    expect(labels).toContain('Dane statystyczne lub wyniki badań')
  })

  it('propozycja AI bez potwierdzenia wymaga weryfikacji', () => {
    expect(sectionStatus({ content: 'Treść bez znaczników', origin: 'ai', confirmed: false })).toBe('wymaga_weryfikacji')
    expect(sectionStatus({ content: 'Treść bez znaczników', origin: 'ai', confirmed: true })).toBe('gotowe')
    expect(sectionStatus({ content: 'x [UZUPEŁNIJ: a]', origin: 'user', confirmed: true })).toBe('wymaga_uzupelnienia')
  })
})

describe('wniosek i kontrola jakości', () => {
  it('pusty wniosek ma niski postęp i braki w kontroli', () => {
    const o = op('aktywne-dziecinstwo')
    const d = createDraft(o, DEMO_PROFILE)
    expect(formProgress(getForm(o.formId), d, { profile: DEMO_PROFILE, content: emptyContent(), opportunity: o }).pct).toBeLessThan(30)
    const q = runQualityCheck(d, o, DEMO_PROFILE)
    expect(q.find((i) => i.id === 'problem')?.status).toBe('brak_informacji')
    expect(q.find((i) => i.id === 'documents')?.status).toBe('brak_informacji')
  })

  it('załączniki tylko dla grup nieformalnych nie dotyczą fundacji', () => {
    const d = createDraft(op('sasiedzka-przestrzen'), { ...DEMO_PROFILE, orgType: 'fundacja' })
    expect(d.attachments['oswiadczenie-grupy']).toBe('nie_dotyczy')
  })
})

describe('dobre praktyki z poradników', () => {
  const o = getOpportunity('aktywne-dziecinstwo')!
  const draft = createDraft(o, DEMO_PROFILE)
  const ctx = (sectionId: Parameters<typeof evaluateSectionPractices>[0]['sectionId'], answer: string) => ({ profile: DEMO_PROFILE, opportunity: o, sectionId, answer, draft })

  it('każda praktyka ma źródło ze stroną', () => {
    expect(BEST_PRACTICES.length).toBeGreaterThan(20)
    for (const p of BEST_PRACTICES) {
      expect(p.refs.length, p.id).toBeGreaterThan(0)
      for (const r of p.refs) expect(r.pages.length, p.id).toBeGreaterThan(0)
    }
  })

  it('słaby budżet bez rozeznania cen i bez powiązania z działaniami → do poprawy', () => {
    const fb = evaluateSectionPractices(ctx('budget', 'Zakup narzędzi 5000 zł.'))
    expect(fb.find((f) => f.label.includes('Stawki rynkowe'))?.status).toBe('popraw')
    expect(fb.every((f) => f.source)).toBe(true)
  })

  it('zakładanie 100% w wskaźnikach jest flagowane', () => {
    const fb = evaluateSectionPractices(ctx('indicators', '1. 100% uczestników nauczy się naprawiać rower – lista obecności, wartość bazowa 0'))
    expect(fb.find((f) => f.label.includes('100%'))?.status).toBe('popraw')
  })

  it('propozycje asystenta są zgodne z praktykami strukturalnymi', async () => {
    const ind = await demoProvider.draftAnswer(ctx('indicators', ''))
    expect(ind.content).toMatch(/wartość bazowa/)
    expect(ind.content).toMatch(/test lub ankieta przed i po zajęciach, uzupełnione rozmowami/)
    const team = await demoProvider.draftAnswer(ctx('team', ''))
    expect(team.content).not.toMatch(/imię i nazwisko|imiona i nazwiska/)
    const risks = await demoProvider.draftAnswer(ctx('risks', ''))
    expect(risks.content).toMatch(/Prawdopodobieństwo/)
    expect(risks.content).toMatch(/Reakcja, jeśli wystąpi/)
  })

  it('remont niekwalifikowany → propozycja wskazuje potrzebę innego źródła finansowania', async () => {
    const iskry = getOpportunity('lokalne-iskry')!
    const res = await demoProvider.draftAnswer({ profile: DEMO_PROFILE, opportunity: iskry, sectionId: 'budget', answer: '', draft: createDraft(iskry, DEMO_PROFILE) })
    expect(res.content).toMatch(/Źródło finansowania prac remontowych/)
  })

  it('kontrola jakości zawiera ocenę dobrych praktyk ze źródłami', () => {
    const d = { ...draft, sections: { ...draft.sections, budget: { content: 'Zakup narzędzi 5000 zł', origin: 'user' as const, confirmed: true } } }
    const q = runQualityCheck(d, o, DEMO_PROFILE).find((i) => i.id === 'practices')!
    expect(q.status).toBe('do_poprawy')
    expect(q.fixes.some((f) => f.includes('źródło: Podręcznik PROO'))).toBe(true)
  })
})

describe('limity znaków', () => {
  it('propozycje dla scenariusza demo mieszczą się w limitach sekcji', async () => {
    for (const id of OPPORTUNITIES.map((o) => o.id)) {
      const o = getOpportunity(id)!
      const d = createDraft(o, DEMO_PROFILE)
      for (const s of SECTIONS) {
        const res = await demoProvider.draftAnswer({ profile: DEMO_PROFILE, opportunity: o, sectionId: s.id, answer: '', draft: d })
        expect(res.content.length, `${id}/${s.id}: ${res.content.length}/${s.charLimit}`).toBeLessThanOrEqual(s.charLimit)
      }
    }
  })
})

describe('wiedza prawna', () => {
  it('grupa nieformalna: inicjatywa lokalna dostępna, mały grant tylko przez organizację', () => {
    const paths = evaluatePathways(DEMO_PROFILE)
    expect(paths.find((p) => p.id === 'inicjatywa-lokalna')?.fit).toBe('dostepna')
    expect(paths.find((p) => p.id === 'maly-grant')?.fit).toBe('przez_organizacje')
  })

  it('fundacja z projektem powyżej 10 000 zł: mały grant tylko dla części projektu', () => {
    const paths = evaluatePathways({ ...DEMO_PROFILE, orgType: 'fundacja' })
    expect(paths.find((p) => p.id === 'maly-grant')?.fit).toBe('czesciowo')
  })

  it('sfery pożytku publicznego wynikają z obszarów profilu', () => {
    expect(spheresForAreas(['dzieci', 'spolecznosc'])).toEqual(['13', '15'])
  })

  it('eksport oferty ma sekcje I–VII i nie zaznacza oświadczeń', () => {
    const o = getOpportunity('aktywne-dziecinstwo')!
    const html = formToHtml(getForm('oferta-2018'), createDraft(o, DEMO_PROFILE), { profile: DEMO_PROFILE, content: emptyContent(), opportunity: o })
    for (const h of ['I. Podstawowe', 'II. Dane oferenta', 'III. Opis zadania', 'IV. Charakterystyka', 'V. Kalkulacja', 'VI. Inne', 'VII. Oświadczenia']) expect(html).toContain(h)
    expect(html).toContain('☐ do zaznaczenia samodzielnie')
    expect(html).not.toContain('☑')
    expect(html).toContain('NIE JEST TO AKTUALNY NABÓR')
  })
})

describe('wnioski z uzasadnień ocen (NOWEFIO 2026)', () => {
  const o = getOpportunity('aktywne-dziecinstwo')!
  const draft = createDraft(o, DEMO_PROFILE)
  const ctx = (sectionId: Parameters<typeof evaluateSectionPractices>[0]['sectionId'], answer: string, opp = o) => ({ profile: DEMO_PROFILE, opportunity: opp, sectionId, answer, draft })

  it('diagnoza bez danych i bez skali rozmów → uwagi z cytatem eksperta', () => {
    const fb = evaluateSectionPractices(ctx('problem', 'Na osiedlu brakuje miejsca dla dzieci. Rozmawialiśmy z rodzicami.'))
    const data = fb.find((f) => f.label.includes('konkretne dane'))!
    expect(data.status).toBe('popraw')
    expect(data.explanation).toContain('Z uzasadnienia oceny eksperckiej')
    expect(fb.find((f) => f.label.includes('skalę'))?.status).toBe('popraw')
  })

  it('skala rozmów podana → praktyka spełniona', () => {
    const fb = evaluateSectionPractices(ctx('problem', 'Rozmawialiśmy z 12 rodzicami w październiku.'))
    expect(fb.find((f) => f.label.includes('skalę'))?.status).toBe('ok')
  })

  it('wkład wolontariuszy w budżecie przy konkursie bez wymogu wkładu → do weryfikacji', () => {
    const iskryLike = { ...o, ownContribution: { required: false, minPercent: 0, allowNonFinancial: true, note: 'Brak wymogu.' } }
    const fb = evaluateSectionPractices(ctx('budget', 'Wycena pracy wolontariuszy: 40 godz. × 30 zł.', iskryLike))
    expect(fb.find((f) => f.label.includes('Wkład wolontariuszy'))?.status).toBe('weryfikacja')
  })

  it('opisy wcześniejszych projektów w planie działań są flagowane', () => {
    const fb = evaluateSectionPractices(ctx('activities', '1. Warsztaty. W ubiegłym roku zrealizowaliśmy podobny projekt.'))
    expect(fb.find((f) => f.label.includes('tylko to, co planujecie'))?.status).toBe('popraw')
  })
})

describe('rozpoznawanie źródeł wiedzy', () => {
  it('„rozmawialiśmy z rodzicami” liczy się jako głos odbiorców', () => {
    const o = getOpportunity('aktywne-dziecinstwo')!
    const fb = evaluateSectionPractices({ profile: DEMO_PROFILE, opportunity: o, sectionId: 'problem', answer: 'Rozmawialiśmy z rodzicami.', draft: createDraft(o, DEMO_PROFILE) })
    expect(fb.find((f) => f.label.includes('skąd wiesz'))?.status).toBe('ok')
  })
})

describe('wzorce z dofinansowanych wniosków', () => {
  const o = getOpportunity('aktywne-dziecinstwo')!
  const draft = createDraft(o, DEMO_PROFILE)
  const ctx = (sectionId: Parameters<typeof evaluateSectionPractices>[0]['sectionId'], answer: string) => ({ profile: DEMO_PROFILE, opportunity: o, sectionId, answer, draft })

  it('szkielet zamienia pola na znaczniki [UZUPEŁNIJ]', () => {
    expect(skeletonToDraft('Działamy od [rok], liczymy [liczba] członków.')).toBe('Działamy od [UZUPEŁNIJ: rok], liczymy [UZUPEŁNIJ: liczba] członków.')
  })

  it('każdy wzorzec ma źródło wśród dofinansowanych wniosków', () => {
    const withPattern = BEST_PRACTICES.filter((p) => p.pattern)
    expect(withPattern.length).toBeGreaterThanOrEqual(10)
    for (const p of withPattern) expect(p.pattern!.from.startsWith('w-'), p.id).toBe(true)
  })

  it('ogólnikowe zdania w ryzykach są flagowane', () => {
    const fb = evaluateSectionPractices(ctx('risks', 'Zostanie przeprowadzona kompleksowa analiza ryzyka, a wysoka jakość zostanie zapewniona.'))
    expect(fb.find((f) => f.label.includes('Konkret zamiast ogólników'))?.status).toBe('popraw')
  })

  it('pozycja budżetu z jednostką i ceną spełnia wzorzec', () => {
    const fb = evaluateSectionPractices(ctx('budget', '• Klucze rowerowe: 10 szt. × 80 zł = 800 zł – cena wg oferty sklepu.'))
    expect(fb.find((f) => f.label.includes('jednostka × ilość'))?.status).toBe('ok')
  })

  it('propozycja wskaźników rozdziela produkt i rezultat', async () => {
    const res = await demoProvider.draftAnswer(ctx('indicators', ''))
    expect(res.content).toMatch(/Wskaźniki produktu/)
    expect(res.content).toMatch(/Wskaźniki rezultatu/)
  })
})


describe('szablony formularzy – każdy formularz jest inny', () => {
  const o = getOpportunity('aktywne-dziecinstwo')!
  const content: ProjectContent = {
    ...emptyContent(),
    budget: [
      { id: 'a', name: 'Narzędzia rowerowe', activity: 'Zakup narzędzi', unit: 'kpl.', qty: 2, unitPrice: 1500, costType: 'dotacja', justification: '', priceSource: 'oferta sklepu' },
      { id: 'b', name: 'Praca wolontariuszy', activity: 'Warsztaty', unit: 'h', qty: 100, unitPrice: 40, costType: 'wklad_osobowy', justification: '', priceSource: 'stawka rynkowa' },
    ],
  }
  content.blocks.problem = { content: 'Zdanie o problemie. '.repeat(200) + '\n\nDrugi akapit.', origin: 'user', confirmed: true }
  content.blocks.summary = { content: 'Streszczenie projektu.', origin: 'user', confirmed: true }
  const ctx = { profile: DEMO_PROFILE, content, opportunity: o }
  const d = createDraft(o, DEMO_PROFILE)

  it('ta sama treść trafia do różnych pól w różnych formularzach', () => {
    const online = allFields(getForm('online-fundacja'), o).find((f) => f.id === 'potrzeba')!
    const oferta = allFields(getForm('oferta-19a'), o).find((f) => f.id === 'opis')!
    expect(online.blocks).toContain('problem')
    expect(oferta.blocks).toContain('problem')
    expect(composeField(online, ctx).text).not.toBe(composeField(oferta, ctx).text)
  })

  it('pole z limitem jest skracane i oznaczane do weryfikacji', () => {
    const f = allFields(getForm('online-fundacja'), o).find((x) => x.id === 'potrzeba')!
    const v = composeField(f, ctx)
    expect(v.text.length).toBeLessThanOrEqual(3000)
    expect(v.shortened).toBe(true)
    expect(fieldStatus(f, d, ctx)).toBe('weryfikacji')
    expect(shorten('krótki', 100).shortened).toBe(false)
  })

  it('oświadczeń i wyborów nigdy nie wypełniamy automatycznie', () => {
    const form = getForm('online-fundacja')
    for (const f of allFields(form, o).filter((x) => x.type === 'consent' || x.type === 'choice')) {
      expect(composeField(f, ctx).text).toBe('')
      expect(fieldStatus(f, d, ctx)).toBe('decyzja')
    }
  })

  it('kosztorys 19a: wkład osobowy trafia do kolumny „z innych źródeł”', () => {
    const tb = budgetTable('grant-other', ctx)
    expect(tb.footer).toEqual(['', 'Suma wszystkich kosztów', expect.stringContaining('7'), expect.stringContaining('3'), expect.stringContaining('4')])
    expect(tb.rows[1][4]).not.toBe('—')
    expect(tb.rows[1][3]).toBe('—')
  })

  it('reguły oferty 19a: 90 dni i 10 000 zł', () => {
    const rules = evaluateRules(getForm('oferta-19a'), ctx)
    expect(rules.find((r) => r.id === '90dni')?.status).toBe('blad') // projekt demo trwa 8 miesięcy
    expect(rules.find((r) => r.id === '10k')?.status).toBe('ok') // z dotacji 3000 zł w tym budżecie
  })

  it('agregacja: lista brakujących informacji dla formularza', () => {
    const need = neededInfo(getForm('online-fundacja'), ctx)
    expect(need.profile).toEqual(expect.arrayContaining(['email', 'address', 'contactPerson']))
    expect(need.emptyBlocks).toEqual(expect.arrayContaining(['sdg', 'community']))
  })

  it('formularz EFS+ dodaje pole uzasadnienia dla każdego kryterium naboru', () => {
    const efs = allFields(getForm('efs-sowa'), o)
    expect(efs.filter((f) => f.id.startsWith('kryt-')).length).toBe(o.evaluationCriteria.length)
  })

  it('eksport pole po polu zawiera limity i statusy', () => {
    const txt = formToText(getForm('online-fundacja'), d, ctx)
    expect(txt).toMatch(/\/3000 znaków/)
    expect(txt).toContain('[PUSTE]')
    expect(txt).toContain('do zaznaczenia samodzielnie')
  })

  it('ręczna edycja pola ma pierwszeństwo przed składaniem z bazy', () => {
    const f = allFields(getForm('online-fundacja'), o).find((x) => x.id === 'tytul')!
    const edited = { ...d, fields: { tytul: { mode: 'edited' as const, content: 'Mój tytuł' } } }
    expect(formToText(getForm('online-fundacja'), edited, ctx)).toContain('Mój tytuł')
    expect(fieldStatus(f, edited, ctx)).toBe('gotowe')
  })
})

describe('kolejne formularze: mały grant, EKS, sprawozdanie', () => {
  const o = getOpportunity('aktywne-dziecinstwo')!
  const base = emptyContent()
  base.blocks.indicators = { content: '1. Liczba warsztatów · 0 → 20 · lista obecności\n2. Liczba uczestników · 0 → 15 · lista obecności', origin: 'user', confirmed: true }
  base.blocks.activities = { content: '1. Remont kiosku\n2. Warsztaty naprawy rowerów', origin: 'user', confirmed: true }
  const content: ProjectContent = {
    ...base,
    budget: [
      { id: 'a', name: 'Stojak serwisowy', activity: 'Zakup narzędzi', unit: 'szt.', qty: 2, unitPrice: 1000, costType: 'dotacja', justification: '', priceSource: '', isEquipment: true, category: 'programowe', actual: 1900 },
      { id: 'b', name: 'Części i materiały', activity: 'Warsztaty', unit: 'kpl.', qty: 1, unitPrice: 2000, costType: 'dotacja', justification: '', priceSource: '', category: 'programowe', actual: 2100 },
      { id: 'c', name: 'Koordynacja', activity: '', unit: 'h', qty: 10, unitPrice: 50, costType: 'wklad_osobowy', justification: '', priceSource: '', category: 'administracyjne' },
    ],
  }
  const ctx = { profile: { ...DEMO_PROFILE, fundingNeeded: 4000 }, content, opportunity: o }
  const d = createDraft(o, DEMO_PROFILE)

  it('mały grant: zakres 3–5 tys. zł i limit sprzętu 30%', () => {
    const rules = evaluateRules(getForm('maly-grant'), ctx)
    expect(rules.find((r) => r.id === 'zakres')?.status).toBe('ok')
    expect(rules.find((r) => r.id === 'sprzet')?.status).toBe('blad') // 2000 z 4000 zł = 50%
  })

  it('mały grant: budżet w kategoriach z podsumami', () => {
    const tb = budgetTable('categories', ctx)
    expect(tb.rows.some((r) => r[1] === 'KOSZTY ADMINISTRACYJNE')).toBe(true)
    expect(tb.footer[6]).toContain('4')
  })

  it('pole liczbowe bez danych w profilu → brak do uzupełnienia', () => {
    const f = allFields(getForm('maly-grant'), o).find((x) => x.id === 'liczba-odbiorcow')!
    expect(composeField(f, ctx).text).toContain('[UZUPEŁNIJ:')
    const g = allFields(getForm('maly-grant'), o).find((x) => x.id === 'liczba-wolontariuszy')!
    expect(composeField(g, ctx).text).toBe('6')
  })

  it('sprawozdanie: szkielet „plan → wykonanie” bez zgadywania wyników', () => {
    const f = allFields(getForm('sprawozdanie-18'), o).find((x) => x.id === 'rezultaty')!
    const v = composeField(f, ctx).text
    expect(v).toContain('Liczba warsztatów')
    expect(v).toContain('Osiągnięto: [UZUPEŁNIJ: wartość faktyczna]')
    expect(fieldStatus(f, d, ctx)).toBe('uzupelnienia')
  })

  it('sprawozdanie: wydatki zgodnie z umową i faktycznie poniesione', () => {
    const tb = budgetTable('planned-actual', ctx)
    expect(tb.footer[3]).toContain('4')
    expect(tb.footer[4]).toContain('4')
    expect(tb.rows[2][4]).toContain('[UZUPEŁNIJ')
    const src = budgetTable('sources-actual', ctx)
    expect(src.rows[0][2]).toContain('4')
  })

  it('EKS: brak kosztorysu w pozycjach, reguła autorstwa', () => {
    const form = getForm('esc30')
    expect(allFields(form, o).some((f) => f.type === 'budget')).toBe(false)
    expect(evaluateRules(form, ctx).find((r) => r.id === 'autor')?.status).toBe('weryfikacja')
  })
})

describe('mikrodotacja, korekta, uproszczone sprawozdanie', () => {
  const o = getOpportunity('aktywne-dziecinstwo')!
  const base = emptyContent()
  base.blocks.objectives = { content: '1. Wzrost a\n2. Wzrost b\n3. Wzrost c\n4. Wzrost d', origin: 'user', confirmed: true }
  base.blocks.activities = { content: '1. Warsztaty naprawy rowerów\n2. Festyn rowerowy', origin: 'user', confirmed: true }
  const content: ProjectContent = {
    ...base,
    budget: [
      { id: 'a', name: 'Materiały warsztatowe', activity: 'Warsztaty naprawy rowerów', unit: 'kpl.', qty: 15, unitPrice: 50, costType: 'dotacja', justification: '', priceSource: '', actual: 700 },
      { id: 'b', name: 'Nagłośnienie', activity: 'Festyn rowerowy', unit: 'usł.', qty: 1, unitPrice: 600, costType: 'dotacja', justification: '', priceSource: '' },
      { id: 'c', name: 'Księgowość', activity: '', unit: 'h', qty: 5, unitPrice: 50, costType: 'wklad_osobowy', justification: '', priceSource: '', category: 'administracyjne' },
    ],
  }
  const ctx = { profile: DEMO_PROFILE, content, opportunity: o }

  it('mikrodotacja: maks. 3 cele i min. 2 działania', () => {
    const rules = evaluateRules(getForm('mikrodotacja-gmina'), ctx)
    expect(rules.find((r) => r.id === 'cele')?.status).toBe('blad')
    expect(rules.find((r) => r.id === 'dzialania')?.status).toBe('ok')
  })

  it('mikrodotacja: kalkulacja kosztu przy każdym działaniu z pozycji budżetu', () => {
    const f = allFields(getForm('mikrodotacja-gmina'), o).find((x) => x.id === 'dzialania')!
    const v = composeField(f, ctx).text
    expect(v).toContain('1. Warsztaty naprawy rowerów')
    expect(v).toMatch(/Materiały warsztatowe: 15 kpl\. × 50/)
    expect(v).toMatch(/Łączny koszt: 750/)
  })

  it('korekta: suma z dotacji musi równać się przyznanej kwocie', () => {
    const d = createDraft(o, DEMO_PROFILE)
    const form = getForm('korekta-2018')
    expect(evaluateRules(form, ctx, d)[0].status).toBe('weryfikacja')
    const withAward = { ...d, fields: { 'kwota-przyznana': { mode: 'edited' as const, content: '1 000 zł' } } }
    expect(evaluateRules(form, ctx, withAward)[0].status).toBe('blad')
    const ok = { ...d, fields: { 'kwota-przyznana': { mode: 'edited' as const, content: '1350' } } }
    expect(evaluateRules(form, ctx, ok)[0].status).toBe('ok')
  })

  it('kosztorys wg wzoru 2018 wydziela koszty administracyjne', () => {
    const tb = budgetTable('by-activity', ctx)
    expect(tb.rows.some((r) => r[1] === 'Koszty administracyjne')).toBe(true)
    expect(tb.rows.find((r) => r[0] === 'II.1')?.[1]).toBe('Księgowość')
  })

  it('uproszczone sprawozdanie: umowa i wykonanie z podziałem na dotację i inne źródła', () => {
    const tb = budgetTable('grant-other-actual', ctx)
    expect(tb.columns.length).toBe(8)
    expect(tb.rows[0][6]).toContain('700')
    expect(tb.rows[1][5]).toContain('[UZUPEŁNIJ')
  })

  it('propozycja celów stosuje formułę i ogranicza się do 3 celów', async () => {
    const res = await demoProvider.draftAnswer({ profile: DEMO_PROFILE, opportunity: o, sectionId: 'objectives', answer: '', draft: createDraft(o, DEMO_PROFILE) })
    expect((res.content.match(/^\d+\. /gm) ?? []).length).toBe(3)
    expect(res.content).toMatch(/wśród .* w okresie .* poprzez/)
  })
})

describe('Erasmus+ KA210 i opis faktury', () => {
  const o = getOpportunity('aktywne-dziecinstwo')!
  const base = emptyContent()
  base.blocks.activities = { content: '1. Wizyta studyjna\n2. Warsztaty naprawy rowerów', origin: 'user', confirmed: true }
  const content: ProjectContent = { ...base, budget: [{ id: 'a', name: 'Podróże', activity: 'Wizyta studyjna', unit: 'os.', qty: 4, unitPrice: 1500, costType: 'dotacja', justification: '', priceSource: '' }] }
  const ctx = { profile: DEMO_PROFILE, content, opportunity: o }

  it('KA210: jeden szablon, wybór sektora i warunek partnera zagranicznego', () => {
    const form = getForm('erasmus-ka210')
    const sektor = allFields(form, o).find((f) => f.id === 'sektor')!
    expect(sektor.options).toEqual(expect.arrayContaining(['Edukacja szkolna (SCH)', 'Młodzież (YOU)']))
    expect(evaluateRules(form, ctx).find((r) => r.id === 'partner')?.status).toBe('blad')
  })

  it('KA210: przy działaniu kwota z budżetu i pola wymagane przez formularz', () => {
    const f = allFields(getForm('erasmus-ka210'), o).find((x) => x.id === 'dzialania')!
    const v = composeField(f, ctx).text
    expect(v).toContain('Działanie 1: Wizyta studyjna')
    expect(v).toMatch(/6\s?000\s?zł wg pozycji budżetu/)
    expect(v).toContain('Jak działanie przybliża do celów projektu')
  })

  it('opis faktury: budżet jako odniesienie, brak niepotwierdzonych oświadczeń, wkład niefinansowy bez faktury', () => {
    const txt = invoiceDescription(content.budget[0], { title: 'Kiosk', orgName: 'Pracownia', funder: 'Fundacja X' })
    expect(txt).toMatch(/w budżecie: 6\s?000\s?zł/)
    expect(txt).toContain('umową nr …………')
    expect(txt).not.toMatch(/dostarczon|zapłacono|sprawdzono|kwalifikowaln/i)
    const inkind = invoiceDescription({ ...content.budget[0], costType: 'wklad_osobowy' }, { title: 'K', orgName: 'P' })
    expect(inkind).toContain('nie dokumentuje się jej fakturą')
  })
})
