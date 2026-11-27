import type { AnswerEntry, ApplicationDraft, MissingItem, Opportunity, OrgProfile, ProjectContent, SectionId, SectionState } from '@/types'
import { assistant } from '@/lib/ai'
import { processDraft } from '@/lib/ai/markers'
import { aiStatus, callAi } from '@/lib/ai/server'
import { SECTION_BY_ID } from '@/data/sections'
import { getProgramme } from '@/knowledge/programmes'
import { search } from '@/knowledge/search'
import type { SourceRef } from '@/knowledge/types'

export interface Generated {
  content: string
  missing: MissingItem[]
  verify: string[]
  answered: number
  sources: SourceRef[]
  mode: 'ai' | 'demo'
}

/** Kontekst bazy wiedzy dla bloku: wymagania programu + (osobno) przykłady – przykłady to wzorce, nie fakty. */
async function retrieveFor(sid: SectionId, o: Opportunity) {
  const def = SECTION_BY_ID[sid]
  const p = getProgramme(o.programmeId)
  const q = `${def.title} ${def.question}`
  const official = await search(q, { context: p?.context, filters: { levels: [1, 2] }, limit: 4, perDoc: 2 }).catch(() => null)
  const examples = await search(q, { filters: { levels: [3] }, limit: 2, perDoc: 1 }).catch(() => null)
  return { official: official?.sufficient ? official.hits : [], examples: examples?.sufficient ? examples.hits : [] }
}

/**
 * Przygotowanie propozycji dla bloku treści.
 * Tryb AI (serwer z kluczem): model dostaje profil, projekt, wymagania z bazy wiedzy i przykłady oznaczone jako wzorce;
 * zwraca treść + listę braków + identyfikatory źródeł (walidowane – nieistniejące cytaty są odrzucane).
 * Tryb demonstracyjny: szablony; znaczniki zamieniamy na listę braków (processDraft).
 */
export async function generateBlock(kind: 'fill' | 'draft', sid: SectionId, ctx: { profile: OrgProfile; opportunity: Opportunity; draft: ApplicationDraft; content: ProjectContent; answers: Record<string, AnswerEntry> }): Promise<Generated> {
  const status = await aiStatus()
  if (status.mode === 'ai' && kind === 'draft') {
    const kb = await retrieveFor(sid, ctx.opportunity)
    const def = SECTION_BY_ID[sid]
    const out = await callAi<{ content: string; missing: { question: string; hint?: string }[]; verify: string[]; sources: string[] }>('draft-field', {
      field: { id: sid, title: def.title, question: def.question, charLimit: def.charLimit },
      profile: ctx.profile,
      project: Object.fromEntries(Object.entries(ctx.content.blocks).filter(([, b]) => b.content.trim()).map(([k, b]) => [k, b.content])),
      answers: Object.values(ctx.answers).map((a) => ({ question: a.question, answer: a.answer })),
      opportunity: { name: ctx.opportunity.name, isDemo: ctx.opportunity.isDemo, criteria: ctx.opportunity.evaluationCriteria.map((c) => ({ name: c.name, maxPoints: c.maxPoints })) },
      requirements: kb.official.map((h) => ({ id: h.chunkId, doc: h.doc.title, page: h.page, text: h.excerpt })),
      examples: kb.examples.map((h) => ({ id: h.chunkId, doc: h.doc.title, page: h.page, text: h.excerpt })),
    })
    const all = [...kb.official, ...kb.examples]
    const sources = out.sources.map((id) => all.find((h) => h.chunkId === id)).filter((h): h is NonNullable<typeof h> => !!h).map(({ docId, chunkId, page, section, excerpt }) => ({ docId, chunkId, page, section, excerpt }))
    const p = processDraft(out.content, ctx.answers)
    const missing = [...p.missing, ...out.missing.map((m) => ({ key: m.question.toLowerCase().replace(/[^a-z0-9ąćęłńóśźż]+/g, '-').slice(0, 80), question: m.question, hint: m.hint }))]
    return { content: p.content, missing, verify: [...p.verify, ...out.verify], answered: p.answered, sources, mode: 'ai' }
  }
  const actx = { profile: ctx.profile, opportunity: ctx.opportunity, sectionId: sid, answer: ctx.content.blocks[sid].content, draft: { ...ctx.draft, sections: ctx.content.blocks } }
  const res = kind === 'fill' ? await assistant.fillFromProfile(actx) : await assistant.draftAnswer(actx)
  const p = processDraft(res.content, ctx.answers)
  return { ...p, sources: [], mode: 'demo' }
}

