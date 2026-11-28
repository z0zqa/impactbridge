/**
 * SCENARIUSZ DEMONSTRACYJNY – wyłącznie fikcyjne organizacje, oferty i wiadomości.
 * Każde urządzenie dostaje własną kopię (zakres 'demo:<ib_uid>'), którą można zresetować.
 * Nazwy mają dopisek „(fikcyjna)”, a interfejs oznacza każdy element jako demo – to nie są prawdziwe organizacje ani partnerstwa.
 */
const DAY = 864e5
const ago = (d, h = 0) => new Date(Date.now() - d * DAY - h * 3600e3).toISOString()

export const DEMO_NGO = 'Sąsiedzka Pracownia Rowerowa'
export const DEMO_BUSINESS = 'Warsztatownia – narzędzia i serwis (firma fikcyjna)'

export const DEMO_ZAKATEK = 'Fundacja Zielony Zakątek'
export const DEMO_ECOGARDEN = 'EcoGarden Solutions (firma fikcyjna)'

const ACCOUNTS = [
  { key: 'zakatek', kind: 'ngo', role: 'ngo', demoCase: 'zakatek', profile: {
    name: DEMO_ZAKATEK, legalForm: 'Fundacja (profil demonstracyjny – fikcyjny)',
    description: 'Fikcyjna lokalna fundacja, która poprawia miejskie otoczenie przez oddolne projekty ekologiczne: małą zieloną infrastrukturę, retencję wody deszczowej, bioróżnorodność i edukację ekologiczną.',
    mission: 'Wspieramy lokalne inicjatywy środowiskowe, bioróżnorodność w mieście, retencję wody deszczowej i edukację ekologiczną.',
    themes: ['ekologia', 'lokalne', 'edukacja', 'dzieci'], city: 'Poznań (lokalizacja przykładowa)', voivodeship: 'wielkopolskie', reach: 'lokalny',
    website: '', contactName: 'Zespół fundacji (dane fikcyjne)', contactEmail: 'zielony-zakatek@example.org',
    projects: 'Zielony Zakątek – osiedlowy ogród deszczowy: zamiana nieużywanego, wybetonowanego terenu w ogród zbierający wodę deszczową, z roślinami rodzimymi i warsztatami dla mieszkańców. Budżet ilustracyjny: 15 000 zł.',
    supportNeeded: ['sprzet', 'rzeczowe', 'finansowe', 'wolontariat'],
    supportNote: 'Rośliny rodzime, narzędzia ogrodnicze, materiały do przygotowania ogrodu, wkład finansowy i wolontariat pracowniczy przy sadzeniu.',
    cooperation: ['wspolny-projekt', 'wiedza', 'wolontariusze'],
  } },
  { key: 'ecogarden', kind: 'business', role: 'business', demoCase: 'zakatek', profile: {
    name: DEMO_ECOGARDEN, industry: 'Ogrodnictwo i mała zielona infrastruktura',
    description: 'Fikcyjna lokalna firma: artykuły ogrodnicze, rośliny rodzime i mała zielona infrastruktura (ogrody deszczowe, zbiorniki na deszczówkę).',
    city: 'Poznań (lokalizacja przykładowa)', voivodeship: 'wielkopolskie', reach: 'regionalny', website: '', contactName: 'Zespół CSR (dane fikcyjne)', contactEmail: 'csr@example.com',
    csrFocus: ['ekologia', 'lokalne', 'edukacja'], supportTypes: ['rzeczowe', 'sprzet', 'wolontariat', 'finansowe'],
    csrNote: 'Przekazujemy rośliny rodzime i narzędzia, a nasz zespół pomaga przy sadzeniu w ramach wolontariatu pracowniczego (dane fikcyjne).',
  } },
  { key: 'pracownia', kind: 'ngo', role: 'ngo', demoCase: 'rower', profile: {
    name: DEMO_NGO, legalForm: 'Grupa nieformalna (4 osoby)',
    description: 'Czworo sąsiadów z łódzkiego Teofilowa chce zamienić nieużywany kiosk w darmową pracownię naprawy rowerów dla dzieci w wieku 8–14 lat.',
    mission: 'Uczymy dzieci samodzielności i dbania o rzeczy – naprawiając rowery razem z nimi, zamiast je wyrzucać.',
    themes: ['dzieci', 'mobilnosc', 'lokalne', 'ekologia'], city: 'Łódź (Teofilów)', voivodeship: 'łódzkie', reach: 'lokalny',
    website: '', contactName: 'Anna Przykładowa (postać fikcyjna)', contactEmail: 'pracownia@example.org',
    projects: 'Pracownia rowerowa w kiosku – remont kiosku, wyposażenie stanowisk i cotygodniowe zajęcia dla dzieci 8–14 lat.',
    supportNeeded: ['sprzet', 'finansowe', 'wolontariat', 'rzeczowe'], supportNote: 'Narzędzia rowerowe, stojaki serwisowe, materiały do remontu kiosku i ludzie, którzy pomogą przy remoncie.',
    cooperation: ['wspolny-projekt', 'partner-grantowy', 'wolontariusze'],
  } },
  { key: 'warsztatownia', kind: 'business', role: 'business', demoCase: 'rower', profile: {
    name: DEMO_BUSINESS, industry: 'Handel i serwis narzędzi',
    description: 'Lokalna firma z Łodzi sprzedająca i serwisująca narzędzia warsztatowe. Chętnie wspiera inicjatywy sąsiedzkie sprzętem i pracą zespołu.',
    city: 'Łódź', voivodeship: 'łódzkie', reach: 'regionalny', website: '', contactName: 'Tomasz Przykładowy (postać fikcyjna)', contactEmail: 'csr@example.com',
    csrFocus: ['dzieci', 'mobilnosc', 'lokalne', 'edukacja'], supportTypes: ['sprzet', 'wolontariat', 'rzeczowe'],
    csrNote: 'Dwa razy w roku organizujemy dzień wolontariatu pracowniczego; przekazujemy zestawy narzędzi organizacjom z regionu.',
  } },
  { key: 'zielone', kind: 'ngo', profile: {
    name: 'Fundacja Ogrody Sąsiedzkie (fikcyjna)', legalForm: 'Fundacja',
    description: 'Zakładamy ogrody społeczne na łódzkich podwórkach i prowadzimy zajęcia przyrodnicze dla dzieci.',
    mission: 'Więcej zieleni i spotkań sąsiedzkich w miejscach, które wszyscy mijają codziennie.',
    themes: ['ekologia', 'dzieci', 'lokalne'], city: 'Łódź', voivodeship: 'łódzkie', reach: 'lokalny', contactName: 'Ewa Przykładowa (postać fikcyjna)', contactEmail: 'kontakt@example.org',
    projects: 'Ogród przy szkole podstawowej – grządki prowadzone przez uczniów.', supportNeeded: ['rzeczowe', 'wolontariat'], supportNote: 'Sadzonki, ziemia, narzędzia ogrodnicze.',
    cooperation: ['wspolny-projekt', 'przestrzen', 'wiedza'],
  } },
  { key: 'seniorzy', kind: 'ngo', profile: {
    name: 'Stowarzyszenie Aktywni Seniorzy Bałut (fikcyjne)', legalForm: 'Stowarzyszenie',
    description: 'Klub seniora z Bałut: zajęcia ruchowe, warsztaty komputerowe i spotkania międzypokoleniowe.',
    mission: 'Żeby starsi mieszkańcy nie zostawali sami z nowymi technologiami.', themes: ['seniorzy', 'cyfrowe', 'lokalne'], city: 'Łódź (Bałuty)', voivodeship: 'łódzkie', reach: 'lokalny',
    contactName: 'Jan Przykładowy (postać fikcyjna)', projects: 'Kurs „Smartfon bez stresu”.', supportNeeded: ['mentoring', 'sprzet'], supportNote: 'Wolontariusze do nauki obsługi smartfonów.',
    cooperation: ['wolontariusze', 'wiedza'],
  } },
  { key: 'kodujace', kind: 'ngo', profile: {
    name: 'Fundacja Kodujące Dzieciaki (fikcyjna)', legalForm: 'Fundacja',
    description: 'Bezpłatne zajęcia z programowania dla dzieci z mniejszych miejscowości – stacjonarnie i online.',
    mission: 'Równy dostęp do nauki programowania niezależnie od miejsca zamieszkania.', themes: ['cyfrowe', 'edukacja', 'dzieci'], city: 'Warszawa', voivodeship: 'mazowieckie', reach: 'krajowy',
    contactName: 'Marta Przykładowa (postać fikcyjna)', projects: 'Koła programowania w 12 bibliotekach gminnych (przykład).', supportNeeded: ['sprzet', 'mentoring', 'wolontariat'],
    supportNote: 'Używane laptopy i mentorzy z branży IT.', cooperation: ['partner-grantowy', 'wiedza'],
  } },
  { key: 'budmat', kind: 'business', profile: {
    name: 'Budmat Teofilów (firma fikcyjna)', industry: 'Materiały budowlane',
    description: 'Skład materiałów budowlanych na Teofilowie. Wspieramy remonty miejsc służących mieszkańcom.', city: 'Łódź (Teofilów)', voivodeship: 'łódzkie', reach: 'lokalny',
    contactName: 'Piotr Przykładowy (postać fikcyjna)', csrFocus: ['lokalne', 'dzieci'], supportTypes: ['rzeczowe', 'sprzet'], csrNote: 'Materiały remontowe dla lokalnych inicjatyw – darowizna lub rabat.',
  } },
  { key: 'pixel', kind: 'business', profile: {
    name: 'Pixel Software House (firma fikcyjna)', industry: 'Oprogramowanie (IT)',
    description: 'Software house, którego zespół prowadzi wolontariat kompetencyjny: mentoring, warsztaty i pomoc techniczna dla organizacji.', city: 'Warszawa', voivodeship: 'mazowieckie', reach: 'krajowy',
    contactName: 'Kasia Przykładowa (postać fikcyjna)', csrFocus: ['cyfrowe', 'edukacja', 'dzieci'], supportTypes: ['mentoring', 'wolontariat', 'uslugi'], csrNote: 'Program „Godzina dla NGO” – 8 godzin wolontariatu kompetencyjnego na pracownika rocznie (przykład).',
  } },
  { key: 'energia', kind: 'business', profile: {
    name: 'Słoneczna Energia Łódź (firma fikcyjna)', industry: 'Energia odnawialna',
    description: 'Instalator fotowoltaiki. Prowadzimy program mikrograntów pracowniczych dla inicjatyw ekologicznych i sąsiedzkich.', city: 'Łódź', voivodeship: 'łódzkie', reach: 'regionalny',
    contactName: 'Michał Przykładowy (postać fikcyjna)', csrFocus: ['ekologia', 'lokalne', 'mobilnosc'], supportTypes: ['finansowe', 'wolontariat'], csrNote: 'Mikrogranty pracownicze do 5 000 zł (kwota przykładowa).',
  } },
]

