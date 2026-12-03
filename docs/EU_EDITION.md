# European edition (English, 27 EU countries)

ImpactBridge started as a Polish-only product. The European edition lets organisations from **any of the 27 EU member states** use it in **English**, with funding sources from **their own country plus EU programmes**.

## How a user chooses their region

1. **First visit – “Where is your organisation based?”** A full-screen picker with the 27 EU countries (searchable, flags, names in the interface language) and an English/Polski language toggle. Nothing else is shown until a country is chosen.
2. **Region switcher** – a small `🇩🇪 DE · EN` pill in the sidebar, the mobile menu and the landing-page header. It opens the same picker in a dialog; applying a change reloads the app.

Country and language are **independent**:

| Choice | Effect |
|---|---|
| Country = Poland | Full Polish edition: NIW-CRSO, local-government calls, Polish foundations, aggregators, voivodeships, PLN, KRS/CEIDG checks |
| Country = any other EU state | Sources of that country + EU-wide programmes; profile asks for the country instead of the voivodeship; amounts in EUR; no Polish registers |
| Language | `en` or `pl` UI text, dates and number formats; AI answers in the same language. Defaults to English outside Poland, but can be changed (e.g. a Polish-speaking NGO in Germany) |

Existing users who already have a profile stay in the Polish edition without seeing the picker. The choice is stored in the browser (`localStorage`, key `ib_region`); the client sends it with every API call in the `X-IB-Country` and `X-IB-Lang` headers. Country codes outside the EU are ignored (treated as Poland).

`EDITION=eu` on the server is now only a hint: it makes the first-visit picker appear in English.

## Funding sources per country

`server/live/national.mjs` — a catalogue for the 26 EU states other than Poland (Poland keeps its own, hand-verified catalogue in `funders.mjs` / `registry.mjs`). For every country:

- the **Erasmus+ and European Solidarity Corps national agency (or agencies)** – the same EU programmes, but calls (KA1, KA2 small-scale partnerships, ESC solidarity projects…) are run nationally;
- **public funds for civil society** (e.g. KÜSK in Estonia, STEA in Finland, FDVA in France, National Foundation for Civil Society Development in Croatia, MUCF and Allmänna arvsfonden in Sweden);
- **major grant-making foundations** (e.g. King Baudouin Foundation, Aktion Mensch, Fondation de France, Fondazione CON IL SUD, Oranje Fonds, Gulbenkian, ”la Caixa”).

EU-wide sources (Funding & Tenders API, Interreg, European Cultural Foundation) apply to all countries; sources limited to some countries carry a `countries` list – **EEA and Norway Grants** (15 beneficiary states) and the **International Visegrad Fund** (CZ, HU, PL, SK). `sourcesForCountry(code)` in `registry.mjs` returns exactly the sources for a given country.

> **Verification status.** The national catalogue lists well-known institutions, but the build environment could not reach these domains, so every entry has `verified: null` and the UI shows “Check on site”. Before a public launch, run an address check (HTTP 200, robots.txt, domain owner) like the one done for the Polish catalogue and fill in `verified`.

## Search outside Poland

`POST /api/grants/search` with `X-IB-Country: XX` (≠ PL):

- **EU programmes** – the official Funding & Tenders API (unchanged);
- **national sources** – web search with queries in English *and in the country’s language* (`COUNTRY_SEARCH` in `national.mjs`, e.g. “appel à projets associations”, “Förderprogramm Vereine Ausschreibung”), restricted with `allowed_domains` to the country’s official sources and `europa.eu` when the Claude web-search provider is used;
- **not used**: the Polish crawlers (NIW, Polish foundations), Polish aggregators and Polish queries;
- results and `/api/grants` lists contain only records of the user’s country and EU-level calls.

Project descriptions are recognised in Polish, English and 12 more EU languages (DE, FR, IT, ES, PT, NL, SV, DA, CS, SK, RO, HU) – shared word stems in `src/lib/live/concepts-ml.json`, used both by the search (`queries.mjs`) and by thematic matching (`matching.ts`). Rule-based extraction from funder pages reads deadlines (month names, `dd.mm.yyyy`, `dd/mm/yyyy`, `yyyy-mm-dd`, times such as `12h00`/`ore 12:00`), maximum amounts (`bis zu 30.000 Euro`, `plafonnée à 15 000 €`, `högst 500 000 kronor`, `up to €60,000`, with SEK/DKK/CZK/RON/HUF) and eligible applicants with exclusions (`Vereine`, `associations`, `enti del Terzo settore`, `Unternehmen sind ausgeschlossen`) in these languages.

