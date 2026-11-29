# Patterns from funded applications

Five publicly available applications of funded projects, downloaded from the internet. They are **background material**: the assistant learns answer structures from them (the `pat-*` practices and the answer skeletons below). They are not sources of rules, they are not cited in assistant answers, and they are not shown in the default document list — only in a collapsed *learning material* section of the knowledge base page.

| Short name in the app | Application | Scale | Usefulness for small initiatives |
|---|---|---|---|
| LAG application (RDP) | Application for a grant from the local action group “Zielony Pierścień” (craft workshops, about PLN 5,300) | local micro-grant | **highest** – the form and scale are closest to our users |
| Interreg CE application | Interreg CENTRAL EUROPE 2021–2027, climate adaptation of cities | large consortium | medium – the “challenge → approach → beneficiaries → policies” structure |
| Interreg CB application | Interreg Central Baltic, wetlands and protection of the Baltic Sea | large consortium | medium – chain of causes, evidence from pilots, sustainability |
| EU DEAR application | European Commission DEAR programme, regranting to small organisations | large consortium | medium – target groups with needs and numbers, risk matrix |
| Programme offer (Estonia) | Offer for an AI business-development programme 2025–2027 (in Estonian) | institutional programme | low to medium – participant funnel, metric tables, cost per result |

## Caveats

* The LAG application is a **test print with sample data** (e.g. “Jan Kowalski”, number 012345678). The substantive part is complete, but we do not treat it as evidence of any specific organisation's effectiveness.
* The other four are projects of large institutions and consortia. We transfer the **structure**, not the scale.
* Even a funded application had a risk-management section written in generalities – a lesson in “what not to copy” (practice “specifics instead of generalities”).
* We do not copy content or personal data. The app contains only answer **skeletons** with fields to fill in.

## What went into the app

15 practices with the `pat-*` identifier in `src/data/bestPractices.ts`; 11 are checked automatically and 13 have a skeleton:

| Pattern | Source | Change in the assistant template |
|---|---|---|
| Problem → causes → effects | Interreg CB C.2.1, DEAR 2.1.1 | The needs analysis has fields “why the problem persists” and “effects” |
| Target group: number, need, involvement | Interreg CB C.2.4, DEAR | Field “needs and barriers of the audience” |
| Recruitment with criteria when there are too many applicants | LAG IV.3 | A sentence about the selection criterion |
| An activity described like a class plan (groups, days, hours, trainer) | LAG IV.3 | Activity heading and fields |
| Output and result indicators kept separate | LAG IV.4, Tehnopol | Indicators split into outputs and results |
| Impact on participants, the organisation and the community | DEAR 2.1.4 | Field on the impact on the initiative and the community |
| Track record with dates and numbers of participants | LAG III.9 | Field “track record with dates and numbers of participants” |
| Risks assigned to activities, with the severity of effects | DEAR 2.1.4 | Risks: “applies to”, likelihood, severity, prevention, response |
| Sustainability: mission, resources, running costs | Interreg CB C.8.2 | Field “we will cover running costs from” |
| Budget line: unit × quantity × price + source of the price | LAG VI | Every budget line in this format |
| Selection criteria one by one, with evidence | LAG IV.2 | A skeleton to insert |
| An approach based on what already worked; a realistic funnel; cost per result | Interreg CB, Tehnopol | Hints and skeletons |

In the application editor every section has (in the *Dobre praktyki z poradników* – best practices – list) a **Wstaw szkielet** (insert skeleton) button: it inserts the structure of a funded application with the fields replaced by `[UZUPEŁNIJ: …]` (“fill in”) markers, so the section is not considered complete until the user enters real information.
