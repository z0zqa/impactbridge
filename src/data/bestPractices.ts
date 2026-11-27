import type { SectionId } from '@/types'

/**
 * BAZA DOBRYCH PRAKTYK
 * Wskazówki wyciągnięte z publicznych poradników dla wnioskodawców (parafrazy, nie cytaty).
 * To ogólne zasady pisania wniosków – szczegółowe wymogi KONKRETNEGO naboru zawsze określa
 * jego aktualny regulamin. Każda praktyka ma odnośnik do źródła i strony.
 */

export interface PracticeSource {
  id: 'proo' | 'nowefio' | 'zyrardow' | 'erasmus' | 'ustawa' | 'rozporzadzenie' | 'decyzja' | 'w-lgd' | 'w-interreg-ce' | 'w-interreg-cb' | 'w-dear' | 'w-tehnopol' | 'w-mikrodotacja' | 'instr-oferta' | 'instr-sprawozdanie' | 'instr-faktura'
  short: string
  title: string
  publisher: string
}

export const PRACTICE_SOURCES: Record<PracticeSource['id'], PracticeSource> = {
  proo: { id: 'proo', short: 'Podręcznik PROO 1a 2027', title: 'Podręcznik Wnioskodawcy – Rządowy Program Rozwoju Organizacji Obywatelskich, PROO 1a, edycja 2027', publisher: 'NIW-CRSO' },
  nowefio: { id: 'nowefio', short: 'Webinarium NOWEFIO 2027', title: 'NOWEFIO 2027 – webinarium informacyjne „Jak przygotować dobry wniosek i uniknąć najczęstszych błędów?”', publisher: 'NIW-CRSO' },
  zyrardow: { id: 'zyrardow', short: 'Poradnik finansowy (Żyrardów)', title: 'Praktyczny poradnik dla interesariuszy procesu rewitalizacji Miasta Żyrardowa – planowanie, finansowanie i realizacja przedsięwzięć', publisher: 'Miasto Żyrardów' },
  ustawa: { id: 'ustawa', short: 'Ustawa o pożytku publicznym', title: 'Ustawa o działalności pożytku publicznego i o wolontariacie – tekst jednolity Dz.U. 2019 poz. 688 (sprawdź aktualny stan prawny)', publisher: 'Sejm RP' },
  rozporzadzenie: { id: 'rozporzadzenie', short: 'Wzór oferty (rozporządzenie 2018)', title: 'Rozporządzenie Przewodniczącego Komitetu do spraw Pożytku Publicznego z 24.10.2018 w sprawie wzorów ofert, umów i sprawozdań (Dz.U. 2018 poz. 2057)', publisher: 'Przewodniczący Komitetu ds. Pożytku Publicznego' },
  decyzja: { id: 'decyzja', short: 'Uzasadnienia ocen NOWEFIO 2026', title: 'Decyzja nr 1 Dyrektora NIW-CRSO w sprawie dofinansowania projektów z listy rezerwowej NOWEFIO 2026 – zał. 2 „Szczegółowe uzasadnienie” (13 ocenionych ofert)', publisher: 'NIW-CRSO' },
  'w-lgd': { id: 'w-lgd', short: 'Wniosek LGD (PROW)', title: 'Wniosek o powierzenie grantu – LGD „Zielony Pierścień”, PROW 2014–2020 (wydruk próbny z przykładowymi danymi)', publisher: 'LGD „Zielony Pierścień”' },
  'w-interreg-ce': { id: 'w-interreg-ce', short: 'Wniosek Interreg CE', title: 'Interreg CENTRAL EUROPE 2021–2027 – formularz dofinansowanego projektu (adaptacja do zmian klimatu w miastach)', publisher: 'Interreg CENTRAL EUROPE' },
  'w-interreg-cb': { id: 'w-interreg-cb', short: 'Wniosek Interreg CB', title: 'Interreg Central Baltic – formularz dofinansowanego projektu (ochrona Bałtyku, mokradła)', publisher: 'Interreg Central Baltic' },
  'w-dear': { id: 'w-dear', short: 'Wniosek EU DEAR', title: 'Program DEAR Komisji Europejskiej – pełny wniosek dofinansowanego projektu z regrantingiem dla małych organizacji', publisher: 'Komisja Europejska' },
  'w-tehnopol': { id: 'w-tehnopol', short: 'Oferta programu (Estonia)', title: 'Oferta programu rozwoju firm AI 2025–2027 (Estonia, język estoński)', publisher: 'Tallinna Teaduspark Tehnopol' },
  'w-mikrodotacja': { id: 'w-mikrodotacja', short: 'Wniosek o mikrodotację (gmina)', title: 'Przykładowo wypełniony wniosek o mikrodotację 2024 – program „Małe granty” gminy realizowany przez lokalne stowarzyszenie', publisher: 'Operator programu gminnego' },
  'instr-oferta': { id: 'instr-oferta', short: 'Instrukcja wypełnienia oferty (gmina)', title: 'Instrukcja wypełnienia oferty realizacji zadania publicznego (wzór 2018) przygotowana przez gminę', publisher: 'Urząd gminy' },
  'instr-sprawozdanie': { id: 'instr-sprawozdanie', short: 'Instrukcja sprawozdania (gmina)', title: 'Instrukcje wypełniania sprawozdania i uproszczonego sprawozdania z realizacji zadania publicznego', publisher: 'Urząd gminy' },
  'instr-faktura': { id: 'instr-faktura', short: 'Przykładowy opis faktury (gmina)', title: 'Przykładowy opis faktury / rachunku do zadania publicznego finansowanego z dotacji gminy', publisher: 'Urząd gminy' },
  erasmus: { id: 'erasmus', short: 'Erasmus+ Programme Guide 2027', title: 'Erasmus+ Programme Guide 2027 – Small-scale Partnerships, award criteria', publisher: 'Komisja Europejska' },
}

export interface PracticeRef { source: PracticeSource['id']; pages: string }

/** Krótki cytat z uzasadnienia oceny eksperckiej – pokazuje, jak praktykę ocenia komisja. */
export interface Evidence { quote: string; tone: 'plus' | 'minus'; page: string }

/** Szkielet odpowiedzi odtworzony z dofinansowanego wniosku (bez nazw i danych osobowych). */
export interface Pattern { from: PracticeSource['id']; skeleton: string }

export interface BestPractice {
  id: string
  evidence?: Evidence[]
  pattern?: Pattern
  /** Sekcje wniosku, których dotyczy; 'general' = cały proces. */
  sections: (SectionId | 'general')[]
  title: string
  text: string
  refs: PracticeRef[]
  /** Czy aplikacja sprawdza tę praktykę automatycznie (heurystyka w lib/practices.ts). */
  automated: boolean
}

