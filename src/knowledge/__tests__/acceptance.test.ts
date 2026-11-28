import { beforeAll, describe, expect, it } from 'vitest'
import { useFsKnowledge } from './kbsetup'
import { loadManifest, locate, search } from '@/knowledge/search'
import { NO_SOURCE_MESSAGE, CATEGORY_LABELS } from '@/knowledge/types'
import { PROGRAMMES, getProgramme } from '@/knowledge/programmes'
import { KB_OPPORTUNITIES } from '@/knowledge/adapter'
import { matchForm, NO_FORM_MESSAGE } from '@/knowledge/formMatch'
import { getOpportunity } from '@/data/opportunities'
import { DEMO_PROFILE } from '@/data/demoProfile'
import { matchOpportunity } from '@/lib/matching'
import { createDraft, emptyContent } from '@/lib/application'
import { analyzeAward, validateBudget } from '@/lib/budget'
import { checkReport, initReport, takePlanSnapshot } from '@/lib/report'
import { emptyInvoice, invoiceDescription, invoicePending } from '@/lib/invoice'
import { condense } from '@/lib/condense'
import { processDraft } from '@/lib/ai/markers'
import { composeField, fieldInfo, getForm, allFields } from '@/forms'
import { reviewApplication } from '@/lib/review'
import type { BudgetLine, ProjectContent } from '@/types'

beforeAll(() => useFsKnowledge())
const kb = (id: string) => KB_OPPORTUNITIES.find((o) => o.id === `kb:${id}`)!

describe('baza wiedzy – integralność', () => {
  it('32 dokumenty, każdy z jedną z 14 kategorii i poziomem 1–4; brakujące metadane to null', async () => {
    const m = await loadManifest()
    expect(m.documents.length).toBe(32)
    for (const d of m.documents) {
      expect(Object.keys(CATEGORY_LABELS)).toContain(d.category)
      expect([1, 2, 3, 4]).toContain(d.level)
    }
    expect(Object.keys(CATEGORY_LABELS).length).toBe(14)
    // nie zgadujemy: brak adresu źródła w dokumencie = null
    expect(m.documents.find((d) => d.id === 'proo-1a-2027-podrecznik')!.sourceUrl).toBeNull()
    // przykłady dofinansowanych wniosków to poziom 3, nie reguły
    expect(m.documents.filter((d) => d.category === 'przyklad_dofinansowany').every((d) => d.level >= 3)).toBe(true)
  })
  it('wykrywa wersje i warianty bez usuwania dokumentów (KA210-YOU ↔ KA210-SCH)', async () => {
    const m = await loadManifest()
    expect(m.similar.some((s) => [s.a, s.b].sort().join() === ['erasmus-ka210-sch-2027-form', 'erasmus-ka210-you-2027-form'].join())).toBe(true)
  })
  it('każdy fakt rekordu programu ma cytat odnaleziony w indeksie (z numerem strony dla PDF)', async () => {
    for (const p of PROGRAMMES) for (const f of p.facts) {
      const r = await locate(f.quote[0], f.quote[1])
      expect(r, `${p.id}: ${f.label}`).not.toBeNull()
    }
  })
  it('cytaty konfliktów i recenzenta istnieją w indeksie', async () => {
    const m = await loadManifest()
    for (const c of m.conflicts) for (const [d, q] of c.quotes) expect(await locate(d, q), `${c.id}: ${q}`).not.toBeNull()
  })
  it('dane kontaktowe są usunięte z indeksu', async () => {
    const r = await search('telefon e-mail kontakt webinarium pytania', { filters: { docIds: ['nowefio-2027-webinar'] }, limit: 10 })
    for (const h of r.hits) expect(h.excerpt).not.toMatch(/601\s?901\s?285|@niw/)
  })
})

