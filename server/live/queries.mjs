/**
 * INTERPRETACJA OPISU PROJEKTU → ZAPYTANIA
 * Użytkownik nie musi znać nazwy programu: z opisu i profilu wyodrębniamy pojęcia (PL + odpowiedniki EN
 * dla programów międzynarodowych) i budujemy zapytania. Model AI (jeśli jest) może zaproponować dodatkowe
 * pojęcia, ale wynik jest zawsze widoczny i edytowalny przez użytkownika.
 */
const CONCEPTS = [
  { id: 'ochrona-dzieci', pl: 'ochrona dzieci przed krzywdzeniem', en: 'child protection', re: /krzywdzen|przemoc\p{L}* wobec dzieci|ochron\p{L}* dzieci|praw\p{L}* dziecka|child protection|child abuse|rights of the child/iu },
  { id: 'dzieci', pl: 'dzieci', en: 'children', re: /dzieci|dziecko|przedszkol|uczni|szkoł/i },
  { id: 'mlodziez', pl: 'młodzież', en: 'youth', re: /młodzież|nastolat|młodych|youth/i },
  { id: 'edukacja', pl: 'edukacja', en: 'education', re: /eduk|warsztat|nauk|szkoleni|umiejętnoś|zajęci/i },
  { id: 'wlaczenie', pl: 'włączenie społeczne', en: 'social inclusion', re: /włącz|wyklucz|integrac|niepełnospraw|ubóstw/i },
  { id: 'lokalne', pl: 'inicjatywy lokalne', en: 'local community', re: /lokaln|sąsiad|osiedl|społeczność|miejscowoś|wieś|gmin/i },
  { id: 'wolontariat', pl: 'wolontariat', en: 'volunteering', re: /wolontari/i },
  { id: 'srodowisko', pl: 'ochrona środowiska', en: 'environment climate', re: /środowisk|ekolog|klimat|zielon|recykl/i },
  { id: 'gospodarka-obiegu', pl: 'gospodarka o obiegu zamkniętym', en: 'circular economy', re: /napraw|obieg|recykl|ponowne|repair/i },
  { id: 'mobilnosc', pl: 'zrównoważona mobilność', en: 'sustainable mobility', re: /rower|mobilnoś|transport|bike/i },
  { id: 'kultura', pl: 'kultura', en: 'culture', re: /kultur|teatr|muzyk|sztuk|festiwal|dziedzictw/i },
  { id: 'sport', pl: 'sport i rekreacja', en: 'sport', re: /sport|ruch|rekreac|aktywność fizyczn/i },
  { id: 'seniorzy', pl: 'seniorzy', en: 'senior citizens', re: /senior|osób starszych|60\+/i },
  { id: 'zdrowie', pl: 'zdrowie', en: 'health', re: /zdrow|profilakty/i },
  { id: 'infrastruktura', pl: 'przestrzeń społeczna', en: 'community space', re: /kiosk|świetlic|przestrzeń|lokal|remont|adaptac/i },
  { id: 'obywatelskie', pl: 'aktywność obywatelska', en: 'civic participation', re: /obywatel|partycypac|demokrac|rzecznictw/i },
  { id: 'rozwoj-org', pl: 'rozwój organizacji', en: 'capacity building', re: /rozwój organizacji|wzmocnieni|instytucjonaln|nowej organizacji/i },
  { id: 'cyfrowe', pl: 'kompetencje cyfrowe', en: 'digital skills', re: /cyfrow|komputer|internet|AI|technolog/i },
]

const VOIV_EN = { 'dolnośląskie': 'Lower Silesia', 'mazowieckie': 'Masovia', 'małopolskie': 'Lesser Poland', 'łódzkie': 'Łódź region' }

