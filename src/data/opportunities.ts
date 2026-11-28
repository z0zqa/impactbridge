import { zakatekOpportunities } from './demoZakatek'
import type { Opportunity } from '@/types'
import { isoFromToday, monthFromToday } from '@/lib/format'
import { KB_OPPORTUNITIES } from '@/knowledge/adapter'
import { getLiveOpportunity } from '@/lib/live/adapter'

/**
 * ⚠️ WSZYSTKIE NABORY PONIŻEJ SĄ FIKCYJNE.
 * Nazwy programów, grantodawców, kwoty i zasady zostały wymyślone na potrzeby
 * demonstracji. Daty liczone są względem dnia uruchomienia aplikacji,
 * aby scenariusz demo działał niezależnie od daty prezentacji.
 *
 * Docelowo dane będą pochodzić z bazy zweryfikowanych naborów
 * (patrz docs/ARCHITECTURE.md → „Baza naborów”), z polami sourceUrl,
 * sourceDocuments i lastVerified wypełnianymi przez redakcję.
 */
export const OPPORTUNITIES: Opportunity[] = [
  {
    id: 'aktywne-dziecinstwo',
    formId: 'online-fundacja',
    isDemo: true,
    name: 'Aktywne Dzieciństwo – granty na ruch i naukę',
    funder: 'Fundacja Pole Możliwości',
    funderType: 'fundacja',
    shortDescription:
      'Wsparcie lokalnych projektów, które zachęcają dzieci do aktywności fizycznej i uczą praktycznych umiejętności.',
    description:
      'Program wspiera inicjatywy, które dają dzieciom w wieku 6–15 lat przestrzeń do ruchu, eksperymentowania i nauki przez działanie. Szczególnie premiowane są projekty realizowane wspólnie z mieszkańcami i wykorzystujące niewykorzystane przestrzenie lokalne.',
    status: 'otwarty',
    deadline: isoFromToday(38),
    minGrant: 10000,
    maxGrant: 50000,
    eligibleApplicants: [
      { type: 'fundacja', mode: 'direct' },
      { type: 'stowarzyszenie', mode: 'direct' },
      { type: 'stowarzyszenie_zwykle', mode: 'direct' },
      { type: 'grupa_nieformalna', mode: 'with_partner', note: 'Wniosek składa zarejestrowana organizacja partnerska (fundacja lub stowarzyszenie), a grupa nieformalna jest realizatorem działań.' },
      { type: 'inna', mode: 'not_eligible' },
    ],
    geography: { scope: 'cała Polska', note: 'Projekty z całej Polski.' },
    areas: ['dzieci', 'sport', 'edukacja', 'spolecznosc', 'zdrowie'],
    priorities: [
      'Aktywność fizyczna dzieci w ich najbliższym otoczeniu',
      'Nauka praktycznych umiejętności przez działanie',
      'Zagospodarowanie niewykorzystanych przestrzeni lokalnych',
      'Zaangażowanie wolontariuszy i rodziców',
    ],
    keywords: ['dzieci', 'rower', 'ruch', 'aktywn', 'warsztat', 'umiejętn', 'przestrze', 'wolontari', 'sąsiedz'],
    ownContribution: { required: true, minPercent: 10, allowNonFinancial: true, note: 'Min. 10% wartości projektu. Dopuszczalny wkład niefinansowy (praca wolontariuszy, użyczenie sprzętu lub lokalu).' },
    minDurationMonths: 3,
    maxDurationMonths: 10,
    latestEnd: monthFromToday(16),
    eligibleCosts: ['Zakup sprzętu i narzędzi niezbędnych do realizacji działań', 'Materiały warsztatowe i części zamienne', 'Drobne prace adaptacyjne (do 40% budżetu)', 'Wynagrodzenia instruktorów', 'Promocja projektu', 'Ubezpieczenie uczestników'],
    ineligibleCosts: ['Zakup nieruchomości', 'Koszty działalności bieżącej niezwiązanej z projektem', 'Nagrody pieniężne', 'Koszty poniesione przed podpisaniem umowy'],
    requiredDocuments: [
      { id: 'statut', name: 'Statut lub KRS organizacji składającej wniosek', mandatory: true, note: 'W przypadku grupy nieformalnej – dokumenty organizacji partnerskiej.' },
      { id: 'porozumienie', name: 'Porozumienie o współpracy z organizacją partnerską', mandatory: true, note: 'Dotyczy grup nieformalnych.' },
      { id: 'zgoda-lokal', name: 'Zgoda właściciela / zarządcy na korzystanie z lokalu lub terenu', mandatory: true },
      { id: 'budzet', name: 'Szczegółowy budżet projektu (wzór programu)', mandatory: true },
      { id: 'list-poparcia', name: 'Listy poparcia od lokalnych instytucji', mandatory: false },
    ],
    manualRequirements: [
      { id: 'lokal', label: 'Prawo do korzystania z miejsca realizacji projektu', mandatory: true, hint: 'Potrzebna jest pisemna zgoda właściciela lub zarządcy (np. spółdzielni, gminy).' },
      { id: 'partner-zgoda', label: 'Pisemna zgoda organizacji partnerskiej', mandatory: true, hint: 'Partner podpisuje wniosek i odpowiada za rozliczenie grantu.', appliesTo: ['grupa_nieformalna'] },
    ],
    evaluationCriteria: [
      { id: 'potrzeba', name: 'Trafność diagnozy potrzeb dzieci', maxPoints: 25, description: 'Czy problem jest opisany konkretnie i lokalnie, z podaniem źródeł wiedzy.', keywords: ['dzieci', 'potrzeb', 'osiedl', 'rozmow', 'ankiet'], sections: ['problem', 'target'] },
      { id: 'aktywnosc', name: 'Aktywność fizyczna i nauka przez działanie', maxPoints: 25, description: 'Czy działania angażują dzieci do ruchu i praktycznej nauki.', keywords: ['rower', 'ruch', 'warsztat', 'samodzieln', 'aktywn'], sections: ['activities', 'objectives'] },
      { id: 'spolecznosc', name: 'Zaangażowanie społeczności lokalnej', maxPoints: 20, description: 'Udział wolontariuszy, rodziców i sąsiadów.', keywords: ['wolontari', 'rodzic', 'sąsiad', 'mieszkańc'], sections: ['activities', 'team'] },
      { id: 'mierzalnosc', name: 'Mierzalność rezultatów', maxPoints: 15, description: 'Czy rezultaty i wskaźniki są konkretne i weryfikowalne.', keywords: ['wskaźnik', 'liczba', 'lista obecności', 'ankiet'], sections: ['results', 'indicators'] },
      { id: 'budzet', name: 'Racjonalność budżetu', maxPoints: 15, description: 'Spójność kosztów z działaniami.', keywords: ['koszt', 'zakup', 'remont', 'narzędzi'], sections: ['budget'] },
    ],
    applicationInstructions: [
      'Wniosek składa się przez generator wniosków programu (w demo – brak rzeczywistego generatora).',
      'Grupy nieformalne składają wniosek za pośrednictwem organizacji partnerskiej.',
      'Do wniosku należy dołączyć skany wymaganych załączników w formacie PDF.',
      'Wniosek musi zostać podpisany przez osoby upoważnione do reprezentacji organizacji składającej.',
    ],
    sectionGuidance: {
      problem: 'Komisja oczekuje opisu sytuacji dzieci w Waszej okolicy – unikaj ogólnych danych krajowych.',
      activities: 'Premiowane są działania, w których dzieci aktywnie uczestniczą, a nie tylko się przyglądają.',
      budget: 'Prace adaptacyjne mogą stanowić maksymalnie 40% budżetu.',
    },
    sourceUrl: 'https://example.org/demo/aktywne-dziecinstwo',
    sourceDocuments: [
      { name: 'Regulamin programu (przykładowy dokument – nie istnieje)', url: 'https://example.org/demo/aktywne-dziecinstwo/regulamin' },
      { name: 'Wzór budżetu (przykładowy dokument – nie istnieje)', url: 'https://example.org/demo/aktywne-dziecinstwo/budzet' },
    ],
    lastVerified: isoFromToday(-3),
  },
  {
    id: 'sasiedzka-przestrzen',
    formId: 'ib-ogolny',
    isDemo: true,
    name: 'Sąsiedzka Przestrzeń – adaptacja miejsc spotkań',
    funder: 'Fundacja Korporacyjna Most Dobra',
    funderType: 'fundacja korporacyjna',
    shortDescription:
      'Granty na przywracanie do życia niewykorzystanych lokali i tworzenie w nich miejsc aktywności sąsiedzkiej.',
    description:
      'Program finansuje adaptację pustych lokali, pawilonów i kiosków na otwarte miejsca aktywności mieszkańców. Grupy nieformalne mogą składać wnioski samodzielnie, wskazując pełnomocnika i co najmniej trzy pełnoletnie osoby.',
    status: 'planowany',
    opensAt: isoFromToday(30),
    deadline: isoFromToday(65),
    minGrant: 15000,
    maxGrant: 40000,
    eligibleApplicants: [
      { type: 'fundacja', mode: 'direct' },
      { type: 'stowarzyszenie', mode: 'direct' },
      { type: 'stowarzyszenie_zwykle', mode: 'direct' },
      { type: 'grupa_nieformalna', mode: 'direct', note: 'Min. 3 pełnoletnie osoby; grupa wskazuje pełnomocnika. Grant wypłacany jest na rzecz grupy po podpisaniu umowy przez wszystkich członków.' },
      { type: 'inna', mode: 'not_eligible' },
    ],
    geography: { scope: 'cała Polska', note: 'Cała Polska.' },
    areas: ['spolecznosc', 'wlaczenie', 'dzieci', 'seniorzy', 'kultura'],
    priorities: [
      'Adaptacja niewykorzystanych lokali na miejsca sąsiedzkie',
      'Otwartość i bezpłatny dostęp dla mieszkańców',
      'Trwałość miejsca po zakończeniu grantu',
    ],
    keywords: ['kiosk', 'lokal', 'pawilon', 'sąsiedz', 'adaptac', 'remont', 'miejsce spotkań', 'mieszkańc'],
    ownContribution: { required: false, minPercent: 0, allowNonFinancial: true, note: 'Wkład własny nie jest wymagany, ale jest dodatkowo punktowany.' },
    minDurationMonths: 4,
    maxDurationMonths: 12,
    latestEnd: monthFromToday(20),
    eligibleCosts: ['Remont i adaptacja lokalu (do 60% budżetu)', 'Wyposażenie miejsca', 'Materiały do zajęć', 'Koordynacja projektu (do 10% budżetu)', 'Promocja'],
    ineligibleCosts: ['Czynsz za lokal dłuższy niż okres projektu', 'Zakup pojazdów', 'Wynagrodzenia stałego personelu'],
    requiredDocuments: [
      { id: 'oswiadczenie-grupy', name: 'Oświadczenie członków grupy nieformalnej z wyborem pełnomocnika', mandatory: true, note: 'Dotyczy grup nieformalnych.' },
      { id: 'zgoda-lokal', name: 'Zgoda właściciela lokalu na adaptację i użytkowanie przez min. 2 lata', mandatory: true },
      { id: 'kosztorys', name: 'Kosztorys prac adaptacyjnych', mandatory: true },
      { id: 'zdjecia', name: 'Zdjęcia lokalu przed adaptacją', mandatory: true },
    ],
    manualRequirements: [
      { id: 'lokal-2lata', label: 'Zgoda na użytkowanie lokalu przez co najmniej 2 lata', mandatory: true, hint: 'Zapytaj właściciela kiosku (spółdzielnię / gminę) o umowę użyczenia lub najmu.' },
      { id: 'pelnoletni', label: 'Co najmniej 3 pełnoletnie osoby w grupie', mandatory: true, hint: 'Każdy członek grupy podpisuje oświadczenie.', appliesTo: ['grupa_nieformalna'] },
    ],
    evaluationCriteria: [
      { id: 'miejsce', name: 'Potencjał miejsca dla społeczności', maxPoints: 30, description: 'Jak nowe miejsce odpowie na potrzeby mieszkańców.', keywords: ['mieszkańc', 'sąsiad', 'miejsce', 'spotka', 'kiosk'], sections: ['problem', 'objectives'] },
      { id: 'otwartosc', name: 'Otwartość i dostępność', maxPoints: 20, description: 'Bezpłatny i regularny dostęp dla mieszkańców.', keywords: ['bezpłatn', 'otwart', 'dyżur', 'dostęp'], sections: ['activities'] },
      { id: 'trwalosc', name: 'Trwałość', maxPoints: 30, description: 'Plan funkcjonowania miejsca po zakończeniu grantu.', keywords: ['po zakończeniu', 'kontynu', 'trwał', 'odpowiada'], sections: ['sustainability'] },
      { id: 'budzet', name: 'Adekwatność kosztorysu', maxPoints: 20, description: 'Realność kosztów adaptacji.', keywords: ['kosztorys', 'remont', 'adaptac'], sections: ['budget'] },
    ],
    applicationInstructions: [
      'Nabór rozpocznie się w terminie wskazanym w ogłoszeniu (w demo – data fikcyjna).',
      'Wniosek wypełnia pełnomocnik grupy lub osoba reprezentująca organizację.',
      'Wymagana wizja lokalna przed podpisaniem umowy.',
    ],
    sectionGuidance: {
      sustainability: 'Kluczowe kryterium – opisz, kto będzie otwierał miejsce i dbał o nie po projekcie.',
      budget: 'Remont i adaptacja mogą stanowić maksymalnie 60% budżetu.',
    },
    sourceUrl: 'https://example.org/demo/sasiedzka-przestrzen',
    sourceDocuments: [{ name: 'Zapowiedź naboru (przykładowy dokument – nie istnieje)', url: 'https://example.org/demo/sasiedzka-przestrzen/zapowiedz' }],
    lastVerified: isoFromToday(-6),
  },
  {
    id: 'lokalne-iskry',
    formId: 'ib-ogolny',
    isDemo: true,
    name: 'Lokalne Iskry – mikrogranty sąsiedzkie',
    funder: 'Fundacja Wspólne Podwórko',
    funderType: 'fundacja',
    shortDescription:
      'Niewielkie granty na pierwsze projekty grup sąsiedzkich i młodych organizacji w trzech województwach.',
    description:
      'Mikrogranty dla osób, które dopiero zaczynają działać społecznie. Program oferuje także bezpłatne konsultacje przy pisaniu wniosku. Grupy nieformalne mogą składać wnioski bezpośrednio.',
    status: 'otwarty',
    deadline: isoFromToday(21),
    minGrant: 3000,
    maxGrant: 15000,
    eligibleApplicants: [
      { type: 'fundacja', mode: 'direct', note: 'Działające nie dłużej niż 3 lata.' },
      { type: 'stowarzyszenie', mode: 'direct', note: 'Działające nie dłużej niż 3 lata.' },
      { type: 'stowarzyszenie_zwykle', mode: 'direct' },
      { type: 'grupa_nieformalna', mode: 'direct', note: 'Min. 3 pełnoletnie osoby.' },
      { type: 'inna', mode: 'not_eligible' },
    ],
    geography: { scope: 'województwa', voivodeships: ['łódzkie', 'mazowieckie', 'wielkopolskie'], note: 'Tylko projekty realizowane w województwach: łódzkim, mazowieckim i wielkopolskim.' },
    areas: ['spolecznosc', 'kultura', 'edukacja', 'dzieci', 'srodowisko'],
    priorities: ['Pierwsze inicjatywy sąsiedzkie', 'Integracja mieszkańców', 'Działania oparte na wolontariacie'],
    keywords: ['sąsiedz', 'mieszkańc', 'integrac', 'wolontari', 'podwórk', 'osiedl'],
    ownContribution: { required: true, minPercent: 10, allowNonFinancial: true, note: 'Min. 10% wartości projektu, w dowolnej formie.' },
    minDurationMonths: 2,
    maxDurationMonths: 6,
    latestEnd: monthFromToday(12),
    eligibleCosts: ['Materiały i drobny sprzęt', 'Usługi zewnętrzne', 'Promocja', 'Poczęstunek dla uczestników wydarzeń'],
    ineligibleCosts: ['Prace remontowe i budowlane', 'Zakup sprzętu powyżej 3 000 zł za sztukę', 'Wynagrodzenia członków grupy'],
    requiredDocuments: [
      { id: 'oswiadczenie-grupy', name: 'Oświadczenie członków grupy nieformalnej', mandatory: true, note: 'Dotyczy grup nieformalnych.' },
      { id: 'budzet', name: 'Budżet projektu', mandatory: true },
    ],
    manualRequirements: [
      { id: 'pelnoletni', label: 'Co najmniej 3 pełnoletnie osoby w grupie', mandatory: true, hint: 'Każdy członek grupy podpisuje oświadczenie.', appliesTo: ['grupa_nieformalna'] },
    ],
    evaluationCriteria: [
      { id: 'integracja', name: 'Integracja mieszkańców', maxPoints: 40, description: 'Czy projekt łączy sąsiadów.', keywords: ['sąsiad', 'mieszkańc', 'integrac', 'wspóln'], sections: ['objectives', 'activities'] },
      { id: 'wolontariat', name: 'Wolontariat', maxPoints: 30, description: 'Zaangażowanie wolontariuszy.', keywords: ['wolontari'], sections: ['team'] },
      { id: 'realnosc', name: 'Realność planu', maxPoints: 30, description: 'Czy plan jest wykonalny w czasie i budżecie.', keywords: ['harmonogram', 'miesiąc', 'koszt'], sections: ['timeline', 'budget'] },
    ],
    applicationInstructions: ['Wniosek składa się online.', 'Przed złożeniem można skorzystać z bezpłatnej konsultacji (w demo – fikcyjnej).'],
    sectionGuidance: { budget: 'Prace remontowe są kosztem niekwalifikowanym.' },
    sourceUrl: 'https://example.org/demo/lokalne-iskry',
    sourceDocuments: [{ name: 'Regulamin mikrograntów (przykładowy dokument – nie istnieje)', url: 'https://example.org/demo/lokalne-iskry/regulamin' }],
    lastVerified: isoFromToday(-2),
  },
  {
    id: 'zielona-mobilnosc',
    formId: 'efs-sowa',
    isDemo: true,
    name: 'Zielona Mobilność w Regionie',
    funder: 'Regionalny Fundusz Klimatyczny',
    funderType: 'fundusz publiczny',
    shortDescription:
      'Dotacje na projekty promujące rower, komunikację zbiorową i edukację o zrównoważonym transporcie.',
    description:
      'Konkurs dla doświadczonych, zarejestrowanych organizacji pozarządowych z województw łódzkiego i mazowieckiego. Wymagany wkład własny finansowy oraz co najmniej rok działalności.',
    status: 'otwarty',
    deadline: isoFromToday(12),
    minGrant: 20000,
    maxGrant: 80000,
    eligibleApplicants: [
      { type: 'fundacja', mode: 'direct' },
      { type: 'stowarzyszenie', mode: 'direct' },
      { type: 'stowarzyszenie_zwykle', mode: 'not_eligible' },
      { type: 'grupa_nieformalna', mode: 'not_eligible', note: 'Program nie przewiduje udziału grup nieformalnych – również w partnerstwie.' },
      { type: 'inna', mode: 'not_eligible' },
    ],
    geography: { scope: 'województwa', voivodeships: ['łódzkie', 'mazowieckie'], note: 'Województwa łódzkie i mazowieckie.' },
    areas: ['mobilnosc', 'srodowisko', 'edukacja'],
    priorities: ['Promocja roweru jako codziennego środka transportu', 'Edukacja ekologiczna', 'Infrastruktura dla rowerzystów'],
    keywords: ['rower', 'transport', 'klimat', 'ekolog', 'mobilno', 'emisj'],
    ownContribution: { required: true, minPercent: 20, allowNonFinancial: false, note: 'Min. 20% wartości projektu – wyłącznie wkład finansowy.' },
    minDurationMonths: 6,
    maxDurationMonths: 18,
    latestEnd: monthFromToday(24),
    eligibleCosts: ['Infrastruktura rowerowa', 'Kampanie edukacyjne', 'Wynagrodzenia personelu projektu', 'Sprzęt'],
    ineligibleCosts: ['Podatek VAT podlegający odliczeniu', 'Koszty sprzed daty umowy'],
    requiredDocuments: [
      { id: 'krs', name: 'Aktualny odpis z KRS', mandatory: true },
      { id: 'sprawozdanie', name: 'Sprawozdanie finansowe za ostatni rok', mandatory: true },
      { id: 'wklad', name: 'Oświadczenie o zabezpieczeniu wkładu finansowego', mandatory: true },
    ],
    manualRequirements: [
      { id: 'staz', label: 'Co najmniej 12 miesięcy działalności od rejestracji', mandatory: true, hint: 'Weryfikowane na podstawie daty wpisu do KRS.', appliesTo: ['fundacja', 'stowarzyszenie'] },
    ],
    evaluationCriteria: [
      { id: 'klimat', name: 'Wpływ na zrównoważony transport', maxPoints: 40, description: 'Realna zmiana zachowań transportowych.', keywords: ['rower', 'transport', 'samochod', 'emisj'], sections: ['objectives', 'results'] },
      { id: 'doswiadczenie', name: 'Doświadczenie wnioskodawcy', maxPoints: 30, description: 'Zrealizowane projekty o podobnym charakterze.', keywords: ['zrealizowa', 'doświadcz', 'projekt'], sections: ['team'] },
      { id: 'budzet', name: 'Efektywność kosztowa', maxPoints: 30, description: 'Relacja kosztów do rezultatów.', keywords: ['koszt', 'efektywn'], sections: ['budget'] },
    ],
    applicationInstructions: ['Wniosek składa się elektronicznie z podpisem kwalifikowanym lub profilem zaufanym.', 'Ocena formalna trwa do 30 dni.'],
    sectionGuidance: {},
    sourceUrl: 'https://example.org/demo/zielona-mobilnosc',
    sourceDocuments: [{ name: 'Ogłoszenie konkursowe (przykładowy dokument – nie istnieje)', url: 'https://example.org/demo/zielona-mobilnosc/ogloszenie' }],
    lastVerified: isoFromToday(-9),
  },
  {
    id: 'kultura-na-osiedlu',
    formId: 'oferta-2018',
    isDemo: true,
    name: 'Kultura na Osiedlu',
    funder: 'Miejskie Centrum Inicjatyw Lokalnych',
    funderType: 'samorząd',
    shortDescription: 'Granty na wydarzenia kulturalne organizowane przez mieszkańców w przestrzeni osiedli.',
    description: 'Konkurs na wydarzenia kulturalne realizowane przez mieszkańców i organizacje. Edycja zakończona – kolejna planowana w przyszłym roku.',
    status: 'zamkniety',
    deadline: isoFromToday(-10),
    minGrant: 5000,
    maxGrant: 20000,
    eligibleApplicants: [
      { type: 'fundacja', mode: 'direct' },
      { type: 'stowarzyszenie', mode: 'direct' },
      { type: 'stowarzyszenie_zwykle', mode: 'direct' },
      { type: 'grupa_nieformalna', mode: 'direct' },
      { type: 'inna', mode: 'direct' },
    ],
    geography: { scope: 'województwa', voivodeships: ['łódzkie'], note: 'Tylko projekty realizowane w województwie łódzkim.' },
    areas: ['kultura', 'spolecznosc'],
    priorities: ['Wydarzenia kulturalne w przestrzeni osiedli', 'Udział mieszkańców w tworzeniu kultury'],
    keywords: ['kultur', 'festyn', 'koncert', 'wydarzen', 'osiedl'],
    ownContribution: { required: false, minPercent: 0, allowNonFinancial: true, note: 'Brak wymogu wkładu własnego.' },
    minDurationMonths: 1,
    maxDurationMonths: 6,
    latestEnd: monthFromToday(8),
    eligibleCosts: ['Honoraria artystów', 'Wynajem sprzętu nagłośnieniowego', 'Promocja'],
    ineligibleCosts: ['Zakup środków trwałych', 'Remonty'],
    requiredDocuments: [{ id: 'budzet', name: 'Budżet wydarzenia', mandatory: true }],
    manualRequirements: [],
    evaluationCriteria: [
      { id: 'kultura', name: 'Wartość kulturalna', maxPoints: 50, description: 'Jakość programu wydarzenia.', keywords: ['kultur', 'artyst', 'program'], sections: ['activities'] },
      { id: 'mieszkancy', name: 'Udział mieszkańców', maxPoints: 50, description: 'Zaangażowanie mieszkańców.', keywords: ['mieszkańc', 'sąsiad'], sections: ['target'] },
    ],
    applicationInstructions: ['Nabór zakończony.'],
    sectionGuidance: {},
    sourceUrl: 'https://example.org/demo/kultura-na-osiedlu',
    sourceDocuments: [],
    lastVerified: isoFromToday(-14),
  },
  {
    id: 'senior-w-ruchu',
    formId: 'oferta-2018',
    isDemo: true,
    name: 'Senior w Ruchu',
    funder: 'Fundacja Zdrowe Pokolenia',
    funderType: 'fundacja',
    shortDescription: 'Wsparcie zajęć ruchowych i profilaktyki zdrowotnej dla osób 60+.',
    description: 'Program dla zarejestrowanych organizacji prowadzących regularne zajęcia ruchowe i prozdrowotne dla seniorów.',
    status: 'otwarty',
    deadline: isoFromToday(45),
    minGrant: 5000,
    maxGrant: 30000,
    eligibleApplicants: [
      { type: 'fundacja', mode: 'direct' },
      { type: 'stowarzyszenie', mode: 'direct' },
      { type: 'stowarzyszenie_zwykle', mode: 'with_partner' },
      { type: 'grupa_nieformalna', mode: 'not_eligible' },
      { type: 'inna', mode: 'not_eligible' },
    ],
    geography: { scope: 'cała Polska', note: 'Cała Polska.' },
    areas: ['seniorzy', 'zdrowie', 'sport'],
    priorities: ['Regularna aktywność fizyczna osób 60+', 'Profilaktyka zdrowotna', 'Przeciwdziałanie samotności seniorów'],
    keywords: ['senior', '60+', 'zdrowi', 'profilakty', 'gimnasty'],
    ownContribution: { required: true, minPercent: 5, allowNonFinancial: true, note: 'Min. 5% – dowolna forma.' },
    minDurationMonths: 3,
    maxDurationMonths: 12,
    latestEnd: monthFromToday(18),
    eligibleCosts: ['Wynagrodzenia instruktorów', 'Wynajem sal', 'Sprzęt sportowy'],
    ineligibleCosts: ['Remonty', 'Zakup nieruchomości'],
    requiredDocuments: [{ id: 'statut', name: 'Statut organizacji', mandatory: true }],
    manualRequirements: [],
    evaluationCriteria: [
      { id: 'seniorzy', name: 'Odpowiedź na potrzeby seniorów', maxPoints: 60, description: '', keywords: ['senior'], sections: ['problem'] },
      { id: 'regularnosc', name: 'Regularność zajęć', maxPoints: 40, description: '', keywords: ['tydz', 'regularn'], sections: ['activities'] },
    ],
    applicationInstructions: ['Wniosek składa się online.'],
    sectionGuidance: {},
    sourceUrl: 'https://example.org/demo/senior-w-ruchu',
    sourceDocuments: [],
    lastVerified: isoFromToday(-5),
  },
]

