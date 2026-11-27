import type { SectionId } from '@/types'

/**
 * BAZA DOBRYCH PRAKTYK
 * Wskazówki wyciągnięte z publicznych poradników dla wnioskodawców (parafrazy, nie cytaty).
 * To ogólne zasady pisania wniosków – szczegółowe wymogi KONKRETNEGO naboru zawsze określa
 * jego aktualny regulamin. Każda praktyka ma odnośnik do źródła i strony.
 */

export interface PracticeSource {
  id: 'proo' | 'nowefio' | 'zyrardow' | 'erasmus' | 'ustawa' | 'rozporzadzenie'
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
  erasmus: { id: 'erasmus', short: 'Erasmus+ Programme Guide 2027', title: 'Erasmus+ Programme Guide 2027 – Small-scale Partnerships, award criteria', publisher: 'Komisja Europejska' },
}

export interface PracticeRef { source: PracticeSource['id']; pages: string }

export interface BestPractice {
  id: string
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
  },
  // ---------- Budżet ----------
  {
    id: 'bud-linked', sections: ['budget'], automated: true,
    title: 'Każdy wydatek przypisany do działania i uzasadniony',
    text: 'Wszystkie wydatki muszą być niezbędne i wynikać bezpośrednio z zaplanowanych działań. Każdy koszt należy uzasadnić; opis nie może być ani zbyt ogólny, ani przesadnie szczegółowy.',
    refs: [{ source: 'proo', pages: 's. 25–26' }, { source: 'nowefio', pages: 'slajd „Ocena merytoryczna”' }],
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
]

export const practicesForSection = (s: SectionId) => BEST_PRACTICES.filter((p) => p.sections.includes(s))
export const GENERAL_PRACTICES = BEST_PRACTICES.filter((p) => p.sections.includes('general'))

export const formatRefs = (refs: PracticeRef[]) => refs.map((r) => `${PRACTICE_SOURCES[r.source].short}, ${r.pages}`).join('; ')
