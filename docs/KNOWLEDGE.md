# Baza wiedzy, dopasowanie formularzy i AI

## Baza wiedzy (`knowledge/`, `public/knowledge/`, `src/knowledge/`)

- **Źródło metadanych:** `knowledge/registry.json` – kuratorowane metadane 32 dokumentów (tytuł, instytucja, program, edycja, akcja, sektor, kraj, typ, data, okres, wersja, status, URL, powiązane formularze/programy). Brak informacji w dokumencie = `null` – nic nie jest zgadywane.
- **14 kategorii:** regulamin, przewodnik programu, poradnik, formularz, instrukcja, ustawa, rozporządzenie, decyzja/ocena, przykład dofinansowanego wniosku, przykład wypełnienia, sprawozdanie, korekta/aktualizacja, rozliczenie finansowe, materiał informacyjny. (Żaden wgrany dokument nie jest regulaminem naboru – dlatego część faktów ma status „do weryfikacji”.)
- **Wiarygodność 1–4:** 1 wiążące oficjalne, 2 oficjalne wyjaśniające, 3 przykłady (nie reguły), 4 pomocnicze. Aktualność: aktualny / historyczny / do sprawdzenia.
- **Indeks:** `npm run build:knowledge` (wymaga `KB_SOURCE_DIR`, `pdftotext`, `soffice`) wyodrębnia tekst strona po stronie, usuwa powtarzane nagłówki i dane kontaktowe (e-mail, telefon, rachunek, PESEL), dzieli na fragmenty z numerem strony i sekcją, wykrywa duplikaty/wersje (wspólne 5-gramy) i zapisuje `public/knowledge/manifest.json` + `docs/<id>.json`. Oryginalnych plików nie ma w repozytorium.
- **Wyszukiwanie** (`src/knowledge/search.ts`, w przeglądarce): BM25 + lekki stemming PL/EN + słownik PL↔EN + filtry metadanych + wzmocnienie kontekstu (program, edycja, akcja, sektor, formularz, temat sekcji) + kara dla dokumentów historycznych i przykładów. Odpowiedź jest „potwierdzona” tylko przy wystarczającym wyniku i pokryciu zapytania – inaczej: „Nie znaleziono wystarczającego potwierdzenia w bazie wiedzy.” Semantyczne opracowanie odpowiedzi robi serwer AI wyłącznie na zwróconych fragmentach.
- **Panel administratora:** `#/wiedza` – metadane, edycja (zapis lokalny, oryginał bez zmian), duplikaty/wersje, rozbieżności, pytania do bazy.
- **Źródła w UI:** „Źródła wykorzystane przez ImpactBridge” / „Źródła i podstawa odpowiedzi” – dokument, strona, sekcja, fragment, typ, data/wersja, link (albo informacja o braku adresu).

## Programy i formularze

- `src/knowledge/programmes.ts` – rekordy: PROO 1a 2027, NOWEFIO 2027 P2, Erasmus+ KA210-YOU/SCH 2027, EKS ESC30 2027, art. 19a, konkurs ofert art. 14, Fundusz Inicjatyw MRW 2026 (historyczny). Każdy fakt ma cytat; testy sprawdzają, że cytat istnieje w indeksie.
- `src/knowledge/formMatch.ts` – statusy: potwierdzony / odtworzony z podręcznika / demo / alternatywny / niezgodny / brak. Sprawdza rodzaj dokumentu (wniosek ≠ sprawozdanie ≠ korekta), sektor (KA210-YOU ≠ SCH), zgodność z naborem. Przy braku formularza: przeszukanie bazy, wgranie oficjalnego pliku albo świadomy wybór szablonu alternatywnego (oznaczany w UI i eksporcie).

## Asystent pól

- Propozycje nie zawierają znaczników `[UZUPEŁNIJ]` – `src/lib/ai/markers.ts` usuwa fragmenty bez danych i przenosi pytania do panelu „Brakujące informacje”; odpowiedzi trafiają do banku (`content.answers`) i są używane ponownie we wszystkich formularzach.
- Statusy pól: Puste, Uzupełniono z profilu, Propozycja AI, Wymaga weryfikacji, Zatwierdzone przez użytkownika, Nie dotyczy. Postęp = pola zatwierdzone/nie dotyczy.
- Limity: `src/lib/condense.ts` usuwa całe zdania o najniższej wartości (ogólniki), nigdy nie tnie w połowie zdania; pominięte zdania są pokazywane. Z serwerem AI: „Przeredaguj do limitu”.

## Recenzja, budżet, dokumenty po przyznaniu

- `src/lib/review.ts` – wymiary A–H, ustalenia z polem, problemem, uzasadnieniem, wymogiem, rekomendacją i cytatem. Orientacyjna punktacja tylko dla wag z dokumentów (PROO, NOWEFIO, KA210 z progami).
- `src/lib/budget.ts` – walidacja (kalkulacje, źródła cen, sumy, zakres, wkład własny, reguły programów, jednakowe kwoty) i „przyznano niższą kwotę” (różnica, scenariusze, wersja robocza, zatwierdzenie, zachowanie budżetu pierwotnego – bez cięcia proporcjonalnego).
- `src/lib/report.ts` – sprawozdanie: plan z kopii wniosku vs wykonanie wpisywane przez użytkownika.
- `src/lib/invoice.ts` – opis faktury: oświadczenia o dostawie/zapłacie/sprawdzeniu tylko po potwierdzeniu.
- Załączniki: statusy Wymagany/Opcjonalny/Dodany/Brak/Wymaga aktualizacji/Nie dotyczy, pliki w IndexedDB, propozycja przeniesienia KRS/NIP/REGON do profilu.

## Serwer AI (`server/`)

```bash
ANTHROPIC_API_KEY=… npm run server
```

- Klucz wyłącznie w zmiennej środowiskowej serwera. Bez klucza `/api/health` zwraca `ai:false`; użytkownik widzi krótką informację tylko przy próbie użycia funkcji AI, a szczegóły są w panelu administratora.
- Osobne zadania (`server/tasks.mjs`): draft-field, kb-answer, condense, review-application, analyze-opportunity, identify-form, check-eligibility, budget-support, report-assist, classify-document – każde z własnym promptem i schematem (structured outputs przez `client.beta.messages.parse`).
- Model `claude-opus-5-5` (zmiana: `IMPACTBRIDGE_MODEL`), z włączonym serwerowym fallbackiem przy odmowie (`fallbacks: "default"`).
- Walidacja wyjścia: cytaty tylko z przekazanych fragmentów, liczby spoza danych oznaczane do weryfikacji, kontrola limitu znaków, obsługa odmowy/limitów/błędów dostawcy.
- Logi: tylko nazwa zadania, czas i status – bez treści wniosków.
- `npm start` buduje frontend i serwuje go z tego samego procesu; w `npm run dev` Vite przekazuje `/api` do portu 8787.
