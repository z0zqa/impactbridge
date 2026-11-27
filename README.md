# ImpactBridge

**Dobre inicjatywy nie powinny przegrywać z papierologią.**

ImpactBridge to MVP aplikacji, która pomaga małym NGO, grupom nieformalnym i inicjatywom oddolnym w Polsce:
znaleźć pasujące nabory, zrozumieć wymogi formalne i przygotować mocniejszy wniosek grantowy z pomocą asystenta.

> Dane użytkownika (profil, wnioski) zapisują się na urządzeniu (w przeglądarce); synchronizacji między urządzeniami jeszcze nie ma.
> Programy z **bazy wiedzy** (PROO, NOWEFIO, Erasmus+ KA210, EKS, art. 19a) pochodzą z dokumentów źródłowych – każdy fakt ma cytat i stronę.
> **Przykładowy projekt** (sąsiedzka pracownia rowerowa, fikcyjne nabory) jest opcjonalny („Wypróbuj na przykładowym projekcie”) i działa w osobnym magazynie danych – nigdy nie miesza się z kontem użytkownika ani z prawdziwymi wynikami.

## Wersja 4.0 – najważniejsze

- **Nawigacja:** Dashboard · Profil organizacji · Znajdź finansowanie · Asystent grantowy · Moje wnioski · Baza wiedzy · Ustawienia.
- **Znajdź finansowanie** – prawdziwe nabory z oficjalnych źródeł (API Funding & Tenders KE, NIW-CRSO, wyszukiwarka Brave przez serwer), statusy Otwarty / Zapowiedziany / Zamknięty / Anulowany / Niezweryfikowany. Dopasowanie ma **bramki obowiązkowe** (status prawny, lokalizacja, typ projektu, skala kwoty, konsorcjum, partnerstwo, termin, wkład) w stanach Spełniony / Niespełniony / Niepotwierdzony i cztery wymiary (formalny, tematyczny, finansowy, operacyjny). Wynik to „Dopasowanie do projektu”, nigdy „szansa na dofinansowanie”. Kwoty w EUR przeliczane po średnim kursie NBP (źródło i data przy kwocie). Budżet programu ≠ kwota na projekt.
- **Asystent grantowy** – zna profil, wybrany nabór, fragmenty regulaminu, pole wniosku i bazę wiedzy; odpowiedzi ze „Źródła i podstawa odpowiedzi”. Bez potwierdzenia: „Nie znaleziono potwierdzenia tej informacji w dostępnych źródłach.” Gdy model AI jest niedostępny, pokazuje krótką informację i fragmenty oficjalnych dokumentów.
- **Wnioski** – naturalne pytania o brakujące dane (z odpowiedzią zapisywaną w profilu), „Zapytaj asystenta” przy każdym polu, kontrola spójności (liczby uczestników, czas trwania), pole z brakami nie może zostać zatwierdzone i nie liczy się do postępu.
- **Dashboard** – gotowość organizacji, „Co warto zrobić teraz” (terminy wg preferencji przypomnień, niepotwierdzone warunki, partner, braki w profilu, błędy budżetu, załączniki, formularz), najlepiej dopasowane nabory.
- **Bez komunikatów technicznych** dla użytkownika. Szczegóły (dostawcy, zmienne, błędy, dziennik) – w panelu administratora `/#/admin`, chronionym tokenem `ADMIN_TOKEN`.

## Aktualne granty (na żywo)

Szczegóły wyszukiwania, weryfikacji i wymagań API: [`docs/LIVE_SEARCH.md`](docs/LIVE_SEARCH.md), konfiguracja: `.env.example`.

## Uruchomienie

```bash
npm install
```

```bash
npm run dev
```

Inne polecenia: `npm run build` (build produkcyjny do `dist/`, działa jako statyczna strona), `npm test` (testy logiki i akceptacyjne), `npm run typecheck`, `npm run server` (serwer AI, port 8787), `npm start` (build + serwer), `npm run build:knowledge` (przebudowa indeksu bazy wiedzy).

## Scenariusz na prezentację (ok. 5 min)

Czworo sąsiadów chce zamienić nieużywany kiosk w darmową pracownię rowerową dla dzieci (potrzebują ok. 35 000 zł, są grupą nieformalną).

1. **Ekran powitalny** → „Wypróbuj na przykładowym projekcie” (osobna przestrzeń z gotowym profilem i fikcyjnymi naborami) – albo „Utwórz profil” dla własnej organizacji.
2. **Profil organizacji** – 4 kroki + podsumowanie, wskaźnik kompletności.
3. **Przykładowe nabory** (`/#/przyklady/nabory`, tylko w przykładowym projekcie) – lista z dopasowaniem do projektu i *osobną* oceną wymogów formalnych. Warto pokazać:
   - *Aktywne Dzieciństwo* – wysoka trafność, ale grupa nieformalna potrzebuje partnera,
   - *Sąsiedzka Przestrzeń* – grupa może aplikować samodzielnie (nabór planowany),
   - *Lokalne Iskry* – kwota 35 000 zł przekracza maksimum, a projekt jest za długi,
   - *Zielona Mobilność* – trafny temat (rower!), ale grupy nieformalne nie mogą aplikować → „wysoki wynik ≠ kwalifikowalność”.
   - Zaznacz 2–3 nabory → „Porównaj”.
