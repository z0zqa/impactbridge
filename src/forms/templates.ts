import type { FormTemplate } from './types'
import { SECTIONS, CORE_SECTIONS } from '@/data/sections'
import { OFFER_DECLARATIONS } from '@/data/legal'

const consent = (id: string, label: string) => ({ id, label, type: 'consent' as const, required: true })

/** Formularz ogólny – 12 podstawowych bloków 1:1 (dla naborów bez własnego formularza w demo). */
const OGOLNY: FormTemplate = {
  id: 'ib-ogolny', name: 'Formularz ogólny (12 sekcji)', short: 'Ogólny',
  basedOn: 'Typowa struktura wniosków grantowych fundacji (ImpactBridge)',
  kind: 'ogolny', draftSaving: true, language: 'pl',
  notes: ['Uniwersalny układ sekcji – użyj, gdy grantodawca nie narzuca własnego formularza.'],
  rules: [{ id: 'grant', check: 'grantMatchesRequest', label: 'Suma pozycji „z dotacji” w budżecie powinna odpowiadać wnioskowanej kwocie.' }],
  sections: [
    {
      id: 'opis', title: 'Wniosek',
      fields: CORE_SECTIONS.map((s) => ({ id: s.id, label: `${s.number}. ${s.title}`, instruction: s.question, type: s.id === 'title' ? 'short' : 'long', charLimit: s.charLimit, required: true, blocks: [s.id] })),
    },
    { id: 'budzet', title: 'Budżet', fields: [{ id: 'budget-table', label: 'Tabela budżetu', type: 'budget', budgetLayout: 'grant-other', required: true }] },
  ],
}

/**
 * Formularz online fundacji regionalnej – struktura wzorowana na formularzu zgłoszeniowym
 * Pomorskiego Funduszu Energii Społecznej dla NGO (edycja 2025, Google Forms).
 */
const ONLINE: FormTemplate = {
  id: 'online-fundacja', name: 'Formularz online fundacji (typu Google Forms)', short: 'Formularz online',
  basedOn: 'Struktura wzorowana na formularzu zgłoszeniowym Pomorskiego Funduszu Energii Społecznej dla NGO, edycja 2025',
  kind: 'online', draftSaving: false, language: 'pl',
  notes: [
    'Formularz online nie zapisuje wersji roboczej – przygotuj odpowiedzi tutaj i wklej je pole po polu (przycisk „Kopiuj”).',
    'Jedno pole łączy kilka pytań (np. cel, działania i miejsce) – asystent składa je z kilku bloków treści.',
    'Każde pole ma własny limit znaków – zbyt długie odpowiedzi trzeba skrócić.',
  ],
  rules: [],
  sections: [
    {
      id: 'I', title: 'I. Informacje ogólne',
      fields: [
        { id: 'email', label: 'Adres e-mail', type: 'short', required: true, profile: ['email'] },
        { id: 'nazwa', label: 'Nazwa wnioskodawcy', type: 'short', required: true, profile: ['name'] },
        { id: 'adres', label: 'Adres siedziby', type: 'short', required: true, profile: ['address'] },
        { id: 'krs', label: 'Numer KRS, NIP i REGON', type: 'short', required: true, profile: ['registrationNumber', 'nip', 'regon'] },
        { id: 'forma', label: 'Forma prawna', type: 'short', required: true, profile: ['orgType'] },
        { id: 'kontakt', label: 'Telefon i e-mail kontaktowy', type: 'short', required: true, profile: ['phone', 'email'] },
        { id: 'reprezentacja', label: 'Osoby upoważnione do reprezentacji', type: 'short', required: true, profile: ['representatives'] },
        { id: 'osoba', label: 'Osoba do kontaktu', instruction: 'Osoba, która zna projekt (imię i nazwisko, telefon, e-mail).', type: 'short', required: true, profile: ['contactPerson'] },
        { id: 'partnerzy-dane', label: 'Dane partnerów (jeśli są)', type: 'long', required: false, blocks: ['partners'] },
      ],
    },
    {
      id: 'II', title: 'II. Opis inicjatywy',
      fields: [
        { id: 'tytul', label: 'Tytuł inicjatywy', type: 'short', required: true, blocks: ['title'] },
        { id: 'opis', label: 'Opis projektu', instruction: 'Cel inicjatywy, co chcecie zrobić, najważniejsze działania, miejsce realizacji.', type: 'long', charLimit: 4000, required: true, blocks: ['summary', 'objectives', 'activities'], headings: ['W skrócie', 'Cel', 'Najważniejsze działania'] },
        { id: 'potrzeba', label: 'Uzasadnienie potrzeby realizacji', instruction: 'Skąd wiecie, że inicjatywa jest potrzebna? Badania, statystyki, obserwacje, podobne działania.', type: 'long', charLimit: 3000, required: true, blocks: ['problem'] },
        { id: 'cele-konkursu', label: 'W jaki sposób projekt odpowiada na cele konkursu?', type: 'long', charLimit: 2000, required: true, blocks: ['objectives'] },
        { id: 'agenda', label: 'Działania na rzecz zrównoważonego rozwoju – cele Agendy 2030', type: 'long', charLimit: 2000, required: true, blocks: ['sdg', 'environment'] },
        { id: 'odbiorcy', label: 'Odbiorczynie i odbiorcy projektu', instruction: 'Do kogo, dlaczego do tej grupy, jak do niej dotrzecie, jakie działania komunikacyjne.', type: 'long', charLimit: 2000, required: true, blocks: ['target', 'communication'] },
        { id: 'zmiana', label: 'Zmiana społeczna i efekty projektu', instruction: 'Co się zmieni, jakie rezultaty, jak to sprawdzicie, czy planujecie kontynuację.', type: 'long', charLimit: 2000, required: true, blocks: ['results', 'indicators', 'sustainability'], headings: ['Zmiana i rezultaty', 'Jak to sprawdzimy', 'Kontynuacja'] },
        { id: 'partnerstwo', label: 'Partnerstwo (nieobowiązkowe)', type: 'long', charLimit: 2000, required: false, blocks: ['partners'] },
        { id: 'spolecznosc', label: 'Zaangażowanie społeczności lokalnej', type: 'long', charLimit: 1000, required: true, blocks: ['community'] },
      ],
    },
    {
      id: 'III', title: 'III. Finanse inicjatywy',
      fields: [
        { id: 'kwota', label: 'O jaką kwotę wnioskujecie?', type: 'amount', required: true, profile: ['fundingNeeded'] },
        { id: 'na-co', label: 'Na co przeznaczycie grant?', instruction: 'Wstępne oszacowanie kluczowych pozycji kosztów.', type: 'budget', budgetLayout: 'summary', charLimit: 1000, required: true },
        { id: 'mniejsza-kwota', label: 'Czy podejmiecie się realizacji przy kwocie mniejszej niż wnioskowana?', type: 'choice', options: ['Tak', 'Nie'], required: true },
        { id: 'inne-zrodla', label: 'Inne źródła finansowania (z udziałem procentowym)', type: 'long', charLimit: 1000, required: true, blocks: ['otherFunding'] },
      ],
    },
    {
      id: 'IV', title: 'IV. Oświadczenia i zgody',
      fields: [
        consent('o-regulamin', 'Zapoznałam/zapoznałem się z regulaminem konkursu.'),
        consent('o-zaleglosci', 'Wnioskodawca nie zalega z należnościami podatkowymi i składkami oraz nie jest w stanie likwidacji.'),
        consent('o-prawda', 'Wszystkie dane w formularzu są zgodne ze stanem faktycznym.'),
        consent('o-rodo', 'Zgoda na przetwarzanie danych osobowych w celu przeprowadzenia konkursu.'),
      ],
    },
  ],
}

