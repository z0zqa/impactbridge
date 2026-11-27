import type { Opportunity, OpportunityStatus } from '@/types'
import { PROGRAMMES, type ProgrammeRecord } from './programmes'

export const KB_PREFIX = 'kb:'
export const isKbOpportunity = (id: string) => id.startsWith(KB_PREFIX)

function status(rec: ProgrammeRecord): OpportunityStatus {
  if (rec.validity === 'historyczny') return 'zamkniety'
  if (rec.deadline && new Date(rec.deadline).getTime() < Date.now()) return 'zamkniety'
  return 'otwarty'
}

/**
 * Nabór zbudowany z rekordu programu w bazie wiedzy.
 * Brakujące wartości NIE są uzupełniane domysłami – trafiają do `unknown`, a dopasowanie oznacza je „do weryfikacji”.
 */
export function programmeToOpportunity(rec: ProgrammeRecord): Opportunity {
  const unknown: NonNullable<Opportunity['unknown']> = ['tematyka']
  if (rec.minGrant == null && rec.maxGrant == null) unknown.push('kwota')
  if (rec.currency === 'EUR') unknown.push('kwota')
  if (!rec.deadline) unknown.push('termin')
  if (!rec.durationMonths) unknown.push('czas')
  if (!rec.geography) unknown.push('geografia')
  if (!rec.applicants.length) unknown.push('wnioskodawcy')
  const maxM = rec.durationMonths?.max ?? 120
  return {
    id: `${KB_PREFIX}${rec.id}`,
    programmeId: rec.id,
    isDemo: false,
    currency: rec.currency,
    unknown: Array.from(new Set(unknown)),
    name: rec.name,
    funder: rec.institution,
    funderType: 'fundusz publiczny',
    shortDescription: `Rekord z bazy wiedzy (${rec.docIds.length} dok.). Dane z dokumentów źródłowych – przed złożeniem sprawdź aktualny regulamin.`,
    description: [...rec.notes].join(' '),
    status: status(rec),
    deadline: rec.deadline ?? '2999-12-31',
    minGrant: rec.minGrant ?? (rec.lumpSums ? Math.min(...rec.lumpSums) : 0),
    maxGrant: rec.maxGrant ?? (rec.lumpSums ? Math.max(...rec.lumpSums) : 0),
    eligibleApplicants: rec.applicants.map((a) => ({ type: a.type, mode: a.mode, note: a.note })),
    geography: { scope: rec.geography === 'cała Polska' ? 'cała Polska' : 'województwa', note: rec.geography ?? 'Brak informacji o obszarze w bazie wiedzy.' },
    areas: [],
    priorities: [],
    keywords: [],
    ownContribution: { required: false, minPercent: 0, allowNonFinancial: true, note: rec.coFinancing ?? 'Brak informacji o wkładzie własnym w bazie wiedzy.' },
    minDurationMonths: rec.durationMonths?.min ?? 1,
    maxDurationMonths: maxM,
    latestEnd: '2099-12',
    eligibleCosts: rec.eligibleCosts,
    ineligibleCosts: rec.ineligibleCosts,
    requiredDocuments: rec.attachments.map((a, i) => ({ id: `kb-${i}`, name: a.name, mandatory: a.mandatory })),
    manualRequirements: [],
    evaluationCriteria: rec.criteria.map((c, i) => ({ id: `k${i + 1}`, name: c.name, maxPoints: c.maxPoints ?? 0, description: c.maxPoints == null ? 'Waga kryterium nie występuje w dokumentach bazy wiedzy.' : '', keywords: [], sections: c.sections as Opportunity['evaluationCriteria'][number]['sections'] })),
    applicationInstructions: rec.notes,
    sectionGuidance: {},
    formId: rec.formId ?? 'ib-ogolny',
    sourceUrl: '',
    sourceDocuments: [],
    lastVerified: '',
  }
}

export const KB_OPPORTUNITIES: Opportunity[] = PROGRAMMES.map(programmeToOpportunity)
