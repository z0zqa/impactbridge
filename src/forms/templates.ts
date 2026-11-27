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
  basedOn: 'Instrukcja wypełnienia uproszczonej oferty realizacji zadania publicznego (art. 19a) oraz wzór zaktualizowanej kalkulacji kosztów',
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

export const FORM_TEMPLATES: FormTemplate[] = [OGOLNY, ONLINE, OFERTA_19A, OFERTA_2018, EFS, UE]

export const getForm = (id: string | undefined) => FORM_TEMPLATES.find((f) => f.id === id) ?? OGOLNY

/** Wszystkie bloki treści, które dany formularz wykorzystuje. */
export function blocksUsedBy(form: FormTemplate) {
  const used = new Set(form.sections.flatMap((s) => s.fields.flatMap((f) => f.blocks ?? [])))
  if (form.sections.some((s) => s.fields.some((f) => f.type === 'budget'))) used.add('budget')
  return SECTIONS.filter((s) => used.has(s.id))
}
