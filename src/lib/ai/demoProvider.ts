import type { FeedbackItem, OrgProfile, SectionId } from '@/types'
import { SECTION_BY_ID } from '@/data/sections'
import { ORG_TYPE_LABELS, OWN_CONTRIBUTION_LABELS } from '@/lib/labels'
import { addMonths, formatMonth, formatPLN } from '@/lib/format'
import { priorityHits } from '@/lib/matching'
import { evaluateSectionPractices } from '@/lib/practices'
import { type AssistantContext, type AssistantProvider, FILL_RE, VERIFY_RE, fill, verify } from './types'

/**
 * DEMONSTRACYJNY ASYSTENT – bez modelu AI.
 * Treści powstają z szablonów wypełnianych WYŁĄCZNIE danymi z profilu i regulaminu naboru.
 * Zasady bezpieczeństwa (te same obowiązują przyszły model LLM – patrz docs/ARCHITECTURE.md):
 *  • nie wymyślamy doświadczenia, liczb, beneficjentów, rezultatów, finansów ani partnerstw,
 *  • brakujące dane → znacznik [UZUPEŁNIJ: …],
 *  • twierdzenia wymagające potwierdzenia → znacznik [DO WERYFIKACJI: …],
 *  • nie zakładamy spełnienia wymogów formalnych.
 */

// Krótkie opóźnienie, aby akcje były czytelne podczas prezentacji (pomijane w testach).
const wait = (ms: number) => new Promise((r) => setTimeout(r, import.meta.env.MODE === 'test' ? 0 : ms))

const splitItems = (s: string) =>
  s.split(/[;\n]+/).map((x) => x.trim().replace(/^[-•\d.)\s]+/, '').replace(/\.$/, '')).filter(Boolean)

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)

function val(p: OrgProfile, key: keyof OrgProfile, label: string, missing: string[]): string {
  const v = p[key]
  if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) {
    missing.push(label)
    return fill(label)
  }
  return String(v)
}

function num(n: number | null, label: string, missing: string[]) {
  if (n == null) {
    missing.push(label)
    return fill(label)
  }
  return String(n)
}

// ---------------- Uzupełnij z profilu ----------------

function fromProfile(ctx: AssistantContext): { content: string; missing: string[] } {
  const p = ctx.profile
  const m: string[] = []
  const s = ctx.sectionId
  switch (s) {
    case 'title':
      return { content: val(p, 'projectTitle', 'tytuł projektu', m), missing: m }
    case 'problem':
      return { content: `${val(p, 'projectProblem', 'opis problemu', m)}\n\nGrupa, której dotyczy problem: ${val(p, 'targetGroups', 'grupy docelowe', m)}.`, missing: m }
    case 'objectives':
      return { content: `Oczekiwana zmiana: ${val(p, 'projectImpact', 'oczekiwany wpływ społeczny', m)}\n\nMisja: ${val(p, 'mission', 'misja organizacji', m)}`, missing: m }
    case 'target':
      return { content: `${val(p, 'projectBeneficiaries', 'beneficjenci projektu', m)}\n\nGrupy docelowe: ${val(p, 'targetGroups', 'grupy docelowe', m)}.`, missing: m }
    case 'activities': {
      const items = splitItems(p.projectActivities)
      if (!items.length) return { content: fill('planowane działania'), missing: ['planowane działania'] }
      return { content: items.map((x, i) => `${i + 1}. ${cap(x)}`).join('\n'), missing: m }
    }
    case 'timeline': {
      const start = p.projectStart ? formatMonth(p.projectStart) : (m.push('data rozpoczęcia'), fill('data rozpoczęcia'))
      const dur = num(p.projectDurationMonths, 'czas trwania (mies.)', m)
      const end = p.projectStart && p.projectDurationMonths ? formatMonth(addMonths(p.projectStart, p.projectDurationMonths - 1)) : fill('data zakończenia')
      return { content: `Planowany początek: ${start}\nCzas trwania: ${dur} mies.\nPlanowane zakończenie: ${end}`, missing: m }
    }
    case 'results':
      return { content: val(p, 'projectImpact', 'oczekiwany wpływ społeczny', m), missing: m }
    case 'team':
      return {
        content: [
          `Członkowie: ${num(p.members, 'liczba członków', m)}, wolontariusze: ${num(p.volunteers, 'liczba wolontariuszy', m)}, pracownicy: ${num(p.employees, 'liczba pracowników', m)}.`,
          `Zasoby: ${val(p, 'equipment', 'sprzęt i infrastruktura', m)}`,
          `Doświadczenie: ${val(p, 'previousProjects', 'dotychczasowe projekty', m)}`,
        ].join('\n'),
        missing: m,
      }
    case 'budget': {
      const own = p.projectBudget != null && p.fundingNeeded != null ? formatPLN(p.projectBudget - p.fundingNeeded) : fill('wartość wkładu własnego')
      return {
        content: [
          `Całkowity budżet projektu: ${p.projectBudget != null ? formatPLN(p.projectBudget) : (m.push('budżet całkowity'), fill('budżet całkowity'))}`,
          `Wnioskowana kwota: ${p.fundingNeeded != null ? formatPLN(p.fundingNeeded) : (m.push('wnioskowana kwota'), fill('wnioskowana kwota'))}`,
          `Wkład własny: ${own}${p.ownContribution && p.ownContribution !== 'nie_wiem' ? ` – ${OWN_CONTRIBUTION_LABELS[p.ownContribution].replace(/^Tak – /, '')}` : ''}`,
          p.ownContributionDetails ? `Opis wkładu: ${p.ownContributionDetails}` : '',
        ].filter(Boolean).join('\n'),
        missing: m,
      }
    }
    case 'summary':
      return { content: [p.projectTitle && `${p.projectTitle}.`, p.projectProblem, p.projectActivities && `Działania: ${p.projectActivities}`, p.projectBeneficiaries && `Odbiorcy: ${p.projectBeneficiaries}`, p.projectLocation && `Miejsce: ${p.projectLocation}.`].filter(Boolean).join('\n\n') || fill('opis projektu'), missing: m }
    case 'volunteering':
      return { content: `Wolontariusze: ${num(p.volunteers, 'liczba wolontariuszy', m)}.${p.activities ? `\n\nDotychczasowe działania wolontariuszy: ${p.activities}` : ''}`, missing: m }
    case 'community':
      return { content: `Członkowie inicjatywy: ${num(p.members, 'liczba członków', m)}, wolontariusze: ${num(p.volunteers, 'liczba wolontariuszy', m)}.${p.activities ? `\n\nDotychczasowe działania z mieszkańcami: ${p.activities}` : ''}`, missing: m }
    case 'otherFunding':
      return {
        content: p.projectBudget != null && p.fundingNeeded != null
          ? `Całkowity budżet: ${formatPLN(p.projectBudget)}; wnioskowana kwota: ${formatPLN(p.fundingNeeded)}; wkład własny: ${formatPLN(p.projectBudget - p.fundingNeeded)}.${p.ownContributionDetails ? ` ${p.ownContributionDetails}` : ''}`
          : fill('budżet i wkład własny'),
        missing: m,
      }
    case 'indicators':
    case 'sustainability':
    case 'risks':
    case 'partners':
    case 'management':
    case 'communication':
    case 'equality':
    case 'accessibility':
    case 'environment':
    case 'sdg':
      return { content: '', missing: [`Profil nie zawiera informacji dla sekcji „${SECTION_BY_ID[s].title}”. Użyj „Przygotuj propozycję odpowiedzi” lub napisz odpowiedź samodzielnie.`] }
  }
}