const LISTINGS = [
  { owner: 'zakatek', status: 'open', at: ago(1, 5), data: {
    title: 'Pomóż nam stworzyć osiedlowy ogród deszczowy!',
    description: 'Szukamy lokalnych partnerów, którzy pomogą zamienić nieużywany, wybetonowany teren w mały ogród deszczowy. Chętnie przyjmiemy wsparcie w postaci roślin rodzimych, sprzętu ogrodniczego, materiałów, wkładu finansowego i wolontariatu pracowniczego.',
    project: 'Zielony Zakątek – osiedlowy ogród deszczowy', supportTypes: ['sprzet', 'rzeczowe', 'finansowe', 'wolontariat'],
    estimate: 'Szacunkowy budżet projektu: 15 000 zł (kwota ilustracyjna)', reach: 'lokalny', location: 'Poznań (lokalizacja przykładowa)',
  } },
  { owner: 'ecogarden', status: 'available', at: ago(4), data: {
    title: 'Rośliny rodzime, narzędzia i wolontariat przy ogrodach deszczowych',
    description: 'Przekażemy rośliny rodzime i narzędzia ogrodnicze, pomożemy dobrać materiały do przygotowania ogrodu i wyślemy kilkuosobowy zespół wolontariuszy na dzień sadzenia.',
    supportTypes: ['rzeczowe', 'sprzet', 'wolontariat', 'finansowe'], reach: 'regionalny', location: 'województwo wielkopolskie',
    conditions: 'Dla inicjatyw z województwa wielkopolskiego; termin wolontariatu do uzgodnienia (dane fikcyjne).',
  } },
  { owner: 'pracownia', status: 'open', at: ago(2), data: {
    title: 'Narzędzia, materiały i wolontariusze do pracowni rowerowej w kiosku',
    description: 'Przygotowujemy darmową pracownię naprawy rowerów dla dzieci w wieku 8–14 lat w nieużywanym kiosku. Potrzebujemy narzędzi rowerowych i stojaków serwisowych, materiałów do remontu kiosku, wsparcia finansowego oraz kilku osób do pomocy przy remoncie.',
    project: 'Pracownia rowerowa w kiosku (Łódź, Teofilów)', supportTypes: ['sprzet', 'rzeczowe', 'finansowe', 'wolontariat'],
    estimate: 'ok. 35 000 zł łącznie (kwota przykładowa)', reach: 'lokalny', location: 'Łódź (Teofilów)',
  } },
  { owner: 'zielone', status: 'open', at: ago(6), data: { title: 'Sadzonki i ziemia do ogrodu szkolnego', description: 'Szukamy darowizny sadzonek, ziemi i prostych narzędzi ogrodniczych do ogrodu prowadzonego przez uczniów.', project: 'Ogród przy szkole', supportTypes: ['rzeczowe'], estimate: '40 sadzonek, 2 m³ ziemi (przykład)', reach: 'lokalny', location: 'Łódź' } },
  { owner: 'kodujace', status: 'discussion', at: ago(9), data: { title: 'Używane laptopy do kół programowania', description: 'Zbieramy sprawne laptopy (min. 8 GB RAM) do zajęć w bibliotekach gminnych.', project: 'Koła programowania', supportTypes: ['sprzet'], estimate: '20 laptopów (przykład)', reach: 'krajowy', location: '' } },
  { owner: 'seniorzy', status: 'open', at: ago(4), data: { title: 'Mentorzy do kursu „Smartfon bez stresu”', description: 'Szukamy osób, które raz w tygodniu pomogą seniorom w obsłudze smartfonów.', project: 'Smartfon bez stresu', supportTypes: ['mentoring', 'wolontariat'], estimate: '4 osoby, 2 h tygodniowo', reach: 'lokalny', location: 'Łódź (Bałuty)' } },
  { owner: 'warsztatownia', status: 'available', at: ago(5), data: { title: 'Zestawy narzędzi i dzień wolontariatu pracowniczego', description: 'Przekażemy do dwóch zestawów narzędzi warsztatowych i zorganizujemy dzień wolontariatu naszego zespołu przy remoncie lub urządzaniu miejsca dla mieszkańców.', supportTypes: ['sprzet', 'wolontariat'], reach: 'regionalny', location: 'województwo łódzkie', conditions: 'Dla inicjatyw z województwa łódzkiego. Termin wolontariatu do uzgodnienia z dwutygodniowym wyprzedzeniem.' } },
  { owner: 'budmat', status: 'available', at: ago(8), data: { title: 'Materiały remontowe dla miejsc sąsiedzkich', description: 'Farby, płyty i drobne materiały remontowe – darowizna do ustalonej wartości lub rabat 30%.', supportTypes: ['rzeczowe'], reach: 'lokalny', location: 'Łódź', conditions: 'Odbiór własny ze składu na Teofilowie.' } },
  { owner: 'pixel', status: 'available', at: ago(3), data: { title: 'Mentoring IT i pomoc techniczna dla organizacji', description: 'Nasz zespół pomoże w stronie internetowej, narzędziach online i warsztatach cyfrowych.', supportTypes: ['mentoring', 'uslugi', 'wolontariat'], reach: 'krajowy', location: 'zdalnie / Warszawa', conditions: 'Do 8 godzin na organizację w kwartale (przykład).' } },
  { owner: 'energia', status: 'available', at: ago(12), data: { title: 'Mikrogranty pracownicze na inicjatywy ekologiczne', description: 'Pracownicy wskazują inicjatywy, które otrzymują mikrogranty na działania ekologiczne i sąsiedzkie.', supportTypes: ['finansowe'], reach: 'regionalny', location: 'województwo łódzkie', conditions: 'Do 5 000 zł na inicjatywę (kwota przykładowa); wymagane krótkie rozliczenie.' } },
]

