# Knowledge base, form matching and AI

## Knowledge base (`knowledge/`, `public/knowledge/`, `src/knowledge/`)

- **Metadata source:** `knowledge/registry.json` – curated metadata for 32 documents (title, institution, programme, edition, action, sector, country, type, date, period, version, status, URL, related forms and programmes). Information missing from a document is `null` – nothing is guessed.
- **14 categories:** call rules, programme guide, handbook, form, instructions, act, regulation, decision/assessment, funded application example, completed-form example, report, correction/update, financial settlement, information material. (None of the bundled documents is the rulebook of a specific open call – which is why some facts have the status *to be verified*.)
- **Reliability 1–4:** 1 binding official, 2 official explanatory, 3 examples (not rules), 4 supporting. Currency: current / historical / to be checked.
- **Index:** `npm run build:knowledge` (requires `KB_SOURCE_DIR`, `pdftotext`, `soffice`) extracts text page by page, removes repeated headers and contact data (e-mail, phone, bank account, PESEL), splits it into chunks with page number and section, detects duplicates and versions (shared 5-grams) and writes `public/knowledge/manifest.json` + `docs/<id>.json`. The original files are not in the repository.
- **Retrieval** (`src/knowledge/search.ts`, in the browser): BM25 + light PL/EN stemming + a PL↔EN dictionary + metadata filters + context boosting (programme, edition, action, sector, form, section topic) + a penalty for historical documents and examples. An answer is *confirmed* only with a sufficient score and query coverage – otherwise the app says that no sufficient confirmation was found in the knowledge base. The AI server phrases answers using only the returned passages.
- **Admin view:** `#/wiedza` – metadata, editing (saved locally, the original untouched), duplicates and versions, discrepancies, questions to the knowledge base.
- **Sources in the UI:** every answer lists the document, page, section, passage, type, date or version and link (or states that no address is available).

## Programmes and forms

- `src/knowledge/programmes.ts` – records: PROO 1a 2027, NOWEFIO 2027 P2, Erasmus+ KA210-YOU/SCH 2027, European Solidarity Corps ESC30 2027, art. 19a small grant, art. 14 open competition, Fundusz Inicjatyw MRW 2026 (historical). Every fact has a quote; tests check that the quote exists in the index.
- `src/knowledge/formMatch.ts` – statuses: confirmed / reconstructed from the guide / demo / alternative / incompatible / missing. It checks the document type (application ≠ report ≠ correction), sector (KA210-YOU ≠ SCH) and fit with the call. Without a form: search the knowledge base, upload the official file, or knowingly choose an alternative template (labelled in the UI and the export).

## Field assistant

- Proposals never contain `[UZUPEŁNIJ]` (“fill in”) markers – `src/lib/ai/markers.ts` removes passages without data and moves the questions to the *missing information* panel; answers go to a reusable bank (`content.answers`) shared by all forms.
- Field statuses: empty, filled from the profile, AI proposal, needs verification, approved by the user, not applicable. Progress counts only approved or not-applicable fields.
- Character limits: `src/lib/condense.ts` removes whole sentences of the lowest value (generic phrases) and never cuts a sentence in half; removed sentences are shown. With the AI server: *rewrite to the limit*.

## Review, budget, documents after award

- `src/lib/review.ts` – dimensions A–H; each finding has the field, the problem, the reasoning, the requirement, a recommendation and a quote. Indicative scoring only where the documents publish weights (PROO, NOWEFIO, KA210 with thresholds).
- `src/lib/budget.ts` – validation (calculations, price sources, totals, ranges, own contribution, programme rules, suspiciously equal amounts) and *a lower amount was awarded* (difference, scenarios, draft version, approval, the original budget kept – no proportional cuts).
- `src/lib/report.ts` – final report: the plan from the copy of the application vs what the user enters as delivered.
- `src/lib/invoice.ts` – invoice descriptions: statements about delivery, payment or checking only after the user confirms them.
- Attachments: statuses required / optional / added / missing / needs update / not applicable, files in IndexedDB, a proposal to copy KRS/NIP/REGON numbers into the profile.

## AI server (`server/`)

```bash
ANTHROPIC_API_KEY=… npm run server
```

- The key lives only in a server environment variable. Without it `/api/health` returns `ai:false`; the user sees a short notice only when trying an AI feature, and the details are in the admin panel.
- Separate tasks (`server/tasks.mjs`): draft-field, kb-answer, condense, review-application, analyze-opportunity, identify-form, check-eligibility, budget-support, report-assist, classify-document – each with its own prompt and schema (structured outputs via `client.beta.messages.parse`).
- The model is set with `IMPACTBRIDGE_MODEL`, with the server-side fallback on refusal enabled (`fallbacks: "default"`).
- Output validation: quotes only from the passages provided, numbers absent from the input flagged for verification, character-limit checks, handling of refusals, rate limits and provider errors.
- Logs: task name, time and status only – never application content.
- `npm start` builds the frontend and serves it from the same process; in `npm run dev` Vite proxies `/api` to port 8787.
