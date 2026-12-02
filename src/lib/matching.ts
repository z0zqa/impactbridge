import { currency, tr } from '@/lib/edition'
import { formatMoney } from '@/lib/currency/format'
import { locale } from '@/lib/edition'
import type { EligibilityCheck, MatchResult, Opportunity, OrgProfile, ScoreComponent } from '@/types'
import { AREA_LABELS, ORG_TYPE_LABELS } from './labels'
import { addMonths, daysUntil, formatMonth, formatPLN } from './format'

/**
 * Przejrzysty mechanizm dopasowania.
 *
 * 1) WYNIK DOPASOWANIA (0–100) mierzy TRAFNOŚĆ naboru – nie jest gwarancją
 *    kwalifikowalności ani otrzymania grantu.
 *      tematyka 40 · status prawny 20 · geografia 15 · kwota 15 · harmonogram 10
 * 2) WYMOGI FORMALNE są oceniane OSOBNO jako: spełnione / do weryfikacji / niespełnione.
 *    Brak informacji w profilu → zawsze „do weryfikacji”, nigdy „spełnione”.
 */

const norm = (s: string) => s.toLowerCase()

function projectText(p: OrgProfile) {
  return norm(
    [p.mission, p.activities, p.projectTitle, p.projectProblem, p.projectActivities, p.projectBeneficiaries, p.projectImpact, p.targetGroups].join(' '),
  )
}

