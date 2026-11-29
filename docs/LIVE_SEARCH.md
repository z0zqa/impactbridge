# Wyszukiwanie aktualnych naborów (na żywo)

## Architektura

```
opis / filtry ──► interpretacja (pojęcia PL/EN, grupa nieformalna, kwota)  server/live/queries.mjs
            ──► odkrywanie:  API Funding & Tenders KE (oficjalne)           server/live/providers/ec.mjs
                             rejestr źródeł – strony programów (NIW…)       server/live/providers/crawl.mjs + registry.mjs
                             wyszukiwarka (Brave / Claude web_search)       server/live/providers/web.mjs
                             serwisy dla NGO – tylko tropy                  server/live/providers/aggregators.mjs
            ──► pobranie stron i dokumentów (robots.txt, limity, PDF)       server/live/fetcher.mjs
            ──► ekstrakcja pól z dosłownymi dowodami (+ AI z weryfikacją)   server/live/extract.mjs, ai.mjs
            ──► status z oficjalnych dowodów (Europe/Warsaw), konflikty     server/live/status.mjs
            ──► deduplikacja, zapis z wersjonowaniem i alertami (SQLite)    server/live/db.mjs, service.mjs
aplikacja ◄── /api/grants/* ──► dopasowanie PASS/FAIL/UNKNOWN + trafność   src/lib/live/matching.ts
```

- **Statusy:** OPEN, UPCOMING, CLOSED, UNVERIFIED, CANCELLED – wyłącznie na podstawie źródeł oficjalnych. Agregator bez potwierdzenia u grantodawcy = UNVERIFIED. Strona bez terminu = UNVERIFIED. Klauzule regulaminu („może unieważnić”) nie są traktowane jako unieważnienie.
- **Konflikty:** różne daty w źródłach są zapisywane z cytatami; obowiązuje strona naboru grantodawcy, a użytkownik widzi rozbieżność.
- **Deduplikacja:** identyfikator naboru (np. `ERASMUS-YOUTH-2027-…`) albo wiersz tabeli terminów w obrębie programu i edycji; różne akcje/sektory/lata/priorytety nie są łączone. Źródła pośrednie są dopisywane do rekordu.
- **Świeżość:** weryfikacja przy każdym otwarciu szczegółów i przed utworzeniem wniosku; „Zweryfikuj aktualność naboru” na żądanie. Każda zmiana tworzy nową wersję (poprzednia zostaje), zmiany terminów, statusu i kwot generują alerty, nieudane odświeżenie – ostrzeżenie. Rekordy starsze niż 72 h są oznaczane jako wymagające weryfikacji.
- **Wnioski:** szablon powstaje tylko z oficjalnego formularza naboru (odczyt przez AI, każde pole musi mieć cytat z dokumentu). Bez niego obowiązuje ścieżka „Nie znaleziono potwierdzonego formularza…”.
- **Bezpieczeństwo:** klucze tylko w zmiennych serwera; treść stron jako dane w `<untrusted_document>`; dowody modelu sprawdzane z tekstem źródła; limity zapytań; walidacja wejścia; anonimowy identyfikator użytkownika w ciasteczku httpOnly rozdziela zapisane nabory i historię; do serwera nie są wysyłane dane kontaktowe z profilu.

## Wymagania zewnętrzne

| Funkcja | Wymaga | Bez tego |
|---|---|---|
| Oficjalne źródła z rejestru (API KE, strony NIW) | dostęp do internetu z serwera | brak wyszukiwania na żywo (jawny komunikat) |
| Wyszukiwanie w całym internecie | `BRAVE_SEARCH_API_KEY` lub `ANTHROPIC_API_KEY` | przeszukiwany jest tylko rejestr; użytkownik widzi jedynie zakres przeszukanych źródeł |
| Ekstrakcja AI, analityk kwalifikowalności, Asystent grantowy, poprawianie tekstu, odczyt formularza | `ANTHROPIC_API_KEY` | ekstrakcja i dopasowanie regułowe; asystent pokazuje krótką informację i fragmenty oficjalnych dokumentów (bez udawanej odpowiedzi) |
| Panel administratora `/#/admin` | `ADMIN_TOKEN` | panel niedostępny (403) |
| Przeliczanie EUR → PLN | dostęp do api.nbp.pl | kwoty w EUR bez przeliczenia, bramka kwoty „Niepotwierdzony” |

Uruchomienie: `npm start` (build + serwer na porcie 8787) albo `npm run dev` (serwer + Vite). Za proxy (`HTTPS_PROXY`) serwer sam uruchamia się z `NODE_USE_ENV_PROXY=1`; źródło, które nie odpowie, jest pokazane jako „brak połączenia”, a nie jako przeszukane bez wyników.

## Dodawanie źródeł

Wpis w `server/live/registry.mjs`: `kind: 'crawl'` (strony startowe + wzorzec linków), `'ec_api'`, `'search'` (dostępne tylko przez wyszukiwarkę; `siteQuery` = osobne zapytania `site:`), `'wp_api'` (publiczne API wyszukiwania WordPressa) i `'index'` (publiczny indeks naborów udostępniony robotom). `official: false` oznacza agregator. Serwisy blokujące roboty (fundusze.ngo.pl – Cloudflare, tabela konkursów witkac.pl – HTTP 403) nie są pobierane; korzystamy tylko z tytułów i opisów w wynikach wyszukiwarki.

