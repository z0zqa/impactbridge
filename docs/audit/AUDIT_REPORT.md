# ImpactBridge – red-team audit of grant matching (December 2026)

> **Scope and honesty note.** All organisations and grants used in this audit are **synthetic** (names start with `SYNTH`). They test whether the matching
> engine applies rules correctly; they are **not** evidence that real-world funding data is accurate. Real records only carry structured eligibility
> when the source states it – otherwise the engine reports “requires verification”, never “eligible”.

## A. Executive summary

The audit found that the matching engine could **not represent** most hard eligibility criteria (applicant countries, minimum years of operation,
cross-country legal-form categories, sponsor routes). It therefore downgraded ineligible combinations to “requires verification”, missed expired calls
whose record still said OPEN, ignored organisational age, rejected informal groups that the rules allowed through a host organisation, and in one
path inflated generic keyword matches to a “good match”. All critical and high-severity issues were fixed; the full regression suite passes for all
27 countries and three random seeds (plus eight extra seeds checked manually).

## B. Overall result

| | Before | After |
|---|---|---|
| Critical false positives (mandatory criterion violated, shown as fully eligible) | 27 (0.13% of ineligible pairs) | 0 |
| “Requires verification” although a stated criterion excludes the organisation | 7138 (34.11%) | 0 |
| False negatives (eligible / verifiable organisation rejected) | 62 (11.33%) | 0 |
| **Acceptance criteria met** | no | **yes (synthetic suite)** |

## C. Scenarios executed

- Random audit: **118 organisations × 182 grants = 21,476 scenarios** per seed (seed `20261202`; `REDTEAM_SEED` reproduces any run); three seeds in CI (~64,000 scenarios), eight more seeds run manually.
- Organisations: every one of the 27 countries, registered associations, foundations, non-profit companies, informal groups (with and without a host organisation), organisations being registered, young organisations, for-profit companies; budgets in PLN, EUR, DKK, SEK, CZK, HUF and RON.
- Grants: national, regional, private, corporate, micro, operating, youth, local-authority-only, EU-wide and cross-border, each with explicit criteria (countries, categories, informal access, minimum age, registration, regions, partnership, amounts, currency, deadlines – including stale records still marked OPEN).
- Named tests A–G, 27 per-country regression tests, metamorphic tests (only country / only legal form / only mission changes), adversarial edge cases, a 1,000+ record performance test, and a browser end-to-end onboarding test (`scripts/e2e-onboarding.mjs`).

## D. Country-by-country results (seed 20261202)

| Country | Scenarios | Critical FP (before → after) | False negatives | Country errors | Regression tests |
|---|---|---|---|---|---|
| AT | 728 | 0 → 0 | 2 → 0 | 216 → 0 | PASS |
| BE | 910 | 2 → 0 | 3 → 0 | 277 → 0 | PASS |
| BG | 728 | 3 → 0 | 3 → 0 | 215 → 0 | PASS |
| CY | 910 | 0 → 0 | 1 → 0 | 314 → 0 | PASS |
| CZ | 728 | 0 → 0 | 2 → 0 | 250 → 0 | PASS |
| DE | 910 | 2 → 0 | 2 → 0 | 404 → 0 | PASS |
| DK | 728 | 0 → 0 | 1 → 0 | 193 → 0 | PASS |
| EE | 728 | 0 → 0 | 1 → 0 | 190 → 0 | PASS |
| ES | 728 | 3 → 0 | 1 → 0 | 202 → 0 | PASS |
| FI | 910 | 1 → 0 | 6 → 0 | 268 → 0 | PASS |
| FR | 910 | 1 → 0 | 3 → 0 | 293 → 0 | PASS |
| GR | 910 | 0 → 0 | 3 → 0 | 386 → 0 | PASS |
| HR | 728 | 4 → 0 | 2 → 0 | 193 → 0 | PASS |
| HU | 910 | 1 → 0 | 2 → 0 | 255 → 0 | PASS |
| IE | 728 | 0 → 0 | 2 → 0 | 200 → 0 | PASS |
| IT | 728 | 2 → 0 | 3 → 0 | 234 → 0 | PASS |
| LT | 728 | 0 → 0 | 1 → 0 | 224 → 0 | PASS |
| LU | 728 | 1 → 0 | 1 → 0 | 171 → 0 | PASS |
| LV | 728 | 2 → 0 | 2 → 0 | 218 → 0 | PASS |
| MT | 728 | 0 → 0 | 2 → 0 | 211 → 0 | PASS |
| NL | 728 | 2 → 0 | 3 → 0 | 194 → 0 | PASS |
| PL | 910 | 0 → 0 | 3 → 0 | 399 → 0 | PASS |
| PT | 910 | 1 → 0 | 3 → 0 | 332 → 0 | PASS |
| RO | 728 | 0 → 0 | 3 → 0 | 202 → 0 | PASS |
| SE | 910 | 0 → 0 | 2 → 0 | 312 → 0 | PASS |
| SI | 728 | 1 → 0 | 2 → 0 | 175 → 0 | PASS |
| SK | 728 | 1 → 0 | 3 → 0 | 229 → 0 | PASS |

## E–J. Error categories

| Metric | Before | After |
|---|---|---|
| critFP | 27 | 0 |
| softFP | 7138 | 0 |
| fn | 62 | 0 |
| countryErr | 6757 | 0 |
| legalFormErr | 2207 | 0 |
| deadlineErr | 630 | 0 |
| ageErr | 821 | 0 |
| crossBorderErr | 458 | 0 |
| currencyErr | 0 | 0 |
| thematicFP | 0 | 0 |
| informalFN | 62 | 0 |

