# ImpactBridge

**Dobre inicjatywy nie powinny przegrywać z papierologią.**

ImpactBridge to MVP aplikacji, która pomaga małym NGO, grupom nieformalnym i inicjatywom oddolnym w Polsce:
znaleźć pasujące nabory, zrozumieć wymogi formalne i przygotować mocniejszy wniosek grantowy z pomocą asystenta.

> ⚠️ **Wersja demonstracyjna.** Wszystkie nabory i grantodawcy są fikcyjni („DANE DEMONSTRACYJNE – NIE JEST TO AKTUALNY NABÓR”).
> Asystent działa na przejrzystych szablonach – **nie jest połączony z modelem AI**. Dane zapisują się tylko w przeglądarce (localStorage).

## Uruchomienie

```bash
npm install
```

```bash
npm run dev
```

Inne polecenia: `npm run build` (build produkcyjny do `dist/`, działa jako statyczna strona), `npm test` (testy logiki), `npm run typecheck`.

## Scenariusz na prezentację (ok. 5 min)

Czworo sąsiadów chce zamienić nieużywany kiosk w darmową pracownię rowerową dla dzieci (potrzebują ok. 35 000 zł, są grupą nieformalną).

1. **Ekran powitalny** → „Zacznij od pustego profilu” i w każdym kroku „Wstaw przykładowe dane (demo)” – albo „Uruchom scenariusz demo” (gotowy profil).
2. **Profil organizacji** – 4 kroki + podsumowanie, wskaźnik kompletności.
3. **Znajdź finansowanie** – lista z wynikiem trafności i *osobną* oceną wymogów formalnych. Warto pokazać:
   - *Aktywne Dzieciństwo* – wysoka trafność, ale grupa nieformalna potrzebuje partnera,
   - *Sąsiedzka Przestrzeń* – grupa może aplikować samodzielnie (nabór planowany),
   - *Lokalne Iskry* – kwota 35 000 zł przekracza maksimum, a projekt jest za długi,
   - *Zielona Mobilność* – trafny temat (rower!), ale grupy nieformalne nie mogą aplikować → „wysoki wynik ≠ kwalifikowalność”.
   - Zaznacz 2–3 nabory → „Porównaj”.
4. **Szczegóły naboru** → „Przygotuj wniosek”.
5. **Asystent wniosku** – „Uzupełnij z profilu”, „Przygotuj propozycję odpowiedzi”, edycja tekstu, „Wskaż braki”, „Sprawdź wymagania”; przycisk „Propozycje dla pustych sekcji” wypełnia cały szkic; zakładka „Załączniki”.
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
| Asystent wniosku (12 sekcji, 4 akcje, etykiety źródeł, potwierdzanie propozycji) | `src/pages/Workspace.tsx`, `src/lib/ai/` |
| Kontrola jakości | `src/pages/Review.tsx`, `src/lib/application.ts` |
| Zapisane wnioski i eksport | `src/pages/Applications.tsx` |
| Kontekst prawny: ścieżki ustawowe (inicjatywa lokalna, mały grant, inicjatywa własna), sfery pożytku publicznego, eksport w układzie urzędowej oferty | `src/data/legal.ts`, `src/lib/legal.ts`, `src/lib/offerTemplate.ts`, [`docs/LEGAL_CONTEXT.md`](docs/LEGAL_CONTEXT.md) |
| Wzorce z 5 dofinansowanych wniosków – szkielety odpowiedzi „Wstaw szkielet”, poprawione szablony, sprawdzenia | `src/data/bestPractices.ts` (`pat-*`), `src/components/PatternBox.tsx`, [`docs/FUNDED_EXAMPLES.md`](docs/FUNDED_EXAMPLES.md) |
| Baza dobrych praktyk z poradników (PROO, NOWEFIO, Erasmus+, poradnik finansowy) – szablony, sprawdzanie, lista kontrolna | `src/data/bestPractices.ts`, `src/lib/practices.ts`, [`docs/BEST_PRACTICES.md`](docs/BEST_PRACTICES.md) |

Stos: React 18, TypeScript, Vite, Tailwind CSS, komponenty w stylu shadcn/ui, ikony Lucide, Vitest.

Szczegóły architektury, zasady bezpieczeństwa asystenta i plan integracji (Supabase, LLM, baza naborów): [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