## Katalog grantodawców

70 zweryfikowanych grantodawców (fundacje korporacyjne i prywatne, instytucje publiczne, UE, samorządy, współpraca międzynarodowa), z czego 17 stron śledzi serwer. Szczegóły, metoda weryfikacji i pełna lista: [`docs/GRANTODAWCY.md`](GRANTODAWCY.md).

## Testy

`server/live/live.test.mjs` – lokalne strony testowe (tylko w teście): grupy nieformalne, termin i status, wygasły nabór, nieistniejący grant, konflikt agregator/oficjalne, odświeżenie z wersjonowaniem, robots.txt, rozdzielenie użytkowników, brak kluczy, odrzucanie dowodów spoza dokumentu, odczyt formularza. `src/lib/live/__tests__/live.test.ts` – dopasowanie i wniosek z oficjalnego formularza.


## Wersja 4.0 – kolejność i dopasowanie

1. Oficjalne rejestry (API Funding & Tenders KE) → 2. oficjalne strony instytucji z rejestru (NIW-CRSO) → 3. wyszukiwarka Brave (do 8 zapytań PL, `freshness=py`, agregatory na końcu; w wersji 6 dochodzą serwisy dla NGO – sekcja niżej) → 4. pobranie, ekstrakcja z dowodami, weryfikacja statusu, deduplikacja, dopasowanie. Strona z wyszukiwarki jest uznawana za oficjalną, gdy to domena rządowa/UE/BIP albo strona organizatora z własnym regulaminem/ogłoszeniem; w przeciwnym razie sprawdzane są maks. 3 linki wychodzące; agregator bez potwierdzenia zostaje „Niezweryfikowany”. robots.txt zgodnie z RFC 9309 (4xx = brak ograniczeń, 5xx = wstrzymanie).

Dopasowanie (`src/lib/live/matching.ts`): bramki obowiązkowe – termin, status prawny (grupa nieformalna w programach UE → niespełniony: wymagana osoba prawna z PIC), lokalizacja, typ projektu (badania/innowacje vs projekt lokalny), kwota (min. powyżej 1,5× potrzeby = niewłaściwa skala; potrzeba powyżej maks.), konsorcjum, partnerstwo, czas, wkład. Niespełniona bramka → „Nie dla tego projektu” bez liczby. Brak danych → „Brak wystarczających danych do oceny dopasowania.”

Asystent (`POST /api/assistant`): kontekst `{page, opportunityId, field}`; do odpowiedzi dobierane są fragmenty regulaminu/ogłoszenia/FAQ naboru (`server/live/passages.mjs`) i bazy wiedzy. Tryby: `ai`, `zrodla` (bez modelu – fragmenty dokumentów), `popraw` (poprawa pola z ostrzeżeniem o liczbach spoza tekstu), `niedostepny`.

Diagnostyka (`GET /api/admin/diagnostics`, nagłówek `X-Admin-Token`): stan integracji, zmienne (tylko nazwy i czy ustawione), baza, indeks wiedzy, ostatnie wyszukiwania z błędami, dziennik zdarzeń.


## Wersja 6 – serwisy dla NGO, limit czasu, rozgrzewka

1. Oficjalne źródła (API KE, NIW-CRSO) → 2. wyszukiwarka (zapytania PL – najpierw pojęcia konkretne dla projektu, np. retencja, bioróżnorodność) → 3. **serwisy dla NGO** (granty.pl, grantowo.pl – API WordPressa; dotacje-info.pl – indeks; fundusze.ngo.pl i witkac.pl – zapytania `site:`).
* Trop z agregatora jest rankowany wg dopasowania do projektu i **zawsze** szukamy strony grantodawcy: najpierw linki w artykule, potem jedno zapytanie z nazwą naboru (strona musi dotyczyć tego samego naboru – wspólne słowa tytułu). Agregator zostaje źródłem pośrednim; jego kwot nie używamy.
* **Limit czasu** jednego wyszukiwania: `SEARCH_BUDGET_MS` (domyślnie 45 s), strony pobierane po 4 równolegle (odstęp między zapytaniami do jednej domeny pilnuje fetcher); wyszukiwarka dostaje ok. 65% limitu, serwisy dla NGO resztę. Rozpoczęte pobierania kończą się w tle i trafiają do bazy na kolejne wyszukiwanie.
* **Rozgrzewka** po starcie serwera (`LIVE_WARMUP=0` wyłącza): strony NIW-CRSO wczytywane do pamięci podręcznej w tle (ok. 70 s).
* **robots.txt** – reguły z `*` i `$` wg RFC 9309 (`robotsAllows` w `fetcher.mjs`).
* Czasy etapów (`ue`, `rejestr`, `zapytania`, `wyszukiwarka`, `agregatory`) – tylko w dzienniku panelu administratora.
