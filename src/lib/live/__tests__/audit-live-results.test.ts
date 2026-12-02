// AUDYT (opt-in): AUDIT_LIVE_DIR=<katalog z wynikami wyszukiwań *.json> npx vitest run src/lib/live/__tests__/audit-live-results.test.ts
// Przepuszcza prawdziwe wyniki wyszukiwania przez dopasowanie z profilem organizacji i wypisuje ranking do przeglądu.
import { describe, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import type { LiveOpportunity } from '@/lib/live/types'
import type { OrgProfile } from '@/types'
import { matchLive, rankMatches } from '@/lib/live/matching'
import { EMPTY_PROFILE } from '@/data/demoProfile'

const DIR = process.env.AUDIT_LIVE_DIR
describe.skipIf(!DIR)('audyt prawdziwych wyników', () => {
  it('ranking per profil', () => {
    for (const f of fs.readdirSync(DIR!).filter((x) => x.endsWith('.json') && !x.startsWith('req-'))) {
      const res = JSON.parse(fs.readFileSync(path.join(DIR!, f), 'utf8'))
      const req = JSON.parse(fs.readFileSync(path.join(DIR!, `req-${f}`), 'utf8'))
      const p = { ...EMPTY_PROFILE, ...req.profile } as OrgProfile
      const ranked = rankMatches((res.results as LiveOpportunity[]).map((o) => ({ o, m: matchLive(o, p, { base: 'EUR' as const, rates: { PLN: 4.25 }, date: '2026-11-27', source: 'kurs testowy (fikcyjny)' }) })))
      console.log(`\n=== ${f}: ${p.name} (${p.orgType}, ${p.city}, woj. ${p.voivodeship}, ${p.fundingNeeded} zł) – ${ranked.length} wyników; pojęcia: ${res.interpretation.concepts.map((c: { id: string }) => c.id).join(', ')}`)
      for (const { o, m } of ranked) {
        const fails = m.conditions.filter((c) => c.result === 'FAIL').map((c) => `${c.id}: ${c.detail.slice(0, 90)}`)
        const unk = m.conditions.filter((c) => c.result === 'UNKNOWN').map((c) => c.id)
        console.log(`${m.recommendation.padEnd(14)} ${String(m.relevance ?? '–').padStart(3)} | ${(o.call_name ?? o.programme_name ?? '').slice(0, 70)} [${o.status}${o.region ? `, ${o.region}` : ''}${o.eligible_applicants?.length ? `, ${o.eligible_applicants.join('/')}` : ''}]${fails.length ? `\n      ✗ ${fails.join('\n      ✗ ')}` : ''}${unk.length ? `\n      ? ${unk.join(', ')}` : ''}${m.thematic.score != null ? `\n      tematy ${m.thematic.score}: ${m.thematic.matched.join(', ') || '—'}` : ''}`)
      }
    }
  })
})
