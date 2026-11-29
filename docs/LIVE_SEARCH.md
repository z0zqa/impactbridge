# Live search for open calls

## Architecture

```
description / filters ──► interpretation (PL/EN concepts, informal group, amount)  server/live/queries.mjs
                     ──► discovery:  EC Funding & Tenders API (official)            server/live/providers/ec.mjs
                                     source registry – programme pages (NIW,         server/live/providers/crawl.mjs
                                     tracked funders' websites)                      + registry.mjs, funders.mjs
                                     web search (Brave / Claude web_search)          server/live/providers/web.mjs
                                     NGO information services – leads only           server/live/providers/aggregators.mjs
                     ──► fetching pages and documents (robots.txt, rate limits, PDF) server/live/fetcher.mjs
                     ──► field extraction with verbatim evidence (+ verified AI)     server/live/extract.mjs, ai.mjs
                     ──► status from official evidence (Europe/Warsaw), conflicts    server/live/status.mjs
                     ──► deduplication, versioned storage and alerts (SQLite)       server/live/db.mjs, service.mjs
app ◄── /api/grants/* ──► matching PASS/FAIL/UNKNOWN + fit score                     src/lib/live/matching.ts
```

- **Statuses:** OPEN, UPCOMING, CLOSED, UNVERIFIED, CANCELLED – based on official sources only. An aggregator lead not confirmed by the funder is UNVERIFIED; a page without a deadline is UNVERIFIED. Clauses in the rules (“the organiser may cancel the call”) are not treated as a cancellation.
- **Conflicts:** different dates in different sources are stored with their quotes; the funder's own call page wins and the user sees the discrepancy.
- **Deduplication:** by call identifier (e.g. `ERASMUS-YOUTH-2027-…`) or by a row of the deadline table within a programme and edition; different actions, sectors, years or priorities are never merged. Secondary sources are attached to the record.
- **Freshness:** a call is re-verified whenever its details are opened and before an application is created, and on demand (*Zweryfikuj aktualność naboru* – “check whether the call is still current”). Every change creates a new version (the previous one is kept); changes of deadline, status or amounts create alerts, and a failed refresh creates a warning. Records older than 72 h are flagged as needing verification.
- **Applications:** a template is built only from the call's official form (read by AI, every field must quote the document). Without it the app says that no confirmed form was found.
- **Security:** keys live only in server variables; page content is passed to the model as data inside `<untrusted_document>`; model evidence is checked against the source text; rate limits; input validation; an anonymous user ID in an httpOnly cookie separates saved calls and search history; contact details from the profile are never sent to the server.

## External requirements

| Feature | Requires | Without it |
|---|---|---|
| Official sources from the registry (EC API, NIW pages, tracked funders) | internet access from the server | no live search (explicit message) |
| Searching the whole web | `BRAVE_SEARCH_API_KEY` or `ANTHROPIC_API_KEY` | only the registry and NGO information services are searched; the user sees which sources were searched |
| AI extraction, eligibility analyst, grant assistant, text improvement, form reading | `ANTHROPIC_API_KEY` | rules-based extraction and matching; the assistant shows a short notice and passages from official documents (never a pretend answer) |
| Admin panel `/#/admin` | `ADMIN_TOKEN` | panel unavailable (403) |
| EUR → PLN conversion | access to api.nbp.pl | EUR amounts are not converted and the amount gate is *unconfirmed* |

Run with `npm start` (build + server on port 8787) or `npm run dev` (server + Vite). Behind a proxy (`HTTPS_PROXY`) the server restarts itself with `NODE_USE_ENV_PROXY=1`. A source that does not respond is shown to the user as “could not connect”, never as searched with no results.

## Adding sources

