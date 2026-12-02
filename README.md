<div align="center">

<img src="public/brand/logo-navy.png" alt="ImpactBridge" width="180" />

# ImpactBridge

**Good initiatives shouldn't lose to paperwork.**

An evidence-first platform for small NGOs, informal groups and grassroots initiatives – in Poland and, in English, in all 27 EU member states:<br/>
find funding that actually fits, understand whether you are eligible, prepare a credible application — without invented facts —<br/>
and connect with businesses and other organisations that can support the project.

*Built at the **2nd edition of Ideathon** (28 November 2026) · free for NGOs and social projects · non-commercial licence*

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522.5-339933?logo=node.js&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-38bdf8?logo=tailwindcss&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003b57?logo=sqlite&logoColor=white)
![Claude](https://img.shields.io/badge/AI-Claude_(optional)-d97757)
[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/license-PolyForm_Noncommercial_1.0.0-0A1F44)](LICENSE)

<img src="docs/demo/srebrny-krok-demo.gif" alt="ImpactBridge demo: Fundacja Srebrny Krok – dashboard, live grant search with a real open call, assistant, business partnership and messaging" width="100%" />

<sub>24-second walkthrough of the fictional <b>Fundacja Srebrny Krok</b> demo case. The organisation, the company, the messages and the example calls are fictional and labelled DEMO; the live-search frame shows a <b>real, open call</b> found by the app in official sources.</sub>

</div>

> [!NOTE]
> The user interface is in **Polish**, with a **European edition in English** for organisations from all 27 EU member states: on the first visit the app asks where the organisation is based and then searches that country's funders plus EU programmes — see [`docs/EU_EDITION.md`](docs/EU_EDITION.md).
> Code identifiers are in English; in-code documentation is mostly Polish.

---

## Table of contents

