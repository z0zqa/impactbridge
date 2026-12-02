/**
 * KONFIGURACJA KRAJÓW – formy prawne organizacji non-profit, identyfikatory i organy rejestrowe (27 państw UE).
 *
 * Zasady:
 *  - pole jest pokazywane tylko, gdy dana forma prawna go dotyczy (lista `identifiers` formy),
 *  - wymagania: 'mandatory' – forma zawsze ma ten numer; 'conditional' – tylko w opisanej sytuacji (np. VAT tylko przy rejestracji
 *    do VAT); 'optional' – często pytany we wnioskach, ale nie każdy go ma,
 *  - grupy nieformalne nie mają numerów rejestrowych ani podatkowych – nie pokazujemy im tych pól,
 *  - format (pattern) tylko tam, gdzie jest jednoznacznie opisany; cyfra kontrolna tylko z checksums.ts (algorytmy urzędowe),
 *  - `verified` kraju = data i źródła sprawdzenia w oficjalnych źródłach; null → dane z opracowania, do potwierdzenia
 *    (interfejs nie pokazuje wtedy, że konfiguracja jest „zweryfikowana”).
 * Dodanie kraju = dodanie wpisu (bez zmian w formularzu).
 */
import type { Authority, CountryOrgConfig, IdentifierDef, IdentifierKind, LegalForm, Requirement } from './types'

type IdOpts = Partial<Pick<IdentifierDef, 'authority' | 'checksum' | 'legacyKey' | 'keep'>> & { verification?: IdentifierDef['verification'] }
function id(country: string, idv: string, kind: IdentifierKind, local: string, en: string, pl: string, format: [string, string], example: string, pattern: RegExp | null, where: [string, string], o: IdOpts = {}): IdentifierDef {
  return { id: idv, country, kind, local, en, pl, formatEn: format[0], formatPl: format[1], example, pattern, whereEn: where[0], wherePl: where[1], verification: o.verification ?? 'manual', ...o }
}
const A = (idv: string, local: string, en: string, url: string | null, searchUrl: string | null = null, api: string | null = null): Authority => ({ id: idv, local, en, url, searchUrl, api })
type R = [string, Requirement, string?, string?]
const F = (country: string, idv: string, category: LegalForm['category'], local: string, en: string, pl: string, personality: boolean, orgType: LegalForm['orgType'], ids: R[], note?: [string, string]): LegalForm =>
  ({ id: idv, country, category, local, en, pl, personality, orgType, identifiers: ids.map(([i, requirement, conditionEn, conditionPl]) => ({ id: i, requirement, conditionEn, conditionPl })), noteEn: note?.[0], notePl: note?.[1] })

/** Warunek VAT – większość małych organizacji nie jest czynnym podatnikiem VAT. */
const VAT_COND: [string, string] = ['Only if the organisation is registered for VAT.', 'Tylko jeśli organizacja jest zarejestrowana jako podatnik VAT.']
const vat = (i: string): R => [i, 'conditional', ...VAT_COND]

// ---- identyfikatory programów UE (wszystkie kraje) ----
const EU_IDS = (c: string): IdentifierDef[] => [
  id(c, 'eu_pic', 'eu', 'PIC (Participant Identification Code)', 'EU Participant Identification Code (PIC)', 'Numer PIC (identyfikator uczestnika programów UE)', ['9 digits', '9 cyfr'], '912345678', /^\d{9}$/,
    ['Funding & Tenders Portal → My organisations (after registration with EU Login).', 'Portal Funding & Tenders → My organisations (po rejestracji w EU Login).'], { verification: 'public_search' }),
  id(c, 'eu_oid', 'eu', 'OID (Organisation ID)', 'Erasmus+ / European Solidarity Corps Organisation ID (OID)', 'Numer OID (Erasmus+ / Europejski Korpus Solidarności)', ['E followed by 8 digits', 'E i 8 cyfr'], 'E10123456', /^E\d{8}$/,
    ['Organisation Registration System of Erasmus+ and the European Solidarity Corps.', 'System rejestracji organizacji Erasmus+ i EKS (Organisation Registration System).'], { verification: 'public_search', keep: /[A-Z0-9]/ }),
]
const EU_OPT: R[] = [['eu_pic', 'optional', 'Needed for EU programmes managed by the Commission.', 'Potrzebny w programach UE zarządzanych przez Komisję.'], ['eu_oid', 'optional', 'Needed for Erasmus+ and European Solidarity Corps.', 'Potrzebny w Erasmus+ i EKS.']]
const EU_INFORMAL: R[] = [['eu_oid', 'optional', 'Informal groups of young people can obtain an OID through their legal representative.', 'Nieformalne grupy młodzieży mogą uzyskać OID przez swojego przedstawiciela.']]

// ---- konfiguracja krajów ----
const COUNTRIES: CountryOrgConfig[] = []
/** Firma komercyjna – żeby przedsiębiorstwo (np. z modułu Network) nie wybierało formy organizacji non-profit; zwykle nieuprawniona do grantów dla NGO. */
const COMPANY = (c: string, vatId: string | undefined): LegalForm => F(c, `${c.toLowerCase()}_company`, 'company', 'company', 'Commercial company (for-profit)', 'Firma komercyjna (nastawiona na zysk)', true, 'inna', [...(vatId ? [vat(vatId)] : []), ...EU_OPT],
  ['Most NGO grants are not open to for-profit companies; companies can support NGOs through the Network module.', 'Większość grantów dla NGO nie jest dostępna dla firm; firmy mogą wspierać organizacje w module Network.'])
function add(country: string, authorities: Authority[], ids: IdentifierDef[], forms: LegalForm[], informal: [string, string]) {
  const vatId = ids.find((i) => i.kind === 'vat')?.id
  COUNTRIES.push({ country, authorities, identifiers: [...ids, ...EU_IDS(country)], legalForms: [...forms, COMPANY(country, vatId)], informalEn: informal[0], informalPl: informal[1], verified: null })
}
const INFORMAL_GROUP = (c: string, local: string): LegalForm => F(c, `${c.toLowerCase()}_informal`, 'informal', local, 'Informal group (no legal personality)', 'Grupa nieformalna (bez osobowości prawnej)', false, 'grupa_nieformalna', EU_INFORMAL,
  ['Informal groups have no registration or tax numbers. Many funders accept them through a host (fiscal sponsor) organisation.', 'Grupy nieformalne nie mają numerów rejestrowych ani podatkowych. Wielu grantodawców przyjmuje je przez organizację-patrona.'])

// AUSTRIA
add('AT', [A('at_zvr', 'Vereinsbehörde / Zentrales Vereinsregister (BMI)', 'Association authority / Central Register of Associations', 'https://www.bmi.gv.at/609/', 'https://citizen.bmi.gv.at/at.gv.bmi.fnsweb-p/zvn/public/Registerauszug'),
  A('at_fb', 'Firmenbuch (Landesgericht)', 'Commercial register', 'https://www.justiz.gv.at/')],
[id('AT', 'at_zvr', 'registration', 'ZVR-Zahl', 'Central Register of Associations number (ZVR)', 'Numer ZVR (centralny rejestr stowarzyszeń)', ['9 digits', '9 cyfr'], '123456789', /^\d{9}$/, ['Extract from the Central Register of Associations (Vereinsregisterauszug).', 'Wyciąg z centralnego rejestru stowarzyszeń.'], { authority: 'at_zvr', verification: 'public_search' }),
 id('AT', 'at_fn', 'registration', 'Firmenbuchnummer (FN)', 'Commercial register number (FN)', 'Numer w rejestrze firm (FN)', ['digits followed by a check letter, e.g. FN 123456a', 'cyfry i litera kontrolna, np. FN 123456a'], 'FN 123456a', /^(FN)?\d{1,6}[a-z]$/i, ['Firmenbuch extract.', 'Wyciąg z Firmenbuch.'], { authority: 'at_fb', keep: /[A-Za-z0-9]/ }),
 id('AT', 'at_stnr', 'tax', 'Steuernummer', 'Tax number (Steuernummer)', 'Numer podatkowy (Steuernummer)', ['tax office code and number, e.g. 12 345/6789', 'kod urzędu i numer, np. 12 345/6789'], '12 345/6789', null, ['Letters from the tax office (Finanzamt).', 'Pisma z urzędu skarbowego (Finanzamt).']),
 id('AT', 'at_uid', 'vat', 'Umsatzsteuer-Identifikationsnummer (UID)', 'VAT ID (UID)', 'Numer VAT UE (UID)', ['ATU + 8 digits', 'ATU i 8 cyfr'], 'ATU12345678', /^ATU\d{8}$/, ['VAT registration notice; can be checked in VIES.', 'Decyzja o nadaniu UID; można sprawdzić w VIES.'], { keep: /[A-Z0-9]/, verification: 'public_search' })],
[F('AT', 'at_verein', 'association', 'Verein', 'Association (Verein)', 'Stowarzyszenie (Verein)', true, 'stowarzyszenie', [['at_zvr', 'mandatory'], ['at_stnr', 'optional'], vat('at_uid'), ...EU_OPT]),
 F('AT', 'at_stiftung', 'foundation', 'Privatstiftung / gemeinnützige Stiftung', 'Foundation', 'Fundacja', true, 'fundacja', [['at_fn', 'conditional', 'Private foundations (Privatstiftung) are entered in the commercial register.', 'Fundacje prywatne (Privatstiftung) są wpisane do Firmenbuch.'], ['at_stnr', 'optional'], vat('at_uid'), ...EU_OPT]),
 F('AT', 'at_ggmbh', 'nonprofit_company', 'gemeinnützige GmbH', 'Non-profit limited company (gGmbH)', 'Spółka non-profit (gGmbH)', true, 'inna', [['at_fn', 'mandatory'], ['at_stnr', 'optional'], vat('at_uid'), ...EU_OPT]),
 INFORMAL_GROUP('AT', 'informelle Gruppe / Initiative')],
['In Austria every Verein must be registered; informal initiatives usually apply through a registered Verein.', 'W Austrii każde stowarzyszenie musi być zarejestrowane; inicjatywy nieformalne zwykle aplikują przez zarejestrowane stowarzyszenie.'])

