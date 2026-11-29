# Funder directory

Research carried out on 29 November 2026. In the app: the **Grantodawcy** (funders) page (`/#/grantodawcy`) and the *Kto jeszcze finansuje podobne projekty* (who else funds similar projects) block in search results. Data: `server/live/funders.mjs` (+ main sources in `server/live/registry.mjs`); API: `GET /api/funders`.

Funder names are given as they appear in Polish. The descriptions shown in the app are in Polish, like the rest of the interface.

## Method

1. Candidates came from web search (foundation websites, call rules, press releases) – results were treated only as leads.
2. Every address was checked live: HTTP status, final address after redirects, page title (is this the right organisation?) and `robots.txt`.
3. Pages that block automated access (Cloudflare, 403) or could not be reached from the test server were confirmed in a search index restricted to the official domain – marked “search index”.
4. **Amounts and deadlines are not stored** – they change every edition. The app reads them from call pages (tracked sites) or links to the funder's programmes page.
5. Descriptions (`note`, `applicants`) are based only on the funder's official pages and documents.

## Tracking

The server browses sites marked “tracked” itself (`kind: 'crawl'`, a few sub-pages within the domain, respecting `robots.txt`), extracts open calls and adds them to search results. Pages are cached for 6 hours and refreshed in the background at start-up and every ~6 hours. During a search, main sources come first, then funders whose themes match the project – within the time limit (`SEARCH_BUDGET_MS`). An unreachable website of a single foundation is recorded in diagnostics, not shown as a warning to the user. An AI model (when configured) analyses only pages that mention a call.

Sites rendered in the browser (JavaScript – e.g. Fundacja ORLEN, TAURON, Orange) or protected against automated access (e.g. Fundacja Veolia) are in the directory without automatic tracking.

## Rejected during verification

| Address | Reason |
|---|---|
| fundacjabgk.pl | redirects to a gambling site – also removed from the list of official domains |
| fpds.pl | redirects to an unrelated site (a restaurant) |
| rownacszanse.pl | invalid certificate; the *Równać Szanse* programme is now run by Fundacja Gotowi na Przyszłość |
| santander.pl/fundacja | the bank now operates as Erste – the foundation is at fundacja.erste.pl |
| Fundacja mBanku (mPotęga) | could not confirm that the programme continues |
| Fundacja PKO Banku Polskiego | site unreachable from the test server and no results from the official domain in the search index – to be re-checked |

## Adding a funder

Add an entry to `FUNDERS` in `server/live/funders.mjs`: `id`, `name`, `type` (`korporacyjna` corporate / `prywatna` private / `publiczna` public / `ue` EU / `samorzadowa` local government / `zagraniczna` international), `url` (programmes page), `domains` (official domains), `themes` (concept IDs from `server/live/queries.mjs`), `applicants`, `note`, `verified: { at, how }`. For automatic tracking: `kind: 'crawl'`, `seeds`, `follow` (link pattern), `maxPages`, `depth`. Check the address and `robots.txt` first; never add a site protected against automated access as `crawl`.

## List

### Corporate foundations (16)

| Funder | Programmes page | Tracked | Verified via |
|---|---|---|---|
| Fundacja BNP Paribas | <https://www.bnpparibas.pl/fundacja> | yes | page fetched |
| Fundacja E.ON w Polsce | <https://eondlaklimatu.pl/> | – | page fetched |
| Fundacja Enea | <https://www.enea.pl/strona-korporacyjna/fundacja-enea> | – | page fetched |
| Fundacja Energa | <https://grupa.energa.pl/otoczenie/fundacja> | – | page fetched |
| Fundacja Erste (dawniej Fundacja Santander) | <https://fundacja.erste.pl/> | yes | page fetched |
| Fundacja ING Dzieciom | <https://www.ingdzieciom.pl/> | – | page fetched |
| Fundacja JSW | <https://www.fundacjajsw.pl/> | yes | page fetched |
| Fundacja KGHM Polska Miedź | <http://fundacjakghm.pl/dla-instytucji> | – | search index |
| Fundacja LOTTO im. Haliny Konopackiej | <https://www.fundacjalotto.pl/> | yes | page fetched |
| Fundacja Orange | <https://fundacja.orange.pl/> | – | page fetched |
| Fundacja ORLEN | <https://fundacja.orlen.pl/pl/obszary-programowe> | – | page fetched |
| Fundacja PGE | <https://fundacjapge.pl/> | – | search index |
| Fundacja PZU | <https://fundacja.pzu.pl/dotacje> | yes | page fetched |
| Fundacja TAURON | <https://fundacja.tauron.pl/> | – | page fetched |
| Fundacja Totalizatora Sportowego | <https://www.fundacja.totalizator.pl/> | yes | page fetched |
| Fundacja Veolia Polska | <https://www.fundacja.veolia.pl/partnership-care> | – | search index |

