import { describe, expect, it } from 'vitest'
import { TASKS, keepKnownIds, unsupportedNumbers } from './tasks.mjs'

describe('serwer AI – walidacja wyjścia modelu', () => {
  it('osobne zadania z własnym schematem (nie jeden ogólny prompt)', () => {
    for (const t of ['draft-field', 'review-application', 'budget-support', 'report-assist', 'classify-document', 'identify-form', 'check-eligibility', 'analyze-opportunity']) {
      expect(TASKS[t].schema).toBeTruthy()
      expect(TASKS[t].instructions.length).toBeGreaterThan(50)
    }
  })
  it('odrzuca cytaty spoza przekazanych fragmentów', () => {
    expect(keepKnownIds(['a#p1', 'zmyslony#p9'], { requirements: [{ id: 'a#p1' }] })).toEqual(['a#p1'])
  })
  it('oznacza liczby, których nie ma w danych wejściowych', () => {
    expect(unsupportedNumbers('Pracownia dla 120 dzieci, 6 wolontariuszy.', { profile: { volunteers: 6 } })).toEqual(['120'])
  })
})
