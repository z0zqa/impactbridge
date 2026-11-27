import type { AssistantContext, AssistantProvider } from './types'

/**
 * SZKIELET integracji z prawdziwym modelem LLM – NIEAKTYWNY w MVP.
 *
 * Frontend wysyła wyłącznie kontekst (profil, nabór, sekcję, odpowiedź) do własnego
 * backendu (np. Supabase Edge Function `/functions/v1/assistant`). Backend:
 *  1. uwierzytelnia użytkownika,
 *  2. dokleja prompt systemowy z zasadami bezpieczeństwa (patrz docs/ARCHITECTURE.md),
 *  3. wywołuje API modelu z kluczem przechowywanym jako sekret serwera,
 *  4. zwraca treść ze znacznikami [UZUPEŁNIJ: …] / [DO WERYFIKACJI: …].
 *
 * Klucz API nigdy nie jest przechowywany ani używany w kodzie frontendu.
 */
export function createHttpProvider(endpoint: string): AssistantProvider {
  async function call<T>(action: string, ctx: AssistantContext): Promise<T> {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ action, sectionId: ctx.sectionId, answer: ctx.answer, profile: ctx.profile, opportunityId: ctx.opportunity.id }),
    })
    if (!res.ok) throw new Error(`Asystent niedostępny (${res.status})`)
    return res.json() as Promise<T>
  }
  return {
    id: 'llm-backend',
    label: 'Model AI przez bezpieczny backend',
    isDemo: false,
    fillFromProfile: (ctx) => call('fill_from_profile', ctx),
    draftAnswer: (ctx) => call('draft_answer', ctx),
    checkRequirements: (ctx) => call('check_requirements', ctx),
    findGaps: (ctx) => call('find_gaps', ctx),
  }
}
