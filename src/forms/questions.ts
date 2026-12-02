import { bilingual, tr } from '@/lib/edition'
import type { OrgProfile } from '@/types'

/**
 * Naturalne pytania o brakujące dane profilu – zamiast technicznego „[UZUPEŁNIJ: …]” użytkownik dostaje
 * konkretne pytanie, na które może od razu odpowiedzieć (odpowiedź trafia do profilu organizacji).
 */
export const PROFILE_QUESTIONS: Partial<Record<keyof OrgProfile, string>> = bilingual<keyof OrgProfile & string>({
  name: ['Jak nazywa się Wasza organizacja lub grupa?', 'What is the name of your organisation or group?'],
  legalStatus: ['Jaką formę prawną macie (np. stowarzyszenie, fundacja, grupa nieformalna)?', 'What is your legal form (e.g. association, foundation, informal group)?'],
  registrationNumber: ['Jaki jest Wasz numer KRS lub w innym rejestrze?', 'What is your registration number?'],
  city: ['W jakiej miejscowości działacie?', 'In which town or city do you work?'],
  address: ['Jaki jest adres siedziby lub adres do korespondencji?', 'What is your registered or postal address?'],
  nip: ['Jaki jest NIP organizacji?', 'What is the organisation’s tax number?'],
  regon: ['Jaki jest REGON organizacji?', 'What is the organisation’s statistical number (REGON)?'],
  email: ['Na jaki adres e-mail grantodawca ma się kontaktować?', 'Which e-mail address should the funder use?'],
  phone: ['Jaki numer telefonu podać do kontaktu?', 'Which phone number should be given for contact?'],
  representatives: ['Kto jest upoważniony do podpisania wniosku i umowy w imieniu organizacji?', 'Who is authorised to sign the application and agreement for the organisation?'],
  contactPerson: ['Kto będzie osobą do kontaktu w sprawie wniosku?', 'Who will be the contact person for the application?'],
  bankAccount: ['Na jaki rachunek bankowy ma trafić dotacja?', 'Which bank account should the grant be paid into?'],
  mission: ['Czym się zajmujecie – jaka jest Wasza misja w jednym, dwóch zdaniach?', 'What do you do – what is your mission in one or two sentences?'],
  targetGroups: ['Dla kogo działacie na co dzień?', 'Who do you work for day to day?'],
  activities: ['Jakie działania prowadzicie regularnie?', 'What activities do you run regularly?'],
  previousProjects: ['Jakie projekty zrealizowaliście wcześniej (nazwa, rok, efekt)?', 'What projects have you carried out before (name, year, result)?'],
  members: ['Ile osób liczy Wasza organizacja lub grupa?', 'How many people are in your organisation or group?'],
  volunteers: ['Ilu wolontariuszy zaangażuje się w projekt?', 'How many volunteers will take part in the project?'],
  employees: ['Ile osób zatrudniacie?', 'How many people do you employ?'],
  annualBudget: ['Jaki był Wasz roczny budżet w ostatnim roku (w zł)?', 'What was your annual budget last year?'],
  equipment: ['Jakim sprzętem lub zasobami już dysponujecie?', 'What equipment or resources do you already have?'],
  ownContributionDetails: ['Na czym będzie polegał Wasz wkład własny (np. praca wolontariuszy, sala, sprzęt)?', 'What will your own contribution consist of (e.g. volunteer work, a room, equipment)?'],
  projectTitle: ['Jak brzmi tytuł projektu?', 'What is the project title?'],
  projectProblem: ['Jaki problem lub potrzebę rozwiązuje projekt?', 'What problem or need does the project address?'],
  projectActivities: ['Jakie działania zaplanowaliście w projekcie?', 'What activities have you planned in the project?'],
  projectBeneficiaries: ['Kto skorzysta z projektu?', 'Who will benefit from the project?'],
  projectImpact: ['Co się zmieni dzięki projektowi?', 'What will change thanks to the project?'],
  projectBudget: ['Ile wyniesie całkowity koszt projektu (w zł)?', 'What will the total project cost be?'],
  fundingNeeded: ['O jaką kwotę dofinansowania chcecie wnioskować (w zł)?', 'How much funding do you want to apply for?'],
  projectLocation: ['Gdzie będzie realizowany projekt?', 'Where will the project take place?'],
  projectDurationMonths: ['Ile miesięcy potrwa projekt?', 'How many months will the project last?'],
  projectParticipants: ['Ile osób weźmie udział w projekcie?', 'How many people will take part in the project?'],
  projectStart: ['Kiedy chcecie rozpocząć projekt (miesiąc i rok)?', 'When do you want to start the project (month and year)?'],
} as Record<keyof OrgProfile & string, [string, string]>)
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
  return `${t.charAt(0).toUpperCase()}${t.slice(1)} – ${tr('uzupełnij tę informację', 'please provide this information')}.`
}
