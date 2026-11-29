import { describe, expect, it } from 'vitest'
import { SENIOR_BUDGET, SENIOR_PROFILE, seniorContent, seniorOpportunities } from '@/data/demoSenior'
import { OPPORTUNITIES } from '@/data/opportunities'
import { emptyContent } from '@/lib/application'
import { consistencyCheck, projectContext } from '@/lib/projectCheck'
import { matchOpportunity } from '@/lib/matching'

describe('scenariusz demo „Srebrny Krok”', () => {
  it('budżet sumuje się do potrzebnego finansowania', () => {
    expect(SENIOR_BUDGET.reduce((a, b) => a + (b.qty ?? 0) * (b.unitPrice ?? 0), 0)).toBe(SENIOR_PROFILE.fundingNeeded)
  })
  it('sprawdzenie spójności: każda pozycja budżetu wynika z opisanych działań', () => {
    const c = seniorContent(emptyContent())
    const items = consistencyCheck(projectContext(SENIOR_PROFILE, c, true)!, c)
    expect(items.filter((i) => i.status === 'warn' && /czemu służy/.test(i.text))).toEqual([])
  })
  it('pozycja niezwiązana z działaniami jest wskazana', () => {
    const c = seniorContent(emptyContent())
    c.budget.push({ ...c.budget[0], id: 'x', name: 'Catering na galę jubileuszową', unitPrice: 0 })
    c.budget[c.budget.length - 1].unitPrice = 1000
    const items = consistencyCheck(projectContext(SENIOR_PROFILE, c, true)!, c)
    expect(items.some((i) => i.status === 'warn' && /Catering/.test(i.text))).toBe(true)
  })
  it('fikcyjne nabory pokazują trzy wyniki: pasuje, nie pasuje kwotą, nie pasuje obszarem', () => {
    const [fit, big, region] = seniorOpportunities(OPPORTUNITIES[0]).map((o) => matchOpportunity(SENIOR_PROFILE, o))
    expect(fit.eligibility).not.toBe('niespelnione')
    expect(big.checks.find((x) => x.id === 'amount')?.status).toBe('niespelnione')
    expect(region.eligibility).toBe('niespelnione')
  })
})
