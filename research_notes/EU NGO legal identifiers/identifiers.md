# EU NGO legal forms and official identifiers – data dictionary (27 member states)

Part 1 of 3. This file covers the method, legend, cross-cutting identifiers (VAT, EU PIC, Erasmus+ OID) and the countries **AT, BE, BG, HR, CY, CZ, DK, EE**.
- Part 2 (`identifiers_part2.md`): FI, FR, DE, GR, HU, IE, IT, LV, LT, LU
- Part 3 (`identifiers_part3.md`): MT, NL, PL, PT, RO, SK, SI, ES, SE

Verification date: 2 December 2026.

## Method, verification status and legend (read first)

### Takeaway
Only a small part of this dictionary could be confirmed in this session. Most entries are from the researcher's background knowledge and are flagged **[K]**. Treat every [K] item as a draft to be checked against the listed official source before it goes into production validation.

### Cited Findings
- **Tooling limits in this session.** `ec.europa.eu` (VIES FAQ, TIN-on-Europa) and `e-justice.europa.eu` could not be resolved from the session network ("host outside the session's allowed network domains"). Shell `curl` had no outbound access at all. **No page was fetched and read in full in this session.** Everything marked [S] was confirmed only from web-search result snippets of official or semi-official pages.
- Searches were run on 2 Dec 2026. Their results are cited inline.

### Legend used in every country block
- **[S]**: confirmed via web-search results this session. The page itself was not fetched, and the source URL is given.
- **[K]**: from background knowledge and NOT verified this session. The format and URL are believed correct but must be verified.
- **[?]**: uncertain or possibly outdated. Verify before use, and do not hard-validate.
- `regex`: suggested only as a lenient input mask. It is `null` where the format is not certain.
- `checksum`: filled only where an official public specification is known. Otherwise it reads "no official public checksum documented (or not verified)". Where an algorithm is widely published by third parties but no official source was verified, it is labelled as such and should **not** be enforced as a hard validation.

### Inferences (design recommendations for ImpactBridge)
- Make every identifier field **optional with soft validation** (show a warning, never block), except the primary registration ID of forms where registration is constitutive. Even there, allow "not yet registered / informal group" paths.
- The VAT field should be **conditional** in all 27 countries. Most small NGOs are not VAT-registered, either because their activity is not an economic activity or because they fall under the small-enterprise exemption. Ask "Is your organisation VAT-registered?" before showing the field. Validate it live via VIES only.
- Store identifiers as typed `{scheme, value}` pairs rather than fixed columns, because several countries (BE, CZ, DK, EE, FI, LV, NL, SE, HR, PT, ES) reuse one number across registration, tax and VAT.

### Gaps
- VIES and TIN-on-Europa pages could not be fetched. The VAT and TIN formats below are [K] and must be re-checked at https://ec.europa.eu/taxation_customs/vies/#/faq and https://ec.europa.eu/taxation_customs/tin/ once `ec.europa.eu` is allowed in the session network settings. The same applies to the e-Justice business-register pages, for which `e-justice.europa.eu` must be allowed.

---

## Cross-cutting identifiers (all countries)

### Takeaway
Every EU applicant to EU-managed programmes needs a **PIC** (9 digits). Erasmus+ and European Solidarity Corps decentralised actions use an **OID** (E + 8 digits). VAT numbers are country-prefixed and conditional.

### Cited Findings
- **EU PIC (Participant Identification Code)**: 9-digit code issued on registration in the EU Funding & Tenders Portal participant register. Format `^\d{9}$`, example `999999999`. Requirement: mandatory only for EU direct-management grants (Horizon Europe, CERV, Erasmus+ centralised, etc.). Source: https://ec.europa.eu/info/funding-tenders/opportunities/portal/ [K – host blocked this session].
- **Erasmus+ / ESC Organisation ID (OID)**: `E` + 8 digits, e.g. `E10123456`. Issued in the Erasmus+ and ESC Organisation Registration system and required for actions managed by National Agencies. It replaced the PIC for those actions from 2019. Regex `^E\d{8}$`. Source: https://webgate.ec.europa.eu/erasmus-esc/index/ [K].
- **VAT numbers (VIES)**: each member state prefix plus a national format, listed per country below. Greece uses the prefix **EL**, not GR. Source: https://ec.europa.eu/taxation_customs/vies/#/faq [K – page blocked this session]. VIES offers a live validation web service (SOAP and REST): https://ec.europa.eu/taxation_customs/vies/#/technical-information [K].
- **LEI** (20 characters, ISO 17442) is optional and rarely held by NGOs [K].

```json
{"country":"EU","currency":"EUR","legalForms":[],"identifiers":[
{"id":"eu_pic","kind":"other","local":"Participant Identification Code (PIC)","en":"EU Participant Identification Code","authority":"European Commission – Funding & Tenders Portal (REA Validation Services)","registerUrl":"https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/how-to-participate/participant-register","requirement":"conditional","condition":"Required for EU direct-management grant applications","format":"9 digits","example":"999999999","regex":"^\\d{9}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://ec.europa.eu/info/funding-tenders/opportunities/portal/"],"verification":"K"},
{"id":"eu_oid","kind":"other","local":"Organisation ID (OID)","en":"Erasmus+/ESC Organisation ID","authority":"European Commission / Erasmus+ National Agencies","registerUrl":"https://webgate.ec.europa.eu/erasmus-esc/index/","requirement":"conditional","condition":"Required for Erasmus+ and European Solidarity Corps actions managed by National Agencies","format":"E + 8 digits","example":"E10123456","regex":"^E\\d{8}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://webgate.ec.europa.eu/erasmus-esc/index/"],"verification":"K"}],
"informalGroups":"ESC Solidarity Projects can be submitted by informal groups of young people registered with an OID by one member acting on behalf of the group [K].","notes":"ec.europa.eu could not be fetched this session."}
```

