# Wyszukiwanie aktualnych naborów (na żywo)

## Architektura

```
opis / filtry ──► interpretacja (pojęcia PL/EN, grupa nieformalna, kwota)  server/live/queries.mjs
            ──► odkrywanie:  API Funding & Tenders KE (oficjalne)           server/live/providers/ec.mjs
                             rejestr źródeł – strony programów (NIW…)       server/live/providers/crawl.mjs + registry.mjs
                             wyszukiwarka (Brave / Claude web_search)       server/live/providers/web.mjs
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
| Wyszukiwanie w całym internecie | `BRAVE_SEARCH_API_KEY` lub `ANTHROPIC_API_KEY` | przeszukiwany jest tylko rejestr; UI pokazuje „niepołączone” |
| Ekstrakcja AI, analityk kwalifikowalności, Grant Copilot, odczyt formularza | `ANTHROPIC_API_KEY` | ekstrakcja i dopasowanie regułowe; Copilot w trybie „bez AI” (rekordy z bazy, bez udawanej odpowiedzi) |

Uruchomienie: `npm start` (build + serwer na porcie 8787). Za proxy: `NODE_USE_ENV_PROXY=1 npm run server`.

## Dodawanie źródeł

Wpis w `server/live/registry.mjs`: `kind: 'crawl'` (strony startowe + wzorzec linków), `'ec_api'`, `'search'` (dostępne tylko przez wyszukiwarkę – np. serwisy JS lub blokujące roboty). `official: false` oznacza agregator. Serwisy blokujące roboty (np. fundusze.ngo.pl – HTTP 403) nie są pobierane.

## Testy

`server/live/live.test.mjs` – lokalne strony testowe (tylko w teście): grupy nieformalne, termin i status, wygasły nabór, nieistniejący grant, konflikt agregator/oficjalne, odświeżenie z wersjonowaniem, robots.txt, rozdzielenie użytkowników, brak kluczy, odrzucanie dowodów spoza dokumentu, odczyt formularza. `src/lib/live/__tests__/live.test.ts` – dopasowanie i wniosek z oficjalnego formularza.