// BELGIA
add('BE', [A('be_kbo', 'Kruispuntbank van Ondernemingen / Banque-Carrefour des Entreprises', 'Crossroads Bank for Enterprises (KBO/BCE)', 'https://economie.fgov.be/', 'https://kbopub.economie.fgov.be/kbopub/zoeknummerform.html')],
[id('BE', 'be_kbo', 'registration', 'Ondernemingsnummer / numéro d’entreprise', 'Enterprise number (KBO/BCE)', 'Numer przedsiębiorstwa (KBO/BCE)', ['10 digits starting with 0 or 1', '10 cyfr, zaczyna się od 0 lub 1'], '0123.456.749', /^[01]\d{9}$/, ['KBO/BCE public search; statutes published in the Belgian Official Gazette.', 'Wyszukiwarka KBO/BCE; statut opublikowany w Monitorze Belgijskim.'], { authority: 'be_kbo', checksum: 'be_mod97', verification: 'public_search' }),
 id('BE', 'be_vat', 'vat', 'BTW-nummer / numéro de TVA', 'VAT number', 'Numer VAT', ['BE + enterprise number', 'BE i numer przedsiębiorstwa'], 'BE0123456749', /^BE[01]\d{9}$/, ['Same digits as the enterprise number, if VAT-registered.', 'Te same cyfry co numer przedsiębiorstwa (jeśli zarejestrowano do VAT).'], { keep: /[A-Z0-9]/, verification: 'public_search' })],
[F('BE', 'be_vzw', 'association', 'vzw / asbl (vereniging zonder winstoogmerk / association sans but lucratif)', 'Non-profit association (VZW/ASBL)', 'Stowarzyszenie non-profit (VZW/ASBL)', true, 'stowarzyszenie', [['be_kbo', 'mandatory'], vat('be_vat'), ...EU_OPT]),
 F('BE', 'be_ivzw', 'association', 'ivzw / aisbl', 'International non-profit association (IVZW/AISBL)', 'Międzynarodowe stowarzyszenie non-profit (IVZW/AISBL)', true, 'stowarzyszenie', [['be_kbo', 'mandatory'], vat('be_vat'), ...EU_OPT]),
 F('BE', 'be_fondation', 'foundation', 'private stichting / fondation privée; stichting van openbaar nut / fondation d’utilité publique', 'Foundation', 'Fundacja', true, 'fundacja', [['be_kbo', 'mandatory'], vat('be_vat'), ...EU_OPT]),
 F('BE', 'be_feitelijke', 'informal', 'feitelijke vereniging / association de fait', 'De facto association (no legal personality)', 'Stowarzyszenie faktyczne (bez osobowości prawnej)', false, 'grupa_nieformalna', EU_INFORMAL, ['Has no enterprise number unless it has staff; several Belgian funders accept de facto associations.', 'Nie ma numeru przedsiębiorstwa (chyba że zatrudnia); część belgijskich grantodawców przyjmuje stowarzyszenia faktyczne.'])],
['De facto associations (feitelijke vereniging / association de fait) are common and accepted by several local and foundation calls.', 'Stowarzyszenia faktyczne są powszechne i przyjmowane w części naborów lokalnych i fundacyjnych.'])

// BUŁGARIA
add('BG', [A('bg_ra', 'Агенция по вписванията – Търговски регистър и регистър на ЮЛНЦ', 'Registry Agency – Commercial Register and Register of Non-Profit Legal Entities', 'https://www.registryagency.bg/', 'https://portal.registryagency.bg/')],
[id('BG', 'bg_eik', 'registration', 'ЕИК (единен идентификационен код)', 'Unified Identification Code (UIC/EIK)', 'Kod EIK (UIC)', ['9 digits (13 for branches)', '9 cyfr (13 dla oddziałów)'], '123456789', /^(\d{9}|\d{13})$/, ['Register of Non-Profit Legal Entities (Registry Agency).', 'Rejestr osób prawnych non-profit (Agencja Rejestrów).'], { authority: 'bg_ra', verification: 'public_search' }),
 id('BG', 'bg_vat', 'vat', 'ДДС номер', 'VAT number', 'Numer VAT', ['BG + 9 or 10 digits', 'BG i 9 lub 10 cyfr'], 'BG123456789', /^BG\d{9,10}$/, ['VAT registration (National Revenue Agency).', 'Rejestracja VAT (Krajowa Agencja Przychodów).'], { keep: /[A-Z0-9]/ })],
[F('BG', 'bg_sdruzhenie', 'association', 'сдружение', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['bg_eik', 'mandatory'], vat('bg_vat'), ...EU_OPT], ['Registered for public or private benefit.', 'Rejestrowane w pożytku publicznym albo prywatnym.']),
 F('BG', 'bg_fondatsia', 'foundation', 'фондация', 'Foundation', 'Fundacja', true, 'fundacja', [['bg_eik', 'mandatory'], vat('bg_vat'), ...EU_OPT]),
 INFORMAL_GROUP('BG', 'неформална група')],
['Informal groups usually apply through a registered association or foundation; some programmes fund informal parent or youth groups.', 'Grupy nieformalne zwykle aplikują przez zarejestrowane stowarzyszenie lub fundację; niektóre programy finansują nieformalne grupy rodziców i młodzieży.'])

// CHORWACJA
add('HR', [A('hr_ru', 'Registar udruga (Ministarstvo pravosuđa, uprave i digitalne transformacije)', 'Register of Associations', 'https://registri.uprava.hr/', 'https://registri.uprava.hr/#!udruge'),
  A('hr_rno', 'Registar neprofitnih organizacija (Ministarstvo financija)', 'Register of Non-Profit Organisations (Ministry of Finance)', 'https://banovac.mfin.hr/rno/')],
[id('HR', 'hr_oib', 'tax', 'OIB (osobni identifikacijski broj)', 'Personal identification number (OIB)', 'Numer OIB', ['11 digits', '11 cyfr'], '12345678903', /^\d{11}$/, ['Register of Associations entry / tax administration.', 'Wpis w rejestrze stowarzyszeń / administracja podatkowa.'], { checksum: 'iso7064_11_10', verification: 'public_search' }),
 id('HR', 'hr_regbroj', 'registration', 'Registarski broj udruge', 'Register of Associations number', 'Numer w rejestrze stowarzyszeń', ['as shown in the register', 'zgodnie z rejestrem'], '21012345', null, ['Register of Associations entry.', 'Wpis w rejestrze stowarzyszeń.'], { authority: 'hr_ru', verification: 'public_search' }),
 id('HR', 'hr_rno', 'charity', 'RNO broj', 'Register of Non-Profit Organisations number (RNO)', 'Numer RNO (rejestr organizacji non-profit)', ['as shown in the register', 'zgodnie z rejestrem'], '0123456', null, ['Register of Non-Profit Organisations (Ministry of Finance).', 'Rejestr organizacji non-profit (Ministerstwo Finansów).'], { authority: 'hr_rno', verification: 'public_search' }),
 id('HR', 'hr_vat', 'vat', 'PDV identifikacijski broj', 'VAT number', 'Numer VAT', ['HR + OIB', 'HR i OIB'], 'HR12345678903', /^HR\d{11}$/, ['VAT registration (Tax Administration).', 'Rejestracja VAT (administracja podatkowa).'], { keep: /[A-Z0-9]/ })],
[F('HR', 'hr_udruga', 'association', 'udruga', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['hr_regbroj', 'mandatory'], ['hr_oib', 'mandatory'], ['hr_rno', 'optional', 'Commonly requested in public calls.', 'Często wymagany w konkursach publicznych.'], vat('hr_vat'), ...EU_OPT]),
 F('HR', 'hr_zaklada', 'foundation', 'zaklada', 'Foundation', 'Fundacja', true, 'fundacja', [['hr_oib', 'mandatory'], ['hr_rno', 'optional'], vat('hr_vat'), ...EU_OPT]),
 INFORMAL_GROUP('HR', 'neformalna grupa')],
['Public funding in Croatia is generally tied to registered associations; informal groups apply through a registered udruga.', 'Finansowanie publiczne w Chorwacji jest zwykle dostępne dla zarejestrowanych stowarzyszeń; grupy nieformalne aplikują przez udrugę.'])

// CYPR
add('CY', [A('cy_raf', 'Έφορος Σωματείων και Ιδρυμάτων (Υπουργείο Εσωτερικών)', 'Registrar of Associations and Foundations (Ministry of Interior)', 'https://www.moi.gov.cy/'),
  A('cy_drcor', 'Τμήμα Εφόρου Εταιρειών', 'Department of Registrar of Companies', 'https://www.companies.gov.cy/', 'https://efiling.drcor.mcit.gov.cy/')],
[id('CY', 'cy_assoc', 'registration', 'Αριθμός εγγραφής σωματείου / ιδρύματος', 'Association / foundation registration number', 'Numer rejestracji stowarzyszenia / fundacji', ['as shown in the register', 'zgodnie z rejestrem'], '1234', null, ['Register of Associations and Foundations.', 'Rejestr stowarzyszeń i fundacji.'], { authority: 'cy_raf' }),
 id('CY', 'cy_he', 'registration', 'Αριθμός εγγραφής εταιρείας (ΗΕ)', 'Company registration number (HE)', 'Numer spółki (HE)', ['HE + digits', 'HE i cyfry'], 'HE123456', /^HE\d+$/, ['Certificate of incorporation (Registrar of Companies).', 'Zaświadczenie o rejestracji spółki.'], { authority: 'cy_drcor', keep: /[A-Z0-9]/, verification: 'public_search' }),
 id('CY', 'cy_tin', 'tax', 'Αριθμός Φορολογικής Ταυτότητας (ΑΦΤ / TIC)', 'Tax identification code (TIC)', 'Numer identyfikacji podatkowej (TIC)', ['8 digits + letter', '8 cyfr i litera'], '12345678A', /^\d{8}[A-Z]$/, ['Tax Department.', 'Departament Podatkowy.'], { keep: /[A-Z0-9]/ }),
 id('CY', 'cy_vat', 'vat', 'Αριθμός ΦΠΑ', 'VAT number', 'Numer VAT', ['CY + 8 digits + letter', 'CY, 8 cyfr i litera'], 'CY12345678A', /^CY\d{8}[A-Z]$/, ['VAT registration.', 'Rejestracja VAT.'], { keep: /[A-Z0-9]/ })],
[F('CY', 'cy_somateio', 'association', 'σωματείο', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['cy_assoc', 'mandatory'], ['cy_tin', 'optional'], vat('cy_vat'), ...EU_OPT]),
 F('CY', 'cy_idryma', 'foundation', 'ίδρυμα', 'Foundation', 'Fundacja', true, 'fundacja', [['cy_assoc', 'mandatory'], ['cy_tin', 'optional'], vat('cy_vat'), ...EU_OPT]),
 F('CY', 'cy_clg', 'nonprofit_company', 'εταιρεία περιορισμένης ευθύνης με εγγύηση', 'Company limited by guarantee', 'Spółka z odpowiedzialnością ograniczoną do gwarancji', true, 'inna', [['cy_he', 'mandatory'], ['cy_tin', 'optional'], vat('cy_vat'), ...EU_OPT]),
 INFORMAL_GROUP('CY', 'άτυπη ομάδα')],
['Youth programmes (e.g. Youth Board) and the European Solidarity Corps fund informal youth groups; other funders usually require registration.', 'Programy młodzieżowe i EKS finansują nieformalne grupy młodzieży; pozostali grantodawcy zwykle wymagają rejestracji.'])

