# Presentation script

The interface is in Polish. Button and screen names are quoted as they appear in the app, with an English gloss.

## Running the app

Requirements: Node.js ≥ 22.5 (22.21+ recommended), `npm install` run once.

```bash
npm install
```

```bash
BRAVE_SEARCH_API_KEY=… ANTHROPIC_API_KEY=… ADMIN_TOKEN=… npm start
```

- Do not run `vite` alone – without the server the interface has no API (the Network module then reports that the server is not responding). Development mode: `npm run dev` (server and interface together).
- App: <http://localhost:8787>. Diagnostics panel (team only): <http://localhost:8787/#/admin> with `ADMIN_TOKEN`.
- Behind a proxy (`HTTPS_PROXY` set) the server switches proxy support on by itself – without it official sources would be unreachable. Opt out with `NODE_USE_ENV_PROXY=0`.
- If a source does not respond, the results say *Nie udało się połączyć z: …* (“could not connect to: …”) instead of showing an empty list.
- Without `BRAVE_SEARCH_API_KEY` the search uses the European Commission API, NIW pages, tracked funders' websites and NGO information services (granty.pl, grantowo.pl, dotacje-info.pl).
- Without `ANTHROPIC_API_KEY` the assistant does not compose answers (it shows the eligibility assessment and document passages) and application drafts are built from the profile and templates – the app says so explicitly.
- **Before presenting:** start the server about 2–3 minutes early – in the background it loads NIW pages and funders' websites into the cache. Run one test search. A search is limited to 45 s (`SEARCH_BUDGET_MS`).
- Data: `data/impactbridge.sqlite` (calls, Network module). The grant profile and applications live in the browser.

## Main scenario – “Srebrny Krok” (about 3 min; 24-second GIF)

Recording (24 s): [`docs/demo/srebrny-krok-demo.gif`](demo/srebrny-krok-demo.gif) – the organisation, the company, the messages and the example calls are fictional; the live-search frame shows a real call.