---

## Country data dictionary – Part 1

### AT – Austria

#### Takeaway
The core NGO form is the **Verein**, identified by a 9-digit **ZVR-Zahl** from the central register of associations (ZVR, Ministry of the Interior). Privatstiftung and gGmbH appear in the Firmenbuch with an FN number. Charitable status for tax-deductible donations is shown by listing on the BMF list of donation-eligible bodies.

#### Cited Findings
- **Legal forms [K]:**
  - *Verein* (association, Vereinsgesetz 2002). It acquires legal personality on formation, once the Vereinsbehörde does not prohibit it within the statutory period. The authority is the Landespolizeidirektion or Bezirkshauptmannschaft.
  - *gemeinnützige Stiftung / Fonds* (foundation or fund under the Bundes-Stiftungs- und Fondsgesetz 2015 or Land laws), registered in the Stiftungs- und Fondsregister.
  - *Privatstiftung* (private foundation, Firmenbuch).
  - *gemeinnützige GmbH* (gGmbH, Firmenbuch).
  - Church and religious bodies (*Kirchen und Religionsgesellschaften*).
  - An informal group is a *Gesellschaft bürgerlichen Rechts (GesbR)*, which has no legal personality. There is no recognised "unregistered Verein": a Verein exists only through the Vereinsbehörde procedure.
- **ZVR-Zahl [K]:** 9 digits, assigned by the Vereinsbehörde and mandatory for every Verein. Free public extract via "Vereinsregisterauszug online" at https://citizen.bmi.gv.at/at.gv.bmi.fnsweb-p/zvn/public/Registerauszug. Associations must state it on letterheads. No official API; ZVR open data is not known.
- **Firmenbuchnummer (FN) [K]:** digits plus one lowercase check letter (e.g. `FN 123456a`). Courts: Landesgerichte / Handelsgericht Wien. Search via Justiz (paid extracts) at https://justizonline.gv.at. The check-letter algorithm is not officially publicly documented (not verified).
- **Tax [K]:** *Steuernummer* from the Finanzamt Österreich: 9 digits, displayed as `12 345/6789` (first 2 digits = tax office code).
- **VAT [K]:** `ATU` + 8 digits. Conditional; most Vereine are not VAT-registered.
- **Other [K]:**
  - BMF *Liste der begünstigten Spendenempfänger* (donation-eligible bodies, registration number such as `SO 1234` / `NV 1234` / `FW 1234`): https://service.bmf.gv.at/service/allg/spenden/
  - Austrian *Spendengütesiegel* (private quality seal).
  - Unternehmensregister number (*Kennziffer des Unternehmensregisters*, KUR) exists but is rarely asked.

#### Inferences
- For AT forms, ask for the ZVR (Verein) or FN (Stiftung/gGmbH), plus the Steuernummer, plus an optional BMF Spendenbegünstigung number.

#### Gaps
- No session verification of the ZVR search URL or the BMF list URL.
- The Stiftungs- und Fondsregister ID format is unknown.

```json
{"country":"AT","currency":"EUR","legalForms":[
{"id":"at_verein","local":"Verein","en":"association","personality":true,"identifiers":["at_zvr","at_stnr","at_uid","at_spenden"]},
{"id":"at_stiftung_bstfg","local":"gemeinnützige Stiftung / Fonds (BStFG oder Landesgesetz)","en":"public-benefit foundation / fund","personality":true,"identifiers":["at_stnr","at_spenden"]},
{"id":"at_privatstiftung","local":"Privatstiftung","en":"private foundation","personality":true,"identifiers":["at_fn","at_stnr","at_uid"]},
{"id":"at_ggmbh","local":"gemeinnützige GmbH","en":"non-profit limited company","personality":true,"identifiers":["at_fn","at_stnr","at_uid"]},
{"id":"at_gesbr","local":"Gesellschaft bürgerlichen Rechts / informelle Gruppe","en":"civil-law partnership / informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"at_zvr","kind":"registration","local":"ZVR-Zahl (Zentrales Vereinsregister)","en":"Central Register of Associations number","authority":"Vereinsbehörde (Landespolizeidirektion / Bezirkshauptmannschaft), BMI","registerUrl":"https://citizen.bmi.gv.at/at.gv.bmi.fnsweb-p/zvn/public/Registerauszug","requirement":"mandatory","condition":"All Vereine","format":"9 digits","example":"123456789","regex":"^\\d{9}$","checksum":"no official public checksum documented","publicSearch":true,"api":null,"sources":["https://citizen.bmi.gv.at/at.gv.bmi.fnsweb-p/zvn/public/Registerauszug"],"verification":"K"},
{"id":"at_fn","kind":"registration","local":"Firmenbuchnummer (FN)","en":"Companies register number","authority":"Landesgericht / Handelsgericht Wien (Firmenbuchgericht)","registerUrl":"https://justizonline.gv.at","requirement":"mandatory","condition":"Privatstiftung, GmbH","format":"digits + 1 lowercase check letter, written 'FN 123456a'","example":"FN 123456a","regex":"^(FN ?)?\\d{1,6}[a-z]$","checksum":"no official public checksum documented","publicSearch":true,"api":null,"sources":["https://justizonline.gv.at"],"verification":"K"},
{"id":"at_stnr","kind":"tax","local":"Steuernummer","en":"Tax number","authority":"Finanzamt Österreich (BMF)","registerUrl":null,"requirement":"conditional","condition":"Assigned when the organisation is registered with the tax office (e.g. employees, taxable activity, donation status)","format":"9 digits: 2-digit tax-office code + 7 digits, shown 12 345/6789","example":"12 345/6789","regex":"^\\d{2} ?\\d{3}/?\\d{4}$","checksum":"no official public checksum documented","publicSearch":false,"api":null,"sources":["https://www.bmf.gv.at"],"verification":"K"},
{"id":"at_uid","kind":"vat","local":"Umsatzsteuer-Identifikationsnummer (UID)","en":"VAT ID","authority":"Finanzamt Österreich","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered; most small Vereine are not","format":"ATU + 8 digits","example":"ATU12345678","regex":"^ATU\\d{8}$","checksum":"no official public checksum documented (not verified)","publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"at_spenden","kind":"charity","local":"Registrierungsnummer Liste begünstigter Spendenempfänger","en":"Donation-eligible body registration number","authority":"BMF","registerUrl":"https://service.bmf.gv.at/service/allg/spenden/","requirement":"optional","condition":"Only for bodies approved for tax-deductible donations","format":"prefix (e.g. SO, NV, FW, …) + digits [?]","example":"SO 1234","regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://service.bmf.gv.at/service/allg/spenden/"],"verification":"K?"}],
"informalGroups":"No legal personality (GesbR). Usually apply via a host Verein, or individuals apply as natural persons. Founding a Verein is cheap and quick (no registration fee).","notes":"All entries [K]; not verified in this session."}
```