describe('Test 1 – grupa nieformalna', () => {
  const p = DEMO_PROFILE
  it('profil demo to grupa nieformalna', () => expect(p.orgType).toBe('grupa_nieformalna'))
  it('KA210-YOU: niekwalifikowalna (z cytatem z przewodnika), PROO i NOWEFIO: brak uprawnień', () => {
    const ka = matchOpportunity(p, kb('erasmus-ka210-you-2027'))
    expect(ka.eligibility).toBe('niespelnione')
    expect(ka.informalGroup.mode).toBe('not_eligible')
    expect(getProgramme('erasmus-ka210-you-2027')!.facts.some((f) => /informal groups/.test(f.quote[1]))).toBe(true)
    expect(matchOpportunity(p, kb('proo-1a-2027')).eligibility).toBe('niespelnione')
    expect(matchOpportunity(p, kb('nowefio-2027-p2')).eligibility).toBe('niespelnione')
  })
  it('nabory demo: bezpośrednio / z partnerem / niedopuszczona – wynik trafności oddzielony od kwalifikowalności', () => {
    expect(matchOpportunity(p, getOpportunity('sasiedzka-przestrzen')!).informalGroup.mode).toBe('direct')
    expect(matchOpportunity(p, getOpportunity('aktywne-dziecinstwo')!).informalGroup.mode).toBe('with_partner')
    const zm = matchOpportunity(p, getOpportunity('zielona-mobilnosc')!)
    expect(zm.informalGroup.mode).toBe('not_eligible')
    expect(zm.eligibility).toBe('niespelnione')
  })
  it('ESC30: brak danych o wnioskodawcach w bazie → do weryfikacji, nie „spełnione”', () => {
    const r = matchOpportunity(p, kb('esc30-2027'))
    expect(r.checks.find((c) => c.id === 'legal')!.status).toBe('do_weryfikacji')
  })
})

describe('Test 2 – wykrywanie niewłaściwego formularza', () => {
  const o = kb('erasmus-ka210-you-2027')
  const d = createDraft(o, DEMO_PROFILE)
  it('nabór KA210-YOU → szablon KA210 potwierdzony, sektor YOU ustawiony z naboru', () => {
    expect(d.formId).toBe('erasmus-ka210')
    expect(d.fields?.sektor?.choice).toBe('Młodzież (YOU)')
    expect(matchForm(o, d).status).toBe('potwierdzony')
  })
  it('sprawozdanie zamiast wniosku → niezgodny', () => {
    expect(matchForm(o, { ...d, formId: 'sprawozdanie-18' }).status).toBe('niezgodny')
  })
  it('inny szablon wniosku bez świadomej decyzji → niezgodny; z potwierdzeniem → szablon alternatywny', () => {
    expect(matchForm(o, { ...d, formId: 'oferta-19a' }).status).toBe('niezgodny')
    expect(matchForm(o, { ...d, formId: 'oferta-19a', altFormAck: { formId: 'oferta-19a', at: '' } }).status).toBe('alternatywny')
  })
  it('sektor SCH w naborze YOU → niezgodny (ten sam układ, inny sektor)', () => {
    const r = matchForm(o, { ...d, fields: { sektor: { mode: 'edited', choice: 'Edukacja szkolna (SCH)' } } })
    expect(r.status).toBe('niezgodny')
    expect(r.reasons[0]).toMatch(/KA210-SCH i KA210-YOU/)
  })
  it('NOWEFIO 2027: brak formularza w bazie → komunikat i brak cichego szablonu', () => {
    const n = kb('nowefio-2027-p2')
    const nd = createDraft(n, DEMO_PROFILE)
    expect(nd.formId).toBeUndefined()
    const r = matchForm(n, nd)
    expect(r.status).toBe('brak')
    expect(r.reasons[0]).toBe(NO_FORM_MESSAGE)
  })
  it('art. 19a → uproszczona oferta (nie ogólny mały grant); PROO → szablon odtworzony z podręcznika', () => {
    expect(matchForm(kb('maly-grant-19a'), createDraft(kb('maly-grant-19a'), DEMO_PROFILE)).formId).toBe('oferta-19a')
    expect(matchForm(kb('maly-grant-19a'), { ...createDraft(kb('maly-grant-19a'), DEMO_PROFILE), formId: 'maly-grant' }).status).toBe('niezgodny')
    expect(matchForm(kb('proo-1a-2027'), createDraft(kb('proo-1a-2027'), DEMO_PROFILE)).status).toBe('odtworzony')
  })
})

