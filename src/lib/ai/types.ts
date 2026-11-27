import type { ApplicationDraft, FeedbackItem, Opportunity, OrgProfile, SectionId } from '@/types'

/**
 * Kontrakt asystenta. MVP używa `demoProvider` (szablony, bez modelu AI).
 * Docelowo `httpProvider` wywoła bezpieczny backend (np. Supabase Edge Function),
 * który przechowuje klucz API modelu LLM po stronie serwera. Klucz NIGDY nie trafia do frontendu.
 */
export interface AssistantContext {
  profile: OrgProfile
  opportunity: Opportunity
  sectionId: SectionId
  /** Bieżąca treść odpowiedzi w sekcji. */
  answer: string
  draft: ApplicationDraft
}

export interface AssistantProvider {
  id: string
  label: string
  /** true = brak prawdziwego modelu AI; wyniki pochodzą z szablonów. */
  isDemo: boolean
  fillFromProfile(ctx: AssistantContext): Promise<{ content: string; missing: string[] }>
  draftAnswer(ctx: AssistantContext): Promise<{ content: string; missing: string[] }>
  checkRequirements(ctx: AssistantContext): Promise<FeedbackItem[]>
  findGaps(ctx: AssistantContext): Promise<FeedbackItem[]>
}

/** Znaczniki wstawiane do treści – widoczne dla użytkownika i wykrywane przez aplikację. */
export const MARK_FILL = 'UZUPEŁNIJ'
export const MARK_VERIFY = 'DO WERYFIKACJI'
export const fill = (what: string) => `[${MARK_FILL}: ${what}]`
export const verify = (what: string) => `[${MARK_VERIFY}: ${what}]`

export const FILL_RE = /\[UZUPEŁNIJ:[^\]]*\]/g
export const VERIFY_RE = /\[DO WERYFIKACJI:[^\]]*\]/g
