import type { OrgProfile } from '@/types'
import { LOCAL_INITIATIVE_SPHERES, spheresForAreas, sphereLabel } from '@/data/legal'
import { formatPLN } from './format'

/**
 * Ścieżki ustawowe poza otwartymi konkursami – ocena wstępna na podstawie profilu.
 * Wynik zawsze wymaga weryfikacji (uchwały gminy, aktualny stan prawny).
 */
export type PathwayFit = 'dostepna' | 'przez_organizacje' | 'czesciowo' | 'do_weryfikacji'

export interface LegalPathway {
  id: 'inicjatywa-lokalna' | 'maly-grant' | 'inicjatywa-wlasna'
  name: string
  article: string
  summary: string
  fit: PathwayFit
  reasons: string[]
  steps: string[]
}

const isNgo = (p: OrgProfile) => p.orgType === 'fundacja' || p.orgType === 'stowarzyszenie' || p.orgType === 'stowarzyszenie_zwykle'

export function evaluatePathways(p: OrgProfile): LegalPathway[] {
  const spheres = spheresForAreas(p.areas)
  const liSpheres = spheres.filter((s) => LOCAL_INITIATIVE_SPHERES.includes(s))
  const out: LegalPathway[] = []

  // ---- Inicjatywa lokalna (art. 19b–19h) ----
  {
    const reasons: string[] = []
    let fit: PathwayFit = 'dostepna'
    reasons.push(p.orgType === 'grupa_nieformalna'
      ? 'Mieszkańcy mogą złożyć wniosek bezpośrednio – forma organizacji nie jest wymagana (art. 19b ust. 1).'
      : 'Wniosek mogą złożyć mieszkańcy bezpośrednio lub za pośrednictwem organizacji (art. 19b ust. 1).')
    if (!p.areas.length) { fit = 'do_weryfikacji'; reasons.push('Brak obszarów działalności w profilu – nie można ocenić zakresu.') }
    else if (liSpheres.length) reasons.push(`Zakres projektu mieści się w sferach dopuszczonych dla inicjatywy lokalnej: ${liSpheres.map((s) => `pkt ${s} (${sphereLabel(s)})`).join('; ')}.`)
    else { fit = 'do_weryfikacji'; reasons.push('Obszary z profilu nie pokrywają się wprost ze sferami z art. 19b ust. 1 – sprawdź zakres.') }
    if ((p.volunteers ?? 0) > 0 || (p.members ?? 0) > 0) reasons.push(`Wkład może mieć formę pracy społecznej (art. 19e) – według profilu macie ${p.members ?? 0} członków i ${p.volunteers ?? 0} wolontariuszy. Kryteria gminy mają uwzględniać przede wszystkim wkład pracy społecznej (art. 19c ust. 1).`)
    if (!p.city) { fit = 'do_weryfikacji'; reasons.push('Brak miejscowości w profilu – wniosek składa się w gminie, w której mieszkacie.') }
    out.push({
      id: 'inicjatywa-lokalna', name: 'Inicjatywa lokalna', article: 'art. 19b–19h',
      summary: 'Mieszkańcy wspólnie z gminą realizują zadanie dla społeczności lokalnej. Gmina może przekazać środki lub użyczyć rzeczy, a mieszkańcy wnoszą pracę społeczną, środki lub rzeczy.',
      fit, reasons,
      steps: [
        `Znajdź uchwałę rady gminy${p.city ? ` (${p.city.split(',')[0]})` : ''} określającą tryb i kryteria oceny wniosków o inicjatywę lokalną (art. 19c).`,
        'Przygotuj wniosek z opisem zadania i planowanym wkładem mieszkańców (praca społeczna, świadczenia pieniężne lub rzeczowe).',
        'Po pozytywnej decyzji gmina wspólnie z Wami opracowuje harmonogram i kosztorys (art. 19g) i zawiera umowę na czas określony (art. 19d).',
        'Zapytaj, czy gmina może użyczyć rzeczy potrzebnych do realizacji, np. lokalu (art. 19f).',
      ],
    })
  }

  // ---- Mały grant (art. 19a) ----
  {
    const reasons: string[] = []
    let fit: PathwayFit = 'dostepna'
    if (!isNgo(p)) {
      fit = 'przez_organizacje'
      reasons.push(p.orgType === 'grupa_nieformalna'
        ? 'Ofertę składa organizacja pozarządowa lub podmiot z art. 3 ust. 3 – grupa nieformalna potrzebuje organizacji, która złoży ofertę.'
        : 'Ofertę składa organizacja pozarządowa lub podmiot z art. 3 ust. 3 – sprawdź, czy Wasza forma się kwalifikuje.')
    } else reasons.push('Jako organizacja pozarządowa możecie złożyć ofertę z pominięciem otwartego konkursu.')
    const tooMuch = (p.fundingNeeded ?? 0) > 10000
    const tooLong = (p.projectDurationMonths ?? 0) > 3
    if (tooMuch || tooLong) {
      if (fit === 'dostepna') fit = 'czesciowo'
      reasons.push(`Limit: do 10 000 zł i do 90 dni realizacji (art. 19a ust. 1)${p.fundingNeeded ? `; Wasz projekt: ${formatPLN(p.fundingNeeded)}` : ''}${p.projectDurationMonths ? `, ${p.projectDurationMonths} mies.` : ''}. Ten tryb pasuje raczej do wydzielonej części projektu (np. jednego wydarzenia).`)
    }
    reasons.push('Łącznie ta sama organizacja może otrzymać w tym trybie do 20 000 zł rocznie od jednej jednostki samorządu (art. 19a ust. 6).')
    out.push({
      id: 'maly-grant', name: 'Mały grant (tryb pozakonkursowy)', article: 'art. 19a',
      summary: 'Samorząd może zlecić organizacji zadanie o charakterze lokalnym lub regionalnym bez konkursu – na uproszczonej ofercie.',
      fit, reasons,
      steps: [
        'Przygotuj uproszczoną ofertę: zakres rzeczowy, termin i miejsce, szacunkowa kalkulacja kosztów (art. 19a ust. 7b).',
        'Złóż ofertę w urzędzie gminy, powiatu lub województwa – urząd publikuje ją na 7 dni, a każdy może zgłosić uwagi (art. 19a ust. 3–4).',
        'Po rozpatrzeniu uwag urząd może zawrzeć umowę; rozliczasz się uproszczonym sprawozdaniem.',
      ],
    })
  }

  // ---- Inicjatywa własna organizacji (art. 12) ----
  {
    const fit: PathwayFit = isNgo(p) ? 'dostepna' : 'przez_organizacje'
    out.push({
      id: 'inicjatywa-wlasna', name: 'Wniosek z własnej inicjatywy', article: 'art. 12',
      summary: 'Organizacja może sama zaproponować urzędowi realizację zadania publicznego, także takiego, które dotąd realizował ktoś inny.',
      fit,
      reasons: [
        isNgo(p) ? 'Możecie złożyć taki wniosek jako organizacja.' : 'Wniosek składa organizacja pozarządowa lub podmiot z art. 3 ust. 3.',
        'Urząd ma do 1 miesiąca na ocenę celowości i informuje o dalszym trybie, np. o terminie konkursu (art. 12 ust. 2).',
      ],
      steps: [
        'Opisz zadanie i przygotuj szacunkową kalkulację kosztów (art. 12 ust. 1).',
        'Odnieś się do priorytetów z programu współpracy samorządu z organizacjami – urząd bierze je pod uwagę.',
      ],
    })
  }
  return out
}

export const FIT_LABEL: Record<PathwayFit, string> = {
  dostepna: 'Możliwa dla Was',
  przez_organizacje: 'Przez organizację pozarządową',
  czesciowo: 'Dla części projektu',
  do_weryfikacji: 'Do weryfikacji',
}
