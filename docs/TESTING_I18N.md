# Rigorous translation tests (Polish / English)

The interface is bilingual (`tr(pl, en)`, `bilingual()` dictionaries). A translation bug can be cosmetic (Polish text in the English UI)
or functional (the logic behaves differently depending on the language). These tests target both.

| Test | What it proves | Where |
|---|---|---|
| **Static AST check** | Every `tr(pl, en)` in `src/`: English text present; no Polish words in English except proper names, quotes and form markers; **the same data `${…}` in both versions** (a translation cannot drop or add a variable); no comparisons of data with translated text (`x === tr(…)`, `.startsWith(tr(…))`, `case tr(…)`); no `tr()` evaluated at module load; no Polish text in JSX outside `tr()` – text, attributes (also template strings), literals in `{…}`, call arguments and default parameters – **also without Polish characters** (“Dodaj plik”); Polish string constants are never rendered directly; every `bilingual()` pair is complete. | `src/lib/__tests__/i18n-static.test.ts` |
| **Language invariance** | The same profile, call, content and budget give **identical decisions** in Polish and English across matching, form matching, budget validation, award analysis, quality check, reviewer (findings, risk kinds and weights, rubric), statutory routes, good practices, form field states, progress, form rules, needed information and project checks. Text is removed; codes, statuses, numbers, booleans, object shape and list lengths must match. 300 random cases (`I18N_CASES`, `I18N_SEED`) covering every catalogue, demo and knowledge-base call and every application form, plus ~3,000 live-matching pairs (synthetic organisations and calls from 27 countries) and a grid of Polish/EU/other-country live calls (regions, cascades, currencies, deadlines, informal groups). | `src/lib/__tests__/i18n-invariance.test.ts` |
| **English oracles** | (1) Every Polish word in an English message must come from the input data together with a neighbouring word (a single common word is not enough). (2) Differential: a message identical in Polish and English that contains Polish words must be, as a whole, a value from the data – otherwise it is an untranslated app message. (3) Reverse: Polish messages contain no English app sentences. | same file |
| **Browser E2E** | Poland, Germany, France × English, Polish × every screen (including the Srebrny Krok demo, a new application with all tabs, the review, Network and the region switcher): no page exceptions or error screens, `<html lang>` matches, and **every visible text node** in English passes the oracle (data corpus = app data modules, knowledge base, every API response and the browser state). | `scripts/e2e-i18n.mjs` (`npm run test:e2e-i18n`, needs `npm run server` and `npx vite --port 5173`) |

Deliberately in the original language (and excluded from the oracles by rule, not by list): verbatim quotes („…”) and source citations,
form markers `[UZUPEŁNIJ: …]` / `[DO WERYFIKACJI: …]`, the content of official Polish form templates, and data values (call, funder, organisation, place names).

## Mutation testing

Each check was verified by injecting a bug and confirming the test turns red:

| Injected bug | Caught by |
|---|---|
| Polish sentence inside an English `tr()` text | static check, English oracle |
| App message without `tr()` (only Polish) | differential oracle |
| Language-dependent logic (budget issue dropped in English) | invariance |
| Variable added to only one language version | static `${…}` check |
| Data compared with translated text | static comparison check |
| Polish JSX text / attribute without Polish characters | static JSX check |
| Polish constant rendered directly | static constant check |
| Live-matching message without `tr()`; live result depending on language | live grid + differential oracle; invariance |
| Polish word in an English page description | browser E2E |

## Bugs these tests found (fixed)

- Call details crashed: area compared with a translated string (`'cała Polska'` vs `tr(…)`).
- Network module did not load (duplicate ids in the status dictionary).
- “Type it yourself” fields were never highlighted in English (comparison with translated text that did not match).
- A Polish speaker outside Poland saw amounts in “zł” in the search query; untranslated messages in project checks, form rules, form matching, catalogue matching (priorities, missing amount), criteria fields, the “no source” notice, ~60 short labels without Polish characters (“Dodaj plik”, “Rekomendacja:”, “Sprawdzam dokumenty…”, assistant and live-call screens).
