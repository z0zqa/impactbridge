import { describe, expect, it } from 'vitest'
import { DEMO_PROFILE } from '@/data/demoProfile'
import { getOpportunity } from '@/data/opportunities'
import { createDraft, emptyContent } from '@/lib/application'
import { consistencyFindings, participantNumbers } from '@/lib/review'
import { formProgress, getForm, allFields, textHash, fieldValue } from '@/forms'
import { questionize } from '@/forms/questions'
import type { ProjectContent } from '@/types'

const o = getOpportunity('sasiedzka-przestrzen')!
const withBlocks = (blocks: Partial<Record<string, string>>): ProjectContent => {
  const c = emptyContent()
  for (const [k, v] of Object.entries(blocks)) (c.blocks as Record<string, { content: string }>)[k] = { ...(c.blocks as Record<string, object>)[k], content: v! } as never
  return c
}

describe('4.0 TEST 6 – niespójne liczby uczestników', () => {
  it('wykrywa 20 / 30 / 25 i proponuje korektę', () => {
    const content = withBlocks({ target: 'W warsztatach weźmie udział 20 dzieci z osiedla.', indicators: '- Liczba uczestników warsztatów: 30 (listy obecności)', summary: 'Projekt obejmie 25 uczestników.' })
    const f = consistencyFindings({ profile: { ...DEMO_PROFILE, projectParticipants: null }, content, opportunity: o })
    const x = f.find((y) => y.field === 'Liczba uczestników')!
    expect(x.status).toBe('wymaga_poprawy')
    expect(x.problem).toMatch(/grupa docelowa – 20/)
    expect(x.problem).toMatch(/wskaźniki – 30/)
    expect(x.problem).toMatch(/streszczenie – 25/)
    expect(x.recommendation).toMatch(/Ujednolić/)
  })
  it('spójne liczby → spełnione', () => {
    const content = withBlocks({ target: 'Udział weźmie 20 dzieci.', indicators: '- Liczba uczestników: 20' })
    const f = consistencyFindings({ profile: { ...DEMO_PROFILE, projectParticipants: 20 }, content, opportunity: o })
    expect(f.find((y) => y.field === 'Liczba uczestników')!.status).toBe('spelniono')
  })
  it('czas trwania: profil vs harmonogram', () => {
    const content = withBlocks({ timeline: 'Projekt potrwa 6 miesięcy: od marca do sierpnia.' })
    const f = consistencyFindings({ profile: { ...DEMO_PROFILE, projectDurationMonths: 4 }, content, opportunity: o })
    expect(f.some((y) => y.field === 'Czas trwania projektu')).toBe(true)
  })
  it('participantNumbers rozpoznaje typowe zapisy', () => {
    expect(participantNumbers('dla 15 młodych osób oraz 40 mieszkańców')).toEqual(expect.arrayContaining([15, 40]))
  })
})

describe('4.0 TEST 10 – postęp nie liczy pól z brakami', () => {
  it('zatwierdzone pole z brakującą informacją nie zwiększa postępu', () => {
    const d = createDraft(o, DEMO_PROFILE)
    const form = getForm(d.formId ?? o.formId)
    const content = emptyContent()
    const ctx = { profile: DEMO_PROFILE, content, opportunity: o }
    const field = allFields(form, o).find((f) => f.blocks?.length && f.type === 'long')!
    const block = field.blocks![0]
    content.blocks[block] = { ...content.blocks[block], content: 'Opis działań projektu.', missing: [{ key: 'm1', question: 'Ile dzieci będzie uczestniczyć w warsztatach?' }] }
    const text = fieldValue(field, d, ctx).text
    const approved = { ...d, fields: { [field.id]: { mode: 'auto' as const, approvedHash: textHash(text), approvedAt: 'x' } } }
    const before = formProgress(form, approved, ctx).approved
    content.blocks[block] = { ...content.blocks[block], missing: [] }
    const after = formProgress(form, approved, ctx).approved
    expect(after).toBe(before + 1)
  })
})

describe('4.0 – naturalne pytania zamiast [UZUPEŁNIJ]', () => {
  it('questionize', () => {
    expect(questionize('liczba dzieci w warsztatach')).toBe('Ile dzieci (w warsztatach) przewidujecie w projekcie?')
    expect(questionize('Ile osób?')).toBe('Ile osób?')
  })
})

describe('4.0 – wynik dopasowania nigdy nie jest NaN', () => {
  it('program z bazy wiedzy bez obszarów tematycznych', async () => {
    const { KB_OPPORTUNITIES } = await import('@/knowledge/adapter')
    const { matchOpportunity } = await import('@/lib/matching')
    for (const k of KB_OPPORTUNITIES) {
      const m = matchOpportunity({ ...DEMO_PROFILE, areas: ['edukacja'] }, k)
      expect(Number.isFinite(m.score), k.id).toBe(true)
      for (const c of m.components) expect(Number.isFinite(c.points), `${k.id} ${c.id}`).toBe(true)
    }
  })
})