### Private foundations and programme operators (12)

| Funder | Programmes page | Tracked | Verified via |
|---|---|---|---|
| Akademia Rozwoju Filantropii w Polsce | <https://www.filantropia.org.pl/> | – | page fetched |
| Aktywni Obywatele – Fundusz Krajowy (Fundusze EOG) | <https://aktywniobywatele.org.pl/> | yes | page fetched |
| Działaj Lokalnie (Akademia Rozwoju Filantropii, PAFW) | <https://dzialajlokalnie.pl/> | yes | page fetched |
| Federacja Funduszy Lokalnych w Polsce | <https://www.ffl.org.pl/> | – | page fetched |
| Fundacja Gotowi na Przyszłość (program „Równać Szanse”) | <https://www.gotowinaprzyszlosc.pl/> | yes | page fetched |
| Fundacja im. Stefana Batorego – programy dotacyjne | <https://www.batory.org.pl/programy-dotacyjne/o-dotacjach/> | yes | page fetched |
| Fundacja Rozwoju Społeczeństwa Informacyjnego | <https://frsi.org.pl/> | – | page fetched |
| Fundacja Wspomagania Wsi | <https://fundacjawspomaganiawsi.pl/> | – | page fetched |
| Fundusz Obywatelski im. Ludwiki i Henryka Wujców | <https://www.funduszobywatelski.pl/> | – | page fetched |
| Polsko-Amerykańska Fundacja Wolności | <https://pafw.pl/> | – | page fetched |
| Program Równych Praw (Fundacja Batorego) | <https://programrownychpraw.batory.org.pl/> | yes | page fetched |
| Up Foundation – Fundusz Inicjowania Rozwoju (Pomorze) (pomorskie) | <https://upfoundation.pl/> | – | page fetched |

### Public institutions (32)