export function interpret({ text = '', profile = {}, filters = {} }) {
  const corpus = `${text} ${profile.projectTitle ?? ''} ${profile.projectProblem ?? ''} ${profile.projectActivities ?? ''} ${profile.projectBeneficiaries ?? ''} ${profile.mission ?? ''} ${filters.topic ?? ''} ${filters.targetGroup ?? ''}`
  const concepts = CONCEPTS.filter((c) => c.re.test(corpus))
  const amount = filters.maxAmount ?? text.match(/(\d{1,3}(?:[\s.]\d{3})+|\d+)\s*(?:tys\.?\s*)?(zł|pln)/i)?.[0] ?? (profile.fundingNeeded ? `${profile.fundingNeeded} zł` : null)
  const informal = /grup\p{L}*\s+nieformaln|nie\s+mamy\s+(osobowości|rejestracji|stowarzyszenia)|niezarejestrowan|bez\s+(osobowości\s+prawnej|rejestracji)|sąsiad\p{L}*\s+bez/iu.test(text) || profile.orgType === 'grupa_nieformalna'
  const region = filters.voivodeship || profile.voivodeship || null
  const plKeys = concepts.slice(0, 4).map((c) => c.pl)
  const y = new Date().getFullYear()
  const specific = concepts.filter((c) => !['lokalne', 'edukacja'].includes(c.id)).map((c) => c.pl)
  // zapytania „gminne” tylko dla projektów lokalnych – organizacja ogólnopolska nie szuka mikrograntów osiedlowych
  const national = (/^\s*polska\b|ogólnopolsk|cały kraj|całej polsce/i.test(profile.projectLocation ?? '') || /ogólnopolsk|zasięg\p{L}* krajow/iu.test(text)) && !informal
  const city = national ? null : (filters.city || profile.city || '').trim() || null
  // od października szukamy także naborów na kolejny rok (wtedy ogłaszane są nabory na rok następny)
  const yy = new Date().getMonth() >= 9 ? `${y} ${y + 1}` : `${y}`
  // od najbardziej lokalnych (gmina, województwo) do ogólnokrajowych; osobno fundacje prywatne i firmowe
  const pl = [
    city ? `${city} inicjatywa lokalna ${yy} wniosek mieszkańcy` : null,
    city ? `${city} mikrogranty ${yy} ${informal ? 'grupy nieformalne' : 'organizacje pozarządowe'}` : null,
    region && !national ? `otwarty konkurs ofert ${yy} województwo ${region} ${plKeys[0] ?? ''}` : null,
    informal ? `Działaj Lokalnie ${yy} ${region ?? ''} grupy nieformalne` : `konkurs dotacje organizacje pozarządowe ${yy} ${plKeys.slice(0, 2).join(' ')}`,
    national ? `ogólnopolski otwarty konkurs ofert ${yy} ministerstwo ${specific[0] ?? plKeys[0] ?? ''}` : null,
    `nabór wniosków ${y} ${y + 1} konkurs grantowy ${plKeys.slice(0, 3).join(' ')}`,
    national ? `konkurs ofert ${yy} przeciwdziałanie przemocy wobec dzieci ochrona dzieci organizacje pozarządowe` : `mikrogranty inicjatywy lokalne ${yy} ${specific[0] ?? plKeys[0] ?? ''}`,
    `program grantowy fundacji ${yy} ${specific[0] ?? plKeys[0] ?? ''} ${informal ? 'grupy nieformalne' : 'organizacje pozarządowe'}`,
    concepts.some((c) => c.id === 'mobilnosc' || c.id === 'gospodarka-obiegu') ? `grant ${y} edukacja ekologiczna rowerowa naprawa dzieci` : `regulamin konkursu grantowego ${y} ${informal ? 'grupy nieformalne' : 'organizacje pozarządowe'} ${plKeys[0] ?? ''}`,
  ].filter(Boolean).map((q) => q.replace(/\s+/g, ' ').trim())
  const enKeys = concepts.slice(0, 4).map((c) => c.en)
  const en = enKeys.length ? [enKeys.slice(0, 3).join(' '), enKeys.slice(0, 2).join(' ') + ' civil society'] : ['civil society organisations']
  return {
    concepts: concepts.map((c) => ({ id: c.id, pl: c.pl, en: c.en })),
    informal, region, regionEn: region ? VOIV_EN[region] ?? region : null, amount,
    scope: filters.scope ?? 'wszystkie',
    queries: { pl, en },
  }
}
