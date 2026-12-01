import type { Area, OrgType, OwnContribution, Voivodeship, OpportunityStatus, ApplicantMode } from '@/types'
import { isEU, tr } from '@/lib/edition'

// Etykiety jako gettery – zwracają tekst w języku bieżącej edycji, a użycie (LABELS[klucz], Object.entries) się nie zmienia.
function labels<K extends string>(pairs: Record<K, [string, string]>): Record<K, string> {
  const out = {} as Record<K, string>
  for (const k of Object.keys(pairs) as K[]) Object.defineProperty(out, k, { get: () => tr(pairs[k][0], pairs[k][1]), enumerable: true })
  return out
}

export const ORG_TYPE_LABELS: Record<OrgType, string> = labels<OrgType>({
  fundacja: ['Fundacja', 'Foundation'],
  stowarzyszenie: ['Stowarzyszenie rejestrowe', 'Association (registered)'],
  stowarzyszenie_zwykle: ['Stowarzyszenie zwykłe', 'Unregistered association'],
  grupa_nieformalna: ['Grupa nieformalna', 'Informal group'],
  inna: ['Inna forma', 'Other legal form'],
})

export const AREA_LABELS: Record<Area, string> = labels<Area>({
  edukacja: ['Edukacja', 'Education'],
  srodowisko: ['Środowisko i klimat', 'Environment and climate'],
  wlaczenie: ['Włączenie społeczne', 'Social inclusion'],
  kultura: ['Kultura', 'Culture'],
  mlodziez: ['Młodzież', 'Youth'],
  dzieci: ['Dzieci', 'Children'],
  zdrowie: ['Zdrowie', 'Health'],
  spolecznosc: ['Rozwój społeczności lokalnej', 'Local community development'],
  sport: ['Sport i rekreacja', 'Sport and recreation'],
  seniorzy: ['Seniorzy', 'Older people'],
  mobilnosc: ['Zrównoważona mobilność', 'Sustainable mobility'],
})

export const VOIVODESHIPS: Voivodeship[] = [
  'dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie',
  'łódzkie', 'małopolskie', 'mazowieckie', 'opolskie',
  'podkarpackie', 'podlaskie', 'pomorskie', 'śląskie',
  'świętokrzyskie', 'warmińsko-mazurskie', 'wielkopolskie', 'zachodniopomorskie',
]

export const OWN_CONTRIBUTION_LABELS: Record<Exclude<OwnContribution, ''>, string> = labels<Exclude<OwnContribution, ''>>({
  finansowy: ['Tak – wkład finansowy', 'Yes – financial co-funding'],
  niefinansowy: ['Tak – wkład niefinansowy (praca wolontariuszy, sprzęt, lokal)', 'Yes – in-kind (volunteer work, equipment, premises)'],
  oba: ['Tak – finansowy i niefinansowy', 'Yes – financial and in-kind'],
  brak: ['Nie możemy wnieść wkładu własnego', 'We cannot provide co-funding'],
  nie_wiem: ['Nie wiem / do ustalenia', 'Not sure yet'],
})

export const STATUS_LABELS: Record<OpportunityStatus, string> = labels<OpportunityStatus>({
  otwarty: ['Otwarty', 'Open'],
  planowany: ['Planowany', 'Planned'],
  zamkniety: ['Zamknięty', 'Closed'],
})

export const APPLICANT_MODE_LABELS: Record<ApplicantMode, string> = labels<ApplicantMode>({
  direct: ['Może aplikować samodzielnie', 'Can apply directly'],
  with_partner: ['Tylko z partnerem / operatorem', 'Only with a partner / operator'],
  not_eligible: ['Nie może aplikować', 'Not eligible'],
})

export const DEMO_BANNER_TEXT = () => tr('Przykładowy nabór (fikcyjny)', 'Example call (fictional)')
/** @deprecated użyj DEMO_BANNER_TEXT() */
export const DEMO_BANNER = 'Przykładowy nabór (fikcyjny)'


/** Formy prawne dostępne w edycji: w europejskiej bez polskiego „stowarzyszenia zwykłego”. */
export const orgTypesForEdition = (): OrgType[] => (isEU() ? ['fundacja', 'stowarzyszenie', 'grupa_nieformalna', 'inna'] : ['fundacja', 'stowarzyszenie', 'stowarzyszenie_zwykle', 'grupa_nieformalna', 'inna'])
