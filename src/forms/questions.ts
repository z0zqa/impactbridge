import type { OrgProfile } from '@/types'

/**
 * Naturalne pytania o brakujące dane profilu – zamiast technicznego „[UZUPEŁNIJ: …]” użytkownik dostaje
 * konkretne pytanie, na które może od razu odpowiedzieć (odpowiedź trafia do profilu organizacji).
 */
export const PROFILE_QUESTIONS: Partial<Record<keyof OrgProfile, string>> = {
  name: 'Jak nazywa się Wasza organizacja lub grupa?',
  legalStatus: 'Jaką formę prawną macie (np. stowarzyszenie, fundacja, grupa nieformalna)?',
  registrationNumber: 'Jaki jest Wasz numer KRS lub w innym rejestrze?',
  city: 'W jakiej miejscowości działacie?',
  address: 'Jaki jest adres siedziby lub adres do korespondencji?',
  nip: 'Jaki jest NIP organizacji?',
  regon: 'Jaki jest REGON organizacji?',
  email: 'Na jaki adres e-mail grantodawca ma się kontaktować?',
  phone: 'Jaki numer telefonu podać do kontaktu?',
  representatives: 'Kto jest upoważniony do podpisania wniosku i umowy w imieniu organizacji?',
  contactPerson: 'Kto będzie osobą do kontaktu w sprawie wniosku?',
  bankAccount: 'Na jaki rachunek bankowy ma trafić dotacja?',
  mission: 'Czym się zajmujecie – jaka jest Wasza misja w jednym, dwóch zdaniach?',
  targetGroups: 'Dla kogo działacie na co dzień?',
  activities: 'Jakie działania prowadzicie regularnie?',
  previousProjects: 'Jakie projekty zrealizowaliście wcześniej (nazwa, rok, efekt)?',
  members: 'Ile osób liczy Wasza organizacja lub grupa?',
  volunteers: 'Ilu wolontariuszy zaangażuje się w projekt?',
  employees: 'Ile osób zatrudniacie?',
  annualBudget: 'Jaki był Wasz roczny budżet w ostatnim roku (w zł)?',
  equipment: 'Jakim sprzętem lub zasobami już dysponujecie?',
  ownContributionDetails: 'Na czym będzie polegał Wasz wkład własny (np. praca wolontariuszy, sala, sprzęt)?',
  projectTitle: 'Jak brzmi tytuł projektu?',
  projectProblem: 'Jaki problem lub potrzebę rozwiązuje projekt?',
  projectActivities: 'Jakie działania zaplanowaliście w projekcie?',
  projectBeneficiaries: 'Kto skorzysta z projektu?',
  projectImpact: 'Co się zmieni dzięki projektowi?',
  projectBudget: 'Ile wyniesie całkowity koszt projektu (w zł)?',
  fundingNeeded: 'O jaką kwotę dofinansowania chcecie wnioskować (w zł)?',
  projectLocation: 'Gdzie będzie realizowany projekt?',
  projectDurationMonths: 'Ile miesięcy potrwa projekt?',
  projectParticipants: 'Ile osób weźmie udział w projekcie?',
  projectStart: 'Kiedy chcecie rozpocząć projekt (miesiąc i rok)?',
}
export const NUMERIC_PROFILE_KEYS = new Set<keyof OrgProfile>(['members', 'volunteers', 'employees', 'annualBudget', 'projectBudget', 'fundingNeeded', 'projectDurationMonths', 'projectParticipants'])
/** Pola profilu, na które można odpowiedzieć jednym polem tekstowym bezpośrednio przy polu wniosku. */
export const inlineAnswerable = (k: string): k is keyof OrgProfile => k in PROFILE_QUESTIONS && k !== 'projectStart'

/** „[UZUPEŁNIJ: liczba uczestników warsztatów]” → „Ile osób weźmie udział w warsztatach?” – proste reguły, bez zgadywania treści. */
export function questionize(raw: string): string {
  const t = raw.trim().replace(/[.:;]+$/, '')
  if (/\?$/.test(t)) return t
  const low = t.toLowerCase()
  let m: RegExpMatchArray | null
  if ((m = low.match(/^liczba (dzieci|osób|uczestnik\w*|odbiorc\w*|wolontariusz\w*|godzin|spotkań|warsztatów|zajęć)\s*(.*)$/))) return `Ile ${m[1].startsWith('uczestnik') ? 'osób' : m[1].startsWith('odbiorc') ? 'odbiorców' : m[1].startsWith('wolontariusz') ? 'wolontariuszy' : m[1]} ${m[2] ? `(${m[2]}) ` : ''}przewidujecie w projekcie?`.replace(/\s+/g, ' ')
  if ((m = low.match(/^(data|termin)\s+(.*)$/))) return `Kiedy ${m[2]}?`
  if ((m = low.match(/^(miejsce|lokalizacja)\s+(.*)$/))) return `Gdzie ${m[2]}?`
  if ((m = low.match(/^(kwota|koszt|wartość)\s+(.*)$/))) return `Jaka jest ${m[1]} ${m[2]} (w zł)?`
  if ((m = low.match(/^(nazwa|imię i nazwisko)\s+(.*)$/))) return `Jak brzmi ${m[1]} ${m[2]}?`
  if ((m = low.match(/^(opis|lista)\s+(.*)$/))) return `Opisz krótko: ${m[2]}.`
  return `${t.charAt(0).toUpperCase()}${t.slice(1)} – uzupełnij tę informację.`
}
