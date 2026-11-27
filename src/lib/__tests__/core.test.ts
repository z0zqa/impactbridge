import { describe, expect, it } from 'vitest'
import { DEMO_PROFILE, EMPTY_PROFILE } from '@/data/demoProfile'
import { OPPORTUNITIES, getOpportunity } from '@/data/opportunities'
import { matchOpportunity } from '@/lib/matching'
import { demoProvider } from '@/lib/ai/demoProvider'
import { createDraft, draftProgress, runQualityCheck, sectionStatus } from '@/lib/application'
import { SECTIONS } from '@/data/sections'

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
    expect(draftProgress(d).pct).toBe(0)
    const q = runQualityCheck(d, o, DEMO_PROFILE)
    expect(q.find((i) => i.id === 'problem')?.status).toBe('brak_informacji')
    expect(q.find((i) => i.id === 'documents')?.status).toBe('brak_informacji')
  })

  it('załączniki tylko dla grup nieformalnych nie dotyczą fundacji', () => {
    const d = createDraft(op('sasiedzka-przestrzen'), { ...DEMO_PROFILE, orgType: 'fundacja' })
    expect(d.attachments['oswiadczenie-grupy']).toBe('nie_dotyczy')
  })
})
