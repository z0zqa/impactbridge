import { bilingual, tr } from '@/lib/edition'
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
      ? tr('Mieszkańcy mogą złożyć wniosek bezpośrednio – forma organizacji nie jest wymagana (art. 19b ust. 1).', 'Residents can apply directly – no legal form is required (art. 19b(1)).')
      : tr('Wniosek mogą złożyć mieszkańcy bezpośrednio lub za pośrednictwem organizacji (art. 19b ust. 1).', 'Residents can apply directly or through an organisation (art. 19b(1)).'))
    if (!p.areas.length) { fit = 'do_weryfikacji'; reasons.push(tr('Brak obszarów działalności w profilu – nie można ocenić zakresu.', 'No areas of activity in the profile – the scope cannot be assessed.')) }
    else if (liSpheres.length) reasons.push(`${tr('Zakres projektu mieści się w sferach dopuszczonych dla inicjatywy lokalnej', 'The project fits spheres allowed for a local initiative')}: ${liSpheres.map((s) => `${tr('pkt', 'item')} ${s} (${sphereLabel(s)})`).join('; ')}.`)
    else { fit = 'do_weryfikacji'; reasons.push(tr('Obszary z profilu nie pokrywają się wprost ze sferami z art. 19b ust. 1 – sprawdź zakres.', 'The profile’s areas do not directly match the spheres in art. 19b(1) – check the scope.')) }
    if ((p.volunteers ?? 0) > 0 || (p.members ?? 0) > 0) reasons.push(tr(`Wkład może mieć formę pracy społecznej (art. 19e) – według profilu macie ${p.members ?? 0} członków i ${p.volunteers ?? 0} wolontariuszy. Kryteria gminy mają uwzględniać przede wszystkim wkład pracy społecznej (art. 19c ust. 1).`, `The contribution can be voluntary work (art. 19e) – your profile lists ${p.members ?? 0} members and ${p.volunteers ?? 0} volunteers. Municipal criteria must primarily consider voluntary work (art. 19c(1)).`))
    if (!p.city) { fit = 'do_weryfikacji'; reasons.push(tr('Brak miejscowości w profilu – wniosek składa się w gminie, w której mieszkacie.', 'No town in the profile – you apply to the municipality where you live.')) }
    out.push({
      id: 'inicjatywa-lokalna', name: tr('Inicjatywa lokalna', 'Local initiative'), article: 'art. 19b–19h',
      summary: tr('Mieszkańcy wspólnie z gminą realizują zadanie dla społeczności lokalnej. Gmina może przekazać środki lub użyczyć rzeczy, a mieszkańcy wnoszą pracę społeczną, środki lub rzeczy.', 'Residents and the municipality jointly carry out a task for the local community. The municipality can provide funds or lend items; residents contribute voluntary work, money or goods.'),
      fit, reasons,
      steps: [
        tr(`Znajdź uchwałę rady gminy${p.city ? ` (${p.city.split(',')[0]})` : ''} określającą tryb i kryteria oceny wniosków o inicjatywę lokalną (art. 19c).`, `Find the municipal council resolution${p.city ? ` (${p.city.split(',')[0]})` : ''} setting the procedure and criteria for local-initiative applications (art. 19c).`),
        tr('Przygotuj wniosek z opisem zadania i planowanym wkładem mieszkańców (praca społeczna, świadczenia pieniężne lub rzeczowe).', 'Prepare an application describing the task and the residents’ planned contribution (voluntary work, money or goods).'),
        tr('Po pozytywnej decyzji gmina wspólnie z Wami opracowuje harmonogram i kosztorys (art. 19g) i zawiera umowę na czas określony (art. 19d).', 'After approval, the municipality draws up the timeline and cost estimate with you (art. 19g) and signs a fixed-term agreement (art. 19d).'),
        tr('Zapytaj, czy gmina może użyczyć rzeczy potrzebnych do realizacji, np. lokalu (art. 19f).', 'Ask whether the municipality can lend things you need, e.g. premises (art. 19f).'),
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
        ? tr('Ofertę składa organizacja pozarządowa lub podmiot z art. 3 ust. 3 – grupa nieformalna potrzebuje organizacji, która złoży ofertę.', 'The offer is submitted by an NGO or an entity under art. 3(3) – an informal group needs an organisation to submit it.')
        : tr('Ofertę składa organizacja pozarządowa lub podmiot z art. 3 ust. 3 – sprawdź, czy Wasza forma się kwalifikuje.', 'The offer is submitted by an NGO or an entity under art. 3(3) – check whether your legal form qualifies.'))
    } else reasons.push(tr('Jako organizacja pozarządowa możecie złożyć ofertę z pominięciem otwartego konkursu.', 'As an NGO you can submit an offer outside an open call.'))
    const tooMuch = (p.fundingNeeded ?? 0) > 10000
    const tooLong = (p.projectDurationMonths ?? 0) > 3
    if (tooMuch || tooLong) {
      if (fit === 'dostepna') fit = 'czesciowo'
      reasons.push(tr(`Limit: do 10 000 zł i do 90 dni realizacji (art. 19a ust. 1)${p.fundingNeeded ? `; Wasz projekt: ${formatPLN(p.fundingNeeded)}` : ''}${p.projectDurationMonths ? `, ${p.projectDurationMonths} mies.` : ''}. Ten tryb pasuje raczej do wydzielonej części projektu (np. jednego wydarzenia).`, `Limit: up to PLN 10,000 and up to 90 days (art. 19a(1))${p.fundingNeeded ? `; your project: ${formatPLN(p.fundingNeeded)}` : ''}${p.projectDurationMonths ? `, ${p.projectDurationMonths} months` : ''}. This route suits a separate part of the project (e.g. one event).`))
    }
    reasons.push(tr('Łącznie ta sama organizacja może otrzymać w tym trybie do 20 000 zł rocznie od jednej jednostki samorządu (art. 19a ust. 6).', 'In total, one organisation can receive up to PLN 20,000 a year this way from a single local authority (art. 19a(6)).'))
    out.push({
      id: 'maly-grant', name: tr('Mały grant (tryb pozakonkursowy)', 'Small grant (outside a call)'), article: 'art. 19a',
      summary: tr('Samorząd może zlecić organizacji zadanie o charakterze lokalnym lub regionalnym bez konkursu – na uproszczonej ofercie.', 'A local authority can commission a local or regional task from an organisation without a call – based on a simplified offer.'),
      fit, reasons,
      steps: [
        tr('Przygotuj uproszczoną ofertę: zakres rzeczowy, termin i miejsce, szacunkowa kalkulacja kosztów (art. 19a ust. 7b).', 'Prepare a simplified offer: scope, dates and place, an estimated cost calculation (art. 19a(7b)).'),
        tr('Złóż ofertę w urzędzie gminy, powiatu lub województwa – urząd publikuje ją na 7 dni, a każdy może zgłosić uwagi (art. 19a ust. 3–4).', 'Submit the offer to the municipal, county or regional office – it is published for 7 days and anyone can comment (art. 19a(3–4)).'),
        tr('Po rozpatrzeniu uwag urząd może zawrzeć umowę; rozliczasz się uproszczonym sprawozdaniem.', 'After considering comments the office may sign an agreement; you report with a simplified report.'),
      ],
    })
  }

  // ---- Inicjatywa własna organizacji (art. 12) ----
  {
    const fit: PathwayFit = isNgo(p) ? 'dostepna' : 'przez_organizacje'
    out.push({
      id: 'inicjatywa-wlasna', name: tr('Wniosek z własnej inicjatywy', 'Own-initiative proposal'), article: 'art. 12',
      summary: tr('Organizacja może sama zaproponować urzędowi realizację zadania publicznego, także takiego, które dotąd realizował ktoś inny.', 'An organisation can propose a public task to the authority itself, including one so far carried out by someone else.'),
      fit,
      reasons: [
        isNgo(p) ? tr('Możecie złożyć taki wniosek jako organizacja.', 'You can submit such a proposal as an organisation.') : tr('Wniosek składa organizacja pozarządowa lub podmiot z art. 3 ust. 3.', 'The proposal is submitted by an NGO or an entity under art. 3(3).'),
        tr('Urząd ma do 1 miesiąca na ocenę celowości i informuje o dalszym trybie, np. o terminie konkursu (art. 12 ust. 2).', 'The authority has up to 1 month to assess it and informs you of next steps, e.g. a call date (art. 12(2)).'),
      ],
      steps: [
        tr('Opisz zadanie i przygotuj szacunkową kalkulację kosztów (art. 12 ust. 1).', 'Describe the task and prepare an estimated cost calculation (art. 12(1)).'),
        tr('Odnieś się do priorytetów z programu współpracy samorządu z organizacjami – urząd bierze je pod uwagę.', 'Refer to the priorities in the local authority’s cooperation programme with NGOs – the office takes them into account.'),
      ],
    })
  }
  return out
}

export const FIT_LABEL: Record<PathwayFit, string> = bilingual<PathwayFit>({
  dostepna: ['Możliwa dla Was', 'Available to you'],
  przez_organizacje: ['Przez organizację pozarządową', 'Through an NGO'],
  czesciowo: ['Dla części projektu', 'For part of the project'],
  do_weryfikacji: ['Do weryfikacji', 'To verify'],
})
