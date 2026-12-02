# EU NGO legal forms and official identifiers – Part 2 (FI, FR, DE, GR, HU, IE, IT, LV, LT, LU)

Verification date: 2 December 2026. The legend ([S] = confirmed via search snippets this session, [K] = background knowledge not verified this session, [?] = uncertain) and the method notes are in `identifiers.md`.

## Country data dictionary – Part 2

### FI – Finland

#### Takeaway
*Rekisteröity yhdistys (ry)* is entered in the Register of Associations and *säätiö (sr)* in the Foundation Register, both kept by PRH. The Business ID (*Y-tunnus*, 7 digits + check digit) is used as tax ID, and `FI` + the 8 digits is the VAT ID. A *rekisteröimätön yhdistys* (unregistered association) can exist and act, but it has no legal personality.

#### Cited Findings
- **Legal forms [K]:**
  - *rekisteröity yhdistys, ry* (registered association, Yhdistyslaki 503/1989).
  - *rekisteröimätön yhdistys* (unregistered association: no personality, and those acting on its behalf are personally liable).
  - *säätiö, sr* (foundation, Säätiölaki 487/2015).
  - *uskonnollinen yhdyskunta* (religious community).
  - Osuuskunta / osakeyhtiö with a non-profit purpose.
- **Register numbers [K]:**
  - Register of Associations number (*yhdistysrekisterinumero*), digits often written with a dot, e.g. `123.456`.
  - Foundation register number (*säätiörekisterinumero*), format not verified.
- **Y-tunnus [K]:** Business Information System (YTJ, PRH + Vero). Format `1234567-8`. A check digit with weights 7,9,10,5,8,4,2 mod 11 is widely documented. Whether PRH/Vero officially publish it was not verified this session.
  - Requirement for associations: conditional. A Y-tunnus is needed for employers, VAT or prepayment registers. Whether all newly registered associations now get one automatically is [?].
- **Open data [K]:** PRH open data API for YTJ: https://avoindata.prh.fi (free, no key). Association and foundation register searches: https://www.prh.fi (Yhdistysrekisteri / Säätiörekisteri, "YRitys- ja yhteisötietojärjestelmä").
- **VAT [K]:** `FI` + 8 digits (Y-tunnus without hyphen). Conditional.
- **Other [K]:** fundraising permit (*rahankeräyslupa*, Poliisihallitus).

```json
{"country":"FI","currency":"EUR","legalForms":[
{"id":"fi_ry","local":"rekisteröity yhdistys (ry)","en":"registered association","personality":true,"identifiers":["fi_yhdistysrek","fi_ytunnus","fi_vat"]},
{"id":"fi_unreg","local":"rekisteröimätön yhdistys","en":"unregistered association","personality":false,"identifiers":[]},
{"id":"fi_saatio","local":"säätiö (sr)","en":"foundation","personality":true,"identifiers":["fi_saatiorek","fi_ytunnus","fi_vat"]},
{"id":"fi_uskonnollinen","local":"uskonnollinen yhdyskunta","en":"religious community","personality":true,"identifiers":["fi_ytunnus"]}],
"identifiers":[
{"id":"fi_yhdistysrek","kind":"registration","local":"yhdistysrekisterinumero","en":"Register of associations number","authority":"Patentti- ja rekisterihallitus (PRH)","registerUrl":"https://www.prh.fi/fi/yhdistysrekisteri.html","requirement":"mandatory","condition":"Registered associations (ry)","format":"digits, commonly written with a dot (e.g. 123.456) [?]","example":"123.456","regex":"^\\d{1,3}\\.?\\d{3}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://www.prh.fi"],"verification":"K?"},
{"id":"fi_saatiorek","kind":"registration","local":"säätiörekisterinumero","en":"Foundation register number","authority":"PRH","registerUrl":"https://www.prh.fi/fi/saatiorekisteri.html","requirement":"mandatory","condition":"Foundations","format":"not verified","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.prh.fi"],"verification":"K?"},
{"id":"fi_ytunnus","kind":"tax","local":"Y-tunnus (yritys- ja yhteisötunnus)","en":"Business ID","authority":"PRH and Verohallinto (YTJ)","registerUrl":"https://tietopalvelu.ytj.fi","requirement":"conditional","condition":"Associations: needed when employing, VAT, tax registers or registering in YTJ [?]; foundations: yes","format":"7 digits + hyphen + 1 check digit","example":"1572860-0","regex":"^\\d{7}-\\d$","checksum":"weights 7,9,10,5,8,4,2 mod 11 – widely published; official source not verified this session","publicSearch":true,"api":"PRH open data API https://avoindata.prh.fi (free) [K]","sources":["https://avoindata.prh.fi","https://tietopalvelu.ytj.fi"],"verification":"K"},
{"id":"fi_vat","kind":"vat","local":"ALV-tunniste","en":"VAT number","authority":"Verohallinto","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"FI + 8 digits (Y-tunnus without hyphen)","example":"FI15728600","regex":"^FI\\d{8}$","checksum":"as Y-tunnus","publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"Unregistered association is lawful but has no personality; members acting are personally liable. Apply via a ry or as individuals.","notes":"All [K]."}
```

---

### FR – France

#### Takeaway
A declared association (loi 1901) gets an **RNA number (W + 9 digits)** when declared to the prefecture. It gets a **SIREN/SIRET** from INSEE only if it employs staff, receives public subsidies or has taxable activity. The undeclared association (*association non déclarée / de fait*) is lawful but has no legal personality. Alsace-Moselle associations are registered at the court and have no RNA number.