/** Uproszczona oferta realizacji zadania publicznego (art. 19a) – wg instrukcji wypełniania przekazanej przez gminę. */
const OFERTA_19A: FormTemplate = {
  id: 'oferta-19a', name: 'Uproszczona oferta – mały grant (art. 19a)', short: 'Oferta 19a',
  basedOn: 'Wzór uproszczonej oferty realizacji zadania publicznego (rozporządzenie z 24.10.2018, Dz.U. 2018 poz. 2055) z instrukcją wypełniania przekazaną przez gminę oraz wzorem zaktualizowanej kalkulacji kosztów',
  kind: 'urzedowy', draftSaving: true, language: 'pl',
  notes: [
    'Termin realizacji: daty dzienne, maksymalnie 90 dni (3 miesiące to nie zawsze 90 dni) – dłuższa oferta jest odrzucana formalnie.',
    'Cel to pożądany stan po zakończeniu zadania – „przeprowadzenie szkolenia” to działanie, a nie cel.',
    'Wkład osobowy i rzeczowy wyceń (np. 10 h × 70 zł) i przenieś do kosztorysu – nie może być w kolumnie „z dotacji”.',
    'Nie zmieniaj wzoru formularza; w polach, które nie dotyczą oferty, wpisz „nie dotyczy”.',
  ],
  rules: [
    { id: '90dni', check: 'maxDurationDays', value: 90, label: 'Zadanie w trybie art. 19a może trwać najwyżej 90 dni.' },
    { id: '10k', check: 'maxGrant', value: 10000, label: 'Dofinansowanie w trybie art. 19a nie może przekroczyć 10 000 zł.' },
    { id: 'inkind', check: 'inKindNotFromGrant', label: 'Wkład osobowy i rzeczowy nie może być finansowany z dotacji.' },
    { id: 'grant', check: 'grantMatchesRequest', label: 'Suma kosztów „z dotacji” powinna odpowiadać wnioskowanej kwocie.' },
  ],
  sections: [
    {
      id: 'I', title: 'I. Podstawowe informacje o złożonej ofercie',
      fields: [
        { id: 'organ', label: 'Organ administracji publicznej, do którego jest adresowana oferta', instruction: 'Np. „Wójt Gminy …”.', type: 'manual', required: true },
        { id: 'rodzaj', label: 'Rodzaj zadania publicznego', instruction: 'Zgodny z kompetencjami samorządu (program współpracy) i Waszą działalnością statutową.', type: 'short', required: true, profile: ['areas'] },
      ],
    },
    {
      id: 'II', title: 'II. Dane oferenta',
      fields: [
        { id: 'oferent', label: 'Nazwa, forma prawna, KRS lub inna ewidencja, adres, www, e-mail, telefon, nr rachunku', type: 'long', required: true, profile: ['name', 'orgType', 'registrationNumber', 'address', 'website', 'email', 'phone', 'bankAccount'] },
        { id: 'osoba', label: 'Osoba upoważniona do składania wyjaśnień', type: 'short', required: true, profile: ['contactPerson'] },
      ],
    },
    {
      id: 'III', title: 'III. Zakres rzeczowy zadania publicznego',
      fields: [
        { id: 'tytul', label: '1. Tytuł zadania publicznego', type: 'short', required: true, blocks: ['title'] },
        { id: 'termin', label: '2. Termin realizacji (daty dzienne)', type: 'dates', required: true },
        { id: 'opis', label: '3. Syntetyczny opis zadania (z miejscem realizacji)', instruction: 'Problem (przyczyny i skutki), cel jako pożądany stan, miejsce, odbiorcy i dotarcie do nich, działania, doświadczenie osób realizujących.', type: 'long', required: true, blocks: ['problem', 'objectives', 'target', 'activities'], headings: ['Problem', 'Cel', 'Odbiorcy', 'Działania'] },
        { id: 'rezultaty', label: '4. Opis zakładanych rezultatów', instruction: 'Nazwa rezultatu · wartość docelowa · źródło informacji. Rezultaty twarde i miękkie.', type: 'long', required: true, blocks: ['indicators', 'results'] },
        { id: 'charakterystyka', label: '5. Charakterystyka oferenta, doświadczenie i zasoby', instruction: 'Doświadczenie (dla młodych organizacji – członków), zasoby oraz wycena wkładu osobowego i rzeczowego.', type: 'long', required: true, blocks: ['team'] },
      ],
    },
    { id: 'IV', title: 'IV. Szacunkowa kalkulacja kosztów', fields: [{ id: 'kosztorys', label: 'Kosztorys', instruction: 'Lp. · rodzaj kosztu (z kalkulacją) · wartość · z dotacji · z innych źródeł.', type: 'budget', budgetLayout: 'grant-other', required: true }] },
    { id: 'V', title: 'V. Oświadczenia', fields: OFFER_DECLARATIONS.map((d, i) => consent(`o-${i + 1}`, d)) },
  ],
}

/** Oferta realizacji zadania publicznego – wzór z rozporządzenia z 24.10.2018 (Dz.U. 2018 poz. 2057). */
const OFERTA_2018: FormTemplate = {
  id: 'oferta-2018', name: 'Oferta realizacji zadania publicznego (wzór urzędowy)', short: 'Oferta – wzór 2018',
  basedOn: 'Załącznik nr 1 do rozporządzenia Przewodniczącego Komitetu ds. Pożytku Publicznego z 24.10.2018 (Dz.U. 2018 poz. 2057)',
  kind: 'urzedowy', draftSaving: true, language: 'pl',
  notes: ['Stosowana w otwartych konkursach ofert samorządów i administracji. Sprawdź, czy organ nie korzysta z własnego generatora.'],
  rules: [{ id: 'inkind', check: 'inKindNotFromGrant', label: 'Wkład niefinansowy wykazuje się jako wkład własny, nie w ramach dotacji.' }, { id: 'grant', check: 'grantMatchesRequest', label: 'Planowana dotacja w V.B powinna odpowiadać sumie kosztów z dotacji.' }],
  sections: [
    { id: 'I', title: 'I. Podstawowe informacje', fields: [{ id: 'organ', label: '1. Organ administracji publicznej', type: 'manual', required: true }, { id: 'rodzaj', label: '2. Rodzaj zadania publicznego', type: 'short', required: true, profile: ['areas'] }] },
    { id: 'II', title: 'II. Dane oferenta', fields: [{ id: 'oferent', label: '1. Nazwa, forma prawna, KRS/ewidencja, adres, www, e-mail, telefon', type: 'long', required: true, profile: ['name', 'orgType', 'registrationNumber', 'address', 'website', 'email', 'phone'] }, { id: 'osoba', label: '2. Osoba upoważniona do składania wyjaśnień', type: 'short', required: true, profile: ['contactPerson'] }] },
    {
      id: 'III', title: 'III. Opis zadania',
      fields: [
        { id: 'tytul', label: '1. Tytuł zadania publicznego', type: 'short', required: true, blocks: ['title'] },
        { id: 'termin', label: '2. Termin realizacji', type: 'dates', required: true },
        { id: 'opis', label: '3. Syntetyczny opis zadania', instruction: 'Miejsce realizacji, grupa docelowa, sposób rozwiązywania jej problemów, komplementarność z innymi działaniami.', type: 'long', required: true, blocks: ['problem', 'objectives', 'target'] },
        { id: 'plan', label: '4. Plan i harmonogram działań', type: 'long', required: true, blocks: ['activities', 'timeline'] },
        { id: 'rezultaty', label: '5. Opis zakładanych rezultatów', instruction: 'Efekt bezpośredni, zmiana społeczna, trwałość rezultatów.', type: 'long', required: true, blocks: ['results', 'sustainability'] },
        { id: 'wskazniki', label: '6. Dodatkowe informacje dotyczące rezultatów', type: 'long', required: true, blocks: ['indicators'] },
      ],
    },
    { id: 'IV', title: 'IV. Charakterystyka oferenta', fields: [{ id: 'charakterystyka', label: '1. Wcześniejsza działalność i 2. zasoby kadrowe, rzeczowe i finansowe', type: 'long', required: true, blocks: ['team'] }] },
    { id: 'V', title: 'V. Kalkulacja kosztów', fields: [{ id: 'kosztorys', label: 'V.A Zestawienie kosztów według działań', type: 'budget', budgetLayout: 'by-activity', required: true }, { id: 'zrodla', label: 'V.B Źródła finansowania', type: 'budget', budgetLayout: 'grant-other', required: true }] },
    { id: 'VI', title: 'VI. Inne informacje', fields: [{ id: 'odplatnosc', label: '1. Deklaracja o odpłatnym lub nieodpłatnym wykonaniu zadania', type: 'choice', options: ['Nieodpłatne', 'Odpłatne'], required: true }, { id: 'inne', label: '3. Inne informacje istotne dla oceny', type: 'long', required: false, blocks: ['risks'] }] },
    { id: 'VII', title: 'VII. Oświadczenia', fields: OFFER_DECLARATIONS.map((d, i) => consent(`o-${i + 1}`, d)) },
  ],
}