| Funder | Programmes page | Tracked | Verified via |
|---|---|---|---|
| Fundacja „Pomoc Polakom na Wschodzie” im. Jana Olszewskiego | <https://pol.org.pl/> | yes | page fetched |
| Instytut Książki | <https://www.instytutksiazki.pl/> | – | page fetched |
| Instytut Polonika | <https://polonika.pl/> | – | page fetched |
| Komitet do spraw Pożytku Publicznego (KPRM) – nabory dla NGO, FERS | <https://www.gov.pl/web/pozytek> | yes | page fetched |
| Krajowa Sieć Obszarów Wiejskich (KSOW) | <https://ksow.pl/> | – | page fetched |
| Ministerstwo Kultury – programy i projekty | <https://www.gov.pl/web/kultura/programy-i-projekty> | – | page fetched |
| Ministerstwo Rodziny, Pracy i Polityki Społecznej – programy | <https://www.gov.pl/web/rodzina> | – | page fetched |
| Ministerstwo Sportu i Turystyki – programy | <https://www.gov.pl/web/sport> | – | page fetched |
| Muzeum Historii Polski | <https://muzhp.pl/> | – | page fetched |
| Narodowe Centrum Kultury – dotacje i stypendia | <https://nck.pl/dotacje-i-stypendia> | yes | page fetched |
| Narodowy Instytut Kultury i Dziedzictwa Wsi | <https://nikidw.edu.pl/> | – | page fetched |
| Narodowy Instytut Muzyki i Tańca | <https://nimit.pl/> | – | page fetched |
| Narodowy Instytut Wolności – CRSO (PROO, NOWEFIO, Korpus Solidarności, MMS, Fundusz Młodzieżowy…) | <https://niw.gov.pl/nasze-programy/> | yes | page fetched |
| NFOŚiGW i wojewódzkie fundusze ochrony środowiska | <https://www.gov.pl/web/nfosigw> | – | page fetched |
| PFRON – konkursy dla organizacji pozarządowych | <https://www.pfron.gov.pl/organizacje-pozarzadowe/> | yes | page fetched |
| Portal Funduszy Europejskich (wyszukiwarka naborów) | <https://funduszeeuropejskie.gov.pl/wyszukiwarka/> | – | page fetched |
| WFOŚiGW w Białymstoku (podlaskie) | <https://wfosigw.bialystok.pl/> | – | search index |
| WFOŚiGW w Gdańsku (pomorskie) | <https://www.wfos.gdansk.pl/> | – | search index |
| WFOŚiGW w Katowicach (śląskie) | <https://wfosigw.katowice.pl/> | – | page fetched |
| WFOŚiGW w Kielcach (świętokrzyskie) | <http://www.wfos.com.pl/> | – | search index |
| WFOŚiGW w Krakowie (małopolskie) | <https://www.wfos.krakow.pl/> | – | page fetched |
| WFOŚiGW w Lublinie (lubelskie) | <https://www.wfos.lublin.pl/> | – | page fetched |
| WFOŚiGW w Łodzi (łódzkie) | <https://www.wfosigw.lodz.pl/> | – | page fetched |
| WFOŚiGW w Olsztynie (warmińsko-mazurskie) | <https://wfosigw.olsztyn.pl/> | – | page fetched |
| WFOŚiGW w Opolu (opolskie) | <https://www.wfosigw.opole.pl/> | – | page fetched |
| WFOŚiGW w Poznaniu (wielkopolskie) | <https://www.wfosgw.poznan.pl/> | – | page fetched |
| WFOŚiGW w Rzeszowie (podkarpackie) | <https://www.wfosigw.rzeszow.pl/> | – | page fetched |
| WFOŚiGW w Szczecinie (zachodniopomorskie) | <https://www.wfos.szczecin.pl/> | – | page fetched |
| WFOŚiGW w Toruniu (kujawsko-pomorskie) | <https://www.wfosigw.torun.pl/> | – | search index |
| WFOŚiGW w Warszawie (mazowieckie) | <https://wfosigw.pl/> | – | search index |
| WFOŚiGW w Wrocławiu (dolnośląskie) | <https://wfosigw.wroclaw.pl/> | – | search index |
| WFOŚiGW w Zielonej Górze (lubuskie) | <https://wfosigw.zgora.pl/> | – | page fetched |

### European Union (3)

| Funder | Programmes page | Tracked | Verified via |
|---|---|---|---|
| Erasmus+ i Europejski Korpus Solidarności – Narodowa Agencja (FRSE) | <https://erasmusplus.org.pl/> | – | page fetched |
| Komisja Europejska – Funding & Tenders Portal (Erasmus+, EKS, CERV, LIFE, Kreatywna Europa, Interreg…) | <https://ec.europa.eu/info/funding-tenders/opportunities/portal/> | yes | page fetched |
| Programy Interreg z udziałem Polski | <https://interreg.eu/> | – | page fetched |

### Local government (1)

| Funder | Programmes page | Tracked | Verified via |
|---|---|---|---|
| Witkac.pl – generator wniosków samorządów i instytucji (ogłoszenia konkursów publikuje organizator) | <https://witkac.pl/> | – | page fetched |

### International cooperation (6)

| Funder | Programmes page | Tracked | Verified via |
|---|---|---|---|
| Ambasada USA w Polsce – program grantowy | <https://pl.usembassy.gov/education-culture/aps/> | – | search index |
| European Cultural Foundation | <https://culturalfoundation.eu/> | – | page fetched |
| Fundacja Współpracy Polsko-Niemieckiej | <https://fwpn.org.pl/> | yes | page fetched |
| Fundusze EOG i norweskie | <https://eeagrants.org/> | – | page fetched |
| Międzynarodowy Fundusz Wyszehradzki | <https://www.visegradfund.org/> | – | page fetched |
| Polsko-Niemiecka Współpraca Młodzieży | <https://pnwm.org/> | – | page fetched |
