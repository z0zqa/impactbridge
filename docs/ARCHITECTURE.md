# ImpactBridge architecture

ImpactBridge is a React application (Vite, TypeScript, Tailwind) with a light Node.js server (`node:http`, built-in `node:sqlite`). Two modules: **grant funding** (profile → calls → conditions → application → review) and **ImpactBridge Network** (cooperation between NGOs, businesses and other NGOs). The user interface is in Polish.

```
browser (React)                               Node.js server (port 8787)
───────────────                               ──────────────────────────
profile, applications, content base  ── localStorage
matching (src/lib/…/matching.ts)
search, call details        ───────────▶ /api/grants/*         live search, verification, versions (SQLite)
funder directory            ───────────▶ /api/funders          70 verified funders (server/live/funders.mjs)
grant assistant             ───────────▶ /api/assistant        AI model or document passages
field proposals, analysis   ───────────▶ /api/ai/<task>        Claude (key on the server only)
form template import        ───────────▶ /api/forms/parse      DOCX/ODT/DOC/PDF → field structure
register checks             ───────────▶ /api/registry/verify  VAT list, KRS, OPP list
Network module              ───────────▶ /api/network/*        accounts, listings, invitations, messages (SQLite)
                                         /api/admin/diagnostics  only with ADMIN_TOKEN
```

## Directory structure

```
src/
  types.ts                 domain model (profile, call, match, application, budget)
  data/                    sample projects (bike workshop, Srebrny Krok), fictional calls, application sections
  forms/                   form templates and composing fields from the content base
  knowledge/               programme records from the knowledge base, BM25 retrieval, form matching
  lib/
    matching.ts            matching of knowledge-base and sample calls (score and formal requirements kept separate)
    live/                  live-call API client, adapter, matching with mandatory gates, funder types
    application.ts         application draft, field statuses, progress, export
    review.ts, budget.ts   quality review (dimensions A–I), budget logic and awarded-amount scenarios
    projectCheck.ts        project context for the assistant, rules-based checks (no AI)
    ai/                    AI server client (server.ts) and template provider (demoProvider.ts)
    network/               Network API client, types, vocabulary shared with the server (vocab.json)
    storage.ts             data repositories: the user's account and separate storage for the sample project
  store/                   AppStore (grant module), NetworkStore (Network accounts)
  pages/                   screens, incl. Funders.tsx (funder directory) and LiveSearch.tsx
  components/              UI kit (cards, buttons, sheets) and feature components
  assets/fonts/            Poppins (local files, SIL OFL 1.1)
server/
  index.mjs                HTTP server, AI tasks, diagnostics, background warm-up (start-up and every ~6 h),
                           automatic proxy support (HTTPS_PROXY → NODE_USE_ENV_PROXY=1)
  tasks.mjs                AI task definitions (schemas, instructions, validation)
  live/                    call discovery: source registry and funder directory, fetching (robots.txt),
                           extraction with evidence, statuses, deduplication, versions, aggregators,
                           register checks, assistant
  forms/                   reading uploaded form templates
  network/                 Network module: SQLite store, API, demo worlds
scripts/                   knowledge-base build, development mode (server + Vite)
```

## Matching