/** Wniosek o dofinansowanie z EFS+ – struktura wzoru z systemu SOWA EFS. */
const EFS: FormTemplate = {
  id: 'efs-sowa', name: 'Wniosek o dofinansowanie projektu EFS+ (system SOWA)', short: 'Wniosek EFS+',
  basedOn: 'Wzór wniosku o dofinansowanie projektu w systemie SOWA EFS (2024)',
  kind: 'efs', draftSaving: true, language: 'pl',
  notes: [
    'Wskaźniki podaje się z podziałem na kobiety, mężczyzn i ogółem.',
    'Wymagane są uzasadnienia zgodności z zasadami horyzontalnymi: równość kobiet i mężczyzn (standard minimum), niedyskryminacja, zrównoważony rozwój, Konwencja o prawach osób niepełnosprawnych, Karta praw podstawowych UE.',
    'Każde kryterium dostępu wymaga osobnego uzasadnienia.',
  ],
  rules: [{ id: 'grant', check: 'grantMatchesRequest', label: 'Dofinansowanie w budżecie powinno odpowiadać wnioskowanej kwocie.' }],
  criteriaFields: true,
  sections: [
    {
      id: 'projekt', title: 'Informacje o projekcie',
      fields: [
        { id: 'tytul', label: 'Tytuł projektu', type: 'short', required: true, blocks: ['title'] },
        { id: 'opis', label: 'Opis projektu', type: 'long', charLimit: 2000, required: true, blocks: ['summary'] },
        { id: 'termin', label: 'Data rozpoczęcia i zakończenia', type: 'dates', required: true },
        { id: 'grupy', label: 'Grupy docelowe', type: 'long', charLimit: 1500, required: true, blocks: ['target'] },
      ],
    },
    { id: 'wnioskodawca', title: 'Wnioskodawca', fields: [{ id: 'dane', label: 'Dane wnioskodawcy (identyfikator, nazwa, adres, e-mail, telefon, www)', type: 'long', required: true, profile: ['name', 'orgType', 'nip', 'address', 'email', 'phone', 'website'] }, { id: 'vat', label: 'Możliwość odzyskania VAT', type: 'choice', options: ['Tak', 'Nie', 'Częściowo'], required: true }] },
    { id: 'wskazniki', title: 'Wskaźniki projektu', fields: [{ id: 'wskazniki', label: 'Wskaźniki produktu i rezultatu (wartości: kobiety / mężczyźni / ogółem, sposób pomiaru)', type: 'long', required: true, blocks: ['indicators'] }] },
    { id: 'zadania', title: 'Zadania', fields: [{ id: 'zadania', label: 'Zadania: nazwa, opis i uzasadnienie, daty', type: 'long', required: true, blocks: ['activities', 'timeline'] }] },
    { id: 'budzet', title: 'Budżet i źródła finansowania', fields: [{ id: 'budzet', label: 'Budżet projektu', type: 'budget', budgetLayout: 'total-grant', required: true }, { id: 'uzasadnienia', label: 'Uzasadnienie wydatków', type: 'long', required: true, blocks: ['budget'] }] },
    {
      id: 'potencjal', title: 'Potencjał do realizacji projektu',
      fields: [
        { id: 'doswiadczenie', label: 'Doświadczenie', type: 'long', required: true, blocks: ['team'] },
        { id: 'zarzadzanie', label: 'Opis sposobu zarządzania projektem', type: 'long', required: true, blocks: ['management', 'risks'] },
        { id: 'wklad', label: 'Opis wkładu rzeczowego i własnych środków finansowych', type: 'long', required: false, blocks: ['otherFunding'] },
        { id: 'rekrutacja', label: 'Opis rekrutacji i uczestników projektu', type: 'long', required: true, blocks: ['target'] },
      ],
    },
    {
      id: 'horyzontalne', title: 'Zasady horyzontalne',
      fields: [
        { id: 'rownosc', label: 'Zgodność ze standardem minimum realizacji zasady równości kobiet i mężczyzn', type: 'long', required: true, blocks: ['equality'] },
        { id: 'niedyskryminacja', label: 'Zgodność z zasadą równości szans i niedyskryminacji', type: 'long', required: true, blocks: ['equality', 'accessibility'] },
        { id: 'zrownowazony', label: 'Zgodność z zasadą zrównoważonego rozwoju', type: 'long', required: true, blocks: ['environment'] },
        { id: 'kpon', label: 'Zgodność z Konwencją o prawach osób niepełnosprawnych', type: 'long', required: true, blocks: ['accessibility'] },
      ],
    },
  ],
}

/** Wniosek do programu UE – Część B (np. CERV): narracja do 45 stron, po angielsku. */
const UE: FormTemplate = {
  id: 'ue-part-b', name: 'Wniosek do programu UE – Część B (np. CERV)', short: 'UE Part B',
  basedOn: 'Szablon Application Form Part B programów UE (np. CERV) – EU Funding & Tenders Portal',
  kind: 'ue', draftSaving: true, language: 'en',
  notes: [
    'Część A wypełnia się w portalu, część B to dokument do 45 stron (A4) przesyłany jako PDF.',
    'Wniosek składa się po angielsku – w demo treść pozostaje po polsku i wymaga tłumaczenia.',
    'Plan pracy opisuje się w pakietach prac (work packages) z rezultatami (deliverables, maks. 20).',
  ],
  rules: [{ id: 'lang', check: 'language', value: 'en', label: 'Formularz wymaga języka angielskiego – treści trzeba przetłumaczyć.' }],
  sections: [
    { id: '1', title: '1. Relevance', fields: [
      { id: '1.1', label: '1.1 Background and general objectives', type: 'long', required: true, blocks: ['summary', 'objectives'] },
      { id: '1.2', label: '1.2 Needs analysis and specific objectives', type: 'long', required: true, blocks: ['problem', 'target'] },
      { id: '1.3', label: '1.3 Complementarity and innovation – European added value', type: 'long', required: true, blocks: ['sdg'] },
    ] },
    { id: '2', title: '2. Quality', fields: [
      { id: '2.1', label: '2.1 Concept and methodology', type: 'long', required: true, blocks: ['activities'] },
      { id: '2.3', label: '2.3 Project teams, staff and experts', type: 'long', required: true, blocks: ['team'] },
      { id: '2.5', label: '2.5 Project management, quality assurance, monitoring and evaluation', type: 'long', required: true, blocks: ['management', 'indicators'] },
      { id: '2.6', label: '2.6 Cost effectiveness and financial management', type: 'long', required: true, blocks: ['budget'] },
      { id: '2.7', label: '2.7 Risk management', type: 'long', required: true, blocks: ['risks'] },
    ] },
    { id: '3', title: '3. Impact', fields: [
      { id: '3.1', label: '3.1 Impact and ambition', type: 'long', required: true, blocks: ['results'] },
      { id: '3.2', label: '3.2 Communication, dissemination and visibility', type: 'long', required: true, blocks: ['communication'] },
      { id: '3.3', label: '3.3 Sustainability and continuation', type: 'long', required: true, blocks: ['sustainability'] },
    ] },
    { id: '4', title: '4. Work plan', fields: [{ id: '4.1', label: '4.1 Work plan and timing', type: 'long', required: true, blocks: ['timeline'] }] },
    { id: '5', title: '5. Other', fields: [{ id: '5.1', label: '5.1 Ethics and EU values', type: 'long', required: true, blocks: ['equality', 'accessibility'] }] },
  ],
}


