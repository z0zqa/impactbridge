/**
 * KRAJOWE ŹRÓDŁA FINANSOWANIA – EDYCJA EUROPEJSKA (26 państw UE poza Polską)
 *
 * Dla każdego kraju: narodowe agencje Erasmus+ i Europejskiego Korpusu Solidarności (te same programy UE, nabory
 * ogłaszane krajowo), publiczne fundusze dla społeczeństwa obywatelskiego oraz największe fundacje udzielające grantów
 * organizacjom pozarządowym. Polska ma osobny, szczegółowy katalog (funders.mjs, registry.mjs).
 *
 * Status weryfikacji: katalog opracowany 02.12.2026 na podstawie publicznie znanych instytucji; adresy NIE zostały
 * jeszcze automatycznie pobrane z serwera (środowisko budowy nie miało dostępu do tych domen) – stąd `verified: null`
 * i w interfejsie informacja „sprawdź na stronie”. Przed publicznym uruchomieniem: uruchom skrypt sprawdzający adresy
 * (HTTP 200, robots.txt) i uzupełnij `verified`, jak w katalogu polskim.
 *
 * Wszystkie wpisy mają `kind: 'search'` – serwer nie przegląda tych stron sam (różne języki i układy), ale rozpoznaje
 * je jako oficjalne źródła w wynikach wyszukiwarki, a wyszukiwanie zawęża zapytania do kraju organizacji.
 * Teksty (name/note/applicants) są po angielsku – edycja europejska działa po angielsku.
 */

import RESEARCH from './national-research.json' with { type: 'json' }

const NA = 'Erasmus+ national agency'
const ESC = 'European Solidarity Corps'