* **Knowledge-base and sample calls** (`src/lib/matching.ts`): a 0–100 relevance score – themes 40, legal status 20, geography 15, amount 15, deadline and schedule 10, each component with its reasoning. **Formal requirements** are evaluated separately (*met / to be verified / not met*): legal form, area, amount, deadline, project period, own contribution and “manual” requirements from the rules – the latter are always *to be verified*. Missing profile data never results in *met*.
* **Live calls** (`src/lib/live/matching.ts`): mandatory gates (deadline, legal status, location, project type, scale of the amount, consortium, partnership, duration, co-financing) – a failed gate means *no match*, without a score; details in [`LIVE_SEARCH.md`](LIVE_SEARCH.md).
* **Places and applicants in live calls**: voivodeships are recognised in every case form (but not inside town names such as *Biała Podlaska* or *Ruda Śląska*); town names are compared by full stems after stripping case endings, so *Krakowa* = *Kraków* while *Lubliniec* ≠ *Lublin* and *Jelenia Góra* ≠ *Zielona Góra*. Exclusions in the rules (“z wyłączeniem fundacji”) are stored as `wyłączone: …` labels and fail the gate for that legal form; a cap such as “no more than one application” is not an exclusion.
* **Randomised audit** (`src/lib/live/__tests__/audit-random.test.ts`, opt-in with `AUDIT_POOL=<real results JSON>`): hundreds of random, realistic profiles × real calls; checks determinism, independence from input order (ties are broken by deadline, then id), metamorphic invariants (organisation name, letter case, whitespace, missing Polish diacritics, another city in the same voivodeship) and bias (a call recommended across unrelated fields). General NGO programmes (PROO, NOWEFIO) are assessed the same way for every eligible organisation, without claiming a thematic match.
* **Pure personalisation helpers** (`src/lib/live/personalize.ts`): the effective profile after search filters (a different voivodeship drops the profile's city), funder-directory ranking and similar funders – all unit-tested.
* **Funders similar to the project** (`src/components/live/SimilarFunders.tsx`): funders from the directory whose themes overlap with concepts recognised in the project description, with a bonus for the profile's region – a transparent overlap, not a recommendation engine.

## Assistant and AI

* **AI server** (`server/tasks.mjs`, `/api/ai/<task>`): Claude via the official SDK, structured-output responses and validation (quotes must exist in the passages provided, numbers absent from the input are flagged). The `ANTHROPIC_API_KEY` lives only on the server.
* **Without a key**: field proposals are built from the profile and templates (`src/lib/ai/demoProvider.ts`) and the interface says so; the assistant (`/api/assistant`) shows the eligibility assessment and document passages instead of a pretend answer; project checks (`projectCheck.ts`) run locally.
* **Context**: profile, selected calls, passages from call rules and the knowledge base, and the project context (budget, activities, results; demo data flagged as illustrative).

### Safety rules (templates and AI model)

1. Never invent experience, beneficiaries, results, statistics, finances or partnerships.
2. Mark missing data as `[UZUPEŁNIJ: …]` (“fill in”) and claims to confirm as `[DO WERYFIKACJI: …]` (“to verify”).
3. Never assume a formal requirement is met when information is missing.
4. Never create call rules – use only the documentation provided.
5. Content from the profile, AI proposals and user content are tagged separately (`origin`); an AI proposal requires confirmation.
6. No automatic submission of applications.

`findGaps` also detects numbers present neither in the profile nor in the rules, risky claims (experience, partnerships, statistics), missing attachments and skipped evaluation criteria – tests in `src/lib/__tests__`.

## Data

* **Browser**: grant profile, applications, project content base and settings (`localStorage`, `DataRepository` interface); the sample project has separate storage and never overwrites the user's data.
* **Server (SQLite, `data/impactbridge.sqlite`)**: calls, sources with evidence, versions and change alerts, verification log, page cache, search history and saved calls (by device ID), and the Network tables (`net_*`).
* **API keys** live only in server environment variables.

## ImpactBridge Network (NGO–business–NGO cooperation)

```
server/network/
  store.mjs      tables net_accounts, net_listings, net_connections, net_messages (same SQLite file), validation, matching
  routes.mjs     API /api/network/* – acting "as" an account (X-Network-Account header), owner = device cookie
  demo.mjs       fictional per-device demo worlds: "Pracownia Rowerowa" and "Srebrny Krok" (sports shop Kijki i Kroki)
src/
  store/NetworkStore.tsx     device accounts, active account, unread counter
  lib/network/               API client, types, vocabulary (vocab.json – shared with the server)
  pages/network/             start/sign-up, NGO and business dashboards, discovery, listings, invitations, messages, profile
  components/network/        organisation and listing cards, cooperation action, listing editor, filters
```

* **Data scope**: every query is limited to the scope of the active account – `real` (real accounts) or `demo:<device>`. Demo data never appears next to real data.
* **Invitations**: a message is required; statuses pending / accepted / declined; duplicates blocked in both directions; only the recipient can respond.
* **Messages**: only between connected accounts; refreshed every 8 s (not real-time); the contact e-mail is shown only after acceptance.
* **Matching**: a simple, explainable comparison of shared areas, support types and region (no “recommendation engine”).
* **Prototype limitation**: accounts have no password and are bound to the browser cookie.

## Demo scenarios

* **Sample project** (grant module) – separate data storage (`sampleRepository`), the user's account is untouched. `demoCase`: `rower` (Sąsiedzka Pracownia Rowerowa) or `senior` (Fundacja Srebrny Krok – profile, content blocks, a six-line budget totalling PLN 40,000, illustrative targets; `src/data/demoSenior.ts`). Fictional calls for each scenario: `demoOpportunities(demoCase)`.
* **Entry point** `#/demo/srebrny-krok` (old `#/demo/zielony-zakatek` redirects) (`src/pages/DemoLauncher.tsx`) – a fresh sample project and a fresh Network demo world, then the foundation's dashboard. The landing page links to it from the footer; demo data never appears on the landing page itself.
* **Assistant** – `src/lib/projectCheck.ts`: the project context sent to the server (`context.project`, with an `illustrative` flag) and rules-based checks without AI (budget consistency, gaps, weaknesses).

## Visual design

* Colour tokens as CSS variables in `src/index.css` (light and dark values). Three card materials: `ib-glass` (frosted glass – only for the few floating elements), `ib-card` / `ib-well` (white card with a grey inner panel) and `ib-ink` (solid navy). `ib-sub` – the grey second line of headings; `ib-num` – numbers set in Poppins.
* Typography: Poppins (headings, buttons, numbers) and Inter (body), both bundled locally.
* Accessibility: sizes in `rem`, hover effects only for fine pointers, larger tap areas on touch screens (`.tap`), support for `prefers-reduced-motion`, `prefers-reduced-transparency` and `prefers-contrast`.
* Logo in `public/brand/`.