describe('wgrany wzór formularza → szablon wniosku', () => {
  it('szablon z wgranego wzoru: status „wgrany”, pola dopasowane do bloków, pozostałe do samodzielnej odpowiedzi', async () => {
    const { uploadedFormId } = await import('@/lib/live/adapter')
    const { matchForm } = await import('@/knowledge/formMatch')
    const { draftContext, allFields, fieldInfo } = await import('@/forms')
    const base = createDraft(o, DEMO_PROFILE)
    const uploadedForm = {
      form_title: 'Wniosek o mikrogrant', language: 'pl' as const, source_title: 'wzor.docx', read_at: new Date().toISOString(), method: 'reguly' as const,
      sections: [{ title: 'II. Opis', fields: [
        { label: 'Opis problemu, na który odpowiada inicjatywa', instruction: null, type: 'long' as const, char_limit: 1500, required: true, quote: '1. Opis problemu' },
        { label: 'Dlaczego właśnie Wasza grupa?', instruction: null, type: 'long' as const, char_limit: 800, required: true, quote: '2. Dlaczego' },
        { label: 'Oświadczenia', instruction: 'dane są zgodne ze stanem faktycznym', type: 'consent' as const, char_limit: null, required: true, quote: 'Oświadczam' },
      ] }],
    }
    const d = { ...base, uploadedForm, formId: uploadedFormId(base.id) }
    const m = matchForm(o, d)
    expect(m.status).toBe('wgrany')
    const state = { version: 1 as const, profile: DEMO_PROFILE, applications: [d], content: emptyContent(), favorites: [], recent: [], demoMode: false, started: true }
    const c = draftContext(d, state)
    expect(c.usable).toBe(true)
    const fields = allFields(c.form, o)
    expect(fields[0]).toMatchObject({ blocks: ['problem'], charLimit: 1500 })
    expect(fields[1].blocks).toBeUndefined()
    expect(fields[1].type).toBe('long')
    expect(fields[2].type).toBe('consent')
    // pytanie zgłoszone przy propozycji pola blokuje zatwierdzenie i nie liczy się do postępu
    const withQ = { ...d, fields: { [fields[1].id]: { mode: 'edited' as const, content: 'Działamy razem od lat.', missing: [{ key: 'pole-x', question: 'Od kiedy działacie razem?' }] } } }
    expect(fieldInfo(fields[1], withQ, c.ctx).missing.map((x) => x.question)).toContain('Od kiedy działacie razem?')
    // zmiana treści wzoru (np. nowsza wersja) przebudowuje szablon
    const d2 = { ...d, uploadedForm: { ...uploadedForm, sections: [{ ...uploadedForm.sections[0], fields: uploadedForm.sections[0].fields.slice(0, 1) }] } }
    expect(allFields(draftContext(d2, state).form, o)).toHaveLength(1)
  })
})

describe('dopasowanie pól wgranego wzoru do bloków treści', () => {
  it('typowe etykiety polskich formularzy', async () => {
    const { blocksForLabel } = await import('@/lib/live/adapter')
    expect(blocksForLabel('Syntetyczny opis zadania (wraz ze wskazaniem miejsca jego realizacji)')).toEqual(['summary'])
    expect(blocksForLabel('Opis zakładanych rezultatów realizacji zadania publicznego')).toEqual(['results'])
    expect(blocksForLabel('Opis potrzeb wskazujących na konieczność wykonania zadania')).toEqual(['problem'])
    expect(blocksForLabel('Krótka charakterystyka Oferenta, jego doświadczenia')).toEqual(['team'])
    expect(blocksForLabel('Plan i harmonogram działań')).toEqual(['timeline'])
    expect(blocksForLabel('Organ administracji publicznej')).toBeUndefined()
  })
})