/** Formularz wniosku o mały grant (3–5 tys. zł) – struktura wzorowana na formularzu Funduszu Inicjatyw Międzynarodowego Roku Wolontariatu (Makroregion 2). */
const MALY_GRANT: FormTemplate = {
  id: 'maly-grant', name: 'Wniosek o mały grant (3–5 tys. zł)', short: 'Mały grant',
  basedOn: 'Struktura wzorowana na formularzu wniosku o mały grant Funduszu Inicjatyw Międzynarodowego Roku Wolontariatu – Makroregion 2 (2026)',
  kind: 'online', draftSaving: true, language: 'pl',
  notes: [
    'Bardzo krótkie limity (400–1000 znaków) – liczy się konkret. Asystent skraca treść z bazy, ale zawsze przeczytaj wynik.',
    'Osobne pola liczbowe: liczba odbiorców i liczba wolontariuszy.',
    'Maks. 4 rezultaty: nazwa do 200 znaków, wartość do 100, sposób weryfikacji do 300.',
    'Budżet w kwotach brutto, w kategoriach: koszty programowe, administracyjne i pozostałe. Wkład własny nie jest wymagany.',
    'Z grantu nie można kupować od osób i podmiotów powiązanych z wnioskodawcą.',
  ],
  rules: [
    { id: 'zakres', check: 'grantRange', value: '3000-5000', label: 'Wnioskowana kwota musi wynosić od 3 000 do 5 000 zł.' },
    { id: 'sprzet', check: 'maxEquipmentShare', value: 30, label: 'Sprzęt i wyposażenie – maks. 30% kwoty grantu.' },
    { id: 'grant', check: 'grantMatchesRequest', label: 'Suma kosztów „z grantu” powinna odpowiadać wnioskowanej kwocie.' },
  ],
  sections: [
    { id: 'I', title: 'I. Informacje podstawowe', fields: [
      { id: 'tytul', label: 'I.1.1 Tytuł projektu', type: 'short', required: true, blocks: ['title'] },
      { id: 'termin', label: 'I.1.2 Daty rozpoczęcia i zakończenia', type: 'dates', required: true },
      { id: 'opis', label: 'I.1.6 Skrócony opis: cel, co, dla kogo, gdzie', type: 'long', charLimit: 500, required: true, blocks: ['summary'] },
      { id: 'wnioskodawca', label: 'I.2–I.5 Wnioskodawca: nazwa, forma prawna, adres, e-mail, telefon, rejestr, NIP, REGON, rachunek', type: 'long', required: true, profile: ['name', 'orgType', 'address', 'email', 'phone', 'registrationNumber', 'nip', 'regon', 'bankAccount'] },
      { id: 'reprezentacja', label: 'I.6 Osoby upoważnione do reprezentacji', type: 'short', required: true, profile: ['representatives'] },
      { id: 'zespol', label: 'I.7.1 Kto będzie realizować projekt?', instruction: 'Zespół i jego doświadczenie lub umiejętności.', type: 'long', charLimit: 500, required: true, blocks: ['team'] },
      { id: 'koordynator', label: 'I.7.2 Koordynator projektu', type: 'short', required: true, profile: ['contactPerson'] },
    ] },
    { id: 'II', title: 'II. Opis projektu', fields: [
      { id: 'potrzeba', label: 'II.1 Na jaką lokalną potrzebę odpowiada projekt?', instruction: 'Skąd wiecie, że potrzeba jest ważna.', type: 'long', charLimit: 800, required: true, blocks: ['problem'] },
      { id: 'zmiana', label: 'II.2 Co chcecie osiągnąć?', instruction: 'Najważniejsza zmiana dla mieszkańców, wolontariuszy lub odbiorców.', type: 'long', charLimit: 500, required: true, blocks: ['objectives'] },
      { id: 'dzialania', label: 'II.3 Jakie główne działania planujecie?', type: 'long', charLimit: 1000, required: true, blocks: ['activities'] },
      { id: 'odbiorcy', label: 'II.4.1 Kim będą odbiorcy?', type: 'long', charLimit: 400, required: true, blocks: ['target'] },
      { id: 'liczba-odbiorcow', label: 'II.4.2 Ile osób planujecie objąć działaniami?', type: 'number', required: true, profile: ['projectParticipants'] },
      { id: 'dotarcie', label: 'II.5 W jaki sposób dotrzecie do odbiorców?', type: 'long', charLimit: 500, required: true, blocks: ['communication'] },
      { id: 'wolontariusze', label: 'II.6 Jak włączycie wolontariuszy?', instruction: 'Co będą robić, jak ich zaprosicie, przygotujecie i wesprzecie.', type: 'long', charLimit: 800, required: true, blocks: ['volunteering'] },
      { id: 'liczba-wolontariuszy', label: 'II.7 Ilu wolontariuszy planujecie zaangażować?', type: 'number', required: true, profile: ['volunteers'] },
      { id: 'rezultaty', label: 'II.8 Konkretne rezultaty (maks. 4)', instruction: 'Nazwa rezultatu · planowana wartość · jak sprawdzicie.', type: 'long', charLimit: 2400, required: true, blocks: ['indicators'] },
      { id: 'dostepnosc', label: 'II.9 Co może utrudnić udział osobom ze szczególnymi potrzebami i jak zmniejszycie te trudności?', type: 'long', charLimit: 600, required: true, blocks: ['accessibility'] },
    ] },
    { id: 'III', title: 'III. Plan działań i współpraca', fields: [
      { id: 'harmonogram', label: 'III.1 Harmonogram', instruction: 'Działania w kolejności: nazwa (do 100 znaków), krótki opis (do 200), termin.', type: 'long', required: true, blocks: ['timeline'] },
      { id: 'wspolpraca', label: 'III.2 Współpraca lokalna', instruction: 'Jeśli nie planujecie współpracy – wpiszcie „nie dotyczy”.', type: 'long', charLimit: 600, required: true, blocks: ['partners'] },
    ] },
    { id: 'IV', title: 'IV. Promocja', fields: [{ id: 'promocja', label: 'IV.1 Promocja projektu i pokazywanie wolontariatu w praktyce', type: 'long', charLimit: 1000, required: true, blocks: ['communication', 'volunteering'] }] },
    { id: 'V', title: 'V. Budżet', fields: [
      { id: 'budzet', label: 'Budżet (kwoty brutto)', type: 'budget', budgetLayout: 'categories', required: true },
      { id: 'komentarz', label: 'V.1 Komentarz do budżetu', type: 'long', charLimit: 400, required: false, blocks: ['budget'] },
    ] },
    { id: 'VI', title: 'VI. Oświadczenie', fields: [consent('o-rodo', 'Zapoznałam/-em się z klauzulami informacyjnymi i osoby, których dane podano, zostały o tym poinformowane.')] },
  ],
}