// CZECHY
add('CZ', [A('cz_vr', 'Veřejný rejstřík (krajské soudy) – spolkový, nadační rejstřík, rejstřík ústavů', 'Public register (regional courts) – associations, foundations, institutes', 'https://or.justice.cz/', 'https://or.justice.cz/ias/ui/rejstrik'),
  A('cz_ares', 'ARES – Administrativní registr ekonomických subjektů', 'Administrative Register of Economic Entities (ARES)', 'https://ares.gov.cz/', 'https://ares.gov.cz/', 'https://ares.gov.cz/ekonomicke-subjekty-v-be/rest')],
[id('CZ', 'cz_ico', 'registration', 'IČO (identifikační číslo osoby)', 'Identification number (IČO)', 'Numer IČO', ['8 digits', '8 cyfr'], '12345679', /^\d{8}$/, ['Public register extract or ARES.', 'Wyciąg z rejestru publicznego lub ARES.'], { authority: 'cz_ares', checksum: 'cz_ico', verification: 'api' }),
 id('CZ', 'cz_dic', 'tax', 'DIČ (daňové identifikační číslo)', 'Tax ID (DIČ)', 'Numer podatkowy (DIČ)', ['CZ + IČO for legal persons', 'CZ i IČO dla osób prawnych'], 'CZ12345679', /^CZ\d{8,10}$/, ['Tax registration (Finanční správa); also used as VAT number if VAT-registered.', 'Rejestracja podatkowa; przy rejestracji VAT pełni rolę numeru VAT.'], { keep: /[A-Z0-9]/ })],
[F('CZ', 'cz_spolek', 'association', 'spolek / pobočný spolek', 'Association (spolek)', 'Stowarzyszenie (spolek)', true, 'stowarzyszenie', [['cz_ico', 'mandatory'], ['cz_dic', 'conditional', 'Only if registered with the tax office (e.g. taxable income or VAT).', 'Tylko przy rejestracji w urzędzie skarbowym (np. dochód podlegający opodatkowaniu lub VAT).'], ...EU_OPT]),
 F('CZ', 'cz_nadace', 'foundation', 'nadace / nadační fond', 'Foundation / endowment fund', 'Fundacja / fundusz fundacyjny', true, 'fundacja', [['cz_ico', 'mandatory'], ['cz_dic', 'conditional', 'Only if tax-registered.', 'Tylko przy rejestracji podatkowej.'], ...EU_OPT]),
 F('CZ', 'cz_ustav', 'nonprofit_company', 'ústav / obecně prospěšná společnost', 'Institute / public-benefit company', 'Instytut (ústav) / spółka pożytku publicznego', true, 'inna', [['cz_ico', 'mandatory'], ['cz_dic', 'conditional', 'Only if tax-registered.', 'Tylko przy rejestracji podatkowej.'], ...EU_OPT]),
 INFORMAL_GROUP('CZ', 'neformální skupina')],
['Some foundations (e.g. community programmes) accept informal groups of at least three people; public subsidies require a registered entity.', 'Część fundacji przyjmuje nieformalne grupy (np. co najmniej 3 osoby); dotacje publiczne wymagają zarejestrowanego podmiotu.'])

// DANIA
add('DK', [A('dk_erst', 'Erhvervsstyrelsen – CVR (Det Centrale Virksomhedsregister)', 'Danish Business Authority – Central Business Register (CVR)', 'https://datacvr.virk.dk/', 'https://datacvr.virk.dk/', 'https://datacvr.virk.dk/artikel/system-til-system-adgang-til-cvr-data')],
[id('DK', 'dk_cvr', 'registration', 'CVR-nummer', 'CVR number', 'Numer CVR', ['8 digits', '8 cyfr'], '12345674', /^\d{8}$/, ['CVR register (datacvr.virk.dk).', 'Rejestr CVR (datacvr.virk.dk).'], { authority: 'dk_erst', checksum: 'mod11_dk_cvr', verification: 'api' }),
 id('DK', 'dk_vat', 'vat', 'Momsnummer (SE/CVR)', 'VAT number', 'Numer VAT', ['DK + 8 digits', 'DK i 8 cyfr'], 'DK12345674', /^DK\d{8}$/, ['Same digits as the CVR number, if VAT-registered.', 'Te same cyfry co CVR (jeśli zarejestrowano do VAT).'], { keep: /[A-Z0-9]/ })],
[F('DK', 'dk_forening', 'association', 'frivillig forening', 'Voluntary association', 'Stowarzyszenie dobrowolne (forening)', true, 'stowarzyszenie', [['dk_cvr', 'conditional', 'Associations are not required to register, but a CVR number (and NemKonto) is usually needed to receive public grants.', 'Rejestracja nie jest obowiązkowa, ale numer CVR (i NemKonto) jest zwykle potrzebny do otrzymania dotacji publicznej.'], vat('dk_vat'), ...EU_OPT]),
 F('DK', 'dk_fond', 'foundation', 'fond (ikke-erhvervsdrivende fond)', 'Foundation', 'Fundacja', true, 'fundacja', [['dk_cvr', 'mandatory'], vat('dk_vat'), ...EU_OPT]),
 INFORMAL_GROUP('DK', 'uformel gruppe')],
['Without a CVR number a group cannot receive most public pools; many local initiatives first form a simple association (forening) with statutes.', 'Bez numeru CVR grupa nie dostanie większości dotacji publicznych; inicjatywy lokalne zwykle zakładają najpierw prosty forening ze statutem.'])

// ESTONIA
add('EE', [A('ee_rik', 'Registrite ja Infosüsteemide Keskus – e-äriregister (MTÜ ja SA register)', 'Centre of Registers and Information Systems – e-Business Register (non-profit associations and foundations)', 'https://www.rik.ee/', 'https://ariregister.rik.ee/', 'https://avaandmed.ariregister.rik.ee/')],
[id('EE', 'ee_reg', 'registration', 'Registrikood', 'Registry code', 'Kod rejestrowy', ['8 digits', '8 cyfr'], '80012345', /^\d{8}$/, ['e-Business Register (ariregister.rik.ee); also used as tax ID.', 'Rejestr e-Business (ariregister.rik.ee); służy też jako identyfikator podatkowy.'], { authority: 'ee_rik', verification: 'api' }),
 id('EE', 'ee_kmkr', 'vat', 'KMKR number', 'VAT number', 'Numer VAT', ['EE + 9 digits', 'EE i 9 cyfr'], 'EE100123456', /^EE\d{9}$/, ['VAT registration (Tax and Customs Board).', 'Rejestracja VAT (urząd podatkowo-celny).'], { keep: /[A-Z0-9]/ })],
[F('EE', 'ee_mtu', 'association', 'mittetulundusühing (MTÜ)', 'Non-profit association', 'Stowarzyszenie non-profit (MTÜ)', true, 'stowarzyszenie', [['ee_reg', 'mandatory'], vat('ee_kmkr'), ...EU_OPT]),
 F('EE', 'ee_sa', 'foundation', 'sihtasutus (SA)', 'Foundation', 'Fundacja (SA)', true, 'fundacja', [['ee_reg', 'mandatory'], vat('ee_kmkr'), ...EU_OPT]),
 F('EE', 'ee_seltsing', 'informal', 'seltsing', 'Civil-law partnership (no legal personality)', 'Spółka cywilna (seltsing, bez osobowości prawnej)', false, 'grupa_nieformalna', EU_INFORMAL)],
['Informal groups (seltsing) usually apply through a registered MTÜ; youth initiatives can use the European Solidarity Corps.', 'Grupy nieformalne zwykle aplikują przez zarejestrowane MTÜ; inicjatywy młodzieżowe mogą korzystać z EKS.'])

// FINLANDIA
add('FI', [A('fi_prh', 'Patentti- ja rekisterihallitus (PRH) – yhdistysrekisteri, säätiörekisteri', 'Finnish Patent and Registration Office (PRH) – Register of Associations, Register of Foundations', 'https://www.prh.fi/', 'https://www.ytj.fi/', 'https://avoindata.prh.fi/')],
[id('FI', 'fi_yhdnro', 'registration', 'Yhdistysrekisterinumero', 'Register of Associations number', 'Numer w rejestrze stowarzyszeń', ['as shown in the register', 'zgodnie z rejestrem'], '123.456', null, ['Register of Associations (PRH).', 'Rejestr stowarzyszeń (PRH).'], { authority: 'fi_prh', verification: 'public_search' }),
 id('FI', 'fi_ytunnus', 'tax', 'Y-tunnus', 'Business ID (Y-tunnus)', 'Identyfikator Y-tunnus', ['7 digits, hyphen, check digit', '7 cyfr, myślnik, cyfra kontrolna'], '1572860-0', /^\d{7}-?\d$/, ['Business Information System (ytj.fi).', 'System informacji o podmiotach (ytj.fi).'], { authority: 'fi_prh', checksum: 'fi_ytunnus', verification: 'api', keep: /[0-9-]/ }),
 id('FI', 'fi_vat', 'vat', 'ALV-numero', 'VAT number', 'Numer VAT', ['FI + 8 digits (Y-tunnus without hyphen)', 'FI i 8 cyfr (Y-tunnus bez myślnika)'], 'FI15728600', /^FI\d{8}$/, ['VAT register.', 'Rejestr VAT.'], { keep: /[A-Z0-9]/ })],
[F('FI', 'fi_ry', 'association', 'rekisteröity yhdistys (ry)', 'Registered association (ry)', 'Stowarzyszenie rejestrowe (ry)', true, 'stowarzyszenie', [['fi_yhdnro', 'mandatory'], ['fi_ytunnus', 'conditional', 'Assigned when the association is entered in the Business Information System (e.g. employer, tax or grant purposes).', 'Nadawany, gdy stowarzyszenie zostanie wpisane do systemu YTJ (np. jako pracodawca, dla celów podatkowych lub grantów).'], vat('fi_vat'), ...EU_OPT]),
 F('FI', 'fi_saatio', 'foundation', 'säätiö', 'Foundation', 'Fundacja', true, 'fundacja', [['fi_ytunnus', 'mandatory'], vat('fi_vat'), ...EU_OPT]),
 F('FI', 'fi_unreg', 'informal', 'rekisteröimätön yhdistys / työryhmä', 'Unregistered association / working group', 'Niezarejestrowane stowarzyszenie / grupa robocza', false, 'grupa_nieformalna', EU_INFORMAL, ['Several Finnish foundations accept working groups; the contact person is responsible for the grant.', 'Część fińskich fundacji przyjmuje grupy robocze; za grant odpowiada osoba kontaktowa.'])],
['Several private foundations accept working groups (työryhmä) – the contact person is legally responsible; state grants require a registered association.', 'Część fundacji przyjmuje grupy robocze (odpowiada osoba kontaktowa); dotacje państwowe wymagają stowarzyszenia rejestrowego.'])