Entry: the **Demo: Srebrny Krok** link in the landing-page footer, or **`/#/demo/srebrny-krok`** (the old `/#/demo/zielony-zakatek` link still works) – every launch starts both modules from a fresh state (the sample project has separate storage; the user's own account and applications are untouched). The foundation, the company, the example calls and the messages are fictional and labelled as such.

1. The foundation's **Dashboard**: the project *Srebrny Krok – ruch i profilaktyka dla seniorów z Pragi* (exercise and health checks for seniors), funding need PLN 40,000, a six-line budget (total equal to the need), illustrative targets, partners from Network.
2. **Znajdź finansowanie → Szukaj rzeczywistych naborów** (find funding → search real calls): a real search of official sources (about 20–40 s). For this profile it finds a real open call that fits (*PROO 1a 2027*, deadline from the official NIW page), weaker matches and calls that are not available, each with reasons; below – *Kto jeszcze finansuje podobne projekty* (who else funds similar projects).
   Then **Przykładowe nabory dla projektu** (example calls, on the project card) → *Granty „Aktywny Senior w mieście”* (fictional) – the eligibility check condition by condition.
   Optionally: **Grantodawcy** (funders) in the menu – the directory of 70 verified funders with theme and region filters.
3. **Asystent projektu** (project assistant): the panel *Co asystent wie o projekcie* (what the assistant knows about the project) and the calls ranked for the profile → **Sprawdź spójność działań, rezultatów i budżetu** (check consistency of activities, results and budget – rules, no AI) / *Czego brakuje do wniosku?* (what is missing from the application?).
4. **Partnerzy biznesowi** (business partners) → Network, the foundation's dashboard → **Znajdź partnerów** (find partners): the sports shop Kijki i Kroki.
5. Account menu → **Przełącz na: Kijki i Kroki** (switch to) → **Odkrywaj NGO → Prośby o wsparcie** (discover NGOs → support requests) → *Kijki, instruktorzy i wolontariusze dla seniorów z Pragi* → **Zaproś do współpracy** (invite to partner; text prepared) → **Wyślij** (send).
6. Switch to the foundation → **Zaproszenia → Przyjmij** (invitations → accept). Switch to the shop → **Wiadomości** (messages) → prepared message → **Wyślij**. Switch to the foundation → prepared reply → **Wyślij**.

You can rehearse the path once and then open `/#/demo/srebrny-krok` again – everything returns to the initial state.

**Why this case:** the demo profile was chosen after test searches with several fictional organisations – at the end of November most local calls are closed, and a PLN 15,000 project (the previous rain-garden case) was below the minimum of the open national calls. A seniors' health project of PLN 40,000 has a real, open call to show.

## Additional scenario – Sąsiedzka Pracownia Rowerowa (a neighbourhood bike workshop)

### Part 1 – grant funding (sample project)

Landing page → **Zobacz przykład** (see an example): Sąsiedzka Pracownia Rowerowa (an informal group in Łódź-Teofilów, a bike-repair workshop for children aged 8–14 in an unused kiosk, about PLN 35,000). The sample data is kept separate from the user's account.

1. **Profil organizacji** (organisation profile) – what is known and what is missing (85% ready).
2. **Znajdź finansowanie** → **Szukaj rzeczywistych naborów** (up to 45 s). Show *Jak zrozumieliśmy Twoją potrzebę* (how we understood your need) and the sources searched.
3. The result is honest: an informal group cannot apply on its own for most calls. Expand **Brak dopasowania** (no match) → e.g. *NOWEFIO – Priorytety 2–4 (2027)*: condition not met (legal form, minimum PLN 100,000).
4. Open the call: status, deadline and amount **with a verbatim quote** from the rules, **Otwórz oficjalne źródło** (open the official source).
5. Go back: **Programy opisane w bazie wiedzy** (programmes in the knowledge base) → *Mały grant (art. 19a)* (small grant) → **Przygotuj wniosek** (prepare an application; warning: an organisation is required – the route through a host organisation).
6. Application: the official form template, fields from the profile, questions about missing information. **Baza treści projektu → Propozycje dla pustych bloków** (project content base → proposals for empty blocks; with AI: a model draft; without AI: templates from the profile, labelled).
7. **Sprawdź jakość wniosku** (check application quality) – the most serious problems, formal risk first.
8. **Asystent grantowy** (grant assistant) – question: *Czy jako grupa nieformalna możemy dostać mały grant z art. 19a?* (can we get an art. 19a small grant as an informal group?).

### Part 2 – ImpactBridge Network

The **Network** switch in the menu → for the bike-workshop scenario **Wejdź jako organizacja (demo)** (enter as an organisation). All organisations, companies, offers and messages in this view are fictional (banner at the top, badges on cards). **Zresetuj scenariusz** (reset scenario) in the account menu restores the initial state.

1. Organisation dashboard → **Moje prośby** (my requests): *Narzędzia, materiały i wolontariusze do pracowni rowerowej w kiosku* (tools, materials and volunteers for the kiosk workshop; about PLN 35,000 – an example amount). You can edit it or add a new request.
2. Account menu → **Przełącz na: Warsztatownia (firma fikcyjna)** → the company dashboard.
3. **Odkrywaj NGO** → type “rower” (bike) → the workshop's card with the shared features explained → tab **Prośby o wsparcie** → **Zaproś do współpracy** with a short message.
4. Switch to the organisation → **Zaproszenia** → **Przyjmij** (the invitation from Budmat can be declined).
5. **Wiadomości** → send a message; switch to the company and reply.
6. The partnership is visible on both dashboards. Refresh the page – everything persists.
7. Optionally: **Znajdź partnerów** with the *Wsparcie finansowe* (financial support) filter and **Społeczność NGO** (NGO community).

## Honesty towards the audience

- The *Dopasowanie do projektu* (fit to the project) score is not a probability of funding.
- Calls not confirmed by an official source are *Niezweryfikowany* (unverified) and are never recommended.
- Content from NGO information services (aggregators) is only a lead – the call is confirmed with the funder and aggregator amounts are never used.
- Foundations, companies and messages in the Network scenarios and the example calls in sample projects are fictional and labelled; amounts and results in the scenarios are illustrative.
