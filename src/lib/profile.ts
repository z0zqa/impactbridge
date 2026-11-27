import type { OrgProfile } from '@/types'

export interface ProfileStep {
  id: 'basic' | 'mission' | 'resources' | 'project'
  title: string
  short: string
  fields: { key: keyof OrgProfile; label: string; required: boolean }[]
}

export const PROFILE_STEPS: ProfileStep[] = [
  {
    id: 'basic', title: 'Podstawowe informacje', short: 'Podstawy',
    fields: [
      { key: 'name', label: 'Nazwa organizacji lub inicjatywy', required: true },
      { key: 'orgType', label: 'Forma organizacji', required: true },
      { key: 'legalStatus', label: 'Status prawny', required: false },
      { key: 'registrationNumber', label: 'Numer KRS / ewidencji', required: false },
      { key: 'city', label: 'Miejscowość', required: true },
      { key: 'voivodeship', label: 'Województwo', required: true },
      { key: 'website', label: 'Strona www / media społecznościowe', required: false },
      { key: 'address', label: 'Adres siedziby / do korespondencji', required: false },
      { key: 'email', label: 'E-mail', required: false },
      { key: 'phone', label: 'Telefon', required: false },
      { key: 'nip', label: 'NIP', required: false },
      { key: 'regon', label: 'REGON', required: false },
      { key: 'representatives', label: 'Osoby upoważnione do reprezentacji', required: false },
      { key: 'contactPerson', label: 'Osoba do kontaktu w sprawie wniosku', required: false },
      { key: 'bankAccount', label: 'Numer rachunku bankowego', required: false },
    ],
  },
  {
    id: 'mission', title: 'Misja i działalność', short: 'Misja',
    fields: [
      { key: 'mission', label: 'Misja i główne cele', required: true },
      { key: 'areas', label: 'Obszary działalności', required: true },
      { key: 'targetGroups', label: 'Grupy docelowe', required: true },
      { key: 'activities', label: 'Bieżące działania', required: false },
      { key: 'previousProjects', label: 'Dotychczasowe projekty i doświadczenie', required: false },
    ],
  },
  {
    id: 'resources', title: 'Zasoby', short: 'Zasoby',
    fields: [
      { key: 'members', label: 'Liczba członków', required: true },
      { key: 'volunteers', label: 'Liczba wolontariuszy', required: false },
      { key: 'employees', label: 'Liczba pracowników', required: false },
      { key: 'annualBudget', label: 'Przybliżony roczny budżet', required: false },
      { key: 'equipment', label: 'Sprzęt i infrastruktura', required: false },
      { key: 'ownContribution', label: 'Możliwość wniesienia wkładu własnego', required: true },
    ],
  },
  {
    id: 'project', title: 'Pomysł na projekt', short: 'Projekt',
    fields: [
      { key: 'projectTitle', label: 'Tytuł projektu', required: true },
      { key: 'projectProblem', label: 'Problem, który rozwiązuje projekt', required: true },
      { key: 'projectActivities', label: 'Planowane działania', required: true },
      { key: 'projectBeneficiaries', label: 'Odbiorcy projektu', required: true },
      { key: 'projectImpact', label: 'Oczekiwany wpływ społeczny', required: true },
      { key: 'projectBudget', label: 'Szacowany budżet projektu', required: true },
      { key: 'fundingNeeded', label: 'Potrzebne dofinansowanie', required: true },
      { key: 'projectLocation', label: 'Miejsce realizacji', required: true },
      { key: 'projectDurationMonths', label: 'Czas trwania (mies.)', required: true },
      { key: 'projectParticipants', label: 'Planowana liczba uczestników', required: false },
      { key: 'projectStart', label: 'Planowany start', required: false },
    ],
  },
]

export function isFilled(v: unknown) {
  if (v == null) return false
  if (typeof v === 'string') return v.trim().length > 0
  if (Array.isArray(v)) return v.length > 0
  return true
}

/** Kompletność profilu: pola wymagane ważą 2, opcjonalne 1. */
export function profileCompletion(p: OrgProfile | null) {
  if (!p) return { pct: 0, missingRequired: PROFILE_STEPS.flatMap((s) => s.fields.filter((f) => f.required)), missingOptional: [] as ProfileStep['fields'] }
  let got = 0, total = 0
  const missingRequired: ProfileStep['fields'] = []
  const missingOptional: ProfileStep['fields'] = []
  for (const s of PROFILE_STEPS) {
    for (const f of s.fields) {
      // numer rejestrowy nie dotyczy grup nieformalnych
      if (['registrationNumber', 'nip', 'regon'].includes(f.key) && p.orgType === 'grupa_nieformalna') continue
      const w = f.required ? 2 : 1
      total += w
      if (isFilled(p[f.key])) got += w
      else if (f.required) missingRequired.push(f)
      else missingOptional.push(f)
    }
  }
  return { pct: Math.round((got / total) * 100), missingRequired, missingOptional }
}

export function stepCompletion(p: OrgProfile, step: ProfileStep) {
  const req = step.fields.filter((f) => f.required)
  const done = req.filter((f) => isFilled(p[f.key])).length
  return { done, total: req.length }
}