/** Projekt solidarnościowy Europejskiego Korpusu Solidarności (ESC30-SOL) – składa grupa młodych ludzi. */
const ESC30: FormTemplate = {
  id: 'esc30', name: 'Projekt solidarnościowy – Europejski Korpus Solidarności (ESC30-SOL)', short: 'EKS – projekt solidarnościowy',
  basedOn: 'Formularz Solidarity projects (ESC30-SOL), European Solidarity Corps, Call 2027 – Round 1',
  kind: 'ue', draftSaving: true, language: 'pl',
  notes: [
    'Projekty solidarnościowe realizują grupy młodych ludzi (w tym nieformalne) – sprawdź warunki wieku i liczebności grupy w Przewodniku po programie.',
    'Budżet to ryczałt miesięczny wyliczany w systemie – nie ma kosztorysu w pozycjach.',
    'Formularz można wypełnić po polsku, ale streszczenie projektu trzeba też przetłumaczyć na angielski.',
    'Oświadczasz, że treść jest Waszego autorstwa i nikt z zewnątrz nie był opłacany za jej przygotowanie.',
  ],
  rules: [
    { id: 'lang', check: 'language', value: 'en', label: 'Streszczenie projektu wymaga tłumaczenia na język angielski.' },
    { id: 'autor', check: 'authorship', label: 'Treść wniosku musi być autorstwa wnioskodawcy.' },
  ],
  sections: [
    { id: 'kontekst', title: 'Kontekst', fields: [
      { id: 'tytul', label: 'Tytuł projektu (także po angielsku)', type: 'short', required: true, blocks: ['title'] },
      { id: 'termin', label: 'Data rozpoczęcia, czas trwania, data zakończenia', type: 'dates', required: true },
    ] },
    { id: 'projekt', title: 'O projekcie', fields: [
      { id: 'dlaczego', label: 'Dlaczego chcecie zrealizować ten projekt? Skąd pomysł?', type: 'long', required: true, blocks: ['problem'] },
      { id: 'zmiana', label: 'Jaką zmianę chcecie osiągnąć? Do kogo kierujecie projekt (wiek, liczba, cechy)? Jak skorzysta społeczność lokalna?', type: 'long', required: true, blocks: ['objectives', 'target', 'community'] },
      { id: 'cele-eks', label: 'Jak projekt łączy się z celami Europejskiego Korpusu Solidarności?', type: 'long', required: true, blocks: ['objectives'] },
      { id: 'priorytety', label: 'Priorytety i tematy projektu', instruction: 'Wybierz w systemie najważniejszy priorytet i maks. 3 tematy.', type: 'manual', required: true },
      { id: 'srodowisko', label: 'Jak uwzględnicie praktyki przyjazne środowisku?', type: 'long', required: true, blocks: ['environment'] },
      { id: 'dostepnosc', label: 'Jak zapewnicie dostępność i włączanie?', type: 'long', required: true, blocks: ['accessibility', 'equality'] },
      { id: 'cyfrowe', label: 'Czy wykorzystacie narzędzia cyfrowe? Jak?', type: 'manual', required: false },
      { id: 'dzialania', label: 'Działania miesiąc po miesiącu (przygotowanie, realizacja, ewaluacja, dzielenie się rezultatami)', type: 'long', required: true, blocks: ['timeline', 'activities'] },
      { id: 'widocznosc', label: 'Jak pokażecie projekt osobom spoza projektu?', type: 'long', required: true, blocks: ['communication'] },
      { id: 'ewaluacja', label: 'Jak ocenicie, czy osiągnęliście zakładane cele? Jakie metody i narzędzia?', type: 'long', required: true, blocks: ['indicators'] },
      { id: 'kontynuacja', label: 'Jak podzielicie się rezultatami i jak zapewnicie trwałość efektów?', type: 'long', required: true, blocks: ['sustainability'] },
    ] },
    { id: 'grupa', title: 'O Waszej grupie', fields: [
      { id: 'grupa', label: 'Jak powstała grupa, kto co wnosi i jak będziecie zarządzać projektem?', type: 'long', required: true, blocks: ['team', 'management'] },
      { id: 'organizacja', label: 'Dlaczego ta organizacja jest Waszym przedstawicielem prawnym?', type: 'long', required: false, blocks: ['partners'] },
      { id: 'uczenie', label: 'Czego chcecie się nauczyć i jak to udokumentujecie (np. Youthpass)?', type: 'manual', required: true },
      { id: 'coach', label: 'Czy planujecie wsparcie coacha?', type: 'choice', options: ['Tak', 'Nie'], required: true },
    ] },
    { id: 'budzet', title: 'Budżet', fields: [{ id: 'ryczalt', label: 'Ryczałt: kwota miesięczna × liczba miesięcy (wyliczana w systemie)', type: 'manual', required: false }] },
    { id: 'streszczenie', title: 'Streszczenie (publikowane) – także po angielsku', fields: [
      { id: 's-cele', label: 'Co chcecie osiągnąć? Cele projektu', type: 'long', required: true, blocks: ['objectives'] },
      { id: 's-dzialania', label: 'Jakie działania planujecie?', type: 'long', required: true, blocks: ['activities'] },
      { id: 's-rezultaty', label: 'Jakich rezultatów oczekujecie?', type: 'long', required: true, blocks: ['results'] },
    ] },
    { id: 'warunki', title: 'Warunki złożenia wniosku', fields: [
      consent('o-wartosci', 'Przestrzegamy wartości UE (art. 2 TUE, art. 21 Karty praw podstawowych).'),
      consent('o-sankcje', 'Nie podlegamy sankcjom ani środkom ograniczającym UE.'),
      consent('o-autorstwo', 'Wniosek zawiera oryginalną treść naszego autorstwa; nikt z zewnątrz nie był opłacany za jego przygotowanie.'),
      consent('o-dane', 'Przyjmujemy do wiadomości zasady przetwarzania danych.'),
    ] },
  ],
}

/** Sprawozdanie z wykonania zadania publicznego (art. 18 ust. 4 ustawy) – plan z wniosku → wykonanie. */
const SPRAWOZDANIE: FormTemplate = {
  id: 'sprawozdanie-18', name: 'Sprawozdanie z wykonania zadania publicznego', short: 'Sprawozdanie',
  basedOn: 'Wzór sprawozdania z wykonania zadania publicznego (art. 18 ust. 4 ustawy o pożytku publicznym; zał. do rozporządzenia z 24.10.2018) wraz z instrukcją wypełniania',
  kind: 'sprawozdanie', draftSaving: true, language: 'pl',
  notes: [
    'Sprawozdanie odnosi się do planu z oferty: te same rezultaty, działania i pozycje kosztów – dlatego korzystamy z bazy treści i budżetu.',
    'Wpisz wartości faktyczne. Jeśli rezultat nie został osiągnięty w całości, opisz przyczyny.',
    'Wydatki faktyczne wpisz przy pozycjach budżetu w bazie treści (pole „Faktycznie wydano”).',
    'Do sprawozdania nie załącza się załączników; w polach, które nie dotyczą, wpisz „nie dotyczy”.',
  ],
  rules: [],
  sections: [
    { id: 'naglowek', title: 'Informacje podstawowe', fields: [
      { id: 'rodzaj', label: 'Rodzaj sprawozdania', type: 'choice', options: ['Częściowe', 'Końcowe'], required: true },
      { id: 'okres', label: 'Okres, za jaki składane jest sprawozdanie', instruction: 'Zgodnie z terminem realizacji w umowie.', type: 'manual', required: true },
      { id: 'tytul', label: 'Tytuł zadania publicznego (jak w umowie)', type: 'short', required: true, blocks: ['title'] },
      { id: 'zleceniobiorca', label: 'Nazwa zleceniobiorcy', type: 'short', required: true, profile: ['name'] },
      { id: 'umowa', label: 'Data zawarcia i numer umowy', type: 'manual', required: true },
    ] },
    { id: 'I', title: 'Część I. Sprawozdanie merytoryczne', fields: [
      { id: 'rezultaty', label: '1. Opis osiągniętych rezultatów z liczbowym określeniem skali', instruction: 'Rezultaty ilościowe, jakościowe i trwałe, sposób pomiaru, przyczyny ewentualnego nieosiągnięcia.', type: 'long', required: true, reportFrom: 'indicators', reference: ['indicators', 'results'] },
      { id: 'dzialania', label: '2. Szczegółowy opis wykonania poszczególnych działań', instruction: 'Każde zaplanowane działanie: skala, terminy, odstępstwa i ich przyczyny.', type: 'long', required: true, reportFrom: 'activities', reference: ['activities', 'timeline'] },
    ] },
    { id: 'II', title: 'Część II. Sprawozdanie z wykonania wydatków', fields: [
      { id: 'wydatki', label: '1. Rozliczenie wydatków', type: 'budget', budgetLayout: 'planned-actual', required: true },
      { id: 'zrodla', label: '2. Rozliczenie według źródeł finansowania', type: 'budget', budgetLayout: 'sources-actual', required: true },
      { id: 'przychody', label: '3. Inne przychody uzyskane przy realizacji zadania', type: 'long', required: true, defaultText: 'nie dotyczy' },
    ] },
    { id: 'III', title: 'Część III. Dodatkowe informacje', fields: [
      { id: 'dodatkowe', label: 'Dodatkowe informacje (np. zwrot części dotacji)', type: 'long', required: true, defaultText: 'nie dotyczy' },
      consent('o-status', 'Od daty zawarcia umowy nie zmienił się status prawny zleceniobiorcy.'),
      consent('o-prawda', 'Wszystkie informacje w sprawozdaniu są zgodne z aktualnym stanem prawnym i faktycznym.'),
      consent('o-dane', 'Osoby, których dane dotyczą, złożyły stosowne oświadczenia o ochronie danych osobowych.'),
    ] },
  ],
}

