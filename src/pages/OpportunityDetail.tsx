import { formatMoney } from '@/lib/currency/format'
import { tr } from '@/lib/edition'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CalendarClock, CheckCircle2, Coins, ExternalLink, FileText, Handshake, Info, MapPin, PiggyBank, Sparkles, Star, Timer, Users, XCircle, ClipboardList, ShieldCheck } from 'lucide-react'
import { getOpportunity } from '@/data/opportunities'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Modal, ScoreRing } from '@/components/ui'
import { CheckRow, DemoBanner, EligibilityBadge, InformalBadge, OpportunityStatusBadge } from '@/components/domain'
import { MatchExplanation } from '@/components/MatchExplanation'
import { useStore } from '@/store/AppStore'
import { APPLICANT_MODE_LABELS, AREA_LABELS, ORG_TYPE_LABELS } from '@/lib/labels'
import { cn, deadlineLabel, formatDate, formatMonth } from '@/lib/format'
import { RequirementsSheet } from '@/components/knowledge/Requirements'
import { matchForm, FORM_MATCH_LABELS } from '@/knowledge/formMatch'

export default function OpportunityDetail() {
  const { id = '' } = useParams()
  const o = getOpportunity(id)
  const { state, matches, toggleFavorite, markViewed, createApplication, notify } = useStore()
  const nav = useNavigate()
  const [confirm, setConfirm] = useState(false)

  useEffect(() => {
    if (o) markViewed(o.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o?.id])

  if (!o) return <div className="py-20 text-center text-navy-500">{tr('Nie znaleziono naboru. ', 'Call not found. ')}<Link className="text-teal-700 underline" to="/finansowanie">{tr('Wróć do listy', 'Back to the list')}</Link></div>

  const m = matches[o.id]
  const fav = state.favorites.includes(o.id)
  const existing = state.applications.find((a) => a.opportunityId === o.id)
  const closed = o.status === 'zamkniety'

  const start = () => {
    if (existing) return nav(`/wnioski/${existing.id}`)
    if (m?.eligibility === 'niespelnione' && !confirm) return setConfirm(true)
    const d = createApplication(o.id)
    notify(tr('Utworzono szkic wniosku', 'Application draft created'))
    nav(`/wnioski/${d.id}`)
  }

  const cta = (
    <Button size="lg" className="w-full" onClick={start} disabled={closed || !state.profile}>
      <Sparkles className="h-4 w-4" /> {existing ? tr('Kontynuuj wniosek', 'Continue application') : tr('Przygotuj wniosek', 'Prepare application')}
    </Button>
  )

  const confirmModal = (
    <Modal open={confirm} onClose={() => setConfirm(false)} title={tr('Niespełnione wymogi obowiązkowe', 'Unmet mandatory requirements')}
        footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>{tr('Anuluj', 'Cancel')}</Button><Button onClick={start}>{tr('Utwórz szkic mimo to', 'Create a draft anyway')}</Button></>}>
        <p className="text-sm text-navy-600">{tr('Na podstawie profilu ten nabór ma niespełnione wymogi obowiązkowe:', 'Based on your profile, this call has unmet mandatory requirements:')}</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-red-700">{m?.checks.filter((c) => c.status === 'niespelnione' && c.mandatory).map((c) => <li key={c.id}>{c.label}: {c.detail}</li>)}</ul>
        <p className="mt-3 text-sm text-navy-600">{tr('Możesz przygotować szkic (np. aby wykorzystać go później), ale w obecnej formie wniosek prawdopodobnie zostanie odrzucony formalnie.', 'You can prepare a draft (e.g. to use later), but in its current form the application would probably be rejected on formal grounds.')}</p>
      </Modal>
  )

  if (o.programmeId) {
    const fm = matchForm(o, { formId: undefined, expectedFormId: undefined, docKind: 'wniosek', altFormAck: undefined, fields: {} })
    return (
      <div>
        <Link to="/finansowanie" className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" />{tr(' Wszystkie nabory', ' All calls')}</Link>
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><Badge tone="mint">{tr('Baza wiedzy – dane z dokumentów', 'Knowledge base – data from documents')}</Badge><OpportunityStatusBadge status={o.status} /><Badge tone={fm.status === 'brak' ? 'red' : 'sand'}>{FORM_MATCH_LABELS[fm.status]}</Badge></div>
            <h1 className="mt-3 text-display font-semibold text-navy">{o.name}</h1>
            <p className="mt-1 text-sm text-navy-500">{o.funder}</p>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <RequirementsSheet o={o} />
          <div className="space-y-4">
            <Card className="p-5">
              {m ? <><div className="flex items-center gap-3"><ScoreRing value={m.score} /><EligibilityBadge value={m.eligibility} /></div><div className="mt-3"><MatchExplanation m={m} compact /></div></> : <p className="text-sm text-navy-500">{tr('Uzupełnij profil, aby ocenić dopasowanie.', 'Complete your profile to assess the fit.')}</p>}
              <div className="mt-4">{cta}</div>
              <p className="mt-2 text-xs text-navy-500">{closed ? tr('Nabór zakończony lub historyczny – rekord służy jako przykład struktury.', 'Call ended or historical – the record serves as a structural example.') : tr('Przed złożeniem sprawdź aktualny regulamin u grantodawcy.', 'Check the current rules with the funder before applying.')}</p>
            </Card>
          </div>
        </div>
        {confirmModal}
      </div>
    )
  }

  return (
    <div>
      <Link to="/finansowanie" className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" />{tr(' Wszystkie nabory', ' All calls')}</Link>

      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><DemoBanner /><OpportunityStatusBadge status={o.status} /></div>
          <h1 className="mt-3 text-display font-semibold text-navy">{o.name}</h1>
          <p className="mt-1 text-sm text-navy-500">{o.funder} · {o.funderType} <span className="text-navy-300">{tr('(organizacja fikcyjna)', '(fictional organisation)')}</span></p>
        </div>
        <Button variant="outline" onClick={() => { toggleFavorite(o.id); notify(fav ? tr('Usunięto z ulubionych', 'Removed from starred') : tr('Dodano do ulubionych', 'Added to starred'), 'info') }} aria-pressed={fav}>
          <Star className={cn('h-4 w-4', fav && 'fill-amber-400 text-amber-500')} /> {fav ? tr('W ulubionych', 'Starred') : tr('Dodaj do ulubionych', 'Star')}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-6">
          {/* Dopasowanie */}
          {m ? (
            <Card>
              <CardHeader className="flex-row items-center gap-4 border-b border-navy-100 pb-4">
                <ScoreRing value={m.score} size={64} />
                <div className="flex-1">
                  <CardTitle>{tr('Dopasowanie do Twojego profilu', 'Fit with your profile')}</CardTitle>
                  <div className="mt-1.5 flex flex-wrap gap-2"><EligibilityBadge value={m.eligibility} /><InformalBadge mode={m.informalGroup.mode} /></div>
                </div>
              </CardHeader>
              <CardContent className="pt-5">
                {state.profile?.orgType === 'grupa_nieformalna' && (
                  <div className={cn('mb-5 flex gap-3 rounded-xl p-4 text-sm', m.informalGroup.mode === 'direct' ? 'bg-mint text-teal-900' : m.informalGroup.mode === 'with_partner' ? 'bg-violet-50 text-violet-900' : 'bg-red-50 text-red-900')}>
                    {m.informalGroup.mode === 'direct' ? <Users className="mt-0.5 h-5 w-5 shrink-0" /> : m.informalGroup.mode === 'with_partner' ? <Handshake className="mt-0.5 h-5 w-5 shrink-0" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
                    <div><p className="font-semibold">{tr('Czy Wasza grupa nieformalna może aplikować?', 'Can your informal group apply?')}</p><p className="mt-0.5">{m.informalGroup.text}</p></div>
                  </div>
                )}
                <MatchExplanation m={m} />
              </CardContent>
            </Card>
          ) : (
            <Card className="flex items-center gap-3 p-4 text-sm text-navy-600"><Info className="h-5 w-5 text-navy-400" /> <span className="flex-1">{tr('Uzupełnij profil, aby zobaczyć dopasowanie i ocenę wymogów formalnych.', 'Complete your profile to see the fit and formal requirement check.')}</span><Link to="/profil"><Button size="sm">{tr('Profil', 'Profile')}</Button></Link></Card>
          )}

          {m && (
            <Section icon={<ClipboardList className="h-4 w-4" />} title={tr('Lista kontrolna kwalifikowalności', 'Eligibility checklist')}>
              <p className="mb-2 text-sm text-navy-500">{tr('Ocena wstępna na podstawie profilu i (fikcyjnego) regulaminu. Brak informacji oznaczamy jako „Do weryfikacji” – nigdy nie zakładamy, że wymóg jest spełniony.', 'Preliminary assessment based on your profile and the (fictional) rules. Missing information is marked “To verify” – we never assume a requirement is met.')}</p>
              <ul className="divide-y divide-navy-100">{m.checks.map((c) => <CheckRow key={c.id} check={c} />)}</ul>
            </Section>
          )}

          <Section icon={<Info className="h-4 w-4" />} title={tr('Opis programu', 'Programme description')} source>
            <p className="text-sm leading-relaxed text-navy-600">{o.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{o.areas.map((a) => <Badge key={a} tone="sand">{AREA_LABELS[a]}</Badge>)}</div>
          </Section>

          <Section icon={<ShieldCheck className="h-4 w-4" />} title={tr('Priorytety finansowania', 'Funding priorities')} source>
            <ul className="list-disc space-y-1 pl-5 text-sm text-navy-600">{o.priorities.map((x) => <li key={x}>{x}</li>)}</ul>
          </Section>

          <Section icon={<Users className="h-4 w-4" />} title={tr('Kto może składać wnioski', 'Who can apply')} source>
            <ul className="divide-y divide-navy-100">
              {o.eligibleApplicants.map((e) => (
                <li key={e.type} className={cn('flex flex-col gap-1 py-2.5 sm:flex-row sm:items-start sm:gap-4', state.profile?.orgType === e.type && 'rounded-lg bg-mint/50 px-2')}>
                  <span className="w-52 shrink-0 text-sm font-medium text-navy">{ORG_TYPE_LABELS[e.type]}{state.profile?.orgType === e.type && <span className="ml-1 text-xs text-teal-700">{tr('(Wy)', '(you)')}</span>}</span>
                  <div className="text-sm">
                    <span className={cn('font-medium', e.mode === 'direct' ? 'text-teal-700' : e.mode === 'with_partner' ? 'text-violet-700' : 'text-red-700')}>{APPLICANT_MODE_LABELS[e.mode]}</span>
                    {e.note && <p className="text-navy-500">{e.note}</p>}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-navy-500"><MapPin className="h-4 w-4" /> {o.geography.note}</p>
          </Section>

          <Section icon={<PiggyBank className="h-4 w-4" />} title={tr('Wkład własny', 'Co-funding')} source>
            <p className="text-sm text-navy-600">{o.ownContribution.required ? tr(`Wymagany: min. ${o.ownContribution.minPercent}% wartości projektu.`, `Required: at least ${o.ownContribution.minPercent}% of the project value.`) : tr('Nie jest wymagany.', 'Not required.')} {o.ownContribution.note}</p>
          </Section>

          <Section icon={<Coins className="h-4 w-4" />} title={tr('Koszty kwalifikowane i niekwalifikowane', 'Eligible and ineligible costs')} source>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-sm font-semibold text-teal-700">{tr('Można sfinansować', 'Eligible costs')}</p>
                <ul className="space-y-1.5 text-sm text-navy-600">{o.eligibleCosts.map((c) => <li key={c} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />{c}</li>)}</ul>
              </div>
              <div>
                <p className="mb-1.5 text-sm font-semibold text-red-700">{tr('Nie można sfinansować', 'Ineligible costs')}</p>
                <ul className="space-y-1.5 text-sm text-navy-600">{o.ineligibleCosts.map((c) => <li key={c} className="flex gap-2"><XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />{c}</li>)}</ul>
              </div>
            </div>
          </Section>

          <Section icon={<FileText className="h-4 w-4" />} title={tr('Wymagane załączniki', 'Required attachments')} source>
            <ul className="divide-y divide-navy-100">
              {o.requiredDocuments.map((d) => (
                <li key={d.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div><p className="text-navy">{d.name}</p>{d.note && <p className="text-xs text-navy-400">{d.note}</p>}</div>
                  <Badge tone={d.mandatory ? 'red' : 'neutral'}>{d.mandatory ? tr('Obowiązkowy', 'Mandatory') : tr('Opcjonalny', 'Optional')}</Badge>
                </li>
              ))}
            </ul>
          </Section>

          <Section icon={<ClipboardList className="h-4 w-4" />} title={tr('Kryteria oceny', 'Assessment criteria')} source>
            <ul className="divide-y divide-navy-100">
              {o.evaluationCriteria.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div><p className="font-medium text-navy">{c.name}</p>{c.description && <p className="text-navy-500">{c.description}</p>}</div>
                  <span className="shrink-0 font-semibold text-navy">{c.maxPoints} {tr('pkt', 'pts')}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section icon={<ClipboardList className="h-4 w-4" />} title={tr('Jak złożyć wniosek', 'How to apply')} source>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-navy-600">{o.applicationInstructions.map((x) => <li key={x}>{x}</li>)}</ol>
            <p className="mt-3 rounded-lg bg-canvas p-3 text-xs text-navy-500">{tr('ImpactBridge nie składa wniosków automatycznie. Wniosek zawsze składasz samodzielnie w systemie grantodawcy.', 'ImpactBridge never submits applications automatically. You always submit in the funder’s system yourself.')}</p>
          </Section>

          <Section icon={<ExternalLink className="h-4 w-4" />} title={tr('Źródło i dokumentacja', 'Source and documentation')}>
            <div className="mb-3 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {tr('To fikcyjny nabór przykładowego projektu. Poniższe adresy są przykładowe (domena example.org) i nie prowadzą do prawdziwych dokumentów.', 'This is a fictional call of the sample project. The addresses below are examples (example.org domain) and do not lead to real documents.')}
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs uppercase tracking-wide text-navy-400">{tr('Oficjalne źródło', 'Official source')}</dt><dd className="break-all text-navy-600">{o.sourceUrl}</dd></div>
              <div><dt className="text-xs uppercase tracking-wide text-navy-400">{tr('Ostatnia weryfikacja danych', 'Last data verification')}</dt><dd className="text-navy-600">{formatDate(o.lastVerified)}</dd></div>
            </dl>
            {o.sourceDocuments.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-navy-600">{o.sourceDocuments.map((d) => <li key={d.url} className="flex items-center gap-2"><FileText className="h-4 w-4 text-navy-400" />{d.name}</li>)}</ul>
            )}
          </Section>
        </div>

        {/* Aside */}
        <aside className="space-y-4 lg:sticky lg:top-6 lg:h-fit">
          <Card className="p-5">
            <dl className="space-y-3.5 text-sm">
              <Fact icon={<Coins className="h-4 w-4" />} label={tr('Kwota dotacji', 'Grant amount')} value={`${formatMoney(o.minGrant, o.currency ?? 'PLN')} – ${formatMoney(o.maxGrant, o.currency ?? 'PLN')}`} />
              <Fact icon={<CalendarClock className="h-4 w-4" />} label={tr('Termin składania', 'Submission deadline')} value={`${formatDate(o.deadline)} (${deadlineLabel(o.deadline)})`} />
              {o.opensAt && <Fact icon={<CalendarClock className="h-4 w-4" />} label={tr('Start naboru', 'Call opens')} value={formatDate(o.opensAt)} />}
              <Fact icon={<Timer className="h-4 w-4" />} label={tr('Czas realizacji', 'Duration')} value={tr(`${o.minDurationMonths}–${o.maxDurationMonths} mies., zakończenie do ${formatMonth(o.latestEnd)}`, `${o.minDurationMonths}–${o.maxDurationMonths} months, ending by ${formatMonth(o.latestEnd)}`)} />
              <Fact icon={<PiggyBank className="h-4 w-4" />} label={tr('Wkład własny', 'Co-funding')} value={o.ownContribution.required ? `min. ${o.ownContribution.minPercent}%` : tr('nie wymagany', 'not required')} />
              <Fact icon={<MapPin className="h-4 w-4" />} label={tr('Obszar', 'Area')} value={o.geography.scope === 'cała Polska' ? tr('Cała Polska', 'All of Poland') : (o.geography.voivodeships ?? []).join(', ')} />
            </dl>
            <div className="mt-5">{cta}</div>
            {closed && <p className="mt-2 text-xs text-navy-500">{tr('Nabór jest zamknięty – nie można przygotować wniosku.', 'The call is closed – an application cannot be prepared.')}</p>}
            {!state.profile && <p className="mt-2 text-xs text-navy-500">{tr('Najpierw ', 'First ')}<Link to="/profil" className="text-teal-700 underline">{tr('uzupełnij profil', 'complete your profile')}</Link>{tr(' – na jego podstawie przygotujemy wniosek.', ' – we prepare the application from it.')}</p>}
            {m?.eligibility === 'niespelnione' && !closed && <p className="mt-2 text-xs text-red-700">{tr('Uwaga: ten nabór ma niespełnione wymogi obowiązkowe.', 'Note: this call has unmet mandatory requirements.')}</p>}
          </Card>
          <Card className="p-4 text-xs leading-relaxed text-navy-500">
            <p className="mb-1 font-semibold text-navy">{tr('Skąd pochodzą informacje?', 'Where does the information come from?')}</p>
            {tr('Sekcje oznaczone ', 'Sections marked ')}<Badge tone="sand">{tr('Regulamin', 'Rules')}</Badge>{tr(' opisują zasady grantodawcy (tu: fikcyjne). Ocena dopasowania łączy je z danymi z Twojego profilu.', ' describe the funder’s rules (here: fictional). The fit assessment combines them with your profile data.')}
          </Card>
        </aside>
      </div>

      {confirmModal}
    </div>
  )
}

function Section({ icon, title, children, source }: { icon: ReactNode; title: string; children: ReactNode; source?: boolean }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between border-b border-navy-100 pb-3">
        <CardTitle className="flex items-center gap-2"><span className="text-teal-600">{icon}</span>{title}</CardTitle>
        {source && <Badge tone="sand">{tr('Regulamin', 'Rules')}</Badge>}
      </CardHeader>
      <CardContent className="pt-4">{children}</CardContent>
    </Card>
  )
}

function Fact({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 text-navy-400">{icon}</span>
      <div><dt className="text-xs uppercase tracking-wide text-navy-400">{label}</dt><dd className="font-medium text-navy">{value}</dd></div>
    </div>
  )
}