export function blockPatch(kind: 'fill' | 'draft', g: Generated, cur: SectionState, mode: 'replace' | 'append' = 'replace'): SectionState {
  const content = mode === 'append' && cur.content.trim() ? `${cur.content.trimEnd()}\n\n${g.content}` : g.content
  return {
    ...cur, content, confirmed: false, feedback: undefined, updatedAt: new Date().toISOString(),
    origin: kind === 'fill' ? (mode === 'append' && cur.origin === 'ai' ? 'ai' : 'profile') : 'ai',
    missing: mode === 'append' ? [...(cur.missing ?? []), ...g.missing.filter((m) => !(cur.missing ?? []).some((x) => x.key === m.key))] : g.missing,
    verify: mode === 'append' ? Array.from(new Set([...(cur.verify ?? []), ...g.verify])) : g.verify,
  }
}

/**
 * Propozycja dla JEDNEGO pola formularza, które nie ma odpowiednika w bazie treści (np. pole z wgranego wzoru).
 * Model dostaje dokładną treść pytania, instrukcję i limit z formularza, profil, treść projektu i odpowiedzi użytkownika;
 * brakujące fakty wracają jako pytania (nie jako luki w tekście). Bez modelu AI – zwraca null (nie udajemy propozycji).
 */
export async function draftFormField(field: { id: string; label: string; instruction?: string; charLimit?: number }, ctx: { profile: OrgProfile; opportunity: Opportunity; content: ProjectContent; answers: Record<string, AnswerEntry> }): Promise<{ content: string; missing: MissingItem[]; verify: string[] } | null> {
  const status = await aiStatus()
  if (status.mode !== 'ai') return null
  const p = getProgramme(ctx.opportunity.programmeId)
  const q = `${field.label} ${field.instruction ?? ''}`
  const official = await search(q, { context: p?.context, filters: { levels: [1, 2] }, limit: 3, perDoc: 2 }).catch(() => null)
  const hits = official?.sufficient ? official.hits : []
  const out = await callAi<{ content: string; missing: { question: string; hint?: string }[]; verify: string[]; sources: string[] }>('draft-field', {
    field: { id: field.id, title: field.label, question: field.instruction ?? field.label, charLimit: field.charLimit },
    profile: ctx.profile,
    project: Object.fromEntries(Object.entries(ctx.content.blocks).filter(([, b]) => b.content.trim()).map(([k, b]) => [k, b.content])),
    answers: Object.values(ctx.answers).map((a) => ({ question: a.question, answer: a.answer })),
    opportunity: { name: ctx.opportunity.name, isDemo: ctx.opportunity.isDemo, criteria: ctx.opportunity.evaluationCriteria.map((c) => ({ name: c.name, maxPoints: c.maxPoints })) },
    requirements: hits.map((h) => ({ id: h.chunkId, doc: h.doc.title, page: h.page, text: h.excerpt })),
    examples: [],
  })
  const pr = processDraft(out.content, ctx.answers)
  const missing = [...pr.missing, ...out.missing.map((m) => ({ key: `pole-${field.id}-${m.question.toLowerCase().replace(/[^a-z0-9ąćęłńóśźż]+/g, '-').slice(0, 60)}`, question: m.question, hint: m.hint }))]
  return { content: pr.content, missing, verify: [...pr.verify, ...out.verify] }
}