/** Tworzy świeży scenariusz demo dla urządzenia; zwraca konta, z których można działać (NGO i firma) w obu scenariuszach. */
export function seedDemo(store, uid) {
  const scope = `demo:${uid}`
  store.clearScope(scope)
  const by = {}
  ACCOUNTS.forEach((a, i) => { by[a.key] = store.createAccount({ uid, scope, kind: a.kind, profile: { ...a.profile, demoRole: a.role ?? null, demoCase: a.demoCase ?? null }, isDemo: true, at: ago(30 - i) }) })
  for (const l of LISTINGS) store.saveListing({ account: by[l.owner], data: l.data, status: l.status, at: l.at })
  // współpraca NGO–NGO, która już trwa (z rozmową) – pokazuje zakładkę „Społeczność NGO”
  const c1 = store.createConnection({ from: by.zielone, to: by.pracownia, message: 'Dzień dobry! Mamy doświadczenie z remontem podwórkowej altany – chętnie podzielimy się wiedzą przy kiosku.', at: ago(10) })
  store.respond(c1.id, by.pracownia, 'accept', ago(9, 20))
  store.addMessage({ from: by.pracownia, to: by.zielone, body: 'Bardzo dziękujemy! Czy moglibyśmy w przyszłym tygodniu zobaczyć Waszą altanę?', at: ago(9, 18) })
  store.addMessage({ from: by.zielone, to: by.pracownia, body: 'Jasne, zapraszamy w czwartek o 17:00. Podeślemy też listę firm, które pomogły nam z materiałami.', at: ago(9, 2) })
  // oczekujące zaproszenie do NGO (można je przyjąć albo odrzucić)
  store.createConnection({ from: by.budmat, to: by.pracownia, message: 'Możemy przekazać farby i płyty do remontu kiosku. Czy to by się przydało?', at: ago(1, 3) })
  // firma ma już jedną współpracę z innym NGO
  const c2 = store.createConnection({ from: by.warsztatownia, to: by.zielone, message: 'Mamy dla Was zestaw narzędzi ogrodniczych.', at: ago(20) })
  store.respond(c2.id, by.zielone, 'accept', ago(19))
  store.addMessage({ from: by.zielone, to: by.warsztatownia, body: 'Dziękujemy – narzędzia już pracują w ogrodzie szkolnym!', at: ago(18) })
  return { scope, ngo: by.pracownia, business: by.warsztatownia, cases: { rower: { ngo: by.pracownia, business: by.warsztatownia }, zakatek: { ngo: by.zakatek, business: by.ecogarden } } }
}