- [Why ImpactBridge](#why-impactbridge)
- [Feature tour](#feature-tour)
- [European edition – 27 EU countries, English](#european-edition--27-eu-countries-english)
- [ImpactBridge Network](#impactbridge-network)
- [Demo case study: Fundacja Srebrny Krok](#demo-case-study-fundacja-srebrny-krok)
- [Visual design](#visual-design)
- [Design principles](#design-principles)
- [How it works](#how-it-works)
- [Data sources](#data-sources)
- [Matching methodology](#matching-methodology)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Before you deploy it publicly](#before-you-deploy-it-publicly)
- [Security and privacy](#security-and-privacy)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Documentation](#documentation)
- [About the project and licence](#about-the-project-and-licence)

## Why ImpactBridge

Small community groups in Poland — a few neighbours renovating a kiosk into a bike-repair workshop for kids, a parents' association, a local foundation — routinely miss funding they could get, or waste weeks on calls they were never eligible for. The information is scattered across ministry websites, PDF regulations, EU portals and municipal bulletins, and the formal language is a barrier in itself.

ImpactBridge walks a team from a project idea to a reviewed, export-ready draft:

1. **Profile once** — organisation, legal form, region, project, budget.
2. **Search live** — official registers (European Commission Funding & Tenders, NIW-CRSO), the websites of tracked funders, NGO information services and (optionally) web search; every deadline is checked against an official document. A directory of **70 verified funders** shows who else funds similar projects.
3. **Understand eligibility** — mandatory conditions are shown as *met / not met / unconfirmed*, each with a quote from the source.
4. **Write on the right form** — the application uses the funder's actual form structure (or a form you upload), reuses your profile and asks targeted questions instead of filling gaps with fiction.
5. **Review like an evaluator** — completeness, consistency, budget logic and the five most serious weaknesses, with formal disqualifiers first.
6. **Find partners** — publish a support request and connect with businesses (equipment, in-kind donations, expertise, employee volunteering, funding) or other NGOs in **ImpactBridge Network**.

The guiding rule: **a wrong recommendation is worse than no recommendation, and a fabricated statement is worse than an empty field.**

## Feature tour

### Live funding search with honest results

Describe the project in plain language. ImpactBridge extracts concepts (children, local community, water retention and nature-based solutions, urban biodiversity, sustainable mobility…), builds local and national queries, searches official sources first and verifies each call before ranking it. Searches are capped at about 45 seconds and official programme pages are pre-loaded when the server starts. If nothing fits, it says so — and explains why the closest candidates were rejected.

<img src="docs/screenshots/03-search.jpg" alt="Funding search with an honest empty state" width="100%" />

### A directory of 70 verified funders

Small organisations rarely know who funds projects like theirs beyond the big public programmes. The **Grantodawcy** page lists 70 funders checked by hand on 29 November 2026 — corporate foundations (banks, energy, mining, lottery, telecoms, utilities), private foundations and programme operators, ministries and national institutes, all 16 regional environmental funds, EU programmes and international sources — filterable by type, theme and region (pre-set from the organisation profile). Every entry links to the official programmes page and states how it was verified; amounts and deadlines are deliberately not stored, because they change every edition. Seventeen funder websites are tracked automatically for open calls, and search results end with *“who else funds similar projects”* — funders whose themes match the project description.

<img src="docs/screenshots/16-funders.jpg" alt="Directory of verified funders with type, theme and region filters" width="100%" />

### Call details: eligibility, evidence and official sources

Every call shows its verified status (*open / announced / closed / cancelled / unverified*), deadline, grant range per project, mandatory conditions with their status, field-level evidence quoted from the regulations, the official documentation and a version history of changes.

<img src="docs/screenshots/04-grant-detail.jpg" alt="Call details with mandatory conditions and evidence" width="100%" />

### Applications on the correct form

Applications follow the structure of the funder's form (art. 19a simplified offer, PROO, NOWEFIO, Erasmus+ KA210, European Solidarity Corps…). Fields are composed from the organisation profile and a shared project-content base, character limits are enforced, and missing facts become explicit questions. A field that still lacks information cannot be approved and never counts towards progress.

<img src="docs/screenshots/05-application.jpg" alt="Application workspace with missing-information questions" width="100%" />

### Quality review that looks for reasons to reject

A rules-based reviewer checks the draft against programme requirements across nine dimensions (diagnosis, objectives, activities, target group, results and indicators, budget, sustainability, programme fit, internal consistency). The **most serious problems** are listed first — a formal disqualifier is never buried under stylistic remarks. Where a programme publishes scoring criteria, the indicative self-assessment uses only those official weights.

<img src="docs/screenshots/06-quality-review.jpg" alt="Quality review with prioritised problems" width="100%" />

### Bring your own form (Word / PDF)

Funders often publish their own templates. Upload a DOCX, ODT, DOC or text-based PDF: ImpactBridge reads sections, fields, character limits, required markers, tables and declarations, shows an editable preview, and builds a template you can fill from your project content.

<img src="docs/screenshots/07-form-import.jpg" alt="Preview of an uploaded application form" width="100%" />

### A grant assistant that admits what it doesn't know

The *Asystent grantowy* knows the current project — mission, activities, target groups, location, budget lines and expected results — and answers in the context of the selected call and the retrieved documents, always showing its sources. Project checks work even without an AI model: budget vs funding need and activities, results vs indicators, missing information (asked as questions, never assumed) and typical weaknesses. Without a model it does not pretend: it shows rules-based assessments and the most relevant passages from the official documents; illustrative demo figures are always flagged as such.

<img src="docs/screenshots/08-assistant.jpg" alt="Grant assistant with rules-based assessment and document passages" width="100%" />

### Also included

| Feature | What it does |
|---|---|
| **Budget logic** | Itemised lines, category totals, funding models (simplified grant, public task, lump sums), awarded-amount scenarios — changes are applied only after explicit approval and the original budget is kept. |
| **Reports and follow-up documents** | Final reports separate *planned* from *actual* results; corrections and invoice descriptions never state that something was delivered or paid unless the user confirmed it. |
| **Knowledge base** | 32 source documents (regulations, guides, official forms, legal acts) with page-level citations and a source hierarchy. Public examples of funded applications are background learning material for answer structures — never rules, never cited as sources and hidden from the default list. |
| **Sample projects** | Two one-click demo scenarios (exercise and health checks for seniors, neighbourhood bike-repair workshop) stored separately from real user data; fictional calls are labelled and never appear in live results. |
| **Organisation registry check** | NIP/KRS verified against the Ministry of Finance VAT list, the KRS open API and the NIW-CRSO public-benefit list; every confirmed field shows its source. |
| **Light and dark mode, mobile** | System, light or dark theme; spring-based sheets and drawers with drag-to-dismiss; respects reduced-motion, reduced-transparency and high-contrast settings. |
| **Admin diagnostics** | Integration status, environment flags, database stats, search query log and errors — behind an admin token, never shown to regular users. |

<p align="center">
  <img src="docs/screenshots/09-dark-mode.jpg" alt="Dark mode" width="72%" />
  &nbsp;
  <img src="docs/screenshots/10-mobile-dashboard.jpg" alt="Mobile dashboard" width="22%" />
</p>

## European edition – 27 EU countries, English

ImpactBridge is no longer Polish-only. **Organisations from any of the 27 EU member states can use it in English** (or Polish), with funding sources from **their own country plus EU programmes**.

**How to use it**

1. On the first visit the app asks **“Where is your organisation based?”** – pick one of the 27 EU countries (searchable, with flags) and the interface language (English / Polski).
2. The choice can be changed at any time with the **country/language switch** (`🇩🇪 DE · EN`) in the side menu, the mobile menu and the landing page.
3. **Poland** keeps the full Polish edition (NIW-CRSO, local government, Polish foundations, KRS/NIP/REGON). **Any other EU country** gets its national sources (Erasmus+ / European Solidarity Corps national agencies, public civil-society funds, major foundations) plus EU-wide programmes from the European Commission's Funding & Tenders API.

| Area | What adapts to the country |
|---|---|
| Funding search | Queries in English **and the country's language**, restricted to the country's official sources and `europa.eu`; results only from that country and EU-level calls |
| Funders directory | National catalogue for 26 countries + EU-wide funders (EEA/Norway Grants and the Visegrad Fund only where they apply) |
| Organisation profile | Country → legal form → **only the relevant identifiers** (e.g. VR number for a German e.V., RNA/SIRET for a French association, KVK/RSIN for a Dutch stichting); informal groups never asked for registration or tax numbers; host organisation (fiscal sponsor) supported |
| Application autofill | A form asking for a Polish KRS gets a German organisation's VR number **under its own name, marked “to confirm”** – identifiers are never treated as interchangeable |
| Money | Budget in **PLN in Poland, EUR elsewhere** (switchable); grant amounts kept in their original currency (EUR, DKK, SEK, CZK, HUF, RON, PLN) with an estimated equivalent from **European Central Bank reference rates**, dated and sourced |
| Matching | Hard criteria first – applicant country (not the funder's country), legal-form category, informal-group route, registration, years of operation, region, deadline – then thematic fit; explanations in the interface language |
| AI assistant | Answers in the interface language |

`EDITION=eu` on the server only makes the first-visit picker appear in English; the actual choice belongs to each user and is stored in their browser.

**Status.** The national catalogue and the legal-form/identifier configuration for the 26 non-Polish countries were compiled from known institutions; addresses and formats still need checking against official registers (the app shows “Check on site”). Every screen is now available in English (application workspace, quality review, knowledge base, Network module, settings). Source content stays in its original language: Polish call data and verbatim quotes from call rules, the good-practice library built from Polish guides, official Polish form templates and the fictional demo case. Details: [`docs/EU_EDITION.md`](docs/EU_EDITION.md); country-by-country funding research (366 sources, CSV included): [`reports/`](reports/); matching audit: [`docs/audit/AUDIT_REPORT.md`](docs/audit/AUDIT_REPORT.md).

## ImpactBridge Network

A second module connects **NGOs with businesses** — and NGOs with each other. After choosing an account type, each side gets its own dashboard and navigation in the same design system.

| NGO account | Business account |
|---|---|
| Dashboard, Find partners, NGO community, My requests, Invitations, Messages, Profile, link back to Grant funding | Dashboard, Discover NGOs, Support opportunities (NGO requests + own offers), Partnership requests, Messages, Company profile |

- **Profiles** — NGO: mission, thematic areas, geographic scope, current projects, support needed, forms of NGO-to-NGO cooperation. Business: industry, scope, CSR/ESG focus areas and six support categories (financial, equipment and materials, professional services, expertise and mentoring, employee volunteering, in-kind donations). An NGO profile can be pre-filled from the grant-module profile.
- **Requests and offers** — NGOs publish support requests (project, support types, optional estimate, status *open / in discussion / fulfilled*); businesses publish offers (conditions, status *available / in discussion / closed*).
- **Discovery** — search plus filters by thematic area, support type and place; every card explains *what is shared* (needs ↔ offered support, themes, region). Ranking is a transparent overlap score, not a recommendation engine.
- **Partnership requests** — an introductory message is required; statuses *pending / accepted / declined*; duplicates are blocked in both directions; only the recipient can respond.
- **Messaging** — persisted conversations between connected organisations, timestamps, unread counts, sender/recipient clearly distinguished; refresh-based (polling every 8 s), not real-time. Contact e-mail is revealed only after a request is accepted.
- **Demonstration scenarios** — *Fundacja Srebrny Krok* with the sports shop *Kijki i Kroki* (see below) and *Sąsiedzka Pracownia Rowerowa* with a fictional tool company, plus a few other fictional organisations. Each browser gets its own copy that can be reset; every item is labelled *Demo – fikcyjne* and demo data never appears next to real accounts.

<img src="docs/screenshots/12-network-ngo-dashboard.jpg" alt="NGO dashboard in the Network module (demo scenario)" width="100%" />

<p align="center">
  <img src="docs/screenshots/14-network-discover.jpg" alt="A business discovering NGO support requests" width="49%" />
  <img src="docs/screenshots/13-network-business-dashboard.jpg" alt="Business dashboard" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshots/15-network-messages.jpg" alt="Messages between partners" width="49%" />
</p>

**Persistence.** Profiles, listings, requests and messages live in the server's SQLite database (`net_*` tables in the same file as the grant data). Accounts belong to the browser's device cookie — there are no passwords in this prototype; one device can hold several accounts and switch between them. Every query is limited to the acting account's *scope*: `real` for real accounts, `demo:<device>` for the fictional scenario.

## Demo case study: Fundacja Srebrny Krok

A complete, clickable story across both modules — **NGO profile → project → real grant search → eligibility → assistant → business partnership → messaging** — using a fictional, clearly labelled organisation.

- **Organisation** — *Fundacja Srebrny Krok*, a fictional local foundation from Warsaw's Praga district (exercise, health prevention and social contact for older people). No registry numbers, member counts or track record are invented — the app shows them as missing.
- **Project** — *„Srebrny Krok – ruch i profilaktyka dla seniorów z Pragi”* (“exercise and health checks for seniors”): exercise classes twice a week, nordic walking with an instructor, physiotherapist consultations and simple screenings, six health workshops and a walking club. Illustrative budget of **PLN 40,000** in six lines and illustrative targets (60 participants, 80 classes, 6 workshops, 60 consultations, 1 walking club) — presented as targets, never as measured results.
- **Grants** — the **live search** runs on real sources (European Commission, NIW-CRSO, tracked funder pages, web search, NGO portals) and, for this profile, finds a real open call that fits (*PROO 1a 2027*, deadline read from the official page), plus weaker matches with explanations. Three fictional example calls additionally show three eligibility outcomes (fits, amount mismatch, region mismatch). The case was chosen because real open calls exist for it — the app never invents results.
- **Assistant** — project context panel, calls ranked by the profile, project-specific checks (budget consistency, missing information, weaknesses).
- **Network** — the foundation's request *„Kijki, instruktorzy i wolontariusze dla seniorów z Pragi”* (“poles, instructors and volunteers for seniors”), the fictional sports shop **Kijki i Kroki** (nordic-walking poles, an instructor's employee volunteering, funding), a partnership request, acceptance and a message exchange; invitation and message texts are prepared so the flow needs no typing.

**Launch:** the *Demo: Srebrny Krok* link in the landing-page footer, or open **`/#/demo/srebrny-krok`** (the old `/#/demo/srebrny-krok` link still works) — every launch resets the scenario in both modules without touching the user's own data. Step-by-step script: [`docs/DEMO.md`](docs/DEMO.md).

<img src="docs/screenshots/02-dashboard.jpg" alt="Dashboard of the demo foundation with the seniors project, budget and targets" width="100%" />

## Visual design

A calm, “soft-minimal” interface in the ImpactBridge colours (navy `#0A1F44`, blue `#1E4DB7` / `#2F6BFF`): light, large **Poppins** headings with a second line in grey, **Inter** for body text, generously rounded cards in three materials — frosted glass, white with a grey inner panel, and solid navy — and pill buttons with an attached arrow. There is no decorative imagery: the landing page shows what the app actually does (profile → conditions with evidence → application). All colours are design tokens (CSS variables) shared by every module, with dark-mode values, a visible focus ring, reduced-motion, reduced-transparency and high-contrast fallbacks, sizes in `rem` so the layout follows the user's text size, touch targets of at least 36 px, and layouts checked at 390, 768, 1024 and 1440 px for clipped or overflowing content. Fonts are bundled locally — no requests to third-party font services.

<img src="docs/screenshots/01-welcome.jpg" alt="Landing page" width="100%" />

## Design principles

- **Evidence before claims.** Every important funding fact (deadline, grant range, eligible applicants, co-financing) carries a quote and a source URL. Facts without evidence are shown as unknown.
- **Eligibility is separate from relevance.** A thematically attractive call that fails a mandatory condition is marked *no match*, regardless of its score.
- **Programme ≠ call ≠ project.** Total programme budgets, call budgets and per-project minimum/maximum grants are never confused; EUR amounts are converted at the official NBP rate with its date.
- **No silent substitution.** If the correct application form is unknown, the user decides explicitly — a generic template is never used in its place without a visible warning.
- **AI is optional and honest.** All core functions work without a model. When a model is connected, it receives the retrieved documents as untrusted data, its citations are validated, and numbers not present in the input are flagged.
- **Untrusted content stays data.** Web pages and uploaded documents are wrapped and treated as data, never as instructions (prompt-injection resistant by design).

## How it works

```mermaid
flowchart LR
  subgraph Client["Browser (React + TypeScript)"]
    P[Profile & project] --> S[Search UI]
    S --> M[Matching engine<br/>gates + weighted fit]
    M --> D[Call details]
    D --> W[Application workspace]
    W --> R[Reviewer & budget checks]
    KB[(Knowledge base index<br/>BM25 + citations)] --> W
    KB --> A[Grant assistant]
  end
  subgraph Server["Node.js server"]
    API[/REST API/] --> Q[Query builder]
    Q --> EC[EC Funding & Tenders API]
    Q --> NIW[NIW-CRSO crawler]
    Q --> BR[Brave Search]
    Q --> AG[NGO aggregators<br/>leads only]
    Q --> FD[Tracked funder sites<br/>directory of 70 funders]
    EC & NIW & BR & AG & FD --> F[Fetcher<br/>robots.txt · rate limits · PDF→text]
    F --> X[Evidence extraction<br/>status · dedup · versions]
    X --> DB[(SQLite)]
    API --> FX[NBP exchange rates]
    API --> FI[Form import<br/>DOCX · ODT · DOC · PDF]
    API -. optional .-> LLM[Claude via Anthropic SDK]
  end
  S <--> API
  A <--> API
  W <--> API
```

- **Frontend** — Vite, React 18, TypeScript, Tailwind CSS (colour tokens as CSS variables for theming), React Router. User data is persisted locally in the browser.
- **Backend** — a dependency-light Node.js server (`node:http`, built-in `node:sqlite`) that discovers, fetches, extracts and verifies calls, stores versions and alerts, reads uploaded forms and proxies the optional AI model. API keys never reach the browser.
- **AI (optional)** — Anthropic Claude through the official SDK with structured outputs: field drafting, eligibility analysis, form-structure reading, text improvement. Every task has its own schema and post-validation.

## Data sources

| Source | Type | Used for | Status in the MVP |
|---|---|---|---|
| European Commission — Funding & Tenders portal | Official API | EU calls (Erasmus+, CERV, LIFE, ESC, Horizon, Digital Europe…) | Live |
| Narodowy Instytut Wolności — CRSO (NOWEFIO, PROO and others) | Official website + PDF regulations | Polish government programmes for NGOs | Live |
| **Funder directory — 70 verified funders** ([list](docs/FUNDERS.md)): corporate foundations (ORLEN, PZU, PGE, Enea, TAURON, KGHM, JSW, Totalizator Sportowy, LOTTO, Erste, BNP Paribas, Orange, Veolia, E.ON…), private foundations and programme operators (Batory, Active Citizens Fund, PAFW, Działaj Lokalnie, Gotowi na Przyszłość…), public institutions (KPRM, NCK, Ministry of Culture, PFRON, 16 regional environmental funds…), international (FWPN, PNWM, Visegrad Fund, EEA grants, US Embassy) | Official websites, each checked by hand (29.11.2026) | *Grantodawcy* page and “who else funds similar projects” suggestions; 17 funder sites tracked automatically for open calls | Live |
| Brave Search API | Web search | Organisers' pages, local and foundation calls | Live (requires key) |
| Polish public registers — VAT taxpayer list (MF), KRS open API (MS), public-benefit (OPP) list (NIW-CRSO) | Official APIs / XLSX | Verifying the organisation profile (name, NIP, REGON, address, OPP status) | Live; an unavailable register is shown as *not checked*, never as *not found* |
| Granty.pl, Grantowo.pl | Aggregators — public WordPress search API | Discovery leads; most articles link to the funder's page | Live |
| Dotacje-info.pl | Aggregator — public call index (allowed in robots.txt) | Discovery leads for local and national calls | Live |
| Fundusze.ngo.pl | Aggregator behind bot protection | Leads from web-search titles and snippets only | Live (requires search key) |
| Witkac.pl | Organisers' own application system | Calls published by municipalities and institutions | Via web search only (its contest table is not open to programs) |
| Narodowy Bank Polski | Official API | EUR → PLN conversion with table number and date | Live |
| Knowledge base (`public/knowledge`) | 32 curated documents | Rules, forms, criteria, citations, RAG | Bundled |
| Sample scenario | Fictional data | Product demo only, isolated storage | Bundled |

Discovery order: official registers → official institution pages → web search → NGO aggregators → fetch and extract → verify status → deduplicate → match.

Aggregators are **leads, never confirmation**. Each lead is ranked by fit to the project, then resolved to the funder: first through links in the article, then (for sites that give no link or block programs) through one web search with the call's name, accepted only when the page names the same call. The aggregator stays attached as a secondary source and its dates are recorded as conflicts if they differ. A lead that cannot be traced to the funder is stored as *unverified* and its amounts are dropped — in testing, an aggregator title advertised “up to PLN 49,800” for a call whose own text capped grants at PLN 10,000. Sites that block automated access (Cloudflare, HTTP 403, `robots.txt`) are not scraped around.

## Matching methodology

Matching runs in the browser (`src/lib/live/matching.ts`) and is fully reproducible.

1. **Mandatory gates** — call availability, applicant legal form (informal groups vs registered organisations, EU legal-entity requirements, “European NGOs only” calls), geography, project type (research/innovation vs local initiatives), funding scale (minimum above the need, maximum below it), consortium and partnership requirements, duration. Each gate is **met / not met / unconfirmed**, with evidence. When a live call matches a programme verified in the knowledge base, missing conditions are taken from the official documents, with a quote.
2. **Fit score (0–100)** — only when no gate fails and the call has a real description: thematic fit 50 · financial fit 25 · operational fit 15 · formal certainty 10. Generic shared words cap the thematic score; a programme whose stated purpose (e.g. scouting, crafts, humanitarian aid) is unrelated to the project is capped as well.
3. **Qualitative category** — *very good / good / conditional / weak / insufficient data / no match*. Calls with an unconfirmed deadline are never recommended.

The score is labelled *“Dopasowanie do projektu”* (fit to the project) and is **never** presented as a probability of funding.

## Getting started

### Requirements

- **Node.js ≥ 22.5** (uses the built-in `node:sqlite`; 22.21+ recommended for `NODE_USE_ENV_PROXY`)
- Optional system tools: `pdftotext` (poppler-utils) for PDFs, LibreOffice (`soffice`) for legacy `.doc`/`.rtf` uploads

### Install and run

```bash
npm install
```

Development — one command starts both the API server (port 8787) and Vite (port 5173, `/api` proxied to the server):

```bash
npm run dev
```

(`npm run dev:ui` starts Vite alone; the Network module and live search then report that the server is not responding.)

Production build served by the Node server on port 8787:

```bash
npm start
```

For a production deployment (Docker image, systemd, reverse proxy, HTTPS, backups) see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

The server scripts pass `--experimental-sqlite`, so Node 22.5–22.12 works too. Run the full app through the server (`npm start` or `npm run dev`) — the Vite UI alone cannot reach the API.

Open the app, then **create your profile**, click **„Zobacz przykład”** (“see an example”) for the bike-workshop sample, or open **`/#/demo/srebrny-krok`** (also linked in the footer) for the full case study. Start the server a minute or two before a demo: it pre-loads official programme pages in the background. A step-by-step presentation script is in [`docs/DEMO.md`](docs/DEMO.md).

## Configuration

Copy `.env.example` to `.env` in the project folder and fill in the values — the server loads `.env` automatically on start (variables already set in the system take precedence). They are never exposed to the frontend:

| Variable | Required | Purpose |
|---|---|---|
| `BRAVE_SEARCH_API_KEY` | Recommended | Web search for organisers' pages and local calls |
| `ANTHROPIC_API_KEY` | Optional | Enables AI drafting, eligibility analysis, form reading and assistant answers |
| `IMPACTBRIDGE_MODEL` | Optional | Claude model ID (defaults to the latest Opus) |
| `ADMIN_TOKEN` | Optional | Enables the admin diagnostics page at `/#/admin` |
| `IMPACTBRIDGE_DB` | Optional | SQLite file path (default `data/impactbridge.sqlite`) |
| `LIVE_DIRECT_SOURCES` | Optional | `0` disables direct official sources (default `1`) |
| `SEARCH_PROVIDER` | Optional | `auto` or `brave` |
| `SEARCH_BUDGET_MS` | Optional | Time limit of one live search in ms (default `45000`); unfinished fetches complete in the background |
| `LIVE_WARMUP` | Optional | `0` disables pre-loading official programme pages at server start |
| `EDITION` | Optional | `eu` shows the first-visit country picker in English (users still choose their own country and language) |
| `PORT` | Optional | Server port (default `8787`) |
| `TRUST_PROXY` | Production | `1` only behind your own reverse proxy (HTTPS): client IP for rate limits, `Secure` cookie, HSTS |
| `NODE_USE_ENV_PROXY` | Optional | Proxy support is switched on automatically when `HTTPS_PROXY`/`HTTP_PROXY` is set (the server restarts itself with `NODE_USE_ENV_PROXY=1`, honouring `NO_PROXY`). Set to `0` to opt out |

Without any keys the application still works: official registers, knowledge base, matching, application forms, review, budget and export remain available; AI-only features show a short, user-friendly notice.

## Testing

```bash
npm test
```

```bash
npm run typecheck
```

- **Rigorous translation tests** (PL/EN) – see [`docs/TESTING_I18N.md`](docs/TESTING_I18N.md): a static AST check of every `tr()` call and every JSX text/attribute in `src/` (English text, the same `${…}` data in both languages, no comparisons of data with translated text, no Polish text outside `tr()` even without Polish characters); a language-invariance test (hundreds of random profiles × every call, form, budget and content state, plus synthetic organisations and calls from 27 countries – decisions, statuses, scores and codes must be identical in Polish and English); two English oracles (every Polish word in English output must come from the input data); and a browser E2E over 3 countries × 2 languages × every screen (`npm run test:e2e-i18n`). Each check was verified by mutation testing (injected bugs must turn it red).
- **390+ automated tests** (Vitest) covering matching gates and false-positive regressions (e.g. a EUR 1.5 M cybersecurity call vs a PLN 35 000 local project), knowledge-base retrieval and citation integrity, form matching (KA210-SCH vs KA210-YOU, application vs report), field state and progress rules, consistency checks, budget and award scenarios, reports, the live pipeline against local fixture sites (deadlines in Europe/Warsaw time, expired and non-existent calls, conflicting sources, robots.txt, versioning, missing credentials, prompt-injected evidence, aggregator leads resolved to the funder and never trusted for amounts, register checks), the Network API on two simulated devices (validation, ownership, duplicate requests, messaging rules, demo isolation, both demo scenarios) and form import (real DOCX built in the test, PDF layout, AI and AI-failure paths), the HTTP layer (malformed and path-traversal URLs, security headers, compression and caching) randomised checks of matching and the funder directory, and oracle tests: thousands of random calls, profiles and rule texts whose correct answer is known in advance (amounts, legal form with exclusions, area, applicants, region).
- **Red-team matching audit** (`src/lib/live/__tests__/redteam.test.ts`): synthetic organisations and grants from all 27 EU countries (~21,000 scenarios per seed, `REDTEAM_SEED` reproduces a run), named country-mixing tests, per-country regression tests, metamorphic tests and currency tests – see [`docs/audit/AUDIT_REPORT.md`](docs/audit/AUDIT_REPORT.md). Browser E2E of the multi-country onboarding: `node scripts/e2e-onboarding.mjs`.
- **Audit scripts** in `src/**/__tests__/audit-*.test.ts` are opt-in (`AUDIT_DB`, `AUDIT_RAG`, `AUDIT_GEN`, `AUDIT_LIVE_DIR`, `AUDIT_POOL` for the randomised audit) and print matching, retrieval and generation reports for manual review.
- End-to-end journeys (profile → search → call → application → refresh → review → budget → export, mobile layout) the Network journey (26 checks: both dashboards, profiles, requests, offers, discovery, invitations, messages, persistence after refresh, demo separation, two real accounts on separate devices, mobile, grant-module regression) the Srebrny Krok case study (27 checks, including a live search and protection of the user's own data) and a full functional audit of the whole app (32 checks) are run with Playwright before each release; a layout audit checks 14 screens at four widths for clipped or overflowing content.

## Project structure

```
├── server/
│   ├── index.mjs            # HTTP server, AI tasks, admin diagnostics, background warm-up, graceful shutdown
│   ├── http.mjs             # production HTTP layer: security headers, CSP, static files (gzip, cache), client IP
│   ├── tasks.mjs            # AI task definitions (schemas, instructions, validation)
│   ├── network/             # Network module: SQLite store, API, demo scenario
│   ├── live/                # discovery, fetching, extraction, status, dedup, versions, assistant
│   │   ├── providers/       # EC Funding & Tenders, web search, crawlers, NGO aggregators
│   │   ├── registers.mjs    # VAT list, KRS and OPP list checks
│   │   ├── funders.mjs      # directory of 70 verified funders (how and when each was checked)
│   │   └── registry.mjs     # official sources, funders and aggregators
│   └── forms/               # uploaded form import: text extraction + structure parser
├── src/
│   ├── pages/               # Dashboard, search, funder directory, call details, workspace, review, settings…
│   ├── components/          # UI kit, workspace editors, reviewer, assistant panel
│   ├── forms/               # form templates and field composition
│   ├── knowledge/           # programme records, retrieval (BM25), form matching
│   ├── data/                # sample projects (bike workshop, Srebrny Krok) and fictional example calls
│   ├── lib/                 # matching, review, project checks, budget, reports, network client
│   └── store/               # app state (user vs sample workspace), Network accounts
├── public/brand/            # logo (navy and white)
├── public/knowledge/        # knowledge-base index and document chunks
├── scripts/dev.mjs          # npm run dev: API server + Vite together
├── docs/                    # architecture, deployment, live search, funder directory, forms, knowledge base, demo script, GIF, screenshots
├── Dockerfile               # production image (non-root, health check, data volume)
├── LICENSE                  # PolyForm Noncommercial 1.0.0
└── NOTICE.md                # required notice, Polish summary of the licence, third-party components
```

## Before you deploy it publicly

This repository is published as source code. Whoever runs a public instance is its operator and is responsible for:

- **a privacy notice (GDPR/RODO):** the Network module stores organisation names and contact e-mails on the server, so the operator must name the data controller;
- **access control and moderation:** Network accounts are bound to a browser cookie, with no passwords, e-mail verification or abuse reporting;
- **hosting:** HTTPS, a persistent disk for the SQLite file, backups and the API keys.

Technical deployment steps are in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Security and privacy

- API keys live only in server environment variables; the browser talks to the app's own API.
- Production hardening: Content-Security-Policy (own scripts only), anti-framing and other security headers, rate limits on every costly endpoint, request timeouts, graceful shutdown; a malformed request can never stop the server. Details in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).
- The organisation profile and drafts are stored **on the user's device**; there is no account system or cloud sync yet (the Settings page says so explicitly). Users can export or delete their data at any time.
- Uploaded form files are processed in memory and not stored on the server.
- The fetcher respects `robots.txt` (RFC 9309, including `*` and `$` wildcards), rate-limits per host and never bypasses logins or bot protection.
- Fetched pages and uploaded documents are treated as untrusted input; model outputs are validated (citations must exist in the provided passages, numbers absent from the input are flagged).

## Known limitations

- **Coverage of local funding** is still incomplete: municipal competitions and local foundations are scattered, and several corporate foundations publish their programmes only in JavaScript or behind bot protection — those appear in the funder directory but are not tracked automatically. Empty results are shown honestly rather than padded.
- **AI features** require an Anthropic API key. Without it, drafts come from profile-based templates and the assistant returns rules-based checks and document passages.
- **Live search takes up to ~45 seconds** (longer on the first run after a fresh start); slow official pages finish in the background and are available on the next search.
- **Form import** handles text-based PDFs and Word/ODT files; scanned PDFs are not supported, and multi-column PDF tables may need manual correction in the preview.
- **Single-device storage** for the grant module — no accounts or synchronisation of drafts.
- **Network accounts without passwords** — a Network account is bound to the browser cookie; clearing cookies loses access to it. There is no e-mail verification, moderation, blocking or reporting yet, and messaging is refresh-based rather than real-time.
- The interface is available in Polish and English on every screen. Source content is not machine-translated: Polish call data, verbatim quotes, the good-practice library (Polish guides), official Polish form templates and the demo case stay in Polish.
- **European edition data** (national funders and legal-form/identifier rules for 26 countries) is not yet verified against official registers.

## Roadmap

- Accounts and secure cloud sync of profiles and drafts
- Broader official registers (regional marshal offices, municipal BIPs, local funds) and periodic re-verification of the funder directory
- Deadline reminders by e-mail
- English interface for the remaining screens (application workspace, Network, demo)
- Verification pass of the national funder catalogue and identifier rules for 26 EU countries
- Network: sign-in with e-mail, moderation and reporting, notifications of new messages
- Partner discovery for calls that require an organisational partner (linking grant calls with Network profiles)

## Documentation

Detailed technical documentation:

| Document | Topic |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Application architecture and data model |
| [`docs/LIVE_SEARCH.md`](docs/LIVE_SEARCH.md) | Live discovery pipeline, verification, matching, API requirements |
| [`docs/FORMS.md`](docs/FORMS.md) | Form templates, form matching, uploaded forms |
| [`docs/KNOWLEDGE.md`](docs/KNOWLEDGE.md) | Knowledge base, retrieval and citations |
| [`docs/BEST_PRACTICES.md`](docs/BEST_PRACTICES.md) | Grant-writing best practices used by the reviewer |
| [`docs/FUNDED_EXAMPLES.md`](docs/FUNDED_EXAMPLES.md) | Funded application examples in the knowledge base (style references, never rules) |
| [`docs/LEGAL_CONTEXT.md`](docs/LEGAL_CONTEXT.md) | Polish legal framework (Act on Public Benefit and Volunteer Work) |
| [`docs/FUNDERS.md`](docs/FUNDERS.md) | Funder directory: research method, verification status of every funder, rejected domains, how to add a funder |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Production deployment: Docker, systemd, reverse proxy and HTTPS, backups, monitoring |
| [`docs/EU_EDITION.md`](docs/EU_EDITION.md) | European edition: country/language choice, national sources, country-aware organisation profiles, currencies (ECB) |
| [`docs/audit/AUDIT_REPORT.md`](docs/audit/AUDIT_REPORT.md) | Red-team audit of grant matching across 27 countries (before/after) |
| [`reports/`](reports/) | Research: NGO funding landscape in the 27 EU member states (report + CSV dataset) |
| [`docs/DEMO.md`](docs/DEMO.md) | Presentation script, Srebrny Krok case study, GIF recording sequence |

## About the project and licence

ImpactBridge was created by the ImpactBridge team during the **2nd edition of Ideathon on 28 November 2026** and developed further into the version in this repository.

**Licence — free for NGOs, not for business.** The software is released under the [PolyForm Noncommercial License 1.0.0](LICENSE):

- ✅ free use, self-hosting, changes and sharing of changed versions for **non-commercial purposes**;
- ✅ explicitly allowed for charitable organisations, educational institutions, public research, public safety or health organisations, environmental organisations and government institutions — **regardless of how they are funded**;
- ❌ no commercial use — selling it, offering it as a paid service (SaaS), building it into a company's product or offering paid services based on it — including modified versions.

Every copy must keep the licence and the required notice in [`NOTICE.md`](NOTICE.md), which also has a plain-language summary and the licences of third-party components (fonts, npm packages, documents in the knowledge base). PolyForm Noncommercial is a *source-available* licence, not an OSI-approved open-source licence. For uses outside these terms, contact the team via an issue in this repository.

---

<div align="center">

ImpactBridge was built at the 2nd edition of Ideathon (28 November 2026) to help small organisations make better funding decisions.<br/>
It does not submit applications and does not guarantee funding — always confirm the rules in the official call documents.

</div>