**Live check (December 2026, without an AI key):** 18 random searches in 9 countries through the real server API – country filtering correct (no call from another country), no closed call shown as open; before the fix every description in French, Italian, Spanish, Czech or Swedish produced the same 9 generic results, after it the topic is recognised and results are thematic (or honestly empty). Without an AI or Brave key, national sources outside Poland are not searched at all (they are discovered only through web search) – only EU programmes from the Funding & Tenders API. Deadlines are converted in Central European time, so for IE/PT (WET) and FI/EE/LV/LT/GR/BG/RO/CY (EET) the hour can be off by one; the date is correct.

## Matching outside Poland

`src/lib/live/matching.ts`:

- the project’s funding need is in **EUR**; EUR calls are compared directly (no NBP exchange rate); calls in another currency (SEK, CZK…) are marked *unconfirmed* instead of guessing a rate;
- a national call of the user’s own country does not restrict the area; EU calls say “<country> is a member state…”;
- cascade (third-party funding) calls are checked against the **organisation’s country**, not Poland;
- every condition, reason and summary is available in English.

## What is translated

Every screen: landing page, region picker, navigation, dashboard, organisation profile, funding search, funders directory, call details, grant assistant, application workspace (form view, content base, budget editor, attachments, reports, form import), quality review and its findings, budget validation, matching explanations and eligibility checks, statutory routes (Poland), knowledge base, Network module, settings, admin diagnostics, status labels, dates and money formats, server error messages and AI answers.

**Deliberately not translated (source content):** Polish call records and verbatim quotes from call rules (quotes must match the source document), the good-practice library compiled from Polish applicant guides, official Polish form templates (PROO, NOWEFIO, local-government offer) and the fictional demo case. Programme and document names keep their official titles.

Checks: `node scripts/check-i18n.mjs` fails if `tr()` is evaluated at module level (before the language is known); labels defined at module level use `bilingual()` getters or functions.

## Organisation profiles by country (December 2026)

- Configuration, not 27 forms: `src/lib/org/config.ts` holds, per country, registration authorities, legal forms (local + English + Polish names, category, legal personality) and identifiers (kind, format, example, where to find it, requirement per legal form, check-digit algorithm where documented). `profile-fields.ts` builds the form; `autofill.ts` maps application concepts (registration / tax / statistical / VAT / charity / PIC / OID) to the organisation’s own identifiers without treating them as interchangeable; `documents.ts` stores organisation documents and suggests numbers from their text for the user to confirm.
- Onboarding: country (flags + search) → legal form → registration status (registered / being registered / informal) → only the relevant identifiers. Informal groups see no registration or tax fields and can name a host organisation. Profiles can be saved incomplete.
- Validation is advisory (format + documented check digits) and never claims register verification.
- Status: the 26 non-Polish country configurations are compiled from known institutions and **await confirmation in official registers**; the UI shows this.

## Currency (December 2026)

- Exchange rates come from the **European Central Bank reference rates** (`server/fx/ecb.mjs`, endpoint `/api/fx?date=`), not the NBP. Weekends/holidays use the previous business day and report the actual rate date; missing rates are reported, never substituted.
- Every grant keeps its original amount and currency; equivalents are shown with “≈”, the rate, date and source. Project budgets default to PLN in Poland and EUR elsewhere and can be switched without converting existing amounts.

## Audit

See `docs/audit/AUDIT_REPORT.md` (red-team matching audit with before/after metrics) and `src/lib/live/__tests__/redteam.test.ts`.

## Research → search catalogue (December 2026)

- `scripts/import-research.mjs` imports `reports/EU NGO funding 27 countries.csv` into the search catalogue (`server/live/national-research.json`): 206 sources the hand-made catalogue did not have (catalogue 158 → 367; outside Poland 5–19 sources per country instead of 2–5). Aggregators stay aggregators (leads, not official sources), shared government portals are matched by path (`gov.ie/…`), EU-level programmes get their country list from the research (Nordic Council, CBSS, CEI…), entries with only an aggregator URL or with dead URLs are skipped.
- `scripts/check-research-urls.mjs` checks every research URL (December 2026: 489/587 answer HTTP 200, 54 block automated access, 21 no longer exist; 320/366 entries have at least one working URL). Working entries show “Checked <date>” in the funder directory.
- Live check, 27 countries × random project descriptions with Brave Search: every country returns results, no call with a wrong country; national calls found 69 → 78 after the import. Without an AI key most national calls stay “to verify” (rule-based extraction cannot read every page), and some results are blogs or aggregators – these are filtered more strictly now (volunteering listicles, deadline guides, funding databases).
- Research gaps to close: no EEA Civil Society Fund operator for EE, LV, LT, MT; no foundations for HR, CY, HU, LV, LT, MT, SI; few or no local/regional funders (none for CY, GR, MT, RO; one for FR, CZ, BG, HR, EE, LU, PT, SI; four German Länder of sixteen).