// ---------------- Przygotuj propozycję odpowiedzi ----------------

function draft(ctx: AssistantContext): { content: string; missing: string[] } {
  const { profile: p, opportunity: o } = ctx
  const m: string[] = []
  const items = splitItems(p.projectActivities)
  const partnerNeeded = o.eligibleApplicants.find((e) => e.type === p.orgType)?.mode === 'with_partner'
  const textLc = [p.projectProblem, p.projectActivities, p.projectImpact].join(' ').toLowerCase()
  const priority = o.priorities.find((pr) => priorityHits(pr, textLc) >= 2)

  switch (ctx.sectionId) {
    case 'summary':
      return {
        content: [
          `${val(p, 'projectTitle', 'tytuł', m)} – ${val(p, 'projectBeneficiaries', 'odbiorcy', m).replace(/\.$/, '')}.`,
          `Problem: ${val(p, 'projectProblem', 'problem', m)}`,
          `Co zrobimy: ${items.length ? items.join('; ') : fill('działania')}.`,
          `Gdzie: ${val(p, 'projectLocation', 'miejsce realizacji', m)}.`,
          `Zmiana: ${val(p, 'projectImpact', 'oczekiwana zmiana', m)}`,
        ].join('\n\n'),
        missing: m,
      }

    case 'volunteering':
      return {
        content: [
          `Planowana liczba wolontariuszy: ${num(p.volunteers, 'liczba wolontariuszy', m)} (według profilu).`,
          `Co będą robić: ${fill('konkretne role, np. prowadzenie warsztatów, dyżury w pracowni, organizacja festynu')}`,
          `Jak ich zaprosimy: ${fill('kanały i sposób zaproszenia')}`,
          `Przygotowanie i wsparcie: ${fill('np. spotkanie wprowadzające, opiekun wolontariuszy, podziękowanie i zaświadczenia')}`,
          'Formalności: z wolontariuszami zawrzemy porozumienia (przy świadczeniach dłuższych niż 30 dni – w formie pisemnej), a przy krótszych zapewnimy ubezpieczenie NNW.',
        ].join('\n'),
        missing: m,
      }

    case 'community':
      return {
        content: [
          `W projekt zaangażowani są członkowie inicjatywy (według profilu: ${num(p.members, 'liczba członków', m)}) i wolontariusze (${num(p.volunteers, 'liczba wolontariuszy', m)}).`,
          p.activities ? `Dotychczasowe działania z mieszkańcami: ${p.activities}` : '',
          `Udział mieszkańców w planowaniu: ${fill('np. spotkanie lub ankieta przed startem – tylko jeśli planujecie')}`,
          `Udział w realizacji: ${fill('np. rodzice jako wolontariusze, sąsiedzi przy remoncie')}`,
          `Udział w utrzymaniu efektów: ${fill('kto i jak')}`,
        ].filter(Boolean).join('\n\n'),
        missing: m,
      }

    case 'partners':
      return {
        content: partnerNeeded
          ? `Ten nabór wymaga zarejestrowanej organizacji partnerskiej.\nPartner: ${fill('nazwa organizacji')} · rola na etapie przygotowania, realizacji i rozliczenia: ${fill('rola')}\n${verify('pisemna zgoda partnera i podział obowiązków')}`
          : fill('partnerzy, którzy faktycznie zgodzili się współpracować, i rola każdego z nich – jeśli nie macie partnerów, wpisz „nie dotyczy”'),
        missing: m,
      }

    case 'management':
      return {
        content: [
          `Koordynacja: ${fill('rola osoby koordynującej i jej doświadczenie')}.`,
          `Podejmowanie decyzji: ${fill('np. zespół na comiesięcznym spotkaniu')}.`,
          `Monitorowanie: ${fill('jak sprawdzacie postęp działań, wskaźników i wydatków względem budżetu')}.`,
          `Dokumentacja i rozliczenie: ${fill('kto prowadzi dokumentację i rozlicza grant')}.`,
          partnerNeeded ? `Współpraca z partnerem przy rozliczeniu: ${fill('podział obowiązków')}.` : '',
        ].filter(Boolean).join('\n'),
        missing: m,
      }

    case 'communication':
      return {
        content: [
          `Kanały: ${p.website ? `${p.website}, ` : ''}${fill('np. plakaty na osiedlu, szkoła, grupa mieszkańców')}.`,
          `Do kogo kierujemy komunikację: ${fill('uczestnicy, rodzice, mieszkańcy, lokalne media')}.`,
          'Materiały projektu oznaczymy informacją o źródle finansowania zgodnie z wymogami grantodawcy.',
        ].join('\n'),
        missing: m,
      }

    case 'equality':
      return {
        content: [
          `Rekrutacja i udział: ${fill('jak zapewnicie równy dostęp, np. zaproszenie skierowane do dziewcząt i chłopców, godziny dogodne dla rodzin')}.`,
          `Dane uczestników z podziałem na płeć: ${fill('czy i jak będziecie je zbierać')}.`,
          verify('jeśli w grupie docelowej występuje nierówność (np. mniejszy udział dziewcząt), opisz ją i działania wyrównujące – wyłącznie na podstawie rzeczywistej wiedzy'),
        ].join('\n\n'),
        missing: m,
      }

    case 'accessibility':
      return {
        content: [
          `Miejsce realizacji: ${val(p, 'projectLocation', 'miejsce realizacji', m)}.`,
          `Dostępność architektoniczna: ${fill('czy są progi lub schody, jak zapewnicie dostęp')}.`,
          `Dostępność informacyjna: ${fill('np. czytelne plakaty, informacja dla rodziców')}.`,
          `Usprawnienia na prośbę uczestników: ${fill('jakie')}.`,
        ].join('\n'),
        missing: m,
      }

    case 'environment': {
      const repair = /napraw/i.test(p.projectActivities + p.projectTitle)
      const bike = /rower/i.test(p.projectActivities + p.projectTitle)
      const lines = [
        repair ? 'Projekt opiera się na naprawie zamiast wyrzucania – przedłuża życie sprzętu (na podstawie opisu projektu).' : '',
        bike ? 'Promuje rower jako codzienny środek transportu (na podstawie opisu projektu).' : '',
        `Materiały i odpady: ${fill('np. części używane, segregacja, ograniczenie jednorazowych materiałów')}.`,
        verify('wpisz tylko praktyki, które faktycznie zastosujecie'),
      ]
      return { content: lines.filter(Boolean).join('\n'), missing: m }
    }

    case 'sdg': {
      const map: [RegExp, string][] = [
        [/edukacja|dzieci|mlodziez/, 'Cel 4 – Dobra jakość edukacji'],
        [/zdrowie|sport|seniorzy/, 'Cel 3 – Dobre zdrowie i jakość życia'],
        [/wlaczenie/, 'Cel 10 – Mniej nierówności'],
        [/spolecznosc|mobilnosc|kultura/, 'Cel 11 – Zrównoważone miasta i społeczności'],
        [/srodowisko/, 'Cel 13 – Działania w dziedzinie klimatu'],
      ]
      const areas = p.areas.join(' ')
      const goals = map.filter(([re]) => re.test(areas)).map(([, g]) => g)
      if (partnerNeeded) goals.push('Cel 17 – Partnerstwa na rzecz celów')
      return {
        content: [
          ...(goals.length ? goals.map((g) => `• ${g}: ${fill('jak dokładnie projekt się do tego przyczynia')}`) : [fill('cele Agendy 2030 związane z projektem')]),
          verify('cele dobrano na podstawie obszarów z profilu – zostaw tylko te z realnym związkiem'),
        ].join('\n'),
        missing: m,
      }
    }

    case 'otherFunding':
      return {
        content: [
          p.projectBudget != null && p.fundingNeeded != null
            ? `Całkowity budżet: ${formatPLN(p.projectBudget)}; wnioskowana kwota: ${formatPLN(p.fundingNeeded)}; wkład własny: ${formatPLN(p.projectBudget - p.fundingNeeded)}${p.ownContributionDetails ? ` (${p.ownContributionDetails.replace(/\.$/, '')})` : ''}.`
            : fill('budżet całkowity, kwota wnioskowana i wkład własny'),
          `Inne źródła: ${fill('źródło i kwota lub „brak”')}`,
        ].join('\n'),
        missing: m,
      }

    case 'title':
      return { content: p.projectTitle || fill('krótki tytuł projektu – co powstanie i dla kogo'), missing: p.projectTitle ? [] : ['tytuł projektu'] }

    case 'problem':
      // Dobre praktyki: wyjaśnij skąd wiesz o problemie i łącz trzy rodzaje źródeł (Podręcznik PROO, s. 15).
      return {
        content: [
          val(p, 'projectProblem', 'opis problemu', m),
          `Problem dotyczy przede wszystkim grupy: ${val(p, 'targetGroups', 'grupa, której dotyczy problem', m).replace(/\.$/, '')}. Występuje w miejscu realizacji projektu: ${val(p, 'projectLocation', 'miejsce realizacji', m)}.`,
          [
            'Skąd wiemy o problemie:',
            `• Nasze doświadczenie: ${p.activities ? p.activities.replace(/\.$/, '') + '.' : fill('co zaobserwowaliście w swojej dotychczasowej działalności')}`,
            `• Dane: ${fill('konkretne liczby ze źródłem, np. dane gminy lub szkoły, raport – tylko jeśli je macie')}`,
            `• Głos odbiorców: ${fill('z kim i z iloma osobami rozmawialiście, kiedy i jak – co mówili')}`,
          ].join('\n'),
          `Dlaczego problem się utrzymuje: ${fill('przyczyny, np. brak miejsca, koszty, brak wiedzy')} · Skutki, jeśli nic się nie zmieni: ${fill('dla odbiorców i okolicy')}`,
          `Komplementarność: ${fill('jak projekt uzupełnia inne działania w okolicy – Wasze lub innych podmiotów; czego dziś brakuje')}`,
          priority ? `Projekt odpowiada na priorytet programu: „${priority}”.` : `Związek z priorytetami programu: ${fill('który priorytet programu realizuje projekt')}`,
          verify('jeśli podajesz skalę problemu (liczby, odsetki) – wpisz tylko dane, które możesz potwierdzić źródłem'),
        ].join('\n\n'),
        missing: m,
      }

    case 'objectives': {
      // Formuła celu z wniosku o mikrodotację: „Wzrost [czego] wśród [ilu] [kogo] … w okresie … poprzez [działanie]”.
      const period = p.projectStart && p.projectDurationMonths ? `od ${formatMonth(p.projectStart)} do ${formatMonth(addMonths(p.projectStart, p.projectDurationMonths - 1))}` : fill('okres')
      const who = p.targetGroups ? p.targetGroups.replace(/\.$/, '').toLowerCase() : fill('kogo')
      const objectives = items.length
        ? items.slice(0, 3).map((x, i) => `${i + 1}. ${fill('wzrost czego, np. umiejętności, aktywności')} wśród ${fill('ilu')} – ${who} – w okresie ${period} poprzez: ${x.toLowerCase()}`).join('\n')
        : fill('maks. 3 cele szczegółowe')
      return {
        content: [
          `Cel główny:\nCelem głównym projektu jest ${fill('jedno zdanie: jaka zmiana nastąpi dla grupy docelowej – odpowiedź na problem z diagnozy')}.`,
          `Oczekiwana zmiana: ${val(p, 'projectImpact', 'oczekiwany wpływ', m)}`,
          `Cele szczegółowe:\n${objectives}`,
        ].join('\n\n'),
        missing: m,
      }
    }

    case 'target': {
      const free = /bezpłatn|darmow|nieodpłatn/i.test([p.projectTitle, p.projectActivities, p.projectBeneficiaries, p.mission].join(' '))
      return {
        content: [
          `Odbiorcy projektu: ${val(p, 'projectBeneficiaries', 'opis beneficjentów', m)}`,
          `Planowana liczba uczestników: ${fill('liczba uczestników – nie podano w profilu')}`,
          `Potrzeby i bariery odbiorców: ${fill('czego im brakuje i co utrudnia udział')}`,
          `Rekrutacja: informację przekażemy przez ${fill('kanały, np. plakaty na osiedlu, szkoła, media społecznościowe')}. Jeśli chętnych będzie więcej niż miejsc, zdecyduje ${fill('kryterium, np. kolejność zgłoszeń')}.`,
          `Dostępność: ${free ? 'udział w działaniach jest bezpłatny (zgodnie z opisem projektu). ' : ''}${fill('jak zapewnicie udział osobom z mniejszymi szansami – np. godziny, miejsce, brak opłat, pomoc w dotarciu')}`,
          verify('zasady rekrutacji i ewentualne kryteria pierwszeństwa'),
        ].join('\n\n'),
        missing: m,
      }
    }

    case 'activities': {
      if (!items.length) return { content: fill('lista planowanych działań'), missing: ['planowane działania'] }
      // Dobre praktyki: działania w logicznej kolejności, każde odniesione do potrzeby, z metodą i osobą odpowiedzialną (PROO s. 16–17).
      // wskazówki („przy każdym działaniu podaj…”) nie trafiają do treści wniosku – zamieniamy je na pytania przy działaniach
      const list = items.map((x, i) => { const a = `„${cap(x).slice(0, 60)}”`; return `${i + 1}. ${cap(x)}\n   ${fill(`na jaką potrzebę z diagnozy odpowiada działanie ${a}`)} · ${fill(`jak będzie prowadzone działanie ${a}: dla ilu osób, w jakie dni i godziny`)} · ${fill(`kto poprowadzi działanie ${a} (rola, kwalifikacje)`)}` }).join('\n')
      const hasClosing = items.some((x) => /podsumow|festyn|prezentac|upowszechn|zakończen/i.test(x))
      const closing = hasClosing ? '' : `\n\n${verify('dobra praktyka: zaplanuj etap podsumowania i podzielenia się rezultatami, jeśli go przewidujecie')}`
      const vol = p.volunteers != null ? `\n\nDziałania będą prowadzone z udziałem wolontariuszy (według profilu: ${p.volunteers} osób).` : ''
      return { content: list + vol + closing, missing: m }
    }

    case 'timeline': {
      if (!p.projectStart || !p.projectDurationMonths || !items.length) {
        if (!p.projectStart) m.push('data rozpoczęcia')
        if (!p.projectDurationMonths) m.push('czas trwania')
        return { content: `Okres realizacji: ${fill('miesiąc rozpoczęcia i zakończenia')}\n\n${fill('rozkład działań w czasie')}`, missing: m }
      }
      const N = p.projectDurationMonths
      const end = addMonths(p.projectStart, N - 1)
      const lines: string[] = []
      const prep = Math.max(1, Math.round(N / 4))
      items.forEach((x, i) => {
        let from = 1, to = N
        if (i === 0) to = prep
        else if (i === items.length - 1 && items.length > 2) from = to = N
        else if (i === 1 && items.length > 3) to = prep + 1
        else from = Math.min(N, prep + 1)
        const range = from === to ? formatMonth(addMonths(p.projectStart, from - 1)) : `${formatMonth(addMonths(p.projectStart, from - 1))} – ${formatMonth(addMonths(p.projectStart, to - 1))}`
        lines.push(`• ${range}: ${x}`)
      })
      const fits = end <= o.latestEnd
      return {
        content: [
          `Okres realizacji: ${formatMonth(p.projectStart)} – ${formatMonth(end)} (${N} mies.).`,
          lines.join('\n'),
          fits ? `Projekt kończy się przed najpóźniejszym terminem wskazanym w programie (${formatMonth(o.latestEnd)}).` : verify(`zakończenie projektu wykracza poza termin programu (${formatMonth(o.latestEnd)})`),
          verify('rozkład działań w czasie jest propozycją – dostosuj go do realnych możliwości zespołu; czas na działanie nie powinien być ani za krótki, ani sztucznie wydłużony'),
        ].join('\n\n'),
        missing: m,
      }
    }

    case 'results': {
      const lines = items.length ? items.map((x) => `• ${cap(x)}: ${fill('wartość, np. liczba spotkań / uczestników')}`).join('\n') : fill('rezultaty twarde')
      return {
        content: [
          `Bezpośrednie efekty (produkty):\n${lines}`,
          `Zmiana społeczna (co się zmieni, dlaczego i z jakim skutkiem):\n${val(p, 'projectImpact', 'oczekiwany wpływ', m)}\nDlaczego dzięki projektowi: ${fill('mechanizm zmiany')} · Skutki: ${fill('dla uczestników i społeczności')}`,
          `Rezultat jakościowy: ${fill('np. wzrost umiejętności uczestników mierzony krótkim testem lub ankietą przed i po zajęciach')}`,
          `Wpływ na naszą inicjatywę i społeczność: ${fill('nowe umiejętności i kontakty zespołu; efekt dla okolicy')}`,
          `Wykorzystanie rezultatów po projekcie: ${fill('jak efekty posłużą dalszej działalności')}`,
        ].join('\n\n'),
        missing: m,
      }
    }

    case 'indicators': {
      // Dobre praktyki: wskaźnik na każde działanie, wartość bazowa i docelowa, źródło danych, min. jeden jakościowy, bez zakładania 100% (PROO s. 17–19).
      const rows = [
        'Wskaźniki produktu (co zrobimy) – wskaźnik i jednostka · wartość bazowa → docelowa (bazowa zwykle 0 przy nowym działaniu) · źródło:',
        ...(items.length ? items : ['działania projektu']).map((x, i) => `${i + 1}. ${cap(x)}: ${fill('wskaźnik, jedn.')} · ${fill('bazowa → docelowa')} · ${fill('źródło')}`),
        'Wskaźniki rezultatu (co się zmieni):',
        `1. Liczba uczestników, którzy ukończyli zajęcia · osoba · ${fill('bazowa → docelowa')} · lista obecności`,
        `2. Wzrost umiejętności uczestników (jakościowy) · ${fill('bazowa → docelowa, realny odsetek')} · źródło: test lub ankieta przed i po zajęciach, uzupełnione rozmowami`,
      ]
      return {
        content: [...rows, '', verify('wartości docelowe muszą być realne i spójne z sekcją „Oczekiwane rezultaty” – po podpisaniu umowy będą zobowiązaniem')].join('\n'),
        missing: m,
      }
    }

    case 'sustainability':
      return {
        content: [
          `Włączenie rezultatów w stałą działalność: po zakończeniu finansowania ${p.name || 'nasza inicjatywa'} planuje ${fill('jak działania staną się regularne – np. stałe dyżury wolontariuszy')}.`,
          `Za sprzęt i miejsce po zakończeniu projektu będzie odpowiadać: ${fill('osoba lub organizacja')}; koszty utrzymania pokryjemy z: ${fill('źródło, np. składki, zbiórki, darowizny')}.`,
          `Ewaluacja: ${fill('jak ocenicie efekty – np. ankieta oraz rozmowy z wybranymi uczestnikami i prowadzącymi')}`,
          `Upowszechnianie i promocja: ${fill('jak podzielicie się rezultatami – np. media społecznościowe, spotkanie z mieszkańcami')}. Materiały projektu oznaczymy informacją o źródle finansowania zgodnie z wymogami grantodawcy.`,
          verify('prawo do korzystania z miejsca realizacji po zakończeniu projektu'),
          p.mission ? `Kontynuacja wynika z misji inicjatywy: ${p.mission}` : '',
        ].filter(Boolean).join('\n\n'),
        missing: m,
      }

    case 'team': {
      const firstTime = /nie realizowali|brak doświadczenia|pierwsz/i.test(p.previousProjects) || !p.previousProjects.trim()
      const lines = [
        `Projekt realizuje ${p.name || fill('nazwa organizacji')} (${p.orgType ? ORG_TYPE_LABELS[p.orgType].toLowerCase() : fill('forma prawna')}).`,
        `Zasoby ludzkie: ${num(p.members, 'liczba członków', m)} członków, ${num(p.volunteers, 'liczba wolontariuszy', m)} wolontariuszy, ${num(p.employees, 'liczba pracowników', m)} pracowników.`,
        `Role (bez nazwisk – rola i kwalifikacje):\n• Koordynator – ${fill('doświadczenie i kwalifikacje w kilku zdaniach lub wymagania')}\n• Osoby prowadzące zajęcia – ${fill('umiejętności potrzebne do prowadzenia działań')}\n• Rozliczenia i dokumentacja – ${fill('kto i z jakim doświadczeniem')}`,
        `Zasoby materialne: ${val(p, 'equipment', 'sprzęt i zasoby', m)}`,
        `Zasoby finansowe: ${p.annualBudget != null ? `roczny budżet ok. ${formatPLN(p.annualBudget)}.` : fill('źródła finansowania działalności, jeśli są')}`,
        `Współpraca: ${fill('z kim faktycznie współpracujecie – jeśli z nikim, pomiń')}`,
        `Doświadczenie: ${val(p, 'previousProjects', 'doświadczenie', m)}${firstTime && p.activities ? ` Doświadczenie przydatne w projekcie: ${p.activities}` : ''} Dorobek z datami i liczbą uczestników: ${fill('np. miesiąc i rok – wydarzenie, liczba osób')}`,
        `Zarządzanie: decyzje podejmuje ${fill('kto i w jaki sposób, np. zespół na comiesięcznym spotkaniu')}; postęp działań, wskaźników i budżetu będziemy monitorować ${fill('jak i jak często')}.`,
      ]
      if (partnerNeeded) lines.push(`Organizacja partnerska (wnioskodawca): ${fill('nazwa partnera')} ${verify('pisemna zgoda partnera i podział obowiązków')}`)
      return { content: lines.join('\n\n'), missing: m }
    }

    case 'budget': {
      const own = p.projectBudget != null && p.fundingNeeded != null ? formatPLN(p.projectBudget - p.fundingNeeded) : fill('wkład własny')
      const costLines = items.length ? items.map((x) => `• ${cap(x)}: ${fill('jedn. × ilość × cena')} = ${fill('kwota')} – ${fill('co obejmuje, źródło ceny')}`).join('\n') : fill('kategorie kosztów')
      const warnings: string[] = []
      const actLc = p.projectActivities.toLowerCase()
      const remontIneligible = /remont|adaptac/.test(actLc) && o.ineligibleCosts.some((c) => /remont/i.test(c))
      if (remontIneligible) warnings.push(`Źródło finansowania prac remontowych (koszt niekwalifikowany w tym naborze): ${fill('inne źródło, np. środki własne, sponsor, inny grant')}`)
      else if (/remont|adaptac|moderniz/.test(actLc)) warnings.push(verify('prace remontowe lub adaptacyjne mogą być wydatkiem majątkowym – sprawdź, czy regulamin je dopuszcza i czy wymaga wkładu własnego'))
      const inkindNeeded = o.ownContribution.required || /punktowan/i.test(o.ownContribution.note)
      if (inkindNeeded && ['niefinansowy', 'oba'].includes(p.ownContribution)) warnings.push(`Wycena wkładu niefinansowego: ${fill('liczba godzin pracy wolontariuszy × stawka, wartość użyczonego sprzętu wg ceny wynajmu')}. Pracę wolontariuszy udokumentujemy porozumieniami wolontariackimi.`)
      if (o.sectionGuidance.budget) warnings.push(`Wymóg programu: ${o.sectionGuidance.budget}`)
      return {
        content: [
          `Całkowity koszt projektu: ${p.projectBudget != null ? formatPLN(p.projectBudget) : (m.push('budżet całkowity'), fill('budżet całkowity'))}; wnioskowana dotacja: ${p.fundingNeeded != null ? formatPLN(p.fundingNeeded) : (m.push('wnioskowana kwota'), fill('wnioskowana kwota'))}; wkład własny: ${own}${p.ownContributionDetails ? ` (${p.ownContributionDetails.replace(/\.$/, '')})` : ''}.`,
          `Koszty w podziale na działania:\n${costLines}`,
          `Stawki: ${fill('podstawa – np. rozeznanie cenowe, oferty wykonawców, cenniki')}`,
          `VAT: ${fill('czy możecie odzyskać VAT – od tego zależy, czy kwoty podajecie brutto czy netto')}`,
          ...warnings,
          `Zgodność z katalogiem kosztów kwalifikowanych: ${verify('porównaj każdą pozycję z listą kosztów kwalifikowanych w regulaminie i upewnij się, że żaden wydatek nie jest finansowany podwójnie')}`,
        ].join('\n\n'),
        missing: m,
      }
    }

    case 'risks': {
      // Dobre praktyki: identyfikacja, prawdopodobieństwo, zapobieganie i reakcja (PROO s. 22–23).
      const r = (n: number, risk: string, act: string, prevent: string, react: string) =>
        `${n}. ${risk} (dotyczy: ${act})\n   Prawdopodobieństwo: ${fill('niskie/średnie/wysokie')} · waga skutków: ${fill('niska/średnia/wysoka')} · Zapobieganie: ${prevent} · Reakcja, jeśli wystąpi: ${react}`
      // tylko ryzyka wynikające z działań zapisanych w profilu – bez założeń o remontach, zajęciach czy plenerze
      const acts = [p.projectActivities, p.projectTitle].join(' ').toLowerCase()
      const list: string[] = []
      if (/remont|adaptac|zakup|sprzęt|wyposaż|budow/.test(acts)) list.push(r(list.length + 1, 'Opóźnienie prac przygotowawczych lub zakupów', 'działania z remontem lub zakupami', 'rezerwa czasowa, wczesne zapytania ofertowe', 'przesunięcie kolejnych działań w harmonogramie'))
      if (/zajęci|warsztat|szkoleni|kurs|spotka|edukac|program/.test(acts)) list.push(r(list.length + 1, 'Niższa niż planowana liczba uczestników', 'zajęcia, szkolenia lub programy edukacyjne', 'kilka kanałów rekrutacji, dogodne terminy', 'dodatkowa rekrutacja lub zmiana formy'))
      if (p.volunteers || /wolontari/.test(acts)) list.push(r(list.length + 1, 'Rezygnacja wolontariuszy', 'działania z udziałem wolontariuszy', 'podział zadań, osoby rezerwowe', 'zastępstwo osób rezerwowych'))
      if (/plener|festyn|na zewnątrz|park|skwer/.test(acts)) list.push(r(list.length + 1, 'Niekorzystna pogoda', 'działania na zewnątrz', 'plan w pomieszczeniu', 'zmiana miejsca lub terminu'))
      if (!list.length) m.push('Jakie realne ryzyka mogą utrudnić realizację Waszych działań i jak im zapobiegniecie?')
      return {
        content: [
          ...list,
          list.length ? fill('Czy są inne ryzyka specyficzne dla Waszego projektu (np. bezpieczeństwo uczestników, ochrona danych, współpraca z partnerami)?') : '',
          /remont|adaptac|lokal|kiosk|pomieszcz/.test(acts) ? verify('zgoda właściciela / zarządcy miejsca realizacji – ustal ją przed złożeniem wniosku') : '',
        ].filter(Boolean).join('\n'),
        missing: m,
      }
    }
  }
}