Add an entry to `server/live/registry.mjs` (main sources and aggregators) or to `server/live/funders.mjs` (the funder directory). Kinds: `'crawl'` (start pages + link pattern), `'ec_api'`, `'search'` (reachable only through web search; `siteQuery` = separate `site:` queries), `'wp_api'` (public WordPress search API) and `'index'` (a public call index offered to robots in `robots.txt`). `official: false` marks an aggregator. Sites that block robots (fundusze.ngo.pl – Cloudflare, the witkac.pl contest table – HTTP 403) are never scraped; only titles and snippets from web-search results are used.

## Funder directory

70 verified funders (corporate and private foundations, public institutions, EU, local government, international cooperation); the server tracks 17 of their websites for open calls. Method, verification status and the full list: [`docs/FUNDERS.md`](FUNDERS.md).

## Tests

`server/live/live.test.mjs` – local fixture sites (test only): informal groups, deadlines and statuses, expired calls, non-existent grants, aggregator vs official conflicts, versioned refresh, robots.txt, user separation, missing keys, rejecting evidence that is not in the document, form reading, sources that cannot be reached. `src/lib/live/__tests__/live.test.ts` – matching and applications built from an official form.

## Order of discovery and matching

1. Official registers (EC Funding & Tenders API) → 2. official institution pages from the registry (NIW-CRSO first, then tracked funders whose themes match the project) → 3. Brave web search (up to 8 Polish queries, `freshness=py`, aggregators last) → 4. **NGO information services** (granty.pl, grantowo.pl – WordPress API; dotacje-info.pl – index; fundusze.ngo.pl and witkac.pl – `site:` queries) → 5. fetching, extraction with evidence, status verification, deduplication, matching.

A page found by web search counts as official when it is a government, EU or BIP (public information bulletin) domain, or an organiser's page with its own rules or announcement; otherwise up to 3 outgoing links are checked. An unconfirmed aggregator lead stays *unverified*. `robots.txt` follows RFC 9309 (4xx = no restrictions, 5xx = pause), including `*` and `$` wildcards (`robotsAllows` in `fetcher.mjs`).

- **Aggregator leads** are ranked by fit to the project, and the funder's page is **always** looked up: first through links in the article, then through one query with the call's name (the page must be about the same call – shared title words). The aggregator stays attached as a secondary source; its amounts are never used.
- **Matching** (`src/lib/live/matching.ts`): mandatory gates – deadline, legal status (an informal group in EU programmes → not met: a legal entity with a PIC is required), location, project type (research/innovation vs a local project), amount (a minimum above 1.5× the need = wrong scale; a need above the maximum), consortium, partnership, duration, co-financing. A failed gate → “not for this project”, without a score. Missing data → “not enough data to assess fit”.
- **Assistant** (`POST /api/assistant`): context `{page, opportunityId, field}`; the answer draws on passages from the call's rules, announcement and FAQ (`server/live/passages.mjs`) and the knowledge base. Modes: `ai`, `zrodla` (no model – document passages), `popraw` (improving a field, with a warning about numbers absent from the text), `niedostepny` (unavailable).

## Time limit, warm-up, tracking

- **Time limit** of one search: `SEARCH_BUDGET_MS` (default 45 s). Pages are fetched 4 at a time (the fetcher spaces requests to one domain). Crawling registry pages gets up to ~60% of the limit, web search ~65%, NGO information services the rest – including fetching their lead lists. Fetches already started finish in the background and are stored for the next search.
- **Warm-up** at server start and every ~6 hours (`LIVE_WARMUP=0` disables it): NIW-CRSO pages and tracked funders' websites are loaded into the page cache (6 h TTL) in the background, so searches mostly read cached pages.
- **Unreachable sources:** if a main source (EC API, NIW) cannot be reached, the user sees a warning; an unreachable website of a single foundation is only recorded in admin diagnostics.
- **AI cost control:** when a model is configured, it analyses only pages that mention a call, competition, deadline or application.
- **Diagnostics** (`GET /api/admin/diagnostics`, header `X-Admin-Token`): integration status, environment variables (names and whether set only), database, knowledge index, recent searches with errors, event log and stage timings (`ue`, `rejestr`, `zapytania`, `wyszukiwarka`, `agregatory`).
