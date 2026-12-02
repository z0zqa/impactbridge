import { tr } from '@/lib/edition'
import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CalendarClock, ClipboardList, FileWarning, Handshake, HelpCircle, Paperclip, UserRound, Wallet } from 'lucide-react'
import { Card } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import type { PersistedState } from '@/lib/storage'
import { DEFAULT_PREFS } from '@/lib/storage'
import { profileCompletion } from '@/lib/profile'
import { getOpportunity } from '@/data/opportunities'
import { draftContext } from '@/forms'
import { missingMandatory } from '@/components/workspace/AttachmentsManager'
import { validateBudget } from '@/lib/budget'
import { getProgramme } from '@/knowledge/programmes'
import { matchLive } from '@/lib/live/matching'
import { daysUntil } from '@/lib/format'
import type { Workspace } from '@/lib/storage'

export interface NextStep { id: string; icon: typeof AlertTriangle; text: string; to: string; action: string; urgent?: boolean }

/**
 * Proaktywne podpowiedzi na podstawie tego, co faktycznie jest w danych użytkownika:
 * terminy (wg preferencji przypomnień), niepotwierdzone warunki, partnerstwo, braki w profilu,
 * błędy budżetu, brakujące załączniki, pytania we wnioskach, niedopasowany formularz.
 * Nic nie jest liczone „na pokaz” – każda podpowiedź prowadzi do konkretnego miejsca.
 */
export function computeNextSteps(state: PersistedState, workspace: Workspace): NextStep[] {
  const out: NextStep[] = []
  const prefs = { ...DEFAULT_PREFS, ...state.prefs }
  const p = state.profile
  const comp = profileCompletion(p)
  if (!p) out.push({ id: 'profil', icon: UserRound, text: tr('Utwórz profil organizacji – na jego podstawie dopasujemy nabory i przygotujemy wniosek.', 'Create your organisation profile – we use it to match calls and prepare applications.'), to: '/profil', action: tr('Utwórz profil', 'Create profile'), urgent: true })
  else if (comp.missingRequired.length) out.push({ id: 'profil', icon: UserRound, text: tr(`W profilu brakuje ${comp.missingRequired.length} ${comp.missingRequired.length === 1 ? 'ważnej informacji' : 'ważnych informacji'} (np. ${comp.missingRequired.slice(0, 2).map((m) => m.label.toLowerCase()).join(', ')}). Bez nich ocena warunków będzie niepełna.`, `Your profile is missing ${comp.missingRequired.length} important ${comp.missingRequired.length === 1 ? 'item' : 'items'} (e.g. ${comp.missingRequired.slice(0, 2).map((m) => m.label.toLowerCase()).join(', ')}). Without them the eligibility check will be incomplete.`), to: '/profil', action: tr('Uzupełnij profil', 'Complete profile') })

  const seen = new Set<string>()
  for (const a of [...state.applications].sort((x, y) => y.updatedAt.localeCompare(x.updatedAt))) {
    const o = getOpportunity(a.opportunityId)
    if (!o || (o.isDemo && workspace !== 'sample')) continue
    const ctx = draftContext(a, state)
    const name = a.title
    const days = o.unknown?.includes('termin') ? null : daysUntil(o.deadline)
    if (days != null && days >= 0 && prefs.deadlineReminderDays > 0 && days <= prefs.deadlineReminderDays && (a.docKind ?? 'wniosek') === 'wniosek') {
      out.push({ id: `termin-${a.id}`, icon: CalendarClock, text: tr(`Do końca naboru „${o.name}” zostało ${days} ${days === 1 ? 'dzień' : 'dni'}. Zatwierdzono ${ctx.progress.approved} z ${ctx.progress.total} pól wniosku.`, `${days} ${days === 1 ? 'day' : 'days'} left until “${o.name}” closes. ${ctx.progress.approved} of ${ctx.progress.total} application fields approved.`), to: `/wnioski/${a.id}`, action: tr('Dokończ wniosek', 'Finish the application'), urgent: days <= 7 })
    }
    if (!ctx.usable) out.push({ id: `form-${a.id}`, icon: FileWarning, text: tr(`We wniosku „${name}” formularz nie pasuje do naboru – trzeba go potwierdzić, zanim zaczniesz wypełniać.`, `In “${name}” the form does not match the call – confirm it before you start filling it in.`), to: `/wnioski/${a.id}`, action: tr('Wybierz formularz', 'Choose the form'), urgent: true })
    else if (ctx.progress.missingQuestions > 0) out.push({ id: `pyt-${a.id}`, icon: HelpCircle, text: tr(`We wniosku „${name}” czeka ${ctx.progress.missingQuestions} ${ctx.progress.missingQuestions === 1 ? 'pytanie' : 'pytań'} o informacje, których nie mamy (np. liczba uczestników, harmonogram).`, `“${name}” has ${ctx.progress.missingQuestions} open ${ctx.progress.missingQuestions === 1 ? 'question' : 'questions'} about information we don’t have (e.g. number of participants, schedule).`), to: `/wnioski/${a.id}`, action: tr('Odpowiedz', 'Answer') })
    const att = missingMandatory(o, a)
    if (att > 0) out.push({ id: `zal-${a.id}`, icon: Paperclip, text: tr(`Brakuje ${att} ${att === 1 ? 'obowiązkowego załącznika' : 'obowiązkowych załączników'} do wniosku „${name}”.`, `${att} mandatory ${att === 1 ? 'attachment is' : 'attachments are'} missing for “${name}”.`), to: `/wnioski/${a.id}`, action: tr('Zobacz załączniki', 'See attachments') })
    if (!seen.has('budzet') && state.content.budget.length) {
      const errs = validateBudget(state.content.budget, o, p, getProgramme(o.programmeId)).issues.filter((i) => i.level === 'blad')
      if (errs.length) { seen.add('budzet'); out.push({ id: `bud-${a.id}`, icon: Wallet, text: tr(`Budżet do wniosku „${name}” ma ${errs.length} ${errs.length === 1 ? 'błąd' : 'błędy'}: ${errs[0].text}`, `The budget for “${name}” has ${errs.length} ${errs.length === 1 ? 'error' : 'errors'}: ${errs[0].text}`), to: `/wnioski/${a.id}`, action: tr('Popraw budżet', 'Fix the budget'), urgent: true }) }
    }
    const snap = state.liveSnapshots?.[a.opportunityId.replace(/^live:/, '')] ?? state.liveSnapshots?.[a.opportunityId]
    if (snap && p) {
      const m = matchLive(snap, p)
      const unknown = m.conditions.filter((c) => c.mandatory && c.result === 'UNKNOWN')
      if (unknown.length) out.push({ id: `war-${a.id}`, icon: ClipboardList, text: tr(`Nie potwierdziliśmy ${unknown.length === 1 ? 'warunku' : 'warunków'}: ${unknown.map((c) => c.label.toLowerCase()).join(', ')} („${o.name}”). Sprawdź w regulaminie, zanim poświęcisz czas na wniosek.`, `We could not confirm ${unknown.length === 1 ? 'a condition' : 'conditions'}: ${unknown.map((c) => c.label.toLowerCase()).join(', ')} (“${o.name}”). Check the rules before you invest time in the application.`), to: `/granty/${snap.id}`, action: tr('Sprawdź warunki', 'Check conditions') })
      if (m.informalPath === 'with_partner' || m.conditions.some((c) => c.id === 'partnerstwo' && c.result !== 'PASS')) out.push({ id: `part-${a.id}`, icon: Handshake, text: tr(`Nabór „${o.name}” wymaga partnera lub organizacji-patrona. Warto ustalić to wcześnie – porozumienie bywa obowiązkowym załącznikiem.`, `“${o.name}” requires a partner or host organisation. Arrange it early – the agreement is often a mandatory attachment.`), to: `/granty/${snap.id}`, action: tr('Zobacz wymagania', 'See requirements') })
    }
  }
  if (prefs.deadlineReminderDays > 0) {
    for (const id of state.favorites) {
      if (state.applications.some((a) => a.opportunityId === id)) continue
      const o = getOpportunity(id)
      if (!o || (o.isDemo && workspace !== 'sample') || o.unknown?.includes('termin')) continue
      const days = daysUntil(o.deadline)
      if (days >= 0 && days <= prefs.deadlineReminderDays) out.push({ id: `fav-${id}`, icon: CalendarClock, text: tr(`Zapisany nabór „${o.name}” kończy się za ${days} ${days === 1 ? 'dzień' : 'dni'}, a nie masz jeszcze wniosku.`, `Saved call “${o.name}” closes in ${days} ${days === 1 ? 'day' : 'days'} and you have no application yet.`), to: `/finansowanie/${o.id}`, action: tr('Rozpocznij wniosek', 'Start an application'), urgent: days <= 7 })
    }
  }
  return out.sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent))
}

