# Formularze wniosków – „każdy jest inny”

## Wnioski z analizy przykładowych formularzy

| Formularz | Co go wyróżnia |
|---|---|
| Formularz online fundacji regionalnej (Google Forms, PFES 2025) | ~20 pól, limity 4000/3000/2000/1000 znaków, pytania łączone (cel + działania + miejsce), Agenda 2030, zgody RODO; **nie zapisuje wersji roboczej** |
| Uproszczona oferta art. 19a + instrukcja gminy | maks. 90 dni (daty dzienne), cel jako „pożądany stan”, rezultaty w tabeli, wycena wkładu osobowego/rzeczowego, kosztorys „z dotacji / z innych źródeł”, oświadczenia ze skreśleniami |
| Zaktualizowana kalkulacja kosztów (19a) | sama tabela: rodzaj kosztu · wartość · z dotacji |
| Wniosek EFS+ (SOWA) | wskaźniki z podziałem K/M/ogółem, zadania z datami, budżet w metodach uproszczonych, zasady horyzontalne, uzasadnienie każdego kryterium dostępu |
| EU CERV – Part B | dokument do 45 stron po angielsku, sekcje Relevance / Quality / Impact / Work plan, pakiety prac, rezultaty (maks. 20) |

Wspólne jest **znaczenie**, nie **układ**: prawie każdy formularz pyta o problem, cel, odbiorców, działania, rezultaty,
zespół i budżet – ale w innych polach, kolejności, z innymi limitami i w innych tabelach. Do tego dochodzą pola
specyficzne (Agenda 2030, równość K/M, KPON, zgody), których nie ma gdzie indziej.

## Architektura

```
Profil (dane formalne, misja, zasoby, pomysł)  ─┐
Baza treści projektu (22 bloki + budżet)        ├──>  silnik składania  ──>  pola konkretnego formularza
Szablon formularza (pola, limity, reguły)       ─┘        (src/forms/compose.ts)
```

* **Baza treści projektu** (`ProjectContent`, `state.content`) – wspólna dla wszystkich wniosków.
  12 bloków podstawowych + 10 dodatkowych (streszczenie, społeczność, partnerzy, zarządzanie, komunikacja,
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

Dostępne szablony: formularz ogólny (12 sekcji), formularz online fundacji, uproszczona oferta 19a, oferta wg wzoru 2018,
wniosek EFS+ (SOWA), wniosek UE Part B. Wniosek może zmienić szablon – np. ten sam projekt przygotować jako ofertę 19a do gminy.

## Jak dodać nowy formularz

1. Dopisz obiekt `FormTemplate` w `src/forms/templates.ts` (pola, limity, bloki, reguły, notatki).
2. Jeśli formularz pyta o coś nowego, dodaj blok w `src/data/sections.ts` i szablon asystenta w `demoProvider`.
3. Przypisz `formId` do naboru.

Docelowo szablony mogą powstawać półautomatycznie z dokumentów naboru (parsowanie wzoru wniosku → propozycja
`FormTemplate` do zatwierdzenia przez redakcję), a mapowanie pól na bloki może sugerować model AI.
