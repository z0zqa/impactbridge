# Kontekst prawny – jak ImpactBridge korzysta z przepisów

Źródła (przekazane przez zespół):
* Ustawa z 24 kwietnia 2003 r. o działalności pożytku publicznego i o wolontariacie – **tekst jednolity Dz.U. 2019 poz. 688**.
* Rozporządzenie Przewodniczącego Komitetu do spraw Pożytku Publicznego z 24 października 2018 r. w sprawie wzorów ofert,
  ramowych wzorów umów i wzorów sprawozdań – **Dz.U. 2018 poz. 2057**.

> Tekst jednolity pochodzi z 2019 r. Przepisy mogły się od tego czasu zmienić, dlatego aplikacja zawsze pokazuje
> zastrzeżenie i odsyła do aktualnego tekstu ustawy oraz uchwał gminy. To informacja ogólna, nie porada prawna.

## Co z tego wynika dla produktu

| Przepis | Wykorzystanie w aplikacji |
|---|---|
| art. 3 ust. 2 – definicja organizacji pozarządowej | Wyjaśnienie w profilu, dlaczego grupa nieformalna często potrzebuje partnera |
| art. 4 ust. 1 – sfery zadań publicznych | Profil pokazuje sfery odpowiadające obszarom działalności; eksport oferty proponuje „Rodzaj zadania publicznego” (do weryfikacji) |
| art. 12 – wniosek z własnej inicjatywy | Karta „Ścieżki ustawowe poza konkursami” |
| art. 14–15 – treść oferty i kryteria oceny | Dobre praktyki (co ocenia urząd, w tym wkład wolontariuszy) |
| art. 19a – mały grant (do 10 000 zł, do 90 dni, do 20 000 zł rocznie) | Ścieżka oceniana wobec kwoty i czasu trwania z profilu |
| art. 19b–19h – inicjatywa lokalna | Ścieżka dostępna bezpośrednio dla mieszkańców, także grup nieformalnych; sfery z art. 19b ust. 1; wkład pracy społecznej |
| art. 44 ust. 4, art. 46 ust. 3 – wolontariat | Poprawiona praktyka o wkładzie niefinansowym (pisemne porozumienie przy świadczeniach powyżej 30 dni, NNW przy krótszych) |
| Rozporządzenie, zał. nr 1 – wzór oferty | Każda sekcja wniosku pokazuje odpowiadające jej pole wzoru; eksport „Układ urzędowej oferty (.doc)” z sekcjami I–VII, tabelą źródeł finansowania wyliczoną z profilu i niezaznaczonymi oświadczeniami |

Kod: `src/data/legal.ts`, `src/lib/legal.ts`, `src/lib/offerTemplate.ts`, `src/components/LegalPathways.tsx`.
Nowe praktyki w `src/data/bestPractices.ts` mają źródło „Ustawa o pożytku publicznym” lub „Wzór oferty (rozporządzenie 2018)”.

## Czego świadomie nie robimy

* Nie oceniamy statusu OPP ani obowiązków sprawozdawczych – poza zakresem MVP.
* Nie zaznaczamy oświadczeń z sekcji VII oferty – robi to osoba upoważniona.
* Nie zakładamy, że gmina ma uchwałę o inicjatywie lokalnej ani jakie przyjęła kryteria – użytkownik dostaje to jako krok do sprawdzenia.