describe('Test 3 – Erasmus+ KA210: wyszukiwanie i rozróżnienie sektora', () => {
  it('kryteria oceny KA210 w kontekście YOU 2027 → przewodnik 2027, strona z progami punktowymi', async () => {
    const r = await search('kryteria oceny partnerstw na mniejszą skalę minimalna liczba punktów', { context: getProgramme('erasmus-ka210-you-2027')!.context })
    expect(r.sufficient).toBe(true)
    const guide = r.hits.find((h) => h.docId === 'erasmus-guide-2027')!
    expect(guide).toBeTruthy()
    expect(guide.page).toBeGreaterThan(240)
    expect(guide.page).toBeLessThan(260)
  })
  it('formularz w kontekście młodzieży → KA210-YOU przed KA210-SCH; w kontekście szkoły odwrotnie', async () => {
    const q = 'formularz small-scale partnership opis działań'
    const you = await search(q, { context: getProgramme('erasmus-ka210-you-2027')!.context, filters: { categories: ['formularz'] } })
    expect(you.hits[0].docId).toBe('erasmus-ka210-you-2027-form')
    const sch = await search(q, { context: getProgramme('erasmus-ka210-sch-2027')!.context, filters: { categories: ['formularz'] } })
    expect(sch.hits[0].docId).toBe('erasmus-ka210-sch-2027-form')
  })
})

const line = (p: Partial<BudgetLine>): BudgetLine => ({ id: Math.random().toString(36), name: 'Pozycja', activity: 'Warsztaty', unit: 'szt.', qty: 1, unitPrice: 1000, costType: 'dotacja', justification: 'uzasadnienie', priceSource: 'oferta', ...p })

describe('Test 4 – przyznano 30 000 zł zamiast 35 000 zł', () => {
  const original = [line({ id: 'a', name: 'Remont kiosku', activity: 'Remont', qty: 1, unitPrice: 15000 }), line({ id: 'b', name: 'Narzędzia', activity: 'Zakup narzędzi', qty: 1, unitPrice: 12000 }), line({ id: 'c', name: 'Prowadzenie warsztatów', activity: 'Warsztaty', qty: 40, unitPrice: 200 })]
  it('pokazuje różnicę 5000 zł i nic nie zmienia automatycznie', () => {
    const a = analyzeAward(original, original.map((l) => ({ ...l })), 30000)
    expect(a.requested).toBe(35000)
    expect(a.difference).toBe(5000)
    expect(a.remaining).toBe(5000)
    expect(a.changed).toHaveLength(0)
  })
  it('po decyzji użytkownika (mniej godzin warsztatów) suma się zgadza, a konsekwencje są wskazane', () => {
    const revision = original.map((l) => (l.id === 'c' ? { ...l, qty: 15 } : { ...l }))
    const a = analyzeAward(original, revision, 30000)
    expect(a.remaining).toBe(0)
    expect(a.changed.map((c) => c.line.id)).toEqual(['c'])
    expect(a.consequences.join(' ')).toMatch(/Warsztaty/)
  })
  it('walidacja budżetu wskazuje niezgodność z wnioskowaną kwotą', () => {
    const r = validateBudget(original, getOpportunity('sasiedzka-przestrzen')!, { ...DEMO_PROFILE, fundingNeeded: 30000 })
    expect(r.issues.some((i) => i.code === 'wnioskowana' && i.level === 'blad')).toBe(true)
  })
  it('wykrywa podejrzanie jednakowe kwoty (np. 7000 zł przy każdym działaniu)', () => {
    const same = ['A', 'B', 'C'].map((n) => line({ name: n, activity: n, unitPrice: 7000 }))
    expect(validateBudget(same, getOpportunity('sasiedzka-przestrzen')!, DEMO_PROFILE).issues.some((i) => i.code === 'jednakowe-kwoty')).toBe(true)
  })
})