/** Wniosek o mikrodotację gminną przez operatora – grupy nieformalne składają przez opiekuna (przykładowo wypełniony wniosek 2024). */
const MIKRODOTACJA: FormTemplate = {
  id: 'mikrodotacja-gmina', name: 'Wniosek o mikrodotację gminną (operator, także dla grup nieformalnych)', short: 'Mikrodotacja gminna',
  basedOn: 'Przykładowo wypełniony wniosek o mikrodotację 2024 w programie „Małe granty” gminy realizowanym przez lokalne stowarzyszenie (operatora)',
  kind: 'online', draftSaving: true, language: 'pl',
  notes: [
    'Grupa nieformalna (min. 3 osoby) składa wniosek przez opiekuna – organizację pozarządową; dołącza się umowę o współpracy.',
    'Cele zapisuje się według wzoru: „Wzrost [czego] wśród [ilu] [kogo] z [miejscowości] w okresie od … do … poprzez [działanie]” – maks. 3 cele.',
    'Rezultaty przypisuje się do celów („Ad 1.”, „Ad 2.”) i uzupełnia o produkty oraz mierniki.',
    'Przy każdym działaniu podaje się miejsce, termin, liczbę odbiorców, osobę odpowiedzialną i kalkulację kosztu (ilość × cena).',
    'Pracę społeczną i wolontariat opisuje się z liczbą godzin i wyceną.',
  ],
  rules: [
    { id: 'cele', check: 'maxGoals', value: 3, label: 'Nie więcej niż 3 cele.' },
    { id: 'dzialania', check: 'minActivities', value: 2, label: 'Co najmniej 2 działania oprócz rekrutacji, promocji i zarządzania.' },
    { id: 'grant', check: 'grantMatchesRequest', label: 'Suma kosztów z mikrodotacji powinna odpowiadać wnioskowanej kwocie.' },
  ],
  sections: [
    { id: 'A', title: 'A. Organizacja pozarządowa lub opiekun grupy nieformalnej', fields: [
      { id: 'opiekun', label: 'Nazwa, forma prawna, adres, NIP, REGON, KRS organizacji lub opiekuna', instruction: 'Grupa nieformalna wpisuje dane organizacji-opiekuna.', type: 'long', required: true, profile: ['name', 'orgType', 'address', 'nip', 'regon', 'registrationNumber'] },
      { id: 'reprezentacja', label: 'Osoby upoważnione do reprezentacji (imię i nazwisko, telefon, e-mail)', type: 'short', required: true, profile: ['representatives'] },
    ] },
    { id: 'B', title: 'B. Grupa nieformalna (min. 3 osoby)', fields: [
      { id: 'grupa', label: 'Nazwa grupy i skład: imię i nazwisko, adres, telefon, e-mail (lider na pierwszym miejscu)', instruction: 'Dane osobowe wpisujesz samodzielnie – nie przechowujemy ich w profilu.', type: 'manual', required: false },
    ] },
    { id: 'C', title: 'C. Krótka informacja o organizacji / grupie', fields: [
      { id: 'informacja', label: 'Co robicie lub co już zrobiliście? Czy projekt kontynuuje wcześniejsze działania?', instruction: 'Grupa bez wspólnego dorobku opisuje, co dla społeczności zrobili poszczególni członkowie.', type: 'long', required: true, blocks: ['team'] },
    ] },
    { id: 'D', title: 'D. Opis zadania', fields: [
      { id: 'tytul', label: '1. Tytuł projektu', type: 'short', required: true, blocks: ['title'] },
      { id: 'termin', label: '2. Czas i miejsce realizacji', type: 'dates', required: true },
      { id: 'cele', label: '3. Zakładane cele projektu (maks. 3)', instruction: 'Wzrost [czego] wśród [ilu] [kogo] z [miejscowości] w okresie od … do … poprzez [działanie].', type: 'long', required: true, blocks: ['objectives'] },
      { id: 'uczestnicy', label: '4. Kim są uczestnicy i w jakiej liczbie? Dlaczego ta grupa? Jak ich zrekrutujecie?', type: 'long', required: true, blocks: ['target'] },
      { id: 'dzialania', label: '5. Działania (min. 2) z miejscem, terminem, liczbą odbiorców, osobą odpowiedzialną i kalkulacją kosztów', type: 'budget', budgetLayout: 'activity-calc', required: true },
      { id: 'rezultaty', label: '6. Rezultaty w odniesieniu do celów, produkty i mierniki', type: 'long', required: true, blocks: ['results', 'indicators'] },
      { id: 'praca-spoleczna', label: '7. Praca społeczna, wolontariusze, partnerzy – liczba godzin i wycena', type: 'long', required: true, blocks: ['volunteering', 'partners'] },
      { id: 'promocja', label: '8. Jak będziecie promować projekt? Kto się tym zajmie?', type: 'long', required: true, blocks: ['communication'] },
    ] },
    { id: 'E', title: 'E. Oświadczenia', fields: [
      consent('o-przeznaczenie', 'Środki zostaną wykorzystane zgodnie z przeznaczeniem; w razie odstąpienia lub niewłaściwego wykorzystania zwrócimy mikrodotację z odsetkami.'),
      consent('o-zysk', 'Projekt nie będzie generował zysku.'),
      consent('o-dane', 'Przyjmuję do wiadomości zasady przetwarzania danych osobowych.'),
    ] },
  ],
}

/** Uproszczone sprawozdanie z realizacji zadania publicznego (art. 19a) – wzór z rozporządzenia (poz. 2055) z instrukcją. */
const SPRAWOZDANIE_19A: FormTemplate = {
  id: 'sprawozdanie-19a', name: 'Uproszczone sprawozdanie z realizacji zadania (art. 19a)', short: 'Sprawozdanie 19a',
  basedOn: 'Wzór uproszczonego sprawozdania (zał. nr 2 do rozporządzenia z 24.10.2018, Dz.U. 2018 poz. 2055) z instrukcją wypełniania',
  kind: 'sprawozdanie', draftSaving: true, language: 'pl',
  notes: [
    'Sprawozdanie musi być kompletne (wszystkie pola, osiągnięte cele i rezultaty) i prawidłowe: właściwy formularz, termin, podpisy, spójność z ofertą i umową, brak błędów rachunkowych.',
    'Nie załącza się kopii dokumentów księgowych – muszą być opisane i przechowywane zgodnie z umową.',
    'Wydatki faktyczne wpisz przy pozycjach budżetu w bazie treści.',
  ],
  rules: [],
  sections: [
    { id: 'I', title: 'I. Podstawowe informacje', fields: [
      { id: 'zleceniobiorca', label: '1. Nazwa zleceniobiorcy', type: 'short', required: true, profile: ['name'] },
      { id: 'krs', label: '2. Numer KRS / innej ewidencji', type: 'short', required: true, profile: ['registrationNumber'] },
      { id: 'tytul', label: '3. Tytuł zadania publicznego', type: 'short', required: true, blocks: ['title'] },
      { id: 'umowa', label: '4. Data zawarcia i numer umowy', type: 'manual', required: true },
      { id: 'termin', label: '5. Termin realizacji (zgodnie z umową)', type: 'manual', required: true },
    ] },
    { id: 'II', title: 'II. Opis wykonania zadania', fields: [
      { id: 'opis', label: '1. Syntetyczny opis wykonanego zadania: osiągnięty cel, miejsce, odbiorcy (liczba, wiek), wykorzystany wkład osobowy i rzeczowy', type: 'long', required: true, reportFrom: 'activities', reference: ['objectives', 'target', 'activities'] },
      { id: 'rezultaty', label: '2. Osiągnięte rezultaty i sposób ich weryfikacji', type: 'long', required: true, reportFrom: 'indicators', reference: ['indicators', 'results'] },
    ] },
    { id: 'III', title: 'III. Zestawienie wydatków', fields: [{ id: 'wydatki', label: 'Wydatki zgodnie z umową i faktycznie poniesione', type: 'budget', budgetLayout: 'grant-other-actual', required: true }] },
    { id: 'IV', title: 'Oświadczenia', fields: [
      consent('o-zakres', 'Zadanie zostało zrealizowane wyłącznie w zakresie działalności pożytku publicznego zleceniobiorcy.'),
      consent('o-prawda', 'Wszystkie informacje w sprawozdaniu są zgodne z aktualnym stanem prawnym i faktycznym.'),
    ] },
  ],
}