/** Fikcyjne nabory scenariusza „Zielony Zakątek” – osobna lista, widoczna tylko w tym przykładzie. */
export const ZAKATEK_OPPORTUNITIES: Opportunity[] = zakatekOpportunities(OPPORTUNITIES[0])
export type DemoCase = 'rower' | 'zakatek'
/** Fikcyjne nabory danego przykładowego projektu. */
export const demoOpportunities = (c: DemoCase | undefined) => (c === 'zakatek' ? ZAKATEK_OPPORTUNITIES : OPPORTUNITIES)

/** Nabory demonstracyjne oraz nabory zbudowane z rekordów programów w bazie wiedzy (id z prefiksem „kb:”). */
export const getOpportunity = (id: string) => OPPORTUNITIES.find((o) => o.id === id) ?? ZAKATEK_OPPORTUNITIES.find((o) => o.id === id) ?? KB_OPPORTUNITIES.find((o) => o.id === id) ?? getLiveOpportunity(id)
export { KB_OPPORTUNITIES }

export const FUNDERS = Array.from(new Set(OPPORTUNITIES.map((o) => o.funder))).sort()

/** Neutralny kontekst dla bazy treści edytowanej poza konkretnym naborem (bez kryteriów i wymogów). */
export const NEUTRAL_OPPORTUNITY: Opportunity = {
  ...OPPORTUNITIES[0],
  id: 'neutralny', name: 'Bez wybranego naboru', funder: '—', shortDescription: '', description: '',
  priorities: [], keywords: [], evaluationCriteria: [], sectionGuidance: {}, ineligibleCosts: [], eligibleCosts: [],
  requiredDocuments: [], manualRequirements: [], formId: 'ib-ogolny',
  eligibleApplicants: OPPORTUNITIES[0].eligibleApplicants.map((e) => ({ ...e, mode: 'direct' as const, note: undefined })),
  ownContribution: { required: false, minPercent: 0, allowNonFinancial: true, note: '' },
  latestEnd: '2099-12', maxDurationMonths: 36, minDurationMonths: 1,
}