// FRANCJA
add('FR', [A('fr_pref', 'Préfecture – Répertoire national des associations (RNA)', 'Prefecture – National Register of Associations (RNA)', 'https://www.service-public.fr/associations', 'https://www.journal-officiel.gouv.fr/pages/associations-recherche/', 'https://www.data.gouv.fr/fr/datasets/repertoire-national-des-associations/'),
  A('fr_insee', 'INSEE – répertoire Sirene', 'INSEE – Sirene register', 'https://www.sirene.fr/', 'https://annuaire-entreprises.data.gouv.fr/', 'https://recherche-entreprises.api.gouv.fr/')],
[id('FR', 'fr_rna', 'registration', 'Numéro RNA', 'National Register of Associations number (RNA)', 'Numer RNA (krajowy rejestr stowarzyszeń)', ['W + 9 digits', 'W i 9 cyfr'], 'W751234567', /^W\d{9}$/, ['Receipt of declaration (récépissé) from the prefecture; Journal officiel.', 'Potwierdzenie rejestracji (récépissé) z prefektury; Journal officiel.'], { authority: 'fr_pref', keep: /[A-Z0-9]/, verification: 'public_search' }),
 id('FR', 'fr_siren', 'statistical', 'Numéro SIREN', 'SIREN number', 'Numer SIREN', ['9 digits', '9 cyfr'], '732829320', /^\d{9}$/, ['INSEE Sirene notice; required for public subsidies.', 'Zawiadomienie INSEE Sirene; wymagany przy dotacjach publicznych.'], { authority: 'fr_insee', checksum: 'luhn', verification: 'api' }),
 id('FR', 'fr_siret', 'statistical', 'Numéro SIRET', 'SIRET number (establishment)', 'Numer SIRET (jednostka)', ['14 digits (SIREN + 5)', '14 cyfr (SIREN + 5)'], '73282932000074', /^\d{14}$/, ['INSEE Sirene notice.', 'Zawiadomienie INSEE Sirene.'], { authority: 'fr_insee', checksum: 'luhn', verification: 'api' }),
 id('FR', 'fr_vat', 'vat', 'Numéro de TVA intracommunautaire', 'VAT number', 'Numer VAT UE', ['FR + 2 characters + SIREN', 'FR, 2 znaki i SIREN'], 'FR44732829320', /^FR[0-9A-Z]{2}\d{9}$/, ['Tax office, only if the association is subject to VAT.', 'Urząd skarbowy – tylko jeśli stowarzyszenie podlega VAT.'], { keep: /[A-Z0-9]/ })],
[F('FR', 'fr_asso', 'association', 'association déclarée (loi 1901)', 'Declared association (1901 law)', 'Stowarzyszenie zgłoszone (ustawa z 1901 r.)', true, 'stowarzyszenie', [['fr_rna', 'mandatory'], ['fr_siren', 'conditional', 'Required to receive public subsidies or employ staff.', 'Wymagany przy dotacjach publicznych lub zatrudnianiu.'], ['fr_siret', 'conditional', 'Required to receive public subsidies or employ staff.', 'Wymagany przy dotacjach publicznych lub zatrudnianiu.'], vat('fr_vat'), ...EU_OPT],
   ['In Alsace-Moselle associations are entered in the court register instead (association inscrite).', 'W Alzacji-Mozeli stowarzyszenia wpisuje się do rejestru sądowego (association inscrite).']),
 F('FR', 'fr_fondation', 'foundation', 'fondation reconnue d’utilité publique / fonds de dotation', 'Foundation / endowment fund', 'Fundacja / fundusz dotacyjny', true, 'fundacja', [['fr_siren', 'optional'], ['fr_siret', 'optional'], vat('fr_vat'), ...EU_OPT]),
 F('FR', 'fr_asso_de_fait', 'informal', 'association non déclarée (de fait) / collectif d’habitants', 'Undeclared association / residents’ collective', 'Stowarzyszenie niezgłoszone / kolektyw mieszkańców', false, 'grupa_nieformalna', EU_INFORMAL, ['Residents’ participation funds (FPH) in many towns accept collectives with or without association status.', 'Fundusze partycypacji mieszkańców (FPH) w wielu miastach przyjmują kolektywy bez statusu stowarzyszenia.'])],
['Residents’ participation funds (fonds de participation des habitants) and youth programmes accept informal collectives; state subsidies require an RNA and SIRET.', 'Fundusze partycypacji mieszkańców i programy młodzieżowe przyjmują kolektywy nieformalne; dotacje państwowe wymagają RNA i SIRET.'])

// NIEMCY
add('DE', [A('de_rg', 'Registergericht (Amtsgericht) – Vereinsregister', 'Registry court (local court) – register of associations', 'https://www.handelsregister.de/', 'https://www.handelsregister.de/rp_web/normalesuche.xhtml'),
  A('de_fa', 'Finanzamt', 'Tax office', 'https://www.bzst.de/')],
[id('DE', 'de_vr', 'registration', 'Vereinsregisternummer (VR)', 'Register of associations number (VR)', 'Numer w rejestrze stowarzyszeń (VR)', ['VR + number, together with the registry court', 'VR i numer, razem z sądem rejestrowym'], 'VR 12345 (Amtsgericht Leipzig)', /^VR\s?\d{1,7}(\s*\(.+\))?$/i, ['Vereinsregister extract (handelsregister.de) – always state the registry court.', 'Wyciąg z Vereinsregister (handelsregister.de) – zawsze z nazwą sądu rejestrowego.'], { authority: 'de_rg', keep: /[A-Za-z0-9 ()äöüÄÖÜß.-]/, verification: 'public_search' }),
 id('DE', 'de_hrb', 'registration', 'Handelsregisternummer (HRB)', 'Commercial register number (HRB)', 'Numer w rejestrze handlowym (HRB)', ['HRB + number, with the registry court', 'HRB i numer, z sądem rejestrowym'], 'HRB 123456 (Amtsgericht München)', /^HRB\s?\d{1,7}(\s*\(.+\))?$/i, ['Commercial register extract.', 'Wyciąg z rejestru handlowego.'], { authority: 'de_rg', keep: /[A-Za-z0-9 ()äöüÄÖÜß.-]/, verification: 'public_search' }),
 id('DE', 'de_stnr', 'tax', 'Steuernummer', 'Tax number (Steuernummer)', 'Numer podatkowy (Steuernummer)', ['format depends on the federal state', 'format zależy od landu'], '123/456/78901', null, ['Letters from the tax office (Finanzamt), e.g. the exemption notice.', 'Pisma z Finanzamtu, np. decyzja o zwolnieniu.'], { authority: 'de_fa', keep: /[0-9/ ]/ }),
 id('DE', 'de_ustid', 'vat', 'Umsatzsteuer-Identifikationsnummer (USt-IdNr.)', 'VAT ID (USt-IdNr.)', 'Numer VAT UE (USt-IdNr.)', ['DE + 9 digits', 'DE i 9 cyfr'], 'DE123456789', /^DE\d{9}$/, ['Federal Central Tax Office (BZSt); only if VAT-registered.', 'Federalny Urząd Podatkowy (BZSt); tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ }),
 id('DE', 'de_freistellung', 'charity', 'Freistellungsbescheid / Feststellungsbescheid (§ 60a AO)', 'Charitable status notice (Gemeinnützigkeit)', 'Decyzja o statusie pożytku publicznego (Gemeinnützigkeit)', ['date of the notice and tax office', 'data decyzji i urząd skarbowy'], 'Freistellungsbescheid vom 12.03.2026, Finanzamt Leipzig I', null, ['Notice from the tax office confirming charitable purposes.', 'Decyzja Finanzamtu potwierdzająca cele pożytku publicznego.'], { authority: 'de_fa', keep: /./ })],
[F('DE', 'de_ev', 'association', 'eingetragener Verein (e.V.)', 'Registered association (e.V.)', 'Stowarzyszenie rejestrowe (e.V.)', true, 'stowarzyszenie', [['de_vr', 'mandatory'], ['de_stnr', 'optional'], ['de_freistellung', 'optional', 'Many funders require charitable status (gemeinnützig).', 'Wielu grantodawców wymaga statusu gemeinnützig.'], vat('de_ustid'), ...EU_OPT]),
 F('DE', 'de_stiftung', 'foundation', 'rechtsfähige Stiftung bürgerlichen Rechts', 'Foundation under civil law', 'Fundacja prawa cywilnego', true, 'fundacja', [['de_stnr', 'optional'], ['de_freistellung', 'optional'], vat('de_ustid'), ...EU_OPT], ['Recognised by the foundation authority of the federal state.', 'Uznawana przez urząd fundacji danego landu.']),
 F('DE', 'de_ggmbh', 'nonprofit_company', 'gemeinnützige GmbH (gGmbH)', 'Non-profit limited company (gGmbH)', 'Spółka non-profit (gGmbH)', true, 'inna', [['de_hrb', 'mandatory'], ['de_stnr', 'optional'], ['de_freistellung', 'optional'], vat('de_ustid'), ...EU_OPT]),
 F('DE', 'de_nev', 'informal', 'nicht eingetragener Verein / Initiative', 'Unregistered association / initiative', 'Stowarzyszenie niezarejestrowane / inicjatywa', false, 'grupa_nieformalna', EU_INFORMAL, ['No Vereinsregister number. Neighbourhood funds and some foundations accept initiatives; otherwise apply through a registered e.V.', 'Brak numeru VR. Fundusze dzielnicowe i część fundacji przyjmują inicjatywy; inaczej – przez zarejestrowane e.V.'])],
['Neighbourhood funds (e.g. Kiezkassen, Quartiersfonds) and some foundations accept unregistered initiatives; many funders require charitable status (gemeinnützig).', 'Fundusze dzielnicowe i część fundacji przyjmują inicjatywy niezarejestrowane; wielu grantodawców wymaga statusu gemeinnützig.'])

// GRECJA
add('GR', [A('gr_court', 'Πρωτοδικείο – βιβλία σωματείων', 'Court of First Instance – register of associations', null),
  A('gr_aade', 'ΑΑΔΕ (Ανεξάρτητη Αρχή Δημοσίων Εσόδων)', 'Independent Authority for Public Revenue (AADE)', 'https://www.aade.gr/')],
[id('GR', 'gr_court_no', 'registration', 'Αριθμός εγγραφής στο βιβλίο σωματείων', 'Court registration number', 'Numer wpisu w rejestrze sądowym', ['as shown in the court decision', 'zgodnie z orzeczeniem sądu'], '1234/2020', null, ['Court decision on registration.', 'Orzeczenie sądu o wpisie.'], { authority: 'gr_court', keep: /[0-9/]/ }),
 id('GR', 'gr_afm', 'tax', 'ΑΦΜ (Αριθμός Φορολογικού Μητρώου)', 'Tax registration number (AFM)', 'Numer podatkowy (AFM)', ['9 digits', '9 cyfr'], '123456789', /^\d{9}$/, ['Tax administration (AADE).', 'Administracja podatkowa (AADE).'], { authority: 'gr_aade' }),
 id('GR', 'gr_vat', 'vat', 'ΑΦΜ ΦΠΑ (EL)', 'VAT number', 'Numer VAT', ['EL + 9 digits', 'EL i 9 cyfr'], 'EL123456789', /^EL\d{9}$/, ['Same digits as the AFM, if VAT-registered.', 'Te same cyfry co AFM (jeśli zarejestrowano do VAT).'], { keep: /[A-Z0-9]/ })],
[F('GR', 'gr_somateio', 'association', 'σωματείο', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['gr_court_no', 'mandatory'], ['gr_afm', 'mandatory'], vat('gr_vat'), ...EU_OPT]),
 F('GR', 'gr_amke', 'nonprofit_company', 'αστική μη κερδοσκοπική εταιρεία (ΑΜΚΕ)', 'Civil non-profit company (AMKE)', 'Cywilna spółka non-profit (AMKE)', true, 'inna', [['gr_court_no', 'mandatory'], ['gr_afm', 'mandatory'], vat('gr_vat'), ...EU_OPT]),
 F('GR', 'gr_idryma', 'foundation', 'ίδρυμα', 'Foundation', 'Fundacja', true, 'fundacja', [['gr_afm', 'mandatory'], vat('gr_vat'), ...EU_OPT]),
 INFORMAL_GROUP('GR', 'άτυπη ομάδα')],
['Most Greek funders require a legal entity; informal youth groups can use the European Solidarity Corps.', 'Większość greckich grantodawców wymaga osoby prawnej; nieformalne grupy młodzieży mogą korzystać z EKS.'])

// WĘGRY
add('HU', [A('hu_court', 'Törvényszék – civil szervezetek nyilvántartása', 'Regional court – register of civil organisations', 'https://birosag.hu/', 'https://birosag.hu/civil-szervezetek-nyilvantartasa'),
  A('hu_nav', 'Nemzeti Adó- és Vámhivatal (NAV)', 'National Tax and Customs Administration', 'https://nav.gov.hu/')],
[id('HU', 'hu_nyt', 'registration', 'Nyilvántartási szám', 'Court registration number', 'Numer w rejestrze sądowym', ['as shown in the register (e.g. 01-02-0012345)', 'zgodnie z rejestrem (np. 01-02-0012345)'], '01-02-0012345', null, ['Register of civil organisations (birosag.hu).', 'Rejestr organizacji obywatelskich (birosag.hu).'], { authority: 'hu_court', keep: /[0-9-]/, verification: 'public_search' }),
 id('HU', 'hu_adoszam', 'tax', 'Adószám', 'Tax number', 'Numer podatkowy (adószám)', ['11 digits: 8-1-2 (e.g. 12345678-1-42)', '11 cyfr: 8-1-2 (np. 12345678-1-42)'], '12345678-1-42', /^\d{8}-?\d-?\d{2}$/, ['Registration certificate / NAV.', 'Zaświadczenie z rejestru / NAV.'], { authority: 'hu_nav', keep: /[0-9-]/ }),
 id('HU', 'hu_vat', 'vat', 'Közösségi adószám', 'EU VAT number', 'Numer VAT UE', ['HU + 8 digits', 'HU i 8 cyfr'], 'HU12345678', /^HU\d{8}$/, ['NAV, only for organisations with intra-EU transactions.', 'NAV – tylko przy transakcjach wewnątrzunijnych.'], { keep: /[A-Z0-9]/ })],
[F('HU', 'hu_egyesulet', 'association', 'egyesület', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['hu_nyt', 'mandatory'], ['hu_adoszam', 'mandatory'], vat('hu_vat'), ...EU_OPT]),
 F('HU', 'hu_alapitvany', 'foundation', 'alapítvány', 'Foundation', 'Fundacja', true, 'fundacja', [['hu_nyt', 'mandatory'], ['hu_adoszam', 'mandatory'], vat('hu_vat'), ...EU_OPT]),
 INFORMAL_GROUP('HU', 'informális csoport')],
['National civil funds require a registered organisation; some local programmes accept informal communities represented by an individual.', 'Fundusze krajowe wymagają zarejestrowanej organizacji; część programów lokalnych przyjmuje społeczności nieformalne reprezentowane przez osobę fizyczną.'])

