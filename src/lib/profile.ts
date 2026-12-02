import type { OrgProfile } from '@/types'
import { edition, tr } from '@/lib/edition'

export interface ProfileStep {
  id: 'basic' | 'mission' | 'resources' | 'project'
  title: string
  short: string
  fields: { key: keyof OrgProfile; label: string; required: boolean }[]
}

type Field = ProfileStep['fields'][number]
/** Pole z etykietą w języku interfejsu; `only` = pole tylko w edycji polskiej ('pl') albo europejskiej ('eu'). */
const F = (key: keyof OrgProfile, pl: string, en: string, required: boolean, only?: 'pl' | 'eu'): Field & { only?: 'pl' | 'eu' } => ({ key, required, only, get label() { return tr(pl, en) } })
/** Krok profilu: tytuły w języku interfejsu, pola właściwe dla edycji (np. kraj zamiast województwa poza Polską). */
function step(id: ProfileStep['id'], pl: string, en: string, shortPl: string, shortEn: string, all: (Field & { only?: 'pl' | 'eu' })[]): ProfileStep {
  return { id, get title() { return tr(pl, en) }, get short() { return tr(shortPl, shortEn) }, get fields() { return all.filter((f) => !f.only || f.only === edition()) } }
}

export const PROFILE_STEPS: ProfileStep[] = [
  step('basic', 'Podstawowe informacje', 'Basic information', 'Podstawy', 'Basics', [
      F('name', 'Nazwa organizacji lub inicjatywy', 'Organisation or initiative name', true),
      F('orgType', 'Forma organizacji', 'Organisation type', true),
      F('legalStatus', 'Status prawny', 'Legal status', false),
      F('registrationNumber', 'Numer KRS / ewidencji', 'Registration number (national register)', false, 'pl'),
      F('legalForm', 'Forma prawna (rejestr kraju)', 'Legal form (national)', false, 'eu'),
      F('identifiers', 'Numery rejestrowe i podatkowe', 'Registration and tax numbers', false, 'eu'),
      F('city', 'Miejscowość', 'Town / city', true),
      F('country', 'Kraj', 'Country', true, 'eu'),
      F('voivodeship', 'Województwo', 'Region (voivodeship)', true, 'pl'),
      F('website', 'Strona www / media społecznościowe', 'Website / social media', false),
      F('address', 'Adres siedziby / do korespondencji', 'Registered / postal address', false),
      F('email', 'E-mail', 'E-mail', false),
      F('phone', 'Telefon', 'Phone', false),
      F('nip', 'NIP', 'Tax ID (NIP)', false, 'pl'),
      F('regon', 'REGON', 'REGON', false, 'pl'),
      F('representatives', 'Osoby upoważnione do reprezentacji', 'People authorised to represent the organisation', false),
      F('contactPerson', 'Osoba do kontaktu w sprawie wniosku', 'Contact person for the application', false),
      F('bankAccount', 'Numer rachunku bankowego', 'Bank account number', false),
    ]),
  step('mission', 'Misja i działalność', 'Mission and activities', 'Misja', 'Mission', [
      F('mission', 'Misja i główne cele', 'Mission and main goals', true),
      F('areas', 'Obszary działalności', 'Areas of activity', true),
      F('targetGroups', 'Grupy docelowe', 'Target groups', true),
      F('activities', 'Bieżące działania', 'Current activities', false),
      F('previousProjects', 'Dotychczasowe projekty i doświadczenie', 'Previous projects and experience', false),
    ]),
  step('resources', 'Zasoby', 'Resources', 'Zasoby', 'Resources', [
      F('members', 'Liczba członków', 'Number of members', true),
      F('volunteers', 'Liczba wolontariuszy', 'Number of volunteers', false),
      F('employees', 'Liczba pracowników', 'Number of staff', false),
      F('annualBudget', 'Przybliżony roczny budżet', 'Approximate annual budget', false),
      F('equipment', 'Sprzęt i infrastruktura', 'Equipment and premises', false),
      F('ownContribution', 'Możliwość wniesienia wkładu własnego', 'Ability to provide co-funding', true),
    ]),
  step('project', 'Pomysł na projekt', 'Project idea', 'Projekt', 'Project', [
      F('projectTitle', 'Tytuł projektu', 'Project title', true),
      F('projectProblem', 'Problem, który rozwiązuje projekt', 'Problem the project solves', true),
      F('projectActivities', 'Planowane działania', 'Planned activities', true),
      F('projectBeneficiaries', 'Odbiorcy projektu', 'Project beneficiaries', true),
      F('projectImpact', 'Oczekiwany wpływ społeczny', 'Expected social impact', true),
      F('projectBudget', 'Szacowany budżet projektu', 'Estimated project budget', true),
      F('fundingNeeded', 'Potrzebne dofinansowanie', 'Funding needed', true),
      F('projectLocation', 'Miejsce realizacji', 'Project location', true),
      F('projectDurationMonths', 'Czas trwania (mies.)', 'Duration (months)', true),
      F('projectParticipants', 'Planowana liczba uczestników', 'Planned number of participants', false),
      F('projectStart', 'Planowany start', 'Planned start', false),
    ]),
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
