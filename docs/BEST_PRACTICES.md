# Best practices from grant-writing guides – how ImpactBridge uses them

Sources (documents provided by the team):

| Short name | Document | Publisher | What we took from it |
|---|---|---|---|
| PROO 1a 2027 handbook | Applicant handbook, PROO programme, Priority 1a, 2027 edition | NIW-CRSO | Application logic, needs analysis (3 sources of evidence), activities, results and indicators, resources, management and risk, budget, non-financial contribution, VAT, declarations |
| NOWEFIO 2027 webinar | “How to prepare a good application and avoid the most common mistakes” | NIW-CRSO | Criteria for justified costs, capital expenditure, completeness before submission, consultations |
| Financial handbook (Żyrardów) | A practical handbook for stakeholders of the regeneration of the City of Żyrardów | City of Żyrardów | A reliable budget and funding mix, cautious indicators, typical application mistakes, resident participation |
| NOWEFIO 2026 assessment justifications | Decision no. 1 of the Director of NIW-CRSO (NOWEFIO 2026 reserve list), annex 2 – justifications of 13 assessments | NIW-CRSO | What experts value and why they lower scores – short quotes attached to practices |
| Erasmus+ Programme Guide 2027 | Award criteria for “Small-scale Partnerships” | European Commission | Realistic objectives, inclusiveness, work-plan phases, impact, evaluation and dissemination |

The content consists of **paraphrased general principles**, not call data. Specific amounts, deadlines and eligibility rules from these programmes were not entered into the call database – the demo calls remain fictional.

## Where the practices work in the app

* `src/data/bestPractices.ts` – 54 practices (13 of them from assessment justifications), each linked to an application section and a “source, page” reference.
* `src/lib/practices.ts` – 37 practices checked automatically (text heuristics).
* **Answer proposals** (`demoProvider.draftAnswer`) follow the practices, for example: a needs analysis with three kinds of sources; activities with the need, the method and the role; an indicator for every activity with a baseline, a target and a data source, plus one qualitative indicator; roles instead of names; risks with likelihood, prevention and response; a budget with justified rates, VAT, valuation of non-financial contribution and the source of non-eligible costs; sustainability with evaluation, dissemination and information about the funding source.
* **Check requirements / show gaps** – the result of every practice with its source.
* **Quality review** – a separate item “does the application apply best practices from the guides?” and a pre-submission checklist (process practices, saved with the application).
* **AI assistant → best-practice library** – a browser filterable by source.

## Limitations

The checks are keyword-based. Field labels in a template (e.g. “Evaluation:”) can make a practice look satisfied while the field still contains a `[UZUPEŁNIJ]` (“fill in”) marker – such fields are, however, always flagged separately as needing completion. When an LLM is connected, the practices from this file should go into the system prompt together with their sources.

## Lessons from expert assessment justifications (NOWEFIO 2026)

The decision contains justifications for 13 funded offers. Although they scored highly, the justifications also contain reservations and “advice for future applications”. This is the most valuable part, because it shows what experts actually look for:

| Expert remark | Page | What we changed |
|---|---|---|
| Points deducted for a needs analysis without any figures | p. 10 | New practice and check “give concrete data”; the needs-analysis template asks for numbers with a source |
| No information about the scale and scope of the organisation's own survey | p. 4 | Check: if you mention interviews or surveys, state the number of people |
| Specific objectives too general and not linked to activities | p. 5 | Check of the number of objectives against activities |
| Descriptions of earlier projects in the schedule | p. 5 | Check “the activity plan contains only what you plan” |
| No qualitative indicators | p. 11 | Quote attached to the existing practice on qualitative indicators |
| Description of social change too narrow – it should show what, why and with what effects | p. 14 | Results template: “why, thanks to the project” and “effects”; new check |
| Results assessed not only with questionnaires | p. 13 | Evaluation templates combine questionnaires with interviews or tests; new check |
| Add the size of the team and the experience of key people | p. 4 | The team template asks for a few sentences about the coordinator; new check |
| Volunteers' contribution in the budget when the rules do not require it | p. 4 | The budget template adds a valuation of the contribution only when the call requires or scores it |
| Rates too low raise doubts about staff qualifications | p. 13 | Practice “rates neither inflated nor understated” |
| Form of activities not suited to the audience | p. 13 | Practice “form of activities suited to the audience” |
| Positive patterns: participants' voices in the needs analysis, a risk for every activity, a young organisation balanced by its members' experience | pp. 5, 7, 9, 12, 13 | “Plus” quotes attached to existing practices |

We quote short passages and page numbers, without naming organisations. When a practice is not satisfied, *check requirements*, *show gaps* and the quality review show the quote from the justification as an example of how an expert assessed the issue.