- **E. False-positive rate:** 0.13% → 0% (critical); 34.11% → 0% (soft).
- **F. False-negative rate:** 11.33% → 0%.
- **G. Incorrect country assignments:** 6757 → 0. **H. Legal form:** 2207 → 0. **I. Currency:** 0 → 0 (fixed earlier by the ECB currency engine; regression tests added). **J. Cross-border:** 458 → 0.

## K. Bugs by severity

| # | Severity | Bug | Root cause | Fix |
|---|---|---|---|---|
| 1 | Critical | Calls past their deadline shown as available when the record still said OPEN | Engine trusted the stored status only | Deadline in the past always fails the call (`termin_minal`), with a “data needs refreshing” note |
| 2 | Critical | Minimum years of operation ignored (new organisations matched to calls needing 2–3 years) | No field for organisational age in grants or profiles | `StructuredEligibility.min_org_age_years` + `OrgProfile.foundedOn`; unknown date → requires verification |
| 3 | Critical | Organisations from other countries got “requires verification” for national calls restricted to one country | No applicant-country field; provider country was the only signal | `applicant_countries` (ISO codes, `EU27`, `*`), checked against the **profile** country; message states that the funder’s country does not decide eligibility |
| 4 | Critical | For-profit companies could pick an NGO legal form and be matched as associations | No company legal form in the country configuration | `*_company` legal form in all 27 countries (category `company`) |
| 5 | High | Legal form compared through Polish text labels only | Eligible applicants stored as Polish words | Cross-country categories (`association`, `foundation`, `nonprofit_company`, `informal`, `local_authority`, `company`…) via the country legal-form configuration |
| 6 | High | Informal groups rejected for partnership calls although the rules allowed a host organisation | Consortium rule failed every informal group | Sponsor route → “requires verification”, not rejection |
| 7 | High | Engine used the interface region instead of the organisation’s country | `currentCountry()` used as the applicant country | Profile country first, region only as fallback |
| 8 | Medium | Generic-only keyword match boosted to a “good match” by the small-local-grant bonus | Bonus applied after the cap for generic concepts | Bonus only with a shared specific theme |
| 9 | Medium | Organisations being registered were not flagged for calls requiring registration | No registration status | `registrationStatus` + `rejestracja` condition (requires verification) |
| 10 | Low | Foreign identifiers could be requested under Polish names (KRS/NIP/REGON) | Autofill keyed to Polish profile fields | Concept mapping (`lib/org/autofill.ts`): equivalent identifier inserted **with its own name** and marked “to confirm”; non-existent identifiers shown as “not applicable” |

## L. Reproducible failing examples (before)

Examples from `docs/audit/redteam-before.json` (seed 20261202):

```json
{
 "false_negative": [
  {
   "kind": "false_negative",
   "org": "AT-2",
   "grant": "opp_synth_0163",
   "orgCountry": "AT",
   "grantCountry": "UE",
   "expected": "verify",
   "got": "ineligible",
   "reasons": [
    "partnership"
   ],
   "failedConditions": [
    "konsorcjum"
   ]
  },
  {
   "kind": "false_negative",
   "org": "AT-2",
   "grant": "opp_synth_0167",
   "orgCountry": "AT",
   "grantCountry": "UE",
   "expected": "verify",
   "got": "ineligible",
   "reasons": [
    "age_unknown",
    "partnership"
   ],
   "failedConditions": [
    "konsorcjum"
   ]
  }
 ],
 "critical_false_positive": [
  {
   "kind": "critical_false_positive",
   "org": "BE-3",
   "grant": "opp_synth_0008",
   "orgCountry": "BE",
   "grantCountry": "BE",
   "expected": "ineligible",
   "got": "eligible",
   "reasons": [
    "org_age"
   ],
   "failedConditions": []
  },
  {
   "kind": "critical_false_positive",
   "org": "BE-3",
   "grant": "opp_synth_0009",
   "orgCountry": "BE",
   "grantCountry": "BE",
   "expected": "ineligible",
   "got": "eligible",
   "reasons": [
    "org_age",
    "registration_pending"
   ],
   "failedConditions": []
  }
 ]
}
```

## M–N. Root causes and fixes

See the table in K. The common root cause was the data model: hard criteria had nowhere to live, so they were either guessed from free text or
silently treated as “unknown”. The fix adds `StructuredEligibility` to opportunities and country/legal-form/age/sponsor data to organisation profiles;
hard criteria are evaluated before thematic scoring, and a failed mandatory criterion always yields “not available” with `relevance = null`.

## O. Results after fixes and regression testing

- Synthetic audit: 0 critical false positives, 0 false negatives, 0 country, legal-form, deadline, age, currency and cross-border errors (3 seeds in CI, 8 more manually).
- Full test suite: all tests pass (unit, integration, randomised oracle tests, server tests); TypeScript build passes; browser E2E onboarding passes.
- Performance: 1,092 grants matched and ranked well under the 4-second test limit.

## Known limitations (not hidden)

1. **Real data rarely has structured eligibility yet.** For real calls without it, foreign national calls stay “requires verification” (correct but less useful). Next step: extract `applicant_countries`, categories and minimum age from official documents (with quotes).
2. **The oracle encodes the same written rules as the engine.** It is independent code, but shared misunderstandings of a rule would not be detected; the named tests A–G and the metamorphic tests reduce this risk.
3. **Partnership composition** (lead/partner countries) is reported as “requires verification”; the engine does not know an organisation’s partners.
4. **Legal-form and identifier configuration for 26 countries is unverified** against official registers (network access to registers was blocked during research); the UI says so.
