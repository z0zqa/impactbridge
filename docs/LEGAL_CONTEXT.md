# Legal context – how ImpactBridge uses Polish law

Sources (provided by the team):
* Act of 24 April 2003 on Public Benefit Activity and Volunteer Work (*Ustawa o działalności pożytku publicznego i o wolontariacie*) – **consolidated text, Journal of Laws 2019 item 688**.
* Regulation of the Chair of the Public Benefit Committee of 24 October 2018 on offer templates, framework agreement templates and report templates – **Journal of Laws 2018 item 2057**.

> The consolidated text dates from 2019. The law may have changed since, so the app always shows a disclaimer and
> points users to the current text of the Act and to their municipality's resolutions. This is general information, not legal advice.

## What this means for the product

| Provision | Use in the app |
|---|---|
| Art. 3(2) – definition of a non-governmental organisation | The profile explains why an informal group often needs a partner organisation |
| Art. 4(1) – spheres of public tasks | The profile shows the spheres matching the organisation's areas; the offer export proposes the “type of public task” (to be verified) |
| Art. 12 – an offer on the organisation's own initiative | The card *Ścieżki ustawowe poza konkursami* (statutory routes outside competitions) |
| Art. 14–15 – content of the offer and evaluation criteria | Best practices (what the office evaluates, including volunteers' contribution) |
| Art. 19a – small grant (up to PLN 10,000, up to 90 days, up to PLN 20,000 per year) | A route assessed against the amount and duration in the profile |
| Art. 19b–19h – local initiative | A route open directly to residents, including informal groups; spheres from Art. 19b(1); contribution of voluntary work |
| Art. 44(4), Art. 46(3) – volunteering | Corrected practice on non-financial contribution (a written agreement for engagements longer than 30 days, accident insurance for shorter ones) |
| Regulation, Annex 1 – offer template | Every application section shows the matching field of the template; the export *Układ urzędowej oferty (.doc)* (official offer layout) has sections I–VII, a funding-sources table calculated from the profile and unticked declarations |

Code: `src/data/legal.ts`, `src/lib/legal.ts`, `src/lib/offerTemplate.ts`, `src/components/LegalPathways.tsx`.
New practices in `src/data/bestPractices.ts` cite either the Act or the 2018 offer template regulation as their source.

## What we deliberately do not do

* We do not assess public-benefit (OPP) status or reporting obligations – outside the MVP scope.
* We do not tick the declarations in section VII of the offer – an authorised person must do that.
* We do not assume that a municipality has a resolution on local initiatives or which criteria it adopted – the user gets this as a step to check.