// ---------------- Sprawdź wymagania ----------------

const stripMarks = (s: string) => s.replace(FILL_RE, '').replace(VERIFY_RE, '')
const hasNumber = (s: string) => /\d/.test(stripMarks(s))

function checkReq(ctx: AssistantContext): FeedbackItem[] {
  const def = SECTION_BY_ID[ctx.sectionId]
  const ans = ctx.answer.trim()
  const lc = stripMarks(ans).toLowerCase()
  const out: FeedbackItem[] = []
  if (!ans) {
    return [{ status: 'brak', label: 'Brak odpowiedzi', explanation: 'Sekcja jest pusta.', suggestion: 'Użyj „Uzupełnij z profilu” lub „Przygotuj propozycję odpowiedzi”.' }]
  }
  for (const r of def.rubric) {
    const okKw = r.keywords.length === 0 || r.keywords.some((k) => lc.includes(k.toLowerCase()))
    const okNum = !r.needsNumber || hasNumber(ans)
    out.push(okKw && okNum
      ? { status: 'ok', label: r.label, explanation: 'Odpowiedź zawiera ten element.' }
      : { status: 'popraw', label: r.label, explanation: r.needsNumber && !okNum ? 'Brakuje konkretnych wartości liczbowych.' : 'Nie znaleziono tego elementu w odpowiedzi.', suggestion: r.suggestion })
  }
  for (const c of ctx.opportunity.evaluationCriteria.filter((c) => c.sections.includes(ctx.sectionId))) {
    const hits = c.keywords.filter((k) => lc.includes(k.toLowerCase()))
    out.push(hits.length
      ? { status: 'ok', label: `Kryterium oceny: ${c.name} (${c.maxPoints} pkt)`, explanation: `Odpowiedź odnosi się do kryterium (znalezione pojęcia: ${hits.slice(0, 3).join(', ')}).` }
      : { status: 'popraw', label: `Kryterium oceny: ${c.name} (${c.maxPoints} pkt)`, explanation: `Odpowiedź nie odnosi się wyraźnie do tego kryterium. ${c.description}`, suggestion: `Dodaj zdanie pokazujące, jak projekt realizuje kryterium „${c.name}”.` })
  }
  const guidance = ctx.opportunity.sectionGuidance[ctx.sectionId]
  if (guidance) out.push({ status: 'weryfikacja', label: 'Wskazówka z regulaminu naboru', explanation: guidance, suggestion: 'Sprawdź, czy odpowiedź uwzględnia tę wskazówkę.' })
  if (ans.length > def.charLimit) out.push({ status: 'popraw', label: 'Limit znaków', explanation: `Odpowiedź ma ${ans.length} znaków, limit to ${def.charLimit}.`, suggestion: 'Skróć odpowiedź – usuń powtórzenia i ogólniki.' })
  const nFill = (ans.match(FILL_RE) || []).length
  if (nFill) out.push({ status: 'brak', label: 'Niewypełnione miejsca', explanation: `W odpowiedzi jest ${nFill} znaczników [UZUPEŁNIJ].`, suggestion: 'Zastąp znaczniki prawdziwymi informacjami.' })
  // Dobre praktyki z poradników dla wnioskodawców (z podaniem źródła).
  out.push(...evaluateSectionPractices({ ...ctx }))
  return out
}

