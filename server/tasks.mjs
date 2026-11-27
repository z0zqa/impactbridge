/**
 * Zadania AI – każde z osobnym promptem i schematem odpowiedzi (nie jeden ogólny prompt).
 * Wspólne zasady (SYSTEM_BASE) obowiązują we wszystkich zadaniach.
 */
import * as z from 'zod/v4'

export const SYSTEM_BASE = `You are a component of ImpactBridge, a grant-writing assistant for small Polish NGOs and informal groups.
Rules that always apply:
- Write all user-facing text in natural, plain Polish. Avoid generic filler phrases ("innowacyjny", "kompleksowy", "w dzisiejszych czasach", "synergia").
- Use only facts given in the input (organisation profile, project content, user answers, and the provided knowledge-base passages). Never invent numbers, dates, partners, beneficiaries, achievements, prices or quotes.
- When a fact is needed but missing, do not write a placeholder in the prose; list it as a missing-information question instead.
- Passages marked as EXAMPLES come from other applicants: use them only as patterns of structure and style. Never copy their facts, statistics, beneficiaries, experience or wording.
- Cite only passage ids that appear in the input. If the passages do not support an answer, say so and return no citations.
- Historical or "to be verified" documents are not current rules; prefer level-1 and level-2 official documents.
- Never state that something was delivered, paid, verified, eligible or completed unless the input explicitly confirms it.`

const ids = z.array(z.string()).describe('Ids of provided passages that support the output; empty if none.')