// IRLANDIA
add('IE', [A('ie_cro', 'Companies Registration Office (CRO)', 'Companies Registration Office (CRO)', 'https://cro.ie/', 'https://core.cro.ie/'),
  A('ie_cr', 'Charities Regulator – Register of Charities', 'Charities Regulator – Register of Charities', 'https://www.charitiesregulator.ie/', 'https://www.charitiesregulator.ie/en/information-for-the-public/search-the-register-of-charities'),
  A('ie_rev', 'Revenue Commissioners', 'Revenue Commissioners', 'https://www.revenue.ie/')],
[id('IE', 'ie_cro', 'registration', 'CRO number', 'Company number (CRO)', 'Numer spółki (CRO)', ['digits', 'cyfry'], '123456', /^\d{1,7}$/, ['Certificate of incorporation (CRO).', 'Zaświadczenie o rejestracji (CRO).'], { authority: 'ie_cro', verification: 'public_search' }),
 id('IE', 'ie_rcn', 'charity', 'Registered Charity Number (RCN)', 'Registered Charity Number (RCN)', 'Numer organizacji charytatywnej (RCN)', ['8 digits', '8 cyfr'], '20012345', /^\d{8}$/, ['Register of Charities (Charities Regulator).', 'Rejestr organizacji charytatywnych (Charities Regulator).'], { authority: 'ie_cr', verification: 'public_search' }),
 id('IE', 'ie_chy', 'charity', 'CHY number', 'Revenue charitable tax exemption number (CHY)', 'Numer zwolnienia podatkowego (CHY)', ['CHY + digits', 'CHY i cyfry'], 'CHY 12345', /^CHY\s?\d+$/i, ['Revenue charitable status letter.', 'Pismo Revenue o statusie charytatywnym.'], { authority: 'ie_rev', keep: /[A-Za-z0-9 ]/ }),
 id('IE', 'ie_tax', 'tax', 'Tax Reference Number', 'Tax reference number', 'Numer referencyjny podatnika', ['as issued by Revenue', 'zgodnie z Revenue'], '1234567T', null, ['Revenue correspondence.', 'Korespondencja z Revenue.'], { authority: 'ie_rev', keep: /[A-Za-z0-9]/ }),
 id('IE', 'ie_vat', 'vat', 'VAT number', 'VAT number', 'Numer VAT', ['IE + 8 or 9 characters', 'IE i 8 lub 9 znaków'], 'IE1234567T', /^IE\d{7}[A-Z]{1,2}$|^IE\d[A-Z]\d{5}[A-Z]$/, ['Revenue, only if VAT-registered.', 'Revenue – tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('IE', 'ie_clg', 'nonprofit_company', 'Company Limited by Guarantee (CLG)', 'Company limited by guarantee (CLG)', 'Spółka z odpowiedzialnością ograniczoną do gwarancji (CLG)', true, 'inna', [['ie_cro', 'mandatory'], ['ie_rcn', 'conditional', 'Mandatory if the organisation is a charity.', 'Obowiązkowy, jeśli organizacja jest charytatywna.'], ['ie_chy', 'conditional', 'Only if Revenue granted charitable tax exemption.', 'Tylko przy zwolnieniu podatkowym Revenue.'], ['ie_tax', 'optional'], vat('ie_vat'), ...EU_OPT]),
 F('IE', 'ie_unincorporated', 'association', 'Unincorporated association / community group', 'Unincorporated association / community group', 'Stowarzyszenie bez osobowości prawnej / grupa społeczna', false, 'stowarzyszenie_zwykle', [['ie_rcn', 'conditional', 'Mandatory if it operates as a charity.', 'Obowiązkowy, jeśli działa jako organizacja charytatywna.'], ['ie_chy', 'conditional', 'Only with charitable tax exemption.', 'Tylko przy zwolnieniu podatkowym.'], ['ie_tax', 'optional'], ...EU_OPT], ['Common legal form for community groups; has a constitution but no company number.', 'Częsta forma grup społecznych: ma statut, ale nie ma numeru spółki.']),
 F('IE', 'ie_trust', 'foundation', 'Charitable trust', 'Charitable trust', 'Trust charytatywny', false, 'fundacja', [['ie_rcn', 'mandatory'], ['ie_chy', 'conditional', 'Only with charitable tax exemption.', 'Tylko przy zwolnieniu podatkowym.'], ['ie_tax', 'optional'], ...EU_OPT]),
 INFORMAL_GROUP('IE', 'informal group')],
['Many community groups are unincorporated associations with a constitution; local schemes fund small community groups.', 'Wiele grup społecznych to stowarzyszenia bez osobowości prawnej ze statutem; programy lokalne finansują małe grupy.'])

// WŁOCHY
add('IT', [A('it_runts', 'RUNTS – Registro Unico Nazionale del Terzo Settore (Ministero del Lavoro)', 'Single National Register of the Third Sector (RUNTS)', 'https://servizi.lavoro.gov.it/runts', 'https://servizi.lavoro.gov.it/runts/it-it/Ricerca-enti'),
  A('it_ade', 'Agenzia delle Entrate', 'Revenue Agency', 'https://www.agenziaentrate.gov.it/')],
[id('IT', 'it_cf', 'tax', 'Codice fiscale', 'Tax code (codice fiscale)', 'Kod podatkowy (codice fiscale)', ['11 digits for entities', '11 cyfr dla podmiotów'], '97123450153', /^\d{11}$/, ['Certificate from the Revenue Agency; also on the bank and RUNTS documents.', 'Zaświadczenie Agenzia delle Entrate; także w dokumentach RUNTS.'], { authority: 'it_ade', checksum: 'it_piva' }),
 id('IT', 'it_runts', 'registration', 'Numero di iscrizione al RUNTS (repertorio)', 'RUNTS registration number', 'Numer wpisu w RUNTS', ['as shown in the register', 'zgodnie z rejestrem'], '12345', null, ['RUNTS public search.', 'Wyszukiwarka RUNTS.'], { authority: 'it_runts', verification: 'public_search' }),
 id('IT', 'it_piva', 'vat', 'Partita IVA', 'VAT number (Partita IVA)', 'Numer VAT (Partita IVA)', ['11 digits (IT prefix for EU use)', '11 cyfr (z prefiksem IT w UE)'], '12345678903', /^(IT)?\d{11}$/, ['Only for entities with commercial activity.', 'Tylko dla podmiotów prowadzących działalność komercyjną.'], { authority: 'it_ade', keep: /[A-Z0-9]/ })],
[F('IT', 'it_aps_odv', 'association', 'associazione (APS, ODV, ETS)', 'Association (APS, ODV, third-sector entity)', 'Stowarzyszenie (APS, ODV, podmiot trzeciego sektora)', true, 'stowarzyszenie', [['it_cf', 'mandatory'], ['it_runts', 'conditional', 'Required for third-sector entities (ETS, APS, ODV) and many public calls.', 'Wymagany dla podmiotów trzeciego sektora (ETS, APS, ODV) i w wielu konkursach publicznych.'], vat('it_piva'), ...EU_OPT]),
 F('IT', 'it_assoc_nr', 'association', 'associazione non riconosciuta', 'Unrecognised association', 'Stowarzyszenie nieuznane', false, 'stowarzyszenie_zwykle', [['it_cf', 'mandatory'], ['it_runts', 'conditional', 'Only if registered as a third-sector entity.', 'Tylko przy wpisie jako podmiot trzeciego sektora.'], vat('it_piva'), ...EU_OPT], ['Has a tax code but no legal personality.', 'Ma kod podatkowy, ale nie ma osobowości prawnej.']),
 F('IT', 'it_fondazione', 'foundation', 'fondazione', 'Foundation', 'Fundacja', true, 'fundacja', [['it_cf', 'mandatory'], ['it_runts', 'conditional', 'Required for third-sector foundations.', 'Wymagany dla fundacji trzeciego sektora.'], vat('it_piva'), ...EU_OPT]),
 F('IT', 'it_impresa_sociale', 'nonprofit_company', 'impresa sociale', 'Social enterprise', 'Przedsiębiorstwo społeczne', true, 'inna', [['it_cf', 'mandatory'], ['it_runts', 'conditional', 'Social enterprises are registered in the business register (special section).', 'Przedsiębiorstwa społeczne wpisuje się do rejestru przedsiębiorstw (sekcja specjalna).'], vat('it_piva'), ...EU_OPT]),
 INFORMAL_GROUP('IT', 'gruppo informale')],
['Some local youth calls accept informal groups (gruppi informali); most public and foundation calls require RUNTS-registered entities.', 'Część lokalnych naborów młodzieżowych przyjmuje gruppi informali; większość konkursów wymaga wpisu w RUNTS.'])

// ŁOTWA
add('LV', [A('lv_ur', 'Uzņēmumu reģistrs – biedrību un nodibinājumu reģistrs', 'Register of Enterprises – register of associations and foundations', 'https://www.ur.gov.lv/', 'https://info.ur.gov.lv/', 'https://data.gov.lv/')],
[id('LV', 'lv_reg', 'registration', 'Reģistrācijas numurs', 'Registration number', 'Numer rejestracyjny', ['11 digits', '11 cyfr'], '40008012345', /^\d{11}$/, ['Register of Enterprises; also used as tax number.', 'Rejestr przedsiębiorstw; służy też jako numer podatkowy.'], { authority: 'lv_ur', verification: 'public_search' }),
 id('LV', 'lv_vat', 'vat', 'PVN reģistrācijas numurs', 'VAT number', 'Numer VAT', ['LV + 11 digits', 'LV i 11 cyfr'], 'LV40008012345', /^LV\d{11}$/, ['State Revenue Service, only if VAT-registered.', 'Służba Dochodów Państwowych – tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('LV', 'lv_biedriba', 'association', 'biedrība', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['lv_reg', 'mandatory'], vat('lv_vat'), ...EU_OPT]),
 F('LV', 'lv_nodibinajums', 'foundation', 'nodibinājums', 'Foundation', 'Fundacja', true, 'fundacja', [['lv_reg', 'mandatory'], vat('lv_vat'), ...EU_OPT]),
 INFORMAL_GROUP('LV', 'neformāla grupa')],
['Most public calls require a registered biedrība; informal youth groups can use the European Solidarity Corps.', 'Większość konkursów wymaga zarejestrowanej biedrība; nieformalne grupy młodzieży mogą korzystać z EKS.'])

// LITWA
add('LT', [A('lt_rc', 'Registrų centras – Juridinių asmenų registras', 'State Enterprise Centre of Registers – Register of Legal Entities', 'https://www.registrucentras.lt/', 'https://www.registrucentras.lt/jar/p/')],
[id('LT', 'lt_kodas', 'registration', 'Juridinio asmens kodas', 'Legal entity code', 'Kod osoby prawnej', ['9 digits', '9 cyfr'], '123456789', /^\d{9}$/, ['Register of Legal Entities; also used as tax ID.', 'Rejestr osób prawnych; służy też jako identyfikator podatkowy.'], { authority: 'lt_rc', verification: 'public_search' }),
 id('LT', 'lt_vat', 'vat', 'PVM mokėtojo kodas', 'VAT number', 'Numer VAT', ['LT + 9 or 12 digits', 'LT i 9 lub 12 cyfr'], 'LT123456715', /^LT(\d{9}|\d{12})$/, ['State Tax Inspectorate, only if VAT-registered.', 'Inspektorat podatkowy – tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('LT', 'lt_asociacija', 'association', 'asociacija', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['lt_kodas', 'mandatory'], vat('lt_vat'), ...EU_OPT]),
 F('LT', 'lt_vsi', 'nonprofit_company', 'viešoji įstaiga (VšĮ)', 'Public institution (non-profit)', 'Instytucja publiczna non-profit (VšĮ)', true, 'inna', [['lt_kodas', 'mandatory'], vat('lt_vat'), ...EU_OPT]),
 F('LT', 'lt_fondas', 'foundation', 'labdaros ir paramos fondas', 'Charity and support foundation', 'Fundacja charytatywna', true, 'fundacja', [['lt_kodas', 'mandatory'], vat('lt_vat'), ...EU_OPT]),
 F('LT', 'lt_bendruomene', 'association', 'bendruomeninė organizacija', 'Community organisation', 'Organizacja społeczności lokalnej', true, 'stowarzyszenie', [['lt_kodas', 'mandatory'], ...EU_OPT]),
 INFORMAL_GROUP('LT', 'neformali grupė')],
['Municipal community-activity calls are for registered community organisations; informal youth groups can use the European Solidarity Corps.', 'Gminne konkursy dla społeczności są dla zarejestrowanych organizacji; nieformalne grupy młodzieży mogą korzystać z EKS.'])

// LUKSEMBURG
add('LU', [A('lu_lbr', 'Luxembourg Business Registers (RCS)', 'Luxembourg Business Registers (RCS)', 'https://www.lbr.lu/', 'https://www.lbr.lu/')],
[id('LU', 'lu_rcs', 'registration', 'Numéro RCS', 'Trade and companies register number (RCS)', 'Numer RCS', ['F + digits for associations and foundations', 'F i cyfry dla stowarzyszeń i fundacji'], 'F1234', /^[FB]\d+$/, ['Luxembourg Business Registers extract.', 'Wyciąg z Luxembourg Business Registers.'], { authority: 'lu_lbr', keep: /[A-Z0-9]/, verification: 'public_search' }),
 id('LU', 'lu_matricule', 'tax', 'Matricule national / numéro d’identification fiscale', 'National identification number (tax)', 'Krajowy numer identyfikacyjny (podatkowy)', ['13 digits', '13 cyfr'], '2020 6100 12345', /^\d{13}$/, ['Tax administration (ACD).', 'Administracja podatkowa (ACD).']),
 id('LU', 'lu_vat', 'vat', 'Numéro de TVA', 'VAT number', 'Numer VAT', ['LU + 8 digits', 'LU i 8 cyfr'], 'LU12345678', /^LU\d{8}$/, ['Only if VAT-registered.', 'Tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('LU', 'lu_asbl', 'association', 'association sans but lucratif (asbl)', 'Non-profit association (asbl)', 'Stowarzyszenie non-profit (asbl)', true, 'stowarzyszenie', [['lu_rcs', 'mandatory'], ['lu_matricule', 'optional'], vat('lu_vat'), ...EU_OPT]),
 F('LU', 'lu_fondation', 'foundation', 'fondation', 'Foundation', 'Fundacja', true, 'fundacja', [['lu_rcs', 'mandatory'], ['lu_matricule', 'optional'], vat('lu_vat'), ...EU_OPT]),
 F('LU', 'lu_de_fait', 'informal', 'association de fait', 'De facto association', 'Stowarzyszenie faktyczne', false, 'grupa_nieformalna', EU_INFORMAL)],
['National funds generally require a registered asbl; informal youth groups can use the European Solidarity Corps.', 'Fundusze krajowe zwykle wymagają asbl; nieformalne grupy młodzieży mogą korzystać z EKS.'])

// MALTA
add('MT', [A('mt_cvo', 'Office of the Commissioner for Voluntary Organisations', 'Office of the Commissioner for Voluntary Organisations', 'https://www.voluntaryorganisations.gov.mt/'),
  A('mt_mbr', 'Malta Business Registry', 'Malta Business Registry', 'https://mbr.mt/')],
[id('MT', 'mt_vo', 'registration', 'VO number', 'Voluntary organisation enrolment number (VO)', 'Numer organizacji wolontariackiej (VO)', ['VO/ + digits', 'VO/ i cyfry'], 'VO/1234', /^VO\/?\d+$/i, ['Enrolment certificate from the Commissioner for Voluntary Organisations.', 'Zaświadczenie od Komisarza ds. Organizacji Wolontariackich.'], { authority: 'mt_cvo', keep: /[A-Za-z0-9/]/, verification: 'public_search' }),
 id('MT', 'mt_tin', 'tax', 'Tax Identification Number', 'Tax identification number', 'Numer identyfikacji podatkowej', ['as issued by the Commissioner for Revenue', 'zgodnie z urzędem podatkowym'], '987654321', null, ['Commissioner for Revenue (MTCA).', 'Urząd podatkowy (MTCA).']),
 id('MT', 'mt_vat', 'vat', 'VAT number', 'VAT number', 'Numer VAT', ['MT + 8 digits', 'MT i 8 cyfr'], 'MT12345678', /^MT\d{8}$/, ['Only if VAT-registered.', 'Tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('MT', 'mt_association', 'association', 'voluntary organisation – association', 'Voluntary organisation (association)', 'Organizacja wolontariacka (stowarzyszenie)', true, 'stowarzyszenie', [['mt_vo', 'conditional', 'Enrolment with the Commissioner is voluntary, but most national funding schemes (MCVS) require it.', 'Wpis u Komisarza jest dobrowolny, ale większość krajowych programów (MCVS) go wymaga.'], ['mt_tin', 'optional'], vat('mt_vat'), ...EU_OPT]),
 F('MT', 'mt_foundation', 'foundation', 'foundation', 'Foundation', 'Fundacja', true, 'fundacja', [['mt_vo', 'conditional', 'If enrolled as a voluntary organisation.', 'Jeśli wpisana jako organizacja wolontariacka.'], ['mt_tin', 'optional'], vat('mt_vat'), ...EU_OPT]),
 INFORMAL_GROUP('MT', 'informal group')],
['National schemes (MCVS) require enrolment as a voluntary organisation; informal youth groups can use the European Solidarity Corps.', 'Programy krajowe wymagają wpisu jako organizacja wolontariacka; nieformalne grupy młodzieży mogą korzystać z EKS.'])

// HOLANDIA
add('NL', [A('nl_kvk', 'Kamer van Koophandel (KVK) – Handelsregister', 'Chamber of Commerce (KVK) – Business Register', 'https://www.kvk.nl/', 'https://www.kvk.nl/zoeken/', 'https://developers.kvk.nl/'),
  A('nl_bd', 'Belastingdienst', 'Tax and Customs Administration', 'https://www.belastingdienst.nl/')],
[id('NL', 'nl_kvk', 'registration', 'KVK-nummer', 'Chamber of Commerce number (KVK)', 'Numer KVK', ['8 digits', '8 cyfr'], '12345678', /^\d{8}$/, ['KVK extract (uittreksel).', 'Wyciąg z KVK.'], { authority: 'nl_kvk', verification: 'api' }),
 id('NL', 'nl_rsin', 'tax', 'RSIN', 'Legal entities and partnerships information number (RSIN)', 'Numer RSIN', ['9 digits', '9 cyfr'], '123456782', /^\d{9}$/, ['KVK extract; used as the tax ID of legal entities.', 'Wyciąg z KVK; identyfikator podatkowy osoby prawnej.'], { authority: 'nl_kvk', checksum: 'nl_rsin' }),
 id('NL', 'nl_btw', 'vat', 'Btw-identificatienummer', 'VAT ID', 'Numer VAT', ['NL + 9 digits + B + 2 digits', 'NL, 9 cyfr, B i 2 cyfry'], 'NL123456782B01', /^NL\d{9}B\d{2}$/, ['Tax administration, only if VAT-registered.', 'Belastingdienst – tylko przy rejestracji VAT.'], { authority: 'nl_bd', keep: /[A-Z0-9]/ }),
 id('NL', 'nl_anbi', 'charity', 'ANBI-status', 'Public benefit organisation status (ANBI)', 'Status organizacji pożytku publicznego (ANBI)', ['status (identified by RSIN)', 'status (identyfikowany numerem RSIN)'], 'ANBI sinds 01-01-2020', null, ['ANBI search on belastingdienst.nl.', 'Wyszukiwarka ANBI na belastingdienst.nl.'], { authority: 'nl_bd', keep: /./, verification: 'public_search' })],
[F('NL', 'nl_stichting', 'foundation', 'stichting', 'Foundation (stichting)', 'Fundacja (stichting)', true, 'fundacja', [['nl_kvk', 'mandatory'], ['nl_rsin', 'mandatory'], ['nl_anbi', 'optional'], vat('nl_btw'), ...EU_OPT]),
 F('NL', 'nl_vereniging', 'association', 'vereniging met volledige rechtsbevoegdheid', 'Association with full legal capacity', 'Stowarzyszenie z pełną zdolnością prawną', true, 'stowarzyszenie', [['nl_kvk', 'mandatory'], ['nl_rsin', 'mandatory'], ['nl_anbi', 'optional'], vat('nl_btw'), ...EU_OPT]),
 F('NL', 'nl_vereniging_beperkt', 'association', 'vereniging met beperkte rechtsbevoegdheid', 'Association with limited legal capacity', 'Stowarzyszenie z ograniczoną zdolnością prawną', true, 'stowarzyszenie_zwykle', [['nl_kvk', 'conditional', 'Registration in the KVK is optional for these associations, but many funders ask for it.', 'Wpis do KVK nie jest obowiązkowy, ale wielu grantodawców go wymaga.'], ['nl_rsin', 'conditional', 'If registered in the KVK.', 'Jeśli wpisano do KVK.'], vat('nl_btw'), ...EU_OPT]),
 INFORMAL_GROUP('NL', 'bewonersinitiatief / informele groep')],
['Municipal neighbourhood budgets and some funds accept residents’ initiatives; others (e.g. Oranje Fonds) require a registered organisation to apply on the group’s behalf.', 'Budżety dzielnicowe i część funduszy przyjmują inicjatywy mieszkańców; inne wymagają organizacji składającej wniosek w imieniu grupy.'])

// POLSKA (pola zgodne z dotychczasowym profilem: KRS / NIP / REGON)
add('PL', [A('pl_krs', 'Krajowy Rejestr Sądowy (KRS)', 'National Court Register (KRS)', 'https://ekrs.ms.gov.pl/', 'https://wyszukiwarka-krs.ms.gov.pl/', 'https://api-krs.ms.gov.pl/'),
  A('pl_starosta', 'Starosta – ewidencja stowarzyszeń zwykłych', 'District office – register of ordinary associations', null),
  A('pl_gus', 'GUS – rejestr REGON', 'Statistics Poland – REGON register', 'https://wyszukiwarkaregon.stat.gov.pl/', 'https://wyszukiwarkaregon.stat.gov.pl/')],
[id('PL', 'pl_krs', 'registration', 'Numer KRS', 'National Court Register number (KRS)', 'Numer KRS', ['10 digits', '10 cyfr'], '0000123456', /^\d{10}$/, ['KRS extract (ekrs.ms.gov.pl).', 'Odpis z KRS (ekrs.ms.gov.pl).'], { authority: 'pl_krs', legacyKey: 'registrationNumber', verification: 'api' }),
 id('PL', 'pl_ewid', 'registration', 'Numer w ewidencji stowarzyszeń zwykłych', 'Register of ordinary associations number', 'Numer w ewidencji stowarzyszeń zwykłych', ['as issued by the district office', 'zgodnie z ewidencją starosty'], '12/2024', null, ['Decision of the district office (starosta).', 'Zaświadczenie starosty.'], { authority: 'pl_starosta', legacyKey: 'registrationNumber', keep: /./ }),
 id('PL', 'pl_nip', 'tax', 'NIP', 'Tax identification number (NIP)', 'NIP', ['10 digits', '10 cyfr'], '1234563218', /^\d{10}$/, ['Tax office confirmation / KRS extract.', 'Potwierdzenie z urzędu skarbowego / odpis KRS.'], { checksum: 'pl_nip', legacyKey: 'nip', verification: 'api' }),
 id('PL', 'pl_regon', 'statistical', 'REGON', 'Statistical number (REGON)', 'REGON', ['9 or 14 digits', '9 lub 14 cyfr'], '123456785', /^(\d{9}|\d{14})$/, ['REGON certificate (GUS).', 'Zaświadczenie o numerze REGON (GUS).'], { authority: 'pl_gus', checksum: 'pl_regon', legacyKey: 'regon', verification: 'public_search' }),
 id('PL', 'pl_vat', 'vat', 'Numer VAT UE', 'EU VAT number', 'Numer VAT UE', ['PL + NIP', 'PL i NIP'], 'PL1234563218', /^PL\d{10}$/, ['Only for organisations registered for intra-EU VAT.', 'Tylko dla organizacji zarejestrowanych do VAT UE.'], { keep: /[A-Z0-9]/ })],
[F('PL', 'pl_stowarzyszenie', 'association', 'stowarzyszenie rejestrowe', 'Registered association', 'Stowarzyszenie rejestrowe', true, 'stowarzyszenie', [['pl_krs', 'mandatory'], ['pl_nip', 'mandatory'], ['pl_regon', 'mandatory'], vat('pl_vat'), ...EU_OPT]),
 F('PL', 'pl_fundacja', 'foundation', 'fundacja', 'Foundation', 'Fundacja', true, 'fundacja', [['pl_krs', 'mandatory'], ['pl_nip', 'mandatory'], ['pl_regon', 'mandatory'], vat('pl_vat'), ...EU_OPT]),
 F('PL', 'pl_stow_zwykle', 'association', 'stowarzyszenie zwykłe', 'Ordinary association (no legal personality)', 'Stowarzyszenie zwykłe', false, 'stowarzyszenie_zwykle', [['pl_ewid', 'mandatory'], ['pl_nip', 'mandatory'], ['pl_regon', 'mandatory'], ...EU_OPT]),
 F('PL', 'pl_inna', 'other', 'inna forma (np. spółka non-profit, KGW, organizacja kościelna)', 'Other form (e.g. non-profit company)', 'Inna forma (np. spółka non-profit, KGW)', true, 'inna', [['pl_krs', 'optional'], ['pl_nip', 'optional'], ['pl_regon', 'optional'], vat('pl_vat'), ...EU_OPT]),
 F('PL', 'pl_informal', 'informal', 'grupa nieformalna', 'Informal group', 'Grupa nieformalna', false, 'grupa_nieformalna', EU_INFORMAL, ['Can apply e.g. for a local initiative (art. 19b) or through a patron organisation.', 'Może złożyć np. wniosek o inicjatywę lokalną (art. 19b) albo aplikować przez organizację-patrona.'])],
['Informal groups can apply for local initiatives (art. 19b), microgrants via operators (e.g. Działaj Lokalnie) or through a patron organisation.', 'Grupy nieformalne mogą składać wnioski o inicjatywę lokalną (art. 19b), mikrogranty przez operatorów albo przez organizację-patrona.'])

// PORTUGALIA
add('PT', [A('pt_rnpc', 'Registo Nacional de Pessoas Coletivas (IRN)', 'National Register of Legal Persons (RNPC)', 'https://irn.justica.gov.pt/'),
  A('pt_at', 'Autoridade Tributária e Aduaneira', 'Tax and Customs Authority', 'https://www.portaldasfinancas.gov.pt/')],
[id('PT', 'pt_nipc', 'registration', 'NIPC (número de identificação de pessoa coletiva)', 'Legal person identification number (NIPC)', 'Numer identyfikacyjny osoby prawnej (NIPC)', ['9 digits', '9 cyfr'], '501234560', /^\d{9}$/, ['Legal person card (cartão de pessoa coletiva); also the tax number.', 'Karta osoby prawnej; to także numer podatkowy.'], { authority: 'pt_rnpc', checksum: 'pt_nif' }),
 id('PT', 'pt_vat', 'vat', 'Número de IVA', 'VAT number', 'Numer VAT', ['PT + NIPC', 'PT i NIPC'], 'PT501234560', /^PT\d{9}$/, ['Only if VAT-registered.', 'Tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('PT', 'pt_associacao', 'association', 'associação', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['pt_nipc', 'mandatory'], vat('pt_vat'), ...EU_OPT]),
 F('PT', 'pt_fundacao', 'foundation', 'fundação', 'Foundation', 'Fundacja', true, 'fundacja', [['pt_nipc', 'mandatory'], vat('pt_vat'), ...EU_OPT]),
 F('PT', 'pt_ipss', 'other', 'IPSS (instituição particular de solidariedade social)', 'Private social solidarity institution (IPSS)', 'Prywatna instytucja solidarności społecznej (IPSS)', true, 'inna', [['pt_nipc', 'mandatory'], vat('pt_vat'), ...EU_OPT]),
 INFORMAL_GROUP('PT', 'grupo informal')],
['Youth programmes accept informal groups after registration in the national youth register (RNAJ); most other calls require a legal person.', 'Programy młodzieżowe przyjmują grupy nieformalne po wpisie do rejestru RNAJ; inne nabory wymagają osoby prawnej.'])

// RUMUNIA
add('RO', [A('ro_jud', 'Judecătoria – Registrul asociațiilor și fundațiilor', 'Local court – Register of associations and foundations', null),
  A('ro_mj', 'Ministerul Justiției – Registrul național ONG', 'Ministry of Justice – National NGO Register', 'https://www.just.ro/'),
  A('ro_anaf', 'ANAF', 'National Agency for Fiscal Administration (ANAF)', 'https://www.anaf.ro/')],
[id('RO', 'ro_reg', 'registration', 'Număr de înscriere în Registrul asociațiilor și fundațiilor', 'Register of associations and foundations number', 'Numer w rejestrze stowarzyszeń i fundacji', ['as shown in the court register', 'zgodnie z rejestrem sądowym'], '12/2020', null, ['Court registration certificate.', 'Zaświadczenie o wpisie z sądu.'], { authority: 'ro_jud', keep: /./ }),
 id('RO', 'ro_cif', 'tax', 'CIF (cod de identificare fiscală)', 'Fiscal identification code (CIF)', 'Kod identyfikacji podatkowej (CIF)', ['2–10 digits', '2–10 cyfr'], '12345678', /^\d{2,10}$/, ['ANAF registration certificate.', 'Zaświadczenie ANAF.'], { authority: 'ro_anaf', verification: 'public_search' }),
 id('RO', 'ro_vat', 'vat', 'Cod de TVA', 'VAT number', 'Numer VAT', ['RO + CIF', 'RO i CIF'], 'RO12345678', /^RO\d{2,10}$/, ['Only if VAT-registered.', 'Tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('RO', 'ro_asociatie', 'association', 'asociație', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['ro_reg', 'mandatory'], ['ro_cif', 'mandatory'], vat('ro_vat'), ...EU_OPT]),
 F('RO', 'ro_fundatie', 'foundation', 'fundație', 'Foundation', 'Fundacja', true, 'fundacja', [['ro_reg', 'mandatory'], ['ro_cif', 'mandatory'], vat('ro_vat'), ...EU_OPT]),
 INFORMAL_GROUP('RO', 'grup de inițiativă')],
['Community foundations explicitly accept initiative groups (grupuri de inițiativă) of a few people; public funds require a registered NGO.', 'Fundacje lokalne przyjmują grupy inicjatywne kilku osób; fundusze publiczne wymagają zarejestrowanej organizacji.'])

// SŁOWACJA
add('SK', [A('sk_mv', 'Ministerstvo vnútra SR – registre mimovládnych neziskových organizácií', 'Ministry of Interior – registers of non-governmental non-profit organisations', 'https://www.minv.sk/', 'https://ives.minv.sk/rmno'),
  A('sk_rpo', 'Register právnických osôb (Štatistický úrad SR)', 'Register of Legal Entities (Statistical Office)', 'https://rpo.statistics.sk/', 'https://rpo.statistics.sk/', 'https://api.statistics.sk/rpo/')],
[id('SK', 'sk_ico', 'registration', 'IČO (identifikačné číslo organizácie)', 'Organisation identification number (IČO)', 'Numer IČO', ['8 digits', '8 cyfr'], '12345678', /^\d{8}$/, ['Register extract / Register of Legal Entities (RPO).', 'Wyciąg z rejestru / RPO.'], { authority: 'sk_rpo', verification: 'api' }),
 id('SK', 'sk_dic', 'tax', 'DIČ (daňové identifikačné číslo)', 'Tax ID (DIČ)', 'Numer podatkowy (DIČ)', ['10 digits', '10 cyfr'], '2021234567', /^\d{10}$/, ['Tax office registration.', 'Rejestracja w urzędzie skarbowym.']),
 id('SK', 'sk_icdph', 'vat', 'IČ DPH', 'VAT number', 'Numer VAT', ['SK + 10 digits', 'SK i 10 cyfr'], 'SK2021234567', /^SK\d{10}$/, ['Only if VAT-registered.', 'Tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('SK', 'sk_oz', 'association', 'občianske združenie', 'Civic association', 'Stowarzyszenie obywatelskie', true, 'stowarzyszenie', [['sk_ico', 'mandatory'], ['sk_dic', 'conditional', 'Only if registered with the tax office.', 'Tylko przy rejestracji podatkowej.'], vat('sk_icdph'), ...EU_OPT]),
 F('SK', 'sk_nadacia', 'foundation', 'nadácia / neinvestičný fond', 'Foundation / non-investment fund', 'Fundacja / fundusz nieinwestycyjny', true, 'fundacja', [['sk_ico', 'mandatory'], ['sk_dic', 'conditional', 'Only if tax-registered.', 'Tylko przy rejestracji podatkowej.'], vat('sk_icdph'), ...EU_OPT]),
 F('SK', 'sk_no', 'nonprofit_company', 'nezisková organizácia poskytujúca všeobecne prospešné služby', 'Non-profit organisation providing public-benefit services', 'Organizacja non-profit świadcząca usługi pożytku publicznego', true, 'inna', [['sk_ico', 'mandatory'], ['sk_dic', 'conditional', 'Only if tax-registered.', 'Tylko przy rejestracji podatkowej.'], vat('sk_icdph'), ...EU_OPT]),
 INFORMAL_GROUP('SK', 'neformálna skupina')],
['Some foundation programmes accept informal groups; public and EEA civil-society funds require registered NGOs.', 'Część programów fundacji przyjmuje grupy nieformalne; fundusze publiczne i EOG wymagają zarejestrowanych organizacji.'])

// SŁOWENIA
add('SI', [A('si_ajpes', 'AJPES – Poslovni register Slovenije / register društev', 'AJPES – Slovenian Business Register / register of societies', 'https://www.ajpes.si/', 'https://www.ajpes.si/prs/'),
  A('si_ue', 'Upravna enota', 'Administrative unit', 'https://e-uprava.gov.si/'),
  A('si_furs', 'Finančna uprava RS (FURS)', 'Financial Administration (FURS)', 'https://www.fu.gov.si/')],
[id('SI', 'si_maticna', 'registration', 'Matična številka', 'Registration number (matična številka)', 'Numer rejestrowy (matična številka)', ['as shown in the AJPES register', 'zgodnie z rejestrem AJPES'], '1234567000', null, ['AJPES business register.', 'Rejestr AJPES.'], { authority: 'si_ajpes', verification: 'public_search' }),
 id('SI', 'si_davcna', 'tax', 'Davčna številka', 'Tax number', 'Numer podatkowy', ['8 digits', '8 cyfr'], '12345678', /^\d{8}$/, ['Financial Administration (FURS).', 'Administracja finansowa (FURS).'], { authority: 'si_furs' }),
 id('SI', 'si_vat', 'vat', 'Identifikacijska številka za DDV', 'VAT number', 'Numer VAT', ['SI + 8 digits', 'SI i 8 cyfr'], 'SI12345678', /^SI\d{8}$/, ['Only if VAT-registered.', 'Tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('SI', 'si_drustvo', 'association', 'društvo', 'Society (association)', 'Stowarzyszenie (društvo)', true, 'stowarzyszenie', [['si_maticna', 'mandatory'], ['si_davcna', 'mandatory'], vat('si_vat'), ...EU_OPT]),
 F('SI', 'si_zavod', 'nonprofit_company', 'zasebni zavod', 'Private institute (zavod)', 'Prywatny instytut (zavod)', true, 'inna', [['si_maticna', 'mandatory'], ['si_davcna', 'mandatory'], vat('si_vat'), ...EU_OPT]),
 F('SI', 'si_ustanova', 'foundation', 'ustanova', 'Foundation (ustanova)', 'Fundacja (ustanova)', true, 'fundacja', [['si_maticna', 'mandatory'], ['si_davcna', 'mandatory'], vat('si_vat'), ...EU_OPT]),
 INFORMAL_GROUP('SI', 'neformalna skupina')],
['Public and municipal calls require registered legal entities; informal youth groups can apply in some youth measures with a signed members’ form.', 'Konkursy publiczne i gminne wymagają osoby prawnej; nieformalne grupy młodzieży mogą aplikować w części działań młodzieżowych.'])

// HISZPANIA
add('ES', [A('es_rna', 'Registro Nacional de Asociaciones (Ministerio del Interior) o registros autonómicos', 'National Register of Associations (Ministry of the Interior) or regional registers', 'https://www.interior.gob.es/', 'https://sede.interior.gob.es/'),
  A('es_rf', 'Registro de Fundaciones (estatal o autonómico)', 'Register of Foundations (state or regional)', null),
  A('es_aeat', 'Agencia Tributaria (AEAT)', 'Tax Agency (AEAT)', 'https://sede.agenciatributaria.gob.es/')],
[id('ES', 'es_reg', 'registration', 'Número de inscripción registral', 'Registration number', 'Numer wpisu w rejestrze', ['as shown in the national or regional register', 'zgodnie z rejestrem krajowym lub regionalnym'], 'Sección 1ª, número 612345', null, ['Registration resolution from the register of associations or foundations.', 'Postanowienie o wpisie do rejestru stowarzyszeń lub fundacji.'], { authority: 'es_rna', keep: /./ }),
 id('ES', 'es_nif', 'tax', 'NIF (número de identificación fiscal)', 'Tax identification number (NIF)', 'Numer identyfikacji podatkowej (NIF)', ['letter + 7 digits + control character (associations and foundations start with G)', 'litera, 7 cyfr i znak kontrolny (stowarzyszenia i fundacje zaczynają się od G)'], 'G12345678', /^[A-Z]\d{7}[0-9A-J]$/, ['NIF card from the Tax Agency.', 'Karta NIF z Agencia Tributaria.'], { authority: 'es_aeat', keep: /[A-Z0-9]/ }),
 id('ES', 'es_vat', 'vat', 'NIF-IVA', 'VAT number', 'Numer VAT', ['ES + NIF', 'ES i NIF'], 'ESG12345678', /^ES[A-Z0-9]\d{7}[A-Z0-9]$/, ['Only if registered for intra-EU VAT.', 'Tylko przy rejestracji do VAT UE.'], { keep: /[A-Z0-9]/ })],
[F('ES', 'es_asociacion', 'association', 'asociación', 'Association', 'Stowarzyszenie', true, 'stowarzyszenie', [['es_reg', 'mandatory'], ['es_nif', 'mandatory'], vat('es_vat'), ...EU_OPT], ['Registered in the national register or in the register of the autonomous community, depending on the scope of activity.', 'Wpis w rejestrze krajowym albo wspólnoty autonomicznej, zależnie od zasięgu działania.']),
 F('ES', 'es_fundacion', 'foundation', 'fundación', 'Foundation', 'Fundacja', true, 'fundacja', [['es_reg', 'mandatory'], ['es_nif', 'mandatory'], vat('es_vat'), ...EU_OPT]),
 INFORMAL_GROUP('ES', 'grupo informal / colectivo')],
['Some regional youth lines accept informal youth groups; IRPF and most foundation calls require registered entities.', 'Część regionalnych programów młodzieżowych przyjmuje grupy nieformalne; IRPF i większość fundacji wymaga zarejestrowanych podmiotów.'])

// SZWECJA
add('SE', [A('se_skv', 'Skatteverket', 'Swedish Tax Agency', 'https://www.skatteverket.se/'),
  A('se_bv', 'Bolagsverket', 'Swedish Companies Registration Office', 'https://bolagsverket.se/'),
  A('se_lst', 'Länsstyrelsen – stiftelseregistret', 'County Administrative Board – register of foundations', 'https://www.lansstyrelsen.se/')],
[id('SE', 'se_orgnr', 'registration', 'Organisationsnummer', 'Organisation number', 'Numer organizacji (organisationsnummer)', ['10 digits (NNNNNN-NNNN)', '10 cyfr (NNNNNN-NNNN)'], '802400-0005', /^\d{6}-?\d{4}$/, ['Skatteverket decision (ideell förening) or register extract.', 'Decyzja Skatteverket (ideell förening) lub wyciąg z rejestru.'], { authority: 'se_skv', checksum: 'luhn', keep: /[0-9-]/ }),
 id('SE', 'se_vat', 'vat', 'Momsregistreringsnummer', 'VAT number', 'Numer VAT', ['SE + 10 digits + 01', 'SE, 10 cyfr i 01'], 'SE802400000501', /^SE\d{10}01$/, ['Only if VAT-registered.', 'Tylko przy rejestracji VAT.'], { keep: /[A-Z0-9]/ })],
[F('SE', 'se_ideell', 'association', 'ideell förening', 'Non-profit association', 'Stowarzyszenie non-profit (ideell förening)', true, 'stowarzyszenie', [['se_orgnr', 'conditional', 'Assigned by Skatteverket on request; usually needed for a bank account and grants.', 'Nadawany przez Skatteverket na wniosek; zwykle potrzebny do konta i grantów.'], vat('se_vat'), ...EU_OPT]),
 F('SE', 'se_stiftelse', 'foundation', 'stiftelse', 'Foundation', 'Fundacja', true, 'fundacja', [['se_orgnr', 'mandatory'], vat('se_vat'), ...EU_OPT]),
 INFORMAL_GROUP('SE', 'informell grupp')],
['Most Swedish funders require an association with an organisation number; informal youth groups can use the European Solidarity Corps.', 'Większość szwedzkich grantodawców wymaga stowarzyszenia z numerem organizacji; nieformalne grupy młodzieży mogą korzystać z EKS.'])

export const ORG_CONFIG: Record<string, CountryOrgConfig> = Object.fromEntries(COUNTRIES.map((c) => [c.country, c]))

export const countryConfig = (country: string | null | undefined): CountryOrgConfig | null => ORG_CONFIG[String(country ?? '').toUpperCase()] ?? null
export const legalFormById = (id: string | null | undefined): LegalForm | null => (id ? COUNTRIES.flatMap((c) => c.legalForms).find((f) => f.id === id) ?? null : null)
export const identifierById = (id: string): IdentifierDef | null => COUNTRIES.flatMap((c) => c.identifiers).find((i) => i.id === id) ?? null
/** Forma prawna dla dawnego profilu (tylko OrgType) – w kraju organizacji. */
export function legalFormFor(country: string, orgType: string | null | undefined): LegalForm | null {
  const c = countryConfig(country)
  if (!c || !orgType) return null
  return c.legalForms.find((f) => f.orgType === orgType) ?? null
}
