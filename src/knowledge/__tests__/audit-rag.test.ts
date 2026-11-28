import { beforeAll, it } from 'vitest'
import { useFsKnowledge } from './kbsetup'
import { search } from '@/knowledge/search'
import { getProgramme } from '@/knowledge/programmes'

beforeAll(() => useFsKnowledge())
it('AUDYT RAG: pobierane dokumenty dla pytań', async () => {
  if (!process.env.AUDIT_RAG) return
  const cases: [string, string | undefined][] = [
    ['Czy grupa nieformalna może aplikować w tym naborze?', 'proo-1a-2027'],
    ['Czy grupa nieformalna może aplikować w tym naborze?', 'esc30-2027'],
    ['Czy grupa nieformalna może aplikować w tym naborze?', undefined],
    ['Czy możemy kupić narzędzia i wyremontować kiosk?', 'proo-1a-2027'],
    ['Czy musimy zapewnić wkład własny?', 'maly-grant-19a'],
    ['Jaki jest limit kosztów administracyjnych?', 'nowefio-2027-p2'],
    ['Jakie są kryteria oceny wniosku i ile punktów?', 'erasmus-ka210-you-2027'],
  ]
  for (const [q, pid] of cases) {
    const ctx = pid ? getProgramme(pid)?.context : undefined
    const r = await search(q, { context: ctx, limit: 4 })
    console.log(`\n### ${q} [${pid ?? 'bez kontekstu'}] sufficient=${r.sufficient}`)
    for (const h of r.hits) console.log(`  L${h.doc.level} ${h.doc.id} s.${h.page} | ${h.doc.validity ?? ''} | ${h.excerpt.slice(0, 140).replace(/\n/g, ' ')}`)
  }
})
