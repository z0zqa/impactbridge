import type { FeedbackItem, OrgProfile, SectionId } from '@/types'
import { SECTION_BY_ID } from '@/data/sections'
import { ORG_TYPE_LABELS, OWN_CONTRIBUTION_LABELS } from '@/lib/labels'
import { addMonths, formatMonth, formatPLN } from '@/lib/format'
import { priorityHits } from '@/lib/matching'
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
    case 'indicators':
    case 'sustainability':
    case 'risks':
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
    case 'title':
      return { content: p.projectTitle || fill('krótki tytuł projektu – co powstanie i dla kogo'), missing: p.projectTitle ? [] : ['tytuł projektu'] }

    case 'problem':
      return {
        content: [
          val(p, 'projectProblem', 'opis problemu', m),
          `Problem dotyczy przede wszystkim grupy: ${val(p, 'targetGroups', 'grupa, której dotyczy problem', m).replace(/\.$/, '')}. Występuje w miejscu realizacji projektu: ${val(p, 'projectLocation', 'miejsce realizacji', m)}.`,
          `Skąd wiemy o problemie: ${fill('źródła wiedzy – np. rozmowy z rodzicami, obserwacje, liczba zgłoszeń, ankieta')}`,
          priority ? `Projekt odpowiada na priorytet programu: „${priority}”.` : `Związek z priorytetami programu: ${fill('który priorytet programu realizuje projekt')}`,
          verify('jeśli podajesz skalę problemu (liczby, odsetki) – wpisz tylko dane, które możesz potwierdzić źródłem'),
        ].join('\n\n'),
        missing: m,
      }

    case 'objectives': {
      const objectives = items.length
        ? items.slice(0, 4).map((x, i) => `${i + 1}. ${cap(x)} – ${fill('mierzalny efekt i termin')}`).join('\n')
        : fill('2–4 cele szczegółowe')
      return {
        content: [
          `Cel główny:\nCelem głównym projektu jest ${fill('jedno zdanie: jaka zmiana nastąpi dla grupy docelowej')}.`,
          `Podpowiedź z profilu (oczekiwana zmiana): ${val(p, 'projectImpact', 'oczekiwany wpływ', m)}`,
          `Cele szczegółowe:\n${objectives}`,
        ].join('\n\n'),
        missing: m,
      }
    }

    case 'target':
      return {
        content: [
          `Odbiorcy projektu: ${val(p, 'projectBeneficiaries', 'opis beneficjentów', m)}`,
          `Planowana liczba uczestników: ${fill('liczba uczestników – nie podano w profilu')}`,
          `Rekrutacja: informację o projekcie przekażemy przez ${fill('kanały rekrutacji, np. plakaty na osiedlu, szkoła, grupa mieszkańców w mediach społecznościowych')}. Udział będzie bezpłatny.`,
          verify('zasady rekrutacji i ewentualne kryteria pierwszeństwa'),
        ].join('\n\n'),
        missing: m,
      }

    case 'activities': {
      if (!items.length) return { content: fill('lista planowanych działań'), missing: ['planowane działania'] }
      const list = items.map((x, i) => `${i + 1}. ${cap(x)}\n   Kto odpowiada: ${fill('osoba / rola')} · Częstotliwość lub termin: ${fill('np. raz w tygodniu, 2 godz.')}`).join('\n')
      const vol = p.volunteers != null ? `\n\nDziałania będą prowadzone z udziałem wolontariuszy (według profilu: ${p.volunteers} osób).` : ''
      return { content: list + vol, missing: m }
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
          verify('rozkład działań w czasie jest propozycją – dostosuj go do realnych możliwości zespołu'),
        ].join('\n\n'),
        missing: m,
      }
    }

    case 'results': {
      const lines = items.length ? items.map((x) => `• ${cap(x)}: ${fill('wartość, np. liczba spotkań / uczestników')}`).join('\n') : fill('rezultaty twarde')
      return {
        content: [`Rezultaty twarde (produkty):\n${lines}`, `Rezultaty miękkie (zmiana społeczna) – na podstawie profilu:\n${val(p, 'projectImpact', 'oczekiwany wpływ', m)}`].join('\n\n'),
        missing: m,
      }
    }

    case 'indicators':
      return {
        content: [
          'Wskaźnik · wartość docelowa · źródło weryfikacji',
          `1. Liczba uczestników działań · ${fill('wartość')} · listy obecności`,
          `2. Liczba zrealizowanych zajęć / spotkań · ${fill('wartość')} · dziennik zajęć, dokumentacja zdjęciowa`,
          `3. Odsetek uczestników deklarujących nabycie nowych umiejętności · ${fill('wartość %')} · ankieta na zakończenie projektu`,
          verify('wartości docelowe muszą być realne i spójne z sekcją „Oczekiwane rezultaty”'),
        ].join('\n'),
        missing: m,
      }

    case 'sustainability':
      return {
        content: [
          `Po zakończeniu finansowania ${p.name || 'nasza inicjatywa'} planuje kontynuować działania w następujący sposób: ${fill('jak – np. dyżury wolontariuszy, opłaty symboliczne, wsparcie lokalnych partnerów')}.`,
          `Za sprzęt i miejsce po zakończeniu projektu będzie odpowiadać: ${fill('osoba lub organizacja')}.`,
          verify('prawo do korzystania z miejsca realizacji po zakończeniu projektu'),
          p.mission ? `Kontynuacja wynika z misji inicjatywy: ${p.mission}` : '',
        ].filter(Boolean).join('\n\n'),
        missing: m,
      }

    case 'team': {
      const lines = [
        `Projekt realizuje ${p.name || fill('nazwa organizacji')} (${p.orgType ? ORG_TYPE_LABELS[p.orgType].toLowerCase() : fill('forma prawna')}).`,
        `Zespół: ${num(p.members, 'liczba członków', m)} członków, ${num(p.volunteers, 'liczba wolontariuszy', m)} wolontariuszy, ${num(p.employees, 'liczba pracowników', m)} pracowników.`,
        `Podział ról: koordynator – ${fill('imię i nazwisko')}; osoby prowadzące zajęcia – ${fill('imiona i nazwiska')}; rozliczenia – ${fill('osoba')}.`,
        `Zasoby własne: ${val(p, 'equipment', 'sprzęt i zasoby', m)}`,
        `Dotychczasowe doświadczenie: ${val(p, 'previousProjects', 'doświadczenie', m)}`,
      ]
      if (partnerNeeded) lines.push(`Organizacja partnerska (wnioskodawca): ${fill('nazwa partnera')} ${verify('pisemna zgoda partnera i podział obowiązków')}`)
      return { content: lines.join('\n\n'), missing: m }
    }

    case 'budget': {
      const own = p.projectBudget != null && p.fundingNeeded != null ? formatPLN(p.projectBudget - p.fundingNeeded) : fill('wkład własny')
      const costLines = items.length ? items.map((x) => `• ${cap(x)}: ${fill('kwota')}`).join('\n') : fill('kategorie kosztów')
      const warnings: string[] = []
      const actLc = p.projectActivities.toLowerCase()
      if (/remont|adaptac/.test(actLc) && o.ineligibleCosts.some((c) => /remont/i.test(c)))
        warnings.push(verify('regulamin wskazuje prace remontowe jako koszt niekwalifikowany – sprawdź, czy remont kiosku można sfinansować z innego źródła'))
      if (o.sectionGuidance.budget) warnings.push(`Wymóg programu: ${o.sectionGuidance.budget}`)
      return {
        content: [
          `Całkowity koszt projektu: ${p.projectBudget != null ? formatPLN(p.projectBudget) : (m.push('budżet całkowity'), fill('budżet całkowity'))}; wnioskowana dotacja: ${p.fundingNeeded != null ? formatPLN(p.fundingNeeded) : (m.push('wnioskowana kwota'), fill('wnioskowana kwota'))}; wkład własny: ${own}${p.ownContributionDetails ? ` (${p.ownContributionDetails.replace(/\.$/, '')})` : ''}.`,
          `Koszty w podziale na działania:\n${costLines}`,
          `Zgodność z katalogiem kosztów kwalifikowanych: ${verify('porównaj każdą pozycję z listą kosztów kwalifikowanych w regulaminie')}`,
          ...warnings,
        ].join('\n\n'),
        missing: m,
      }
    }

    case 'risks':
      return {
        content: [
          '1. Opóźnienie przygotowania miejsca lub zakupów – ograniczanie: rezerwa czasowa w harmonogramie, wcześniejsze zapytania ofertowe.',
          '2. Niższa niż zakładana frekwencja – ograniczanie: rekrutacja przez kilka kanałów, dopasowanie godzin zajęć do uczestników.',
          '3. Rezygnacja części wolontariuszy – ograniczanie: lista osób rezerwowych, podział zadań na kilka osób.',
          '4. Niekorzystna pogoda przy działaniach na zewnątrz – ograniczanie: plan alternatywny w pomieszczeniu.',
          `5. ${verify('brak zgody właściciela / zarządcy miejsca realizacji – ustal to przed złożeniem wniosku')}`,
        ].join('\n'),
        missing: m,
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
  const clean = stripMarks(ans).replace(/(\d)\s(?=\d{3}\b)/g, '$1')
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
