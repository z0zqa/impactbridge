# Wzorce z dofinansowanych wniosków

Pięć wniosków przekazanych przez zespół jako przykłady projektów, które otrzymały finansowanie:

| Skrót w aplikacji | Wniosek | Skala | Przydatność dla małych inicjatyw |
|---|---|---|---|
| Wniosek LGD (PROW) | Wniosek o powierzenie grantu, LGD „Zielony Pierścień” (warsztaty rękodzieła, ok. 5,3 tys. zł) | mikrogrant lokalny | **najwyższa** – formularz i skala najbliższe naszym użytkownikom |
| Wniosek Interreg CE | Interreg CENTRAL EUROPE 2021–2027, adaptacja miast do zmian klimatu | duże konsorcjum | średnia – struktura „wyzwanie → podejście → beneficjenci → polityki” |
| Wniosek Interreg CB | Interreg Central Baltic, mokradła i ochrona Bałtyku | duże konsorcjum | średnia – łańcuch przyczyn, dowody z pilotaży, trwałość |
| Wniosek EU DEAR | Program DEAR KE, regranting dla małych organizacji | duże konsorcjum | średnia – grupy docelowe z potrzebami i liczbami, macierz ryzyk |
| Oferta programu (Estonia) | Oferta programu rozwoju firm AI 2025–2027 (po estońsku) | program instytucji | niska–średnia – lejek uczestników, tabele mierników, koszt rezultatu |

## Zastrzeżenia

* Wniosek LGD to **wydruk próbny z przykładowymi danymi** (np. „Jan Kowalski”, numer 012345678). Część merytoryczna jest
  pełna, ale nie traktujemy go jako dowodu skuteczności konkretnej organizacji.
* Cztery pozostałe to projekty dużych instytucji i konsorcjów. Przenosimy **strukturę**, nie skalę.
* Nawet dofinansowany wniosek miał sekcję zarządzania ryzykiem napisaną ogólnikami – to nauka „czego nie kopiować”
  (praktyka „Konkret zamiast ogólników”).
* Nie kopiujemy treści ani danych osobowych. W aplikacji są wyłącznie **szkielety** odpowiedzi z polami do uzupełnienia.

## Co trafiło do aplikacji

15 praktyk z identyfikatorem `pat-*` w `src/data/bestPractices.ts`, z czego 11 sprawdzanych automatycznie i 13 ze szkieletem:

| Wzorzec | Źródło | Zmiana w szablonie asystenta |
|---|---|---|
| Problem → przyczyny → skutki | Interreg CB C.2.1, DEAR 2.1.1 | Diagnoza ma pole „Dlaczego problem się utrzymuje” i „Skutki” |
| Grupa docelowa: liczba, potrzeba, zaangażowanie | Interreg CB C.2.4, DEAR | Pole „Potrzeby i bariery odbiorców” |
| Rekrutacja z kryteriami przy nadmiarze chętnych | LGD IV.3 | Zdanie o kryterium wyboru |
| Działanie jak plan zajęć (grupy, dni, godziny, prowadzący) | LGD IV.3 | Nagłówek i pola działań |
| Osobno wskaźniki produktu i rezultatu | LGD IV.4, Tehnopol | Wskaźniki podzielone na produkt i rezultat |
| Wpływ na uczestników, organizację i społeczność | DEAR 2.1.4 | Pole o wpływie na inicjatywę i społeczność |
| Dorobek z datami i liczbą uczestników | LGD III.9 | Pole „Dorobek z datami i liczbą uczestników” |
| Ryzyka przypisane do działań, z wagą skutków | DEAR 2.1.4 | Ryzyka: „dotyczy”, prawdopodobieństwo, waga, zapobieganie, reakcja |
| Trwałość: misja, zasoby, koszty utrzymania | Interreg CB C.8.2 | Pole „koszty utrzymania pokryjemy z” |
| Pozycja budżetu: jednostka × ilość × cena + źródło ceny | LGD VI | Każda pozycja budżetu w tym formacie |
| Kryteria wyboru jedno po drugim, z dowodem | LGD IV.2 | Szkielet do wstawienia |
| Podejście oparte na tym, co już zadziałało; realny lejek; koszt na rezultat | Interreg CB, Tehnopol | Wskazówki i szkielety |

W edytorze wniosku przy każdej sekcji (rozwijana lista „Dobre praktyki z poradników”) jest przycisk **„Wstaw szkielet”**:
wstawia strukturę z dofinansowanego wniosku, zamieniając pola na znaczniki `[UZUPEŁNIJ: …]`, więc sekcja nie zostanie
uznana za gotową, dopóki użytkownik nie wpisze prawdziwych informacji.
