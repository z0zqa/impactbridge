# Scenariusz prezentacji MVP (ok. 7 min)

Uruchomienie: `npm start` (build + serwer na porcie 8787). Za proxy: `NODE_USE_ENV_PROXY=1`.
Wyszukiwarka: `BRAVE_SEARCH_API_KEY`; model AI (opcjonalnie): `ANTHROPIC_API_KEY`; diagnostyka: `ADMIN_TOKEN` → `/#/admin`.

## Ścieżka A – własna organizacja (prawdziwe dane)
1. Ekran powitalny → **Utwórz profil** → 4 kroki (forma: grupa nieformalna, Wrocław, dolnośląskie; projekt: pracownia rowerowa, 35 000 zł).
2. **Znajdź finansowanie** → opis potrzeby → **Szukaj rzeczywistych naborów** (ok. 40–60 s; źródła: API Komisji Europejskiej, NIW-CRSO, wyszukiwarka).
   - Pokaż „Jak zrozumieliśmy Twoją potrzebę” i zapytania wyszukiwania (lokalne: miasto, inicjatywa lokalna, Działaj Lokalnie).
   - Jeśli nic nie pasuje – to celowe: uczciwy pusty stan z wyjaśnieniem i następnymi krokami (inicjatywa lokalna art. 19b, patron).
   - Rozwiń **Brak dopasowania** – np. NOWEFIO P2–4: grupa nieformalna nieuprawniona, minimum 100 000 zł; programy KE: wymagany podmiot z numerem PIC.
3. Otwórz nabór → warunki **Spełniony / Niespełniony / Niepotwierdzony**, termin, kwota, **Otwórz oficjalne źródło**, dowody z regulaminu, historia wersji.
4. **Baza wiedzy** / „Programy opisane w bazie wiedzy” → *Mały grant (art. 19a)* → **Przygotuj wniosek** (ostrzeżenie o niespełnionych wymogach – świadoma decyzja).
5. Wniosek: formularz potwierdzony, pola z profilu, pytania o brakujące informacje, edycja pola, **Zapytaj asystenta**, limity znaków; pole z brakami nie może być zatwierdzone.
6. Odśwież stronę – treść zostaje (zapis na urządzeniu).
7. **Sprawdź jakość wniosku** → „Najpoważniejsze problemy” (ryzyko formalne na 1. miejscu), recenzja A–I, spójność liczb.
8. **Budżet** (pozycje, sumy, przyznana niższa kwota → scenariusze, zmiana dopiero po zatwierdzeniu) → **Eksportuj**.
9. Opcjonalnie: **Wgraj wzór formularza** (Word/PDF) → podgląd pól → szablon → „Wypełnij szablon”.

## Ścieżka B – przykładowy projekt (jedno kliknięcie)
Ustawienia lub ekran powitalny → **Wypróbuj na przykładowym projekcie**: Sąsiedzka Pracownia Rowerowa (4 założycieli, 6 wolontariuszy, dzieci 8–14 lat, ok. 35 000 zł).
Dane przykładu są w osobnym magazynie – nie nadpisują profilu ani wniosków użytkownika; fikcyjne nabory widać tylko w przykładzie (oznaczone „Przykładowy nabór (fikcyjny)”), nigdy w wynikach wyszukiwania na żywo. Powrót: **Wróć do swojego konta**.

## Uczciwość wobec widowni
- Bez klucza AI: propozycje powstają z profilu i szablonów (nie są przedstawiane jako AI); asystent pokazuje ocenę warunków (reguły) i fragmenty dokumentów, a nie zmyśloną odpowiedź.
- Wynik „Dopasowanie do projektu” to nie szansa na dofinansowanie.
