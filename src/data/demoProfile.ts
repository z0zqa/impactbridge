import type { OrgProfile } from '@/types'
import { monthFromToday } from '@/lib/format'

export const EMPTY_PROFILE: OrgProfile = {
  name: '', orgType: '', legalStatus: '', registrationNumber: '', city: '', voivodeship: '', country: '', website: '',
  address: '', nip: '', regon: '', email: '', phone: '', representatives: '', contactPerson: '', bankAccount: '',
  mission: '', areas: [], targetGroups: '', activities: '', previousProjects: '',
  members: null, volunteers: null, employees: null, annualBudget: null, equipment: '',
  ownContribution: '', ownContributionDetails: '',
  projectTitle: '', projectProblem: '', projectActivities: '', projectBeneficiaries: '', projectImpact: '',
  projectBudget: null, fundingNeeded: null, projectLocation: '', projectDurationMonths: null, projectParticipants: null, projectStart: '',
}

/**
 * Scenariusz demo: czworo sąsiadów chce zamienić nieużywany kiosk
 * w darmową pracownię naprawy rowerów dla dzieci.
 * Uwaga: celowo NIE zawiera niektórych informacji (np. tytułu prawnego do kiosku,
 * dokładnej liczby dzieci, partnera), aby pokazać oznaczenia „Do weryfikacji”.
 */
export const DEMO_PROFILE: OrgProfile = {
  name: 'Sąsiedzka Pracownia Rowerowa',
  orgType: 'grupa_nieformalna',
  legalStatus: 'Grupa nieformalna – 4 osoby pełnoletnie, brak osobowości prawnej',
  registrationNumber: '',
  city: 'Łódź, osiedle Teofilów',
  voivodeship: 'łódzkie',
  website: 'facebook.com/pracownia-rowerowa-demo',
  // Dane formalne celowo puste – pokazują, czego brakuje do formularzy (agregacja informacji).
  address: '', nip: '', regon: '', email: '', phone: '',
  representatives: '', contactPerson: '', bankAccount: '',
  mission:
    'Chcemy, żeby dzieci z naszego osiedla miały bezpieczne miejsce, w którym nauczą się samodzielnie dbać o rower, spędzą czas aktywnie i poznają sąsiadów.',
  areas: ['dzieci', 'edukacja', 'spolecznosc', 'mobilnosc'],
  targetGroups: 'Dzieci w wieku 8–14 lat z osiedla Teofilów i ich rodzice',
  activities:
    'Od wiosny raz w tygodniu naprawiamy rowery dzieci z sąsiedztwa na podwórku przy bloku. Pomagamy przy przebitych dętkach, łańcuchach i hamulcach.',
  previousProjects:
    'Nie realizowaliśmy jeszcze projektów grantowych. Zorganizowaliśmy dwa sąsiedzkie dni naprawy rowerów na podwórku.',
  members: 4,
  volunteers: 6,
  employees: 0,
  annualBudget: null,
  equipment: 'Podstawowe narzędzia rowerowe (klucze, łyżki do opon, pompki, stojak serwisowy), prywatne zasoby członków grupy.',
  ownContribution: 'niefinansowy',
  ownContributionDetails: 'Praca wolontariuszy przy prowadzeniu warsztatów oraz użyczenie własnych narzędzi – szacunkowo 4 000 zł.',
  projectTitle: 'Kiosk Naprawczy – darmowa pracownia rowerowa dla dzieci',
  projectProblem:
    'Na osiedlu nie ma miejsca, w którym dzieci mogłyby bezpiecznie i bezpłatnie naprawić rower ani nauczyć się podstaw jego obsługi. Wiele rowerów stoi zepsutych w piwnicach, a dzieci spędzają czas głównie przed ekranem. Nieużywany kiosk przy skwerze niszczeje.',
  projectActivities:
    'Remont i adaptacja nieużywanego kiosku na pracownię; zakup narzędzi i części; cotygodniowe warsztaty naprawy rowerów dla dzieci; dyżury samodzielnej naprawy; sąsiedzki festyn rowerowy na zakończenie projektu.',
  projectBeneficiaries:
    'Dzieci w wieku 8–14 lat z osiedla Teofilów. Kilkoro dzieci już zgłosiło chęć udziału w warsztatach.',
  projectImpact:
    'Dzieci nauczą się samodzielnie naprawiać rowery, częściej będą wybierać rower jako środek transportu, a osiedle zyska nowe miejsce spotkań sąsiedzkich.',
  projectBudget: 39000,
  fundingNeeded: 35000,
  projectLocation: 'Łódź, osiedle Teofilów – nieużywany kiosk przy skwerze',
  projectDurationMonths: 8,
  projectParticipants: null, // nie podano – formularze pokażą to jako brak
  projectStart: monthFromToday(4),
}
