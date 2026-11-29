# Scenariusz prezentacji

## Uruchomienie

Wymagania: Node.js ≥ 22.5 (zalecane 22.21+), `npm install` wykonane raz.

```bash
npm install
```

```bash
BRAVE_SEARCH_API_KEY=… ANTHROPIC_API_KEY=… ADMIN_TOKEN=… npm start
```

- Nie uruchamiaj samego `vite` – interfejs bez serwera nie ma dostępu do API (moduł Network pokaże wtedy, że serwer nie odpowiada). Tryb deweloperski: `npm run dev` (serwer + interfejs razem).
- Aplikacja: <http://localhost:8787>. Panel diagnostyczny (tylko dla zespołu): <http://localhost:8787/#/admin> z `ADMIN_TOKEN`.
- Za proxy (ustawione `HTTPS_PROXY`) serwer sam włącza jego obsługę – bez niej oficjalne źródła byłyby nieosiągalne. Wyłączenie: `NODE_USE_ENV_PROXY=0`.
- Jeśli źródło nie odpowie, wyniki pokazują „Nie udało się połączyć z: …” zamiast pustej listy.
- Bez `BRAVE_SEARCH_API_KEY` wyszukiwanie korzysta tylko z API Komisji Europejskiej, stron NIW i serwisów dla NGO (granty.pl, grantowo.pl, dotacje-info.pl).
- Bez `ANTHROPIC_API_KEY` asystent nie formułuje odpowiedzi (pokazuje ocenę warunków i fragmenty dokumentów), a szkice wniosku powstają z profilu i szablonów – aplikacja mówi to wprost.
- **Przed prezentacją:** uruchom serwer ok. 2 minuty wcześniej – w tle wczytuje oficjalne strony NIW do pamięci podręcznej. Wykonaj jedno próbne wyszukiwanie. Wyszukiwanie ma limit 45 s (`SEARCH_BUDGET_MS`).
- Dane: `data/impactbridge.sqlite` (nabory, moduł Network). Profil grantowy i wnioski są w przeglądarce.

## Scenariusz główny – „Zielony Zakątek” (ok. 3 min; nagranie GIF 20 s)

Gotowe nagranie (20 s, dane fikcyjne): [`docs/demo/zielony-zakatek-demo.gif`](demo/zielony-zakatek-demo.gif)

Wejście: link **Demo: Zielony Zakątek** w stopce strony powitalnej albo adres **`/#/demo/zielony-zakatek`** – za każdym razem świeży stan w obu modułach (przykładowy projekt ma osobny magazyn; konto użytkownika i jego wnioski zostają bez zmian). Fundacja, firma, nabory przykładowe i wiadomości są fikcyjne i tak oznaczone.

1. **Dashboard** fundacji: projekt „Zielony Zakątek – osiedlowy ogród deszczowy”, potrzebne finansowanie 15 000 zł, budżet 6 pozycji (suma zgodna z potrzebą), rezultaty docelowe (ilustracyjne), partnerzy z Network.
2. **Przykładowe nabory dla projektu** (karta projektu) → *Mikrogranty „Zielona Retencja”* (fikcyjny) – ocena warunków. Opcjonalnie **Znajdź finansowanie → Szukaj rzeczywistych naborów** (prawdziwe źródła; jeśli nic nie pasuje – uczciwy pusty stan).
   Opcjonalnie: **Grantodawcy** w menu – katalog 70 sprawdzonych grantodawców (fundacje firm i prywatne, instytucje publiczne, UE), z filtrem tematu i województwa; pod wynikami wyszukiwania – „Kto jeszcze finansuje podobne projekty”.
3. **Asystent projektu**: panel „Co asystent wie o projekcie” → **Sprawdź spójność działań, rezultatów i budżetu** (reguły, bez AI) / „Czego brakuje do wniosku?”.
4. **Partnerzy biznesowi** → Network, pulpit fundacji → **Znajdź partnerów**: EcoGarden Solutions.
5. Menu konta → **Przełącz na: EcoGarden Solutions** → **Odkrywaj NGO → Prośby o wsparcie** → „Pomóż nam stworzyć osiedlowy ogród deszczowy!” → **Zaproś do współpracy** (tekst przygotowany) → **Wyślij**.
6. Przełącz na fundację → **Zaproszenia → Przyjmij**. Przełącz na EcoGarden → **Wiadomości** → wiadomość przygotowana → **Wyślij**. Przełącz na fundację → odpowiedź przygotowana → **Wyślij**.

