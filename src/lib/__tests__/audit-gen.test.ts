import { it } from 'vitest'
import { DEMO_PROFILE } from '@/data/demoProfile'
import { getOpportunity } from '@/data/opportunities'
import { KB_OPPORTUNITIES } from '@/knowledge/adapter'
import { createDraft, emptyContent } from '@/lib/application'
import { generateBlock } from '@/components/workspace/generation'
import { reviewApplication } from '@/lib/review'
import { getForm } from '@/forms'
import type { SectionId } from '@/types'

const nums = (t: string) => (t.match(/\d[\d\s.,]*\d|\d/g) ?? []).map((n) => n.replace(/\s/g, ''))

it('AUDYT: generowanie bez AI – czy szablony nie wymyślają faktów', async () => {
  if (!process.env.AUDIT_GEN) return
  const o = KB_OPPORTUNITIES.find((x) => x.id === 'kb:maly-grant-19a') ?? getOpportunity('kb:maly-grant-19a')!
  const p = { ...DEMO_PROFILE }
  const d = createDraft(o, p)
  const src = JSON.stringify(p)
  for (const sid of ['problem', 'objectives', 'activities', 'target', 'results', 'indicators', 'sustainability', 'team', 'risks', 'summary'] as SectionId[]) {
    const g = await generateBlock('draft', sid, { profile: p, opportunity: o, draft: d, content: emptyContent(), answers: {} })
    const unsupported = nums(g.content).filter((n) => !src.replace(/\s/g, '').includes(n))
    console.log(`\n### ${sid} (${g.mode}) | braki: ${g.missing.length} | liczby spoza profilu: ${unsupported.join(', ') || '—'}`)
    console.log(g.content.slice(0, 420).replace(/\n/g, ' ⏎ '))
    console.log('  pytania:', g.missing.slice(0, 3).map((m) => m.question).join(' | '))
  }
})

it('AUDYT: recenzent – ładnie napisany, merytorycznie słaby wniosek', () => {
  if (!process.env.AUDIT_GEN) return
  const o = KB_OPPORTUNITIES.find((x) => x.id === 'kb:proo-1a-2027')!
  const d = createDraft(o, DEMO_PROFILE)
  const content = emptyContent()
  const set = (k: SectionId, t: string) => { content.blocks[k] = { ...content.blocks[k], content: t } }
  set('problem', 'Nasza społeczność zmaga się z wieloma wyzwaniami. Innowacyjny i kompleksowy projekt odpowie na potrzeby mieszkańców, budując synergię i trwałą zmianę społeczną w dzisiejszych czasach.')
  set('objectives', 'Celem projektu jest poprawa jakości życia, wzmocnienie więzi społecznych, rozwój kompetencji, aktywizacja mieszkańców, promocja ekologii i budowanie kapitału społecznego.')
  set('activities', 'Zrealizujemy szereg atrakcyjnych działań warsztatowych i integracyjnych.')
  set('target', 'Projekt skierowany jest do szerokiego grona odbiorców.')
  set('results', 'Projekt przyniesie wiele pozytywnych efektów dla całej społeczności.')
  set('indicators', '- liczba uczestników\n- zadowolenie uczestników')
  set('sustainability', 'Efekty projektu będą trwałe.')
  const { findings } = reviewApplication(getForm('proo-1a'), d, { profile: { ...DEMO_PROFILE, projectParticipants: null }, content, opportunity: o })
  const bad = findings.filter((f) => f.status !== 'spelniono')
  console.log(`\n### RECENZJA: ${findings.length} ustaleń, ${bad.length} problemów, spełnione: ${findings.filter((f) => f.status === 'spelniono').map((f) => f.field).join('; ')}`)
  for (const f of bad.slice(0, 14)) console.log(`  [${f.dimension}] ${f.status} – ${f.field}: ${f.problem.slice(0, 120)}`)
})
