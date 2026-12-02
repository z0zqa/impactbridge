import { tr } from '@/lib/edition'
import type { Area, SectionId } from '@/types'

/**
 * WIEDZA PRAWNA (tło dla produktu)
 * Źródła: ustawa o działalności pożytku publicznego i o wolontariacie – tekst jednolity Dz.U. 2019 poz. 688
 * oraz rozporządzenie Przewodniczącego Komitetu ds. Pożytku Publicznego z 24.10.2018 (Dz.U. 2018 poz. 2057).
 * To informacja ogólna, nie porada prawna. Przepisy mogły zostać zmienione po dacie tekstu jednolitego –
 * przed decyzją sprawdź aktualny tekst w ISAP oraz uchwały swojej gminy.
 */

export const LEGAL_DISCLAIMER = () => tr(
  'Informacja ogólna, nie porada prawna. Na podstawie tekstu jednolitego ustawy o działalności pożytku publicznego i o wolontariacie (Dz.U. 2019 poz. 688) – przepisy mogły się zmienić. Sprawdź aktualny tekst ustawy oraz uchwały swojej gminy.',
  'General information, not legal advice. Based on the consolidated text of the Polish Act on Public Benefit Activity and Volunteering (Dz.U. 2019 item 688) – the law may have changed. Check the current text of the Act and your municipality’s resolutions.')

export const LAW_SHORT = 'Ustawa o pożytku publicznym (Dz.U. 2019 poz. 688)'
/** Nazwa ustawy w języku interfejsu (oryginalny tytuł w nawiasie). */
export const lawShort = () => tr(LAW_SHORT, 'Polish Public Benefit and Volunteer Work Act (Dz.U. 2019 item 688)')
export const REG_SHORT = 'Rozporządzenie ws. wzorów ofert (Dz.U. 2018 poz. 2057)'

/** Sfery zadań publicznych – art. 4 ust. 1 ustawy (wybór najczęstszych dla małych inicjatyw + pełna numeracja). */
export const PUBLIC_BENEFIT_SPHERES: { pkt: string; label: string }[] = [
  { pkt: '1', label: 'pomoc społeczna, w tym pomoc rodzinom i osobom w trudnej sytuacji życiowej' },
  { pkt: '2', label: 'integracja i reintegracja zawodowa i społeczna osób zagrożonych wykluczeniem' },
  { pkt: '3', label: 'działalność charytatywna' },
  { pkt: '4', label: 'tradycja narodowa, rozwój świadomości narodowej, obywatelskiej i kulturowej' },
  { pkt: '6', label: 'ochrona i promocja zdrowia' },
  { pkt: '7', label: 'działalność na rzecz osób niepełnosprawnych' },
  { pkt: '10', label: 'działalność na rzecz osób w wieku emerytalnym' },
  { pkt: '13', label: 'działalność wspomagająca rozwój wspólnot i społeczności lokalnych' },
  { pkt: '14', label: 'nauka, edukacja, oświata i wychowanie' },
  { pkt: '15', label: 'działalność na rzecz dzieci i młodzieży, w tym wypoczynku' },
  { pkt: '16', label: 'kultura, sztuka, ochrona dóbr kultury i dziedzictwa narodowego' },
  { pkt: '17', label: 'wspieranie i upowszechnianie kultury fizycznej' },
  { pkt: '18', label: 'ekologia i ochrona zwierząt oraz dziedzictwa przyrodniczego' },
  { pkt: '19', label: 'turystyka i krajoznawstwo' },
  { pkt: '20', label: 'porządek i bezpieczeństwo publiczne' },
  { pkt: '27', label: 'promocja i organizacja wolontariatu' },
  { pkt: '32a', label: 'rewitalizacja' },
]

/** Przybliżone przypisanie obszarów z profilu do sfer z art. 4 ust. 1 (do weryfikacji przez użytkownika). */
export const AREA_TO_SPHERES: Record<Area, string[]> = {
  edukacja: ['14'],
  srodowisko: ['18'],
  wlaczenie: ['1', '2'],
  kultura: ['16', '4'],
  mlodziez: ['15'],
  dzieci: ['15'],
  zdrowie: ['6'],
  spolecznosc: ['13'],
  sport: ['17'],
  seniorzy: ['10'],
  mobilnosc: ['18', '13'],
}

export const sphereLabel = (pkt: string) => PUBLIC_BENEFIT_SPHERES.find((s) => s.pkt === pkt)?.label ?? `art. 4 ust. 1 pkt ${pkt}`

export function spheresForAreas(areas: Area[]) {
  return Array.from(new Set(areas.flatMap((a) => AREA_TO_SPHERES[a]))).sort((a, b) => parseFloat(a) - parseFloat(b))
}

/** Sfery, w których możliwa jest inicjatywa lokalna – art. 19b ust. 1. */
export const LOCAL_INITIATIVE_SPHERES = ['13', '3', '4', '5', '16', '27', '14', '17', '19', '18', '20', '32a']

/**
 * Mapowanie sekcji wniosku ImpactBridge na pola wzoru oferty
 * (załącznik nr 1 do rozporządzenia z 24.10.2018). Wzór stosują m.in. otwarte konkursy ofert w samorządach.
 */
export const OFFER_FIELD_BY_SECTION: Partial<Record<SectionId, string>> = {
  title: 'III.1 Tytuł zadania publicznego',
  problem: 'III.3 Syntetyczny opis zadania (miejsce, grupa docelowa, sposób rozwiązywania problemów, komplementarność)',
  objectives: 'III.3 Syntetyczny opis zadania',
  target: 'III.3 Syntetyczny opis zadania – grupa docelowa',
  activities: 'III.4 Plan i harmonogram działań',
  timeline: 'III.2 Termin realizacji oraz III.4 Plan i harmonogram',
  results: 'III.5 Opis zakładanych rezultatów (efekt bezpośredni, zmiana społeczna, trwałość)',
  indicators: 'III.6 Dodatkowe informacje dotyczące rezultatów (wartość docelowa, sposób monitorowania)',
  sustainability: 'III.5 pkt 3 – trwałość rezultatów',
  team: 'IV.1 Wcześniejsza działalność oraz IV.2 Zasoby kadrowe, rzeczowe i finansowe',
  budget: 'V.A Zestawienie kosztów oraz V.B Źródła finansowania',
  risks: 'VI.3 Inne informacje mające znaczenie przy ocenie oferty',
}

/** Oświadczenia z sekcji VII wzoru oferty – do świadomego potwierdzenia, nigdy nie zaznaczamy ich automatycznie. */
export const OFFER_DECLARATIONS = [
  'proponowane zadanie publiczne będzie realizowane wyłącznie w zakresie działalności pożytku publicznego oferenta',
  'pobieranie świadczeń pieniężnych będzie się odbywać wyłącznie w ramach prowadzonej odpłatnej działalności pożytku publicznego',
  'oferent nie zalega / zalega z opłacaniem należności z tytułu zobowiązań podatkowych',
  'oferent nie zalega / zalega z opłacaniem należności z tytułu składek na ubezpieczenia społeczne',
  'dane zawarte w części II oferty są zgodne z Krajowym Rejestrem Sądowym / właściwą ewidencją',
  'wszystkie informacje podane w ofercie oraz załącznikach są zgodne z aktualnym stanem prawnym i faktycznym',
  'osoby, których dane osobowe dotyczą, złożyły stosowne oświadczenia zgodnie z przepisami o ochronie danych osobowych',
]