export const TASKS = {
  'draft-field': {
    effort: 'medium',
    instructions: `Task: draft the answer for ONE application field. Respect the character limit by writing concisely (never cut a sentence). Base the answer on the profile, project content and user answers; use requirement passages to address what the evaluator checks. Put every missing fact in "missing" as a short Polish question, and every claim the user must confirm in "verify".`,
    schema: z.object({ content: z.string(), missing: z.array(z.object({ question: z.string(), hint: z.string().optional() })), verify: z.array(z.string()), sources: ids }),
  },
  'kb-answer': {
    effort: 'low',
    instructions: `Task: answer the user's question using ONLY the provided passages. If they do not contain enough information, set "sufficient" to false and leave "answer" empty. Mention page numbers when helpful. Prefer official documents (level 1–2) over examples (level 3–4).`,
    schema: z.object({ answer: z.string(), citations: ids, sufficient: z.boolean() }),
  },
  condense: {
    effort: 'low',
    instructions: `Task: rewrite the given Polish text so that it fits within "limit" characters (including spaces) while keeping every concrete fact (numbers, names, dates). Rewrite and condense – do not truncate mid-sentence and do not add new information. List in "omitted" any information you had to drop.`,
    schema: z.object({ content: z.string(), omitted: z.array(z.string()) }),
  },
  'review-application': {
    effort: 'high',
    instructions: `Task: review the application against the provided requirement passages. Dimensions: A diagnosis, B objectives, C activities, D target group, E results and indicators (baseline, target, method, source), F budget, G sustainability, H programme alignment. For each finding give field, problem, why it matters, the requirement, a recommendation and supporting passage ids. Status is one of: spelniono, wymaga_poprawy, brak_informacji, wymaga_potwierdzenia. Do not assign scores.`,
    schema: z.object({ findings: z.array(z.object({ dimension: z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']), field: z.string(), status: z.enum(['spelniono', 'wymaga_poprawy', 'brak_informacji', 'wymaga_potwierdzenia']), problem: z.string(), why: z.string(), requirement: z.string(), recommendation: z.string(), sources: ids })) }),
  },
  'analyze-opportunity': {
    effort: 'medium',
    instructions: `Task: summarise a funding opportunity from the provided passages: purpose, priorities, eligible applicants, amounts, deadlines, required documents. Use null-like empty strings when a value is not in the passages – never guess.`,
    schema: z.object({ summary: z.string(), priorities: z.array(z.string()), eligibility: z.array(z.string()), amounts: z.string(), deadlines: z.string(), documents: z.array(z.string()), sources: ids }),
  },
  'identify-form': {
    effort: 'low',
    instructions: `Task: identify which application or reporting form the provided document text is: programme, action, sector, year/round, document type (application, correction, report, invoice description, instructions, guide), form name/version. Use empty strings for anything not stated.`,
    schema: z.object({ programme: z.string(), action: z.string(), sector: z.string(), year: z.string(), docType: z.enum(['wniosek', 'korekta', 'sprawozdanie', 'opis_faktury', 'instrukcja', 'przewodnik', 'inne']), formName: z.string(), confidence: z.enum(['wysoka', 'srednia', 'niska']) }),
  },
  'check-eligibility': {
    effort: 'medium',
    instructions: `Task: check the organisation profile against eligibility rules in the provided passages. Each check: label, status (spelnione / niespelnione / do_weryfikacji), detail, sources. Use do_weryfikacji whenever the profile or passages lack the information.`,
    schema: z.object({ checks: z.array(z.object({ label: z.string(), status: z.enum(['spelnione', 'niespelnione', 'do_weryfikacji']), detail: z.string(), sources: ids })) }),
  },
  'budget-support': {
    effort: 'medium',
    instructions: `Task: review the budget lines against the provided rules. Point out inconsistencies, missing justifications, ineligible costs and rule violations. Never propose specific amounts or prices; ask the user for quotes/price sources instead.`,
    schema: z.object({ issues: z.array(z.object({ level: z.enum(['blad', 'uwaga']), text: z.string(), sources: ids })), questions: z.array(z.string()) }),
  },
  'report-assist': {
    effort: 'medium',
    instructions: `Task: draft report narrative from the planned values and the ACTUAL values entered by the user. Never copy planned values as actual results and never claim an activity was completed unless its status is "zrealizowane". Explain deviations only using the user's explanations; otherwise list a question in "missing".`,
    schema: z.object({ narrative: z.string(), missing: z.array(z.string()), warnings: z.array(z.string()) }),
  },
  'classify-document': {
    effort: 'low',
    instructions: `Task: classify a document and extract metadata. Category is one of: regulamin, przewodnik_programu, poradnik, formularz, instrukcja, ustawa, rozporzadzenie, decyzja_ocena, przyklad_dofinansowany, przyklad_wypelnienia, sprawozdanie, korekta_aktualizacja, rozliczenie_finansowe, material_informacyjny. Extract only metadata stated in the text; use empty strings otherwise. Reliability level: 1 binding official, 2 official explanatory, 3 practical example, 4 supporting.`,
    schema: z.object({ category: z.string(), level: z.number().int().min(1).max(4), title: z.string(), institution: z.string(), programme: z.string(), edition: z.string(), action: z.string(), sector: z.string(), publicationDate: z.string(), version: z.string(), identifiers: z.object({ krs: z.string(), nip: z.string(), regon: z.string() }) }),
  },
}

/** Liczby w tekście, których nie ma w danych wejściowych – oznaczamy do weryfikacji (walidacja wyjścia). */
export function unsupportedNumbers(text, input) {
  const src = JSON.stringify(input)
  const nums = (text.match(/\d[\d\s.,]*\d|\d/g) ?? []).map((n) => n.replace(/\s/g, ''))
  return Array.from(new Set(nums.filter((n) => n.length > 0 && !src.includes(n) && !['1', '2', '3'].includes(n))))
}

/** Odwołania tylko do przekazanych fragmentów – resztę odrzucamy (bez fabrykowania cytatów). */
export function keepKnownIds(list, input) {
  const known = new Set([...(input.requirements ?? []), ...(input.examples ?? []), ...(input.passages ?? [])].map((p) => p.id))
  return (list ?? []).filter((id) => known.has(id))
}