// ---------------- Wskaż braki ----------------

function profileNumbers(p: OrgProfile): Set<string> {
  const all = Object.values(p).map((v) => (Array.isArray(v) ? v.join(' ') : String(v ?? ''))).join(' ')
  const set = new Set<string>()
  for (const n of all.replace(/\s(?=\d{3}\b)/g, '').match(/\d+([.,]\d+)?/g) || []) set.add(n.replace(',', '.'))
  // kwoty pochodne (wkład własny)
  if (p.projectBudget != null && p.fundingNeeded != null) set.add(String(p.projectBudget - p.fundingNeeded))
  return set
}

const RISKY_CLAIMS: { re: RegExp; label: string; check: (p: OrgProfile) => boolean }[] = [
  { re: /wieloletni|bogate doświadczenie|duże doświadczenie|doświadczon/i, label: 'Twierdzenie o doświadczeniu organizacji', check: (p) => !/nie realizowali|brak|nie mamy/i.test(p.previousProjects) && !!p.previousProjects },
  { re: /\bpartner|we współpracy z|współpracujemy/i, label: 'Wzmianka o partnerstwie lub współpracy', check: () => false },
  { re: /badania (pokazują|wskazują)|statystyki|według danych|\d+\s?%/i, label: 'Dane statystyczne lub wyniki badań', check: () => false },
  { re: /gwarant|na pewno|wszyscy|każde dziecko/i, label: 'Bardzo kategoryczne twierdzenie', check: () => false },
]