/** [kod, id, nazwa, typ, domeny, adres, tematy, kto może, opis] */
const ROWS = [
  // Austria
  ['AT', 'oead', 'OeAD – Erasmus+ and European Solidarity Corps Austria', 'ue', ['erasmusplus.at', 'oead.at'], 'https://www.erasmusplus.at/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, youth organisations, NGOs, informal groups of young people (ESC solidarity projects)', `${NA} for education, youth and ${ESC} in Austria.`],
  ['AT', 'at-fgoe', 'Fonds Gesundes Österreich (Healthy Austria Fund)', 'publiczna', ['fgoe.org'], 'https://fgoe.org/', ['zdrowie', 'lokalne', 'seniorzy'], 'non-profit organisations, municipalities, schools', 'National fund for health promotion projects, including community and neighbourhood projects.'],
  // Belgia
  ['BE', 'be-jint', 'JINT – Erasmus+ Youth and European Solidarity Corps (Flanders)', 'ue', ['jint.be'], 'https://www.jint.be/', ['mlodziez', 'wolontariat'], 'youth organisations, youth workers, informal groups of young people', `${NA} for youth and ${ESC} in the Flemish Community.`],
  ['BE', 'be-bij', 'Bureau International Jeunesse (BIJ) – Erasmus+ Youth and ESC (Wallonia-Brussels)', 'ue', ['lebij.be'], 'https://www.lebij.be/', ['mlodziez', 'wolontariat'], 'youth organisations and informal groups of young people', `${NA} for youth and ${ESC} in the French-speaking Community.`],
  ['BE', 'be-epos', 'Epos – Erasmus+ Education and Training (Flanders)', 'ue', ['epos-vlaanderen.be'], 'https://www.epos-vlaanderen.be/', ['edukacja'], 'schools, adult education providers, organisations active in education', `${NA} for education and training in Flanders.`],
  ['BE', 'be-aef', 'AEF-Europe – Erasmus+ Education and Training (Wallonia-Brussels)', 'ue', ['aef-europe.be'], 'https://www.aef-europe.be/', ['edukacja'], 'schools, adult education providers, organisations active in education', `${NA} for education and training in the French-speaking Community.`],
  ['BE', 'be-kbs', 'King Baudouin Foundation', 'prywatna', ['kbs-frb.be'], 'https://kbs-frb.be/en/calls', ['wlaczenie', 'lokalne', 'zdrowie', 'kultura', 'obywatelskie'], 'Belgian non-profit organisations and local initiatives (depends on the call)', 'Large public-benefit foundation running regular calls for projects across Belgium.'],
  // Bułgaria
  ['BG', 'bg-hrdc', 'Human Resource Development Centre – Erasmus+ and ESC Bulgaria', 'ue', ['hrdc.bg'], 'https://hrdc.bg/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Bulgaria.`],
  ['BG', 'bg-acf', 'Active Citizens Fund Bulgaria (EEA and Norway Grants)', 'zagraniczna', ['activecitizensfund.bg'], 'https://activecitizensfund.bg/', ['obywatelskie', 'wlaczenie', 'rozwoj-org'], 'Bulgarian NGOs', 'Civil society programme funded by Iceland, Liechtenstein and Norway – check the current funding period.'],
  // Chorwacja
  ['HR', 'hr-ampeu', 'AMPEU – Agency for Mobility and EU Programmes', 'ue', ['ampeu.hr'], 'https://www.ampeu.hr/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Croatia.`],
  ['HR', 'hr-zaklada', 'National Foundation for Civil Society Development', 'publiczna', ['zaklada.civilnodrustvo.hr'], 'https://zaklada.civilnodrustvo.hr/', ['obywatelskie', 'rozwoj-org', 'lokalne'], 'Croatian civil society organisations', 'Public foundation supporting the development of civil society organisations in Croatia.'],
  ['HR', 'hr-udruge', 'Government Office for Cooperation with NGOs', 'publiczna', ['udruge.gov.hr'], 'https://udruge.gov.hr/', ['obywatelskie', 'rozwoj-org'], 'associations registered in Croatia', 'Government office publishing calls for associations and co-financing of EU projects.'],
  // Cypr
  ['CY', 'cy-idep', 'Foundation for the Management of EU Lifelong Learning Programmes (IDEP)', 'ue', ['idep.org.cy'], 'https://www.idep.org.cy/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Cyprus.`],
  ['CY', 'cy-onek', 'Youth Board of Cyprus (ONEK)', 'publiczna', ['onek.org.cy'], 'https://onek.org.cy/', ['mlodziez', 'lokalne'], 'youth organisations and groups', 'National youth body running youth initiative grant schemes.'],
  // Czechy
  ['CZ', 'cz-dzs', 'Czech National Agency for International Education and Research (DZS)', 'ue', ['dzs.cz'], 'https://www.dzs.cz/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Czechia.`],
  ['CZ', 'cz-via', 'Nadace VIA', 'prywatna', ['nadacevia.cz'], 'https://www.nadacevia.cz/', ['lokalne', 'obywatelskie', 'rozwoj-org'], 'Czech NGOs and community groups', 'Foundation supporting local communities and civil society through grant programmes.'],
  ['CZ', 'cz-osf', 'Nadace OSF', 'prywatna', ['osf.cz'], 'https://osf.cz/', ['obywatelskie', 'wlaczenie', 'rozwoj-org'], 'Czech NGOs', 'Foundation for open society; operator of civil society grant programmes.'],
  // Dania
  ['DK', 'dk-ufs', 'Danish Agency for Higher Education and Science – Erasmus+ and ESC', 'ue', ['ufds.dk'], 'https://ufds.dk/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Denmark.`],
  ['DK', 'dk-nordea', 'Nordea-fonden', 'prywatna', ['nordeafonden.dk'], 'https://nordeafonden.dk/', ['zdrowie', 'kultura', 'sport', 'srodowisko', 'lokalne'], 'Danish associations and non-profit organisations', 'Foundation supporting projects for good lives in Denmark: health, nature, culture and sport.'],
  ['DK', 'dk-velux', 'VELUX FOUNDATIONS', 'prywatna', ['veluxfoundations.dk'], 'https://veluxfoundations.dk/', ['seniorzy', 'srodowisko', 'wlaczenie'], 'Danish organisations (see programme rules)', 'Foundations with programmes including active older people and environment.'],
  // Estonia
  ['EE', 'ee-harno', 'Education and Youth Board (Harno) – Erasmus+ and ESC', 'ue', ['harno.ee'], 'https://harno.ee/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Estonia.`],
  ['EE', 'ee-kysk', 'National Foundation of Civil Society (KÜSK)', 'publiczna', ['kysk.ee'], 'https://www.kysk.ee/', ['obywatelskie', 'rozwoj-org', 'lokalne'], 'Estonian non-profit associations and foundations', 'Public foundation funding civil society development and civic initiatives.'],
  // Finlandia
  ['FI', 'fi-edufi', 'Finnish National Agency for Education (EDUFI) – Erasmus+ and ESC', 'ue', ['oph.fi'], 'https://www.oph.fi/en', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Finland.`],
  ['FI', 'fi-stea', 'STEA – Funding Centre for Social Welfare and Health Organisations', 'publiczna', ['stea.fi'], 'https://www.stea.fi/en/', ['zdrowie', 'wlaczenie', 'seniorzy', 'dzieci'], 'Finnish registered associations and foundations in social and health work', 'State funding for social welfare and health NGOs; annual application round.'],
  ['FI', 'fi-skr', 'Finnish Cultural Foundation', 'prywatna', ['skr.fi'], 'https://skr.fi/en', ['kultura', 'lokalne'], 'individuals, working groups and organisations', 'Grants for arts, culture and community projects, including regional funds.'],
  // Francja
  ['FR', 'fr-erasmus', 'Agence Erasmus+ France Éducation & Formation', 'ue', ['agence.erasmusplus.fr'], 'https://agence.erasmusplus.fr/', ['edukacja'], 'schools, training providers, associations active in education', `${NA} for education and training in France.`],
  ['FR', 'fr-jeunesse', 'Agence Erasmus+ France Jeunesse & Sport – ESC', 'ue', ['erasmusplus-jeunesse.fr'], 'https://erasmusplus-jeunesse.fr/', ['mlodziez', 'sport', 'wolontariat'], 'youth associations, sport organisations, informal groups of young people', `${NA} for youth and sport and ${ESC} in France.`],
  ['FR', 'fr-fdva', 'FDVA – Fund for the Development of Associative Life', 'publiczna', ['associations.gouv.fr'], 'https://www.associations.gouv.fr/fdva.html', ['rozwoj-org', 'lokalne', 'wolontariat'], 'French associations (regional calls each year)', 'State fund for associations: operating and innovative projects, volunteer training.'],
  ['FR', 'fr-fdf', 'Fondation de France', 'prywatna', ['fondationdefrance.org'], 'https://www.fondationdefrance.org/fr/appels-a-projets', ['wlaczenie', 'zdrowie', 'srodowisko', 'kultura', 'seniorzy'], 'associations and non-profit organisations', 'Leading French philanthropic foundation with many open calls for projects.'],
  // Niemcy
  ['DE', 'de-jfe', 'JUGEND für Europa – Erasmus+ Youth and ESC Germany', 'ue', ['jugendfuereuropa.de', 'solidaritaetskorps.de'], 'https://www.jugendfuereuropa.de/', ['mlodziez', 'wolontariat'], 'youth organisations, youth workers, informal groups of young people', `${NA} for youth and ${ESC} in Germany.`],
  ['DE', 'de-bibb', 'NA beim BIBB – Erasmus+ Vocational and Adult Education', 'ue', ['na-bibb.de'], 'https://www.na-bibb.de/', ['edukacja', 'seniorzy'], 'adult education providers, VET organisations, associations', `${NA} for vocational and adult education in Germany.`],
  ['DE', 'de-aktionmensch', 'Aktion Mensch', 'prywatna', ['aktion-mensch.de'], 'https://www.aktion-mensch.de/foerderung', ['wlaczenie', 'dzieci', 'mlodziez', 'lokalne'], 'non-profit organisations in Germany', 'Largest private funder of social projects in Germany (inclusion, children and youth).'],
  ['DE', 'de-dsee', 'German Foundation for Engagement and Volunteering (DSEE)', 'publiczna', ['deutsche-stiftung-engagement-und-ehrenamt.de'], 'https://www.deutsche-stiftung-engagement-und-ehrenamt.de/', ['wolontariat', 'rozwoj-org', 'lokalne', 'cyfrowe'], 'associations and volunteer initiatives, especially in rural areas', 'Federal foundation funding programmes for volunteering and associations.'],
  ['DE', 'de-demokratie', 'Federal programme “Demokratie leben!”', 'publiczna', ['demokratie-leben.de'], 'https://www.demokratie-leben.de/', ['obywatelskie', 'wlaczenie', 'mlodziez'], 'non-profit organisations and local partnerships for democracy', 'Federal programme supporting democracy, diversity and prevention of extremism.'],
  // Grecja
  ['GR', 'gr-iky', 'State Scholarships Foundation (IKY) – Erasmus+ Education', 'ue', ['iky.gr'], 'https://www.iky.gr/', ['edukacja'], 'schools and education organisations', `${NA} for education and training in Greece.`],
  ['GR', 'gr-inedivim', 'INEDIVIM – Erasmus+ Youth and ESC Greece', 'ue', ['inedivim.gr'], 'https://www.inedivim.gr/', ['mlodziez', 'wolontariat'], 'youth organisations and informal groups', `${NA} for youth and ${ESC} in Greece.`],
  // Węgry
  ['HU', 'hu-tka', 'Tempus Public Foundation – Erasmus+ and ESC Hungary', 'ue', ['tka.hu'], 'https://tka.hu/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Hungary.`],
  ['HU', 'hu-bga', 'Bethlen Gábor Fund Management – National Cooperation Fund (NEA)', 'publiczna', ['bgazrt.hu'], 'https://bgazrt.hu/', ['obywatelskie', 'rozwoj-org', 'lokalne'], 'Hungarian civil society organisations', 'Manages the National Cooperation Fund calls for civil organisations.'],
  // Irlandia
  ['IE', 'ie-leargas', 'Léargas – Erasmus+ and ESC Ireland', 'ue', ['leargas.ie'], 'https://www.leargas.ie/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, youth organisations, adult education, informal groups', `${NA} and ${ESC} in Ireland.`],
  ['IE', 'ie-pobal', 'Pobal – government programmes for communities', 'publiczna', ['pobal.ie'], 'https://www.pobal.ie/', ['lokalne', 'wlaczenie', 'dzieci'], 'community and voluntary organisations', 'Administers government funding programmes for social inclusion and community development.'],
  ['IE', 'ie-cfi', 'Community Foundation Ireland', 'prywatna', ['communityfoundation.ie'], 'https://www.communityfoundation.ie/', ['lokalne', 'wlaczenie', 'srodowisko'], 'Irish community groups and charities', 'Grants for community groups and charities across Ireland.'],
  // Włochy
  ['IT', 'it-indire', 'INDIRE – Erasmus+ School and Adult Education Italy', 'ue', ['erasmusplus.it'], 'https://www.erasmusplus.it/', ['edukacja'], 'schools, adult education providers', `${NA} for school and adult education in Italy.`],
  ['IT', 'it-ang', 'Agenzia Italiana per la Gioventù – Erasmus+ Youth and ESC', 'ue', ['agenziagioventu.gov.it'], 'https://www.agenziagioventu.gov.it/', ['mlodziez', 'wolontariat'], 'youth organisations and informal groups of young people', `${NA} for youth and ${ESC} in Italy.`],
  ['IT', 'it-consud', 'Fondazione CON IL SUD', 'prywatna', ['fondazioneconilsud.it'], 'https://www.fondazioneconilsud.it/', ['wlaczenie', 'lokalne', 'kultura'], 'third-sector organisations in Southern Italy', 'Calls (bandi) for third-sector partnerships in the South of Italy.'],
  ['IT', 'it-conibambini', 'Con i Bambini – fund against educational poverty', 'prywatna', ['conibambini.org'], 'https://www.conibambini.org/', ['dzieci', 'edukacja', 'wlaczenie'], 'partnerships of third-sector organisations and schools', 'Calls to fight educational poverty among children and adolescents.'],
  ['IT', 'it-cariplo', 'Fondazione Cariplo', 'prywatna', ['fondazionecariplo.it'], 'https://www.fondazionecariplo.it/', ['kultura', 'srodowisko', 'wlaczenie'], 'non-profit organisations (mainly Lombardy and neighbouring provinces)', 'Banking foundation with annual calls for projects.'],
  // Łotwa
  ['LV', 'lv-viaa', 'State Education Development Agency (VIAA) – Erasmus+', 'ue', ['viaa.gov.lv'], 'https://www.viaa.gov.lv/', ['edukacja'], 'schools and education organisations', `${NA} for education in Latvia.`],
  ['LV', 'lv-jspa', 'Agency for International Programs for Youth (JSPA) – Erasmus+ Youth and ESC', 'ue', ['jaunatne.gov.lv'], 'https://jaunatne.gov.lv/', ['mlodziez', 'wolontariat'], 'youth organisations and groups', `${NA} for youth and ${ESC} in Latvia.`],
  ['LV', 'lv-sif', 'Society Integration Foundation', 'publiczna', ['sif.gov.lv'], 'https://www.sif.gov.lv/', ['obywatelskie', 'wlaczenie', 'rozwoj-org'], 'Latvian NGOs', 'Public foundation running the NGO Fund and other civil society programmes.'],
  // Litwa
  ['LT', 'lt-smpf', 'Education Exchanges Support Foundation – Erasmus+ Lithuania', 'ue', ['smpf.lt'], 'https://www.smpf.lt/', ['edukacja'], 'schools and education organisations', `${NA} for education in Lithuania.`],
  ['LT', 'lt-jra', 'Agency of Youth Affairs (JRA) – Erasmus+ Youth and ESC', 'ue', ['jra.lt'], 'https://jra.lt/', ['mlodziez', 'wolontariat'], 'youth organisations and groups', `${NA} for youth and ${ESC} in Lithuania.`],
  // Luksemburg
  ['LU', 'lu-anefore', 'Anefore – Erasmus+ and ESC Luxembourg', 'ue', ['anefore.lu'], 'https://www.anefore.lu/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Luxembourg.`],
  ['LU', 'lu-oeuvre', 'Œuvre Nationale de Secours Grande-Duchesse Charlotte', 'publiczna', ['oeuvre.lu'], 'https://www.oeuvre.lu/', ['wlaczenie', 'kultura', 'sport', 'lokalne'], 'Luxembourg non-profit organisations', 'Funds social, cultural and sport projects of associations (from the national lottery).'],
  // Malta
  ['MT', 'mt-eupa', 'European Union Programmes Agency (EUPA) – Erasmus+ and ESC', 'ue', ['eupa.gov.mt'], 'https://eupa.gov.mt/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Malta.`],
  ['MT', 'mt-cvs', 'Malta Council for the Voluntary Sector (MCVS) – funding schemes', 'publiczna', ['maltacvs.org'], 'https://maltacvs.org/', ['rozwoj-org', 'wolontariat', 'lokalne'], 'enrolled voluntary organisations', 'Runs national funding schemes for voluntary organisations.'],
  ['MT', 'mt-arts', 'Arts Council Malta', 'publiczna', ['artscouncilmalta.gov.mt'], 'https://www.artscouncilmalta.gov.mt/', ['kultura'], 'artists, cultural organisations, NGOs', 'Public funding programmes for culture and creative projects.'],
  // Holandia
  ['NL', 'nl-erasmus', 'Nationaal Agentschap Erasmus+ (Netherlands)', 'ue', ['erasmusplus.nl'], 'https://www.erasmusplus.nl/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, youth organisations, informal groups', `${NA} and ${ESC} in the Netherlands.`],
  ['NL', 'nl-oranje', 'Oranje Fonds', 'prywatna', ['oranjefonds.nl'], 'https://www.oranjefonds.nl/', ['lokalne', 'wlaczenie', 'wolontariat'], 'Dutch foundations and associations, local initiatives', 'Largest Dutch social fund – grants for social cohesion and participation.'],
  ['NL', 'nl-vsb', 'VSBfonds', 'prywatna', ['vsbfonds.nl'], 'https://www.vsbfonds.nl/', ['wlaczenie', 'kultura', 'lokalne'], 'Dutch non-profit organisations', 'Fund supporting social and cultural projects in the Netherlands.'],
  ['NL', 'nl-cultuurfonds', 'Cultuurfonds', 'prywatna', ['cultuurfonds.nl'], 'https://www.cultuurfonds.nl/', ['kultura', 'srodowisko'], 'cultural and heritage organisations', 'Funding for culture, heritage and nature projects.'],
  // Portugalia
  ['PT', 'pt-erasmusmais', 'Agência Nacional Erasmus+ Educação e Formação', 'ue', ['erasmusmais.pt'], 'https://www.erasmusmais.pt/', ['edukacja'], 'schools and training organisations', `${NA} for education and training in Portugal.`],
  ['PT', 'pt-juventude', 'Agência Nacional Erasmus+ Juventude e Desporto – ESC', 'ue', ['juventude.pt'], 'https://www.juventude.pt/', ['mlodziez', 'sport', 'wolontariat'], 'youth associations, sport organisations, informal groups', `${NA} for youth and sport and ${ESC} in Portugal.`],
  ['PT', 'pt-gulbenkian', 'Calouste Gulbenkian Foundation', 'prywatna', ['gulbenkian.pt'], 'https://gulbenkian.pt/', ['wlaczenie', 'kultura', 'srodowisko', 'zdrowie'], 'Portuguese non-profit organisations (depends on programme)', 'Major foundation with calls for social, cultural and climate projects.'],
  ['PT', 'pt-acf', 'Active Citizens Fund Portugal (EEA Grants)', 'zagraniczna', ['activecitizens.pt'], 'https://www.activecitizens.pt/', ['obywatelskie', 'wlaczenie', 'rozwoj-org'], 'Portuguese NGOs', 'Civil society programme funded by Iceland, Liechtenstein and Norway – check the current funding period.'],
  // Rumunia
  ['RO', 'ro-anpcdefp', 'ANPCDEFP – Erasmus+ and ESC Romania', 'ue', ['anpcdefp.ro', 'erasmusplus.ro'], 'https://www.anpcdefp.ro/', ['edukacja', 'mlodziez', 'wolontariat'], 'schools, NGOs, youth groups', `${NA} and ${ESC} in Romania.`],
  ['RO', 'ro-fdsc', 'Civil Society Development Foundation (FDSC)', 'prywatna', ['fdsc.ro'], 'https://www.fdsc.ro/', ['obywatelskie', 'rozwoj-org', 'wlaczenie'], 'Romanian NGOs', 'Operator of grant programmes for Romanian NGOs (including EEA-funded civil society programmes).'],
  ['RO', 'ro-afcn', 'Administration of the National Cultural Fund (AFCN)', 'publiczna', ['afcn.ro'], 'https://www.afcn.ro/', ['kultura'], 'cultural organisations and NGOs', 'Public calls for cultural projects.'],
  // Słowacja
  ['SK', 'sk-saaic', 'SAAIC – Erasmus+ Slovakia', 'ue', ['saaic.sk', 'erasmusplus.sk'], 'https://www.saaic.sk/', ['edukacja'], 'schools and education organisations', `${NA} for education in Slovakia.`],
  ['SK', 'sk-iuventa', 'IUVENTA – Erasmus+ Youth and ESC Slovakia', 'ue', ['iuventa.sk'], 'https://www.iuventa.sk/', ['mlodziez', 'wolontariat'], 'youth organisations and informal groups', `${NA} for youth and ${ESC} in Slovakia.`],
  ['SK', 'sk-ekopolis', 'Ekopolis Foundation', 'prywatna', ['ekopolis.sk'], 'https://www.ekopolis.sk/', ['srodowisko', 'lokalne', 'obywatelskie'], 'Slovak NGOs and community groups', 'Grants for environment, local communities and civil society.'],
  ['SK', 'sk-pontis', 'Pontis Foundation', 'prywatna', ['nadaciapontis.sk'], 'https://www.nadaciapontis.sk/', ['edukacja', 'wlaczenie', 'lokalne'], 'Slovak NGOs, schools, communities', 'Grant programmes and corporate foundation funds in Slovakia.'],
  // Słowenia
  ['SI', 'si-cmepius', 'CMEPIUS – Erasmus+ Education Slovenia', 'ue', ['cmepius.si'], 'https://www.cmepius.si/', ['edukacja'], 'schools and education organisations', `${NA} for education in Slovenia.`],
  ['SI', 'si-movit', 'MOVIT – Erasmus+ Youth and ESC Slovenia', 'ue', ['movit.si'], 'https://www.movit.si/', ['mlodziez', 'wolontariat'], 'youth organisations and informal groups', `${NA} for youth and ${ESC} in Slovenia.`],
  ['SI', 'si-cnvos', 'CNVOS – Centre for Information Service, Co-operation and Development of NGOs', 'prywatna', ['cnvos.si'], 'https://www.cnvos.si/', ['rozwoj-org', 'obywatelskie'], 'Slovenian NGOs', 'Umbrella organisation publishing current calls (razpisi) for NGOs in Slovenia.'],
  // Hiszpania
  ['ES', 'es-sepie', 'SEPIE – Erasmus+ Education and Training Spain', 'ue', ['sepie.es'], 'https://www.sepie.es/', ['edukacja'], 'schools and education organisations', `${NA} for education and training in Spain.`],
  ['ES', 'es-injuve', 'INJUVE – Erasmus+ Youth and ESC Spain', 'ue', ['injuve.es'], 'https://www.injuve.es/', ['mlodziez', 'wolontariat'], 'youth organisations and informal groups', `${NA} for youth and ${ESC} in Spain.`],
  ['ES', 'es-lacaixa', 'Fundación ”la Caixa” – Social Calls', 'prywatna', ['fundacionlacaixa.org'], 'https://fundacionlacaixa.org/', ['wlaczenie', 'seniorzy', 'zdrowie', 'dzieci'], 'Spanish non-profit organisations', 'Annual social calls (convocatorias sociales) for non-profit projects.'],
  ['ES', 'es-gob', 'Spanish ministries – grants for social NGOs (0.7% IRPF and others)', 'publiczna', ['mdsocialesa2030.gob.es', 'gob.es'], 'https://www.mdsocialesa2030.gob.es/', ['wlaczenie', 'wolontariat'], 'non-profit organisations', 'State grants for social action NGOs; regional governments run their own calls.'],
  // Szwecja
  ['SE', 'se-uhr', 'Swedish Council for Higher Education (UHR) – Erasmus+ Education', 'ue', ['uhr.se'], 'https://www.uhr.se/', ['edukacja'], 'schools and education organisations', `${NA} for education in Sweden.`],
  ['SE', 'se-mucf', 'Swedish Agency for Youth and Civil Society (MUCF)', 'publiczna', ['mucf.se'], 'https://www.mucf.se/', ['mlodziez', 'obywatelskie', 'wolontariat'], 'civil society organisations, youth groups', `Government grants to civil society and ${NA} for youth and ${ESC} in Sweden.`],
  ['SE', 'se-arvsfonden', 'Allmänna arvsfonden (Swedish Inheritance Fund)', 'publiczna', ['arvsfonden.se'], 'https://www.arvsfonden.se/', ['dzieci', 'mlodziez', 'wlaczenie'], 'non-profit organisations', 'Funds development projects for children, young people and people with disabilities.'],
]

const CURATED = ROWS.map(([country, id, name, type, domains, url, themes, applicants, note]) => ({
  id: `${country.toLowerCase()}-${id.replace(/^[a-z]{2}-/, '')}`, name, type, category: type === 'ue' ? 'eu' : type === 'zagraniczna' ? 'foreign' : type === 'prywatna' ? 'private' : 'national_public',
  country, domains, url, kind: 'search', official: true, reliability: 1, themes, tags: [], applicants, note, verified: null, lang: 'en',
}))

/**
 * Źródła z researchu (reports/EU NGO funding 27 countries.csv), których katalog ręczny nie ma – generowane przez
 * scripts/import-research.mjs. Agregatory mają kategorię „aggregator” (trop, nie źródło oficjalne).
 */
export const NATIONAL_FUNDERS = [...CURATED, ...RESEARCH]

/** Kraje z wpisami w katalogu. */
export const NATIONAL_COUNTRIES = [...new Set(NATIONAL_FUNDERS.map((f) => f.country))]

/** Nazwy krajów po angielsku i lokalne hasło „granty dla organizacji” do zapytań wyszukiwarki. */
export const COUNTRY_SEARCH = {
  AT: ['Austria', 'Förderung Vereine Ausschreibung'], BE: ['Belgium', 'appel à projets associations subside'], BG: ['Bulgaria', 'грантове неправителствени организации'],
  HR: ['Croatia', 'natječaj za udruge'], CY: ['Cyprus', 'χρηματοδότηση ΜΚΟ πρόσκληση'], CZ: ['Czechia', 'grantové řízení neziskové organizace'],
  DK: ['Denmark', 'puljer foreninger ansøgning'], EE: ['Estonia', 'taotlusvoor MTÜ'], FI: ['Finland', 'avustus yhdistyksille haku'],
  FR: ['France', 'appel à projets associations'], DE: ['Germany', 'Förderprogramm Vereine Ausschreibung'], GR: ['Greece', 'πρόσκληση χρηματοδότηση ΜΚΟ'],
  HU: ['Hungary', 'pályázat civil szervezetek'], IE: ['Ireland', 'grants for community groups'], IT: ['Italy', 'bando associazioni terzo settore'],
  LV: ['Latvia', 'projektu konkurss NVO'], LT: ['Lithuania', 'kvietimas NVO projektams'], LU: ['Luxembourg', 'appel à projets associations'],
  MT: ['Malta', 'funding scheme voluntary organisations'], NL: ['Netherlands', 'subsidie aanvragen stichting vereniging'], PT: ['Portugal', 'candidaturas apoio associações'],
  RO: ['Romania', 'finanțare nerambursabilă ONG apel'], SK: ['Slovakia', 'grantová výzva mimovládne organizácie'], SI: ['Slovenia', 'javni razpis nevladne organizacije'],
  ES: ['Spain', 'convocatoria subvenciones entidades sin ánimo de lucro'], SE: ['Sweden', 'bidrag ideella föreningar ansökan'], PL: ['Poland', 'konkurs dotacje organizacje pozarządowe'],
}