Przed nagraniem możesz przejść ścieżkę raz, a potem uruchomić `/#/demo/zielony-zakatek` ponownie – wszystko wraca do stanu początkowego.

## Scenariusz dodatkowy – Sąsiedzka Pracownia Rowerowa

### Część 1 – finansowanie grantowe (przykładowy projekt)

Ekran powitalny → **Zobacz przykład**: Sąsiedzka Pracownia Rowerowa (grupa nieformalna, Łódź-Teofilów, pracownia naprawy rowerów dla dzieci 8–14 lat w nieużywanym kiosku, ok. 35 000 zł). Dane przykładu są oddzielone od konta użytkownika.

1. **Profil organizacji** – co już wiemy i czego brakuje (gotowość 85%).
2. **Znajdź finansowanie** → **Szukaj rzeczywistych naborów** (do 45 s). Pokaż „Jak zrozumieliśmy Twoją potrzebę” i przeszukane źródła.
3. Wynik jest uczciwy: grupa nieformalna nie może sama złożyć większości wniosków. Rozwiń **Brak dopasowania** → np. *NOWEFIO – Priorytety 2–4 (2027)*: warunek niespełniony (forma prawna, minimum 100 000 zł).
4. Otwórz nabór: status, termin i kwota **z dosłownym cytatem** z regulaminu, **Otwórz oficjalne źródło**.
5. Wróć: **Programy opisane w bazie wiedzy** → *Mały grant (art. 19a)* → **Przygotuj wniosek** (ostrzeżenie: wymagana organizacja – ścieżka przez organizację-patrona).
6. Wniosek: oficjalny wzór formularza, pola z profilu, pytania o brakujące informacje. **Baza treści projektu → Propozycje dla pustych bloków** (z AI: szkic modelu; bez AI: szablony z profilu, oznaczone).
7. **Sprawdź jakość wniosku** – najpoważniejsze problemy, ryzyko formalne na pierwszym miejscu.
8. **Asystent grantowy** – pytanie: „Czy jako grupa nieformalna możemy dostać mały grant z art. 19a?”.

### Część 2 – ImpactBridge Network

Przełącznik **Network** w menu → przy scenariuszu „Sąsiedzka Pracownia Rowerowa” **Wejdź jako organizacja (demo)**. Wszystkie organizacje, firmy, oferty i wiadomości w tym widoku są fikcyjne (pasek u góry, plakietki na kartach). **Zresetuj scenariusz** w menu konta przywraca stan początkowy.

1. Pulpit organizacji → **Moje prośby**: „Narzędzia, materiały i wolontariusze do pracowni rowerowej w kiosku” (ok. 35 000 zł – kwota przykładowa). Można edytować albo dodać nową prośbę.
2. Menu konta → **Przełącz na: Warsztatownia (firma fikcyjna)** → pulpit firmy.
3. **Odkrywaj NGO** → wpisz „rower” → karta Pracowni z opisem wspólnych cech → zakładka **Prośby o wsparcie** → **Zaproś do współpracy** z krótką wiadomością.
4. Przełącz na organizację → **Zaproszenia** → **Przyjmij** (zaproszenie od Budmatu można odrzucić).
5. **Wiadomości** → wyślij wiadomość; przełącz na firmę i odpowiedz.
6. Partnerstwo widać na obu pulpitach. Odśwież stronę – wszystko zostaje.
7. Opcjonalnie: **Znajdź partnerów** z filtrem „Wsparcie finansowe” i **Społeczność NGO**.

## Uczciwość wobec widowni
- Wynik „Dopasowanie do projektu” to nie szansa na dofinansowanie.
- Nabory bez potwierdzenia w oficjalnym źródle mają status „Niezweryfikowany” i nie są polecane.
- Treści z serwisów dla NGO (agregatorów) są tylko wskazówką – nabór potwierdzamy u grantodawcy, a kwot z agregatora nie używamy.
- Fundacje, firmy, wiadomości w scenariuszach Network i przykładowe nabory w przykładowych projektach są fikcyjne i tak oznaczone; kwoty i rezultaty scenariuszy są ilustracyjne.