const ATTACHMENT_HINTS: Partial<Record<SectionId, RegExp>> = {
  budget: /budżet|kosztorys|wkład/i,
  team: /porozumienie|oświadczenie|statut|krs|sprawozdanie/i,
  sustainability: /zgoda/i,
  activities: /zgoda|zdjęcia/i,
}

function gaps(ctx: AssistantContext): FeedbackItem[] {
  const ans = ctx.answer.trim()
  const def = SECTION_BY_ID[ctx.sectionId]
  const out: FeedbackItem[] = []
  if (!ans) out.push({ status: 'brak', label: 'Brak odpowiedzi', explanation: 'Sekcja jest pusta – wniosek nie może zostać złożony bez tej części.', suggestion: 'Zacznij od „Przygotuj propozycję odpowiedzi”.' })

  for (const m of ans.match(FILL_RE) || []) {
    out.push({ status: 'brak', label: 'Brakująca informacja', explanation: m.slice(1, -1).replace(/^UZUPEŁNIJ:\s*/, ''), suggestion: 'Wpisz tę informację w odpowiedzi (i najlepiej także w profilu, aby wykorzystać ją w kolejnych wnioskach).' })
  }
  for (const m of ans.match(VERIFY_RE) || []) {
    out.push({ status: 'weryfikacja', label: 'Wymaga weryfikacji', explanation: m.slice(1, -1).replace(/^DO WERYFIKACJI:\s*/, ''), suggestion: 'Potwierdź informację, a następnie usuń znacznik.' })
  }

  // Liczby z profilu i z regulaminu naboru uznajemy za udokumentowane źródłem.
  const known = profileNumbers(ctx.profile)
  for (const n of JSON.stringify(ctx.opportunity).match(/\d+([.,]\d+)?/g) || []) known.add(n.replace(',', '.'))
  // Progi wynikające z przepisów (np. 30 dni przy porozumieniu z wolontariuszem, 90 dni i 10 000 zł w trybie art. 19a).
  for (const n of ['30', '90', '10000', '20000']) known.add(n)
  const clean = stripMarks(ans).replace(/Cel \d+/g, '').replace(/(\d)\s(?=\d{3}\b)/g, '$1')
  const nums = Array.from(new Set((clean.match(/\d+([.,]\d+)?/g) || []).map((n) => n.replace(',', '.'))))
  const unsupported = nums.filter((n) => !known.has(n) && !/^(19|20)\d{2}$/.test(n) && Number(n) > 12)
  if (unsupported.length) {
    out.push({ status: 'weryfikacja', label: 'Liczby spoza profilu', explanation: `Wartości ${unsupported.slice(0, 5).map((n) => `„${n}”`).join(', ')} nie występują w profilu organizacji.`, suggestion: 'Upewnij się, że te liczby są prawdziwe i możliwe do udokumentowania. Jeśli tak – dodaj je do profilu.' })
  }

  for (const c of RISKY_CLAIMS) {
    if (c.re.test(stripMarks(ans)) && !c.check(ctx.profile)) {
      out.push({ status: 'weryfikacja', label: c.label, explanation: 'Profil organizacji nie potwierdza tego twierdzenia.', suggestion: 'Zostaw je tylko, jeśli jest prawdziwe i możesz je udokumentować.' })
    }
  }

  const hint = ATTACHMENT_HINTS[ctx.sectionId]
  if (hint) {
    for (const d of ctx.opportunity.requiredDocuments.filter((d) => d.mandatory && hint.test(d.name))) {
      const st = ctx.draft.attachments[d.id]
      if (st !== 'gotowy' && st !== 'nie_dotyczy') out.push({ status: 'brak', label: 'Brakujący załącznik', explanation: d.name, suggestion: 'Przygotuj dokument i oznacz go jako gotowy na liście załączników.' })
    }
  }

  const lc = stripMarks(ans).toLowerCase()
  for (const c of ctx.opportunity.evaluationCriteria.filter((c) => c.sections.includes(ctx.sectionId))) {
    if (ans && !c.keywords.some((k) => lc.includes(k.toLowerCase())))
      out.push({ status: 'popraw', label: 'Pominięte kryterium oceny', explanation: `Odpowiedź nie odnosi się do kryterium „${c.name}” (${c.maxPoints} pkt).`, suggestion: c.description || 'Dodaj odniesienie do tego kryterium.' })
  }

  if (ans.length > def.charLimit) out.push({ status: 'popraw', label: 'Przekroczony limit znaków', explanation: `${ans.length} / ${def.charLimit} znaków.`, suggestion: 'Skróć odpowiedź.' })

  // Niespełnione dobre praktyki traktujemy jako braki do uzupełnienia.
  if (ans) out.push(...evaluateSectionPractices({ ...ctx }).filter((f) => f.status !== 'ok'))

  if (!out.length) out.push({ status: 'ok', label: 'Nie wykryto braków', explanation: 'Heurystyka demonstracyjna nie znalazła braków. Przeczytaj odpowiedź jeszcze raz przed złożeniem wniosku.' })
  return out
}

export const demoProvider: AssistantProvider = {
  id: 'demo-templates',
  label: 'Tryb demonstracyjny (szablony, bez modelu AI)',
  isDemo: true,
  async fillFromProfile(ctx) { await wait(250); return fromProfile(ctx) },
  async draftAnswer(ctx) { await wait(600); return draft(ctx) },
  async checkRequirements(ctx) { await wait(350); return checkReq(ctx) },
  async findGaps(ctx) { await wait(350); return gaps(ctx) },
}