export const BEST_PRACTICES: BestPractice[] = [
  // ---------- Logika wniosku ----------
  {
    id: 'logic-order', sections: ['general'], automated: true,
    title: 'Najpierw logika, potem harmonogram i budżet',
    text: 'Pisz w kolejności: problem → działania → rezultaty. Harmonogram i budżet planuj dopiero na tej podstawie. Wniosek ma pokazywać logiczny związek między potrzebami, działaniami i efektami.',
    refs: [{ source: 'proo', pages: 's. 13–14' }],
  },
  {
    id: 'seven-questions', sections: ['general'], automated: false,
    title: 'Siedem pytań przed pisaniem',
    text: 'Jaki problem chcemy rozwiązać? Skąd wiemy, że istnieje? Co chcemy zmienić? Jakie działania do tego prowadzą? Jakie rezultaty osiągniemy? Jak sprawdzimy efekty? Jakich zasobów potrzebujemy?',
    refs: [{ source: 'proo', pages: 's. 13' }],
  },
  // ---------- Diagnoza ----------
  {
    id: 'diag-why-we-know', sections: ['problem'], automated: true,
    title: 'Wyjaśnij, skąd wiesz o problemie',
    text: 'Osoba oceniająca nie zna Waszej okolicy tak dobrze jak Wy. Nie wystarczy nazwać problemu – trzeba pokazać, na czym opiera się przekonanie, że on istnieje.',
    refs: [{ source: 'proo', pages: 's. 15' }],
  },
  {
    id: 'diag-three-sources', sections: ['problem'], automated: true,
    title: 'Łącz trzy rodzaje źródeł',
    text: 'Najmocniejsza diagnoza łączy: własne doświadczenie z codziennej działalności, dane z wiarygodnych źródeł (statystyki publiczne, raporty, lokalne strategie) oraz opinie odbiorców i interesariuszy (rozmowy, konsultacje, ankiety).',
    refs: [{ source: 'proo', pages: 's. 15' }],
    evidence: [{ quote: 'Diagnozę oparł o analizę własnych, wieloletnich i bardzo różnorodnych doświadczeń (…) przy uwzględnieniu głosów samych potencjalnych uczestników.', tone: 'plus', page: 's. 5' }],
  },
  {
    id: 'diag-participation', sections: ['problem', 'activities'], automated: true,
    title: 'Włącz odbiorców w planowanie',
    text: 'Projekty planowane razem z mieszkańcami (np. warsztaty, spotkania przy podwórku) lepiej odpowiadają na potrzeby, budują poczucie współodpowiedzialności i ułatwiają utrzymanie efektów.',
    refs: [{ source: 'zyrardow', pages: 's. 62–63' }],
  },
  // ---------- Cele ----------
  {
    id: 'obj-realistic', sections: ['objectives'], automated: true,
    title: 'Cele jasne, realistyczne i oparte na potrzebach',
    text: 'Cele powinny być jasno zdefiniowane, realistyczne i odpowiadać na potrzeby organizacji oraz jej grupy docelowej opisane w diagnozie.',
    refs: [{ source: 'erasmus', pages: 's. 249' }, { source: 'proo', pages: 's. 14' }],
  },
  // ---------- Grupa docelowa ----------
  {
    id: 'target-inclusive', sections: ['target'], automated: true,
    title: 'Zaplanuj dostępność i włączanie',
    text: 'Działania powinny być dostępne i otwarte także dla osób z mniejszymi szansami. Napisz, jak zapewnicie dostępność (np. bezpłatny udział, godziny, miejsce, sposób rekrutacji).',
    refs: [{ source: 'erasmus', pages: 's. 249' }],
  },
  // ---------- Działania ----------
  {
    id: 'act-linked', sections: ['activities'], automated: true,
    title: 'Każde działanie odnieś do problemu i uzasadnij',
    text: 'Wymień działania w logicznym porządku. Przy każdym wskaż, na jaką potrzebę z diagnozy odpowiada i dlaczego jest potrzebne.',
    refs: [{ source: 'proo', pages: 's. 16' }],
  },
  {
    id: 'act-method-owner', sections: ['activities'], automated: true,
    title: 'Opisz metodę i osobę odpowiedzialną',
    text: 'Dla działań wskaż metody realizacji, kto nimi zarządza i jak będą wdrażane. Działanie może składać się z kilku zadań prowadzących do konkretnych produktów.',
    refs: [{ source: 'proo', pages: 's. 16–17' }],
  },
  {
    id: 'act-phases', sections: ['activities', 'timeline'], automated: true,
    title: 'Fazy: przygotowanie, realizacja, dzielenie się rezultatami',
    text: 'Dobry plan pracy obejmuje etap przygotowania, właściwą realizację oraz podsumowanie i upowszechnienie rezultatów.',
    refs: [{ source: 'erasmus', pages: 's. 249' }],
  },
  {
    id: 'time-realistic', sections: ['timeline'], automated: false,
    title: 'Realny czas na każde działanie',
    text: 'Wszystkie działania muszą zmieścić się w okresie realizacji. Czas na każde działanie nie powinien być ani za krótki, ani sztucznie wydłużony. Podziel projekt na mniejsze zadania i ustal ich kolejność – czas całego projektu zwykle nie jest prostą sumą zadań.',
    refs: [{ source: 'proo', pages: 's. 16' }, { source: 'zyrardow', pages: 's. 72' }],
  },
  // ---------- Rezultaty i wskaźniki ----------
  {
    id: 'res-three-levels', sections: ['results'], automated: true,
    title: 'Efekty bezpośrednie, zmiana społeczna i dalsze wykorzystanie',
    text: 'Opisz bezpośrednie efekty działań, zmianę społeczną, którą chcecie osiągnąć, oraz to, jak wykorzystacie rezultaty po projekcie.',
    refs: [{ source: 'proo', pages: 's. 17' }, { source: 'rozporzadzenie', pages: 'zał. 1, pole III.5' }],
  },
  {
    id: 'ind-per-activity', sections: ['indicators'], automated: true,
    title: 'Co najmniej jeden wskaźnik na każde działanie',
    text: 'Każde działanie powinno prowadzić do co najmniej jednego rezultatu, a więc mieć przynajmniej jeden wskaźnik.',
    refs: [{ source: 'proo', pages: 's. 17' }],
  },
  {
    id: 'ind-baseline', sections: ['indicators'], automated: true,
    title: 'Wartość bazowa, docelowa i źródło danych',
    text: 'Dla każdego wskaźnika podaj wartość bazową (stan przed projektem), wartość docelową, sposób pomiaru oraz dokument, który potwierdzi osiągnięcie (np. lista obecności, faktura, certyfikat).',
    refs: [{ source: 'proo', pages: 's. 17–18' }],
  },
  {
    id: 'ind-qualitative', sections: ['indicators', 'results'], automated: true,
    title: 'Zaplanuj przynajmniej jeden rezultat jakościowy',
    text: 'Obok liczb (osoby, godziny, spotkania) dodaj rezultat pokazujący zmianę – np. wzrost wiedzy lub umiejętności mierzony testem lub ankietą przed i po zajęciach.',
    refs: [{ source: 'proo', pages: 's. 19' }],
    evidence: [{ quote: 'W projekcie zaplanowano wskaźniki ilościowe, jednak nie przewidziano wskaźników jakościowych obrazujących zmianę społeczną.', tone: 'minus', page: 's. 11' }],
  },
  {
    id: 'ind-no-100', sections: ['indicators', 'results'], automated: true,
    title: 'Nie zakładaj 100% – szacuj ostrożnie',
    text: 'Zakładanie, że 100% uczestników osiągnie efekt, zwykle kończy się niedoszacowaniem ryzyka (rezygnacje, różny poziom wyjściowy). Wskaźniki są zobowiązaniem w umowie – szacuj je ostrożnie.',
    refs: [{ source: 'proo', pages: 's. 18–19' }, { source: 'zyrardow', pages: 's. 75' }],
  },
  // ---------- Trwałość i upowszechnianie ----------
  {
    id: 'sus-integrate', sections: ['sustainability'], automated: true,
    title: 'Konkretne kroki włączenia rezultatów w codzienną działalność',
    text: 'Pokaż, jak rezultaty projektu staną się częścią regularnej działalności po zakończeniu finansowania.',
    refs: [{ source: 'erasmus', pages: 's. 250' }, { source: 'proo', pages: 's. 17' }],
    evidence: [{ quote: 'Oferent wskazał, że po zakończeniu finansowania sekcja dziewcząt, trzy grupy chłopców (…) pozostaną częścią stałej oferty klubu.', tone: 'plus', page: 's. 11' }],
  },
  {
    id: 'sus-evaluate-share', sections: ['sustainability'], automated: true,
    title: 'Ewaluacja i upowszechnianie rezultatów',
    text: 'Zaplanuj sposób oceny efektów projektu oraz sposób dzielenia się rezultatami z innymi i z opinią publiczną.',
    refs: [{ source: 'erasmus', pages: 's. 250' }],
  },
  {
    id: 'sus-promotion', sections: ['sustainability'], automated: true,
    title: 'Informuj o źródle finansowania',
    text: 'Grantodawcy zwykle wymagają opisu działań promocyjnych i oznaczania materiałów informacją o źródle finansowania. Opisz to już we wniosku – wymóg wraca potem w umowie.',
    refs: [{ source: 'proo', pages: 's. 20' }, { source: 'zyrardow', pages: 's. 76' }],
  },
  // ---------- Zespół i zarządzanie ----------
  {
    id: 'team-roles-not-names', sections: ['team'], automated: true,
    title: 'Role i kwalifikacje zamiast nazwisk',
    text: 'Nie trzeba podawać imion i nazwisk. Opisz stanowisko i doświadczenie osoby; jeśli nie wiesz jeszcze, kto pełni daną funkcję, opisz wymagania wobec tej osoby.',
    refs: [{ source: 'proo', pages: 's. 21' }],
  },
  {
    id: 'team-first-project', sections: ['team'], automated: true,
    title: 'Pierwszy projekt? Pokaż doświadczenie, które się przyda',
    text: 'Jeśli to Wasz pierwszy taki projekt, opisz te elementy wcześniejszej aktywności, które pomogą w realizacji (np. zorganizowane wydarzenia, regularne działania wolontariackie).',
    refs: [{ source: 'proo', pages: 's. 21' }],
    evidence: [{ quote: 'Stowarzyszenie zostało zarejestrowane w KRS w 2015, ale jego członkinie działały wcześniej w różnych grupach lokalnych.', tone: 'plus', page: 's. 7' }, { quote: 'Pomimo tego, że Oferent jest organizacją posiadającą relatywnie niewielki staż (…) zasoby kadrowe, a także uzyskane dotychczas doświadczenie wskazują, że organizacja ta posiada duży potencjał.', tone: 'plus', page: 's. 9' }],
  },
  {
    id: 'team-five-resources', sections: ['team'], automated: true,
    title: 'Pięć rodzajów zasobów',
    text: 'Odnieś się do zasobów: materialnych (lokal, sprzęt), ludzkich (członkowie, wolontariusze), finansowych, wiedzy i doświadczenia oraz współpracy z innymi podmiotami.',
    refs: [{ source: 'proo', pages: 's. 22' }],
  },
  {
    id: 'team-management', sections: ['team', 'risks'], automated: true,
    title: 'Kto decyduje i jak monitorujecie postępy',
    text: 'Opisz, kto zarządza projektem i finansami, jak podejmowane są decyzje oraz jak będziecie monitorować postęp działań, wskaźników i budżetu.',
    refs: [{ source: 'proo', pages: 's. 22' }],
  },
  // ---------- Ryzyka ----------
  {
    id: 'risk-three-steps', sections: ['risks'], automated: true,
    title: 'Ryzyko: identyfikacja, prawdopodobieństwo, plan',
    text: 'Dla każdego ryzyka: nazwij je, oszacuj prawdopodobieństwo, opisz jak mu zapobiegacie oraz jak zareagujecie, jeśli jednak wystąpi.',
    refs: [{ source: 'proo', pages: 's. 22–23' }],
    evidence: [{ quote: 'Oferent wskazał możliwe ryzyka wraz z określeniem prawdopodobieństwa jego wystąpienia, skutkami oraz możliwymi sposobami przeciwdziałania.', tone: 'plus', page: 's. 13' }, { quote: 'Na szczególne podkreślenie zasługuje fakt, że przy każdym działaniu opisano potencjalne ryzyka oraz sposoby ich minimalizowania.', tone: 'plus', page: 's. 12' }],
  },
  // ---------- Budżet ----------
  {
    id: 'bud-linked', sections: ['budget'], automated: true,
    title: 'Każdy wydatek przypisany do działania i uzasadniony',
    text: 'Wszystkie wydatki muszą być niezbędne i wynikać bezpośrednio z zaplanowanych działań. Każdy koszt należy uzasadnić; opis nie może być ani zbyt ogólny, ani przesadnie szczegółowy.',
    refs: [{ source: 'proo', pages: 's. 25–26' }, { source: 'nowefio', pages: 'slajd „Ocena merytoryczna”' }],
    evidence: [{ quote: 'Wydatki zostały zaplanowane w sposób umiarkowany i nie są zawyżone (…). Budżet nie zawiera nadmiernej liczby pozycji w stosunku do zaplanowanych działań.', tone: 'plus', page: 's. 3' }],
  },
  {
    id: 'bud-market-rates', sections: ['budget'], automated: true,
    title: 'Stawki rynkowe potwierdzone rozeznaniem cen',
    text: 'Stawki powinny odpowiadać cenom rynkowym w regionie. Najlepiej oprzeć je na rozeznaniu cenowym (np. kilka ofert lub cenników).',
    refs: [{ source: 'proo', pages: 's. 26' }, { source: 'nowefio', pages: 'slajd „Ocena merytoryczna”' }],
  },
  {
    id: 'bud-inkind', sections: ['budget'], automated: true,
    title: 'Wyceń i udokumentuj wkład niefinansowy',
    text: 'Pracę wolontariuszy dokumentuje się porozumieniem – przy świadczeniach dłuższych niż 30 dni ustawa wymaga formy pisemnej, a przy krótszych korzystający musi zapewnić ubezpieczenie NNW. Niektóre programy (np. PROO) wymagają pisemnego porozumienia z każdym wolontariuszem. Wkład rzeczowy wycenia się według cen rynkowych, np. kosztu wynajmu podobnego sprzętu.',
    refs: [{ source: 'ustawa', pages: 'art. 44 ust. 4, art. 46 ust. 3' }, { source: 'proo', pages: 's. 25' }],
  },
  {
    id: 'bud-capital', sections: ['budget'], automated: true,
    title: 'Sprawdź wydatki majątkowe i remonty',
    text: 'Remonty, modernizacje i zakupy sprzętu powyżej 10 000 zł za sztukę to często wydatki majątkowe – w części programów są niekwalifikowane, w innych wymagają wkładu własnego. Sprawdź regulamin przed wpisaniem ich do budżetu.',
    refs: [{ source: 'nowefio', pages: 'slajd „Wydatki majątkowe”' }, { source: 'proo', pages: 's. 26' }],
  },
  {
    id: 'bud-ineligible-source', sections: ['budget'], automated: true,
    title: 'Wskaż źródło kosztów niekwalifikowanych',
    text: 'Koszty niezbędne, ale niekwalifikowane w danym naborze, trzeba pokryć z innych źródeł – zaplanuj montaż finansowy dla całego projektu.',
    refs: [{ source: 'zyrardow', pages: 's. 66–67, 69' }],
  },
  {
    id: 'bud-estimate', sections: ['budget'], automated: false,
    title: 'Szacuj rzetelnie – budżetu nie zwiększysz po złożeniu',
    text: 'Po złożeniu wniosku budżetu zwykle nie da się zwiększyć. Wydatki ponad plan pokryjecie sami, a niewykorzystane środki nie zostaną wypłacone. Uwzględnij realne ceny i ich możliwy wzrost.',
    refs: [{ source: 'zyrardow', pages: 's. 69, 72' }],
  },
  {
    id: 'bud-vat', sections: ['budget'], automated: false,
    title: 'VAT: brutto czy netto',
    text: 'Jeśli nie możecie odzyskać VAT, koszty podaje się w kwotach brutto (VAT jest wtedy kosztem kwalifikowalnym). Informacji o VAT zwykle nie można zmienić po podpisaniu umowy.',
    refs: [{ source: 'proo', pages: 's. 30–31' }],
  },
  {
    id: 'bud-no-double', sections: ['budget'], automated: false,
    title: 'Bez podwójnego finansowania',
    text: 'Ten sam wydatek nie może być sfinansowany z dwóch źródeł. Dotacja pokrywa tylko to, czego nie sfinansowano inaczej.',
    refs: [{ source: 'proo', pages: 's. 26' }],
  },
  // ---------- Proces ----------
  {
    id: 'proc-current-rules', sections: ['general'], automated: false,
    title: 'Pracuj na aktualnym regulaminie',
    text: 'Zawsze korzystaj z dokumentacji bieżącego naboru – zasady potrafią się zmieniać między edycjami tego samego programu.',
    refs: [{ source: 'zyrardow', pages: 's. 73' }],
  },
  {
    id: 'proc-instructions', sections: ['general'], automated: false,
    title: 'Odpowiadaj na wszystkie pytania z instrukcji',
    text: 'Instrukcje często wprost wskazują, na jakie pytania odpowiedzieć w danym polu. Niepełna odpowiedź obniża szanse, a poprawka w ramach uzupełnień bywa możliwa tylko raz.',
    refs: [{ source: 'zyrardow', pages: 's. 74' }],
  },
  {
    id: 'proc-responsibility', sections: ['general'], automated: false,
    title: 'Za treść wniosku odpowiada wnioskodawca',
    text: 'Nawet jeśli wniosek pomaga przygotować ktoś z zewnątrz (lub asystent AI), to wnioskodawca odpowiada za każdy zapis i musi go zweryfikować.',
    refs: [{ source: 'zyrardow', pages: 's. 74' }],
  },
  {
    id: 'proc-ask', sections: ['general'], automated: false,
    title: 'W razie wątpliwości – pytaj',
    text: 'Niejasne zapisy wyjaśniaj z instytucją przed złożeniem wniosku (infolinie, konsultacje, sesje pytań i odpowiedzi).',
    refs: [{ source: 'zyrardow', pages: 's. 75' }, { source: 'nowefio', pages: 'slajd „Konsultacje”' }],
  },
  {
    id: 'proc-completeness', sections: ['general'], automated: false,
    title: 'Sprawdź kompletność przed wysłaniem',
    text: 'Przed złożeniem sprawdź kompletność wniosku i załączników. Uważnie zaznaczaj oświadczenia – unikaj pomyłek przy pytaniach z zaprzeczeniem.',
    refs: [{ source: 'nowefio', pages: 'slajd „Najważniejsze terminy”' }, { source: 'proo', pages: 's. 30' }],
  },
  // ---------- Prawo (ustawa o pożytku publicznym, wzór oferty) ----------
  {
    id: 'law-complementarity', sections: ['problem'], automated: true,
    title: 'Pokaż komplementarność z innymi działaniami',
    text: 'Wzór oferty prosi w syntetycznym opisie o miejsce realizacji, grupę docelową, sposób rozwiązania jej problemów oraz komplementarność z innymi działaniami Waszymi lub innych podmiotów w okolicy.',
    refs: [{ source: 'rozporzadzenie', pages: 'zał. 1, pole III.3' }],
  },
  {
    id: 'law-evaluation', sections: ['general'], automated: false,
    title: 'Wiedz, co ocenia urząd',
    text: 'Przy ofertach w trybie ustawy organ ocenia m.in. możliwość realizacji, kalkulację kosztów względem zakresu, jakość i kwalifikacje osób oraz uwzględnia wkład rzeczowy i osobowy – w tym pracę wolontariuszy i społeczną pracę członków.',
    refs: [{ source: 'ustawa', pages: 'art. 15 ust. 1' }],
  },
  {
    id: 'law-not-applicable', sections: ['general'], automated: false,
    title: '„Nie dotyczy” zamiast pustego pola',
    text: 'W polach wzoru oferty, które Was nie dotyczą, wpisz „nie dotyczy” lub przekreśl pole – puste pole może zostać uznane za brak.',
    refs: [{ source: 'rozporzadzenie', pages: 'zał. 1, pouczenie' }],
  },
  {
    id: 'law-informal-paths', sections: ['general'], automated: false,
    title: 'Grupa nieformalna a prawo',
    text: 'Grupa nieformalna nie jest organizacją pozarządową w rozumieniu ustawy, dlatego wiele konkursów wymaga partnera. Mieszkańcy mogą jednak bezpośrednio złożyć do gminy wniosek o inicjatywę lokalną.',
    refs: [{ source: 'ustawa', pages: 'art. 3 ust. 2, art. 19b' }],
  },
  // ---------- Wnioski z uzasadnień ocen eksperckich (NOWEFIO 2026) ----------
  {
    id: 'ev-diag-data', sections: ['problem'], automated: true,
    title: 'Podaj konkretne dane, nie tylko opis',
    text: 'Eksperci odejmowali punkty za diagnozę bez żadnych danych – np. liczby mieszkańców, organizacji, wyników badań czy ewaluacji wcześniejszych działań. Dane pozwalają ocenić, czy skala projektu jest adekwatna. Podawaj tylko dane, które możesz wskazać źródłem.',
    refs: [{ source: 'decyzja', pages: 's. 10' }],
    evidence: [{ quote: 'Punkty w tym kryterium zostają odjęte za brak jakichkolwiek danych przedstawionych w diagnozie.', tone: 'minus', page: 's. 10' }],
  },
  {
    id: 'ev-research-scale', sections: ['problem'], automated: true,
    title: 'Jeśli robiliście rozmowy lub ankiety – podaj ich skalę',
    text: 'Napisz, ile osób zapytaliście, kiedy i w jaki sposób. Sama informacja „przeprowadziliśmy wywiady” nie pozwala ocenić, jak mocne są wnioski.',
    refs: [{ source: 'decyzja', pages: 's. 4' }],
    evidence: [{ quote: 'Brak jednak informacji o tym jaka była skala tego badania i jaki jego zakres.', tone: 'minus', page: 's. 4' }],
  },
  {
    id: 'ev-objectives-mapped', sections: ['objectives'], automated: true,
    title: 'Cele szczegółowe konkretne i przypisane do działań',
    text: 'Każdy cel szczegółowy powinien mieć działania, które go realizują, a każde działanie – cel, któremu służy. Ogólnikowe cele obniżają czytelność logiki projektu.',
    refs: [{ source: 'decyzja', pages: 's. 5' }],
    evidence: [{ quote: 'Cele szczegółowe są sformułowane bardziej ogólnie i nie zostały przypisane do wszystkich działań.', tone: 'minus', page: 's. 5' }],
  },
  {
    id: 'ev-only-planned', sections: ['activities', 'timeline'], automated: true,
    title: 'W planie działań tylko to, co planujecie',
    text: 'Opisy wcześniejszych projektów i artykułów przenieś do części o doświadczeniu. W harmonogramie opisuj i uzasadniaj wyłącznie planowane działania.',
    refs: [{ source: 'decyzja', pages: 's. 5' }],
    evidence: [{ quote: 'Harmonogram to miejsce gdzie należy opisać/uzasadnić wyłącznie planowane działania.', tone: 'minus', page: 's. 5' }],
  },
  {
    id: 'ev-active-participants', sections: ['activities'], automated: true,
    title: 'Uczestnicy i wolontariusze aktywni, nie bierni',
    text: 'Eksperci doceniają projekty, w których odbiorcy współdecydują i współtworzą działania, a wolontariusze mają realną rolę – nie tylko pomagają przy drobnych pracach.',
    refs: [{ source: 'decyzja', pages: 's. 4, 7' }],
    evidence: [{ quote: 'Beneficjenci (…) nie są tylko biernymi odbiorcami projektu, lecz jego aktywnymi uczestnikami.', tone: 'plus', page: 's. 7' }],
  },
  {
    id: 'ev-fit-audience', sections: ['activities', 'target'], automated: false,
    title: 'Forma działań dopasowana do odbiorców',
    text: 'Sprawdź, czy wybrane formy i narzędzia pasują do wieku i możliwości uczestników – eksperci zwracają uwagę na takie niedopasowania.',
    refs: [{ source: 'decyzja', pages: 's. 13' }],
    evidence: [{ quote: 'Można się jednak zastanawiać, czy pomysł z wykorzystaniem hulajnóg jest adekwatny do grupy adresatów, jaką są seniorzy.', tone: 'minus', page: 's. 13' }],
  },
  {
    id: 'ev-realistic-numbers', sections: ['target'], automated: false,
    title: 'Liczba odbiorców uzasadniona skalą i czasem projektu',
    text: 'Liczba uczestników nie musi być duża – ważne, by wynikała z diagnozy, celów i długości projektu oraz była możliwa do osiągnięcia.',
    refs: [{ source: 'decyzja', pages: 's. 13' }],
    evidence: [{ quote: 'Liczba beneficjentów wynosi 50 osób - nie jest więc duża, projekt jednak jest stosunkowo krótki, co uzasadnia taką liczebność grupy.', tone: 'plus', page: 's. 13' }],
  },
  {
    id: 'ev-social-change', sections: ['results'], automated: true,
    title: 'Zmiana społeczna: co, dlaczego i z jakim skutkiem',
    text: 'Opis zmiany społecznej powinien pokazywać, co się zmieni, dlaczego to nastąpi dzięki projektowi i jakie będą tego skutki dla uczestników i społeczności.',
    refs: [{ source: 'decyzja', pages: 's. 14' }],
    evidence: [{ quote: 'Opis zmiany społecznej powinien być jasny, uporządkowany i pokazywać zarówno co się zmienia, jak i dlaczego się zmienia oraz jakie ma to skutki.', tone: 'minus', page: 's. 14' }],
  },
  {
    id: 'ev-eval-methods', sections: ['indicators', 'sustainability'], automated: true,
    title: 'Nie tylko ankiety – połącz metody oceny',
    text: 'Przy małej grupie uczestników warto uzupełnić ankiety o rozmowy z wybranymi uczestnikami i osobami prowadzącymi zajęcia albo o testy przed i po zajęciach.',
    refs: [{ source: 'decyzja', pages: 's. 7, 13' }],
    evidence: [{ quote: 'Warto jednak włączyć do oceny osiągnięcia zakładanego poziomu rezultatów inne sposoby poza ankietami.', tone: 'minus', page: 's. 13' }],
  },
  {
    id: 'ev-key-people', sections: ['team'], automated: true,
    title: 'Pokaż ludzi: skala zespołu i doświadczenie kluczowych osób',
    text: 'Napisz, ile osób pełni jakie funkcje, i krótko opisz doświadczenie osób kluczowych (np. kilka zdań o koordynatorze). Nazwiska nie są konieczne.',
    refs: [{ source: 'decyzja', pages: 's. 4' }, { source: 'proo', pages: 's. 21' }],
    evidence: [{ quote: 'W przyszłych ofertach warto uzupełnić opis zasobów (…) o skalę zatrudnienia (…), a także wskazać na doświadczenie konkretnych osób (…) (np. wskazanie biogramu koordynatora).', tone: 'minus', page: 's. 4' }],
  },
  {
    id: 'ev-rates-realistic', sections: ['budget'], automated: false,
    title: 'Stawki ani zawyżone, ani zaniżone',
    text: 'Zbyt niskie stawki też budzą wątpliwości – czy uda się zatrudnić osoby o odpowiednich kwalifikacjach. Celuj w realne stawki rynkowe dla Twojego regionu.',
    refs: [{ source: 'decyzja', pages: 's. 13' }],
    evidence: [{ quote: 'Wynagrodzenie osób prowadzących warsztaty (…) wydaje się jednak nieco zaniżone (…), co rodzi obawę o dostępność osób posiadających odpowiednio wysokie kwalifikacje.', tone: 'minus', page: 's. 13' }],
  },
  {
    id: 'ev-inkind-if-required', sections: ['budget'], automated: true,
    title: 'Wkład wolontariuszy w budżecie tylko, gdy regulamin tego wymaga lub go punktuje',
    text: 'Jeśli konkurs nie wymaga wkładu własnego, eksperci zalecają nie wykazywać pracy wolontariuszy w budżecie – to nie błąd formalny, ale niepotrzebnie komplikuje rozliczenie.',
    refs: [{ source: 'decyzja', pages: 's. 4' }],
    evidence: [{ quote: 'W przyszłości zaleca się nie wykazywania pracy wolontariuszy w budżecie, gdy nie ma takiej konieczności wynikającej z regulaminu konkursu.', tone: 'minus', page: 's. 4' }],
  },
  {
    id: 'ev-final-product', sections: ['sustainability', 'results'], automated: false,
    title: 'Rezultat, który da się wykorzystać',
    text: 'Jeśli efektem jest dokument, koncepcja czy plan, pokaż, jak i przez kogo zostanie wykorzystany – eksperci pytają, czy produkt pośredni przełoży się na realną zmianę.',
    refs: [{ source: 'decyzja', pages: 's. 10' }],
    evidence: [{ quote: 'Produkt (…) jest wartościowy, aczkolwiek nie stanowi produktu finalnego (…). Trudno jest ocenić, czy kiedykolwiek nastąpi finalna realizacja założeń.', tone: 'minus', page: 's. 10' }],
  },
  // ---------- Wzorce z dofinansowanych wniosków ----------
  {
    id: 'pat-problem-chain', sections: ['problem'], automated: true,
    title: 'Problem → przyczyny → skutki',
    text: 'Dofinansowane wnioski opisują nie tylko problem, ale też dlaczego się utrzymuje (przyczyny, bariery) i co się stanie, jeśli nic się nie zmieni (skutki). Liczby mają źródło.',
    refs: [{ source: 'w-interreg-cb', pages: 'C.2.1' }, { source: 'w-dear', pages: '2.1.1' }],
    pattern: { from: 'w-interreg-cb', skeleton: 'Problem: [co i gdzie]. Dlaczego się utrzymuje: [przyczyna 1 – np. brak miejsca], [przyczyna 2 – np. koszt], [przyczyna 3 – np. brak wiedzy]. Skutki: [dla odbiorców], [dla społeczności]. Dane: [liczba] ([źródło, rok]).' },
  },
  {
    id: 'pat-target-needs', sections: ['target'], automated: true,
    title: 'Każda grupa odbiorców: kto, jaka potrzeba, jak ją zaangażujecie',
    text: 'W dofinansowanych wnioskach przy każdej grupie docelowej jest jej liczebność, konkretna potrzeba lub bariera oraz sposób zaangażowania (np. udział w grupie sterującej, współdecydowanie).',
    refs: [{ source: 'w-interreg-cb', pages: 'C.2.4' }, { source: 'w-dear', pages: '2.1.1 ii' }],
    pattern: { from: 'w-dear', skeleton: 'Grupa 1: [kto], co najmniej [liczba] osób, w tym [udział %] [podgrupa]. Potrzeby i bariery: [np. brak czasu, brak informacji – źródło]. Zaangażowanie: [jak uczestniczą i współdecydują].' },
  },
  {
    id: 'pat-recruitment', sections: ['target'], automated: true,
    title: 'Rekrutacja z kryteriami na wypadek nadmiaru chętnych',
    text: 'Opisz, gdzie ogłosicie nabór, jak się zgłosić, kto może wziąć udział i według jakich kryteriów wybierzecie uczestników, jeśli chętnych będzie więcej niż miejsc.',
    refs: [{ source: 'w-lgd', pages: 'IV.3 pkt 17' }],
    pattern: { from: 'w-lgd', skeleton: 'Nabór otwarty: informacja i formularz na [kanał]. Udział mogą wziąć [kto]. Jeśli chętnych będzie więcej niż [liczba] miejsc, o wyborze zdecyduje [kryterium, np. motywacja lub kolejność zgłoszeń]; pierwszeństwo mają [kto].' },
  },
  {
    id: 'pat-activity-detail', sections: ['activities'], automated: true,
    title: 'Działanie opisane jak plan zajęć',
    text: 'Dofinansowany wniosek lokalny opisuje każde działanie konkretnie: liczba grup i ich wielkość, liczba dni i godzin, program kolejnych dni, kto prowadzi i z jakimi kwalifikacjami, kto zapewnia materiały oraz wydarzenie podsumowujące.',
    refs: [{ source: 'w-lgd', pages: 'IV.3 pkt 17' }],
    pattern: { from: 'w-lgd', skeleton: '[Działanie] dla [liczba] grup po [liczba] osób; [liczba] dni po [liczba] godzin w [miejsce]. Dzień 1: [temat]; dzień 2: [temat]. Prowadzi [rola] z [kwalifikacje/doświadczenie]. Materiały zapewnia [kto]. Na zakończenie: [np. wystawa, festyn] dla [kogo].' },
  },
  {
    id: 'pat-builds-on', sections: ['activities', 'objectives'], automated: false,
    title: 'Oprzyj podejście na tym, co już zadziałało',
    text: 'Duże dofinansowane projekty pokazują, że ich podejście sprawdziło się gdzie indziej (z konkretnym wynikiem i źródłem), i wyjaśniają, co w nim nowego oraz jak dostosują je do lokalnych warunków.',
    refs: [{ source: 'w-interreg-cb', pages: 'C.2.2' }, { source: 'w-tehnopol', pages: 'wstęp' }],
    pattern: { from: 'w-interreg-cb', skeleton: 'Podobne rozwiązanie zastosowano w [miejsce, rok]: [konkretny wynik] ([źródło]). Nowe w naszym projekcie jest [co]. Dostosujemy je do [lokalne warunki] poprzez [jak].' },
  },
  {
    id: 'pat-indicators-split', sections: ['indicators'], automated: true,
    title: 'Osobno wskaźniki produktu i rezultatu',
    text: 'Wnioski rozdzielają wskaźniki produktu (co zrobimy: liczba warsztatów) od wskaźników rezultatu (co się zmieni: liczba osób, które nabyły umiejętności). Każdy ma jednostkę, źródło weryfikacji, rok i wartość docelową.',
    refs: [{ source: 'w-lgd', pages: 'IV.4' }, { source: 'w-tehnopol', pages: 'tabele mierników' }],
    pattern: { from: 'w-lgd', skeleton: 'Wskaźnik produktu: [nazwa] · jedn.: szt. · źródło: [lista obecności, zdjęcia] · rok [rrrr]: [wartość]\nWskaźnik rezultatu: [nazwa] · jedn.: osoba · źródło: [ankieta, lista] · rok [rrrr]: [wartość]' },
  },
  {
    id: 'pat-funnel', sections: ['results', 'indicators'], automated: false,
    title: 'Realny lejek: zgłoszenia → udział → ukończenie → efekt',
    text: 'Dobrze zaplanowane programy zakładają, że nie wszyscy dotrwają do końca – np. z grupy uczestników ok. 80% kończy program, a część z nich osiąga docelowy efekt. Pokaż taki lejek z realnymi wartościami.',
    refs: [{ source: 'w-tehnopol', pages: 'cele programu' }],
    pattern: { from: 'w-tehnopol', skeleton: 'Zgłoszenia: [liczba] → uczestnicy: [liczba] → ukończy ok. [odsetek]% ([liczba]) → efekt docelowy osiągnie [liczba].' },
  },
  {
    id: 'pat-impact-levels', sections: ['results', 'sustainability'], automated: true,
    title: 'Wpływ na trzech poziomach',
    text: 'Dofinansowane wnioski opisują wpływ na uczestników, na samą organizację (nowe umiejętności, zasoby, partnerstwa) i na szerszą społeczność (efekt mnożnikowy).',
    refs: [{ source: 'w-dear', pages: '2.1.4 i' }],
    pattern: { from: 'w-dear', skeleton: 'Uczestnicy: [zmiana]. Nasza inicjatywa: [nowe kompetencje, zasoby, kontakty]. Społeczność: [szerszy efekt, np. nowe miejsce spotkań, inspiracja dla innych].' },
  },
  {
    id: 'pat-team-track-record', sections: ['team'], automated: true,
    title: 'Dorobek z datami, liczbami i źródłami finansowania',
    text: 'Charakterystyka w dofinansowanym wniosku podaje: od kiedy działacie i ilu macie członków, konkretne wydarzenia z miesiącem i liczbą uczestników, wcześniejsze projekty z rokiem, kosztem, kwotą i źródłem dofinansowania, a także zasoby z dowodem (np. pisemna zgoda na użyczenie lokalu).',
    refs: [{ source: 'w-lgd', pages: 'III.9' }],
    pattern: { from: 'w-lgd', skeleton: 'Działamy od [rok], liczymy [liczba] członków. W [rok] zorganizowaliśmy: [miesiąc] – [wydarzenie] dla [liczba] osób; [miesiąc] – [wydarzenie]. Projekty: „[tytuł]” ([rok], koszt [kwota] zł, dofinansowanie [kwota] zł z [źródło]). Do realizacji mamy [zasób] – [dowód, np. pisemna zgoda].' },
  },
  {
    id: 'pat-criteria-table', sections: ['general'], automated: false,
    title: 'Odnieś się do każdego kryterium wyboru osobno',
    text: 'W dofinansowanym wniosku lokalnym przy każdym kryterium oceny jest osobne uzasadnienie, jak projekt je spełnia, wskazanie dowodu (załącznika) i liczba punktów, o które wnioskodawca się ubiega.',
    refs: [{ source: 'w-lgd', pages: 'IV.2' }],
    pattern: { from: 'w-lgd', skeleton: 'Kryterium: [nazwa] → Jak spełniamy: [konkret] → Dowód: [załącznik] → Punkty: [liczba]' },
  },
  {
    id: 'pat-risk-matrix', sections: ['risks'], automated: true,
    title: 'Ryzyka przypisane do działań, z prawdopodobieństwem i wagą',
    text: 'Dofinansowane wnioski grupują ryzyka (organizacyjne, pogodowe, społeczne, finansowe) i w tabeli przypisują je do konkretnych działań – z prawdopodobieństwem, wagą skutków i sposobem przeciwdziałania.',
    refs: [{ source: 'w-dear', pages: '2.1.4 ii' }],
    pattern: { from: 'w-dear', skeleton: 'Ryzyko: [opis] · dotyczy działania: [nr] · prawdopodobieństwo: [niskie/średnie/wysokie] · waga skutków: [niska/średnia/wysoka] · przeciwdziałanie: [co zrobicie]' },
  },
  {
    id: 'pat-specific-not-generic', sections: ['risks', 'team', 'sustainability'], automated: true,
    title: 'Konkret zamiast ogólników',
    text: 'Nawet dofinansowany wniosek miał sekcję zarządzania ryzykiem napisaną ogólnikami („kompleksowa analiza ryzyka zostanie przeprowadzona…”). Takie zdania niczego nie wnoszą – oceniający punktują konkretne ryzyka, osoby i działania Waszego projektu.',
    refs: [{ source: 'w-interreg-cb', pages: 'C.7.2' }],
  },
  {
    id: 'pat-durability-anchors', sections: ['sustainability'], automated: true,
    title: 'Trwałość zakotwiczona w misji, zasobach i finansowaniu utrzymania',
    text: 'Wnioski uzasadniają trwałość tym, że cele projektu wynikają z misji organizacji, że powstałe zasoby będą dalej działać i z czego zostaną pokryte koszty ich utrzymania.',
    refs: [{ source: 'w-interreg-cb', pages: 'C.8.2' }],
    pattern: { from: 'w-interreg-cb', skeleton: 'Działania wynikają z naszej misji: [misja]. Po projekcie [zasób, np. pracownia] pozostanie otwarty [jak często], prowadzony przez [kto]. Koszty utrzymania pokryjemy z [źródło].' },
  },
  {
    id: 'pat-budget-lines', sections: ['budget'], automated: true,
    title: 'Pozycja budżetu: jednostka × ilość × cena + uzasadnienie i źródło ceny',
    text: 'W dofinansowanym wniosku każda pozycja ma jednostkę miary, ilość, cenę jednostkową i kwotę, a w uzasadnieniu – co dokładnie obejmuje oraz skąd wzięto cenę (np. oferta wykonawcy).',
    refs: [{ source: 'w-lgd', pages: 'VI' }, { source: 'rozporzadzenie', pages: 'zał. 1, V.A' }],
    pattern: { from: 'w-lgd', skeleton: '[Element] · jedn.: [szt./godz.] · ilość: [liczba] · cena jedn.: [kwota] zł · razem: [kwota] zł – obejmuje: [co]; cenę oszacowano na podstawie [oferty wykonawcy / cennika].' },
  },
  {
    id: 'pat-cost-per-result', sections: ['budget'], automated: false,
    title: 'Pokaż koszt w odniesieniu do rezultatu',
    text: 'Niektóre dofinansowane programy podają, ile kosztuje osiągnięcie konkretnego rezultatu (np. koszt na uczestnika lub na jeden efekt). To pomaga ocenić efektywność kosztową.',
    refs: [{ source: 'w-tehnopol', pages: 'budżet programu' }],
  },
  // ---------- Kolejne wzorce: mikrodotacje, instrukcje gminy ----------
  {
    id: 'pat-goal-formula', sections: ['objectives'], automated: true,
    title: 'Cel według wzoru: zmiana · ilu osób · gdzie · kiedy · dzięki czemu',
    text: 'Cel opisuje pożądaną zmianę, a nie działanie. Praktyczny wzór z wniosku o mikrodotację: „Wzrost [czego] wśród [ilu] [kogo] z [miejscowości] w okresie od … do … poprzez [działanie]”. Najlepiej nie więcej niż 3 cele.',
    refs: [{ source: 'w-mikrodotacja', pages: 'D.3' }, { source: 'instr-oferta', pages: 'III.3' }],
    pattern: { from: 'w-mikrodotacja', skeleton: '1. Wzrost [czego, np. umiejętności naprawy rowerów] wśród [ilu] [kogo] z [miejscowości] w okresie od [data] do [data] poprzez [działanie].' },
  },
  {
    id: 'pat-results-per-goal', sections: ['results'], automated: true,
    title: 'Rezultaty przypisane do celów',
    text: 'Rezultaty zapisuje się w odniesieniu do każdego celu („Ad 1.”, „Ad 2.”), a obok podaje produkty (ile godzin, warsztatów, zakupów) i mierniki (listy obecności, ankiety, zdjęcia, dokumenty księgowe).',
    refs: [{ source: 'w-mikrodotacja', pages: 'D.6' }, { source: 'instr-oferta', pages: 'III.5' }],
    pattern: { from: 'w-mikrodotacja', skeleton: 'Ad 1. Wzrosła [czego] wśród [ilu] [kogo] – miernik: [ankieta, lista obecności]\nProdukty: przeprowadzono [ile] [warsztatów/godzin] dla [ilu] osób; zakupiono [ile] [czego].' },
  },
  {
    id: 'pat-activity-cost', sections: ['activities', 'budget'], automated: false,
    title: 'Kalkulacja kosztu przy każdym działaniu',
    text: 'W małych wnioskach koszt pokazuje się przy działaniu: miejsce, termin, liczba odbiorców, osoba odpowiedzialna i kalkulacja (np. 120 km × 5,5 zł/km). Stawkę można uzasadnić wcześniejszym doświadczeniem przy podobnych projektach.',
    refs: [{ source: 'w-mikrodotacja', pages: 'D.5' }],
    pattern: { from: 'w-mikrodotacja', skeleton: '[Działanie] – miejsce: [gdzie], termin: [od–do], odbiorcy: [ile osób], odpowiada: [rola]. Kalkulacja: [pozycja] [ilość] × [cena] = [kwota]; [pozycja] … Łączny koszt: [kwota].' },
  },
  {
    id: 'law-subcontracting', sections: ['activities'], automated: false,
    title: 'Zaznacz część zadania wykonywaną przez inny podmiot',
    text: 'Jeśli część działania wykona firma lub inna organizacja (podwykonawstwo), trzeba to wskazać przy danym działaniu – wymaga tego wzór oferty i ustawa.',
    refs: [{ source: 'instr-oferta', pages: 'III.4' }, { source: 'ustawa', pages: 'art. 16 ust. 4' }],
  },
  {
    id: 'pat-title-everywhere', sections: ['title'], automated: false,
    title: 'Krótki tytuł, który zmieści się na każdej ulotce',
    text: 'Tytuł z oferty trzeba umieszczać na materiałach promocyjnych i dokumentach finansowych związanych z dotacją – niech będzie krótki i zapadający w pamięć.',
    refs: [{ source: 'instr-oferta', pages: 'III.1' }],
  },
  {
    id: 'proc-report-coherence', sections: ['general'], automated: false,
    title: 'Sprawozdanie spójne z ofertą i bez błędów rachunkowych',
    text: 'Sprawozdanie musi odnosić się do celów, rezultatów, działań i kosztów z oferty, mieścić się w terminie z umowy i nie zawierać błędów rachunkowych. Planuj tak, by dało się to później udokumentować.',
    refs: [{ source: 'instr-sprawozdanie', pages: 'kryteria kompletności i prawidłowości' }],
  },
  {
    id: 'proc-invoice', sections: ['budget'], automated: false,
    title: 'Planuj budżet tak, by dało się go udokumentować',
    text: 'Każdą fakturę opisuje się: której umowy i zadania dotyczy, na co był wydatek, ile z dotacji, ile ze środków własnych, czy VAT jest kosztem, plus podpisy merytoryczny i rachunkowy. Nazwy pozycji budżetu powinny dać się jednoznacznie dopasować do przyszłych faktur.',
    refs: [{ source: 'instr-faktura', pages: 'wzór opisu' }],
  },
]

export const practicesForSection = (s: SectionId) => BEST_PRACTICES.filter((p) => p.sections.includes(s))
export const GENERAL_PRACTICES = BEST_PRACTICES.filter((p) => p.sections.includes('general'))

export const formatRefs = (refs: PracticeRef[]) => refs.map((r) => `${PRACTICE_SOURCES[r.source].short}, ${r.pages}`).join('; ')
