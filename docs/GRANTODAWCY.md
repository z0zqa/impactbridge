# Katalog grantodawców

Research z 29.11.2026. W aplikacji: strona **Grantodawcy** (`/#/grantodawcy`) i blok „Kto jeszcze finansuje podobne projekty” w wynikach wyszukiwania. Dane: `server/live/funders.mjs` (+ główne źródła w `server/live/registry.mjs`), API: `GET /api/funders`.

## Metoda

1. Kandydaci z wyszukiwarki (strony fundacji, regulaminy, komunikaty prasowe) – wyniki traktowane wyłącznie jako trop.
2. Każdy adres sprawdzony na żywo: status HTTP, adres końcowy po przekierowaniach, tytuł strony (czy to właściwa organizacja), `robots.txt`.
3. Strony blokujące automaty (Cloudflare, 403) albo nieosiągalne z serwera testowego potwierdzone w indeksie wyszukiwarki zawężonym do oficjalnej domeny – oznaczone „indeks wyszukiwarki”.
4. **Nie zapisujemy kwot ani terminów** – zmieniają się co edycję. Aplikacja odczytuje je ze stron naborów (śledzone strony) albo prowadzi do strony programów.
5. Opisy (`note`, `applicants`) tylko na podstawie oficjalnych stron i dokumentów grantodawcy.

## Śledzenie stron

Strony oznaczone „śledzony” serwer sam przegląda (`kind: 'crawl'`, kilka podstron w obrębie domeny, z poszanowaniem `robots.txt`), wyciąga z nich nabory i dodaje do wyników wyszukiwania. Pamięć podręczna 6 h, odświeżanie w tle po starcie i co ~6 h. Podczas wyszukiwania najpierw główne źródła, potem grantodawcy pasujący tematycznie do projektu – w limicie czasu (`SEARCH_BUDGET_MS`). Brak odpowiedzi pojedynczej fundacji trafia do diagnostyki, a nie do ostrzeżenia dla użytkownika. Model AI (jeśli skonfigurowany) analizuje tylko strony mówiące o naborze.

Strony działające w przeglądarce (JavaScript – np. Fundacja ORLEN, TAURON, Orange) albo chronione przed automatami (np. Fundacja Veolia) są w katalogu bez automatycznego śledzenia.

## Odrzucone przy weryfikacji

| Adres | Powód |
|---|---|
| fundacjabgk.pl | przekierowuje na serwis hazardowy – usunięty także z listy oficjalnych domen |
| fpds.pl | przekierowuje na niezwiązaną stronę (gastronomia) |
| rownacszanse.pl | nieważny certyfikat; program „Równać Szanse” prowadzi Fundacja Gotowi na Przyszłość |
| santander.pl/fundacja | bank działa jako Erste – fundacja: fundacja.erste.pl |
| Fundacja mBanku (mPotęga) | nie udało się potwierdzić, czy program jest kontynuowany |
| Fundacja PKO Banku Polskiego | strona nieosiągalna z serwera testowego i brak wyników z oficjalnej domeny w indeksie – do ponownego sprawdzenia |

## Dodawanie grantodawcy

Wpis w `FUNDERS` (`server/live/funders.mjs`): `id`, `name`, `type` (`korporacyjna` / `prywatna` / `publiczna` / `ue` / `samorzadowa` / `zagraniczna`), `url` (strona programów), `domains` (oficjalne domeny), `themes` (identyfikatory pojęć z `server/live/queries.mjs`), `applicants`, `note`, `verified: { at, how }`. Do automatycznego śledzenia: `kind: 'crawl'`, `seeds`, `follow` (wzorzec linków), `maxPages`, `depth`. Przed dodaniem sprawdź adres i `robots.txt`; nie dodawaj stron chronionych przed automatami jako `crawl`.

## Lista

### Fundacje korporacyjne (16)

