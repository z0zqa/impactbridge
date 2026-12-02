# EU NGO legal forms and official identifiers – Part 3 (MT, NL, PL, PT, RO, SK, SI, ES, SE)

Verification date: 2 December 2026. The legend ([S] = confirmed via search snippets this session, [K] = background knowledge not verified this session, [?] = uncertain) and the method notes are in `identifiers.md`.

## Country data dictionary – Part 3

### MT – Malta

#### Takeaway
NGOs are "voluntary organisations" (VOs). Enrolment with the **Commissioner for Voluntary Organisations (CVO)** is legally voluntary but gives benefits, for example public collections without police permission. Enrolled VOs carry a **VO number** written `VO/0056`. Legal personality comes from registration of an association or foundation in the Registry for Legal Persons, which is separate from CVO enrolment.

#### Cited Findings
- **CVO enrolment [S]:** VOs are not legally obliged to enrol with the CVO, but enrolment brings benefits (e.g. public collections without Commissioner of Police permission). The process starts online with an intent request on the CVO enrolment portal (cvoenrolment.gov.mt). Sources: [maltacvs.org](https://maltacvs.org/the-commissioner/), [cvo.gov.mt how to apply](https://cvo.gov.mt/how-to-apply).
- **VO number [S]:** format `VO/` + digits; examples VO/0056 and VO/1121 come from a list on a government committee page. [mcesd.gov.mt](https://mcesd.gov.mt/committees/voluntary-organisations/).
- **Enrolment fee [S/?]:** one CVO FAQ page mentions a one-time €40 enrolment fee, but this is unconfirmed. [cvo.gov.mt/faqs](https://cvo.gov.mt/faqs).
- **Legal forms [K]** (Civil Code, Second Schedule):
  - *association* (registered → legal personality; unregistered association possible without personality).
  - *foundation* (purpose or private foundation; Registry for Legal Persons).
  - *trust*.
  - Company limited by guarantee (Malta Business Registry, `C` + digits).
  - Church entities.
- **Registry for Legal Persons [K]:** number prefixed `LPA` (associations) or `LPF` (foundations) [?].
- **Tax [K]:** TIN (Commissioner for Tax and Customs / MTCA).
- **VAT [K]:** `MT` + 8 digits. Conditional.

```json
{"country":"MT","currency":"EUR","legalForms":[
{"id":"mt_association","local":"association (registered)","en":"registered association","personality":true,"identifiers":["mt_lp","mt_vo","mt_tin","mt_vat"]},
{"id":"mt_association_unreg","local":"association (unregistered)","en":"unregistered association","personality":false,"identifiers":["mt_vo"]},
{"id":"mt_foundation","local":"foundation","en":"foundation","personality":true,"identifiers":["mt_lp","mt_vo","mt_tin","mt_vat"]},
{"id":"mt_trust","local":"trust","en":"trust","personality":false,"identifiers":["mt_vo","mt_tin"]},
{"id":"mt_clg","local":"company limited by guarantee","en":"company limited by guarantee","personality":true,"identifiers":["mt_mbr","mt_vo","mt_tin","mt_vat"]}],
"identifiers":[
{"id":"mt_vo","kind":"charity","local":"VO number (Commissioner for Voluntary Organisations)","en":"Voluntary organisation enrolment number","authority":"Office of the Commissioner for Voluntary Organisations (CVO)","registerUrl":"https://cvo.gov.mt","requirement":"optional","condition":"Enrolment voluntary but commonly required by Maltese funding schemes","format":"VO/ + 4 digits (from examples)","example":"VO/0056","regex":"^VO/?\\d{3,5}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://maltacvs.org/the-commissioner/","https://mcesd.gov.mt/committees/voluntary-organisations/"],"verification":"S"},
{"id":"mt_lp","kind":"registration","local":"Registry for Legal Persons registration number","en":"Legal persons register number","authority":"Malta Business Registry – Registry for Legal Persons","registerUrl":"https://mbr.mt","requirement":"conditional","condition":"Only associations/foundations registered for legal personality","format":"LPA/LPF + digits [?]","example":null,"regex":null,"checksum":null,"publicSearch":null,"api":null,"sources":[],"verification":"K?"},
{"id":"mt_mbr","kind":"registration","local":"company registration number","en":"Company registration number","authority":"Malta Business Registry","registerUrl":"https://mbr.mt","requirement":"mandatory","condition":"Companies","format":"C + digits","example":"C 12345","regex":"^C\\s?\\d{1,6}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://mbr.mt"],"verification":"K"},
{"id":"mt_tin","kind":"tax","local":"Tax Identification Number","en":"TIN","authority":"Malta Tax and Customs Administration","registerUrl":null,"requirement":"conditional","condition":"When registered for tax","format":"not verified for legal persons","example":null,"regex":null,"checksum":null,"publicSearch":false,"api":null,"sources":[],"verification":"K?"},
{"id":"mt_vat","kind":"vat","local":"VAT number","en":"VAT number","authority":"MTCA","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"MT + 8 digits","example":"MT12345678","regex":"^MT\\d{8}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"Groups can enrol as VOs without legal personality (e.g. unregistered associations); otherwise apply via an enrolled VO.","notes":"VO number verified via search snippets."}
```

---

### NL – Netherlands

#### Takeaway
All *verenigingen* and *stichtingen* registered in the Handelsregister have an 8-digit **KvK-nummer** and a 9-digit **RSIN**, which serves as fiscal number. Uniquely, an **informal association** (*vereniging met beperkte rechtsbevoegdheid*, set up without a notarial deed) **still has legal personality**, though limited. **ANBI** status (Belastingdienst) is the main charity credential.

#### Cited Findings [K]
- **Legal forms:**
  - *vereniging met volledige rechtsbevoegdheid* (notarial deed).
  - *vereniging met beperkte rechtsbevoegdheid* (informal association; legal personality but cannot own registered property; board members may be liable if not registered in the Handelsregister).
  - *stichting* (foundation, notarial deed, registration mandatory).
  - *coöperatie*, *kerkgenootschap* (church; registration optional).
- **KvK-nummer:** 8 digits (Kamer van Koophandel). Public search: https://www.kvk.nl/zoeken/. KvK API at https://developers.kvk.nl (paid subscription per call) [K].
- **RSIN:** 9 digits; it is the fiscal number of the legal entity. An 11-proef (elfproef) check is widely documented; the official source was not verified.
- **VAT:** `NL` + 9 digits + `B` + 2 digits. Conditional.
- **ANBI:** Belastingdienst ANBI search (https://www.belastingdienst.nl → "ANBI zoeken"). Identified by RSIN. SBBI status for sports and social bodies.
- **Other:** CBF-Erkenning (private seal).

```json
{"country":"NL","currency":"EUR","legalForms":[
{"id":"nl_ver_volledig","local":"vereniging met volledige rechtsbevoegdheid","en":"association with full legal capacity","personality":true,"identifiers":["nl_kvk","nl_rsin","nl_vat","nl_anbi"]},
{"id":"nl_ver_beperkt","local":"vereniging met beperkte rechtsbevoegdheid (informele vereniging)","en":"association with limited legal capacity (informal)","personality":true,"identifiers":["nl_kvk","nl_rsin","nl_vat"]},
{"id":"nl_stichting","local":"stichting","en":"foundation","personality":true,"identifiers":["nl_kvk","nl_rsin","nl_vat","nl_anbi"]},
{"id":"nl_kerk","local":"kerkgenootschap","en":"church / religious community","personality":true,"identifiers":["nl_rsin","nl_anbi"]}],
"identifiers":[
{"id":"nl_kvk","kind":"registration","local":"KvK-nummer","en":"Chamber of Commerce number","authority":"Kamer van Koophandel (Handelsregister)","registerUrl":"https://www.kvk.nl/zoeken/","requirement":"conditional","condition":"Mandatory for stichting and notarial vereniging; optional (but advisable) for informal vereniging","format":"8 digits","example":"12345678","regex":"^\\d{8}$","checksum":"no official public checksum documented","publicSearch":true,"api":"KvK API (developers.kvk.nl), paid [K]","sources":["https://www.kvk.nl","https://developers.kvk.nl"],"verification":"K"},
{"id":"nl_rsin","kind":"tax","local":"RSIN (Rechtspersonen en Samenwerkingsverbanden Informatienummer)","en":"Legal entities information number (fiscal number)","authority":"KvK / Belastingdienst","registerUrl":"https://www.kvk.nl","requirement":"mandatory","condition":"All registered legal entities","format":"9 digits","example":"123456782","regex":"^\\d{9}$","checksum":"11-proef widely documented; official source not verified this session","publicSearch":true,"api":"KvK API","sources":["https://www.kvk.nl"],"verification":"K"},
{"id":"nl_vat","kind":"vat","local":"btw-identificatienummer","en":"VAT ID","authority":"Belastingdienst","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-liable","format":"NL + 9 digits + B + 2 digits","example":"NL123456782B01","regex":"^NL\\d{9}B\\d{2}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"nl_anbi","kind":"charity","local":"ANBI-status (Algemeen Nut Beogende Instelling)","en":"Public-benefit institution status","authority":"Belastingdienst","registerUrl":"https://www.belastingdienst.nl","requirement":"optional","condition":"Only ANBI-designated bodies; identified by RSIN","format":"no separate number","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":"ANBI list download [K?]","sources":["https://www.belastingdienst.nl"],"verification":"K"}],
"informalGroups":"An informal vereniging already has (limited) legal personality and can register at KvK for a KvK number; looser groups apply via a stichting or as individuals.","notes":""}
```

---

### PL – Poland

#### Takeaway
*Stowarzyszenie* (association) and *fundacja* (foundation) are entered in the **KRS** (register of associations, other social organisations, foundations and public healthcare institutions) and carry a 10-digit **KRS number**, plus **NIP** (tax, 10 digits) and **REGON** (statistical, 9 or 14 digits). *Stowarzyszenie zwykłe* (ordinary association) has no legal personality. It is entered in the **ewidencja** kept by the starosta and has no KRS number. The Ministry of Justice offers a free KRS API.

#### Cited Findings
- **KRS search and API [S]:**
  - Search portal: wyszukiwarka-krs.ms.gov.pl. Open API at api-krs.ms.gov.pl that takes a 10-digit KRS number (e.g. 0000006865) and has no name search. These details are per third-party descriptions.
  - The current extract (*odpis aktualny*) reflects up-to-date entries.
  - Sources: [gov.pl – uzyskiwanie informacji z KRS](https://www.gov.pl/web/sprawiedliwosc/uzyskiwanie-informacji-z-krs); [apify foxlabs (third-party)](https://apify.com/foxlabs/poland-company-data.md).
- **Legal forms [K]:**
  - *stowarzyszenie* (association, KRS).
  - *stowarzyszenie zwykłe* (ordinary association; ewidencja at the starosta; can acquire rights and obligations in its own name since 2016 but has no legal personality).
  - *fundacja* (foundation, KRS).
  - *uczniowski klub sportowy* (school sports club; ewidencja at the starosta).
  - *spółka non-profit* (non-profit company, KRS register of entrepreneurs).
  - *koło gospodyń wiejskich* (rural women's circle; KRZ register at ARiMR).
  - *kościelna osoba prawna* (church legal person).
  - Status *organizacja pożytku publicznego (OPP)* (public-benefit organisation, entered in KRS; list published by NIW-CRSO).
- **NIP [K]:** 10 digits with a check digit (weights 6,5,7,2,3,4,5,6,7 mod 11). Widely documented; the official legal source was not verified this session.
- **REGON [K]:** 9 or 14 digits from GUS. The check digit is widely documented. GUS BIR1 API (free key) [K].
- **VAT [K]:** `PL` + 10 digits (NIP). Conditional. White list API (Biała lista) for VAT payers [K].

```json
{"country":"PL","currency":"PLN","legalForms":[
{"id":"pl_stowarzyszenie","local":"stowarzyszenie (rejestrowe)","en":"registered association","personality":true,"identifiers":["pl_krs","pl_nip","pl_regon","pl_vat"]},
{"id":"pl_stow_zwykle","local":"stowarzyszenie zwykłe","en":"ordinary (simplified) association","personality":false,"identifiers":["pl_ewidencja","pl_nip","pl_regon"]},
{"id":"pl_fundacja","local":"fundacja","en":"foundation","personality":true,"identifiers":["pl_krs","pl_nip","pl_regon","pl_vat"]},
{"id":"pl_uks","local":"uczniowski klub sportowy","en":"school sports club","personality":true,"identifiers":["pl_ewidencja","pl_nip","pl_regon"]},
{"id":"pl_spolka_np","local":"spółka non-profit (sp. z o.o.)","en":"non-profit limited company","personality":true,"identifiers":["pl_krs","pl_nip","pl_regon","pl_vat"]},
{"id":"pl_kgw","local":"koło gospodyń wiejskich","en":"rural women's circle","personality":true,"identifiers":["pl_nip","pl_regon"]},
{"id":"pl_informal","local":"grupa nieformalna","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"pl_krs","kind":"registration","local":"numer KRS","en":"National Court Register number","authority":"Sąd rejonowy (wydział KRS) / Ministerstwo Sprawiedliwości","registerUrl":"https://wyszukiwarka-krs.ms.gov.pl","requirement":"mandatory","condition":"Stowarzyszenia, fundacje, non-profit companies (not stowarzyszenie zwykłe)","format":"10 digits with leading zeros","example":"0000006865","regex":"^\\d{10}$","checksum":"no official public checksum documented","publicSearch":true,"api":"api-krs.ms.gov.pl (free, by KRS number) [S – third-party description]","sources":["https://www.gov.pl/web/sprawiedliwosc/uzyskiwanie-informacji-z-krs"],"verification":"S"},
{"id":"pl_ewidencja","kind":"registration","local":"numer w ewidencji stowarzyszeń zwykłych (starosta)","en":"Ordinary associations register number","authority":"Starosta / prezydent miasta na prawach powiatu","registerUrl":null,"requirement":"mandatory","condition":"Stowarzyszenie zwykłe, UKS","format":"local, not standardised","example":null,"regex":null,"checksum":null,"publicSearch":false,"api":null,"sources":[],"verification":"K"},
{"id":"pl_nip","kind":"tax","local":"NIP (numer identyfikacji podatkowej)","en":"Tax identification number","authority":"Krajowa Administracja Skarbowa","registerUrl":null,"requirement":"mandatory","condition":"All organisations","format":"10 digits","example":"5260250995","regex":"^\\d{10}$","checksum":"weights 6,5,7,2,3,4,5,6,7 mod 11 – widely documented; official source not verified this session","publicSearch":true,"api":"Biała lista API (VAT payers) [K]","sources":["https://www.podatki.gov.pl"],"verification":"K"},
{"id":"pl_regon","kind":"other","local":"REGON","en":"Statistical business register number","authority":"Główny Urząd Statystyczny (GUS)","registerUrl":"https://wyszukiwarkaregon.stat.gov.pl","requirement":"mandatory","condition":"All organisations","format":"9 digits (14 for local units)","example":"012345678","regex":"^(\\d{9}|\\d{14})$","checksum":"check digit widely documented; official source not verified","publicSearch":true,"api":"GUS BIR1 API (free key) [K]","sources":["https://wyszukiwarkaregon.stat.gov.pl"],"verification":"K"},
{"id":"pl_vat","kind":"vat","local":"numer VAT UE","en":"EU VAT number","authority":"KAS","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only active VAT payers","format":"PL + 10 digits (NIP)","example":"PL5260250995","regex":"^PL\\d{10}$","checksum":"as NIP","publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"Common routes: register a stowarzyszenie zwykłe; apply via regranting operators (e.g. 'Działaj Lokalnie', FIO regranting) or a host NGO; or as natural persons.","notes":"OPP status is visible in KRS."}
```

---

### PT – Portugal

#### Takeaway
*Associação* and *fundação* receive a 9-digit **NIPC** (número de identificação de pessoa coletiva) from the RNPC (Instituto dos Registos e do Notariado). The NIPC serves as NIF/tax ID and, with `PT`, as VAT ID. Statuses that matter for grants include **IPSS**, **ONGD**, **Estatuto de Utilidade Pública** and environmental **ONGA**.

#### Cited Findings [K]
- **Legal forms:**
  - *associação* (association, Código Civil).
  - *associação sem personalidade jurídica* (unincorporated association, CC art. 195ff).
  - *comissão especial* (special committee).
  - *fundação* (foundation; recognition required, Lei-Quadro das Fundações).
  - *cooperativa*.
  - Statuses:
    - *IPSS* (Instituição Particular de Solidariedade Social, registered with DGSS / Segurança Social).
    - *ONGD* (development NGO, Camões I.P. register).
    - *ONGA* (environmental NGO, APA register).
    - *Pessoa coletiva de utilidade pública* (public-utility status, Lei 36/2021).
- **NIPC:** 9 digits; the first digit indicates the type (5 = legal persons, 6 = public bodies, 9 = irregular persons / provisional numbers [?]). The mod-11 check digit is widely documented; an official source was not verified. Search via RNPC / Portal da Empresa certidão permanente.
- **VAT:** `PT` + 9 digits. Conditional.

```json
{"country":"PT","currency":"EUR","legalForms":[
{"id":"pt_associacao","local":"associação","en":"association","personality":true,"identifiers":["pt_nipc","pt_vat","pt_upublica","pt_ipss","pt_ongd"]},
{"id":"pt_assoc_sem_pj","local":"associação sem personalidade jurídica / comissão especial","en":"unincorporated association / special committee","personality":false,"identifiers":["pt_nipc"]},
{"id":"pt_fundacao","local":"fundação","en":"foundation","personality":true,"identifiers":["pt_nipc","pt_vat","pt_upublica","pt_ipss"]},
{"id":"pt_cooperativa","local":"cooperativa","en":"cooperative","personality":true,"identifiers":["pt_nipc","pt_vat"]}],
"identifiers":[
{"id":"pt_nipc","kind":"registration","local":"NIPC (Número de Identificação de Pessoa Coletiva)","en":"Legal person identification number","authority":"Registo Nacional de Pessoas Coletivas (RNPC), IRN","registerUrl":"https://www.irn.mj.pt","requirement":"mandatory","condition":"All entities; also tax ID (NIF)","format":"9 digits; first digit indicates type (5 = legal persons; 9 = irregular / provisional [?])","example":"501234567","regex":"^[5-9]\\d{8}$","checksum":"mod 11 widely documented; official source not verified","publicSearch":true,"api":null,"sources":["https://www.irn.mj.pt"],"verification":"K"},
{"id":"pt_vat","kind":"vat","local":"número de IVA","en":"VAT number","authority":"Autoridade Tributária e Aduaneira","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"PT + 9 digits","example":"PT501234567","regex":"^PT\\d{9}$","checksum":"as NIPC","publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"pt_ipss","kind":"charity","local":"registo IPSS","en":"Private social solidarity institution registration","authority":"Direção-Geral da Segurança Social","registerUrl":"https://www.seg-social.pt","requirement":"optional","condition":"Only IPSS","format":"register entry (number/folio) [?]","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.seg-social.pt"],"verification":"K?"},
{"id":"pt_ongd","kind":"other","local":"registo ONGD","en":"Development NGO registration","authority":"Camões, I.P.","registerUrl":"https://www.instituto-camoes.pt","requirement":"optional","condition":"Only development NGOs","format":"not verified","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.instituto-camoes.pt"],"verification":"K?"},
{"id":"pt_upublica","kind":"charity","local":"Estatuto de Utilidade Pública","en":"Public-utility status","authority":"Secretaria-Geral da Presidência do Conselho de Ministros","registerUrl":null,"requirement":"optional","condition":"Only bodies granted the status (Lei 36/2021)","format":"no standard number","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":[],"verification":"K"}],
"informalGroups":"An associação sem personalidade jurídica can obtain an NIPC and apply; otherwise apply via a host association.","notes":""}
```

---

### RO – Romania

#### Takeaway
Under OG 26/2000, *asociații* and *fundații* acquire personality on registration in the **Registry of associations and foundations** at the local court (*judecătorie*). They are also recorded in the **National Register of non-profit legal persons** (Ministry of Justice). The tax ID is the **CIF** issued by ANAF. Donors' sponsorship deductions depend on the ANAF **Registrul entităților/unităților de cult** listing.

#### Cited Findings
- **National register [S]:** the National Register of Non-Profit Legal Persons is kept by the Ministry of Justice, governed by OG 26/2000 art. 74 and Order 954/2000. ANAF points to just.ro/registrul-national-ong. [ANAF Ghid ONG 2024](https://static.anaf.ro/static/10/Anaf/AsistentaContribuabili_r/Ghid_ONG_2024%20.pdf); [OG 26/2000 text](https://static.anaf.ro/static/10/Brasov/Brasov/OG_26.pdf).
- **Certificate [S]:** after acquiring personality, the court issues a registration certificate. The registration number format was not found. [OG 26/2000](https://static.anaf.ro/static/10/Brasov/Brasov/OG_26.pdf).
- **Legal forms [K]:**
  - *asociație* (association).
  - *fundație* (foundation).
  - *federație* (federation).
  - *cult religios / unitate de cult* (religious denomination / unit).
  - Informal groups have no personality.
- **CIF [K]:** *cod de identificare fiscală*, 2–10 digits, assigned by ANAF to NGOs (companies get a CUI from ONRC). A check key (753217532) is widely published; an official source was not verified.
- **VAT [K]:** `RO` + 2–10 digits. Conditional.
- **Other [K]:** *Registrul entităților/unităților de cult pentru care se acordă deduceri fiscale* (ANAF), relevant for 20% sponsorship / 3.5% PIT redirection.

```json
{"country":"RO","currency":"RON","legalForms":[
{"id":"ro_asociatie","local":"asociație","en":"association","personality":true,"identifiers":["ro_reg_af","ro_reg_national","ro_cif","ro_vat","ro_reg_entitati"]},
{"id":"ro_fundatie","local":"fundație","en":"foundation","personality":true,"identifiers":["ro_reg_af","ro_reg_national","ro_cif","ro_vat","ro_reg_entitati"]},
{"id":"ro_federatie","local":"federație","en":"federation","personality":true,"identifiers":["ro_reg_af","ro_cif"]},
{"id":"ro_cult","local":"cult religios / unitate de cult","en":"religious denomination / unit","personality":true,"identifiers":["ro_cif","ro_reg_entitati"]},
{"id":"ro_informal","local":"grup informal / grup de inițiativă","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"ro_reg_af","kind":"registration","local":"număr de înscriere în Registrul asociațiilor și fundațiilor","en":"Associations and foundations register number (court)","authority":"Judecătoria (local court)","registerUrl":null,"requirement":"mandatory","condition":"All associations/foundations","format":"court-specific, not verified","example":null,"regex":null,"checksum":null,"publicSearch":false,"api":null,"sources":["https://static.anaf.ro/static/10/Brasov/Brasov/OG_26.pdf"],"verification":"S (existence) / K? (format)"},
{"id":"ro_reg_national","kind":"registration","local":"număr în Registrul național al persoanelor juridice fără scop patrimonial","en":"National register of non-profit legal persons number","authority":"Ministerul Justiției","registerUrl":"https://www.just.ro/registrul-national-ong/","requirement":"mandatory","condition":"All NGOs (entered from court data)","format":"not verified","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://static.anaf.ro/static/10/Anaf/AsistentaContribuabili_r/Ghid_ONG_2024%20.pdf"],"verification":"S"},
{"id":"ro_cif","kind":"tax","local":"CIF (cod de identificare fiscală)","en":"Fiscal identification code","authority":"ANAF","registerUrl":"https://www.anaf.ro","requirement":"mandatory","condition":"All NGOs","format":"2–10 digits","example":"12345678","regex":"^\\d{2,10}$","checksum":"key 753217532 widely published; official source not verified","publicSearch":true,"api":"ANAF public web service (VAT status) [K]","sources":["https://www.anaf.ro"],"verification":"K"},
{"id":"ro_vat","kind":"vat","local":"cod de înregistrare în scopuri de TVA","en":"VAT number","authority":"ANAF","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"RO + 2–10 digits","example":"RO12345678","regex":"^RO\\d{2,10}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"ro_reg_entitati","kind":"charity","local":"Registrul entităților/unităților de cult (deduceri fiscale)","en":"Register of entities eligible for donor tax deductions","authority":"ANAF","registerUrl":"https://www.anaf.ro","requirement":"optional","condition":"Bodies wanting sponsorship-deductible donations","format":"listed by CIF","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.anaf.ro"],"verification":"K"}],
"informalGroups":"No personality; apply via a host NGO (common for 'grupuri de inițiativă' in community-foundation programmes) or as individuals.","notes":""}
```

---

### SK – Slovakia

#### Takeaway
*Občianske združenie* (civic association) is registered by the **Ministry of Interior**, alongside *nadácia*, *neinvestičný fond* and *nezisková organizácia*. Each gets an 8-digit **IČO**. The **DIČ (10 digits) is a separate number**, and `SK` + 10 digits is the VAT ID. The Statistical Office **RPO** (register of legal persons) has a public API.

#### Cited Findings [K]
- **Legal forms:**
  - *občianske združenie* (civic association, Act 83/1990).
  - *nadácia* (foundation).
  - *neinvestičný fond* (non-investment fund).
  - *nezisková organizácia poskytujúca všeobecne prospešné služby* (n.o., non-profit organisation providing services of general interest).
  - *záujmové združenie právnických osôb* (interest association of legal persons).
  - *cirkev / náboženská spoločnosť* (church).
- **Registers:** Ministry of Interior register portal (https://ives.minv.sk/rmno) and RPO (Register právnických osôb, ŠÚ SR; https://rpo.statistics.sk). RPO public API at https://api.statistics.sk/rpo [K].
- **2% register:** register of recipients of the 2% income-tax assignment, kept by the Notárska komora.
- **2025 NGO law [?]:** a new law on non-governmental non-profit organisations was adopted in 2025. Its effects on registration and identifiers are unverified.
- **VAT:** `SK` + 10 digits. Conditional.

```json
{"country":"SK","currency":"EUR","legalForms":[
{"id":"sk_oz","local":"občianske združenie","en":"civic association","personality":true,"identifiers":["sk_ico","sk_dic","sk_vat","sk_2pct"]},
{"id":"sk_nadacia","local":"nadácia","en":"foundation","personality":true,"identifiers":["sk_ico","sk_dic","sk_vat","sk_2pct"]},
{"id":"sk_nf","local":"neinvestičný fond","en":"non-investment fund","personality":true,"identifiers":["sk_ico","sk_dic","sk_vat","sk_2pct"]},
{"id":"sk_no","local":"nezisková organizácia (n.o.)","en":"non-profit organisation providing services of general interest","personality":true,"identifiers":["sk_ico","sk_dic","sk_vat","sk_2pct"]},
{"id":"sk_church","local":"cirkev / náboženská spoločnosť","en":"church / religious society","personality":true,"identifiers":["sk_ico","sk_dic"]},
{"id":"sk_informal","local":"neformálna skupina","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"sk_ico","kind":"registration","local":"IČO (identifikačné číslo organizácie)","en":"Organisation identification number","authority":"Ministerstvo vnútra SR (registration); Štatistický úrad SR (RPO)","registerUrl":"https://rpo.statistics.sk","requirement":"mandatory","condition":"All registered NGOs","format":"8 digits","example":"12345678","regex":"^\\d{8}$","checksum":"no official public checksum verified","publicSearch":true,"api":"RPO API https://api.statistics.sk/rpo [K]","sources":["https://rpo.statistics.sk","https://ives.minv.sk/rmno"],"verification":"K"},
{"id":"sk_dic","kind":"tax","local":"DIČ (daňové identifikačné číslo)","en":"Tax identification number","authority":"Finančná správa SR","registerUrl":null,"requirement":"conditional","condition":"When registered with tax office (most NGOs); DIFFERENT from IČO","format":"10 digits","example":"2020123456","regex":"^\\d{10}$","checksum":"no official public checksum verified","publicSearch":true,"api":null,"sources":["https://www.financnasprava.sk"],"verification":"K"},
{"id":"sk_vat","kind":"vat","local":"IČ DPH","en":"VAT ID","authority":"Finančná správa SR","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only VAT payers","format":"SK + 10 digits","example":"SK2020123456","regex":"^SK\\d{10}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"sk_2pct","kind":"charity","local":"zoznam prijímateľov 2 % (3 %) podielu zaplatenej dane","en":"Register of recipients of income-tax assignment","authority":"Notárska komora SR","registerUrl":"https://www.notar.sk","requirement":"optional","condition":"Only bodies registered as recipients","format":"listed by IČO","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.notar.sk"],"verification":"K"}],
"informalGroups":"No personality; registering an občianske združenie is simple; otherwise apply via a host NGO.","notes":"Check effects of the 2025 NGO law [?]."}
```

---

### SI – Slovenia

#### Takeaway
*Društvo* (society/association) is registered by the administrative unit (*upravna enota*) and recorded in AJPES. *Ustanova* (foundation) and *zasebni zavod* (private institute) are also used. Each has a **matična številka** (registration number) and a separate 8-digit **davčna številka** (tax number). NGOs may also hold public-interest status, and AJPES keeps the NGO register under the 2018 NGO Act (ZNOrg).

#### Cited Findings [K]
- **Legal forms:**
  - *društvo* (society, Zakon o društvih).
  - *zveza društev* (federation).
  - *ustanova* (foundation).
  - *zasebni zavod* (private institute).
  - *verska skupnost* (religious community).
  - Status *v javnem interesu* (public interest; granted by ministries).
  - *evidenca nevladnih organizacij v javnem interesu* (AJPES, ZNOrg).
- **Matična številka:** 7 digits + 3-digit unit code (often shown as 10 digits ending `000`) [?].
- **Davčna številka:** 8 digits with a mod-11 check digit (widely documented; official source not verified).
- **AJPES:** public search ePRS at https://www.ajpes.si/prs/. Register of societies on AJPES [K].
- **VAT:** `SI` + 8 digits. Conditional.
- **Other:** list of recipients of the 1% PIT donation (FURS).

```json
{"country":"SI","currency":"EUR","legalForms":[
{"id":"si_drustvo","local":"društvo / zveza društev","en":"society / federation of societies","personality":true,"identifiers":["si_maticna","si_davcna","si_vat","si_nvo"]},
{"id":"si_ustanova","local":"ustanova","en":"foundation","personality":true,"identifiers":["si_maticna","si_davcna","si_vat","si_nvo"]},
{"id":"si_zavod","local":"zasebni zavod","en":"private institute","personality":true,"identifiers":["si_maticna","si_davcna","si_vat","si_nvo"]},
{"id":"si_verska","local":"verska skupnost","en":"religious community","personality":true,"identifiers":["si_davcna"]},
{"id":"si_informal","local":"neformalna skupina","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"si_maticna","kind":"registration","local":"matična številka","en":"Registration number","authority":"Upravna enota (društva) / AJPES (Poslovni register Slovenije)","registerUrl":"https://www.ajpes.si/prs/","requirement":"mandatory","condition":"All registered entities","format":"7 digits (+3-digit unit code, shown as 10 digits) [?]","example":"1234567000","regex":"^\\d{7}(\\d{3})?$","checksum":"no official public checksum verified","publicSearch":true,"api":null,"sources":["https://www.ajpes.si"],"verification":"K?"},
{"id":"si_davcna","kind":"tax","local":"davčna številka","en":"Tax number","authority":"Finančna uprava RS (FURS)","registerUrl":null,"requirement":"mandatory","condition":"All entities","format":"8 digits","example":"12345679","regex":"^\\d{8}$","checksum":"mod 11 widely documented; official source not verified","publicSearch":true,"api":null,"sources":["https://www.fu.gov.si"],"verification":"K"},
{"id":"si_vat","kind":"vat","local":"identifikacijska številka za DDV","en":"VAT ID","authority":"FURS","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"SI + 8 digits","example":"SI12345679","regex":"^SI\\d{8}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"si_nvo","kind":"charity","local":"status nevladne organizacije v javnem interesu / evidenca NVO","en":"Public-interest NGO status / NGO register","authority":"Responsible ministry; AJPES register (ZNOrg)","registerUrl":"https://www.ajpes.si","requirement":"optional","condition":"Only NGOs with status","format":"no separate number","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.ajpes.si"],"verification":"K"}],
"informalGroups":"No personality; apply via a društvo or as individuals.","notes":""}
```

---

### ES – Spain

#### Takeaway
*Asociaciones* (LO 1/2002) are registered in the **Registro Nacional de Asociaciones** (Ministry of the Interior) or in a regional register (*registro autonómico*). For associations, registration is for publicity; personality arises from the founding act, but members of unregistered associations are jointly liable. *Fundaciones* (Ley 50/2002) must register in the state or regional foundations register, and that registration is constitutive. The tax ID is the **NIF** (formerly CIF): `G` + 7 digits + control character for associations and foundations, `R` for religious bodies.

#### Cited Findings [K]
- **Legal forms:**
  - *asociación* (inscrita / no inscrita).
  - *fundación*.
  - *federación / confederación*.
  - *entidad religiosa* (Registro de Entidades Religiosas).
  - *cooperativa de iniciativa social*.
  - Statuses: *declaración de utilidad pública* (associations), *régimen fiscal Ley 49/2002*.
- **NIF:** the letter coding comes from Orden EHA/451/2008 (G = associations, foundations and others; R = religious congregations/institutions). The control-character algorithm is widely published; an official source was not verified.
- **Registration numbers:** state number e.g. "Grupo 1 / Sección 1 / Número Nacional 123456" [?]. Regional formats vary.
- **Registers:** Registro Nacional de Asociaciones search at https://sede.interior.gob.es [K]. Censo de entidades: AEAT census by NIF.
- **VAT:** `ES` + 9 characters (NIF). Conditional.

```json
{"country":"ES","currency":"EUR","legalForms":[
{"id":"es_asociacion","local":"asociación (inscrita)","en":"registered association","personality":true,"identifiers":["es_rna","es_reg_auton","es_nif","es_vat","es_up"]},
{"id":"es_asociacion_no_inscrita","local":"asociación no inscrita","en":"unregistered association","personality":true,"identifiers":["es_nif"]},
{"id":"es_fundacion","local":"fundación","en":"foundation","personality":true,"identifiers":["es_reg_fund","es_reg_auton","es_nif","es_vat"]},
{"id":"es_federacion","local":"federación / confederación de asociaciones","en":"federation","personality":true,"identifiers":["es_rna","es_reg_auton","es_nif"]},
{"id":"es_religiosa","local":"entidad religiosa","en":"religious entity","personality":true,"identifiers":["es_rer","es_nif"]}],
"identifiers":[
{"id":"es_rna","kind":"registration","local":"número de inscripción en el Registro Nacional de Asociaciones","en":"National Register of Associations number","authority":"Ministerio del Interior","registerUrl":"https://sede.interior.gob.es","requirement":"conditional","condition":"Associations of state-wide scope; others register regionally","format":"Grupo / Sección / Número Nacional [?]","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.interior.gob.es"],"verification":"K?"},
{"id":"es_reg_auton","kind":"registration","local":"número de registro autonómico de asociaciones / fundaciones","en":"Regional register number","authority":"Comunidad Autónoma","registerUrl":null,"requirement":"conditional","condition":"Entities acting mainly within one region","format":"varies by region","example":null,"regex":null,"checksum":null,"publicSearch":null,"api":null,"sources":[],"verification":"K"},
{"id":"es_reg_fund","kind":"registration","local":"número de registro de fundaciones (estatal)","en":"State register of foundations number","authority":"Ministerio competente – Registro de Fundaciones de competencia estatal","registerUrl":null,"requirement":"mandatory","condition":"Foundations (constitutive registration)","format":"not verified","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":[],"verification":"K?"},
{"id":"es_rer","kind":"registration","local":"número del Registro de Entidades Religiosas","en":"Register of Religious Entities number","authority":"Ministerio de la Presidencia, Justicia y Relaciones con las Cortes","registerUrl":null,"requirement":"mandatory","condition":"Religious entities","format":"not verified","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":[],"verification":"K?"},
{"id":"es_nif","kind":"tax","local":"NIF (antes CIF)","en":"Tax identification number","authority":"Agencia Estatal de Administración Tributaria (AEAT)","registerUrl":null,"requirement":"mandatory","condition":"All entities","format":"letter (G associations/foundations; R religious) + 7 digits + control digit/letter","example":"G12345678","regex":"^[A-HJNPQRSUVW]\\d{7}[0-9A-J]$","checksum":"control character widely published; official source not verified","publicSearch":false,"api":null,"sources":["https://sede.agenciatributaria.gob.es"],"verification":"K"},
{"id":"es_vat","kind":"vat","local":"NIF-IVA","en":"VAT number","authority":"AEAT","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if registered in ROI (intra-EU operator register)","format":"ES + NIF (9 characters)","example":"ESG12345678","regex":"^ES[A-Z0-9]\\d{7}[A-Z0-9]$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"es_up","kind":"charity","local":"declaración de utilidad pública","en":"Public-utility declaration","authority":"Ministerio del Interior","registerUrl":null,"requirement":"optional","condition":"Only declared associations","format":"no standard number","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":[],"verification":"K"}],
"informalGroups":"Unregistered associations exist (founders liable) and can obtain a NIF; informal groups otherwise apply via a host association.","notes":""}
```

---

### SE – Sweden

#### Takeaway
An *ideell förening* (non-profit association) is not registered under any general association act. An **organisationsnummer** from Skatteverket (form SKV 8400, free) is not legally required but is needed in practice for a bank account, grants and employees. *Stiftelser* register with the County Administrative Board, and *ekonomiska föreningar* with Bolagsverket. The VAT ID is `SE` + 10-digit number + `01`.

#### Cited Findings
- **Organisationsnummer [S]:** no legal requirement for an ideell förening to have an organisationsnummer, but in practice it is needed for bank accounts, grants, hiring staff and contacts with authorities.
  - Applied for on SKV 8400; Skatteverket sends a decision notice, and there is no charge.
  - Once the number is active, an annual tax return is generally required.
  - Deregistration is on SKV 2021.
  - Sources: [Skatteverket – starta en ideell förening](https://skatteverket.se/foreningar/driva/ideellforening/startaenideellforening.4.70ac421612e2a997f85800028338.html); [SKV 8400](https://www.skatteverket.se/4.39f16f103821c58f680007104.html); [Skatteverket – avregistrera](https://www.skatteverket.se/foreningar/avregistrera.4.70ac421612e2a997f85800030574.html).
- **Gåvomottagare [S]:** Skatteverket approves gift recipients (*godkänd gåvomottagare*) for donor tax reduction. [Skatteverket](https://skatteverket.se/foreningar/driva/ansokaomattbligavomottagare.4.8bcb26d16a5646a1488e95.html).
- **Legal forms [K]:**
  - *ideell förening* (legal personality when it has statutes, a board and a name, per case law).
  - *stiftelse* (foundation; registered with Länsstyrelsen if register obligation applies).
  - *ekonomisk förening* (Bolagsverket).
  - *registrerat trossamfund* (Kammarkollegiet).
  - *enkelt bolag* (simple partnership) for informal groups.
- **Number format [K]:** 10 digits `NNNNNN-NNNN`; ideell förening numbers start with `8`. The last digit is a Luhn check digit (described by Skatteverket; not verified this session).
- **Other [K]:** 90-konto (Svensk Insamlingskontroll).
- **VAT [K]:** `SE` + 10 digits + `01`. Conditional.

```json
{"country":"SE","currency":"SEK","legalForms":[
{"id":"se_ideell","local":"ideell förening","en":"non-profit association","personality":true,"identifiers":["se_orgnr","se_vat","se_gavomottagare"]},
{"id":"se_stiftelse","local":"stiftelse","en":"foundation","personality":true,"identifiers":["se_orgnr","se_vat"]},
{"id":"se_ekonomisk","local":"ekonomisk förening","en":"economic association (cooperative)","personality":true,"identifiers":["se_orgnr","se_vat"]},
{"id":"se_trossamfund","local":"registrerat trossamfund","en":"registered religious community","personality":true,"identifiers":["se_orgnr"]},
{"id":"se_informal","local":"enkelt bolag / informell grupp","en":"simple partnership / informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"se_orgnr","kind":"registration","local":"organisationsnummer","en":"Organisation number","authority":"Skatteverket (ideella föreningar); Bolagsverket (ekonomiska föreningar); Länsstyrelsen (stiftelser)","registerUrl":"https://www.skatteverket.se/4.39f16f103821c58f680007104.html","requirement":"conditional","condition":"Ideell förening: not legally required, but needed in practice for bank account, grants, employees; other forms: mandatory","format":"10 digits NNNNNN-NNNN; ideell förening typically starts with 8","example":"802012-3456","regex":"^\\d{6}-?\\d{4}$","checksum":"Luhn (mod 10) on 10 digits – described by Skatteverket [K, not verified this session]","publicSearch":false,"api":null,"sources":["https://skatteverket.se/foreningar/driva/ideellforening/startaenideellforening.4.70ac421612e2a997f85800028338.html"],"verification":"S (requirement) / K (format)"},
{"id":"se_vat","kind":"vat","local":"momsregistreringsnummer","en":"VAT number","authority":"Skatteverket","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"SE + 10 digits + 01","example":"SE802012345601","regex":"^SE\\d{10}01$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"se_gavomottagare","kind":"charity","local":"godkänd gåvomottagare","en":"Approved gift recipient","authority":"Skatteverket","registerUrl":"https://skatteverket.se/foreningar/driva/ansokaomattbligavomottagare.4.8bcb26d16a5646a1488e95.html","requirement":"optional","condition":"Only approved bodies","format":"no separate number","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://skatteverket.se/foreningar/driva/ansokaomattbligavomottagare.4.8bcb26d16a5646a1488e95.html"],"verification":"S"}],
"informalGroups":"Easy to formalise as an ideell förening (statutes + board, then SKV 8400); otherwise apply via a host förening or as individuals.","notes":""}
```
