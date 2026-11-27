# Formularze wniosków – „każdy jest inny”

## Wnioski z analizy przykładowych formularzy

| Formularz | Co go wyróżnia |
|---|---|
| Formularz online fundacji regionalnej (Google Forms, PFES 2025) | ~20 pól, limity 4000/3000/2000/1000 znaków, pytania łączone (cel + działania + miejsce), Agenda 2030, zgody RODO; **nie zapisuje wersji roboczej** |
| Uproszczona oferta art. 19a + instrukcja gminy | maks. 90 dni (daty dzienne), cel jako „pożądany stan”, rezultaty w tabeli, wycena wkładu osobowego/rzeczowego, kosztorys „z dotacji / z innych źródeł”, oświadczenia ze skreśleniami |
| Zaktualizowana kalkulacja kosztów (19a) | sama tabela: rodzaj kosztu · wartość · z dotacji |
| Wniosek EFS+ (SOWA) | wskaźniki z podziałem K/M/ogółem, zadania z datami, budżet w metodach uproszczonych, zasady horyzontalne, uzasadnienie każdego kryterium dostępu |
| EU CERV – Part B | dokument do 45 stron po angielsku, sekcje Relevance / Quality / Impact / Work plan, pakiety prac, rezultaty (maks. 20) |
| Mały grant 3–5 tys. zł („Wolontariat blisko nas”, Makroregion 2) | limity 400–1000 znaków, osobne pola liczbowe (odbiorcy, wolontariusze), maks. 4 rezultaty z limitami na komórkę, budżet brutto w kategoriach programowe/administracyjne/pozostałe, sprzęt ≤ 30%, zakaz zakupów od osób powiązanych |
| EKS – projekty solidarnościowe (ESC30-SOL) | grupy młodych ludzi (także nieformalne), sekcje o grupie, uczeniu się i coachu, **brak kosztorysu – ryczałt miesięczny**, streszczenie po angielsku, oświadczenie o autorstwie treści |
| EKS – projekty wolontariackie (ESC51-VTJ) | wymaga akredytacji (Quality Label); niemal wyłącznie tabele liczbowe (uczestnicy, dni, podróże) – **świadomie bez szablonu**: tu automatyczna narracja nie pomaga |
| Uproszczona oferta 19a (wzór urzędowy, Dz.U. 2018 poz. 2055) | potwierdza strukturę szablonu „Oferta 19a” |
| Mikrodotacja gminna przez operatora (przykładowo wypełniony wniosek 2024) | grupy nieformalne (min. 3 osoby) przez opiekuna-NGO, formuła celu „wzrost … wśród N … w okresie … poprzez …”, maks. 3 cele, rezultaty „Ad 1.” do celów, **kalkulacja kosztu przy każdym działaniu**, godziny pracy społecznej z wyceną |
| Instrukcja wypełnienia oferty (wzór 2018, gmina) | daty dd/mm/rrrr, opis „gdzie / dla kogo / jak” z liczbą zajęć, rezultaty przypisane do działań, koszty administracyjne jako osobna część, kolumna podwykonawstwa, tytuł na wszystkich materiałach |
| Korekta oferty (gmina) | **etap po decyzji**: przy niższej dotacji – skorygowany harmonogram i kosztorys zgodne z przyznaną kwotą |
| Uproszczone sprawozdanie 19a + instrukcja | opis wykonania (cel, miejsce, odbiorcy, wkład osobowy/rzeczowy), rezultaty z weryfikacją, wydatki „umowa / faktycznie” z podziałem na dotację i inne źródła; kryteria kompletności i prawidłowości |
| Erasmus+ KA210-SCH i KA210-YOU (małe partnerstwa) | **ten sam formularz w różnych sektorach** (szkoły, młodzież, dorośli, VET, sport); partner zagraniczny obowiązkowy; ryczałt rozdzielany na działania z opisem treści, grupy, związku z celami, rezultatów i uzasadnieniem kwoty; streszczenie po angielsku |
| Przykładowy opis faktury (gmina) | **etap realizacji**: każdy dokument opisany – umowa, zadanie, przeznaczenie, podział finansowania (dotacja / środki własne / poza zadaniem), VAT, podpisy merytoryczny i rachunkowy, data zapłaty |
| Sprawozdanie i uproszczone sprawozdanie (wzory .docx) | potwierdzają strukturę szablonów sprawozdań |
| Sprawozdanie z wykonania zadania (art. 18 ust. 4) + instrukcja | **etap po grancie**: rezultaty i działania „plan → wykonanie” z przyczynami odstępstw, wydatki „zgodnie z umową / faktycznie poniesione”, rozliczenie według źródeł |

