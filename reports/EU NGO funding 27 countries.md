# Europe's NGO money flows through intermediaries

Across the 27 EU member states, the money civil society can actually reach comes mostly from **national public funds, private and community foundations, and national intermediaries that pass on EU and EEA/Norway money**. Very little comes straight from Brussels. The only EU programme that lets an **unregistered group apply directly and is open in every member state** is the **European Solidarity Corps "Solidarity Projects"**: a group of at least 5 young people aged 18–30 can apply to its National Agency without a legal entity ([European Youth Portal](https://youth.europa.eu/solidarity/young-people/solidarity-projects_de); [OJ C/2025/6214](https://eur-lex.europa.eu/eli/C/2025/6214/oj/eng)). Outside that scheme, informal groups get money mainly at the local level. The main channels are Polish *inicjatywa lokalna* and regional regranting, German neighbourhood funds and Fonds Soziokultur, Dutch and Belgian resident-initiative schemes, French *fonds de participation des habitants*, and Romanian community foundations. **Malta, Croatia, Italy, Sweden, Denmark, Finland and Luxembourg tie almost all public money to registration**. The biggest new pot is the **EEA Civil Society Fund (over €300m across 15 beneficiary states)** ([EEA Grants](https://eeagrants.org/node/17439)). Its 2026 calls set eligibility per country, and in every country checked they required registration. The companion dataset holds **366 records**: 39 EU-wide or cross-border sources plus 7–20 per country. Each record carries a verification tag. **No page was opened directly in this research session, because network policy blocked direct fetches.** A URL counts as verified only because it appeared in a search result on 2 Dec 2026. As of that date, most 2026 rounds have closed and recur in early 2027.

## Read the verification tags before using any URL

Every record was checked on **2026-12-02 through web-search results only**. The sandbox's network policy refused direct page fetches for nearly every funder domain tried, including niw.gov.pl, kysk.ee, sif.gov.lv, osf.cz, okotars.hu, eeagrants.org, fondationdefrance.org, kbs-frb.be, oranjefonds.nl, jugendfuereuropa.de, oeuvre.lu, arvsfonden.se, maltacvs.org, fdsc.ro, erasmus-plus.ec.europa.eu and coe.int. The CSV's `Verification_status` column uses five values:

| Status | Meaning | Records |
|---|---|---|
| Search-verified (official domain) | The exact URL, or a 2025/2026 document on the funder's own domain, appeared in a search result. The page itself was not opened. | 244 |
| Search-verified (secondary source only) | Facts come from press or an aggregator (e.g. FundsforNGOs, DevelopmentAid). Confirm them on the funder's site. | 46 |
| Partially verified | A call or guideline PDF was seen, but the homepage or calls-page path was not. | 34 |
| Unverified | The URL comes from domain knowledge and was not seen in any result. Check it live before ingesting. | 39 |
| Historical/planned | The programme has ended or has not started. It is kept for context. | 3 |

Where no amount, deadline or eligibility rule was found in a source, the field says "Not publicly specified (in sources found)" or "Not found this session". No figures or URLs were filled in from guesswork. Where sources disagree, the conflict is stated: for example, the ESC lump sum appears as €500/month on one official page and **€630/month** on another ([Youth Portal (sr)](https://youth.europa.eu/solidarity/organisations/solidarity-projects_sr); [JUGEND für Europa](https://www.jugendfuereuropa.de/programme-foerderung/europaeisches-solidaritaetskorps/solidaritaetsprojekte/foerderinformation-solidaritaetsprojekte)).

## EU programmes fund networks directly and small groups through National Agencies

The EU-level offer splits in two. **Operating grants under CERV, LIFE and EU4Health go to European-level networks** that first pass a Framework Partnership Agreement selection. The 2026 CERV Union-values operating-grant call had an indicative €37m. The LIFE NGO SGA had €15m within a €601.5m LIFE package ([Polish NCP CERV calendar](https://niw.gov.pl/wp-content/uploads/2026/04/Program-CERV-harmonogram-konkursow-na-2026-rok.pdf); [CINEA](https://cinea.ec.europa.eu/news-events/news/life-calls-proposals-2026-eu6015-million-greener-more-competitive-europe-2026-04-22_en)). Creative Europe cooperation projects need a consortium of at least 3 entities from 3 countries, with small-scale grants of up to €200,000 at 80% co-financing ([Cyprus funding portal](https://www.fundingprogrammesportal.gov.cy/en/call/european-cooperation-projects-en-2026/)). For small and local actors, the realistic routes are the **decentralised Erasmus+ and ESC actions run by National Agencies**, **CERV re-granting intermediaries**, **EEA/Norway fund operators**, and the shared-management funds (ESF+, ERDF, LEADER, AMIF, Interreg). None of the shared-management funds could be verified in this session. The **Erasmus+ 2027 call was published on 18 Nov 2026 with over €5.3bn** ([TU Dresden](https://tu-dresden.de/forschung-transfer/news/2026-11-19-erasmus-call-2027?set_language=en)). Léargas lists 2027 deadlines of 11 Feb (KA1) and 9 Mar 2027 (adult education) ([Léargas](https://www.leargas.ie/application-process/deadlines)). KA210 small-scale partnerships pay a lump sum of **€30,000 or €60,000** ([Erasmus+ Guide](https://erasmus-plus.ec.europa.eu/programme-guide/part-b/key-action-2/small-scale-partnerships)).

### EU-wide and cross-border funding database (summary)

| Programme | Eligible applicants | Informal groups | Geography | Typical amounts (sourced) | Route | Where calls appear |
|---|---|---|---|---|---|---|
| [CERV operating grants](https://www.eacea.ec.europa.eu/grants/2021-2027/citizens-equality-rights-and-values-cerv_en) | European networks with an FPA | No | EU27 + associated | Call €37m (2026) | Direct; networks may re-grant (FSTP) | EU Funding & Tenders Portal |
| [CERV project strands](https://www.rvo.nl/sites/default/files/2025-12/251218%20CERV%20Work%20Programme%202026-2027%20v1.pdf) | Legal entities, often partnerships | No | EU27 + associated | n/s | Direct / partnership | F&T Portal |
| CERV national re-granting (e.g. [Batory PL](https://programrownychpraw.batory.org.pl/wp-content/uploads/2025/10/PRP_PodrecznikdlaWnioskodawcowiGrantobiorcowDotacjeszybkiegoreagowania_31.10.2025.pdf), [CNVOS SI](https://cnvos.si/financna-podpora-za-nvo/impact4values20/razpisi/), [ProEuropeanValuesAT](https://proeuropeanvalues.at/5mio-staerkung-zivilgesellschaft/), [Bodossaki VOICES](https://www.bodossaki.gr/en/our-partnerships/institutionalorganisations/voices-cerv/open-call-for-project-proposals/), [Stronger Roots](https://osf.cz/en/roadmap-of-our-work/stronger-roots/stronger-roots-2026_2027/)) | Local CSOs | Per intermediary | National | AT small line €3k–15k; VOICES €2.5m programme | National intermediary | Intermediary sites |
| [Erasmus+ decentralised](https://erasmus-plus.ec.europa.eu/erasmus-programme-guide?lang=en) (KA1, KA210, KA154) | Organisations; youth groups in KA154 | Yes (youth actions) | EU27 + associated | KA210 €30k/€60k | NA in applicant's country | NA websites |
| [European Solidarity Corps](https://youth.europa.eu/solidarity/organisations/calls-for-proposals) Solidarity Projects | ≥5 young people 18–30 | **Yes, direct** | EU27 + associated | €500 vs €630/month (conflict) | NA | Youth Portal, NAs |
| [LIFE NGO operating grants](https://cinea.ec.europa.eu/life-calls-proposals-2026_en) | Environmental NGOs | No | EU27 + associated | SGA €15m | Direct | F&T Portal |
| [Creative Europe cooperation](https://culture.ec.europa.eu/node/3995) | Consortia of ≥3 | No | Creative Europe countries | ≤€200k small-scale | Partnership | F&T Portal |
| [EU4Health operating grants](https://hadea.ec.europa.eu/programmes/eu4health/how-apply_es) | Health NGOs | No | EU + associated | n/s | Direct | F&T Portal |
| [EEA Civil Society Fund](https://eeagrants.org/node/17439) | CSOs in 15 states | Mostly no | BG, HR, CY, CZ, EE, GR, HU, LV, LT, MT, PL, PT, RO, SK, SI | >€300m total | National fund operator | Operator sites |
| [Visegrad Grants](https://www.visegradfund.org/visegrad-grants-apply) / [Strategic](https://www.visegradfund.org/strategic-grants-apply) | Entities with V4 partners | No | V4 + partners | Strategic ≤€100k; up to 100% + 15% overheads | Direct, partnership | visegradfund.org |
| [Nordic "Prosperous Future"](https://www.norden.org/en/funding-opportunities/open-call-prosperous-future-grant-programme-invites-civil-society) | CSOs, Nordic + EE/LV/LT/PL | n/s | Nordic–Baltic | €45k–65k | Direct, partnership | norden.org |
| [ECF Culture of Solidarity](https://culturalfoundation.eu/programmes/culture-of-solidarity-fund/) | Initiatives, organisations, some individuals | Yes (some calls) | Ukraine + Creative Europe countries | ≤€7,000 projects; ≤€1,200 individuals | Direct / re-granting | culturalfoundation.eu |
| [Council of Europe EYF](https://www.coe.int/en/web/european-youth-foundation/deadlines) (not EU) | Youth NGOs | Pilot activities historically (unverified) | 46 CoE states | Not verified | Direct | coe.int |
| ESF+, ERDF, JTF, LEADER, AMIF, Interreg, Horizon Cluster 2 | Per call | Mostly no | Per programme | Not verified | Managing authorities / LAGs / consortia | National portals (**unverified this session**) |

The **2028–2034 proposals** would reshape this picture. Under them, CERV and Creative Europe merge into **AgoraEU (€8.582bn)**, and ESF+ is folded with 13 other funds into **27 National and Regional Partnership Plans** that carry a 14% social minimum ([EP OEIL](https://oeil.europarl.europa.eu/oeil/en/document-summary?id=1830684); [EPRS](https://www.europarl.europa.eu/thinktank/en/document/EPRS_BRI(2026)782606)). Both are still being negotiated. It is an inference, not sourced, that folding ESF+ into the national plans would make civil-society access depend more on each government's plan design.

## Twenty-seven national systems, country by country

The tables below show the sources most useful to NGOs and grassroots actors in each country. The CSV holds all 17 requested fields for every record. "Inf." means informal or unregistered groups: **Y** = yes, directly; **P** = via a partner, fiscal host or regranting operator; **N** = no; **?** = not publicly specified. Unless a row says "open", the 2026 round is closed and recurs annually.

### Austria (14 records; private funders thin)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [OeAD Erasmus+ Jugend / ESK](https://erasmusplus.oead.at/de/jugend/jugendbegegnungen/antragstellung) | EU NA | Y | ESC €630/month; 2026 rounds closed |
| [ProEuropeanValuesAT](https://proeuropeanvalues.at/5mio-staerkung-zivilgesellschaft/) | CERV re-granting | ? | €3k–15k small line; closed 31 Jan 2026 |
| [ADA EU co-financing](https://www.entwicklung.at/akteure/zivilgesellschaft/eu-ergaenzungsfinanzierung) | Public agency | N | €50k–500k |
| [BMFWF Frauenprojekte](https://www.bmfwf.gv.at/frauen-und-gleichstellung/services/frauenprojektfoerderungen/foerderungsaufruf_2026.html), [BKA AMIF/Volksgruppen](https://www.bundeskanzleramt.gv.at/dam/jcr:62c79bb6-34ca-4c84-b44a-d3a1f88cb710/foerderaufruf_volksgruppenfoerderung_25_26.pdf) | Ministries | N | Volksgruppen min. €16,000 |
| [Wien MA 27](https://www.wien.gv.at/pdf/ma27/foerderrichtlinie-entwicklungszusammenarbeit.pdf), [Grätzllabor](https://la21.wien/projekt/das-foerderprogramm-des-graetzllabors/) | Municipal | N / ? | Grätzllabor projects €5k–15k |
| [Transparenzportal](https://transparenzportal.gv.at/tdb/tp/situation/npo/gesellschaft-und-verantwortung/gesellschaft-politik/alle) | Aggregator | — | Lists a municipal line open to "action groups without association background" |

**Gap:** no Länder micro-fund, no ERSTE Stiftung call and no corporate grant was verified.

### Belgium (20 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [KBS "Vis mon village"](https://kbs-frb.be/fr/vis-mon-village-2026), [Générations Solidaires](https://kbs-frb.be/fr/generations-solidaires) | Private foundation | Y (associations de fait) | 2026 closed |
| [KBS Fonds Pauvreté des Enfants](https://www.uvcw.be/logement/actus/art-10026) | Private | ? | €60,000 / 2 years |
| [Bürgerfonds Ostbelgien](https://media.kbs-frb.be/de/media/14745/Burgerfonds_Ostbelgien_Auswhalkriterien_2026_C) | Private (DG) | ? | max €5,000 |
| [Inspirons le Quartier](https://environnement.brussels/citoyen/services-et-demandes/repondre-un-appel-projets/participez-lappel-projets-inspirons-le-quartier) | Brussels Region | Y (≥5 citizens) | ≤€15,000; **ideas to 31 Dec 2026 (open)** |
| [JINT](https://mechelen.be/solidarity-projects-subsidies), [BIJ](https://www.uvcw.be/international/appels-a-projets/art-9858), Jugendbüro | EU NAs (3 communities) | Y | EU lump sums |
| [Flemish amateur arts](https://www.vlamo.be/subsidies) | Community gov. | N (partner only) | — |
| [VLAIO Subsidiedatabank](https://www.vlaio.be/nl/subsidies-financiering/subsidiedatabank), [wallonie.be](https://wallonie.be/fr/appels-a-projets), [monasbl.be](https://www.monasbl.be/nouvelles/financement/les-appels-projets-saisir-en-ce-debut-dannee-2026), [UVCW](https://uvcw.be/appels-a-projets/liste) | Aggregators | — | — |

### Bulgaria (9 records; EEA calls unknown)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| EEA CSF (OSI-Sofia + WCIF) | EEA operator | ? | Launched 12 May 2026 ([event](https://luma.com/cl6718pl)); calls page not found |
| [BFW "Silna" 2026](https://bgfundforwomen.org/2026/10/29/programa-silna-2026-feministka-solidarnost-za-protivodeystvie-na-polovo-baziranoto-nasilie/) | Private | ? | ≤€60,000; €2m; **announced 29 Oct 2026, likely open** |
| [BFW "Values"](https://bgfundforwomen.org/2026/04/06/bfw-obyavyava-programa-cennosti-za-finansirane-na-proekti-na-grazhdanski-organizacii/) | Private | N (explicit) | €1.49m total; closed |
| [WCIF Parenting 2.0](https://eufunds.media/tag/fondatsiya-rabotilnitsa-za-grazhdanski-initsiativi/) | Private | Y | ≤€10,000 informal parent groups |
| [ngobg.info](https://www.ngobg.info/bg/financing/archive.html) | Aggregator | — | — |

### Croatia (12 records; most structured public system)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [NZRCD](https://zaklada.civilnodrustvo.hr/hr/novosti/vijesti/objavljen-kalendar-natjecaja-i-poziva-u-2026.-godini.html) | National foundation | N (Registar udruga) | Annual call calendar |
| [udruge.gov.hr / Ured za udruge](https://gov.hr/hr/podrska-djelovanju-udruga/600) | Public + aggregator | N | All public calls under the Uredba |
| [EEA CSF Croatia](https://eeagrants.hr/en/programs/civil-society/) (Slagalica, SOLIDARNA, SMART) | EEA operator | ? | €12m; no applicant call found |
| [Kultura nova micro-initiatives](https://pora.com.hr/2026/07/24/zaklada-kultura-nova-otvorila-poziv-za-program-potpora-za-mikro-inicijative-i-lokalno-kulturno-umjetnicko-djelovanje/) | Public foundation | ? | Rolling |
| [City of Zagreb calls](https://www.zagreb.hr/userdocsimages/arhiva/odgoj_obrazovanje_spot/sport%20i%20mladi/TEKST%20JAVNOG%20NATJE%C4%8CAJA%20-mladi%20i%20izvi%C4%91a%C4%8Di%202026..doc) | Municipal | N | Published Dec–Feb |

### Cyprus (10 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [EEA CSF Cyprus](https://www.norway.no/en/cyprus/news-events/fund-operator-civil-society-fund/) (NGO Support Centre) | EEA operator | P (2014–21 precedent) | €3.3m; calls not yet found |
| [EU "Cypriot Civil Society in Action"](https://cyprus.representation.ec.europa.eu/news/call-proposals-worth-over-eu2-million-launched-support-civil-society-organisations-throughout-cyprus-2026-04-20_en) | EU direct | ? | >€2m call, Apr 2026 |
| [ONEK Youth Initiatives](https://onek.org.cy/en/programmata-ypiresies/efkairies-chrimatodotisis/protovoulies-neon/) | Public | ? | 2025: €500k, 299 projects; 3 rounds/yr |
| [ONEK Green Volunteering](https://national-policies.eacea.ec.europa.eu/youthwiki/chapters/cyprus/47-youth-work-to-foster-social-inclusion) | Public | Y (youth groups) | — |
| [NGO Support Centre](https://ngo-sc.org/information-workshops-opportunity-for-funding-for-civil-society-in-cyprus/), [Funding Programmes Portal](https://www.fundingprogrammesportal.gov.cy/en/call/european-cooperation-projects-en-2026/) | Aggregators | — | — |

### Czechia (16 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Nadace VIA / Kaufland gardens](https://cc.cz/snite-o-sousedskych-setkanich-a-spolecnych-zahoncich-kaufland-vam-na-komunitni-zahradu-prispeje-az-sto-tisic/) | Private | Y (≥3 people) | ≤CZK 100,000 |
| [Nadace ČEZ](https://www.nadacecez.cz/file/edee/2025/12/podminky-gr-neziskovky-2026.pdf) | Corporate | ? | ≤CZK 150k–500k; Podpora regionů **year-round** |
| EEA CSF CZ ([OSF](https://osf.cz/en/news/)) | EEA operator | ? | First 3 calls in 2026 |
| [MPSV 2027](https://mpsv.gov.cz/dotacni-rizeni-pro-rok-2027), [MV](https://mv.gov.cz/adaptacne-integracni-kurzy-2027), [MO](https://mocr.mo.gov.cz/assets/finance-a-zakazky/dotacni-politika/vyzva-k-podani-zadosti-o-dotace-pro-nno-v-roce-2027.pdf), [MZe](https://mze.gov.cz/public/portal/mze/-a100380---8axiPMA7/vyhlaseni-vr-nno-2027) | Ministries | N | **2027 rounds announced** |
| [DZS ESC](https://www.dzs.cz/en/program/european-solidarity-corps/projects-and-grants) | EU NA | Y | — |

### Denmark (14 records; amounts thin)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [SBST puljekalender](https://www.sbst.dk/Media/639125285280039162/23-04-26_Puljekalender_2.%20kvartal.pdf) | Public | N | Quarterly pool calendar |
| [SLKS folkeoplysning](https://slks.dk/fileadmin/user_upload/SLKS/Tilskud/Folkeoplysning/Folkeoplysningspuljer/Vejledning____44_stk_2._Folkeoplys._virksomhed_for_pers2026.pdf) | Public | N (CVR needed) | — |
| [Copenhagen §18 and pools](https://www.kk.dk/artikel/tilskud-og-puljer) | Municipal | ? | Every municipality runs §18 |
| Nordea-fonden lokalpulje ([Ældre Sagen](https://www.aeldresagen.dk/frivilligportalen/organisationsarbejde/lokalafdelingen/soegepuljer/stoette-fra-fonde)) | Private | ? | DKK 10–40k typical, max 200k (undated) |
| [Nordea renovation pool](https://via.ritzau.dk/pressemeddelelse/14610217/75-mio-kr-til-renovering-af-landets-lokale-modesteder) | Private | Y ("lokale ildsjæle") | DKK 75m pool |
| VELUX, [VILLUM](https://villumfonden.dk/en/group/grantarea/social-projects-0) | Private | N / ? | Rolling |
| [Fonde.dk](https://www.cbs.dk/bibliotek/soeg-i-biblioteket/online-ressourcer/fondedk) | Aggregator (paid) | — | 7,000+ foundations |

**Gap:** the Danish Erasmus+/ESC National Agency URL was not found.

### Estonia (10 records; **thin coverage, flagged as a gap**)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| KÜSK ([CERV presentation](https://www.norden.ee/wp-content/uploads/2026/04/CERV-tutvustus-2026_04_07_jagamiseks.pdf)) | National fund | ? | Active 2026; calls page unverified |
| [HM youth rounds](https://www.hm.ee/sites/default/files/documents/2026-03/Toetuse%20eraldamine%20eelarvevahenditest_noortevaldkonna%20taotlusvoorud.pdf) | Ministry | ? | — |
| [Kultuurkapital](https://kulka.ee/endowments/architecture) | Public fund | ? | — |
| Open Estonia Foundation | Private | — | ACF 2014–21 ended; no 2026 call ([OEF](https://oef.org.ee/fileadmin/user_upload/Avatud_Eesti_Fond_2024.pdf)) |

**No amounts were found for any Estonian source.** Bank and corporate funders were not verified.

### Finland (10 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [STEA](https://www.stea.fi/wp-content/uploads/2026/08/Avustusopas-2027-4.9.2026.pdf) | Public | N | 2026 total €273.9m; cut by over half 2024–27 |
| [OKM via Haeavustuksia.fi](https://valtioneuvosto.fi/-/1410845/okm-n-valtionavustusten-asiointipalvelu-sulkeutuu-15.6.2026) | Ministry | N | Platform change from 15 Jun 2026 |
| [Svenska kulturfonden](https://www.kulturfonden.fi/stipendierobidrag/) | Private | Y (arbetsgrupper) | ≤€5,000; **2027 opens 12 Dec 2026** |
| [Kone Foundation](https://koneensaatio.fi/en/grants/grantapplicants/criteria-for-applying/) | Private | Y (working groups) | Sep call |
| [OPH ESC](https://www.oph.fi/fi/ohjelmat/euroopan-solidaarisuusjoukot-solidaarisuushanke) | EU NA | Y | — |
| [Helsinki resident participation](https://www.hel.fi/fi/uutiset/asukasosallisuuden-avustushaku-avautuu-jalleen-toukokuussa) | Municipal | ? | Opens May |

### France (12 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| FDVA 2 ([Nord](https://www.nord.gouv.fr/Actions-de-l-Etat/Jeunesse-sports-et-vie-associative/Vie-associative/Fonds-de-developpement-de-la-vie-associative/Soutien-au-fonctionnement-et-aux-projets-innovants-des-associations-FDVA-2026)) | State, per département | N | IdF min €3k/€5k, ≤80% ([LMA IdF](https://lemouvementassociatif-idf.org/fdva-2-2026/)) |
| [Fonds de participation des habitants](https://www.paris.fr/pages/le-fonds-de-participation-des-habitants-un-outil-au-service-d-initiatives-d-habitants-33049) | Municipal | Y (varies) | Set locally |
| [Fondation de France](https://www.fondationdefrance.org/images/pdf/2026/FdF_Appel-a-Projets_2026_VF.pdf) | Private | P (alliance member only) | 7+ thematic calls in 2026 |
| [CES / Agence Erasmus+ Jeunesse](https://www.ac-paris.fr/projets-de-solidarite-corps-europeen-de-solidarite-132565) | EU NA | Y | — |
| [Aides-territoires](https://aides-territoires.beta.gouv.fr), Le Compte Asso | Aggregator / platform | — | 600+ funders |

### Germany (16 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Fonds Soziokultur](https://live.fonds-soziokultur.de/de/projektfoerderung/ueberblick) | Federal culture fund | Y (≥3 persons) | €5k–30k, ≤80% |
| [Berlin FEIN](https://www.berlin.de/ba-spandau/aktuelles/pressemitteilungen/2026/pressemitteilung.1634461.php), [QM Aktionsfonds](https://www.quartiersmanagement-berlin.de/nachrichten/artikel/aktionsfonds-erster-aufruf-fuer-das-jahr-2026.html), [Regionalkassen](https://mein.berlin.de/vorhaben/2026-01335/) | Municipal | Y | ≤€3,500 / €1,500 / €3,000 |
| [Demokratie leben! PfD funds](https://demokratie-leben.de/fileadmin/Demokratie-Leben/Downloads_Dokumente/Foerderung/240515_Foerderaufruf_PB_Partnerschaften_fuer_Demokratie.pdf) | Federal via ~300 PfDs | Depends | Some PfDs discontinued in 2026 ([Amadeu Antonio](https://www.amadeu-antonio-stiftung.de/kommunale-demokratieprojekte-vor-dem-kollaps-159807/)) |
| [Bewegungsstiftung](https://www.bewegungsstiftung.de/gut-zu-wissen/foerderungen/antrag-stellen) | Private | P (host e.V.) | **Rolling** |
| [Aktion Mensch](https://www.netzwerk-stiftungen-bildung.eu/wissenscenter/neuigkeiten/aktion-mensch-neue-foerderangebote-geaendertes-verfahren) | Lottery charity | N | **Next phase 1 Jan–15 Feb 2027** |
| [DSEE micro](https://www.deutsche-stiftung-engagement-und-ehrenamt.de/wp-content/uploads/2026/02/DSEE_Foerderaufruf_Mikrofoerderprogramm_2026.pdf), [Stiftung Mitarbeit](https://www.mitarbeit.de/fileadmin/inhalte/05_foerderung/starthilfeprojekte/sm_foerderrichtlinien2024_240220.pdf) | Federal / private | N / likely Y | ≤€1,500 / ≤€500 |
| [Förderdatenbank des Bundes](https://www.foerderdatenbank.de/), [DSEE Förderdatenbank](https://foerderdatenbank.d-s-e-e.de/) | Aggregators | — | — |

### Greece (7 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [EEA CSF Greece](https://www.bodossaki.gr/en/?p=20198) (Bodossaki + SolidarityNow) | EEA operator | N (legal establishment) | €14.3m; **€10,000 lump sum for small CSOs; deadline reported 15 Dec 2026** ([FundsforNGOs](https://www2.fundsforngos.org/?p=493865), confirm) |
| [Latsis unsolicited call](https://www.latsis-foundation.org/amea/eng/public-calls/public-call-for-unsolicited-grant-requests-2026) | Private | N | Annual, Feb–Mar |
| [SNF](https://www.snf.org/en/grants/information-for-applicants-how-to-apply/) | Private | N | Rolling; Greek-application status unclear |
| [Bodossaki programmes](https://www.bodossaki.gr/en/safe-together-programme-open-call-for-grant-proposals/) | Private | ? | — |

**Gap:** Greek ministry calls and corporate foundations were not researched.

### Hungary (9 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [NEA (Bethlen Gábor Alapkezelő)](https://bgazrt.hu/wp-content/uploads/palyazati_kiirasok/nea/2026/NEAG-KP-1-2026_palyazati_utmutato.pdf) | National fund | N | Normative support ≤HUF 750k; politicised allocation reported ([Telex](https://telex.hu/belfold/2026/01/19/kormanykozeli-szervezetekhez-kerult-a-legtobb-tamogatas-a-nemzeti-egyuttmukodesi-alap-palyazatain)) |
| [Norwegian/EEA CSF (Ökotárs)](https://okotars.hu/node/1506) | EEA operator | N (≥1 yr registered) | ~€20m to 2031 |
| [Józsefváros Szomszédünnep](https://jozsefvaros.hu/downloads/2026/02/szomszedunnep-kiiras-2026-pdf-1.pdf) | District | Y (via individual) | — |
| [Sziget Szociety](https://szigetfestival.com/wp-content/uploads/2026/06/SZIGET-SZOCIETY-palyazati-kiiras.pdf) | Corporate award | Y | — |
| [pafi.hu](https://pafi.hu/palyazatok/tarsadalmi-szervezetek-es-alapitvanyok?page=1) | Aggregator | — | — |

### Ireland (15 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Local Enhancement Programme](https://www.gov.ie/en/department-of-rural-and-community-development-and-the-gaeltacht/news/local-enhancement-programme-2026) | Public via LCDCs | ? | €7m; ≤€1,000 / ≤€6,000 |
| [IHREC grants](https://www.ihrec.ie/civil-society/grantsscheme) | Public | ? | ≤€7,000 |
| [Community Foundation Ireland](https://www.communityfoundation.ie/grants) | Community foundation | ? | e.g. ≤€2,000 (CGN) |
| [Rethink Ireland](https://rethinkireland.ie/tag/open/) | Public-private | N | Themed funds |
| [CLÁR](https://www.gov.ie/en/department-of-rural-and-community-development-and-the-gaeltacht/press-releases/minister-calleary-announces-expansion-of-areas-eligible-for-cl%C3%A1r-funding-and-launches-cl%C3%A1r-2026-programme) | Public | ? | €12m (2026) |
| [Funding Point digests](https://www.fingal.ie/sites/default/files/2026-04/fundingpoint-local-access-fingal-county-council-apr-to-may-2026.pdf), PPNs | Aggregators | — | — |

### Italy (15 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Ministero del Lavoro Avviso 2/2026](https://lavoro.gov.it/documenti/avviso-2-2026) | Ministry | N (RUNTS) | €8.13m + €0.3m; ≤80% |
| [Fondazione Cariplo](https://forbes.it/2026/02/11/fondazione-cariplo-investe-oltre-215-milioni-per-inclusione-cultura-e-sostenibilita) | Banking foundation | N | >€215m plan, 17 calls |
| [CON IL SUD](https://www.fondazioneconilsud.it/wp-content/uploads/2026/07/Bando-Volontariato-2026.pdf), [Con i Bambini](https://www.conibambini.org/wp-content/uploads/2026/03/Bando-Legami-di-liberta.pdf) | Hybrid | N | ~€4m; €10m calls |
| [PensoGiovane 2026](https://chiari-api.municipiumapp.it/s3/2046/allegati/bando-pensogiovane-2026_next-horizone.pdf) | Local district | Y (≥3 young people) | €800–1,800 |
| AIG (ESC/KA154) | EU NA | Y | — |

### Latvia (11 records; **thin coverage, flagged as a gap**)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [SIF NVO fonds](https://lvportals.lv/dienaskartiba/391152-sif-izsludina-nvo-fonda-projektu-konkursu-2026) | National fund | ? | Micro €2k–13k; macro €13,001–40,000/yr; 2027–28 call closed 4 Sep 2026 |
| [SIF minority / family / co-financing](https://lvportals.lv/dienaskartiba/391412-sif-izsludina-projektu-konkursus-mazakumtautibu-nvo-atbalstam-174-000-eiro-apmera-2026) | National fund | N | €174k minority call |
| [Riga apkaimes](https://apkaimes.lv/wp-content/uploads/2025/12/Konkursa_rezultati_2026.docx) | Municipal | ? | ≤€3,000 |

**Gap:** private funders were not verified (Kopienu fonds returned no results), and the youth National Agency URL was not found.

### Lithuania (8 records; **thin coverage, flagged as a gap**)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [NVO fondas](https://socmin.lrv.lt/public/canonical/1759911480/5511/NVOK%20II%20pristatymas.pdf) | National fund | N | 2027 call not found |
| [Municipal community measure 2.1.1](https://e-seimas.lrs.lt/rs/actualedition/4b227740a65e11ed924fd817f8fa798e/BMPjNyRIjT/) | ~60 municipal calls | N | ≥20-day windows, 2026–2028 |
| [SPPD calls (SOPAS)](https://sppd.lrv.lt/public/canonical/1769669120/2764/skelbimas_%20NVOSG-A-B.pdf) | Agency | N | — |

**Gap:** no private, corporate or community-foundation source was verified, and no Vilnius calls URL was found.

### Luxembourg (12 records; private funders thin)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Œuvre Nationale de Secours](https://www.culture.lu/aide/19) | National fund | N | Rotating thematic calls |
| [Anefore](https://www.anefore.lu/le-corps-europeen-de-solidarite/projets-de-solidarites/) | EU NA | Y | €630/month |
| [MFSVA vivre-ensemble](https://mfsva.gouvernement.lu/dam-assets/le-minist%C3%A8re/attributions/int%C3%A9gration/assoc/appel-2026-assoc/appel-subsides-2026-en/terms-and-conditions-appel-subsides-2026-associations-en.pdf) | Ministry | N | Two rounds/yr |
| [LEADER Wëlle Westen](https://leader.lu/en/1-call-for-mini-projects-focusing-on-cultural-exchange-and-intergenerational-engagement-in-the-region/) | LAG | ? | ≤€4,000; **Nov 2026 call, likely open** |
| [AEHDL](https://www.aehdl.lu/appels-a-projets-pour-2026/) | Private | ? | ≤€20,000 |

### Malta (8 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [MCVS VOPS](https://maltacvs.org/wp-content/uploads/2026/02/VOPS-Guidelines-FINAL.pdf) | National scheme | N (enrolment) | €800k |
| [MCVS SIS](https://maltacvs.org/latest-news/small-initiative-support-scheme-2026-launched/) | National scheme | N | €2k–5k |
| [MCVS NCF](https://maltacvs.org/wp-content/uploads/2026/02/NCF-Guidelines-for-Applicants-2026.pdf) | Co-financing | N | €2k–20k; **deadline 31 Dec 2026 (aggregator)** |
| [Aġenzija Żgħażagħ INVEST](https://youth.gov.mt/wp-content/uploads/2025/12/Result-Sheet-for-Website-Invest-2026-2028.pdf) | Youth agency | ? | Top award €60,000 |
| EUPA (KA154/ESC30) | EU NA | Y | Only informal-group route found |

### Netherlands (12 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Oranje Fonds](https://www.oranjefonds.nl/algemene-richtlijnen-en-voorwaarden) | Private | P (penvoerder; activities only) | n/s |
| [Fonds 1818 residents](https://www.fonds1818.nl/english/residents/submitting-application) | Private | Y | 4 dates/yr; Hague region |
| [VSBfonds](https://digitaalaanvragen.vsbfonds.nl/project-aanvragen) | Private | N (except arts donations) | — |
| [Amsterdam buurtbudget](https://lokaleregelgeving.overheid.nl/CVDR666637), [Utrecht](https://www.utrecht.nl/bestuur-en-organisatie/initiatief-en-invloed/uw-initiatief/buurtbudget-samen-beslissen-over-geld-voor-de-buurt) | Municipal | Y | Utrecht: a few hundred euros |
| [NJi Erasmus+/ESC](https://www.erasmusplus.nl/actueel/agenda/info-session-erasmus-youth-european-solidarity-corps-all-options-online-english/6230) | EU NA | Y | — |

**Gap:** the Rotterdam schemes, Dutch ministry/RVO subsidies and grant amounts for the major foundations were not found.

### Poland (20 records; richest informal-group offer)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Inicjatywa lokalna](https://www.maszglos.pl/wp-content/uploads/2022/01/inicjatywa-lokalna_final.pdf) | Municipal co-production | **Y, direct** | Set by gmina |
| [Moc Małych Społeczności](https://www.gov.pl/web/pozytek/wyniki-konkursu-moc-malych-spolecznosci--dotacje-w-priorytecie-2) | NIW via 16 operators | P (≥3 adults) | PLN 7k–10k |
| [Działaj Lokalnie](https://samorzad.gov.pl/web/gmina-hazlach/konkurs-grantowy-dzialaj-lokalnie-2026) | Private via ~78 centres | P (patron) | ≤PLN 6,000 |
| [NOWEFIO 2026](https://niw.gov.pl/wp-content/uploads/2025/11/Podrecznik-dla-Oferentow-NOWEFIO-edycja-2026.pdf) | National | N (no micro-priority in 2026) | PLN 100k–300k |
| [EEA CSF Poland](https://eeagrants.org/node/25993) | EEA operator | ? | >€83m, largest allocation; operator unverified |
| [Fundusz Młodzieżowy](https://niw.gov.pl/wp-content/uploads/2026/06/Ogloszenie-o-konkursie-Rzadowego-Programu-Fundusz-Mlodziezowy-na-lata-2022-2033-edycja-2026.pdf) | National | ? | PLN 50k–125k/yr |
| [Batory / CERV re-granting](https://programrownychpraw.batory.org.pl/wp-content/uploads/2025/10/PRP_PodrecznikdlaWnioskodawcowiGrantobiorcowDotacjeszybkiegoreagowania_31.10.2025.pdf) | Intermediary | N | Rapid-response grants |
| [gov.pl/pozytek](https://www.gov.pl/web/pozytek), fundusze.ngo.pl, witkac.pl | Aggregators | — | — |

### Portugal (9 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [IPDJ PAJ](https://www.gov.pt/servicos/candidatura-ao-programa-de-apoio-juvenil) | National youth | Y (RNAJ registration) | n/s |
| [EEA CSF Portugal (Gulbenkian)](https://cdn.gulbenkian.pt/civilsocietyfund/wp-content/uploads/sites/59/2026/07/Aviso-de-Concurso-03.pdf) | EEA operator | ? | Small-projects aviso; closed 29 Sep 2026 |
| [Portugal Inovação Social](https://portugal2030.pt/wp-content/uploads/sites/3/2026/04/Parcerias-Inovacao-Social_ALGARVE-2026-7.pdf) | EU-funded | N | 20% investor match |
| [Prémios BPI "la Caixa"](https://fundacaolacaixa.pt/documents/d/fundacao-la-caixa/premio-bpi-capacitar-2026-pdf) | Private | N | €5m across 4 prizes |
| [BIP/ZIP Lisboa](https://bipzip.cm-lisboa.pt/imgs/faq_2022.pdf) | Municipal | P (partner only) | €400k first tranche |

### Romania (13 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [EEA CSF Romania (FDSC)](https://www.fdsc.ro/en/eea-civil-society-fund-in-romania-launches-7-calls-for-applications/) | EEA operator | N | €53.8m; 7 calls closed 8 Oct 2026 |
| [Fundația Comunitară București](https://fundatiacomunitarabucuresti.ro/doneaza/) | Community foundation | Y | ≤€15,000 |
| [FC Prahova](https://www.observatorulph.ro/eveniment/2793780-fundatia-comunitara-prahova-finanteaza-cluburile-de-stiinta-din-judet-cu-granturi-de-pana-la-10-000-de-lei), [FC Banatul Montan](https://www.gazetadecarasseverin.ro/fundatia-comunitara-banatul-montan-a-lansat-apelul-de-proiecte-pentru-comunitate-in-miscare-2026/) | Community foundations | Y (≥3 / ≥2 people) | RON 5k–10k |
| [AFCN](https://www.afcn-proiecte.ro/media/Anunt%20lansare%20concurs%20proiecte%20sesiunea%201%20-%202026.pdf) | Public culture fund | N (PFA only) | ≤RON 250,000 |
| [Hargita weekly digests](https://hargitamegye.ro/wp-content/uploads/2026/08/Apeluri_Proiecte_Sociale_2026_34.pdf) | Aggregator | — | — |

### Slovakia (12 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Ekopolis "Sadíme budúcnosť"](https://www.teraz.sk/regiony/iniciativa-sadime-buducnost-otvara/1008057-clanok.html) | Private | Y | €1.5k–4k; **open to 25 Jan 2027** |
| EEA CSF SK (Ekopolis-led) | EEA operator | N (registered) | €9.7m; small grants ≤€25k, possibly to 31 Dec 2026 ([aggregator](https://www2.fundsforngos.org/civil-society-development/small-grants-supporting-civil-society-and-democratic-values-slovakia/amp/)) |
| [FPU](https://www.fpu.sk/wp-content/uploads/vyzva-ok-celorocna-vyzva-2026.pdf), [BRDS](https://bratislavskykraj.sk/wp-content/uploads/2025/10/02-brds-zp-a-rozvoj-vidieka-2026-vyzva.pdf) | Public | ? | — |
| [Pontis](https://www.nadaciapontis.sk/wp-content/uploads/2026/02/Pomahame-pribehom_VYZVA.pdf), Orange, SLSP | Corporate | ? | Orange €50k total |
| [eurofondy IPL bulletins](https://eurofondy.gov.sk/wp-content/uploads/2026/07/IPL-8-2026.pdf) | Aggregator | — | — |

### Slovenia (13 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Sklad za razvoj NVO](https://www.gov.si/zbirke/projekti-in-programi/programskladnvo/) | Ministry fund | N | €1.335m support environment (2026) |
| [CNVOS IMPACT4VALUES 2.0](https://cnvos.si/financna-podpora-za-nvo/impact4values20/razpisi/) | CERV re-granting | ? | Closed 9 Mar 2026 |
| [MOVIT](https://www.movit.si/wp-content/uploads/2026/04/POVZETEK_SPREMEMB_V_VODNIKIH_ZA_PRIJAVITELJE_E__in_ESE_2026_final.pdf) | EU NA | Y, with conditions (signed registration form) | — |
| Municipal calls ([Koper](https://www.uradni-list.si/glasilo-uradni-list-rs/vsebina/2026000400022/javni-razpis-za-sofinanciranje-programov-in-projektov-na-podrocju-mladinskega-sektorja-v-mestni-obcini-koper-za-leto-2026-st--410-1612025-ob-107026)) | Municipal | N | — |
| [Uradni list](https://www.uradni-list.si) | Gazette / aggregator | — | — |

**Gap:** the operator of the Slovenian EEA Civil Society Fund is unconfirmed.

### Spain (11 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [0.7% IRPF state tranche](https://www.dsca.gob.es/es/derechos-sociales/nueva-web-ongs-y-subvenciones) | National (SIGES) | N | 20% of fund; 20 May–25 Jun 2026 |
| [0.7% IRPF regional tranche](https://www.dsca.gob.es/es/comunicacion/notas-prensa/derechos-sociales-repartira-432-millones-euros-gobiernos-autonomicos) | Regional | N | €432m to regions |
| [Fundación "la Caixa" territorial calls](https://fundacionlacaixa.org/documents/d/guest/convocatorias-sociales-2026-manual-usabilidad-pdf) | Private | N | 18 calls |
| [Extremadura Línea III](https://doe.juntaex.es/pdfs/doe/2026/180o/26060237.pdf) | Regional | **Y (3–8 aged 18–30)** | Line ≤€50,000 |
| [INJUVE ESC/Erasmus+](https://programaseuropeos.injuve.es/sites/main/files/2025-11/european_solidarity_corps_guide_2026_es_0.pdf) | EU NA | Y | — |
| BDNS / infosubvenciones | Aggregator | — | URL unverified |

### Sweden (9 records)
| Source | Type | Inf. | Amounts / status |
|---|---|---|---|
| [Allmänna arvsfonden](https://www.arvsfonden.se/ansoka/projektstod) | State fund | N (≥1 yr activity) | No ceiling; up to 100% |
| [MUCF statsbidrag](https://www.mucf.se/sites/default/files/2026/04/vagledning-for-att-ansoka-om-organisationsbidrag-till-barn-och-ungdomsorganisationer-2027.pdf) | Agency | N | 2027 guides |
| [Postkodstiftelsen](https://postkodstiftelsen.se/wp-content/uploads/2024/04/Ansokningsformular-Svenska-2024-1.pdf) | Private | **N (explicit)** | — |
| [Municipal föreningsbidrag](https://www.mucf.se/sites/default/files/2023/04/Kommunala%20st%C3%B6d%20och%20bidrag%20till%20%20civilsamh%C3%A4llesorganisationer.pdf) | Municipal | Mostly N | — |

**Gap:** Kulturrådet, Leader Sweden, the foundation databases of the county administrative boards and the utbyten.se NA pages were not verified.

## Informal groups find money locally, almost never nationally

The pattern repeats in almost every country. **National public funds and EEA Civil Society Funds require a registered legal entity**, sometimes one registered for a year or more. Examples are the [Hungarian EEA call](https://www.developmentaid.org/grants/view/1715847/active-communities-protected-rights-sustainable-future-project-grants), [Arvsfonden](https://www.arvsfonden.se/ansokan/vanliga-fragor), [Koper](https://www.uradni-list.si/glasilo-uradni-list-rs/vsebina/2026000400022/javni-razpis-za-sofinanciranje-programov-in-projektov-na-podrocju-mladinskega-sektorja-v-mestni-obcini-koper-za-leto-2026-st--410-1612025-ob-107026) and NOWEFIO, which required registration by end-2024. Unregistered groups get access through municipal micro-funds, community foundations, a handful of national foundations with explicit "group" tracks, and the ESC. The minimum group size is typically 3 people, or 5 for ESC and Brussels, and **a named adult usually signs on the group's behalf**. The Česká spořitelna/VIA manual issues receipts in the representative's name ([Finanční manuál](https://cdn0.erstegroup.com/content/dam/cz/csas/www_dokazemevic_cz/dokumenty/Financni-manual2025.pdf)), and Svenska kulturfonden makes the contact person solely liable ([Kulturfonden](https://www.kulturfonden.fi/2019/09/20/las-det-har-om-du-arbetar-i-grupp/)). Some funders impose further conditions: Slovenia's MOVIT made the rules stricter in 2026 ([MOVIT](https://www.movit.si/wp-content/uploads/2026/04/POVZETEK_SPREMEMB_V_VODNIKIH_ZA_PRIJAVITELJE_E__in_ESE_2026_final.pdf)), and Portugal's PAJ requires RNAJ registration ([gov.pt](https://www.gov.pt/servicos/candidatura-ao-programa-de-apoio-juvenil)).

| Country | Direct routes for informal groups (verified) | Via partner / host / operator | No verified route beyond ESC |
|---|---|---|---|
| EU-wide | ESC Solidarity Projects (≥5, 18–30); Erasmus+ KA154; some ECF calls | CERV re-granting (varies) | — |
| AT | OeAD youth exchanges; one municipal line in Transparenzportal | — | Länder level |
| BE | KBS Vis mon village, Générations Solidaires; Inspirons le Quartier; VLAIO heritage | Flemish bovenlokaal cultuur (partner) | — |
| BG | WCIF Parenting 2.0 | — | — |
| HR | — (Kultura nova micro unclear) | Registered partner | **Yes: public system closed to informal groups** |
| CY | ONEK Green Volunteering | EEA CSF (2014–21 precedent) | — |
| CZ | Nadace VIA (≥3); ČS "Dokážeme víc" | — | — |
| DK | Nordea renovation pool ("ildsjæle") | Forening with CVR | Most state pools |
| EE | — | — | **Yes (gap)** |
| FI | Svenska kulturfonden arbetsgrupper; Kone working groups | — | — |
| FR | FPH (varies by town) | Fondation de France alliances | — |
| DE | Fonds Soziokultur (≥3); Berlin FEIN/QM/Kiezkassen; some PfD funds | Bewegungsstiftung (host e.V.) | — |
| GR | — | — | **Yes** |
| HU | Józsefváros Szomszédünnep; Sziget Szociety | — | — |
| IE | — (LEP, Limerick "groups" wording unconfirmed) | — | **Yes (unconfirmed)** |
| IT | PensoGiovane-type local youth calls | CON IL SUD partnerships | National level |
| LV / LT | — | — | **Yes (gap)** |
| LU | — (LEADER mini-projects unverified) | — | **Yes** |
| MT | — | — | **Yes: MCVS requires enrolment** |
| NL | Fonds 1818 residents; Amsterdam, Utrecht buurtbudget; VSBfonds arts donations | Oranje Fonds penvoerder | — |
| PL | Inicjatywa lokalna; regional regranting (≥3 adults) | MMS operators; Działaj Lokalnie patron | — |
| PT | IPDJ PAJ (with RNAJ) | BIP/ZIP (partner only) | — |
| RO | Community foundations Bucharest, Prahova (≥3), Banatul Montan (≥2) | — | — |
| SK | Ekopolis Sadíme budúcnosť; GMF mentoring (non-cash) | — | — |
| SI | MOVIT (with signed form) | — | National level |
| ES | Extremadura Línea III | — | National level |
| SE | — | — | **Yes: Postkodstiftelsen explicitly excludes informal groups** |

## Croatia is most structured, Poland most open, and the Baltics least mapped

**Most developed ecosystems.** Measured by the number, scale and regularity of verified sources, the most developed systems are **Germany, Poland, Italy, Spain, France and Finland**. Germany combines federal programmes (DSEE, Demokratie leben!), the Aktion Mensch lottery, Fonds Soziokultur, a deep municipal layer and official databases. Poland has five NIW-CRSO programmes, a statutory local-initiative mechanism and the **largest single-country EEA civil-society allocation, at over €83m** ([EEA Grants](https://eeagrants.org/node/25993)). Italy's Terzo Settore law channels both ministry money and very large banking-foundation budgets, with **Cariplo alone over €215m** in 2026 ([Forbes Italia](https://forbes.it/2026/02/11/fondazione-cariplo-investe-oltre-215-milioni-per-inclusione-cultura-e-sostenibilita)). Spain's 0.7% IRPF gives NGOs a tax-linked base ([dsca.gob.es](https://www.dsca.gob.es/es/comunicacion/notas-prensa/derechos-sociales-repartira-432-millones-euros-gobiernos-autonomicos)). Finland's STEA remains large at **€273.9m** even after cuts of more than half ([Valtioneuvosto](https://valtioneuvosto.fi/-/1271139/asetusmuutos-vahvistaa-kohtaavan-asiakastyon-asemaa-stea-avustuksissa)). **Croatia has the most codified system**: a national foundation with an annual call calendar, a regulation requiring every public grant to go through a public call, and a central listing ([NZRCD](https://zaklada.civilnodrustvo.hr/hr/novosti/vijesti/objavljen-kalendar-natjecaja-i-poziva-u-2026.-godini.html); [zakon.hr](https://www.zakon.hr/cms.htm?id=12489)). That codification makes the system transparent, but it also closes it to informal groups.

**Most accessible to informal initiatives.** **Poland** leads: residents' groups without legal personality can co-produce public tasks with their gmina, and regional regranting explicitly admits groups of 3 adults ([Masz Głos](https://www.maszglos.pl/wp-content/uploads/2022/01/inicjatywa-lokalna_final.pdf); [Gmina Augustów](https://samorzad.gov.pl/web/gmina-augustow/nabor-wnioskow-mikrodotacyjnych-w-ramach-konkursu-na-wsparcie-inicjatyw-lokalnych)). Next come **Germany, the Netherlands, Belgium and Romania**, all through neighbourhood funds or community foundations. The most closed systems are **Malta**, where every MCVS scheme requires enrolment with the Commissioner ([VOPS guidelines](https://maltacvs.org/wp-content/uploads/2026/02/VOPS-Guidelines-FINAL.pdf)), **Croatia**, **Italy** (RUNTS) and **Sweden**. In all four, an unregistered group's realistic options are the ESC or registering first.

**Centralised vs decentralised.** The centralised systems run through a single national hub. Malta has MCVS and the VO Funding Portal, Latvia the SIF and its MAP platform, Hungary the NEA via Bethlen Gábor Alapkezelő, Croatia the NZRCD, Estonia KÜSK and Cyprus the NGO Support Centre. Germany, Spain (80% of IRPF money goes through the regions), Italy, Belgium (split by language community), Lithuania (about 60 municipal calls under one measure) and Ireland (Local Community Development Committees) are clearly decentralised. **France is a hybrid**: FDVA decisions are taken per département, but every application goes through the single Le Compte Asso platform ([Nord prefecture](https://www.nord.gouv.fr/Actions-de-l-Etat/Jeunesse-sports-et-vie-associative/Vie-associative/Fonds-de-developpement-de-la-vie-associative/Soutien-au-fonctionnement-et-aux-projets-innovants-des-associations-FDVA-2026)). Finland now runs every OKM grant through **Haeavustuksia.fi** ([Valtioneuvosto](https://valtioneuvosto.fi/-/1410845/okm-n-valtionavustusten-asiointipalvelu-sulkeutuu-15.6.2026)). Decentralised systems offer more entry points for small groups, but anyone mapping them has to track many local instances rather than one portal.

**Most useful aggregators.** Among official portals, the strongest are **Aides-territoires** (FR, 600+ funders), the **Förderdatenbank des Bundes** and the **DSEE Förderdatenbank** (DE), the **VLAIO Subsidiedatabank** (Flanders), the **Transparenzportal** (AT), **udruge.gov.hr** (HR), **Uradni list** (SI), the **eurofondy.gov.sk IPL bulletins** (SK), the **Portugal 2030 annual plan of calls**, the **Cyprus Funding Programmes Portal** and **gov.pl/web/pozytek**. Run by civil-society bodies, the most useful are **ngobg.info** (BG), **pafi.hu** (HU), **fundusze.ngo.pl** (PL), Funding Point (IE) and the **weekly Hargita County digests**, which cover Romanian, Hungarian and EU calls ([Hargita](https://hargitamegye.ro/wp-content/uploads/2026/08/Apeluri_Proiecte_Sociale_2026_34.pdf)). Commercial sites such as FundsforNGOs and DevelopmentAid surfaced several current calls. They also produced at least one data conflict: foerderbase.de disagreed with the official Fonds Soziokultur page. Treat them as leads to confirm, not as sources of record.

**Gaps.** The thinnest coverage is in **Estonia, Latvia and Lithuania**, where funder domains were blocked and no private or corporate funder was verified. Coverage is also thin for private funders in **Luxembourg** and **Austria**, and for ministries in **Greece** and **Cyprus**. For the EEA Civil Society Funds, the calls in **Bulgaria, Croatia and Cyprus** are unknown, the operator in **Slovenia** is unknown, and the operator and calls in **Poland** are unverified. The EU shared-management funds (ESF+, ERDF, LEADER, AMIF, Interreg small-project funds) had no sourced facts. Corporate foundations were sparse almost everywhere. No search results were returned for PGE, mBank, Orange Romania, Vodafone, Lidl, Fondation de Luxembourg, ERSTE Stiftung or Robert Bosch Stiftung. None of these were added as records.

**Cross-border opportunities.** These are currently open or recurring:

| Opportunity | Countries | Amounts | Status |
|---|---|---|---|
| Nordic "Prosperous Future" | Nordic–Baltic–PL | €45k–65k | **Open until 27 Jan 2027** |
| Visegrad Grants | V4 | — | Three rounds a year |
| Stronger Roots crowdfunding match | CZ/SK/HU | Matching | Recurring |
| Bodossaki VOICES | GR/CY | — | Recurring |
| Baltic Culture Fund | EE/LV/LT | — | Next call Jan 2027 ([kulka.ee](https://kulka.ee/news/the-baltic-culture-fund-open-call-until-february-22-2026)) |
| CBSS Project Support Facility | Baltic Sea states | — | Recurring |
| Central European Initiative | CEI states | — | Annual call |
| Polish-Hungarian civil programme | PL/HU | — | Recurring |

**What is open or opening as of 2 Dec 2026.** Several rounds fall in the December–February window:

| Opportunity | Status | Note |
|---|---|---|
| EEA CSF Greece | Reported deadline 15 Dec 2026 | Aggregator source; confirm |
| Malta NCF | Deadline 31 Dec 2026 | Aggregator source; confirm |
| Inspirons le Quartier | Ideas to 31 Dec 2026 | |
| KBS Digital For Youth | Deadline 30 Dec 2026 | |
| KBS Devenir grands | Deadline 18 Jan 2027 | |
| Svenska kulturfonden | Opens 12 Dec 2026 | |
| Ekopolis Sadíme budúcnosť | Deadline 25 Jan 2027 | |
| Aktion Mensch | 1 Jan–15 Feb 2027 | |
| BFW Silna | Announced 29 Oct 2026 | Likely open |
| LEADER Wëlle Westen | Nov 2026 call | Likely open |
| Bewegungsstiftung | Rolling | |
| Nadace ČEZ Podpora regionů | Year-round | |
| Czech ministry NNO rounds | 2027 rounds | |
| Erasmus+ 2027 | Deadlines Feb–Mar 2027 | |

## Conclusion

The map shows that **legal form decides access more than country does**. A registered association in almost any member state can reach national, foundation and EEA money. An unregistered group depends on whether its municipality or a local community foundation runs a micro-fund, and outside youth projects the EU offers it almost nothing directly. For informal initiatives, the practical strategy is a ladder. Start with ESC Solidarity Projects or a local resident fund. Then partner with a registered host, which Oranje Fonds, Bewegungsstiftung and Działaj Lokalnie all formalise. Then register, because registration and a track record, such as Arvsfonden's one-year rule, are what unlock the larger pots. The EEA Civil Society Fund is the clearest example of money that is large and new but structurally out of reach for unregistered groups.

Two things will shape the next update. First, the 2028–2034 shift toward National and Regional Partnership Plans and AgoraEU could move more civil-society funding decisions into national hands. That matters most where national funds are already contested, as in Hungary's NEA and Germany's Demokratie leben! cuts. Second, this dataset is only as good as its least-verified row. The priority is a live-fetch pass on the 73 unverified or partially verified records. That pass needs the blocked hosts allowed, starting with eeagrants.org, the EU Funding & Tenders Portal, erasmus-plus.ec.europa.eu, the Baltic funders' domains, kbs-frb.be, fondationdefrance.org and maltacvs.org. It should run in January–March 2027, when most annual rounds reopen.

*Companion dataset: `/home/user/impactbridge/reports/EU NGO funding 27 countries.csv`. It has 366 rows, UTF-8, RFC 4180 quoting with CRLF line endings, the 17 requested fields plus `Verification_status`, and a verification date of 2026-12-02 on every row.*
