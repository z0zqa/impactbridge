# Architektura ImpactBridge

ImpactBridge to aplikacja React (Vite, TypeScript, Tailwind) z lekkim serwerem Node.js (`node:http`, wbudowany `node:sqlite`). Dwa moduły: **finansowanie grantowe** (profil → nabory → warunki → wniosek → ocena) i **ImpactBridge Network** (współpraca NGO–firmy–NGO).

```
przeglądarka (React)                         serwer Node.js (port 8787)
───────────────────                          ─────────────────────────
profil, wnioski, baza treści  ── localStorage
dopasowanie (src/lib/…/matching.ts)
wyszukiwarka, szczegóły naboru  ───────────▶ /api/grants/*   wyszukiwanie na żywo, weryfikacja, wersje (SQLite)
asystent grantowy               ───────────▶ /api/assistant  model AI albo fragmenty dokumentów
propozycje pól, analiza         ───────────▶ /api/ai/<zadanie>  Claude (klucz tylko na serwerze)
import wzoru formularza         ───────────▶ /api/forms/parse  DOCX/ODT/DOC/PDF → struktura pól
weryfikacja w rejestrach        ───────────▶ /api/registry/verify  wykaz VAT, KRS, wykaz OPP
moduł Network                   ───────────▶ /api/network/*  konta, ogłoszenia, zaproszenia, wiadomości (SQLite)
                                             /api/admin/diagnostics  tylko z ADMIN_TOKEN
```

## Struktura katalogów

```
src/
  types.ts                 model domeny (profil, nabór, dopasowanie, wniosek, budżet)
  data/                    przykładowe projekty (rowerowy, Zielony Zakątek), fikcyjne nabory, sekcje wniosku
  forms/                   szablony formularzy i składanie pól z bazy treści
  knowledge/               rekordy programów z bazy wiedzy, wyszukiwanie BM25, dopasowanie formularzy
  lib/
    matching.ts            dopasowanie naborów z bazy wiedzy i przykładowych (wynik + wymogi formalne osobno)
    live/                  klient API naborów na żywo, adapter, dopasowanie z bramkami obowiązkowymi
    application.ts         szkic wniosku, statusy pól, postęp, eksport
    review.ts, budget.ts   ocena jakości (wymiary A–I), logika budżetu i scenariusze przyznanej kwoty
    projectCheck.ts        kontekst projektu dla asystenta, sprawdzenia regułowe (bez AI)
    ai/                    klient serwera AI (server.ts) i dostawca szablonów (demoProvider.ts)
    network/               klient API Network, typy, słownik wspólny z serwerem (vocab.json)
    storage.ts             repozytoria danych: konto użytkownika i osobny magazyn przykładowego projektu
  store/                   AppStore (moduł grantowy), NetworkStore (konta Network)
  components/, pages/      interfejs (karty szklane, tokeny kolorów w index.css)
server/
  index.mjs                serwer HTTP, zadania AI, diagnostyka, rozgrzewka źródeł po starcie
  tasks.mjs                definicje zadań AI (schematy, instrukcje, walidacja)
  live/                    odkrywanie naborów: rejestr źródeł, pobieranie (robots.txt), ekstrakcja z dowodami,
                           statusy, deduplikacja, wersje, agregatory, weryfikacja w rejestrach, asystent
  forms/                   odczyt wgranych wzorów formularzy
  network/                 moduł Network: magazyn SQLite, API, światy demo
scripts/                   build bazy wiedzy, tryb deweloperski (serwer + Vite)
```

## Dopasowanie

* **Nabory z bazy wiedzy i przykładowe** (`src/lib/matching.ts`): wynik trafności 0–100 – tematyka 40, status prawny 20, geografia 15, kwota 15, termin i harmonogram 10, każdy składnik z uzasadnieniem. **Wymogi formalne** liczone osobno (*spełnione / do weryfikacji / niespełnione*): forma prawna, obszar, kwota, termin, okres realizacji, wkład własny i wymogi „ręczne” z regulaminu – te są zawsze „do weryfikacji”. Brak danych w profilu nigdy nie daje statusu „spełnione”.
* **Nabory na żywo** (`src/lib/live/matching.ts`): bramki obowiązkowe (termin, status prawny, lokalizacja, typ projektu, skala kwoty, konsorcjum, partnerstwo, czas, wkład) – niespełniona bramka oznacza „Brak dopasowania” bez liczby; szczegóły w [`LIVE_SEARCH.md`](LIVE_SEARCH.md).

## Asystent i AI

* **Serwer AI** (`server/tasks.mjs`, `/api/ai/<zadanie>`): Claude przez oficjalne SDK, odpowiedzi w ustrukturyzowanym formacie i walidacja (cytaty muszą istnieć w przekazanych fragmentach, liczby spoza danych są zgłaszane). Klucz `ANTHROPIC_API_KEY` jest tylko na serwerze.
* **Bez klucza**: propozycje pól powstają z profilu i szablonów (`src/lib/ai/demoProvider.ts`), a interfejs mówi to wprost; asystent (`/api/assistant`) pokazuje ocenę warunków i fragmenty dokumentów zamiast udawanej odpowiedzi; sprawdzenia projektu (`projectCheck.ts`) działają lokalnie.
* **Kontekst**: profil, wybrane nabory, fragmenty regulaminów i bazy wiedzy oraz kontekst projektu (budżet, działania, rezultaty; dane demo oznaczone jako ilustracyjne).