Dodatkowe wnioski z drugiej partii:
* **Limity bywają bardzo krótkie** (400–800 znaków) – skracanie i redagowanie pod limit to kluczowa funkcja, nie dodatek.
* **Nie każdy formularz ma kosztorys** (ryczałty w EKS) i **nie każdy jest narracyjny** (ESC51) – szablon decyduje, czego wymagać.
* **Liczby to osobne pola** (odbiorcy, wolontariusze) – przechowujemy je strukturalnie (profil), a nie tylko w tekście.
* **Cykl życia grantu nie kończy się na wniosku** – sprawozdanie korzysta z tego samego planu (wskaźniki, działania, budżet),
  więc strukturalna baza treści daje wartość także przy rozliczeniu.
* **Cykl grantu to wiele dokumentów o różnej formie:** wniosek → korekta (gdy przyznano mniej) → opisy faktur w trakcie realizacji → sprawozdanie częściowe/końcowe. Wszystkie korzystają z tego samego planu i budżetu.
* **Formy różnią się też technicznie:** formularz online bez wersji roboczej, generator/portal (EU, SOWA), plik Word do wypełnienia „w białych polach”, PDF, opis nanoszony na fakturę. Dlatego eksport jest „pole po polu”, w układzie dokumentu (.doc) i jako dane (.json).
* **Jeden formularz może obsługiwać wiele programów** (KA210 w pięciu sektorach) – szablon może mieć wariant zamiast kopii.
* **Oświadczenia o autorstwie** (EKS) wzmacniają zasadę: asystent podpowiada strukturę i braki, ale treść redaguje i zatwierdza wnioskodawca.

Wspólne jest **znaczenie**, nie **układ**: prawie każdy formularz pyta o problem, cel, odbiorców, działania, rezultaty,
zespół i budżet – ale w innych polach, kolejności, z innymi limitami i w innych tabelach. Do tego dochodzą pola
specyficzne (Agenda 2030, równość K/M, KPON, zgody), których nie ma gdzie indziej.

## Architektura

```
Profil (dane formalne, misja, zasoby, pomysł)  ─┐
Baza treści projektu (23 bloki + budżet)        ├──>  silnik składania  ──>  pola konkretnego formularza
Szablon formularza (pola, limity, reguły)       ─┘        (src/forms/compose.ts)
```

* **Baza treści projektu** (`ProjectContent`, `state.content`) – wspólna dla wszystkich wniosków.
  12 bloków podstawowych + 11 dodatkowych (streszczenie, wolontariusze, społeczność, partnerzy, zarządzanie, komunikacja,
  równość szans, dostępność, środowisko, Agenda 2030, inne źródła) + **budżet strukturalny** (pozycja, działanie,
  jednostka, ilość, cena, rodzaj finansowania, źródło ceny, uzasadnienie). Asystent działa na blokach.
* **Szablon formularza** (`src/forms/templates.ts`) – deklaratywny opis pól: typ, limit znaków, bloki i pola profilu,
  z których pole się składa, nagłówki dla pól łączonych, układ tabeli budżetu, reguły (90 dni, 10 000 zł, wkład
  niefinansowy poza dotacją, zgodność kwot, język). `criteriaFields` dodaje pole uzasadnienia dla każdego kryterium naboru.
* **Silnik składania** – pole w trybie „auto” jest składane na bieżąco z bazy (poprawa bloku od razu widoczna we
  wszystkich formularzach). Ręczna edycja „zamraża” pole tylko w tym wniosku; „Przywróć z bazy” wraca do trybu auto.
  Za długie pola są skracane przez obcięcie akapitów/zdań i oznaczane do weryfikacji (model AI mógłby streszczać).
* **Pola decyzyjne** (wybory, oświadczenia, zgody) nigdy nie są wypełniane automatycznie.
* **Agregacja** – dla każdego formularza aplikacja pokazuje, czego brakuje (dane profilu, puste bloki, bloki z lukami,
  budżet) i w ilu szablonach dany blok jest używany – żeby uzupełnić informację raz.