describe('audyt – recenzent i dopasowanie', () => {
  it('słaby, ładnie napisany wniosek: brak fałszywych „spełniono”, wymóg formalny na 1. miejscu', async () => {
    const { reviewApplication, topWeaknesses } = await import('@/lib/review')
    const { KB_OPPORTUNITIES } = await import('@/knowledge/adapter')
    const prooOpp = KB_OPPORTUNITIES.find((x) => x.id === 'kb:proo-1a-2027')!
    const content = emptyContent()
    const set = (k: keyof typeof content.blocks, t: string) => { content.blocks[k] = { ...content.blocks[k], content: t } }
    set('problem', 'Nasza społeczność zmaga się z wieloma wyzwaniami. Innowacyjny i kompleksowy projekt odpowie na potrzeby mieszkańców.')
    set('activities', 'Zrealizujemy szereg atrakcyjnych działań warsztatowych i integracyjnych.')
    set('results', 'Projekt przyniesie wiele pozytywnych efektów dla całej społeczności.')
    const { findings } = reviewApplication(getForm('proo-1a'), createDraft(prooOpp, DEMO_PROFILE), { profile: DEMO_PROFILE, content, opportunity: prooOpp })
    expect(findings.find((f) => f.dimension === 'C' && f.problem.startsWith('Działania są opisane ogólnikowo'))).toBeTruthy()
    expect(findings.find((f) => f.dimension === 'E' && f.problem.startsWith('Rezultaty nie są mierzalne'))).toBeTruthy()
    expect(findings.some((f) => f.dimension === 'C' && f.status === 'spelniono')).toBe(false)
    const top = topWeaknesses(findings)
    expect(top).toHaveLength(5)
    expect(top[0].kind).toBe('formalne')
    expect(top[0].f.problem).toMatch(/Grupa nieformalna/)
  })
  it('nabór na żywo powiązany z programem z bazy wiedzy: PROO 1a odrzuca grupę nieformalną i 20 000 zł (min. 30 000 zł)', async () => {
    const { matchLive, kbProgrammeFor } = await import('@/lib/live/matching')
    const live = { id: 'opp_x', programme_name: 'PROO – Rządowy Program Rozwoju Organizacji Obywatelskich – Priorytet 1a – edycja 2027', call_name: 'PROO 1a (2027)', call_reference: null, institution: 'NIW-CRSO', country: 'PL', status: 'OPEN', themes: [], eligible_applicants: [], informal_groups: { mode: 'unknown', evidence: null }, grant_min: null, grant_max: null, currency: null, documents: [], source_metadata: { call_profile: { summary: 'Zapraszamy wszystkie organizacje pozarządowe do udziału w konkursie na rozwój instytucjonalny organizacji obywatelskich w ramach PROO 2027.' } } } as never
    expect(kbProgrammeFor(live)?.id).toBe('proo-1a-2027')
    const inf = matchLive(live, DEMO_PROFILE)
    expect(inf.recommendation).toBe('niedostepny')
    expect(inf.conditions.find((c) => c.id === 'status_prawny')!.evidence).toMatch(/zarejestrowane przed 1 listopada 2024/)
    const assoc = matchLive(live, { ...DEMO_PROFILE, orgType: 'stowarzyszenie', fundingNeeded: 20000 })
    expect(assoc.conditions.find((c) => c.id === 'kwota')!.result).toBe('FAIL')
  })
  it('nabór bez potwierdzonego terminu i nabór „dla europejskich NGO” nie są rekomendowane', async () => {
    const { matchLive } = await import('@/lib/live/matching')
    const base = { id: 'x', country: 'PL', themes: [], eligible_applicants: [], informal_groups: { mode: 'unknown', evidence: null }, documents: [], grant_min: null, grant_max: 40000, currency: 'PLN', source_metadata: { call_profile: { summary: 'Granty dla inicjatyw lokalnych i sąsiedzkich: edukacja dzieci, wolontariat, ekologia, naprawa rowerów.' } } }
    const unv = matchLive({ ...base, programme_name: 'Fundusz', call_name: 'Fundusz lokalny 2026', status: 'UNVERIFIED' } as never, { ...DEMO_PROFILE, orgType: 'stowarzyszenie' })
    expect(unv.recommendation).toBe('brak_danych')
    expect(unv.relevance).toBeNull()
    const engo = matchLive({ ...base, country: 'UE', programme_name: 'Erasmus+', call_name: 'Partnerships for Cooperation - Cooperation Partnerships in the field of Youth submitted by European NGOs 2027', call_reference: 'ERASMUS-YOUTH-2027-PCOOP-ENGO', status: 'UPCOMING', grant_max: null } as never, { ...DEMO_PROFILE, orgType: 'stowarzyszenie' })
    expect(engo.recommendation).toBe('niedostepny')
    const scout = matchLive({ ...base, programme_name: 'Program wsparcia harcerstwa', call_name: 'Program wsparcia harcerstwa – edycja 2027', status: 'OPEN', source_metadata: { call_profile: { summary: 'Wsparcie dla organizacji harcerskich: działania z dziećmi i młodzieżą w społecznościach lokalnych, wolontariat i edukacja.' } } } as never, { ...DEMO_PROFILE, orgType: 'stowarzyszenie' })
    expect(['slabe', 'brak_danych']).toContain(scout.recommendation)
  })
})