### Zasady bezpieczeństwa (szablony i model AI)

1. Nie wymyślaj doświadczenia, beneficjentów, rezultatów, statystyk, finansów ani partnerstw.
2. Brakujące dane oznaczaj jako `[UZUPEŁNIJ: …]`, twierdzenia do potwierdzenia jako `[DO WERYFIKACJI: …]`.
3. Nie zakładaj spełnienia wymogu formalnego przy braku informacji.
4. Nie twórz zasad naboru – korzystaj wyłącznie z dostarczonej dokumentacji.
5. Treści z profilu, propozycje AI i treść użytkownika są oznaczane osobno (`origin`); propozycja AI wymaga potwierdzenia.
6. Brak automatycznego składania wniosków.

`findGaps` dodatkowo wykrywa liczby nieobecne w profilu ani w regulaminie, ryzykowne twierdzenia
(doświadczenie, partnerstwa, statystyki), brakujące załączniki i pominięte kryteria oceny – testy w `src/lib/__tests__`.

## Dane

* **Przeglądarka**: profil grantowy, wnioski, baza treści projektu i ustawienia (`localStorage`, interfejs `DataRepository`); przykładowy projekt ma osobny magazyn i nie nadpisuje danych użytkownika.
* **Serwer (SQLite, `data/impactbridge.sqlite`)**: nabory, źródła z dowodami, wersje i alerty zmian, dziennik weryfikacji, pamięć podręczna stron, historia wyszukiwań i zapisane nabory (po identyfikatorze urządzenia) oraz tabele modułu Network (`net_*`).
* **Klucze API** wyłącznie w zmiennych środowiskowych serwera.

## ImpactBridge Network (współpraca NGO–firmy–NGO)

```
server/network/
  store.mjs      tabele net_accounts, net_listings, net_connections, net_messages (ten sam plik SQLite), walidacja, dopasowanie
  routes.mjs     API /api/network/* – działanie „jako” konto (nagłówek X-Network-Account), właściciel = ciasteczko urządzenia
  demo.mjs       fikcyjne światy demo per urządzenie: „Pracownia Rowerowa” i „Zielony Zakątek” (EcoGarden Solutions)
src/
  store/NetworkStore.tsx     konta urządzenia, aktywne konto, licznik nieprzeczytanych
  lib/network/               klient API, typy, słownik (vocab.json – wspólny z serwerem)
  pages/network/             start/rejestracja, pulpity NGO i firmy, odkrywanie, ogłoszenia, zaproszenia, wiadomości, profil
  components/network/        karty organizacji i ogłoszeń, akcja współpracy, edytor ogłoszeń, filtry
```

* **Zakres danych**: każde zapytanie jest ograniczone do zakresu aktywnego konta – `real` (prawdziwe konta) albo `demo:<urządzenie>`. Dane demo nigdy nie pojawiają się obok prawdziwych.
* **Zaproszenia**: wymagana wiadomość, statusy oczekuje / zaakceptowane / odrzucone, blokada duplikatów w obu kierunkach, odpowiada tylko adresat.
* **Wiadomości**: tylko między połączonymi kontami; odświeżanie co 8 s (bez czasu rzeczywistego); e-mail kontaktowy widoczny dopiero po akceptacji.
* **Dopasowanie**: proste, wyjaśnialne porównanie wspólnych obszarów, rodzajów wsparcia i regionu (bez „silnika rekomendacji”).
* **Ograniczenie prototypu**: konto bez hasła, przypisane do ciasteczka przeglądarki.

## Scenariusze demonstracyjne

* **Przykładowy projekt** (moduł grantowy) – osobny magazyn danych (`sampleRepository`), konto użytkownika bez zmian. `demoCase`: `rower` (Sąsiedzka Pracownia Rowerowa) albo `zakatek` (Fundacja Zielony Zakątek – profil, bloki treści, budżet 6 pozycji = 15 000 zł, cele ilustracyjne; `src/data/demoZakatek.ts`). Fikcyjne nabory każdego scenariusza: `demoOpportunities(demoCase)`.
* **Wejście** `#/demo/zielony-zakatek` (`src/pages/DemoLauncher.tsx`) – świeży przykładowy projekt i świeży świat demo w Network, potem dashboard fundacji.
* **Asystent** – `src/lib/projectCheck.ts`: kontekst projektu wysyłany do serwera (`context.project`, z flagą `illustrative`) i sprawdzenia regułowe bez AI (spójność budżetu, braki, słabe strony).
* **Wygląd** – tokeny kolorów (CSS variables w `src/index.css`), klasy `ib-glass`, `ib-blob`, gradienty marki; logo w `public/brand/`.
