# Application forms – “every one is different”

## Lessons from analysing sample forms

| Form | What makes it distinctive |
|---|---|
| Online form of a regional foundation (Google Forms, PFES 2025) | ~20 fields, limits of 4000/3000/2000/1000 characters, combined questions (objective + activities + place), Agenda 2030, GDPR consents; **does not save a draft** |
| Simplified art. 19a offer + a municipality's instructions | max. 90 days (exact dates), the objective as a “desired state”, results in a table, valuation of personal/in-kind contribution, cost estimate “from the grant / from other sources”, declarations with crossings-out |
| Updated cost calculation (19a) | just a table: type of cost · value · from the grant |
| ESF+ application (SOWA) | indicators split by women/men/total, tasks with dates, budget in simplified cost options, horizontal principles, justification of every access criterion |
| EU CERV – Part B | a document of up to 45 pages in English, Relevance / Quality / Impact / Work plan sections, work packages, deliverables (max. 20) |
| Small grant of PLN 3,000–5,000 (“Wolontariat blisko nas”, Macro-region 2) | limits of 400–1000 characters, separate numeric fields (beneficiaries, volunteers), max. 4 results with per-cell limits, gross budget in programme/administrative/other categories, equipment ≤ 30%, no purchases from related persons |
| European Solidarity Corps – solidarity projects (ESC30-SOL) | groups of young people (informal too), sections on the group, learning and the coach, **no cost estimate – a monthly lump sum**, summary in English, a declaration of authorship of the content |
| European Solidarity Corps – volunteering projects (ESC51-VTJ) | requires accreditation (Quality Label); almost entirely numeric tables (participants, days, travel) – **deliberately without a template**: automatic narrative does not help here |
| Simplified 19a offer (official template, Journal of Laws 2018 item 2055) | confirms the structure of the “Offer 19a” template |
| A municipal micro-grant through an operator (sample completed application, 2024) | informal groups (at least 3 people) through a host NGO, an objective formula “increase in … among N … over … through …”, max. 3 objectives, results “re 1.” linked to objectives, **a cost calculation for every activity**, hours of voluntary work with valuation |
| Instructions for completing an offer (2018 template, municipality) | dates dd/mm/yyyy, a “where / for whom / how” description with the number of sessions, results linked to activities, administrative costs as a separate part, a subcontracting column, the title on all materials |
| Offer correction (municipality) | **after the decision**: with a lower grant – a corrected schedule and cost estimate matching the awarded amount |
| Simplified 19a report + instructions | description of delivery (objective, place, beneficiaries, personal/in-kind contribution), results with verification, expenses “per agreement / actual” split by grant and other sources; completeness and correctness criteria |
| Erasmus+ KA210-SCH and KA210-YOU (small-scale partnerships) | **the same form across sectors** (schools, youth, adults, VET, sport); a foreign partner is mandatory; a lump sum allocated to activities with content, group, link to objectives, results and a justification of the amount; summary in English |
| Sample invoice description (municipality) | **during delivery**: every document described – agreement, task, purpose, split of funding (grant / own funds / outside the task), VAT, substantive and accounting signatures, payment date |
| Report and simplified report (.docx templates) | confirm the structure of the report templates |
| Report on task delivery (art. 18(4)) + instructions | **after the grant**: results and activities “plan → delivery” with reasons for deviations, expenses “per agreement / actually incurred”, settlement by source |

Further lessons from the second batch:
* **Limits can be very short** (400–800 characters) – condensing and editing to a limit is a core feature, not an extra.
* **Not every form has a cost estimate** (lump sums in the European Solidarity Corps) and **not every form is narrative** (ESC51) – the template decides what to require.
* **Numbers are separate fields** (beneficiaries, volunteers) – we store them as structured data (profile), not only in text.
* **The grant life cycle does not end with the application** – the report uses the same plan (indicators, activities, budget), so a structured content base pays off at settlement too.
* **A grant cycle means many documents in different forms:** application → correction (when less is awarded) → invoice descriptions during delivery → interim/final report. All of them use the same plan and budget.
* **Forms also differ technically:** an online form without drafts, a generator/portal (EU, SOWA), a Word file to fill in “in the white boxes”, a PDF, a description written on an invoice. That is why export is “field by field”, in the document layout (.doc) and as data (.json).
* **One form can serve many programmes** (KA210 in five sectors) – a template can have a variant instead of a copy.
* **Declarations of authorship** (European Solidarity Corps) reinforce the principle: the assistant suggests structure and gaps, but the applicant writes and approves the content.

What is shared is **meaning**, not **layout**: almost every form asks about the problem, objective, audience, activities, results, team and budget – but in different fields, order, limits and tables. On top of that come specific fields (Agenda 2030, gender equality, the UN Convention on the Rights of Persons with Disabilities, consents) that appear nowhere else.