/** Korekta oferty po przyznaniu dotacji niższej niż wnioskowana – skorygowany harmonogram i kalkulacja kosztów. */
const KOREKTA: FormTemplate = {
  id: 'korekta-2018', name: 'Korekta oferty po przyznaniu niższej dotacji', short: 'Korekta oferty',
  basedOn: 'Wzór korekty oferty realizacji zadania publicznego (skorygowany opis i kalkulacja kosztów) stosowany przez gminę',
  kind: 'korekta', draftSaving: true, language: 'pl',
  notes: [
    'Gdy przyznana dotacja jest niższa niż wnioskowana, organ prosi o korektę: zaktualizowany harmonogram i kosztorys.',
    'Zmniejsz pozycje budżetu lub ogranicz zakres działań tak, by suma „z dotacji” równała się przyznanej kwocie – i opisz to w skorygowanym planie.',
    'Rezultaty powinny odpowiadać nowemu zakresowi – sprawdź blok „Wskaźniki”.',
  ],
  rules: [{ id: 'przyznana', check: 'grantMatchesAward', label: 'Suma kosztów z dotacji musi równać się przyznanej kwocie.' }],
  sections: [
    { id: 'I', title: 'I. Podstawowe informacje', fields: [
      { id: 'organ', label: '1. Organ administracji publicznej', type: 'manual', required: true },
      { id: 'tytul', label: '3. Tytuł zadania publicznego', type: 'short', required: true, blocks: ['title'] },
      { id: 'oferent', label: '4. Nazwa oferenta', type: 'short', required: true, profile: ['name'] },
      { id: 'kwota-przyznana', label: 'Kwota przyznanej dotacji (zł)', type: 'manual', required: true },
    ] },
    { id: 'II', title: 'II. Skorygowany opis zadania', fields: [
      { id: 'termin', label: '1. Termin realizacji', type: 'dates', required: true },
      { id: 'plan', label: '2. Skorygowany plan i harmonogram działań', instruction: 'Nazwa działania, opis, grupa docelowa, termin, zakres realizowany przez podwykonawcę.', type: 'long', required: true, blocks: ['activities', 'timeline'] },
    ] },
    { id: 'III', title: 'III. Skorygowana kalkulacja kosztów', fields: [
      { id: 'kosztorys', label: 'V.A Zestawienie kosztów', type: 'budget', budgetLayout: 'by-activity', required: true },
      { id: 'zrodla', label: 'V.B Źródła finansowania', type: 'budget', budgetLayout: 'grant-other', required: true },
    ] },
  ],
}

/** Erasmus+ – małe partnerstwa (KA210): ten sam formularz w sektorach szkolnym, młodzieżowym, edukacji dorosłych, VET i sporcie. */
const KA210: FormTemplate = {
  id: 'erasmus-ka210', name: 'Erasmus+ – małe partnerstwa (KA210, wariant sektora)', short: 'Erasmus+ KA210',
  basedOn: 'Formularze Small-scale partnerships KA210-SCH (edukacja szkolna) i KA210-YOU (młodzież), Erasmus+ Call 2027 – identyczna struktura w różnych sektorach',
  kind: 'ue', draftSaving: true, language: 'pl',
  notes: [
    'Jeden formularz dla wielu sektorów – wybierz sektor (pole „Sektor”). Pytania są takie same.',
    'Wymagane są co najmniej dwie organizacje z dwóch różnych krajów programu – partner zagraniczny jest warunkiem formalnym.',
    'Budżet to ryczałt (lump sum, np. 30 000 lub 60 000 EUR) rozdzielany na działania – przy każdym działaniu trzeba uzasadnić przypisaną kwotę.',
    'Formularz można wypełnić po polsku, ale streszczenie trzeba też przetłumaczyć na angielski (publikowane na platformie rezultatów).',
  ],
  rules: [
    { id: 'partner', check: 'internationalPartner', label: 'Partnerstwo co najmniej dwóch organizacji z dwóch różnych krajów programu.' },
    { id: 'lang', check: 'language', value: 'en', label: 'Streszczenie projektu wymaga tłumaczenia na angielski.' },
    { id: 'autor', check: 'authorship', label: 'Treść wniosku musi być autorstwa wnioskodawcy i partnerów.' },
  ],
  sections: [
    { id: 'kontekst', title: 'Kontekst', fields: [
      { id: 'sektor', label: 'Sektor (Field)', type: 'choice', options: ['Edukacja szkolna (SCH)', 'Młodzież (YOU)', 'Edukacja dorosłych (ADU)', 'Kształcenie zawodowe (VET)', 'Sport (SPO)'], required: true },
      { id: 'tytul', label: 'Tytuł projektu', type: 'short', required: true, blocks: ['title'] },
      { id: 'termin', label: 'Data rozpoczęcia, czas trwania, data zakończenia', type: 'dates', required: true },
      { id: 'ryczalt', label: 'Kwota ryczałtu (EUR)', instruction: 'Wybierz jedną z kwot ryczałtu dostępnych w Przewodniku po programie.', type: 'manual', required: true },
      { id: 'priorytety', label: 'Priorytety i tematy', instruction: 'Najważniejszy priorytet, do 2 dodatkowych i do 3 tematów – wybór w systemie.', type: 'manual', required: true },
    ] },
    { id: 'opis', title: 'Opis projektu', fields: [
      { id: 'cele', label: 'Konkretne cele i rezultaty; związek z wybranymi priorytetami', type: 'long', required: true, blocks: ['objectives', 'results'] },
      { id: 'grupy', label: 'Grupy docelowe i ich zdiagnozowane potrzeby', type: 'long', required: true, blocks: ['target', 'problem'] },
      { id: 'motywacja', label: 'Motywacja – dlaczego projekt powinien zostać sfinansowany?', type: 'long', required: true, blocks: ['problem'] },
      { id: 'potrzeby-org', label: 'Jak projekt odpowiada na potrzeby i cele organizacji uczestniczących i grup docelowych?', type: 'long', required: true, blocks: ['objectives', 'team'] },
      { id: 'korzysci', label: 'Korzyści ze współpracy z partnerami zagranicznymi', type: 'long', required: true, blocks: ['partners'] },
      { id: 'horyzontalne', label: 'Włączanie i różnorodność, zrównoważony rozwój, wymiar cyfrowy, partycypacja obywatelska', type: 'long', required: true, blocks: ['equality', 'environment', 'community'] },
    ] },
    { id: 'partnerstwo', title: 'Organizacje i współpraca', fields: [
      { id: 'organizacje', label: 'Wnioskodawca i partnerzy (OID, nazwa, kraj, miasto)', instruction: 'Numery OID z systemu rejestracji organizacji.', type: 'manual', required: true },
      { id: 'jak-powstalo', label: 'Jak powstało partnerstwo i co wnosi każdy partner?', type: 'long', required: true, blocks: ['partners'] },
      { id: 'zarzadzanie', label: 'Zarządzanie projektem, współpraca i komunikacja między partnerami', type: 'long', required: true, blocks: ['management'] },
      { id: 'platformy', label: 'Wykorzystanie platform Erasmus+ (np. eTwinning, EPALE, European Youth Portal)', type: 'manual', required: false },
      { id: 'zadania', label: 'Zadania i obowiązki każdego partnera', type: 'long', required: true, blocks: ['partners', 'team'] },
    ] },
    { id: 'dzialania', title: 'Działania', fields: [{ id: 'dzialania', label: 'Szczegóły działań: miejsce, daty, organizacja prowadząca, treść, grupa docelowa, związek z celami, rezultaty, kwota i jej uzasadnienie', type: 'budget', budgetLayout: 'activity-lumpsum', required: true }] },
    { id: 'wplyw', title: 'Wpływ i kontynuacja', fields: [
      { id: 'pomiar', label: 'Jak sprawdzicie, czy osiągnęliście cele?', type: 'long', required: true, blocks: ['indicators'] },
      { id: 'rozwoj', label: 'Wpływ na długofalowy rozwój organizacji; kontynuacja po projekcie', type: 'long', required: true, blocks: ['sustainability'] },
      { id: 'upowszechnianie', label: 'Upowszechnianie rezultatów – w partnerstwie, lokalnie i szerzej; kto jeszcze skorzysta', type: 'long', required: true, blocks: ['communication'] },
    ] },
    { id: 'streszczenie', title: 'Streszczenie (publiczne) – także po angielsku', fields: [
      { id: 's-cele', label: 'Cele: co chcecie osiągnąć?', type: 'long', required: true, blocks: ['objectives'] },
      { id: 's-realizacja', label: 'Realizacja: jakie działania?', type: 'long', required: true, blocks: ['activities'] },
      { id: 's-rezultaty', label: 'Rezultaty: czego oczekujecie?', type: 'long', required: true, blocks: ['results'] },
    ] },
    { id: 'warunki', title: 'Warunki złożenia wniosku', fields: [
      consent('o-wartosci', 'Przestrzegamy wartości UE (art. 2 TUE, art. 21 Karty praw podstawowych).'),
      consent('o-sankcje', 'Nie podlegamy sankcjom ani środkom ograniczającym UE.'),
      consent('o-autorstwo', 'Wniosek zawiera oryginalną treść autorstwa wnioskodawcy i partnerów; nikt z zewnątrz nie był opłacany za jego przygotowanie.'),
      consent('o-dane', 'Przyjmujemy do wiadomości zasady przetwarzania danych.'),
    ] },
  ],
}