export function matchOpportunity(p: OrgProfile, o: Opportunity): MatchResult {
  const components: ScoreComponent[] = []
  const reasons: string[] = []
  const checks: EligibilityCheck[] = []
  const nextSteps: string[] = []

  // ---------- 1. Tematyka (40) ----------
  const overlap = p.areas.filter((a) => o.areas.includes(a))
  const areaPts = p.areas.length === 0 || o.areas.length === 0 ? 0 : Math.min(1, overlap.length / Math.min(3, o.areas.length)) * 28
  const text = projectText(p)
  const kwHits = o.keywords.filter((k) => text.includes(norm(k)))
  const kwPts = Math.min(1, kwHits.length / 4) * 12
  const themePts = Math.round(areaPts + kwPts)
  components.push({
    id: 'tematyka', label: 'Dopasowanie tematyczne', points: themePts, max: 40,
    explanation:
      o.unknown?.includes('tematyka')
        ? 'Rekord z bazy wiedzy nie ma przypisanych obszarów tematycznych – oceń zgodność z priorytetami programu samodzielnie.'
        : p.areas.length === 0
        ? 'Nie wybrano obszarów działalności w profilu.'
        : overlap.length
          ? `Wspólne obszary: ${overlap.map((a) => AREA_LABELS[a]).join(', ')}${kwHits.length ? `; zbieżne słowa kluczowe w opisie projektu: ${kwHits.length}` : ''}.`
          : 'Brak wspólnych obszarów tematycznych.',
  })
  if (overlap.length) reasons.push(`Program wspiera obszary, w których działacie: ${overlap.map((a) => AREA_LABELS[a].toLowerCase()).join(', ')}.`)
  const matchedPriorities = o.priorities.filter((pr) => priorityHits(pr, text) >= 2)
  if (matchedPriorities.length) reasons.push(`Opis Waszego projektu odpowiada priorytetom: „${matchedPriorities.slice(0, 2).join('”, „')}”.`)

  // ---------- 2. Status prawny (20) ----------
  const entry = p.orgType ? o.eligibleApplicants.find((e) => e.type === p.orgType) : undefined
  let legalPts = 0
  if (!p.orgType) {
    checks.push({ id: 'legal', label: 'Forma prawna wnioskodawcy', status: 'do_weryfikacji', mandatory: true, detail: 'Nie podano formy prawnej w profilu – nie można ocenić, czy możecie aplikować.', source: 'profil' })
    nextSteps.push('Uzupełnij formę prawną w profilu organizacji.')
  } else if (!entry && o.unknown?.includes('wnioskodawcy')) {
    legalPts = 10
    checks.push({ id: 'legal', label: 'Forma prawna wnioskodawcy', status: 'do_weryfikacji', mandatory: true, detail: 'Dokumenty w bazie wiedzy nie określają uprawnionych wnioskodawców – sprawdź regulamin lub przewodnik programu.', source: 'regulamin' })
  } else if (!entry || entry.mode === 'not_eligible') {
    checks.push({ id: 'legal', label: 'Forma prawna wnioskodawcy', status: 'niespelnione', mandatory: true, detail: `Forma „${ORG_TYPE_LABELS[p.orgType]}” nie jest uprawniona do składania wniosków w tym naborze.${entry?.note ? ' ' + entry.note : ''}`, source: 'regulamin' })
  } else if (entry.mode === 'with_partner') {
    legalPts = 10
    checks.push({ id: 'legal', label: 'Forma prawna wnioskodawcy', status: 'do_weryfikacji', mandatory: true, detail: `Możecie uczestniczyć tylko z organizacją partnerską. ${entry.note ?? ''}`.trim(), source: 'regulamin' })
    nextSteps.push('Znajdź zarejestrowaną organizację partnerską (fundację lub stowarzyszenie) i uzyskaj jej pisemną zgodę na złożenie wniosku.')
  } else if (/zarejestrowan\p{L}* (przed|do)/iu.test(entry.note ?? '') && !p.registry?.fields?.registeredAt?.length) {
    // warunek daty rejestracji – bez daty z KRS nie potwierdzamy go
    legalPts = 14
    checks.push({ id: 'legal', label: 'Forma prawna i data rejestracji', status: 'do_weryfikacji', mandatory: true, detail: `${ORG_TYPE_LABELS[p.orgType]} może składać wniosek samodzielnie, ale obowiązuje warunek: ${entry.note} Data rejestracji organizacji nie została potwierdzona w KRS.`, source: 'profil + regulamin' })
    nextSteps.push('Sprawdź datę wpisu organizacji do KRS (odpis z KRS) i porównaj z warunkiem naboru.')
  } else {
    legalPts = 20
    checks.push({ id: 'legal', label: 'Forma prawna wnioskodawcy', status: 'spelnione', mandatory: true, detail: `${ORG_TYPE_LABELS[p.orgType]} może składać wniosek samodzielnie.${entry.note ? ' Warunek: ' + entry.note : ''}`, source: 'profil + regulamin' })
    if (p.orgType === 'grupa_nieformalna') reasons.push('Grupy nieformalne mogą składać wnioski samodzielnie.')
  }
  components.push({ id: 'status_prawny', label: 'Status prawny', points: legalPts, max: 20, explanation: checks[checks.length - 1].detail })

  // ---------- 3. Geografia (15) ----------
  let geoPts = 0
  if (o.unknown?.includes('geografia')) {
    geoPts = 7
    checks.push({ id: 'geo', label: 'Obszar realizacji', status: 'do_weryfikacji', mandatory: true, detail: o.geography.note || 'Brak informacji o obszarze w bazie wiedzy.', source: 'regulamin' })
  } else if (o.geography.scope === 'cała Polska') {
    geoPts = 15
    checks.push({ id: 'geo', label: 'Obszar realizacji', status: 'spelnione', mandatory: true, detail: 'Nabór obejmuje całą Polskę.', source: 'regulamin' })
  } else if (!p.voivodeship) {
    geoPts = 7
    checks.push({ id: 'geo', label: 'Obszar realizacji', status: 'do_weryfikacji', mandatory: true, detail: `${o.geography.note} W profilu nie podano województwa.`, source: 'profil + regulamin' })
    nextSteps.push('Podaj województwo w profilu organizacji.')
  } else if (o.geography.voivodeships?.includes(p.voivodeship)) {
    geoPts = 15
    checks.push({ id: 'geo', label: 'Obszar realizacji', status: 'spelnione', mandatory: true, detail: `Województwo ${p.voivodeship} jest objęte naborem.`, source: 'profil + regulamin' })
    reasons.push(`Nabór jest skierowany do Waszego regionu (woj. ${p.voivodeship}).`)
  } else if (!o.geography.voivodeships?.length) {
    // brak listy województw = tryb dostępny w każdej gminie/powiecie (np. art. 19a) – do sprawdzenia lokalnie, nie wykluczenie
    geoPts = 10
    checks.push({ id: 'geo', label: 'Obszar realizacji', status: 'do_weryfikacji', mandatory: true, detail: `${o.geography.note.replace(/[.\s]*$/, '')}. Wniosek składacie w samorządzie, na którego terenie realizujecie projekt (woj. ${p.voivodeship}).`, source: 'profil + regulamin' })
  } else {
    checks.push({ id: 'geo', label: 'Obszar realizacji', status: 'niespelnione', mandatory: true, detail: `${o.geography.note.replace(/[.\s]*$/, '')}. Wasz projekt: woj. ${p.voivodeship} – poza obszarem naboru.`, source: 'profil + regulamin' })
  }
  components.push({ id: 'geografia', label: 'Geografia', points: geoPts, max: 15, explanation: checks[checks.length - 1].detail })

  // ---------- 4. Kwota (15) ----------
  let amountPts = 0
  const need = p.fundingNeeded
  const range = `${formatMoney(o.minGrant, o.currency ?? 'PLN')} – ${formatMoney(o.maxGrant, o.currency ?? 'PLN')}`
  if (o.unknown?.includes('kwota')) {
    amountPts = 7
    checks.push({ id: 'amount', label: 'Wnioskowana kwota', status: 'do_weryfikacji', mandatory: true, detail: o.currency === 'EUR' ? `Kwoty programu są w EUR (${o.maxGrant ? `do ${o.maxGrant.toLocaleString(locale())} EUR` : 'brak zakresu'}) – aplikacja nie przelicza walut; porównaj budżet samodzielnie.` : 'Dokumenty w bazie wiedzy nie podają zakresu kwot – sprawdź ogłoszenie naboru.', source: 'regulamin' })
  } else if ((o.currency ?? 'PLN') !== currency() && need != null && need > 0) {
    // potrzeba w walucie budżetu organizacji (np. EUR), program w innej walucie (np. PLN) – bez porównywania kwot w różnych walutach
    amountPts = 7
    checks.push({ id: 'amount', label: tr('Wnioskowana kwota', 'Requested amount'), status: 'do_weryfikacji', mandatory: true, detail: tr(`Zakres dotacji: ${range}; Wasza potrzeba: ${formatPLN(need)}. Kwoty są w różnych walutach – porównaj je po aktualnym kursie.`, `Grant range: ${range}; your need: ${formatPLN(need)}. The amounts are in different currencies – compare them at the current rate.`), source: 'profil + regulamin' })
  } else if (need == null || need <= 0) {
    amountPts = 7
    checks.push({ id: 'amount', label: 'Wnioskowana kwota', status: 'do_weryfikacji', mandatory: true, detail: `Zakres dotacji: ${range}. Nie podano potrzebnej kwoty w profilu.`, source: 'profil + regulamin' })
    nextSteps.push('Określ w profilu, jakiej kwoty dofinansowania potrzebujecie.')
  } else if (need >= o.minGrant && need <= o.maxGrant) {
    amountPts = 15
    checks.push({ id: 'amount', label: 'Wnioskowana kwota', status: 'spelnione', mandatory: true, detail: `${formatPLN(need)} mieści się w zakresie ${range}.`, source: 'profil + regulamin' })
    reasons.push(`Potrzebna kwota (${formatPLN(need)}) mieści się w zakresie dotacji.`)
  } else if (need > o.maxGrant) {
    amountPts = Math.round(15 * (o.maxGrant / need) * 0.6)
    checks.push({ id: 'amount', label: 'Wnioskowana kwota', status: 'niespelnione', mandatory: true, detail: `${formatPLN(need)} przekracza maksymalną dotację (${formatMoney(o.maxGrant, o.currency ?? 'PLN')}).`, source: 'profil + regulamin' })
    nextSteps.push(`Ogranicz zakres projektu do maks. ${formatMoney(o.maxGrant, o.currency ?? 'PLN')} albo potraktuj ten nabór jako uzupełniające źródło finansowania części działań.`)
  } else {
    amountPts = 8
    checks.push({ id: 'amount', label: 'Wnioskowana kwota', status: 'niespelnione', mandatory: true, detail: `${formatPLN(need)} jest poniżej minimalnej dotacji (${formatMoney(o.minGrant, o.currency ?? 'PLN')}).`, source: 'profil + regulamin' })
    nextSteps.push(`Minimalna dotacja to ${formatMoney(o.minGrant, o.currency ?? 'PLN')} – rozważ rozszerzenie projektu.`)
  }
  components.push({ id: 'kwota', label: 'Kwota', points: amountPts, max: 15, explanation: checks[checks.length - 1].detail })

  // ---------- 5. Harmonogram i termin (10) ----------
  let timePts = 0
  const days = daysUntil(o.deadline)
  if (o.unknown?.includes('termin') && o.status !== 'zamkniety') {
    timePts += 3
    checks.push({ id: 'deadline', label: 'Termin naboru', status: 'do_weryfikacji', mandatory: true, detail: 'Dokumenty w bazie wiedzy nie podają terminu naboru – sprawdź ogłoszenie.', source: 'regulamin' })
  } else if (o.status === 'zamkniety' || days < 0) {
    checks.push({ id: 'deadline', label: 'Termin naboru', status: 'niespelnione', mandatory: true, detail: 'Nabór jest zamknięty. Obserwuj kolejne edycje.', source: 'regulamin' })
  } else if (o.status === 'planowany') {
    timePts += 5
    checks.push({ id: 'deadline', label: 'Termin naboru', status: 'do_weryfikacji', mandatory: true, detail: `Nabór jest zapowiedziany${o.opensAt ? ` (start: ${new Date(o.opensAt).toLocaleDateString(locale())})` : ''}. Termin może się zmienić – sprawdź oficjalne ogłoszenie.`, source: 'regulamin' })
    nextSteps.push('Zapisz nabór w ulubionych i przygotuj wniosek wcześniej – nabór jeszcze się nie rozpoczął.')
  } else {
    timePts += days >= 14 ? 6 : 3
    checks.push({ id: 'deadline', label: 'Termin naboru', status: 'spelnione', mandatory: true, detail: `Nabór otwarty, pozostało ${days} dni.${days < 14 ? ' Mało czasu na przygotowanie wniosku.' : ''}`, source: 'regulamin' })
  }
  const dur = p.projectDurationMonths
  if (o.unknown?.includes('czas')) {
    timePts += 2
    checks.push({ id: 'duration', label: 'Okres realizacji projektu', status: 'do_weryfikacji', mandatory: true, detail: 'Dokumenty w bazie wiedzy nie określają dopuszczalnego czasu realizacji.', source: 'regulamin' })
  } else if (dur == null || dur <= 0) {
    timePts += 2
    checks.push({ id: 'duration', label: 'Okres realizacji projektu', status: 'do_weryfikacji', mandatory: true, detail: `Dopuszczalny czas realizacji: ${o.minDurationMonths}–${o.maxDurationMonths} mies. Nie podano czasu trwania projektu.`, source: 'profil + regulamin' })
  } else if (dur < o.minDurationMonths || dur > o.maxDurationMonths) {
    checks.push({ id: 'duration', label: 'Okres realizacji projektu', status: 'niespelnione', mandatory: true, detail: `Projekt trwa ${dur} mies., a regulamin dopuszcza ${o.minDurationMonths}–${o.maxDurationMonths} mies.`, source: 'profil + regulamin' })
    nextSteps.push(`Dostosuj harmonogram do ${o.minDurationMonths}–${o.maxDurationMonths} miesięcy.`)
  } else if (p.projectStart && addMonths(p.projectStart, dur - 1) > o.latestEnd) {
    checks.push({ id: 'duration', label: 'Okres realizacji projektu', status: 'niespelnione', mandatory: true, detail: `Projekt zakończyłby się w ${formatMonth(addMonths(p.projectStart, dur - 1))}, a najpóźniejszy termin zakończenia to ${formatMonth(o.latestEnd)}.`, source: 'profil + regulamin' })
    nextSteps.push('Przesuń początek projektu lub skróć czas realizacji.')
  } else {
    timePts += 4
    checks.push({ id: 'duration', label: 'Okres realizacji projektu', status: 'spelnione', mandatory: true, detail: `${dur} mies. mieści się w dopuszczalnym okresie ${o.minDurationMonths}–${o.maxDurationMonths} mies.${p.projectStart ? '' : ' (Nie podano daty startu – zweryfikuj termin zakończenia.)'}`, source: 'profil + regulamin' })
  }
  components.push({ id: 'harmonogram', label: 'Termin i harmonogram', points: timePts, max: 10, explanation: checks.filter((c) => c.id === 'deadline' || c.id === 'duration').map((c) => c.detail).join(' ') })

  // ---------- Wkład własny (tylko wymóg formalny) ----------
  const oc = o.ownContribution
  if (!oc.required) {
    checks.push({ id: 'own', label: 'Wkład własny', status: 'spelnione', mandatory: false, detail: oc.note, source: 'regulamin' })
  } else if (!p.ownContribution || p.ownContribution === 'nie_wiem') {
    checks.push({ id: 'own', label: 'Wkład własny', status: 'do_weryfikacji', mandatory: true, detail: `Wymagany wkład własny: ${oc.note} W profilu brak informacji o możliwości jego wniesienia.`, source: 'profil + regulamin' })
    nextSteps.push(`Ustal, czy możecie wnieść wkład własny (min. ${oc.minPercent}%).`)
  } else if (p.ownContribution === 'brak') {
    checks.push({ id: 'own', label: 'Wkład własny', status: 'niespelnione', mandatory: true, detail: `Wymagany wkład własny min. ${oc.minPercent}%, a w profilu zaznaczono brak możliwości jego wniesienia.`, source: 'profil + regulamin' })
  } else if (p.ownContribution === 'niefinansowy' && !oc.allowNonFinancial) {
    checks.push({ id: 'own', label: 'Wkład własny', status: 'niespelnione', mandatory: true, detail: `Wymagany wkład finansowy (min. ${oc.minPercent}%), a profil wskazuje tylko wkład niefinansowy.`, source: 'profil + regulamin' })
  } else if (p.projectBudget && p.fundingNeeded && p.projectBudget > 0) {
    const share = ((p.projectBudget - p.fundingNeeded) / p.projectBudget) * 100
    const ok = share + 0.001 >= oc.minPercent
    checks.push({
      id: 'own', label: 'Wkład własny', status: ok ? 'spelnione' : 'niespelnione', mandatory: true,
      detail: ok
        ? `Wkład własny w budżecie: ${share.toFixed(1)}% (wymagane min. ${oc.minPercent}%). Wycenę wkładu niefinansowego trzeba udokumentować.`
        : `Wkład własny w budżecie to ${share.toFixed(1)}%, wymagane min. ${oc.minPercent}%.`,
      source: 'profil + regulamin',
    })
    if (!ok) nextSteps.push(`Zwiększ wkład własny do min. ${formatPLN(Math.ceil((oc.minPercent / 100) * p.projectBudget))} (np. wycena pracy wolontariuszy, jeśli regulamin na to pozwala).`)
  } else {
    checks.push({ id: 'own', label: 'Wkład własny', status: 'do_weryfikacji', mandatory: true, detail: `Wymagany wkład min. ${oc.minPercent}%. Brak budżetu całkowitego w profilu – nie można policzyć udziału.`, source: 'profil + regulamin' })
  }

  // ---------- Wymogi wymagające ręcznej weryfikacji ----------
  for (const r of o.manualRequirements) {
    if (r.appliesTo && p.orgType && !r.appliesTo.includes(p.orgType)) continue
    checks.push({ id: `manual-${r.id}`, label: r.label, status: 'do_weryfikacji', mandatory: r.mandatory, detail: `${r.hint} Profil nie zawiera tej informacji – nie zakładamy, że wymóg jest spełniony.`, source: 'regulamin' })
  }

  // ---------- Podsumowanie ----------
  const failed = checks.filter((c) => c.mandatory && c.status === 'niespelnione')
  const toVerify = checks.filter((c) => c.status === 'do_weryfikacji')
  const eligibility: MatchResult['eligibility'] = failed.length ? 'niespelnione' : toVerify.length ? 'do_weryfikacji' : 'wstepnie_ok'

  const informal = o.eligibleApplicants.find((e) => e.type === 'grupa_nieformalna')
  const informalMode = informal?.mode ?? 'not_eligible'
  const informalText =
    informalMode === 'direct'
      ? `Grupa nieformalna może złożyć wniosek bezpośrednio.${informal?.note ? ' ' + informal.note : ''}`
      : informalMode === 'with_partner'
        ? `Grupa nieformalna potrzebuje zarejestrowanej organizacji partnerskiej.${informal?.note ? ' ' + informal.note : ''}`
        : `Grupy nieformalne nie mogą aplikować.${informal?.note ? ' ' + informal.note : ''}`

  if (failed.length) {
    nextSteps.unshift(`Ten nabór ma ${failed.length} ${failed.length === 1 ? 'niespełniony wymóg obowiązkowy' : 'niespełnione wymogi obowiązkowe'}. Rozwiąż je lub wybierz inny nabór.`)
  }
  const manualCount = toVerify.filter((c) => c.id.startsWith('manual-')).length
  if (manualCount) nextSteps.push(`Potwierdź ${manualCount} ${manualCount === 1 ? 'wymóg' : 'wymogi'} z regulaminu, których nie da się sprawdzić na podstawie profilu.`)
  if (o.status !== 'zamkniety' && !failed.length) nextSteps.push('Przeczytaj oficjalny regulamin naboru, a następnie przygotuj wniosek w Asystencie.')

  const score = Math.max(0, Math.min(100, themePts + legalPts + geoPts + amountPts + timePts))

  return {
    opportunityId: o.id, score, components, relevanceReasons: reasons, checks, eligibility,
    informalGroup: { mode: informalMode, text: informalText },
    nextSteps: Array.from(new Set(nextSteps)),
  }
}

/** Liczba znaczących słów priorytetu obecnych w opisie projektu (porównanie rdzeni). */
export function priorityHits(priority: string, text: string) {
  return norm(priority).split(/[^\p{L}]+/u).filter((w) => w.length > 5 && text.includes(w.slice(0, 6))).length
}

export function matchAll(p: OrgProfile, list: Opportunity[]) {
  return Object.fromEntries(list.map((o) => [o.id, matchOpportunity(p, o)])) as Record<string, MatchResult>
}

/** Nabór uznany za „dopasowany” na dashboardzie: trafny tematycznie i bez niespełnionych wymogów. */
export const isMatched = (m: MatchResult) => m.score >= 50 && m.eligibility !== 'niespelnione'