---

### BE – Belgium

#### Takeaway
All Belgian legal persons, including ASBL/VZW, AISBL/IVZW and foundations, have a 10-digit **enterprise number** in the Crossroads Bank for Enterprises (BCE/KBO). The same number is the VAT number with the `BE` prefix. The de facto association (*association de fait / feitelijke vereniging*) has no legal personality.

#### Cited Findings
- **Legal forms [K]** (Code des sociétés et des associations / Wetboek van vennootschappen en verenigingen, 2019):
  - *ASBL / VZW* (association sans but lucratif / vereniging zonder winstoogmerk, non-profit association).
  - *AISBL / IVZW* (international non-profit association).
  - *fondation privée / private stichting* (private foundation).
  - *fondation d'utilité publique / stichting van openbaar nut* (public-benefit foundation).
  - *association de fait / feitelijke vereniging* (de facto association, no personality).
  - Recognised worship bodies.
- **Enterprise number [K]:** *numéro d'entreprise / ondernemingsnummer*, 10 digits beginning with 0 or 1, displayed `0123.456.789`. Mandatory for all ASBL and foundations through filing at the court registry (greffe/griffie); the BCE/KBO is kept by FPS Economy.
  - Public search: KBO Public Search https://kbopub.economie.fgov.be/kbopub/zoeknummerform.html.
  - Open data: "KBO Open Data" (free with registration): https://economie.fgov.be/en/themes/enterprises/crossroads-bank-enterprises/services-everyone/cbe-open-data [K].
  - Check: last 2 digits = 97 − (first 8 digits mod 97). This is widely published, but no official FPS source was verified this session, so treat it as unverified.
- **Tax [K]:** the enterprise number doubles as tax identifier.
- **VAT [K]:** `BE` + the 10-digit enterprise number. Conditional; most ASBL are exempt or not registered.
- **Other [K]:**
  - Approval (*agrément / erkenning*) to issue tax certificates for gifts (≥ €40) from SPF Finances.
  - Annual accounts filed with the Central Balance Sheet Office (NBB) for large and very large ASBL.
  - Moniteur belge / Belgisch Staatsblad annex publications.

#### Inferences
- One field (enterprise number) can serve the registration, tax and VAT roles. Store it digits-only.

#### Gaps
- Mod-97 not verified from an official page. The URL for the KBO open data page was not verified.

```json
{"country":"BE","currency":"EUR","legalForms":[
{"id":"be_asbl","local":"ASBL / VZW (association sans but lucratif / vereniging zonder winstoogmerk)","en":"non-profit association","personality":true,"identifiers":["be_kbo","be_vat","be_agrement"]},
{"id":"be_aisbl","local":"AISBL / IVZW","en":"international non-profit association","personality":true,"identifiers":["be_kbo","be_vat","be_agrement"]},
{"id":"be_fondation_privee","local":"fondation privée / private stichting","en":"private foundation","personality":true,"identifiers":["be_kbo","be_vat","be_agrement"]},
{"id":"be_fup","local":"fondation d'utilité publique / stichting van openbaar nut","en":"public-benefit foundation","personality":true,"identifiers":["be_kbo","be_vat","be_agrement"]},
{"id":"be_de_fait","local":"association de fait / feitelijke vereniging","en":"de facto (unincorporated) association","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"be_kbo","kind":"registration","local":"numéro d'entreprise (BCE) / ondernemingsnummer (KBO)","en":"Enterprise number (Crossroads Bank for Enterprises)","authority":"SPF Économie / FOD Economie (BCE/KBO); filing at court registry","registerUrl":"https://kbopub.economie.fgov.be/kbopub/zoeknummerform.html","requirement":"mandatory","condition":"All legal persons; also used as tax ID","format":"10 digits starting 0 or 1, shown 0123.456.789","example":"0123.456.749","regex":"^[01]\\d{3}\\.?\\d{3}\\.?\\d{3}$","checksum":"mod 97 on last two digits – widely published; official source not verified this session","publicSearch":true,"api":"KBO Open Data (bulk, free registration); KBO Web Services (paid) [K]","sources":["https://kbopub.economie.fgov.be/","https://economie.fgov.be/en/themes/enterprises/crossroads-bank-enterprises"],"verification":"K"},
{"id":"be_vat","kind":"vat","local":"numéro de TVA / btw-nummer","en":"VAT number","authority":"SPF Finances / FOD Financiën","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered; most ASBL are not","format":"BE + 10-digit enterprise number","example":"BE0123456749","regex":"^BE[01]\\d{9}$","checksum":"same as enterprise number","publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"be_agrement","kind":"charity","local":"agrément pour attestations fiscales / erkenning fiscale attesten","en":"Approval to issue tax certificates for gifts","authority":"SPF Finances / FOD Financiën","registerUrl":"https://finances.belgium.be","requirement":"optional","condition":"Only approved bodies; no separate number format verified","format":"no standard public number format found","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://finances.belgium.be"],"verification":"K?"}],
"informalGroups":"Association de fait / feitelijke vereniging has no legal personality; grants are typically paid to a named member (natural person) or via a host ASBL.","notes":"All entries [K]."}
```

