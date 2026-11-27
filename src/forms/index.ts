import type { ApplicationDraft } from '@/types'
import type { PersistedState } from '@/lib/storage'
import { getOpportunity } from '@/data/opportunities'
import { DEMO_PROFILE } from '@/data/demoProfile'
import { getForm } from './templates'
import { formProgress, type FormContext } from './compose'
import { matchForm } from '@/knowledge/formMatch'

/**
 * Formularz, kontekst, dopasowanie formularza do naboru i postęp dla szkicu.
 * Gdy nie ma potwierdzonego formularza (match.status = 'brak' / 'niezgodny'), `form` jest tylko podglądem –
 * interfejs prosi użytkownika o decyzję zamiast po cichu używać ogólnego szablonu.
 */
export function draftContext(d: ApplicationDraft, state: PersistedState) {
  const opportunity = getOpportunity(d.opportunityId)!
  const match = matchForm(opportunity, d)
  const form = getForm(match.formId ?? d.formId ?? opportunity.formId)
  const ctx: FormContext = { profile: state.profile ?? DEMO_PROFILE, content: state.content, opportunity }
  return { opportunity, form, ctx, match, usable: match.status !== 'brak' && match.status !== 'niezgodny', progress: formProgress(form, d, ctx) }
}

export * from './templates'
export * from './compose'
export type * from './types'
