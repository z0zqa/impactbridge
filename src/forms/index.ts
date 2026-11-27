import type { ApplicationDraft } from '@/types'
import type { PersistedState } from '@/lib/storage'
import { getOpportunity } from '@/data/opportunities'
import { DEMO_PROFILE } from '@/data/demoProfile'
import { getForm } from './templates'
import { formProgress, type FormContext } from './compose'

/** Formularz, kontekst i postęp dla szkicu wniosku. */
export function draftContext(d: ApplicationDraft, state: PersistedState) {
  const opportunity = getOpportunity(d.opportunityId)!
  const form = getForm(d.formId ?? opportunity.formId)
  const ctx: FormContext = { profile: state.profile ?? DEMO_PROFILE, content: state.content, opportunity }
  return { opportunity, form, ctx, progress: formProgress(form, d, ctx) }
}

export * from './templates'
export * from './compose'
export type * from './types'
