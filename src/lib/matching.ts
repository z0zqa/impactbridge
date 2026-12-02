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
        ? tr('Rekord z bazy wiedzy nie ma przypisanych obszarów tematycznych – oceń zgodność z priorytetami programu samodzielnie.', 'The knowledge-base record has no thematic areas – judge the fit with the programme priorities yourself.')
        : p.areas.length === 0
        ? tr('Nie wybrano obszarów działalności w profilu.', 'No areas of activity selected in the profile.')
        : overlap.length
          ? tr(`Wspólne obszary: ${overlap.map((a) => AREA_LABELS[a]).join(', ')}${kwHits.length ? `; zbieżne słowa kluczowe w opisie projektu: ${kwHits.length}` : ''}.`, `Shared areas: ${overlap.map((a) => AREA_LABELS[a]).join(', ')}${kwHits.length ? `; matching keywords in the project description: ${kwHits.length}` : ''}.`)
          : tr('Brak wspólnych obszarów tematycznych.', 'No shared thematic areas.'),
  })
  if (overlap.length) reasons.push(tr(`Program wspiera obszary, w których działacie: ${overlap.map((a) => AREA_LABELS[a].toLowerCase()).join(', ')}.`, `The programme supports areas you work in: ${overlap.map((a) => AREA_LABELS[a].toLowerCase()).join(', ')}.`))
  const matchedPriorities = o.priorities.filter((pr) => priorityHits(pr, text) >= 2)
  if (matchedPriorities.length) reasons.push(tr(`Opis Waszego projektu odpowiada priorytetom: „${matchedPriorities.slice(0, 2).join('”, „')}”.`, `Your project description matches the priorities: “${matchedPriorities.slice(0, 2).join('”, “')}”.`))

  // ---------- 2. Status prawny (20) ----------
  const entry = p.orgType ? o.eligibleApplicants.find((e) => e.type === p.orgType) : undefined
  let legalPts = 0
  if (!p.orgType) {
    checks.push({ id: 'legal', label: tr('Forma prawna wnioskodawcy', 'Applicant legal form'), status: 'do_weryfikacji', mandatory: true, detail: tr('Nie podano formy prawnej w profilu – nie można ocenić, czy możecie aplikować.', 'No legal form in the profile – cannot assess whether you can apply.'), source: 'profil' })
    nextSteps.push(tr('Uzupełnij formę prawną w profilu organizacji.', 'Add your legal form to the organisation profile.'))
  } else if (!entry && o.unknown?.includes('wnioskodawcy')) {
    legalPts = 10
    checks.push({ id: 'legal', label: tr('Forma prawna wnioskodawcy', 'Applicant legal form'), status: 'do_weryfikacji', mandatory: true, detail: tr('Dokumenty w bazie wiedzy nie określają uprawnionych wnioskodawców – sprawdź regulamin lub przewodnik programu.', 'The knowledge-base documents do not specify eligible applicants – check the call rules or programme guide.'), source: 'regulamin' })
  } else if (!entry || entry.mode === 'not_eligible') {
    checks.push({ id: 'legal', label: tr('Forma prawna wnioskodawcy', 'Applicant legal form'), status: 'niespelnione', mandatory: true, detail: tr(`Forma „${ORG_TYPE_LABELS[p.orgType]}” nie jest uprawniona do składania wniosków w tym naborze.${entry?.note ? ' ' + entry.note : ''}`, `The legal form “${ORG_TYPE_LABELS[p.orgType]}” is not eligible to apply in this call.${entry?.note ? ' ' + entry.note : ''}`), source: 'regulamin' })
  } else if (entry.mode === 'with_partner') {
    legalPts = 10
    checks.push({ id: 'legal', label: tr('Forma prawna wnioskodawcy', 'Applicant legal form'), status: 'do_weryfikacji', mandatory: true, detail: tr(`Możecie uczestniczyć tylko z organizacją partnerską. ${entry.note ?? ''}`, `You can take part only with a partner organisation. ${entry.note ?? ''}`).trim(), source: 'regulamin' })
    nextSteps.push(tr('Znajdź zarejestrowaną organizację partnerską (fundację lub stowarzyszenie) i uzyskaj jej pisemną zgodę na złożenie wniosku.', 'Find a registered partner organisation (foundation or association) and get its written consent to apply.'))
  } else if (/zarejestrowan\p{L}* (przed|do)/iu.test(entry.note ?? '') && !p.registry?.fields?.registeredAt?.length) {
    // warunek daty rejestracji – bez daty z KRS nie potwierdzamy go
    legalPts = 14
    checks.push({ id: 'legal', label: tr('Forma prawna i data rejestracji', 'Legal form and registration date'), status: 'do_weryfikacji', mandatory: true, detail: tr(`${ORG_TYPE_LABELS[p.orgType]} może składać wniosek samodzielnie, ale obowiązuje warunek: ${entry.note} Data rejestracji organizacji nie została potwierdzona w KRS.`, `${ORG_TYPE_LABELS[p.orgType]} can apply on its own, subject to a condition: ${entry.note} The registration date has not been confirmed in the register (KRS).`), source: 'profil + regulamin' })
    nextSteps.push(tr('Sprawdź datę wpisu organizacji do KRS (odpis z KRS) i porównaj z warunkiem naboru.', 'Check your registration date in the KRS extract and compare it with the call condition.'))
  } else {
    legalPts = 20
    checks.push({ id: 'legal', label: tr('Forma prawna wnioskodawcy', 'Applicant legal form'), status: 'spelnione', mandatory: true, detail: tr(`${ORG_TYPE_LABELS[p.orgType]} może składać wniosek samodzielnie.${entry.note ? ' Warunek: ' + entry.note : ''}`, `${ORG_TYPE_LABELS[p.orgType]} can apply on its own.${entry.note ? ' Condition: ' + entry.note : ''}`), source: 'profil + regulamin' })
    if (p.orgType === 'grupa_nieformalna') reasons.push(tr('Grupy nieformalne mogą składać wnioski samodzielnie.', 'Informal groups can apply on their own.'))
  }
  components.push({ id: 'status_prawny', label: 'Status prawny', points: legalPts, max: 20, explanation: checks[checks.length - 1].detail })

  // ---------- 3. Geografia (15) ----------
  let geoPts = 0
  if (o.unknown?.includes('geografia')) {
    geoPts = 7
    checks.push({ id: 'geo', label: tr('Obszar realizacji', 'Project area'), status: 'do_weryfikacji', mandatory: true, detail: o.geography.note || 'Brak informacji o obszarze w bazie wiedzy.', source: 'regulamin' })
  } else if (o.geography.scope === 'cała Polska') {
    geoPts = 15
    checks.push({ id: 'geo', label: tr('Obszar realizacji', 'Project area'), status: 'spelnione', mandatory: true, detail: tr('Nabór obejmuje całą Polskę.', 'The call covers all of Poland.'), source: 'regulamin' })
  } else if (!p.voivodeship) {
    geoPts = 7
    checks.push({ id: 'geo', label: tr('Obszar realizacji', 'Project area'), status: 'do_weryfikacji', mandatory: true, detail: tr(`${o.geography.note} W profilu nie podano województwa.`, `${o.geography.note} No region (voivodeship) given in the profile.`), source: 'profil + regulamin' })
    nextSteps.push(tr('Podaj województwo w profilu organizacji.', 'Enter your region (voivodeship) in the organisation profile.'))
  } else if (o.geography.voivodeships?.includes(p.voivodeship)) {
    geoPts = 15
    checks.push({ id: 'geo', label: tr('Obszar realizacji', 'Project area'), status: 'spelnione', mandatory: true, detail: tr(`Województwo ${p.voivodeship} jest objęte naborem.`, `The ${p.voivodeship} region is covered by the call.`), source: 'profil + regulamin' })
    reasons.push(tr(`Nabór jest skierowany do Waszego regionu (woj. ${p.voivodeship}).`, `The call targets your region (${p.voivodeship}).`))
  } else if (!o.geography.voivodeships?.length) {
    // brak listy województw = tryb dostępny w każdej gminie/powiecie (np. art. 19a) – do sprawdzenia lokalnie, nie wykluczenie
    geoPts = 10
    checks.push({ id: 'geo', label: tr('Obszar realizacji', 'Project area'), status: 'do_weryfikacji', mandatory: true, detail: tr(`${o.geography.note.replace(/[.\s]*$/, '')}. Wniosek składacie w samorządzie, na którego terenie realizujecie projekt (woj. ${p.voivodeship}).`, `${o.geography.note.replace(/[.\s]*$/, '')}. You apply to the local authority where the project takes place (${p.voivodeship}).`), source: 'profil + regulamin' })
  } else {
    checks.push({ id: 'geo', label: tr('Obszar realizacji', 'Project area'), status: 'niespelnione', mandatory: true, detail: tr(`${o.geography.note.replace(/[.\s]*$/, '')}. Wasz projekt: woj. ${p.voivodeship} – poza obszarem naboru.`, `${o.geography.note.replace(/[.\s]*$/, '')}. Your project: ${p.voivodeship} – outside the call area.`), source: 'profil + regulamin' })
  }
  components.push({ id: 'geografia', label: 'Geografia', points: geoPts, max: 15, explanation: checks[checks.length - 1].detail })

  // ---------- 4. Kwota (15) ----------
  let amountPts = 0
  const need = p.fundingNeeded
  const range = `${formatMoney(o.minGrant, o.currency ?? 'PLN')} – ${formatMoney(o.maxGrant, o.currency ?? 'PLN')}`
  if (o.unknown?.includes('kwota')) {
    amountPts = 7
    checks.push({ id: 'amount', label: tr('Wnioskowana kwota', 'Requested amount'), status: 'do_weryfikacji', mandatory: true, detail: o.currency === 'EUR' ? tr(`Kwoty programu są w EUR (${o.maxGrant ? `do ${o.maxGrant.toLocaleString(locale())} EUR` : 'brak zakresu'}) – aplikacja nie przelicza walut; porównaj budżet samodzielnie.`, `Programme amounts are in EUR (${o.maxGrant ? `up to ${o.maxGrant.toLocaleString(locale())} EUR` : 'no range'}) – compare with your budget at the current rate.`) : tr('Dokumenty w bazie wiedzy nie podają zakresu kwot – sprawdź ogłoszenie naboru.', 'The knowledge-base documents give no amount range – check the call announcement.'), source: 'regulamin' })
  } else if ((o.currency ?? 'PLN') !== currency() && need != null && need > 0) {
    // potrzeba w walucie budżetu organizacji (np. EUR), program w innej walucie (np. PLN) – bez porównywania kwot w różnych walutach
    amountPts = 7
    checks.push({ id: 'amount', label: tr('Wnioskowana kwota', 'Requested amount'), status: 'do_weryfikacji', mandatory: true, detail: tr(`Zakres dotacji: ${range}; Wasza potrzeba: ${formatPLN(need)}. Kwoty są w różnych walutach – porównaj je po aktualnym kursie.`, `Grant range: ${range}; your need: ${formatPLN(need)}. The amounts are in different currencies – compare them at the current rate.`), source: 'profil + regulamin' })
  } else if (need == null || need <= 0) {
    amountPts = 7
    checks.push({ id: 'amount', label: tr('Wnioskowana kwota', 'Requested amount'), status: 'do_weryfikacji', mandatory: true, detail: tr(`Zakres dotacji: ${range}. Nie podano potrzebnej kwoty w profilu.`, `Grant range: ${range}. No funding need given in the profile.`), source: 'profil + regulamin' })
    nextSteps.push(tr('Określ w profilu, jakiej kwoty dofinansowania potrzebujecie.', 'State in the profile how much funding you need.'))
  } else if (need >= o.minGrant && need <= o.maxGrant) {
    amountPts = 15
    checks.push({ id: 'amount', label: tr('Wnioskowana kwota', 'Requested amount'), status: 'spelnione', mandatory: true, detail: tr(`${formatPLN(need)} mieści się w zakresie ${range}.`, `${formatPLN(need)} is within the range ${range}.`), source: 'profil + regulamin' })
    reasons.push(tr(`Potrzebna kwota (${formatPLN(need)}) mieści się w zakresie dotacji.`, `The amount you need (${formatPLN(need)}) is within the grant range.`))
  } else if (need > o.maxGrant) {
    amountPts = Math.round(15 * (o.maxGrant / need) * 0.6)
    checks.push({ id: 'amount', label: tr('Wnioskowana kwota', 'Requested amount'), status: 'niespelnione', mandatory: true, detail: tr(`${formatPLN(need)} przekracza maksymalną dotację (${formatMoney(o.maxGrant, o.currency ?? 'PLN')}).`, `${formatPLN(need)} exceeds the maximum grant (${formatMoney(o.maxGrant, o.currency ?? 'PLN')}).`), source: 'profil + regulamin' })
    nextSteps.push(tr(`Ogranicz zakres projektu do maks. ${formatMoney(o.maxGrant, o.currency ?? 'PLN')} albo potraktuj ten nabór jako uzupełniające źródło finansowania części działań.`, `Limit the project to at most ${formatMoney(o.maxGrant, o.currency ?? 'PLN')} or treat this call as a supplementary source for part of the activities.`))
  } else {
    amountPts = 8
    checks.push({ id: 'amount', label: tr('Wnioskowana kwota', 'Requested amount'), status: 'niespelnione', mandatory: true, detail: tr(`${formatPLN(need)} jest poniżej minimalnej dotacji (${formatMoney(o.minGrant, o.currency ?? 'PLN')}).`, `${formatPLN(need)} is below the minimum grant (${formatMoney(o.minGrant, o.currency ?? 'PLN')}).`), source: 'profil + regulamin' })
    nextSteps.push(tr(`Minimalna dotacja to ${formatMoney(o.minGrant, o.currency ?? 'PLN')} – rozważ rozszerzenie projektu.`, `The minimum grant is ${formatMoney(o.minGrant, o.currency ?? 'PLN')} – consider expanding the project.`))
  }
  components.push({ id: 'kwota', label: 'Kwota', points: amountPts, max: 15, explanation: checks[checks.length - 1].detail })

  // ---------- 5. Harmonogram i termin (10) ----------
  let timePts = 0
  const days = daysUntil(o.deadline)
  if (o.unknown?.includes('termin') && o.status !== 'zamkniety') {
    timePts += 3
    checks.push({ id: 'deadline', label: tr('Termin naboru', 'Call deadline'), status: 'do_weryfikacji', mandatory: true, detail: tr('Dokumenty w bazie wiedzy nie podają terminu naboru – sprawdź ogłoszenie.', 'The knowledge-base documents give no deadline – check the announcement.'), source: 'regulamin' })
  } else if (o.status === 'zamkniety' || days < 0) {
    checks.push({ id: 'deadline', label: tr('Termin naboru', 'Call deadline'), status: 'niespelnione', mandatory: true, detail: tr('Nabór jest zamknięty. Obserwuj kolejne edycje.', 'The call is closed. Watch for the next edition.'), source: 'regulamin' })
  } else if (o.status === 'planowany') {
    timePts += 5
    checks.push({ id: 'deadline', label: tr('Termin naboru', 'Call deadline'), status: 'do_weryfikacji', mandatory: true, detail: tr(`Nabór jest zapowiedziany${o.opensAt ? ` (start: ${new Date(o.opensAt).toLocaleDateString(locale())})` : ''}. Termin może się zmienić – sprawdź oficjalne ogłoszenie.`, `The call is announced${o.opensAt ? ` (opens: ${new Date(o.opensAt).toLocaleDateString(locale())})` : ''}. Dates may change – check the official announcement.`), source: 'regulamin' })
    nextSteps.push(tr('Zapisz nabór w ulubionych i przygotuj wniosek wcześniej – nabór jeszcze się nie rozpoczął.', 'Save the call to favourites and prepare early – it has not opened yet.'))
  } else {
    timePts += days >= 14 ? 6 : 3
    checks.push({ id: 'deadline', label: tr('Termin naboru', 'Call deadline'), status: 'spelnione', mandatory: true, detail: tr(`Nabór otwarty, pozostało ${days} dni.${days < 14 ? ' Mało czasu na przygotowanie wniosku.' : ''}`, `Call open, ${days} days left.${days < 14 ? ' Little time to prepare the application.' : ''}`), source: 'regulamin' })
  }
  const dur = p.projectDurationMonths
  if (o.unknown?.includes('czas')) {
    timePts += 2
    checks.push({ id: 'duration', label: tr('Okres realizacji projektu', 'Project duration'), status: 'do_weryfikacji', mandatory: true, detail: tr('Dokumenty w bazie wiedzy nie określają dopuszczalnego czasu realizacji.', 'The knowledge-base documents do not specify the allowed duration.'), source: 'regulamin' })
  } else if (dur == null || dur <= 0) {
    timePts += 2
    checks.push({ id: 'duration', label: tr('Okres realizacji projektu', 'Project duration'), status: 'do_weryfikacji', mandatory: true, detail: tr(`Dopuszczalny czas realizacji: ${o.minDurationMonths}–${o.maxDurationMonths} mies. Nie podano czasu trwania projektu.`, `Allowed duration: ${o.minDurationMonths}–${o.maxDurationMonths} months. No project duration given.`), source: 'profil + regulamin' })
  } else if (dur < o.minDurationMonths || dur > o.maxDurationMonths) {
    checks.push({ id: 'duration', label: tr('Okres realizacji projektu', 'Project duration'), status: 'niespelnione', mandatory: true, detail: tr(`Projekt trwa ${dur} mies., a regulamin dopuszcza ${o.minDurationMonths}–${o.maxDurationMonths} mies.`, `The project lasts ${dur} months; the rules allow ${o.minDurationMonths}–${o.maxDurationMonths} months.`), source: 'profil + regulamin' })
    nextSteps.push(tr(`Dostosuj harmonogram do ${o.minDurationMonths}–${o.maxDurationMonths} miesięcy.`, `Adjust the timeline to ${o.minDurationMonths}–${o.maxDurationMonths} months.`))
  } else if (p.projectStart && addMonths(p.projectStart, dur - 1) > o.latestEnd) {
    checks.push({ id: 'duration', label: tr('Okres realizacji projektu', 'Project duration'), status: 'niespelnione', mandatory: true, detail: tr(`Projekt zakończyłby się w ${formatMonth(addMonths(p.projectStart, dur - 1))}, a najpóźniejszy termin zakończenia to ${formatMonth(o.latestEnd)}.`, `The project would end in ${formatMonth(addMonths(p.projectStart, dur - 1))}; the latest allowed end is ${formatMonth(o.latestEnd)}.`), source: 'profil + regulamin' })
    nextSteps.push(tr('Przesuń początek projektu lub skróć czas realizacji.', 'Move the start date or shorten the project.'))
  } else {
    timePts += 4
    checks.push({ id: 'duration', label: tr('Okres realizacji projektu', 'Project duration'), status: 'spelnione', mandatory: true, detail: tr(`${dur} mies. mieści się w dopuszczalnym okresie ${o.minDurationMonths}–${o.maxDurationMonths} mies.${p.projectStart ? '' : ' (Nie podano daty startu – zweryfikuj termin zakończenia.)'}`, `${dur} months is within the allowed ${o.minDurationMonths}–${o.maxDurationMonths} months.${p.projectStart ? '' : ' (No start date given – check the end date.)'}`), source: 'profil + regulamin' })
  }
  components.push({ id: 'harmonogram', label: 'Termin i harmonogram', points: timePts, max: 10, explanation: checks.filter((c) => c.id === 'deadline' || c.id === 'duration').map((c) => c.detail).join(' ') })

  // ---------- Wkład własny (tylko wymóg formalny) ----------
  const oc = o.ownContribution
  if (!oc.required) {
    checks.push({ id: 'own', label: tr('Wkład własny', 'Own contribution'), status: 'spelnione', mandatory: false, detail: oc.note, source: 'regulamin' })
  } else if (!p.ownContribution || p.ownContribution === 'nie_wiem') {
    checks.push({ id: 'own', label: tr('Wkład własny', 'Own contribution'), status: 'do_weryfikacji', mandatory: true, detail: tr(`Wymagany wkład własny: ${oc.note} W profilu brak informacji o możliwości jego wniesienia.`, `Own contribution required: ${oc.note} The profile does not say whether you can provide it.`), source: 'profil + regulamin' })
    nextSteps.push(tr(`Ustal, czy możecie wnieść wkład własny (min. ${oc.minPercent}%).`, `Check whether you can provide own contribution (min. ${oc.minPercent}%).`))
  } else if (p.ownContribution === 'brak') {
    checks.push({ id: 'own', label: tr('Wkład własny', 'Own contribution'), status: 'niespelnione', mandatory: true, detail: tr(`Wymagany wkład własny min. ${oc.minPercent}%, a w profilu zaznaczono brak możliwości jego wniesienia.`, `Own contribution of at least ${oc.minPercent}% is required, but the profile says you cannot provide it.`), source: 'profil + regulamin' })
  } else if (p.ownContribution === 'niefinansowy' && !oc.allowNonFinancial) {
    checks.push({ id: 'own', label: tr('Wkład własny', 'Own contribution'), status: 'niespelnione', mandatory: true, detail: tr(`Wymagany wkład finansowy (min. ${oc.minPercent}%), a profil wskazuje tylko wkład niefinansowy.`, `A financial contribution (min. ${oc.minPercent}%) is required, but the profile lists only in-kind.`), source: 'profil + regulamin' })
  } else if (p.projectBudget && p.fundingNeeded && p.projectBudget > 0) {
    const share = ((p.projectBudget - p.fundingNeeded) / p.projectBudget) * 100
    const ok = share + 0.001 >= oc.minPercent
    checks.push({
      id: 'own', label: tr('Wkład własny', 'Own contribution'), status: ok ? 'spelnione' : 'niespelnione', mandatory: true,
      detail: ok
        ? tr(`Wkład własny w budżecie: ${share.toFixed(1)}% (wymagane min. ${oc.minPercent}%). Wycenę wkładu niefinansowego trzeba udokumentować.`, `Own contribution in the budget: ${share.toFixed(1)}% (min. ${oc.minPercent}% required). In-kind valuation must be documented.`)
        : tr(`Wkład własny w budżecie to ${share.toFixed(1)}%, wymagane min. ${oc.minPercent}%.`, `Own contribution in the budget is ${share.toFixed(1)}%; at least ${oc.minPercent}% is required.`),
      source: 'profil + regulamin',
    })
    if (!ok) nextSteps.push(tr(`Zwiększ wkład własny do min. ${formatPLN(Math.ceil((oc.minPercent / 100) * p.projectBudget))} (np. wycena pracy wolontariuszy, jeśli regulamin na to pozwala).`, `Increase own contribution to at least ${formatPLN(Math.ceil((oc.minPercent / 100) * p.projectBudget))} (e.g. valued volunteer work, if the rules allow).`))
  } else {
    checks.push({ id: 'own', label: tr('Wkład własny', 'Own contribution'), status: 'do_weryfikacji', mandatory: true, detail: tr(`Wymagany wkład min. ${oc.minPercent}%. Brak budżetu całkowitego w profilu – nie można policzyć udziału.`, `A contribution of at least ${oc.minPercent}% is required. No total budget in the profile – the share cannot be calculated.`), source: 'profil + regulamin' })
  }

  // ---------- Wymogi wymagające ręcznej weryfikacji ----------
  for (const r of o.manualRequirements) {
    if (r.appliesTo && p.orgType && !r.appliesTo.includes(p.orgType)) continue
    checks.push({ id: `manual-${r.id}`, label: r.label, status: 'do_weryfikacji', mandatory: r.mandatory, detail: tr(`${r.hint} Profil nie zawiera tej informacji – nie zakładamy, że wymóg jest spełniony.`, `${r.hint} The profile does not contain this information – we do not assume the requirement is met.`), source: 'regulamin' })
  }

  // ---------- Podsumowanie ----------
  const failed = checks.filter((c) => c.mandatory && c.status === 'niespelnione')
  const toVerify = checks.filter((c) => c.status === 'do_weryfikacji')
  const eligibility: MatchResult['eligibility'] = failed.length ? 'niespelnione' : toVerify.length ? 'do_weryfikacji' : 'wstepnie_ok'

  const informal = o.eligibleApplicants.find((e) => e.type === 'grupa_nieformalna')
  const informalMode = informal?.mode ?? 'not_eligible'
  const informalText =
    informalMode === 'direct'
      ? tr(`Grupa nieformalna może złożyć wniosek bezpośrednio.${informal?.note ? ' ' + informal.note : ''}`, `An informal group can apply directly.${informal?.note ? ' ' + informal.note : ''}`)
      : informalMode === 'with_partner'
        ? tr(`Grupa nieformalna potrzebuje zarejestrowanej organizacji partnerskiej.${informal?.note ? ' ' + informal.note : ''}`, `An informal group needs a registered partner organisation.${informal?.note ? ' ' + informal.note : ''}`)
        : tr(`Grupy nieformalne nie mogą aplikować.${informal?.note ? ' ' + informal.note : ''}`, `Informal groups cannot apply.${informal?.note ? ' ' + informal.note : ''}`)

  if (failed.length) {
    nextSteps.unshift(tr(`Ten nabór ma ${failed.length} ${failed.length === 1 ? 'niespełniony wymóg obowiązkowy' : 'niespełnione wymogi obowiązkowe'}. Rozwiąż je lub wybierz inny nabór.`, `This call has ${failed.length} unmet mandatory ${failed.length === 1 ? 'requirement' : 'requirements'}. Resolve them or choose another call.`))
  }
  const manualCount = toVerify.filter((c) => c.id.startsWith('manual-')).length
  if (manualCount) nextSteps.push(tr(`Potwierdź ${manualCount} ${manualCount === 1 ? 'wymóg' : 'wymogi'} z regulaminu, których nie da się sprawdzić na podstawie profilu.`, `Confirm ${manualCount} ${manualCount === 1 ? 'requirement' : 'requirements'} from the rules that cannot be checked from the profile.`))
  if (o.status !== 'zamkniety' && !failed.length) nextSteps.push(tr('Przeczytaj oficjalny regulamin naboru, a następnie przygotuj wniosek w Asystencie.', 'Read the official call rules, then prepare the application in the Assistant.'))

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
