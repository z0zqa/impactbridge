import type { Area, OrgType, OwnContribution, Voivodeship, OpportunityStatus, ApplicantMode } from '@/types'

export const ORG_TYPE_LABELS: Record<OrgType, string> = {
  fundacja: 'Fundacja',
  stowarzyszenie: 'Stowarzyszenie rejestrowe',
  stowarzyszenie_zwykle: 'Stowarzyszenie zwykłe',
  grupa_nieformalna: 'Grupa nieformalna',
  inna: 'Inna forma',
}

export const AREA_LABELS: Record<Area, string> = {
  edukacja: 'Edukacja',
  srodowisko: 'Środowisko i klimat',
  wlaczenie: 'Włączenie społeczne',
  kultura: 'Kultura',
  mlodziez: 'Młodzież',
  dzieci: 'Dzieci',
  zdrowie: 'Zdrowie',
  spolecznosc: 'Rozwój społeczności lokalnej',
  sport: 'Sport i rekreacja',
  seniorzy: 'Seniorzy',
  mobilnosc: 'Zrównoważona mobilność',
}

export const VOIVODESHIPS: Voivodeship[] = [
  'dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie',
  'łódzkie', 'małopolskie', 'mazowieckie', 'opolskie',
  'podkarpackie', 'podlaskie', 'pomorskie', 'śląskie',
  'świętokrzyskie', 'warmińsko-mazurskie', 'wielkopolskie', 'zachodniopomorskie',
]

export const OWN_CONTRIBUTION_LABELS: Record<Exclude<OwnContribution, ''>, string> = {
  finansowy: 'Tak – wkład finansowy',
  niefinansowy: 'Tak – wkład niefinansowy (praca wolontariuszy, sprzęt, lokal)',
  oba: 'Tak – finansowy i niefinansowy',
  brak: 'Nie możemy wnieść wkładu własnego',
  nie_wiem: 'Nie wiem / do ustalenia',
}

export const STATUS_LABELS: Record<OpportunityStatus, string> = {
  otwarty: 'Otwarty',
  planowany: 'Planowany',
  zamkniety: 'Zamknięty',
}

export const APPLICANT_MODE_LABELS: Record<ApplicantMode, string> = {
  direct: 'Może aplikować samodzielnie',
  with_partner: 'Tylko z partnerem / operatorem',
  not_eligible: 'Nie może aplikować',
}

export const DEMO_BANNER = 'DANE DEMONSTRACYJNE – NIE JEST TO AKTUALNY NABÓR'