describe('test profilu FDDS – poprawki dopasowania', () => {
  const FDDS = { ...DEMO_PROFILE, name: 'Fundacja testowa', orgType: 'fundacja' as const, voivodeship: 'mazowieckie' as const, city: 'Warszawa', areas: ['dzieci', 'mlodziez', 'edukacja'] as never, projectTitle: 'Profilaktyka krzywdzenia dzieci', projectProblem: 'Krzywdzenie dzieci i potrzeba profilaktyki.', projectActivities: 'Programy profilaktyczne; edukacja rodziców i profesjonalistów', projectBeneficiaries: 'dzieci, rodziny, profesjonaliści', projectLocation: 'Polska (zasięg ogólnopolski)', fundingNeeded: null, projectImpact: '', mission: 'Ochrona dzieci przed krzywdzeniem', targetGroups: 'dzieci i rodziny' }
  const eu = (call_name: string, summary: string, extra = {}) => ({ id: 'x', programme_name: 'Erasmus+', call_name, country: 'UE', status: 'UPCOMING', themes: [], eligible_applicants: [], informal_groups: { mode: 'unknown', evidence: null }, documents: [], grant_min: null, grant_max: null, currency: null, source_metadata: { call_profile: { summary, ...extra } } } as never)
  it('nabór regionalny (Bałkany Zachodnie) i wirtualne wymiany – brak dopasowania / słabe dla projektu w Polsce', async () => {
    const { matchLive } = await import('@/lib/live/matching')
    const cb = matchLive(eu('Capacity Building in the field of Youth in Western Balkans', 'Capacity building projects support cooperation with youth organisations from the Western Balkans, youth participation, children and young people, inclusion and education.'), FDDS)
    expect(cb.recommendation).toBe('niedostepny')
    const ve = matchLive(eu('Erasmus+ Virtual Exchanges in Neighborhood East', 'Virtual exchanges for young people and youth workers: education, inclusion, children and youth dialogue across countries.'), FDDS)
    expect(['niedostepny', 'slabe']).toContain(ve.recommendation)
  })
  it('nabór kaskadowy tylko dla 6 krajów – organizacja z Polski: brak dopasowania', async () => {
    const { matchLive } = await import('@/lib/live/matching')
    const m = matchLive(eu('Call for proposals to prevent and combat violence against children – nabór kaskadowy projektu CoPower', 'Funding for CSOs addressing gender-based violence against women, girls and children; child protection.', { cascade: { project: 'CoPower', project_name: null, organizer: 'Oxfam Italia ETS', budget_total: 900000, duration: null, countries: ['Włochy', 'Grecja', 'Hiszpania', 'Serbia', 'Rumunia', 'Albania'] } }), FDDS)
    expect(m.recommendation).toBe('niedostepny')
    expect(m.conditions.find((c) => c.id === 'lokalizacja')!.detail).toMatch(/Organizacje z Polski nie są wymienione/)
  })
  it('PROO 1a dla fundacji: warunek daty rejestracji niepotwierdzony bez danych z KRS; program ogólny nie jest „słaby” tematycznie', async () => {
    const { matchLive } = await import('@/lib/live/matching')
    const live = { id: 'opp_p', programme_name: 'PROO – Priorytet 1a – edycja 2027', call_name: 'PROO 1a (2027)', country: 'PL', status: 'OPEN', themes: [], eligible_applicants: [], informal_groups: { mode: 'unknown', evidence: null }, grant_min: null, grant_max: null, currency: null, documents: [], source_metadata: { call_profile: { summary: 'Zapraszamy organizacje pozarządowe do udziału w konkursie na rozwój instytucjonalny organizacji obywatelskich w ramach PROO 2027.' } } } as never
    const m = matchLive(live, FDDS)
    expect(m.conditions.find((c) => c.id === 'status_prawny')!.result).toBe('UNKNOWN')
    expect(m.recommendation).toBe('do_sprawdzenia')
    expect(m.thematic.score).toBeGreaterThanOrEqual(60)
  })
  it('PROO 1a (rozwój instytucjonalny): projekt dla odbiorców zamiast diagnozy potrzeb organizacji – słabość wskazana wprost', async () => {
    const { reviewApplication } = await import('@/lib/review')
    const { KB_OPPORTUNITIES } = await import('@/knowledge/adapter')
    const prooOpp = KB_OPPORTUNITIES.find((x) => x.id === 'kb:proo-1a-2027')!
    const content = emptyContent()
    content.blocks.problem = { ...content.blocks.problem, content: 'Krzywdzenie dzieci i potrzeba profilaktyki oraz wsparcia dzieci i rodzin.' }
    const { findings } = reviewApplication(getForm('proo-1a'), createDraft(prooOpp, FDDS), { profile: FDDS, content, opportunity: prooOpp })
    const f = findings.find((x) => /finansuje rozwój instytucjonalny/.test(x.problem))
    expect(f).toBeTruthy()
    expect(f!.risk?.kind).toBe('merytoryczne')
    expect(findings.some((x) => x.field.startsWith('Forma prawna i data rejestracji') && x.status === 'wymaga_potwierdzenia')).toBe(true)
  })
})