| Grantodawca | Strona programów | Śledzony | Weryfikacja |
|---|---|---|---|
| Fundacja BNP Paribas | <https://www.bnpparibas.pl/fundacja> | tak | strona pobrana |
| Fundacja E.ON w Polsce | <https://eondlaklimatu.pl/> | – | strona pobrana |
| Fundacja Enea | <https://www.enea.pl/strona-korporacyjna/fundacja-enea> | – | strona pobrana |
| Fundacja Energa | <https://grupa.energa.pl/otoczenie/fundacja> | – | strona pobrana |
| Fundacja Erste (dawniej Fundacja Santander) | <https://fundacja.erste.pl/> | tak | strona pobrana |
| Fundacja ING Dzieciom | <https://www.ingdzieciom.pl/> | – | strona pobrana |
| Fundacja JSW | <https://www.fundacjajsw.pl/> | tak | strona pobrana |
| Fundacja KGHM Polska Miedź | <http://fundacjakghm.pl/dla-instytucji> | – | indeks wyszukiwarki |
| Fundacja LOTTO im. Haliny Konopackiej | <https://www.fundacjalotto.pl/> | tak | strona pobrana |
| Fundacja Orange | <https://fundacja.orange.pl/> | – | strona pobrana |
| Fundacja ORLEN | <https://fundacja.orlen.pl/pl/obszary-programowe> | – | strona pobrana |
| Fundacja PGE | <https://fundacjapge.pl/> | – | indeks wyszukiwarki |
| Fundacja PZU | <https://fundacja.pzu.pl/dotacje> | tak | strona pobrana |
| Fundacja TAURON | <https://fundacja.tauron.pl/> | – | strona pobrana |
| Fundacja Totalizatora Sportowego | <https://www.fundacja.totalizator.pl/> | tak | strona pobrana |
| Fundacja Veolia Polska | <https://www.fundacja.veolia.pl/partnership-care> | – | indeks wyszukiwarki |

### Fundacje prywatne i operatorzy (12)

| Grantodawca | Strona programów | Śledzony | Weryfikacja |
|---|---|---|---|
| Akademia Rozwoju Filantropii w Polsce | <https://www.filantropia.org.pl/> | – | strona pobrana |
| Aktywni Obywatele – Fundusz Krajowy (Fundusze EOG) | <https://aktywniobywatele.org.pl/> | tak | strona pobrana |
| Działaj Lokalnie (Akademia Rozwoju Filantropii, PAFW) | <https://dzialajlokalnie.pl/> | tak | strona pobrana |
| Federacja Funduszy Lokalnych w Polsce | <https://www.ffl.org.pl/> | – | strona pobrana |
| Fundacja Gotowi na Przyszłość (program „Równać Szanse”) | <https://www.gotowinaprzyszlosc.pl/> | tak | strona pobrana |
| Fundacja im. Stefana Batorego – programy dotacyjne | <https://www.batory.org.pl/programy-dotacyjne/o-dotacjach/> | tak | strona pobrana |
| Fundacja Rozwoju Społeczeństwa Informacyjnego | <https://frsi.org.pl/> | – | strona pobrana |
| Fundacja Wspomagania Wsi | <https://fundacjawspomaganiawsi.pl/> | – | strona pobrana |
| Fundusz Obywatelski im. Ludwiki i Henryka Wujców | <https://www.funduszobywatelski.pl/> | – | strona pobrana |
| Polsko-Amerykańska Fundacja Wolności | <https://pafw.pl/> | – | strona pobrana |
| Program Równych Praw (Fundacja Batorego) | <https://programrownychpraw.batory.org.pl/> | tak | strona pobrana |
| Up Foundation – Fundusz Inicjowania Rozwoju (Pomorze) (pomorskie) | <https://upfoundation.pl/> | – | strona pobrana |

### Instytucje publiczne (32)