---

### BG – Bulgaria

#### Takeaway
Associations (*сдружение*) and foundations (*фондация*) are non-profit legal entities (ЮЛНЦ). They are registered in the Registry Agency's register of non-profit legal entities and identified by the **ЕИК (UIC)**, 9 digits, which also serves as tax ID. Community centres (*читалище*) have their own register.

#### Cited Findings
- **Legal forms [K]** (ЗЮЛНЦ, Non-Profit Legal Entities Act):
  - *сдружение* (association).
  - *фондация* (foundation).
  - Either may be registered "for public benefit" (*в обществена полза*) or "private benefit" (*в частна полза*). Public-benefit entities are entered in the Central Register of public-benefit NPLE.
  - *читалище* (chitalishte, community cultural centre; Ministry of Culture register).
  - Religious institutions (registered with the Sofia City Court).
  - Informal groups: no legal personality (*дружество* under the Obligations and Contracts Act).
- **ЕИК / UIC [K]:** *Единен идентификационен код*. 9 digits; 13 digits for branches. Since 1 Jan 2018 NPLE are registered with the Registry Agency (*Агенция по вписванията*) in the *Регистър на юридическите лица с нестопанска цел*, replacing registration at district courts.
  - Public search: https://portal.registryagency.bg/.
  - Open data: the Registry Agency publishes data on the national open data portal https://data.egov.bg [K?].
- **Tax:** the ЕИК serves as tax identifier [K].
- **VAT [K]:** `BG` + 9 digits (legal entities; 10 for natural persons). Conditional.
- **Checksum:** a check-digit algorithm for BULSTAT/EIK is published by third parties; no official source was verified, so it is not enforced.

#### Gaps
- Open data / API availability not verified.

```json
{"country":"BG","currency":"EUR","legalForms":[
{"id":"bg_sdruzhenie","local":"сдружение с нестопанска цел","en":"non-profit association","personality":true,"identifiers":["bg_eik","bg_vat"]},
{"id":"bg_fondatsia","local":"фондация","en":"foundation","personality":true,"identifiers":["bg_eik","bg_vat"]},
{"id":"bg_chitalishte","local":"читалище","en":"community cultural centre (chitalishte)","personality":true,"identifiers":["bg_eik"]},
{"id":"bg_religious","local":"вероизповедание / религиозна институция","en":"religious denomination / institution","personality":true,"identifiers":["bg_eik"]},
{"id":"bg_informal","local":"неформална група / дружество по ЗЗД","en":"informal group / civil partnership","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"bg_eik","kind":"registration","local":"ЕИК (Единен идентификационен код)","en":"Unified Identification Code (UIC)","authority":"Агенция по вписванията (Registry Agency)","registerUrl":"https://portal.registryagency.bg/","requirement":"mandatory","condition":"All NPLE; also used as tax ID","format":"9 digits (13 for branches/units)","example":"123456789","regex":"^\\d{9}(\\d{4})?$","checksum":"no official public checksum verified (third-party algorithms exist)","publicSearch":true,"api":"open data on data.egov.bg [?]","sources":["https://portal.registryagency.bg/"],"verification":"K"},
{"id":"bg_vat","kind":"vat","local":"ИН по ДДС","en":"VAT ID","authority":"НАП (National Revenue Agency)","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"BG + 9 digits (legal entities) or 10 digits (natural persons)","example":"BG123456789","regex":"^BG\\d{9,10}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"No legal personality; usually apply via a registered NGO partner or as individuals.","notes":"Currency set to EUR: BG adopted the euro on 1 Jan 2026 [K – verify]."}
```

---

### HR – Croatia

#### Takeaway
*Udruga* (association) is entered in the **Registar udruga** and *zaklada* (foundation) in the **Registar zaklada**, both kept by the Ministry of Justice/Administration. All have an 11-digit **OIB** with an ISO 7064 MOD 11,10 check digit, which is defined in official regulation. The OIB doubles as tax ID and, with the HR prefix, as VAT ID. NGOs also appear in the Ministry of Finance **Registar neprofitnih organizacija (RNO)**.

