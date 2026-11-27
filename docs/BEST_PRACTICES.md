# Dobre praktyki z poradników – jak wykorzystuje je ImpactBridge

Źródła (dokumenty przekazane przez zespół):

| Skrót | Dokument | Wydawca | Co z niego wzięliśmy |
|---|---|---|---|
| Podręcznik PROO 1a 2027 | Podręcznik Wnioskodawcy PROO, Priorytet 1a, edycja 2027 | NIW-CRSO | Logika wniosku, diagnoza (3 źródła wiedzy), działania, rezultaty i wskaźniki, zasoby, zarządzanie i ryzyko, budżet, wkład niefinansowy, VAT, oświadczenia |
| Webinarium NOWEFIO 2027 | „Jak przygotować dobry wniosek i uniknąć najczęstszych błędów?” | NIW-CRSO | Kryteria zasadności kosztów, wydatki majątkowe, kompletność przed wysłaniem, konsultacje |
| Poradnik finansowy (Żyrardów) | Praktyczny poradnik dla interesariuszy procesu rewitalizacji Miasta Żyrardowa | Miasto Żyrardów | Rzetelny budżet i montaż finansowy, ostrożne wskaźniki, typowe błędy aplikacyjne, partycypacja mieszkańców |
| Erasmus+ Programme Guide 2027 | Kryteria oceny „Small-scale Partnerships” | Komisja Europejska | Realistyczne cele, inkluzywność, fazy planu pracy, wpływ, ewaluacja i upowszechnianie |

Treści są **parafrazami ogólnych zasad**, nie danymi naborów. Konkretne kwoty, terminy i uprawnienia z tych
programów nie zostały wpisane do bazy naborów – nabory w demo pozostają fikcyjne.

## Gdzie praktyki działają w aplikacji

* `src/data/bestPractices.ts` – 37 praktyk, każda z sekcją wniosku i odnośnikiem „źródło, strona”.
* `src/lib/practices.ts` – 27 praktyk sprawdzanych automatycznie (heurystyki tekstowe).
* **Propozycje odpowiedzi** (`demoProvider.draftAnswer`) mają strukturę zgodną z praktykami, np.:
  diagnoza z trzema rodzajami źródeł; działania z potrzebą, metodą i rolą; wskaźnik na każde działanie z wartością
  bazową, docelową i źródłem danych oraz jeden wskaźnik jakościowy; role zamiast nazwisk; ryzyka z prawdopodobieństwem,
  zapobieganiem i reakcją; budżet z uzasadnieniem stawek, VAT, wyceną wkładu niefinansowego i źródłem kosztów niekwalifikowanych;
  trwałość z ewaluacją, upowszechnianiem i informacją o źródle finansowania.
* **„Sprawdź wymagania” / „Wskaż braki”** – wynik każdej praktyki z podanym źródłem.
* **Kontrola jakości** – osobna pozycja „Czy wniosek stosuje dobre praktyki z poradników?” oraz lista kontrolna
  przed złożeniem (praktyki procesowe, zapisywane z wnioskiem).
* **Asystent AI → Baza dobrych praktyk** – przeglądarka z filtrem po źródle.

## Ograniczenia

Sprawdzanie opiera się na słowach kluczowych. Etykiety pól w szablonie (np. „Ewaluacja:”) mogą sprawić, że praktyka
wygląda na spełnioną, choć pole zawiera jeszcze znacznik `[UZUPEŁNIJ]` – takie pola są jednak zawsze osobno oznaczane jako
„Wymaga uzupełnienia”. Przy podłączeniu modelu LLM praktyki z tego pliku powinny trafić do promptu systemowego wraz ze źródłami.