4. **Szczegóły naboru** → „Przygotuj wniosek”.
5. **Wniosek** – zakładka *Formularz* pokazuje pola formularza naboru i listę brakujących informacji. W zakładce *Baza treści projektu*: „Uzupełnij z profilu”, „Przygotuj propozycję odpowiedzi”, „Wskaż braki”, „Sprawdź wymagania”, „Propozycje dla pustych bloków w formularzu”, pozycje budżetu. Wróć do *Formularza* – pola są złożone automatycznie, z limitami i przyciskiem „Kopiuj”. W panelu formularza rozwiń „Użyj innego szablonu” i wybierz „Uproszczona oferta (art. 19a)” – ten sam projekt w innym układzie, z regułą 90 dni, oznaczony jako szablon alternatywny. Braki zbiera panel „Brakujące informacje” → „Odpowiedz na brakujące pytania”; zatwierdzaj pola przyciskiem „Zatwierdź pole”.
6. Rozwiń „Dobre praktyki z poradników” przy sekcji – każda wskazówka ma źródło i stronę.
7. **Sprawdź jakość wniosku** – kompletne / wymaga poprawy / brak informacji / wymaga weryfikacji, z wyjaśnieniem i propozycją poprawek.
8. **Moje wnioski** – postęp, termin, eksport (.doc / .txt / .json), usuwanie. Odśwież stronę – wszystko zostaje.

Reset danych: *Ustawienia → Usuń wszystkie dane*.

## Co jest w MVP

| Moduł | Gdzie |
|---|---|
| Dashboard (kompletność profilu, dopasowania, terminy, ostatnio przeglądane, szkice, ścieżka) | `src/pages/Dashboard.tsx` |
| Profil organizacji – wieloetapowy formularz, zapis w localStorage | `src/pages/Profile.tsx`, `src/lib/profile.ts` |
| Wyszukiwarka + filtry + porównywarka | `src/pages/Discover.tsx` |
| Przejrzyste dopasowanie i wymogi formalne | `src/lib/matching.ts` |
| Szczegóły naboru, ulubione | `src/pages/OpportunityDetail.tsx` |
| Wniosek = formularz naboru (10 szablonów: ogólny, online, mały grant, mikrodotacja gminna, oferta 19a, wzór 2018, EFS+, UE Part B, EKS, Erasmus+ KA210 z wariantem sektora) + korekta oferty, sprawozdania (pełne i uproszczone) i opisy faktur, składany z wspólnej bazy treści; limity znaków, tabele budżetu, reguły, „Kopiuj” pole po polu | `src/pages/Workspace.tsx`, `src/forms/`, [`docs/FORMS.md`](docs/FORMS.md) |
| Baza treści projektu (23 bloki + budżet strukturalny z kategoriami, flagą sprzętu i wydatkami faktycznymi) z asystentem (4 akcje, etykiety źródeł, potwierdzanie propozycji) | `src/components/workspace/ContentBase.tsx`, `src/lib/ai/` |
| Kontrola jakości | `src/pages/Review.tsx`, `src/lib/application.ts` |
| Zapisane wnioski i eksport | `src/pages/Applications.tsx` |
| Kontekst prawny: ścieżki ustawowe (inicjatywa lokalna, mały grant, inicjatywa własna), sfery pożytku publicznego | `src/data/legal.ts`, `src/lib/legal.ts`, [`docs/LEGAL_CONTEXT.md`](docs/LEGAL_CONTEXT.md) |
| Baza wiedzy (32 dokumenty, 14 kategorii, poziomy wiarygodności, wyszukiwanie ze stronami, panel `#/wiedza`), rekordy programów, dopasowanie formularzy, braki i bank odpowiedzi, recenzja A–H, walidacja budżetu i korekta kwoty, sprawozdania plan/wykonanie, opisy faktur z potwierdzeniami, załączniki, serwer AI | [`docs/KNOWLEDGE.md`](docs/KNOWLEDGE.md) |
| Wzorce z 5 dofinansowanych wniosków – szkielety odpowiedzi „Wstaw szkielet”, poprawione szablony, sprawdzenia | `src/data/bestPractices.ts` (`pat-*`), `src/components/PatternBox.tsx`, [`docs/FUNDED_EXAMPLES.md`](docs/FUNDED_EXAMPLES.md) |
| Baza dobrych praktyk z poradników (PROO, NOWEFIO, Erasmus+, poradnik finansowy) – szablony, sprawdzanie, lista kontrolna | `src/data/bestPractices.ts`, `src/lib/practices.ts`, [`docs/BEST_PRACTICES.md`](docs/BEST_PRACTICES.md) |

Stos: React 18, TypeScript, Vite, Tailwind CSS, komponenty w stylu shadcn/ui, ikony Lucide, Vitest.

Szczegóły architektury, zasady bezpieczeństwa asystenta i plan integracji (Supabase, LLM, baza naborów): [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