| Grantodawca | Strona programów | Śledzony | Weryfikacja |
|---|---|---|---|
| Fundacja „Pomoc Polakom na Wschodzie” im. Jana Olszewskiego | <https://pol.org.pl/> | tak | strona pobrana |
| Instytut Książki | <https://www.instytutksiazki.pl/> | – | strona pobrana |
| Instytut Polonika | <https://polonika.pl/> | – | strona pobrana |
| Komitet do spraw Pożytku Publicznego (KPRM) – nabory dla NGO, FERS | <https://www.gov.pl/web/pozytek> | tak | strona pobrana |
| Krajowa Sieć Obszarów Wiejskich (KSOW) | <https://ksow.pl/> | – | strona pobrana |
| Ministerstwo Kultury – programy i projekty | <https://www.gov.pl/web/kultura/programy-i-projekty> | – | strona pobrana |
| Ministerstwo Rodziny, Pracy i Polityki Społecznej – programy | <https://www.gov.pl/web/rodzina> | – | strona pobrana |
| Ministerstwo Sportu i Turystyki – programy | <https://www.gov.pl/web/sport> | – | strona pobrana |
| Muzeum Historii Polski | <https://muzhp.pl/> | – | strona pobrana |
| Narodowe Centrum Kultury – dotacje i stypendia | <https://nck.pl/dotacje-i-stypendia> | tak | strona pobrana |
| Narodowy Instytut Kultury i Dziedzictwa Wsi | <https://nikidw.edu.pl/> | – | strona pobrana |
| Narodowy Instytut Muzyki i Tańca | <https://nimit.pl/> | – | strona pobrana |
| Narodowy Instytut Wolności – CRSO (PROO, NOWEFIO, Korpus Solidarności, MMS, Fundusz Młodzieżowy…) | <https://niw.gov.pl/nasze-programy/> | tak | strona pobrana |
| NFOŚiGW i wojewódzkie fundusze ochrony środowiska | <https://www.gov.pl/web/nfosigw> | – | strona pobrana |
| PFRON – konkursy dla organizacji pozarządowych | <https://www.pfron.gov.pl/organizacje-pozarzadowe/> | tak | strona pobrana |
| Portal Funduszy Europejskich (wyszukiwarka naborów) | <https://funduszeeuropejskie.gov.pl/wyszukiwarka/> | – | strona pobrana |
| WFOŚiGW w Białymstoku (podlaskie) | <https://wfosigw.bialystok.pl/> | – | indeks wyszukiwarki |
| WFOŚiGW w Gdańsku (pomorskie) | <https://www.wfos.gdansk.pl/> | – | indeks wyszukiwarki |
| WFOŚiGW w Katowicach (śląskie) | <https://wfosigw.katowice.pl/> | – | strona pobrana |
| WFOŚiGW w Kielcach (świętokrzyskie) | <http://www.wfos.com.pl/> | – | indeks wyszukiwarki |
| WFOŚiGW w Krakowie (małopolskie) | <https://www.wfos.krakow.pl/> | – | strona pobrana |
| WFOŚiGW w Lublinie (lubelskie) | <https://www.wfos.lublin.pl/> | – | strona pobrana |
| WFOŚiGW w Łodzi (łódzkie) | <https://www.wfosigw.lodz.pl/> | – | strona pobrana |
| WFOŚiGW w Olsztynie (warmińsko-mazurskie) | <https://wfosigw.olsztyn.pl/> | – | strona pobrana |
| WFOŚiGW w Opolu (opolskie) | <https://www.wfosigw.opole.pl/> | – | strona pobrana |
| WFOŚiGW w Poznaniu (wielkopolskie) | <https://www.wfosgw.poznan.pl/> | – | strona pobrana |
| WFOŚiGW w Rzeszowie (podkarpackie) | <https://www.wfosigw.rzeszow.pl/> | – | strona pobrana |
| WFOŚiGW w Szczecinie (zachodniopomorskie) | <https://www.wfos.szczecin.pl/> | – | strona pobrana |
| WFOŚiGW w Toruniu (kujawsko-pomorskie) | <https://www.wfosigw.torun.pl/> | – | indeks wyszukiwarki |
| WFOŚiGW w Warszawie (mazowieckie) | <https://wfosigw.pl/> | – | indeks wyszukiwarki |
| WFOŚiGW w Wrocławiu (dolnośląskie) | <https://wfosigw.wroclaw.pl/> | – | indeks wyszukiwarki |
| WFOŚiGW w Zielonej Górze (lubuskie) | <https://wfosigw.zgora.pl/> | – | strona pobrana |

### Unia Europejska (3)

| Grantodawca | Strona programów | Śledzony | Weryfikacja |
|---|---|---|---|
| Erasmus+ i Europejski Korpus Solidarności – Narodowa Agencja (FRSE) | <https://erasmusplus.org.pl/> | – | strona pobrana |
| Komisja Europejska – Funding & Tenders Portal (Erasmus+, EKS, CERV, LIFE, Kreatywna Europa, Interreg…) | <https://ec.europa.eu/info/funding-tenders/opportunities/portal/> | tak | strona pobrana |
| Programy Interreg z udziałem Polski | <https://interreg.eu/> | – | strona pobrana |

### Samorządy (1)

| Grantodawca | Strona programów | Śledzony | Weryfikacja |
|---|---|---|---|
| Witkac.pl – generator wniosków samorządów i instytucji (ogłoszenia konkursów publikuje organizator) | <https://witkac.pl/> | – | strona pobrana |

### Współpraca międzynarodowa (6)

| Grantodawca | Strona programów | Śledzony | Weryfikacja |
|---|---|---|---|
| Ambasada USA w Polsce – program grantowy | <https://pl.usembassy.gov/education-culture/aps/> | – | indeks wyszukiwarki |
| European Cultural Foundation | <https://culturalfoundation.eu/> | – | strona pobrana |
| Fundacja Współpracy Polsko-Niemieckiej | <https://fwpn.org.pl/> | tak | strona pobrana |
| Fundusze EOG i norweskie | <https://eeagrants.org/> | – | strona pobrana |
| Międzynarodowy Fundusz Wyszehradzki | <https://www.visegradfund.org/> | – | strona pobrana |
| Polsko-Niemiecka Współpraca Młodzieży | <https://pnwm.org/> | – | strona pobrana |