describe('Test 5 – sprawozdanie końcowe pyta o wartości faktyczne', () => {
  const content: ProjectContent = { ...emptyContent(), budget: [line({ id: 'x' })] }
  content.blocks.indicators = { content: '1. Liczba uczestników warsztatów · 0 → 25 · listy obecności\n2. Liczba naprawionych rowerów · 0 → 60 · rejestr napraw', origin: 'user', confirmed: true }
  content.blocks.activities = { content: '1. Remont kiosku\n2. Warsztaty naprawy rowerów', origin: 'user', confirmed: true }
  const app = createDraft(getOpportunity('sasiedzka-przestrzen')!, DEMO_PROFILE)
  const plan = takePlanSnapshot(app, content, DEMO_PROFILE)
  const r = initReport(plan, DEMO_PROFILE)
  it('plan trafia do kolumny „plan”, wykonanie jest puste (nie kopiujemy wartości planowanych)', () => {
    expect(r.results.map((x) => x.target)).toEqual(['25', '60'])
    expect(r.results.every((x) => x.actual === '')).toBe(true)
    expect(r.activities.every((a) => a.status === '')).toBe(true)
  })
  it('kontrola żąda wartości faktycznych, metody i statusu działań; odstępstwo wymaga wyjaśnienia', () => {
    const issues = checkReport(r, content.budget).map((i) => i.text).join(' ')
    expect(issues).toMatch(/brak wartości osiągniętej/)
    expect(issues).toMatch(/nie zakładamy tego automatycznie/)
    expect(issues).toMatch(/Wydatki faktyczne/)
    const partial = { ...r, period: '2027', results: r.results.map((x) => ({ ...x, actual: '20', method: 'listy', evidence: 'listy' })) }
    expect(checkReport(partial, content.budget).map((i) => i.text).join(' ')).toMatch(/osiągnięto 20 z 25 – opisz przyczyny/)
  })
})

describe('Test 6 – opis faktury bez niepotwierdzonych twierdzeń', () => {
  const l = line({ name: 'Zestaw kluczy rowerowych', unitPrice: 2400 })
  it('bez potwierdzeń: brak stwierdzeń o dostawie, kwalifikowalności, zapłacie i sprawdzeniu; lista do potwierdzenia', () => {
    const t = invoiceDescription(l, { title: 'Pracownia', orgName: 'Grupa', funder: 'Gmina' })
    expect(t).not.toMatch(/dostarczon|wykonan[ao]|zapłacono|sprawdzono|zgodny z umową/i)
    expect(invoicePending(l).join(' ')).toMatch(/potwierdzenie dostawy.*potwierdzenie, że wydatek jest kwalifikowalny/)
  })
  it('po potwierdzeniu przez użytkownika oświadczenia pojawiają się w opisie', () => {
    const inv = { ...emptyInvoice(l), number: 'FV/1/2027', grossAmount: 2400, grantAmount: 2400, confirmations: { delivered: true, paid: true, paidDate: '2027-04-02', checkedMerit: true, checkedFormal: true, eligible: true } }
    const t = invoiceDescription(l, { title: 'Pracownia', orgName: 'Grupa', funder: 'Gmina' }, inv)
    expect(t).toMatch(/Towar został dostarczony/)
    expect(t).toMatch(/Zapłacono w dniu 2027-04-02/)
  })
})

describe('Test 7 – brak źródła', () => {
  it('pytanie spoza bazy wiedzy → brak potwierdzenia, bez cytatów', async () => {
    const r = await search('ile kosztuje bilet lotniczy do Tokio w sezonie')
    expect(r.sufficient).toBe(false)
    expect(NO_SOURCE_MESSAGE).toBe('Nie znaleziono wystarczającego potwierdzenia w bazie wiedzy.')
  })
})

