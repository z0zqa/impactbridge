/** Pomiar audytu (bez asercji) – zapis metryk do docs/audit/ przy REDTEAM_OUT=<etykieta>. */
import { it } from 'vitest'
import { writeFileSync } from 'node:fs'
import { runAudit } from './redteam/run'

it('pomiar audytu red-team', () => {
  const label = process.env.REDTEAM_OUT
  if (!label) return
  const res = runAudit()
  const byKind: Record<string, number> = {}
  for (const f of res.failures) byKind[f.kind] = (byKind[f.kind] ?? 0) + 1
  const examples: Record<string, unknown[]> = {}
  for (const f of res.failures) (examples[f.kind] ??= []).length < 5 && examples[f.kind].push(f)
  const { failures, ...summary } = res
  writeFileSync(`docs/audit/redteam-${label}.json`, JSON.stringify({ ...summary, failuresByKind: byKind, examples }, null, 1))
  void failures
})