* **Eksport** – w układzie formularza (.doc), „pole po polu” z licznikami znaków (.txt – do wklejania do formularzy online
  i generatorów) oraz dane strukturalne (.json).

Dostępne szablony wniosków: formularz ogólny, formularz online fundacji, mały grant (3–5 tys. zł), uproszczona oferta 19a,
oferta wg wzoru 2018, wniosek EFS+ (SOWA), wniosek UE Part B, projekt solidarnościowy EKS, mikrodotacja gminna, Erasmus+ KA210 (z wyborem sektora).
Dokumenty po decyzji tworzy się z listy wniosków: „Korekta po przyznaniu dotacji” (reguła: suma z dotacji = przyznana kwota)
oraz „Przygotuj sprawozdanie” (dla oferty 19a – uproszczone sprawozdanie, w pozostałych przypadkach – pełne).
Przy każdej pozycji budżetu jest „Opis faktury do tej pozycji” – szkic opisu dokumentu księgowego z podziałem finansowania
(dla wkładu niefinansowego – informacja, jak go dokumentować zamiast faktury) – szkielet „plan → wykonanie” powstaje z bloków
„Wskaźniki” i „Planowane działania”, a wydatki faktyczne wpisuje się przy pozycjach budżetu. Wniosek może zmienić szablon – np. ten sam projekt przygotować jako ofertę 19a do gminy.

## Jak dodać nowy formularz

1. Dopisz obiekt `FormTemplate` w `src/forms/templates.ts` (pola, limity, bloki, reguły, notatki).
2. Jeśli formularz pyta o coś nowego, dodaj blok w `src/data/sections.ts` i szablon asystenta w `demoProvider`.
3. Przypisz `formId` do naboru.

Docelowo szablony mogą powstawać półautomatycznie z dokumentów naboru (parsowanie wzoru wniosku → propozycja
`FormTemplate` do zatwierdzenia przez redakcję), a mapowanie pól na bloki może sugerować model AI.

## Wgrany wzór formularza (Word / PDF)

Gdy grantodawca ma własny wzór (albo nowszą wersję niż w bazie wiedzy), użytkownik wgrywa plik w zakładce „Formularz” wniosku.

1. **Odczyt tekstu** (`server/forms/extract.mjs`, plik nie jest zapisywany na serwerze): PDF z warstwą tekstową (`pdftotext`), DOCX i ODT (odczyt archiwum bez zależności), DOC/RTF przez LibreOffice (`soffice`). Skany PDF nie są obsługiwane – użytkownik dostaje komunikat.
2. **Struktura**: z modelem AI – `readForm` (każde pole z cytatem sprawdzanym w tekście dokumentu); bez modelu lub przy błędzie – reguły (`server/forms/parse.mjs`): sekcje (I., CZĘŚĆ A, nagłówki Worda, WIELKIE LITERY, numeracja nadrzędna), pola (1., 2.1, I.1.1., listy numerowane, komórki tabel, pytania), limity znaków, obowiązkowość (*, „jeśli dotyczy”), typ pola, instrukcje i podpunkty, oświadczenia jako jedno pole, kosztorys jako pole budżetu.
3. **Podgląd** (`FormImportModal`): użytkownik poprawia nazwy, typy, limity, obowiązkowość, kolejność; usuwa i dodaje pola; widzi, skąd pole będzie uzupełniane. Nic nie trafia do wniosku bez zatwierdzenia.
4. **Szablon** (`formFromUpload`, status dopasowania `wgrany`): pola dopasowane do bloków treści składają się z bazy treści projektu; pozostałe pola tekstowe dostają propozycję asystenta dla konkretnego pytania (`draftFormField`) albo odpowiedź użytkownika. Brakujące fakty wracają jako pytania przy polu i blokują zatwierdzenie.
5. **Wypełnij szablon** – jedna akcja: puste bloki (z AI albo z profilu) + propozycje dla pól bez odpowiednika (tylko z AI; bez modelu – jasna informacja). Eksport zachowuje kolejność i nazwy pól wgranego wzoru. „Wróć do szablonu naboru” przywraca poprzedni szablon bez utraty treści.

Ograniczenia: tabele w PDF o układzie wielokolumnowym bywają odczytywane z przestawionymi etykietami (do poprawienia w podglądzie); pola wyboru w PDF są rozpoznawane jako tekst.
