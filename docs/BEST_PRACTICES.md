# Dobre praktyki z poradników – jak wykorzystuje je ImpactBridge

Źródła (dokumenty przekazane przez zespół):

| Skrót | Dokument | Wydawca | Co z niego wzięliśmy |
|---|---|---|---|
| Podręcznik PROO 1a 2027 | Podręcznik Wnioskodawcy PROO, Priorytet 1a, edycja 2027 | NIW-CRSO | Logika wniosku, diagnoza (3 źródła wiedzy), działania, rezultaty i wskaźniki, zasoby, zarządzanie i ryzyko, budżet, wkład niefinansowy, VAT, oświadczenia |
| Webinarium NOWEFIO 2027 | „Jak przygotować dobry wniosek i uniknąć najczęstszych błędów?” | NIW-CRSO | Kryteria zasadności kosztów, wydatki majątkowe, kompletność przed wysłaniem, konsultacje |
| Poradnik finansowy (Żyrardów) | Praktyczny poradnik dla interesariuszy procesu rewitalizacji Miasta Żyrardowa | Miasto Żyrardów | Rzetelny budżet i montaż finansowy, ostrożne wskaźniki, typowe błędy aplikacyjne, partycypacja mieszkańców |
| Uzasadnienia ocen NOWEFIO 2026 | Decyzja nr 1 Dyrektora NIW-CRSO (lista rezerwowa NOWEFIO 2026), zał. 2 – uzasadnienia 13 ocen | NIW-CRSO | Co eksperci doceniają i za co obniżają ocenę – krótkie cytaty przy praktykach |
| Erasmus+ Programme Guide 2027 | Kryteria oceny „Small-scale Partnerships” | Komisja Europejska | Realistyczne cele, inkluzywność, fazy planu pracy, wpływ, ewaluacja i upowszechnianie |

Treści są **parafrazami ogólnych zasad**, nie danymi naborów. Konkretne kwoty, terminy i uprawnienia z tych
programów nie zostały wpisane do bazy naborów – nabory w demo pozostają fikcyjne.

## Gdzie praktyki działają w aplikacji

* `src/data/bestPractices.ts` – 54 praktyki (w tym 13 z uzasadnień ocen), każda z sekcją wniosku i odnośnikiem „źródło, strona”.
* `src/lib/practices.ts` – 37 praktyk sprawdzanych automatycznie (heurystyki tekstowe).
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

## Wnioski z uzasadnień ocen eksperckich (NOWEFIO 2026)

Decyzja zawiera uzasadnienia 13 dofinansowanych ofert. Mimo że oferty dostały wysokie oceny, uzasadnienia zawierają też
zastrzeżenia i „wskazówki dla przyszłych wniosków”. To najcenniejsza część, bo pokazuje, czego eksperci faktycznie szukają:

| Uwaga eksperta | Strona | Co zmieniliśmy |
|---|---|---|
| Punkty odjęte za diagnozę bez żadnych danych liczbowych | s. 10 | Nowa praktyka i sprawdzenie „Podaj konkretne dane”; szablon diagnozy prosi o liczby ze źródłem |
| Brak informacji o skali i zakresie własnego badania | s. 4 | Sprawdzenie: jeśli piszesz o rozmowach lub ankietach, podaj liczbę osób |
| Cele szczegółowe ogólne i nieprzypisane do działań | s. 5 | Sprawdzenie liczby celów względem działań |
| W harmonogramie opisy wcześniejszych projektów | s. 5 | Sprawdzenie „W planie działań tylko to, co planujecie” |
| Brak wskaźników jakościowych | s. 11 | Cytat dołączony do istniejącej praktyki o wskaźniku jakościowym |
| Opis zmiany społecznej zbyt wąski – ma pokazać co, dlaczego i jakie skutki | s. 14 | Szablon rezultatów: „Dlaczego dzięki projektowi” i „Skutki”; nowe sprawdzenie |
| Ocena rezultatów nie tylko ankietami | s. 13 | Szablony ewaluacji łączą ankiety z rozmowami lub testami; nowe sprawdzenie |
| Uzupełnić skalę zespołu i doświadczenie kluczowych osób | s. 4 | Szablon zespołu prosi o kilka zdań o koordynatorze; nowe sprawdzenie |
| Wkład wolontariuszy w budżecie, gdy regulamin go nie wymaga | s. 4 | Szablon budżetu dodaje wycenę wkładu tylko, gdy nabór go wymaga lub punktuje |
| Stawki zbyt niskie budzą obawę o kwalifikacje kadry | s. 13 | Praktyka „Stawki ani zawyżone, ani zaniżone” |
| Forma działań nieadekwatna do odbiorców | s. 13 | Praktyka „Forma działań dopasowana do odbiorców” |
| Pozytywne wzorce: głos uczestników w diagnozie, ryzyko przy każdym działaniu, krótki staż organizacji zrównoważony doświadczeniem członków | s. 5, 7, 9, 12, 13 | Cytaty „plus” przy istniejących praktykach |

Cytujemy krótkie fragmenty i strony dokumentu, bez nazw organizacji. Gdy praktyka nie jest spełniona, „Sprawdź wymagania”,
„Wskaż braki” i kontrola jakości pokazują cytat z uzasadnienia jako przykład, jak tę kwestię ocenił ekspert.