#### Cited Findings
- **OIB [S]:** 11 digits (10 random digits + 1 check digit computed under ISO 7064 "Modul 11,10"), per the *Pravilnik o osobnom identifikacijskom broju* (NN 1/2009).
  - Assigned ex officio by the Ministry of Finance – Porezna uprava.
  - "HR" is prefixed for international data exchange.
  - Sources: [Pravilnik o OIB, NN 1/2009](https://narodne-novine.nn.hr/clanci/sluzbeni/2009_01_1_6.html); [Wikipedia summary](https://en.wikipedia.org/wiki/Personal_identification_number_(Croatia)).
- **Legal forms [K]:**
  - *udruga* (association, Zakon o udrugama NN 74/14).
  - *zaklada* (foundation, Zakon o zakladama NN 106/18).
  - *ustanova* (private institution, court register).
  - *vjerska zajednica* (religious community, Evidencija vjerskih zajednica).
  - Informal groups have no legal personality.
- **Registar udruga [K]:**
  - Public search: https://registri.uprava.hr/#!udruge.
  - Registration number (*registarski broj*) format: not verified [?].
  - Open data: data.gov.hr exports [?].
- **RNO [K]:** *Registar neprofitnih organizacija* (Ministarstvo financija). It has an RNO number, and entry is mandatory for NPOs under the Zakon o financijskom poslovanju i računovodstvu neprofitnih organizacija. Search: https://banovac.mfin.hr/rno/ [K?].
- **VAT [K]:** `HR` + OIB (11 digits). Conditional.

#### Gaps
- Registar udruga number format and RNO number format not verified.

```json
{"country":"HR","currency":"EUR","legalForms":[
{"id":"hr_udruga","local":"udruga","en":"association","personality":true,"identifiers":["hr_reg_udruga","hr_oib","hr_rno","hr_vat"]},
{"id":"hr_zaklada","local":"zaklada","en":"foundation","personality":true,"identifiers":["hr_reg_zaklada","hr_oib","hr_rno","hr_vat"]},
{"id":"hr_ustanova","local":"ustanova (privatna)","en":"private institution","personality":true,"identifiers":["hr_oib","hr_rno","hr_vat"]},
{"id":"hr_vjerska","local":"vjerska zajednica","en":"religious community","personality":true,"identifiers":["hr_oib"]},
{"id":"hr_informal","local":"neformalna skupina","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"hr_oib","kind":"tax","local":"OIB (osobni identifikacijski broj)","en":"Personal identification number (also for legal persons)","authority":"Ministarstvo financija – Porezna uprava","registerUrl":null,"requirement":"mandatory","condition":"Assigned to every legal person at first registration","format":"11 digits, last is check digit","example":"12345678903","regex":"^\\d{11}$","checksum":"ISO 7064 MOD 11,10 (Pravilnik o OIB, NN 1/2009)","publicSearch":false,"api":null,"sources":["https://narodne-novine.nn.hr/clanci/sluzbeni/2009_01_1_6.html"],"verification":"S"},
{"id":"hr_reg_udruga","kind":"registration","local":"registarski broj (Registar udruga)","en":"Register of associations number","authority":"Ministarstvo pravosuđa, uprave i digitalne transformacije / uredi državne uprave","registerUrl":"https://registri.uprava.hr/#!udruge","requirement":"mandatory","condition":"Registered udruga","format":"numeric, exact length not verified","example":null,"regex":null,"checksum":"no official public checksum documented","publicSearch":true,"api":null,"sources":["https://registri.uprava.hr/"],"verification":"K?"},
{"id":"hr_reg_zaklada","kind":"registration","local":"registarski broj (Registar zaklada)","en":"Register of foundations number","authority":"Ministarstvo pravosuđa, uprave i digitalne transformacije","registerUrl":"https://registri.uprava.hr/#!zaklade","requirement":"mandatory","condition":"Foundations","format":"not verified","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://registri.uprava.hr/"],"verification":"K?"},
{"id":"hr_rno","kind":"other","local":"RNO broj (Registar neprofitnih organizacija)","en":"Register of non-profit organisations number","authority":"Ministarstvo financija","registerUrl":"https://banovac.mfin.hr/rno/","requirement":"mandatory","condition":"Non-profit organisations keeping NPO accounting","format":"digits, length not verified","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://banovac.mfin.hr/rno/"],"verification":"K?"},
{"id":"hr_vat","kind":"vat","local":"PDV identifikacijski broj","en":"VAT ID","authority":"Porezna uprava","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"HR + OIB","example":"HR12345678903","regex":"^HR\\d{11}$","checksum":"ISO 7064 MOD 11,10 on the OIB part","publicSearch":true,"api":"VIES","sources":["https://narodne-novine.nn.hr/clanci/sluzbeni/2009_01_1_6.html"],"verification":"S/K"}],
"informalGroups":"No legal personality; usually partner with a registered udruga as lead applicant.","notes":"OIB checksum is the only officially specified algorithm in Part 1."}
```

---

### CY – Cyprus

#### Takeaway
Associations (*σωματείο*), foundations (*ίδρυμα*) and clubs (*όμιλος*) are registered in the Registry of Associations, Foundations and Clubs (Ministry of Interior) under Law 104(I)/2017. Companies limited by guarantee are registered with the Registrar of Companies (HE number). The tax ID (TIC) is separate from the registration number.

#### Cited Findings
- **Legal forms [K]:**
  - *σωματείο* (association).
  - *ίδρυμα* (foundation).
  - *όμιλος* (club).
  - Company limited by guarantee without share capital (*εταιρεία περιορισμένης ευθύνης με εγγύηση*, Registrar of Companies, number "ΗΕ" + digits).
  - Federations (*ομοσπονδία*).
  - Informal groups: no personality.
- **Registration number [K]:** Registry of Associations number (format not verified). The registry is kept by the Ministry of Interior, Registrar of Associations and Foundations, https://www.moi.gov.cy.
- **Companies [K]:** Department of Registrar of Companies and Intellectual Property: `HE` + up to 6 digits. Search: https://efiling.drcor.mcit.gov.cy/.
- **Tax [K]:** Tax Identification Code (TIC, *ΑΦΤ*), 8 digits + 1 letter, Tax Department.
- **VAT [K]:** `CY` + 8 digits + 1 letter. Conditional.

#### Gaps
- Association register number format, public search URL and any API not verified.

```json
{"country":"CY","currency":"EUR","legalForms":[
{"id":"cy_somateio","local":"σωματείο","en":"association","personality":true,"identifiers":["cy_assoc_reg","cy_tic","cy_vat"]},
{"id":"cy_idryma","local":"ίδρυμα","en":"foundation","personality":true,"identifiers":["cy_assoc_reg","cy_tic","cy_vat"]},
{"id":"cy_omilos","local":"όμιλος","en":"club","personality":true,"identifiers":["cy_assoc_reg","cy_tic"]},
{"id":"cy_clg","local":"εταιρεία περιορισμένης ευθύνης με εγγύηση","en":"company limited by guarantee","personality":true,"identifiers":["cy_he","cy_tic","cy_vat"]},
{"id":"cy_informal","local":"άτυπη ομάδα","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"cy_assoc_reg","kind":"registration","local":"Αριθμός Εγγραφής Μητρώου Σωματείων και Ιδρυμάτων","en":"Registry of Associations, Foundations and Clubs number","authority":"Ministry of Interior – Registrar of Associations and Foundations","registerUrl":"https://www.moi.gov.cy","requirement":"mandatory","condition":"Registered associations/foundations/clubs (Law 104(I)/2017)","format":"not verified","example":null,"regex":null,"checksum":null,"publicSearch":null,"api":null,"sources":["https://www.moi.gov.cy"],"verification":"K?"},
{"id":"cy_he","kind":"registration","local":"Αριθμός Εγγραφής Εταιρείας (ΗΕ)","en":"Company registration number","authority":"Department of Registrar of Companies and Intellectual Property","registerUrl":"https://efiling.drcor.mcit.gov.cy/","requirement":"mandatory","condition":"Companies limited by guarantee","format":"HE + digits","example":"HE123456","regex":"^(HE|ΗΕ)\\s?\\d{1,6}$","checksum":null,"publicSearch":true,"api":null,"sources":["https://efiling.drcor.mcit.gov.cy/"],"verification":"K"},
{"id":"cy_tic","kind":"tax","local":"Αριθμός Φορολογικής Ταυτότητας (ΑΦΤ / TIC)","en":"Tax Identification Code","authority":"Tax Department","registerUrl":null,"requirement":"conditional","condition":"When registered with Tax Department","format":"8 digits + 1 letter","example":"12345678X","regex":"^\\d{8}[A-Z]$","checksum":"no official public checksum documented","publicSearch":false,"api":null,"sources":["https://www.mof.gov.cy/mof/tax/taxdep.nsf"],"verification":"K"},
{"id":"cy_vat","kind":"vat","local":"Αριθμός Μητρώου ΦΠΑ","en":"VAT number","authority":"Tax Department","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"CY + 8 digits + 1 letter","example":"CY12345678X","regex":"^CY\\d{8}[A-Z]$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"No legal personality; apply via registered partner.","notes":"Weakly verified country."}
```

---

### CZ – Czech Republic

#### Takeaway
*Spolek*, *nadace*, *nadační fond*, *ústav* and (legacy) *o.p.s.* are entered in public registers kept by regional courts, searchable at **or.justice.cz**. Each has an 8-digit **IČO** with a check digit. The DIČ for legal persons is `CZ` + IČO. The ARES REST API (Ministry of Finance) provides free machine access.

#### Cited Findings
- **Legal forms [K]** (Civil Code 89/2012):
  - *spolek* (association) and *pobočný spolek* (branch association).
  - *nadace* (foundation).
  - *nadační fond* (endowment fund).
  - *ústav* (institute).
  - *obecně prospěšná společnost (o.p.s.)* (public-benefit company; no new ones since 2014).
  - *církevní právnická osoba* (church legal person; Ministry of Culture register).
  - Informal group = *společnost* (partnership, no personality).
- **Public registers [K]:** *spolkový / nadační / ústavů / o.p.s. rejstřík* kept by *krajské soudy* (regional courts).
  - File number (*spisová značka*) is a section letter plus number plus court, e.g. `L 12345 vedená u Městského soudu v Praze`. Letters: L spolek, N nadace, N/NF (nadační fond, [?]), U ústav, O o.p.s.
  - Search: https://or.justice.cz/ias/ui/rejstrik. Open data: https://dataor.justice.cz.
- **IČO [K]:** 8 digits from the basic register of persons (ROS). A check digit (weighted mod 11) is widely published; an official source was not verified this session.
- **ARES API [K]:** https://ares.gov.cz (REST, free).
- **DIČ [K]:** `CZ` + IČO for legal persons (tax). As a VAT number it applies only if VAT-registered.
- **VAT [K]:** `CZ` + 8 digits (legal persons). Conditional.

```json
{"country":"CZ","currency":"CZK","legalForms":[
{"id":"cz_spolek","local":"spolek / pobočný spolek","en":"association / branch association","personality":true,"identifiers":["cz_ico","cz_spisova","cz_dic","cz_vat"]},
{"id":"cz_nadace","local":"nadace","en":"foundation","personality":true,"identifiers":["cz_ico","cz_spisova","cz_dic","cz_vat"]},
{"id":"cz_nadacni_fond","local":"nadační fond","en":"endowment fund","personality":true,"identifiers":["cz_ico","cz_spisova","cz_dic","cz_vat"]},
{"id":"cz_ustav","local":"ústav","en":"institute","personality":true,"identifiers":["cz_ico","cz_spisova","cz_dic","cz_vat"]},
{"id":"cz_ops","local":"obecně prospěšná společnost (o.p.s.)","en":"public-benefit company (legacy)","personality":true,"identifiers":["cz_ico","cz_spisova","cz_dic","cz_vat"]},
{"id":"cz_church","local":"církevní právnická osoba","en":"church legal entity","personality":true,"identifiers":["cz_ico"]},
{"id":"cz_informal","local":"neformální skupina / společnost","en":"informal group / partnership","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"cz_ico","kind":"registration","local":"IČO (identifikační číslo osoby)","en":"Identification number of person","authority":"Assigned by the registering authority; kept in the basic register of persons (ROS)","registerUrl":"https://ares.gov.cz","requirement":"mandatory","condition":"All registered legal persons","format":"8 digits (leading zeros)","example":"25596641","regex":"^\\d{8}$","checksum":"weighted mod 11 – widely published; official source not verified this session","publicSearch":true,"api":"ARES REST API (https://ares.gov.cz) [K]","sources":["https://ares.gov.cz","https://or.justice.cz"],"verification":"K"},
{"id":"cz_spisova","kind":"registration","local":"spisová značka","en":"Register file number","authority":"Krajský soud (regional court)","registerUrl":"https://or.justice.cz/ias/ui/rejstrik","requirement":"mandatory","condition":"Registered legal persons","format":"section letter (L, N, U, O …) + number + court","example":"L 12345 vedená u Městského soudu v Praze","regex":null,"checksum":null,"publicSearch":true,"api":"dataor.justice.cz open data [K]","sources":["https://or.justice.cz"],"verification":"K"},
{"id":"cz_dic","kind":"tax","local":"DIČ (daňové identifikační číslo)","en":"Tax identification number","authority":"Finanční správa","registerUrl":null,"requirement":"conditional","condition":"When registered with tax office","format":"CZ + IČO for legal persons","example":"CZ25596641","regex":"^CZ\\d{8}$","checksum":"as IČO","publicSearch":true,"api":"ARES","sources":["https://www.financnisprava.cz"],"verification":"K"},
{"id":"cz_vat","kind":"vat","local":"DIČ plátce DPH","en":"VAT ID","authority":"Finanční správa","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only VAT payers","format":"CZ + 8 digits (legal persons); 9–10 for natural persons","example":"CZ25596641","regex":"^CZ\\d{8,10}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"}],
"informalGroups":"No personality; apply via a host spolek or as natural persons.","notes":"All [K]."}
```

---

### DK – Denmark

#### Takeaway
Danish associations (*foreninger*) need no registration under any general association act. They get a **CVR number** (8 digits) only when needed (employees, VAT, grants, NemKonto payments). Foundations are split into commercial (*erhvervsdrivende*) and non-commercial (*ikke-erhvervsdrivende*) funds. The CVR number doubles as tax ID, and `DK` + CVR is the VAT ID.

#### Cited Findings
- **Legal forms [K]:**
  - *forening* (association, frivillig forening; legal capacity recognised in practice when it has statutes and a board).
  - *ikke-erhvervsdrivende fond* (non-commercial foundation, Fondsmyndigheden / Civilstyrelsen).
  - *erhvervsdrivende fond* (commercial foundation, Erhvervsstyrelsen).
  - *selvejende institution* (self-governing institution).
  - Religious communities (*trossamfund*, approved by the Ministry of Ecclesiastical Affairs).
- **CVR-nummer [K]:**
  - 8 digits from the Central Business Register (CVR, Erhvervsstyrelsen).
  - For associations it is obtained voluntarily, or when required (e.g. to receive public grants into NemKonto).
  - Public search: https://datacvr.virk.dk.
  - API: "CVR system-to-system access" (Elasticsearch, free with registration from Erhvervsstyrelsen) [K].
  - A mod-11 check (weights 2,7,6,5,4,3,2,1) has historically been published. An official current source was not verified, so do not enforce it.
- **Tax [K]:** CVR doubles as tax ID (SE-nummer for sub-units).
- **VAT [K]:** `DK` + 8 digits. Conditional.
- **Other [K]:**
  - Approval under *ligningsloven § 8 A* (tax-deductible gifts), with a public list from Skattestyrelsen.
  - *Indsamlingsnævnet* fundraising permit.

```json
{"country":"DK","currency":"DKK","legalForms":[
{"id":"dk_forening","local":"forening (frivillig forening)","en":"voluntary association","personality":true,"identifiers":["dk_cvr","dk_vat","dk_8a"]},
{"id":"dk_ikke_erhv_fond","local":"ikke-erhvervsdrivende fond","en":"non-commercial foundation","personality":true,"identifiers":["dk_cvr","dk_vat","dk_8a"]},
{"id":"dk_erhv_fond","local":"erhvervsdrivende fond","en":"commercial foundation","personality":true,"identifiers":["dk_cvr","dk_vat"]},
{"id":"dk_selvejende","local":"selvejende institution","en":"self-governing institution","personality":true,"identifiers":["dk_cvr","dk_vat"]},
{"id":"dk_informal","local":"uformel gruppe","en":"informal group","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"dk_cvr","kind":"registration","local":"CVR-nummer","en":"Central Business Register number","authority":"Erhvervsstyrelsen (Danish Business Authority)","registerUrl":"https://datacvr.virk.dk","requirement":"conditional","condition":"Associations: only when needed (employees, VAT, public grants/NemKonto); commercial foundations: mandatory","format":"8 digits","example":"12345674","regex":"^\\d{8}$","checksum":"mod 11 historically published; official current source not verified","publicSearch":true,"api":"CVR system-to-system access (Elasticsearch), free registration [K]","sources":["https://datacvr.virk.dk"],"verification":"K"},
{"id":"dk_vat","kind":"vat","local":"momsnummer","en":"VAT number","authority":"Skattestyrelsen","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered","format":"DK + 8 digits (CVR)","example":"DK12345674","regex":"^DK\\d{8}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"dk_8a","kind":"charity","local":"godkendelse efter ligningslovens § 8 A","en":"Approval for tax-deductible gifts","authority":"Skattestyrelsen","registerUrl":"https://skat.dk","requirement":"optional","condition":"Approved bodies only; identified by CVR","format":"no separate number","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://skat.dk"],"verification":"K"}],
"informalGroups":"An informal forening with statutes and a board can obtain a CVR and apply in its own name; otherwise via a host organisation or individuals.","notes":"Tax ID = CVR."}
```

---

### EE – Estonia

#### Takeaway
*Mittetulundusühing (MTÜ)*, *sihtasutus (SA)* and religious associations are entered in the non-profit associations and foundations register, kept by the Tartu County Court registration department and searchable via the **e-Business Register**. The identifier is an 8-digit **registrikood**; NGO codes observed in the register start with 8. The registrikood serves as tax ID, but the **VAT number (KMKR) is a different 9-digit number**.

#### Cited Findings
- **Register [S]:** the Tartu County Court registration department keeps the commercial register and the register of non-profit associations and foundations. Search: https://ariregister.rik.ee. Sources: [e-Justice EE page (search snippet)](https://e-justice.europa.eu/topics/registers-business-insolvency-land/business-registers-eu-countries/ee_et).
- **Code prefix [S, observation only]:** MTÜ entries in the register carry 8-prefixed 8-digit codes (e.g. 80625808, 80391316). No official statement of the prefix rule was found. Sources: [ariregister 80625808](https://ariregister.rik.ee/eng/company/80625808), [80391316](https://ariregister.rik.ee/eng/company/80391316).
- **Legal forms [K]:**
  - *mittetulundusühing* (non-profit association).
  - *sihtasutus* (foundation).
  - *usuline ühendus* (religious association: church, congregation).
  - *seltsing* (civil-law partnership, no personality; the typical informal group).
- **Other identifiers [K]:**
  - KMKR number `EE` + 9 digits (Maksu- ja Tolliamet).
  - EMTA list of income-tax-privileged associations (*tulumaksusoodustusega ühingute nimekiri*).
- **Open data [K]:** e-Business Register open data / API (RIK).

#### Gaps
- Registrikood check-digit specification not verified.

```json
{"country":"EE","currency":"EUR","legalForms":[
{"id":"ee_mtu","local":"mittetulundusühing (MTÜ)","en":"non-profit association","personality":true,"identifiers":["ee_registrikood","ee_kmkr","ee_soodustus"]},
{"id":"ee_sa","local":"sihtasutus (SA)","en":"foundation","personality":true,"identifiers":["ee_registrikood","ee_kmkr","ee_soodustus"]},
{"id":"ee_usuline","local":"usuline ühendus (kirik, kogudus)","en":"religious association","personality":true,"identifiers":["ee_registrikood"]},
{"id":"ee_seltsing","local":"seltsing","en":"civil-law partnership (informal group)","personality":false,"identifiers":[]}],
"identifiers":[
{"id":"ee_registrikood","kind":"registration","local":"registrikood","en":"Registry code","authority":"Tartu Maakohtu registriosakond (Tartu County Court registration department) / RIK","registerUrl":"https://ariregister.rik.ee","requirement":"mandatory","condition":"All registered MTÜ/SA; also used as tax ID","format":"8 digits; NGOs observed with prefix 8 (not an officially stated rule)","example":"80625808","regex":"^\\d{8}$","checksum":"no official public checksum verified","publicSearch":true,"api":"e-Business Register open data / API (RIK) [K]","sources":["https://ariregister.rik.ee/eng/company/80625808","https://e-justice.europa.eu/topics/registers-business-insolvency-land/business-registers-eu-countries/ee_et"],"verification":"S (format via examples)"},
{"id":"ee_kmkr","kind":"vat","local":"käibemaksukohustuslase registreerimisnumber (KMKR)","en":"VAT registration number","authority":"Maksu- ja Tolliamet (EMTA)","registerUrl":"https://ec.europa.eu/taxation_customs/vies/","requirement":"conditional","condition":"Only if VAT-registered; DIFFERENT from registrikood","format":"EE + 9 digits","example":"EE100000000","regex":"^EE\\d{9}$","checksum":null,"publicSearch":true,"api":"VIES","sources":["https://ec.europa.eu/taxation_customs/vies/#/faq"],"verification":"K"},
{"id":"ee_soodustus","kind":"charity","local":"tulumaksusoodustusega ühingute nimekiri","en":"List of income-tax-privileged associations","authority":"EMTA","registerUrl":"https://www.emta.ee","requirement":"optional","condition":"Only listed bodies; identified by registrikood","format":"no separate number","example":null,"regex":null,"checksum":null,"publicSearch":true,"api":null,"sources":["https://www.emta.ee"],"verification":"K"}],
"informalGroups":"Seltsing has no personality; apply via an MTÜ or as individuals.","notes":"Do NOT hard-enforce the 8-prefix."}
```