#### Cited Findings
- **RNA [S]:** begins with "W" followed by 9 digits. It is assigned automatically at the declaration of creation and derives from the former "Waldec" number. [Service-Public F34726](https://www.service-public.gouv.fr/associations/vosdroits/F34726); [data.gouv RNA](https://www.data.gouv.fr/datasets/repertoire-national-des-associations).
- **RNA exceptions [S]:** associations syndicales de propriétaires and Alsace-Moselle (local law) associations do not have an RNA number. The RNA number stays in the register 3 years after dissolution. [Service-Public F34726](https://www.service-public.gouv.fr/associations/vosdroits/F34726).
- **RNA open data and API [S]:**
  - RNA open data (Ministry of the Interior), "RNA Waldec" files, updated monthly: [data.gouv dataset](https://www.data.gouv.fr/datasets/repertoire-national-des-associations).
  - A renewed RNA is being developed.
  - Dataservice "API Associations (RNA)": [data.gouv](https://www.data.gouv.fr/dataservices/api-associations-rna).
- **Legal forms [K]:**
  - *association déclarée* (loi 1901).
  - *association non déclarée* (de fait).
  - *association reconnue d'utilité publique (ARUP)*.
  - *association de droit local (Alsace-Moselle), inscrite au registre des associations du tribunal judiciaire*.
  - *fondation reconnue d'utilité publique (FRUP)*.
  - *fondation d'entreprise*.
  - *fonds de dotation* (endowment fund, declared to the prefecture).
  - *association cultuelle*, *congrégation*.
- **SIREN / SIRET [K]:** SIREN is 9 digits and SIRET is 14 digits (SIREN + 5-digit NIC), from the INSEE Sirene register. The Luhn check key is widely documented; an official INSEE source was not verified this session.
- **APIs [K]:**
  - API Recherche d'entreprises (https://recherche-entreprises.api.gouv.fr, free, includes associations with SIREN and RNA).
  - Annuaire des Entreprises (https://annuaire-entreprises.data.gouv.fr).
  - API Sirene (INSEE).
- **VAT [K]:** `FR` + 2-character key + SIREN. Conditional; most associations are not subject to VAT under the non-profit "gestion désintéressée" regime.
- **Other [K]:**
  - *Agrément* (e.g. Jeunesse et Éducation Populaire, Service Civique, ESUS) – a reference number varies by agrément.
  - Fiscal ruling (*rescrit fiscal*) for issuing tax receipts (art. 200/238 bis CGI).
  - "Le Compte Asso" for subsidy requests.
  - Contrat d'engagement républicain (CER) declaration required for public subsidies.

```json
{"country":"FR","currency":"EUR","legalForms":[
{"id":"fr_asso_declaree","local":"association déclarée (loi 1901)","en":"declared association","personality":true,"identifiers":["fr_rna","fr_siren","fr_siret","fr_vat","fr_agrement"]},
{"id":"fr_asso_non_declaree","local":"association non déclarée (de fait)","en":"undeclared (de facto) association","personality":false,"identifiers":[]},
{"id":"fr_arup","local":"association reconnue d'utilité publique (ARUP)","en":"association recognised as of public utility","personality":true,"identifiers":["fr_rna","fr_siren","fr_siret","fr_vat"]},
{"id":"fr_asso_alsace_moselle","local":"association inscrite de droit local (Alsace-Moselle)","en":"local-law registered association (Alsace-Moselle)","personality":true,"identifiers":["fr_registre_tj","fr_siren","fr_siret","fr_vat"]},
{"id":"fr_frup","local":"fondation reconnue d'utilité publique (FRUP)","en":"public-utility foundation","personality":true,"identifiers":["fr_siren","fr_siret","fr_vat"]},
{"id":"fr_fonds_dotation","local":"fonds de dotation","en":"endowment fund","personality":true,"identifiers":["fr_siren","fr_siret"]},
{"id":"fr_cultuelle","local":"association cultuelle","en":"religious association","personality":true,"identifiers":["fr_rna","fr_siren"]}],
"identifiers":[
{"id":"fr_rna","kind":"registration","local":"numéro RNA (Répertoire national des associations)","en":"National Register of Associations number","authority":"Préfecture / greffe des associations (Ministère de l'Intérieur)","registerUrl":"https://www.data.gouv.fr/datasets/repertoire-national-des-associations","requirement":"mandatory","condition":"Declared associations except Alsace-Moselle local-law associations (no RNA); very old associations may only have a legacy prefecture number","format":"W + 9 digits","example":"W751234567","regex":"^W\\d{9}$","checksum":"no official public checksum documented","publicSearch":true,"api":"API Associations (RNA) on data.gouv; API Recherche d'entreprises","sources":["https://www.service-public.gouv.fr/associations/vosdroits/F34726","https://www.data.gouv.fr/dataservices/api-associations-rna"],"verification":"S"},
{"id":"fr_registre_tj","kind":"registration","local":"inscription au registre des associations du tribunal judiciaire","en":"Court register of associations entry (Alsace-Moselle)","authority":"Tribunal judiciaire (Bas-Rhin, Haut-Rhin, Moselle)","registerUrl":null,"requirement":"mandatory","condition":"Local-law associations in Alsace-Moselle","format":"volume/folio number, court-specific [?]","example":null,"regex":null,"checksum":null,"publicSearch":false,"api":null,"sources":["https://www.service-public.gouv.fr/associations/vosdroits/F34726"],"verification":"S (no RNA) / K"},
{"id":"fr_siren","kind":"tax","local":"numéro SIREN","en":"SIREN business identifier","authority":"INSEE (Répertoire Sirene)","registerUrl":"https://annuaire-entreprises.data.gouv.fr","requirement":"conditional","condition":"Needed to receive public subsidies, employ staff, or for taxable activity","format":"9 digits","example":"732829320","regex":"^\\d{9}$","checksum":"Luhn – widely documented; official INSEE source not verified this session","publicSearch":true,"api":"API Recherche d'entreprises (free); API Sirene (INSEE)","sources":["https://recherche-entreprises.api.gouv.fr"],"verification":"K"},
{"id":"fr_siret","kind":"other","local":"numéro SIRET","en":"SIRET establishment identifier","authority":"INSEE","registerUrl":"https://annuaire-entreprises.data.gouv.fr","requirement":"conditional","condition":"As SIREN; required in most public subsidy forms (Le Compte Asso, Cerfa 12156)","format":"14 digits = SIREN (9) + NIC (5)","example":"73282932000074","regex":"^\\d{14}$","checksum":"Luhn – widely documented; official source not verified","publicSearch":true,"api":"API Recherche d'entreprises","sources":["https://recherche-entreprises.api.gouv.fr"],"verification":"K"},
{"id":"fr_vat","kind":"vat","local":"numéro de TVA intracommunautaire","en":"VAT number","authority":"DGFiP","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-liable; most associations are not","format":"FR + 2-character key + SIREN","example":"FR44732829320","regex":"^FR[0-9A-HJ-NP-Z]{2}\\d{9}$","checksum":"numeric key derivation widely published; not officially verified","publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"fr_agrement","kind":"other","local":"agrément (JEP, Service Civique, ESUS…)","en":"State approval","authority":"Various ministries / préfectures","registerUrl":null,"requirement":"optional","condition":"Depends on programme","format":"varies","example":null,"regex":null,"checksum":null,"publicSearch":false,"api":null,"sources":[],"verification":"K"}],
"informalGroups":"An association non déclarée is lawful but cannot receive subsidies or sign contracts in its own name; groups usually declare (free, online) or apply through a host association or as individuals.","notes":"RNA format verified via search snippets of official pages."}
```

---

### DE – Germany

#### Takeaway
An *eingetragener Verein (e.V.)* is entered in the **Vereinsregister** at the local court and identified by **VR + number + court**. The *nicht eingetragener Verein* has no VR number; since 2024 it is called *Verein ohne Rechtspersönlichkeit*. Public-benefit status is shown by the tax office's **Freistellungsbescheid** or **§ 60a AO Feststellungsbescheid**, and since 2024 by the BZSt **Zuwendungsempfängerregister**.

#### Cited Findings
- **Legal forms [K]:**
  - *eingetragener Verein (e.V.)*.
  - *nicht eingetragener Verein* (Verein ohne Rechtspersönlichkeit, § 54 BGB as amended by MoPeG from 1 Jan 2024; treated largely as legally capable and can be sued/sue).
  - *rechtsfähige Stiftung bürgerlichen Rechts* (recognised by the Land Stiftungsbehörde).
  - *nicht rechtsfähige / Treuhandstiftung* (trust foundation).
  - *gemeinnützige GmbH (gGmbH)*, *gUG*.
  - *gemeinnützige Genossenschaft (eG)*.
  - Religious bodies (*Körperschaften des öffentlichen Rechts*, or as e.V.).
- **Vereinsregister [K]:** `VR` + digits, cited with the court (some courts add a suffix letter).
  - Public search is free since Aug 2022 at https://www.handelsregister.de (common register portal of the Länder).
  - No official API.
- **Stiftungsregister [K?]:** a federal foundation register (Bundesamt für Justiz) was planned under the 2021 foundation-law reform. Its start date was postponed (to 2028 according to background knowledge) [?]. Until then, the Länder keep *Stiftungsverzeichnisse* (non-constitutive).
- **Handelsregister B [K]:** `HRB` + digits for gGmbH.
- **Tax identifiers [K]:**
  - *Steuernummer*: Land-specific formats, 10–11 digits, or 13 digits in the unified ELSTER format.
  - *Wirtschafts-Identifikationsnummer* (W-IdNr): `DE` + 9 digits + `-` + 5-digit suffix, issued by BZSt from Nov 2024 in stages.
  - USt-IdNr: `DE` + 9 digits (BZSt).
- **Gemeinnützigkeit [K]:**
  - *Freistellungsbescheid* (exemption notice, valid about 3 years), or *Feststellungsbescheid nach § 60a AO* for new bodies.
  - *Zuwendungsempfängerregister* at BZSt (public search since 2024): https://www.zuwendungsempfaengerregister.de.

```json
{"country":"DE","currency":"EUR","legalForms":[
{"id":"de_ev","local":"eingetragener Verein (e.V.)","en":"registered association","personality":true,"identifiers":["de_vr","de_stnr","de_freistellung","de_ustid","de_widnr"]},
{"id":"de_nev","local":"nicht eingetragener Verein (Verein ohne Rechtspersönlichkeit)","en":"unregistered association","personality":false,"identifiers":["de_stnr","de_freistellung"]},
{"id":"de_stiftung","local":"rechtsfähige Stiftung bürgerlichen Rechts","en":"foundation with legal capacity","personality":true,"identifiers":["de_stiftungsverz","de_stnr","de_freistellung","de_ustid"]},
{"id":"de_treuhandstiftung","local":"nicht rechtsfähige Stiftung (Treuhandstiftung)","en":"trust foundation","personality":false,"identifiers":["de_stnr","de_freistellung"]},
{"id":"de_ggmbh","local":"gemeinnützige GmbH (gGmbH) / gUG","en":"non-profit limited company","personality":true,"identifiers":["de_hrb","de_stnr","de_freistellung","de_ustid","de_widnr"]},
{"id":"de_geg","local":"gemeinnützige eingetragene Genossenschaft","en":"non-profit cooperative","personality":true,"identifiers":["de_stnr","de_ustid"]}],
"identifiers":[
{"id":"de_vr","kind":"registration","local":"Vereinsregisternummer","en":"Register of associations number","authority":"Amtsgericht (Registergericht)","registerUrl":"https://www.handelsregister.de/","requirement":"mandatory","condition":"Only e.V.; nicht eingetragener Verein has none","format":"VR + digits, always together with the court name; some courts append a letter","example":"VR 12345 (Amtsgericht Leipzig)","regex":"^VR\\s?\\d{1,6}(\\s?[A-Z]{1,2})?$","checksum":null,"publicSearch":true,"api":null,"sources":["https://www.handelsregister.de/"],"verification":"K"},
{"id":"de_hrb","kind":"registration","local":"Handelsregisternummer (HRB)","en":"Commercial register number (section B)","authority":"Amtsgericht (Registergericht)","registerUrl":"https://www.handelsregister.de/","requirement":"mandatory","condition":"gGmbH/gUG","format":"HRB + digits + court","example":"HRB 12345 (Amtsgericht München)","regex":"^HRB\\s?\\d{1,6}(\\s?[A-Z]{1,2})?$","checksum":null,"publicSearch":true,"api":null,"sources":["https://www.handelsregister.de/"],"verification":"K"},
{"id":"de_stiftungsverz","kind":"registration","local":"Stiftungsverzeichnis (Land) / künftiges Stiftungsregister (BfJ)","en":"Foundation directory / future federal foundation register","authority":"Stiftungsbehörde des Landes; later Bundesamt für Justiz","registerUrl":null,"requirement":"conditional","condition":"Federal register start date postponed [?]","format":"not standardised","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":[],"verification":"K?"},
{"id":"de_stnr","kind":"tax","local":"Steuernummer","en":"Tax number","authority":"Finanzamt","registerUrl":null,"requirement":"conditional","condition":"Issued once registered with the tax office (usual for every Verein seeking Gemeinnützigkeit)","format":"Land-specific (e.g. 12/345/67890); 13-digit ELSTER format","example":"21/815/08150","regex":null,"checksum":"no official public checksum documented","publicSearch":false,"api":null,"sources":["https://www.elster.de"],"verification":"K"},
{"id":"de_freistellung","kind":"charity","local":"Freistellungsbescheid / Feststellungsbescheid nach § 60a AO","en":"Tax exemption notice (charitable status)","authority":"Finanzamt; listed in BZSt Zuwendungsempfängerregister","registerUrl":"https://www.zuwendungsempfaengerregister.de","requirement":"optional","condition":"Only gemeinnützige bodies; usually requested as document upload with date","format":"document reference (Steuernummer + date)","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.zuwendungsempfaengerregister.de"],"verification":"K"},
{"id":"de_ustid","kind":"vat","local":"Umsatzsteuer-Identifikationsnummer (USt-IdNr.)","en":"VAT ID","authority":"Bundeszentralamt für Steuern (BZSt)","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if needed for intra-EU trade; most Vereine have none","format":"DE + 9 digits","example":"DE123456789","regex":"^DE\\d{9}$","checksum":"no official public checksum verified","publicSearch":true,"api":"VIES; BZSt confirmation service","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"de_widnr","kind":"tax","local":"Wirtschafts-Identifikationsnummer (W-IdNr.)","en":"Business identification number","authority":"BZSt","registerUrl":null,"requirement":"conditional","condition":"Being issued in stages since Nov 2024 [K]","format":"DE + 9 digits + '-' + 5-digit suffix","example":"DE123456789-00001","regex":"^DE\\d{9}-\\d{5}$","checksum":null,"publicSearch":false,"api":null,"sources":["https://www.bzst.de"],"verification":"K"}],
"informalGroups":"Nicht eingetragener Verein can hold a Steuernummer and even Gemeinnützigkeit; looser groups are a GbR. Small grants are often paid via a host e.V. or to individuals.","notes":"handelsregister.de search free since 1 Aug 2022 [K]."}
```

---

### GR – Greece

#### Takeaway
The main forms are the *σωματείο* (Civil Code association, registered in the books of the Court of First Instance), the *ίδρυμα* (foundation) and the *αστική μη κερδοσκοπική εταιρεία (ΑΜΚΕ)* (civil non-profit company). All have a 9-digit **ΑΦΜ** (AFM). The VAT prefix is **EL**. Several state NGO registers exist with partial scope.

#### Cited Findings [all K / ?]
- **Legal forms:**
  - *σωματείο* (association, AK art. 78ff, entered in the *βιβλίο σωματείων* of the *Πρωτοδικείο*).
  - *ίδρυμα* (foundation; approval by presidential decree).
  - *αστική μη κερδοσκοπική εταιρεία (ΑΜΚΕ)* (civil non-profit company, AK 741; filed with the Πρωτοδικείο and/or ΓΕΜΗ [?]).
  - *ένωση προσώπων* (unincorporated union of persons, no personality).
  - Religious legal persons.
- **Other registers:**
  - ΓΕΜΗ number (General Commercial Registry, https://www.businessportal.gr) for entities registered there [?].
  - Ministry of Migration registry of Greek and foreign NGOs (Law 4662/2020, migration sector).
  - Registers for voluntary organisations [?]. A unified electronic register of associations (Law 4873/2021 / 4919/2022) [?].
- **ΑΦΜ (AFM):** 9 digits (ΑΑΔΕ). The check digit is widely published by third parties; no official source was verified.
- **VAT:** `EL` + 9 digits (ΑΦΜ). Conditional.

#### Gaps
- Status of a unified e-register for associations unverified. ΓΕΜΗ coverage of ΑΜΚΕ unverified.

```json
{"country":"GR","currency":"EUR","legalForms":[
{"id":"gr_somateio","local":"σωματείο","en":"association","personality":true,"identifiers":["gr_court_reg","gr_afm","gr_vat"]},
{"id":"gr_idryma","local":"ίδρυμα","en":"foundation","personality":true,"identifiers":["gr_afm","gr_vat"]},
{"id":"gr_amke","local":"αστική μη κερδοσκοπική εταιρεία (ΑΜΚΕ)","en":"civil non-profit company","personality":true,"identifiers":["gr_court_reg","gr_gemi","gr_afm","gr_vat"]},
{"id":"gr_enosi_prosopon","local":"ένωση προσώπων","en":"unincorporated union of persons","personality":false,"identifiers":["gr_afm"]}],
"identifiers":[
{"id":"gr_court_reg","kind":"registration","local":"αριθμός εγγραφής στα βιβλία του Πρωτοδικείου","en":"Court of First Instance registration number","authority":"Πρωτοδικείο (Court of First Instance)","registerUrl":null,"requirement":"mandatory","condition":"Σωματεία, ΑΜΚΕ","format":"court-specific (number/year) [?]","example":null,"regex":null,"checksum":null,"publicSearch":false,"api":null,"sources":[],"verification":"K?"},
{"id":"gr_gemi","kind":"registration","local":"Αριθμός ΓΕΜΗ","en":"General Commercial Registry number","authority":"ΓΕΜΗ / Επιμελητήρια","registerUrl":"https://www.businessportal.gr","requirement":"conditional","condition":"Only entities registered in ΓΕΜΗ [?]","format":"digits (commonly 12) [?]","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":"ΓΕΜΗ open data API (opendata.businessportal.gr) [?]","sources":["https://www.businessportal.gr"],"verification":"K?"},
{"id":"gr_afm","kind":"tax","local":"ΑΦΜ (Αριθμός Φορολογικού Μητρώου)","en":"Tax registration number","authority":"ΑΑΔΕ (Independent Authority for Public Revenue)","registerUrl":null,"requirement":"mandatory","condition":"All legal persons","format":"9 digits","example":"123456789","regex":"^\\d{9}$","checksum":"third-party algorithms exist; no official public checksum verified","publicSearch":false,"api":"ΑΑΔΕ RgWsPublic2 (registered users) [?]","sources":["https://www.aade.gr"],"verification":"K"},
{"id":"gr_vat","kind":"vat","local":"ΑΦΜ για ενδοκοινοτικές συναλλαγές","en":"VAT number","authority":"ΑΑΔΕ","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"EL + 9 digits","example":"EL123456789","regex":"^EL\\d{9}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"Ένωση προσώπων can obtain an AFM but has no personality; usually apply via a σωματείο/ΑΜΚΕ.","notes":"Weakly verified country; prefix EL not GR for VAT."}
```

---

### HU – Hungary

#### Takeaway
*Egyesület* (association) and *alapítvány* (foundation) are civil organisations registered by the regional courts (*törvényszék*) in the **national register of civil organisations**. A public search is on birosag.hu. Each has a court **nyilvántartási szám** and a separate 11-digit **adószám** from NAV. A 2025 law proposes merging the civil register with the company register.

#### Cited Findings
- **Register search [S]:** the judiciary's portal offers a public search of the *Civil Szervezetek Országos Névjegyzéke*. A name search needs at least 6 characters, and `%` works as a wildcard. The Civil Információs Portál also searches by name, seat, registration number or tax number. [birosag.hu](https://birosag.hu/en/kozzetetel-kereso).
- **Legal basis [S]:** 2011. évi CLXXXI. törvény (Cnytv.) on the court registration of civil organisations. [njt.jog.gov.hu](https://njt.jog.gov.hu/jogszabaly/2011-181-00-00).
- **Pending change [S/?]:** a 2025 law provides for merging the company register with the register of civil and other non-business organisations in a first phase. Check the current status. [njt.jog.gov.hu 2025-59](https://njt.jog.gov.hu/jogszabaly/2025-59-00-00).
- **Legal forms [K]:**
  - *egyesület* (association; *szövetség* federation, *párt*).
  - *alapítvány* (foundation).
  - *közhasznú* status (public-benefit, entered in the register).
  - *nonprofit gazdasági társaság* (non-profit company, e.g. nonprofit Kft., company register, *cégjegyzékszám* `01-09-123456`).
  - *egyházi jogi személy* (church).
  - Informal groups: no personality.
- **Registration number format [K/?]:** commonly `NN-NN-NNNNNNN` (court code – type code – serial), e.g. `01-02-0001234`. The type codes, believed to be 01 alapítvány and 02 egyesület, are [?].
- **Adószám [K]:** `12345678-1-12` (8-digit base + VAT status digit + 2-digit area code). The check digit is in the 8th position; the algorithm is not verified officially.
- **VAT [K]:** `HU` + 8 digits. Conditional.
- **Other [K]:** 1% personal income tax offering (*SZJA 1%*) – civil organisations registered with NAV.

```json
{"country":"HU","currency":"HUF","legalForms":[
{"id":"hu_egyesulet","local":"egyesület","en":"association","personality":true,"identifiers":["hu_nyilv","hu_adoszam","hu_vat"]},
{"id":"hu_alapitvany","local":"alapítvány","en":"foundation","personality":true,"identifiers":["hu_nyilv","hu_adoszam","hu_vat"]},
{"id":"hu_nonprofit_kft","local":"nonprofit korlátolt felelősségű társaság (nonprofit Kft.)","en":"non-profit limited company","personality":true,"identifiers":["hu_cegjegyzek","hu_adoszam","hu_vat"]},
{"id":"hu_egyhaz","local":"egyházi jogi személy","en":"church legal entity","personality":true,"identifiers":["hu_adoszam"]},
{"id":"hu_informal","local":"informális csoport","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"hu_nyilv","kind":"registration","local":"nyilvántartási szám (civil szervezetek névjegyzéke)","en":"Civil register registration number","authority":"Törvényszék (regional court) / Országos Bírósági Hivatal","registerUrl":"https://birosag.hu/en/kozzetetel-kereso","requirement":"mandatory","condition":"Registered egyesület/alapítvány","format":"court code-type code-serial, e.g. 01-02-0001234 [?]","example":"01-02-0001234","regex":"^\\d{2}-\\d{2}-\\d{7}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://birosag.hu/en/kozzetetel-kereso","https://njt.jog.gov.hu/jogszabaly/2011-181-00-00"],"verification":"S (register) / K? (format)"},
{"id":"hu_cegjegyzek","kind":"registration","local":"cégjegyzékszám","en":"Company registration number","authority":"Cégbíróság","registerUrl":"https://www.e-cegjegyzek.hu","requirement":"mandatory","condition":"Nonprofit companies","format":"NN-NN-NNNNNN","example":"01-09-123456","regex":"^\\d{2}-\\d{2}-\\d{6}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://www.e-cegjegyzek.hu"],"verification":"K"},
{"id":"hu_adoszam","kind":"tax","local":"adószám","en":"Tax number","authority":"Nemzeti Adó- és Vámhivatal (NAV)","registerUrl":null,"requirement":"mandatory","condition":"All registered legal persons","format":"8 digits-1 digit-2 digits","example":"12345678-1-42","regex":"^\\d{8}-?\\d-?\\d{2}$","checksum":"no official public checksum verified","publicSearch":true,"api":null,"sources":["https://nav.gov.hu"],"verification":"K"},
{"id":"hu_vat","kind":"vat","local":"közösségi adószám","en":"EU VAT number","authority":"NAV","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"HU + 8 digits (first 8 of adószám)","example":"HU12345678","regex":"^HU\\d{8}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"No personality; apply via a registered organisation or as individuals.","notes":"Register merger law of 2025 – check status before finalising."}
```

---

### IE – Ireland

#### Takeaway
Most Irish NGOs are **companies limited by guarantee (CLG)** with a **CRO number**, or **unincorporated associations** (no personality). Charities must register with the **Charities Regulator** and receive an **RCN** (examples are 8 digits starting `200…`). This is distinct from the Revenue **CHY** tax-exemption number, and the CHY cannot be used to identify a charity on the public register.

#### Cited Findings
- **RCN vs CHY [S]:** the RCN is the unique identifier on the Charities Regulator's public register. The CHY relates to tax purposes and cannot be used to identify a charity on the public register. Example: Irish Refugee Council RCN 20025724, CHY 10153. Sources: [Charities Regulator register search](https://www.charitiesregulator.ie/en/information-for-the-public/search-the-register-of-charities), [Irish Refugee Council governance](https://www.irishrefugeecouncil.ie/our-governance), [Law Society Gazette, Apr 2026](https://www.lawsociety.ie/gazette/top-stories/2026/april/charities-urged-to-review-use-of-registered-numbers).
- **RCN length [S/?]:** no source states an official RCN length. 8 digits is only an observation from examples.
- **Legal forms [K]:**
  - Company limited by guarantee (CLG, Companies Act 2014).
  - Designated activity company (DAC) limited by guarantee.
  - Unincorporated association.
  - Charitable trust.
  - Friendly society / co-operative society (Registry of Friendly Societies).
  - Incorporated trustees (CHY).
- **CRO number [K]:** numeric, up to 6 digits. CORE search: https://core.cro.ie. CRO open data portal: https://opendata.cro.ie [K].
- **Tax [K]:**
  - Revenue Tax Reference Number (TRN) for companies: 7 digits + 1–2 letters.
  - CHY number (charitable tax exemption) is often written "CHY 12345".
  - Charities Regulator public register is downloadable as an open-data file [K].
- **VAT [K]:** `IE` + 8 or 9 characters. Conditional; most charities are not VAT-registered.

```json
{"country":"IE","currency":"EUR","legalForms":[
{"id":"ie_clg","local":"Company limited by guarantee (CLG)","en":"company limited by guarantee","personality":true,"identifiers":["ie_cro","ie_rcn","ie_chy","ie_trn","ie_vat"]},
{"id":"ie_dac","local":"Designated activity company limited by guarantee","en":"DAC limited by guarantee","personality":true,"identifiers":["ie_cro","ie_rcn","ie_chy","ie_trn","ie_vat"]},
{"id":"ie_unincorporated","local":"Unincorporated association","en":"unincorporated association","personality":false,"identifiers":["ie_rcn","ie_chy"]},
{"id":"ie_trust","local":"Charitable trust","en":"charitable trust","personality":false,"identifiers":["ie_rcn","ie_chy"]},
{"id":"ie_friendly","local":"Friendly society / co-operative society","en":"friendly / co-operative society","personality":true,"identifiers":["ie_trn"]}],
"identifiers":[
{"id":"ie_cro","kind":"registration","local":"CRO company number","en":"Companies Registration Office number","authority":"Companies Registration Office (CRO)","registerUrl":"https://core.cro.ie","requirement":"mandatory","condition":"Companies (CLG/DAC)","format":"digits (up to 6)","example":"123456","regex":"^\\d{1,6}$","checksum":null,"publicSearch":true,"api":"CRO open data portal [K]","sources":["https://core.cro.ie"],"verification":"K"},
{"id":"ie_rcn","kind":"charity","local":"Registered Charity Number (RCN)","en":"Registered Charity Number","authority":"Charities Regulator","registerUrl":"https://www.charitiesregulator.ie/en/information-for-the-public/search-the-register-of-charities","requirement":"conditional","condition":"Mandatory for any body operating as a charity in Ireland (Charities Act 2009); not for non-charitable NGOs","format":"numeric; examples are 8 digits starting 200 (not officially stated)","example":"20025724","regex":"^\\d{8}$","checksum":"no official public checksum documented","publicSearch":true,"api":"register download (open data) [K]","sources":["https://www.charitiesregulator.ie/en/information-for-the-public/search-the-register-of-charities","https://www.irishrefugeecouncil.ie/our-governance"],"verification":"S"},
{"id":"ie_chy","kind":"tax","local":"CHY number (charitable tax exemption)","en":"Revenue charity tax exemption number","authority":"Revenue Commissioners","registerUrl":"https://www.revenue.ie","requirement":"optional","condition":"Only bodies granted charitable tax exemption; NOT a register identifier","format":"CHY + digits (examples 4–5 digits)","example":"CHY 10153","regex":"^(CHY\\s?)?\\d{1,6}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://www.lawsociety.ie/gazette/top-stories/2026/april/charities-urged-to-review-use-of-registered-numbers","https://www.irishrefugeecouncil.ie/our-governance"],"verification":"S"},
{"id":"ie_trn","kind":"tax","local":"Tax Reference Number","en":"Revenue tax reference number","authority":"Revenue Commissioners","registerUrl":null,"requirement":"conditional","condition":"Bodies registered for tax","format":"7 digits + 1–2 letters","example":"1234567T","regex":"^\\d{7}[A-Z]{1,2}$","checksum":"no official public checksum verified","publicSearch":false,"api":null,"sources":["https://www.revenue.ie"],"verification":"K"},
{"id":"ie_vat","kind":"vat","local":"VAT registration number","en":"VAT number","authority":"Revenue Commissioners","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"IE + 7 digits + 1–2 letters (or legacy digit-letter-5 digits-letter)","example":"IE1234567T","regex":"^IE(\\d{7}[A-W][A-IW]?|\\d[A-Z+*]\\d{5}[A-W])$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"Unincorporated associations are very common; they apply via named trustees/officers or a host charity. If charitable, they must still register with the Charities Regulator.","notes":"Ask separately for RCN and CHY; they are different numbers."}
```

---

### IT – Italy

#### Takeaway
Since the Third Sector Code (D.Lgs. 117/2017), NGOs enrol in the **RUNTS** (Registro Unico Nazionale del Terzo Settore, Ministry of Labour with regional offices). Sections cover ODV, APS, enti filantropici, imprese sociali, reti associative, SMS and altri ETS. Every entity has an 11-digit **Codice Fiscale** (associations often have no Partita IVA). The *associazione non riconosciuta* (art. 36 c.c.) is lawful and widespread.

#### Cited Findings [K]
- **Legal forms:**
  - *associazione riconosciuta* (recognised association, with personality).
  - *associazione non riconosciuta* (unrecognised association, art. 36–38 c.c., no personality but able to act; the officers are liable).
  - *fondazione* (foundation).
  - *comitato* (committee).
  - Third-sector qualifications (ETS): *ODV* (organizzazione di volontariato), *APS* (associazione di promozione sociale), *ente filantropico*, *impresa sociale* (Registro delle imprese), *rete associativa*.
  - *ente religioso civilmente riconosciuto*.
  - Note: ONLUS regime/Anagrafe ONLUS ends once the Third Sector tax provisions apply (from 1 Jan 2026) [?].
- **RUNTS:** public search at https://servizi.lavoro.gov.it/runts. The RUNTS "numero di repertorio" (repertory number) format is not verified. Open data / API [?].
  - Registration gives legal personality to associations if they meet the asset requirements (art. 22 CTS).
- **Codice Fiscale (entities):** 11 digits, from the Agenzia delle Entrate. Same structure as the Partita IVA, whose check digit is defined in official ministerial rules (not verified this session).
- **VAT:** `IT` + 11 digits (Partita IVA). Conditional.
- **Other:**
  - 5×1000 list (Agenzia delle Entrate / Ministry of Labour).
  - Registro regionale / provinciale for ODV/APS (legacy, migrated to RUNTS).
  - Registro delle persone giuridiche (Prefettura/Region) for recognised associations not in RUNTS.

```json
{"country":"IT","currency":"EUR","legalForms":[
{"id":"it_ass_riconosciuta","local":"associazione riconosciuta","en":"recognised association","personality":true,"identifiers":["it_runts","it_rpg","it_cf","it_piva"]},
{"id":"it_ass_non_riconosciuta","local":"associazione non riconosciuta (art. 36 c.c.)","en":"unrecognised association","personality":false,"identifiers":["it_runts","it_cf","it_piva"]},
{"id":"it_fondazione","local":"fondazione","en":"foundation","personality":true,"identifiers":["it_runts","it_rpg","it_cf","it_piva"]},
{"id":"it_comitato","local":"comitato","en":"committee","personality":false,"identifiers":["it_cf"]},
{"id":"it_odv","local":"organizzazione di volontariato (ODV)","en":"voluntary organisation (third-sector qualification)","personality":null,"identifiers":["it_runts","it_cf"]},
{"id":"it_aps","local":"associazione di promozione sociale (APS)","en":"social promotion association (third-sector qualification)","personality":null,"identifiers":["it_runts","it_cf"]},
{"id":"it_impresa_sociale","local":"impresa sociale","en":"social enterprise","personality":true,"identifiers":["it_rea","it_cf","it_piva"]}],
"identifiers":[
{"id":"it_runts","kind":"registration","local":"numero di repertorio RUNTS","en":"RUNTS repertory number","authority":"Ministero del Lavoro e delle Politiche Sociali – Uffici regionali RUNTS","registerUrl":"https://servizi.lavoro.gov.it/runts","requirement":"conditional","condition":"Only entities enrolled as ETS (needed for third-sector funding and 5x1000)","format":"numeric, exact format not verified","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://servizi.lavoro.gov.it/runts"],"verification":"K?"},
{"id":"it_rpg","kind":"registration","local":"iscrizione al Registro delle persone giuridiche","en":"Register of legal persons entry","authority":"Prefettura / Regione","registerUrl":null,"requirement":"conditional","condition":"Recognised associations/foundations not enrolled in RUNTS","format":"register-specific","example":null,"regex":null,"checksum":null,"publicSearch":false,"api":null,"sources":[],"verification":"K"},
{"id":"it_rea","kind":"registration","local":"numero REA / Registro delle imprese","en":"Companies register (REA) number","authority":"Camera di Commercio","registerUrl":"https://www.registroimprese.it","requirement":"mandatory","condition":"Imprese sociali","format":"province code + digits","example":"MI-1234567","regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.registroimprese.it"],"verification":"K"},
{"id":"it_cf","kind":"tax","local":"Codice Fiscale (ente)","en":"Fiscal code (entity)","authority":"Agenzia delle Entrate","registerUrl":null,"requirement":"mandatory","condition":"All entities incl. non-recognised associations","format":"11 digits","example":"97123456789","regex":"^\\d{11}$","checksum":"check digit defined by Italian tax rules – official source not verified this session","publicSearch":false,"api":null,"sources":["https://www.agenziaentrate.gov.it"],"verification":"K"},
{"id":"it_piva","kind":"vat","local":"Partita IVA","en":"VAT number","authority":"Agenzia delle Entrate","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only with commercial activity; many associations have only Codice Fiscale","format":"IT + 11 digits","example":"IT12345678901","regex":"^IT\\d{11}$","checksum":"see Codice Fiscale","publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"Informal groups usually set up an associazione non riconosciuta (just a private deed + Codice Fiscale) or apply via a host ETS.","notes":"Codice Fiscale for entities starting 8 or 9 is common for non-commercial bodies [K?] – do not enforce."}
```

---

### LV – Latvia

#### Takeaway
*Biedrība* (association) and *nodibinājums* (foundation) are registered by the **Uzņēmumu reģistrs (UR)** in the Register of Associations and Foundations. The 11-digit registration number doubles as tax ID, and the VAT ID is `LV` + 11 digits. *Sabiedriskā labuma organizācija* (public-benefit organisation) status is granted by the VID (State Revenue Service).

#### Cited Findings [K]
- **Legal forms:** *biedrība*, *nodibinājums*, *reliģiskā organizācija*. Informal groups have no personality.
- **Registration number:** 11 digits (UR). Public search at https://www.ur.gov.lv. Open data published on https://data.gov.lv (UR datasets, free) [K].
- **Tax:** the registration number is used as tax ID.
- **VAT:** `LV` + 11 digits. Conditional.
- **Other:** SLO status list (VID).

```json
{"country":"LV","currency":"EUR","legalForms":[
{"id":"lv_biedriba","local":"biedrība","en":"association","personality":true,"identifiers":["lv_regnr","lv_vat","lv_slo"]},
{"id":"lv_nodibinajums","local":"nodibinājums","en":"foundation","personality":true,"identifiers":["lv_regnr","lv_vat","lv_slo"]},
{"id":"lv_religious","local":"reliģiskā organizācija","en":"religious organisation","personality":true,"identifiers":["lv_regnr"]},
{"id":"lv_informal","local":"neformāla grupa","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"lv_regnr","kind":"registration","local":"reģistrācijas numurs","en":"Registration number","authority":"Uzņēmumu reģistrs (Register of Enterprises)","registerUrl":"https://www.ur.gov.lv","requirement":"mandatory","condition":"All biedrības/nodibinājumi; also tax ID","format":"11 digits","example":"40008000000","regex":"^\\d{11}$","checksum":"no official public checksum verified","publicSearch":true,"api":"UR open data on data.gov.lv [K]","sources":["https://www.ur.gov.lv","https://data.gov.lv"],"verification":"K"},
{"id":"lv_vat","kind":"vat","local":"PVN maksātāja numurs","en":"VAT number","authority":"Valsts ieņēmumu dienests (VID)","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"LV + 11 digits","example":"LV40008000000","regex":"^LV\\d{11}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"lv_slo","kind":"charity","local":"sabiedriskā labuma organizācijas statuss","en":"Public benefit organisation status","authority":"VID","registerUrl":"https://www.vid.gov.lv","requirement":"optional","condition":"Only SLO-status bodies; identified by reg. number","format":"no separate number","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.vid.gov.lv"],"verification":"K"}],
"informalGroups":"No personality; apply via a biedrība or as individuals.","notes":"All [K]."}
```

---

### LT – Lithuania

#### Takeaway
*Asociacija*, *viešoji įstaiga (VšĮ)* and *labdaros ir paramos fondas* are registered in the **Register of Legal Entities (JAR)**, kept by the state enterprise **Registrų centras**. The legal entity code (*juridinio asmens kodas*, 9 digits per a third-party source) doubles as tax ID. The **VAT code is a different number** (`LT` + 9 or 12 digits).

#### Cited Findings
- **JAR [S]:** kept by Registrų centras and operating since 1 Jan 2004. It replaced the former enterprise register and separate registration of public organisations. The data are public. [e-Justice LT (snippet)](https://e-justice.europa.eu/topics/registers-business-insolvency-land/business-registers-eu-countries/lt_lt).
- **Open data [S]:** Registrų centras publishes open data (JAR datasets) at registrucentras.lt/atviri_duomenys. [alkas.lt, 2021](https://alkas.lt/2021/08/06/atveriami-juridiniu-asmenu-registro-nauji-duomenu-rinkiniai).
- **Code length [S/?]:** 9 digits, but only from a third-party source: [lemreveal](https://lemreveal.com/lt/data/lithuania).
- **Legal forms [K]:**
  - *asociacija* (association).
  - *viešoji įstaiga, VšĮ* (public institution, a non-profit form widely used by NGOs).
  - *labdaros ir paramos fondas* (charity and support foundation).
  - *religinė bendruomenė / bendrija*.
  - Informal groups have no personality.
- **Other [K]:**
  - *paramos gavėjo statusas* (support recipient status, entered in JAR; needed to receive tax-deductible support and the 1.2% PIT allocation).
  - The NGO database (*NVO duomenų bazė*) is kept by the Ministry of Social Security and Labour [?].
- **VAT [K]:** `LT` + 9 digits (legal persons) or 12 digits. Conditional; different from the legal entity code.

```json
{"country":"LT","currency":"EUR","legalForms":[
{"id":"lt_asociacija","local":"asociacija","en":"association","personality":true,"identifiers":["lt_kodas","lt_pvm","lt_paramos"]},
{"id":"lt_vsi","local":"viešoji įstaiga (VšĮ)","en":"public institution (non-profit)","personality":true,"identifiers":["lt_kodas","lt_pvm","lt_paramos"]},
{"id":"lt_lpf","local":"labdaros ir paramos fondas","en":"charity and support foundation","personality":true,"identifiers":["lt_kodas","lt_pvm","lt_paramos"]},
{"id":"lt_religine","local":"religinė bendruomenė / bendrija","en":"religious community","personality":true,"identifiers":["lt_kodas"]},
{"id":"lt_informal","local":"neformali grupė","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"lt_kodas","kind":"registration","local":"juridinio asmens kodas","en":"Legal entity code","authority":"VĮ Registrų centras (Juridinių asmenų registras)","registerUrl":"https://www.registrucentras.lt/jar/p/","requirement":"mandatory","condition":"All legal persons; also tax ID","format":"9 digits (third-party source)","example":"300000000","regex":"^\\d{9}$","checksum":"no official public checksum verified","publicSearch":true,"api":"Registrų centras open data (atviri duomenys) [S]","sources":["https://e-justice.europa.eu/topics/registers-business-insolvency-land/business-registers-eu-countries/lt_lt","https://lemreveal.com/lt/data/lithuania"],"verification":"S (third-party for length)"},
{"id":"lt_pvm","kind":"vat","local":"PVM mokėtojo kodas","en":"VAT payer code","authority":"Valstybinė mokesčių inspekcija (VMI)","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered; DIFFERENT from legal entity code","format":"LT + 9 or 12 digits","example":"LT100000000000","regex":"^LT(\\d{9}|\\d{12})$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"lt_paramos","kind":"charity","local":"paramos gavėjo statusas","en":"Support recipient status","authority":"Registrų centras (JAR)","registerUrl":"https://www.registrucentras.lt","requirement":"optional","condition":"Bodies wishing to receive tax-privileged support","format":"no separate number","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.registrucentras.lt"],"verification":"K"}],
"informalGroups":"No personality; apply via a registered NGO or as individuals.","notes":""}
```

---

### LU – Luxembourg

#### Takeaway
Every *asbl* and *fondation* must register with the **RCS** (Registre de commerce et des sociétés, managed by LBR). The registration number takes the form `F` + digits (the LBR example is "F9138"; the F-prefix was not found stated as a general rule). The law of 7 August 2023 reformed asbl/foundation law. A *fondation* needs a grand-ducal approval decree before registration.

#### Cited Findings
- **Mandatory registration [S]:** every newly created asbl must be registered with the RCS. Foundations register after a grand-ducal approval decree. [LBR guide asbl](https://www.lbr.lu/mjrcs/jsp/webapp/static/mjrcs/FR/mjrcs/pdf/Guide_detaille_immatriculation_ASBL.pdf); [guichet.public.lu – foundation](https://guichet.public.lu/en/entreprises/creation-developpement/forme-juridique/fondations/creation-fondation.html).
- **Document display [S]:** foundations must display "RCS Luxembourg" followed by their registration number. Registration does not make the foundation a commercial entity. [guichet.public.lu](https://guichet.public.lu/en/entreprises/creation-developpement/forme-juridique/fondations/creation-fondation.html).
- **2023 reform [S]:** LBR Circular 23/02 implements the law of 7 August 2023 on asbl and foundations. [LBR Circulaire 23-2](https://www.lbr.lu/mjrcs/jsp/webapp/static/mjrcs/FR/mjrcs/pdf/Circulaire_23-2.pdf).
- **Legal forms [K]:**
  - *association sans but lucratif (asbl)*; asbl reconnue d'utilité publique.
  - *fondation*.
  - *association de fait* (no personality).
- **Tax [K]:** *numéro d'identification national / matricule* (AED/ACD). The length for legal persons (11 digits for legal persons vs 13 for natural persons) is [?].
- **VAT [K]:** `LU` + 8 digits. Conditional.
- **Open data [K]:** LBR public search at https://www.lbr.lu (free basic search). RCS data on https://data.public.lu [?].

```json
{"country":"LU","currency":"EUR","legalForms":[
{"id":"lu_asbl","local":"association sans but lucratif (asbl)","en":"non-profit association","personality":true,"identifiers":["lu_rcs","lu_matricule","lu_vat"]},
{"id":"lu_fondation","local":"fondation","en":"foundation","personality":true,"identifiers":["lu_rcs","lu_matricule","lu_vat"]},
{"id":"lu_de_fait","local":"association de fait","en":"de facto association","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"lu_rcs","kind":"registration","local":"numéro RCS (Registre de commerce et des sociétés)","en":"Trade and Companies Register number","authority":"Luxembourg Business Registers (LBR)","registerUrl":"https://www.lbr.lu","requirement":"mandatory","condition":"All asbl and fondations","format":"F + digits (per LBR example; not stated as general rule)","example":"F9138","regex":"^F\\d{1,6}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://www.lbr.lu/mjrcs/jsp/webapp/static/mjrcs/FR/mjrcs/pdf/Guide_detaille_immatriculation_ASBL.pdf","https://guichet.public.lu/en/citoyens/loisirs/milieu-associatif/engagement-benevole/creation-asbl.html"],"verification":"S"},
{"id":"lu_matricule","kind":"tax","local":"numéro d'identification national (matricule)","en":"National identification number","authority":"Administration des contributions directes / CTIE","registerUrl":null,"requirement":"conditional","condition":"Assigned to legal persons for tax/social security purposes","format":"11 digits for legal persons [?]","example":null,"regex":null,"checksum":null,"publicSearch":false,"api":null,"sources":[],"verification":"K?"},
{"id":"lu_vat","kind":"vat","local":"numéro d'identification TVA","en":"VAT number","authority":"Administration de l'enregistrement, des domaines et de la TVA (AED)","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"LU + 8 digits","example":"LU12345678","regex":"^LU\\d{8}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"Association de fait has no personality; apply via an asbl or as individuals.","notes":"F-prefix observed in the LBR guide example only."}
```
