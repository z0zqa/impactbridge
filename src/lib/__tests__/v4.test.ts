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
