import { it } from 'vitest'
import fs from 'node:fs'
import { matchLive } from '@/lib/live/matching'
import { DEMO_PROFILE } from '@/data/demoProfile'

it('AUDYT: dopasowanie rekordów z bazy', () => {
  const p = process.env.AUDIT_DB
  if (!p) return
  const rows = JSON.parse(fs.readFileSync(p, 'utf8')).results
  const fx = { base: 'EUR' as const, rates: { PLN: 4.4673 }, date: '2026-11-27', source: 'kurs testowy (fikcyjny)' }
  const extra = process.env.AUDIT_PROFILE ? [['profil z pliku', JSON.parse(fs.readFileSync(process.env.AUDIT_PROFILE, 'utf8'))]] : []
  for (const [name, prof] of process.env.AUDIT_PROFILE ? extra : [['grupa nieformalna, rowery, 35 000 zł', DEMO_PROFILE], ['stowarzyszenie, ogród, 20 000 zł', { ...DEMO_PROFILE, orgType: 'stowarzyszenie', name: 'Stow.', fundingNeeded: 20000, projectTitle: 'Ogród sąsiedzki', projectProblem: 'Brak zieleni', projectActivities: 'warsztaty ogrodnicze', areas: ['srodowisko', 'edukacja'] }]] as [string, unknown][]) {
    console.log(`\n### PROFIL: ${name}`)
    for (const o of rows.filter((r: { status: string }) => process.env.AUDIT_ALL || r.status === 'OPEN' || r.status === 'UPCOMING')) {
      const m = matchLive(o, prof as typeof DEMO_PROFILE, fx)
      const fails = m.conditions.filter((c) => c.result === 'FAIL').map((c) => c.id)
      const unk = m.conditions.filter((c) => c.result === 'UNKNOWN' && c.mandatory).map((c) => c.id)
      console.log(`${m.recommendation.padEnd(15)} ${String(m.relevance ?? '-').padStart(3)} | ${o.status.padEnd(9)} | ${(o.call_name ?? o.programme_name).slice(0, 60).padEnd(60)} | FAIL:${fails.join(',')} | ?:${unk.join(',')} | ${o.source_metadata?.call_profile?.family ?? '-'} min:${o.grant_min ?? o.source_metadata?.call_profile?.project_min ?? '-'} max:${o.grant_max ?? o.source_metadata?.call_profile?.project_max ?? '-'} ${o.currency ?? ''}`)
    }
  }
})
