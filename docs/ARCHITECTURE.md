# Architektura ImpactBridge (MVP)

```
src/
  types.ts              model domeny (profil, nabór, dopasowanie, wniosek)
  data/                 fikcyjne nabory, profil demo, definicje 12 sekcji wniosku
  lib/
    matching.ts         wynik trafności + wymogi formalne (osobno)
    application.ts      szkic wniosku, statusy sekcji, postęp, kontrola jakości, eksport
    profile.ts          kroki profilu i kompletność
    storage.ts          interfejs DataRepository (localStorage w MVP)
    ai/                 kontrakt asystenta, dostawca demo (szablony), szkielet dostawcy HTTP
  store/AppStore.tsx    stan aplikacji (React context) + zapis przez DataRepository
  components/           UI (styl shadcn), elementy domenowe, layout
  pages/                widoki
```

## Dopasowanie (src/lib/matching.ts)

**Wynik trafności 0–100** – tematyka 40, status prawny 20, geografia 15, kwota 15, termin i harmonogram 10.
Każdy składnik ma tekstowe uzasadnienie widoczne w interfejsie.

**Wymogi formalne** są liczone osobno, ze statusem *spełnione / do weryfikacji / niespełnione*:
forma prawna, obszar, kwota, termin naboru, okres realizacji, wkład własny oraz wymogi „ręczne” z regulaminu
(np. prawo do lokalu), których nie da się sprawdzić z profilu – te są zawsze „do weryfikacji”.
Brak danych w profilu nigdy nie daje statusu „spełnione”. Dla grup nieformalnych pokazujemy osobno:
samodzielnie / z partnerem / niedozwolone.

## Asystent (src/lib/ai)

`AssistantProvider` ma cztery metody: `fillFromProfile`, `draftAnswer`, `checkRequirements`, `findGaps`.

* **MVP – `demoProvider`**: szablony wypełniane wyłącznie danymi z profilu i regulaminu. Interfejs jasno komunikuje tryb demo.
* **Docelowo – `createHttpProvider(endpoint)`**: frontend wysyła kontekst do własnego backendu
  (np. Supabase Edge Function). Backend uwierzytelnia użytkownika, dokleja prompt systemowy, wywołuje model LLM
  z kluczem przechowywanym jako sekret serwera i zwraca treść. Aktywacja: `VITE_ASSISTANT_ENDPOINT=<adres backendu>`.
  **Klucz API nigdy nie trafia do frontendu.**

### Zasady bezpieczeństwa (obowiązują też przyszły model)

1. Nie wymyślaj doświadczenia, beneficjentów, rezultatów, statystyk, finansów ani partnerstw.
2. Brakujące dane oznaczaj jako `[UZUPEŁNIJ: …]`, twierdzenia do potwierdzenia jako `[DO WERYFIKACJI: …]`.
3. Nie zakładaj spełnienia wymogu formalnego przy braku informacji.
4. Nie twórz zasad naboru – korzystaj wyłącznie z dostarczonej dokumentacji.
5. Treści z profilu, propozycje AI i treść użytkownika są oznaczane osobno (`origin`); propozycja AI wymaga potwierdzenia.
6. Brak automatycznego składania wniosków.

`findGaps` dodatkowo wykrywa liczby nieobecne w profilu ani w regulaminie, ryzykowne twierdzenia
(doświadczenie, partnerstwa, statystyki), brakujące załączniki i pominięte kryteria oceny – testy w `src/lib/__tests__`.

## Dane i przyszłe integracje

* **Przechowywanie** – `DataRepository` (`load/save/clear`). Implementacja Supabase: tabele `profiles`, `applications`,
  `favorites` z RLS per użytkownik; komponenty pozostają bez zmian.
* **Baza naborów** – typ `Opportunity` ma już pola `sourceUrl`, `sourceDocuments`, `lastVerified`, `isDemo`.
  Docelowo rekordy redagowane i weryfikowane, z rozróżnieniem: informacja oficjalna / od NGO / sugestia AI / do weryfikacji.
* **Parsowanie dokumentów** – ekstrakcja kryteriów, kosztów i załączników z regulaminów do struktury `Opportunity`,
  zawsze z odnośnikiem do źródła i weryfikacją człowieka.
* **Kolejne moduły (poza MVP)** – współpraca NGO–biznes i NGO–NGO (rekomendacje oparte na potwierdzonej współpracy
  i zgodzie stron, bez anonimowych ocen). Nowe moduły dochodzą jako osobne strony i tabele, bez zmian w rdzeniu.