/**
 * PROO 1a (edycja 2027) – rubryki odtworzone ze spisu treści i opisu w Podręczniku Wnioskodawcy (NIW-CRSO).
 * W bazie wiedzy nie ma wzoru formularza z Systemu Obsługi Dotacji – limity znaków nie są znane, więc ich nie podajemy.
 */
const PROO_1A: FormTemplate = {
  id: 'proo-1a', name: 'PROO 1a – wniosek (rubryki z Podręcznika Wnioskodawcy 2027)', short: 'PROO 1a',
  basedOn: 'Podręcznik Wnioskodawcy PROO 1a – edycja 2027 (NIW-CRSO): rozdz. III – opis potrzeb, działania, rezultaty i wskaźniki, charakterystyka oferenta, budżet',
  kind: 'urzedowy', draftSaving: true, language: 'pl',
  notes: [
    'Wniosek składa się wyłącznie w Systemie Obsługi Dotacji (SOD) – tu przygotowujesz treści do przeklejenia.',
    'Struktura odtworzona z opisu w podręczniku, nie z wzoru formularza: porównaj nazwy pól i limity w SOD.',
    'Dotacja PROO 1a wspiera rozwój instytucjonalny organizacji – diagnoza dotyczy potrzeb organizacji, nie tylko odbiorców.',
  ],
  rules: [
    { id: 'zakres', check: 'grantRange', value: '30000-50000', label: 'Ścieżka 1: dotacja od 30 000 zł do 50 000 zł (Podręcznik, rozdz. 6.1).' },
    { id: 'grant', check: 'grantMatchesRequest', label: 'Suma kosztów „z dotacji” powinna odpowiadać wnioskowanej kwocie.' },
  ],
  sections: [
    { id: '1', title: '1. Opis potrzeb Wnioskodawcy (diagnoza)', fields: [
      { id: 'diagnoza', label: '1. Opis potrzeb Wnioskodawcy – własna wiedza, dane, opinie otoczenia/interesariuszy', instruction: 'Kryterium 1 – diagnoza sytuacji (25 pkt).', type: 'long', required: true, blocks: ['problem'] },
    ] },
    { id: '2', title: '2. Działania i ich uzasadnienie', fields: [
      { id: 'dzialania', label: '2. Działania i ich uzasadnienie', instruction: 'Jakie działania zostaną podjęte w ramach dotacji i dlaczego – w terminie realizacji zadania.', type: 'long', required: true, blocks: ['objectives', 'activities'], headings: ['Cele', 'Działania'] },
      { id: 'harmonogram', label: 'Harmonogram działań', type: 'long', required: true, blocks: ['timeline'] },
    ] },
    { id: '3', title: '3. Rezultaty', fields: [
      { id: 'rezultaty', label: '3.1. Opis rezultatów', instruction: 'Kryterium 3 – wpływ na interesariuszy i organizację (20 pkt).', type: 'long', required: true, blocks: ['results', 'sustainability'], headings: ['Rezultaty', 'Trwałość'] },
      { id: 'wskazniki', label: '3.2. Wskaźniki rezultatu (wartość docelowa, sposób monitorowania)', type: 'long', required: true, blocks: ['indicators'] },
    ] },
    { id: '4', title: '4. Promocja wsparcia udzielonego w ramach PROO', fields: [
      { id: 'promocja', label: '4. Promocja wsparcia', type: 'long', required: false, blocks: ['communication'] },
    ] },
    { id: '5', title: '5. Charakterystyka oferenta', fields: [
      { id: 'doswiadczenie', label: '5.1. Informacja o wcześniejszej działalności oferenta', type: 'long', required: true, blocks: ['team'] },
      { id: 'zarzadzanie', label: '5.3. Zarządzanie realizacją zaplanowanych działań (w tym ryzyka)', instruction: 'Kryterium 4 – wykonalność (20 pkt).', type: 'long', required: true, blocks: ['management', 'risks'], headings: ['Zarządzanie', 'Ryzyka'] },
    ] },
    { id: '6', title: '6. Budżet', fields: [
      { id: 'kosztorys', label: '6.3. Budżet realizacji zadania', instruction: 'Kryterium 5 – zasadność wydatków (10 pkt).', type: 'budget', budgetLayout: 'by-activity', required: true },
      { id: 'uzasadnienie', label: 'Uzasadnienie kosztów', type: 'long', required: true, blocks: ['budget'] },
    ] },
  ],
}

export const FORM_TEMPLATES: FormTemplate[] = [OGOLNY, PROO_1A, ONLINE, MALY_GRANT, MIKRODOTACJA, OFERTA_19A, OFERTA_2018, EFS, UE, ESC30, KA210, KOREKTA, SPRAWOZDANIE, SPRAWOZDANIE_19A]

/** Szablony wniosków (bez sprawozdań). */
export const APPLICATION_FORMS = FORM_TEMPLATES.filter((f) => f.kind !== 'sprawozdanie' && f.kind !== 'korekta')

/** Dokumenty po przyznaniu grantu (korekta, sprawozdania). */
export const FOLLOW_UP_FORMS = FORM_TEMPLATES.filter((f) => f.kind === 'sprawozdanie' || f.kind === 'korekta')

import { getLiveForm } from '@/lib/live/adapter'
export const getForm = (id: string | undefined) => FORM_TEMPLATES.find((f) => f.id === id) ?? getLiveForm(id) ?? OGOLNY

/** Wszystkie bloki treści, które dany formularz wykorzystuje. */
export function blocksUsedBy(form: FormTemplate) {
  const used = new Set(form.sections.flatMap((s) => s.fields.flatMap((f) => f.blocks ?? [])))
  if (form.sections.some((s) => s.fields.some((f) => f.type === 'budget'))) used.add('budget')
  return SECTIONS.filter((s) => used.has(s.id))
}