export function NextSteps({ limit = 5, fallback }: { limit?: number; fallback?: { text: string; to: string; action: string } }) {
  const { state, workspace } = useStore()
  const computed = computeNextSteps(state, workspace)
  // gdy nie ma pilnych spraw, pokazujemy kolejny krok ścieżki – jedna, spójna podpowiedź zamiast dwóch
  const steps = computed.length || !fallback ? computed : [{ id: 'sciezka', icon: ArrowRight, text: fallback.text, to: fallback.to, action: fallback.action }]
  return (
    <Card className="p-5">
      <p className="font-semibold text-navy">{tr('Co warto zrobić teraz', 'What to do next')}</p>
      {steps.length === 0
        ? <p className="mt-2 text-sm text-navy-500">{tr('Wszystko jest na bieżąco. Wyeksportuj gotowy wniosek i złóż go samodzielnie u grantodawcy.', 'Everything is up to date. Export the finished application and submit it yourself to the funder.')}</p>
        : <ul className="mt-3 space-y-2">{steps.slice(0, limit).map((s) => (
          <li key={s.id} className={`flex flex-col gap-2 rounded-xl border p-3 text-sm sm:flex-row sm:items-center ${s.urgent ? 'border-amber-200 bg-amber-50/60' : 'border-navy-100'}`}>
            <s.icon className={`h-4 w-4 shrink-0 ${s.urgent ? 'text-amber-700' : 'text-teal-600'}`} />
            <span className="flex-1 text-navy-700">{s.text}</span>
            <Link to={s.to} className="tap inline-flex shrink-0 items-center gap-1 font-medium text-teal-700 hover:underline">{s.action} <ArrowRight className="h-3.5 w-3.5" /></Link>
          </li>))}</ul>}
      {steps.length > limit && <p className="mt-2 text-xs text-navy-500">…{tr('i', 'and')} {steps.length - limit} {tr('więcej w Twoich wnioskach.', 'more in your applications.')}</p>}
    </Card>
  )
}