## Architecture

```
Profile (formal data, mission, resources, idea)    ─┐
Project content base (23 blocks + budget)           ├──>  composition engine  ──>  fields of a specific form
Form template (fields, limits, rules)              ─┘        (src/forms/compose.ts)
```

* **Project content base** (`ProjectContent`, `state.content`) – shared by all applications. 12 core blocks + 11 additional ones (summary, volunteers, community, partners, management, communication, equal opportunities, accessibility, environment, Agenda 2030, other sources) + a **structured budget** (line, activity, unit, quantity, price, funding type, price source, justification). The assistant works on blocks.
* **Form template** (`src/forms/templates.ts`) – a declarative description of fields: type, character limit, the blocks and profile fields a field is composed from, headings for combined fields, budget table layout, rules (90 days, PLN 10,000, non-financial contribution outside the grant, consistency of amounts, language). `criteriaFields` adds a justification field for every criterion of the call.
* **Composition engine** – a field in “auto” mode is composed live from the content base (an improved block is immediately visible in all forms). Manual editing “freezes” the field in that application only; *Przywróć z bazy* (restore from the base) returns it to auto mode. Fields that are too long are shortened by dropping paragraphs/sentences and flagged for verification.
* **Decision fields** (choices, declarations, consents) are never filled in automatically.
* **Aggregation** – for every form the app shows what is missing (profile data, empty blocks, blocks with gaps, budget) and in how many templates a block is used – so information is filled in once.
* **Export** – in the form layout (.doc), “field by field” with character counters (.txt – for pasting into online forms and generators) and as structured data (.json).

Available application templates: general form, a foundation's online form, small grant (PLN 3,000–5,000), simplified 19a offer, offer per the 2018 template, ESF+ application (SOWA), EU application Part B, European Solidarity Corps solidarity project, municipal micro-grant, Erasmus+ KA210 (with sector choice). Post-decision documents are created from the application list: *Korekta po przyznaniu dotacji* (correction after the award; rule: grant total = awarded amount) and *Przygotuj sprawozdanie* (prepare a report; for a 19a offer – the simplified report, otherwise the full one). Every budget line has *Opis faktury do tej pozycji* (invoice description for this line) – a draft description of the accounting document with the funding split (for non-financial contribution – how to document it instead of an invoice). The “plan → delivery” skeleton is built from the *indicators* and *planned activities* blocks, and actual expenses are entered at the budget lines. An application can switch template – for example the same project prepared as a 19a offer to a municipality.

## Adding a new form

1. Add a `FormTemplate` object in `src/forms/templates.ts` (fields, limits, blocks, rules, notes).
2. If the form asks about something new, add a block in `src/data/sections.ts` and an assistant template in `demoProvider`.
3. Assign the `formId` to the call.

In future, templates could be created semi-automatically from call documents (parsing the application template → a proposed `FormTemplate` for editorial approval), and an AI model could suggest the field-to-block mapping.

## Uploaded form template (Word / PDF)

When a funder has its own template (or a newer version than the knowledge base), the user uploads the file in the application's *Formularz* (form) tab.

1. **Text extraction** (`server/forms/extract.mjs`; the file is not stored on the server): PDF with a text layer (`pdftotext`), DOCX and ODT (archive reading without dependencies), DOC/RTF through LibreOffice (`soffice`). Scanned PDFs are not supported – the user gets a message.
2. **Structure**: with an AI model – `readForm` (every field with a quote checked against the document text); without a model or on error – rules (`server/forms/parse.mjs`): sections (I., PART A, Word headings, CAPITALS, top-level numbering), fields (1., 2.1, I.1.1., numbered lists, table cells, questions), character limits, required markers (*, “if applicable”), field type, instructions and sub-points, declarations as one field, the cost estimate as a budget field.
3. **Preview** (`FormImportModal`): the user corrects names, types, limits, required flags and order; removes and adds fields; sees where each field will be filled from. Nothing goes into the application without approval.
4. **Template** (`formFromUpload`, match status `wgrany` – uploaded): fields matched to content blocks are composed from the project content base; other text fields get an assistant proposal for that specific question (`draftFormField`) or the user's answer. Missing facts come back as questions at the field and block approval.
5. **Fill in the template** – one action: empty blocks (with AI or from the profile) + proposals for fields without a counterpart (AI only; without a model – a clear notice). Export keeps the order and names of the uploaded template's fields. *Wróć do szablonu naboru* (back to the call's template) restores the previous template without losing content.

Limitations: multi-column tables in PDFs are sometimes read with labels shifted (fixable in the preview); checkboxes in PDFs are recognised as text.