describe('Test 8 – limit znaków: kondensacja zamiast obcinania', () => {
  const text = 'Pracownia powstanie w nieużywanym kiosku przy skwerze na osiedlu Teofilów. W dzisiejszych czasach kompleksowe i innowacyjne podejście do mobilności jest bardzo ważne. Raz w tygodniu odbędą się warsztaty dla 25 dzieci w wieku 8–14 lat. Prowadzić je będzie dwóch wolontariuszy z doświadczeniem w serwisie rowerowym. Na zakończenie zorganizujemy festyn rowerowy dla mieszkańców.'
  it('wynik mieści się w limicie i składa się wyłącznie z pełnych zdań źródła; usunięte zdania są raportowane', () => {
    const r = condense(text, 260)
    expect(r.fits).toBe(true)
    expect(r.text.length).toBeLessThanOrEqual(260)
    for (const s of r.text.match(/[^.!?]+[.!?]/g)!) expect(text).toContain(s.trim())
    expect(r.omitted.join(' ')).toMatch(/W dzisiejszych czasach/)
    expect(r.text).toMatch(/25 dzieci/)
  })
  it('jedno zdanie dłuższe niż limit nie jest obcinane – status „za długie”', () => {
    const one = 'Pracownia rowerowa w kiosku na osiedlu Teofilów będzie miejscem nauki i spotkań dzieci, rodziców i sąsiadów przez cały rok.'
    const r = condense(one, 40)
    expect(r.fits).toBe(false)
    expect(r.text).toBe(one)
  })
  it('pole formularza: treść z limitem nie kończy się w połowie zdania', () => {
    const o = getOpportunity('aktywne-dziecinstwo')!
    const form = getForm('online-fundacja')
    const f = allFields(form, o).find((x) => x.charLimit && x.blocks?.length)!
    const content = emptyContent()
    content.blocks[f.blocks![0]] = { content: Array.from({ length: 200 }, (_, i) => `Zdanie numer ${i + 1} opisuje projekt.`).join(' '), origin: 'user', confirmed: true }
    const v = composeField(f, { profile: DEMO_PROFILE, content, opportunity: o })
    expect(v.text.length).toBeLessThanOrEqual(f.charLimit!)
    expect(v.text.trim()).toMatch(/\.$/)
    const info = fieldInfo(f, createDraft(o, DEMO_PROFILE), { profile: DEMO_PROFILE, content, opportunity: o })
    expect(info.state).toBe('weryfikacja')
    expect(info.omitted.length).toBeGreaterThan(0)
  })
})

describe('propozycje bez znaczników w treści i recenzent', () => {
  it('znaczniki trafiają do listy braków; odpowiedź z banku zastępuje lukę', () => {
    const raw = 'Planowana liczba wolontariuszy: 6.\nCo będą robić: [UZUPEŁNIJ: konkretne role]\nKoordynacja: [UZUPEŁNIJ: rola koordynatora]. [DO WERYFIKACJI: zgoda partnera]'
    const p = processDraft(raw)
    expect(p.content).not.toMatch(/\[UZUPEŁNIJ|\[DO WERYFIKACJI/)
    // pytanie zawiera podpowiedź, żeby było zrozumiałe bez kontekstu szablonu
    expect(p.missing.map((m) => m.question)).toEqual(['Co będą robić – konkretne role', 'Koordynacja – rola koordynatora'])
    expect(p.verify).toEqual(['Zgoda partnera'])
    const again = processDraft(raw, { [p.missing[0].key]: { question: 'Co będą robić', answer: 'dyżury w pracowni', updatedAt: '' } })
    expect(again.content).toContain('Co będą robić: dyżury w pracowni.')
    expect(again.missing).toHaveLength(1)
  })
  it('recenzent A–H: ustalenia mają pole, wymóg i rekomendację; cytaty istnieją w indeksie', async () => {
    const o = kb('erasmus-ka210-you-2027')
    const d = createDraft(o, DEMO_PROFILE)
    const { findings } = reviewApplication(getForm('erasmus-ka210'), d, { profile: DEMO_PROFILE, content: emptyContent(), opportunity: o })
    expect(findings.some((f) => f.dimension === 'H' && /partnera/.test(f.problem))).toBe(true)
    expect(findings.some((f) => f.dimension === 'H' && /Grupa nieformalna/.test(f.problem))).toBe(true)
    for (const f of findings) { expect(f.requirement).toBeTruthy(); expect(f.field).toBeTruthy() }
    for (const q of Array.from(new Set(findings.filter((f) => f.source).map((f) => f.source!.join('|'))))) {
      const [doc, text] = q.split('|')
      expect(await locate(doc, text), q).not.toBeNull()
    }
  })
})
