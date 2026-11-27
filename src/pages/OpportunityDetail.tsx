import { useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CalendarClock, CheckCircle2, Coins, ExternalLink, FileText, Handshake, Info, MapPin, PiggyBank, Sparkles, Star, Timer, Users, XCircle, ClipboardList, ShieldCheck } from 'lucide-react'
import { getOpportunity } from '@/data/opportunities'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Modal, ScoreRing } from '@/components/ui'
import { CheckRow, DemoBanner, EligibilityBadge, InformalBadge, OpportunityStatusBadge } from '@/components/domain'
import { MatchExplanation } from '@/components/MatchExplanation'
import { useStore } from '@/store/AppStore'
import { APPLICANT_MODE_LABELS, AREA_LABELS, ORG_TYPE_LABELS } from '@/lib/labels'
import { cn, deadlineLabel, formatDate, formatMonth, formatPLN } from '@/lib/format'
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

  if (!o) return <div className="py-20 text-center text-navy-500">Nie znaleziono naboru. <Link className="text-teal-700 underline" to="/finansowanie">Wróć do listy</Link></div>

  const m = matches[o.id]
  const fav = state.favorites.includes(o.id)
  const existing = state.applications.find((a) => a.opportunityId === o.id)
  const closed = o.status === 'zamkniety'

  const start = () => {
    if (existing) return nav(`/wnioski/${existing.id}`)
    if (m?.eligibility === 'niespelnione' && !confirm) return setConfirm(true)
    const d = createApplication(o.id)
    notify('Utworzono szkic wniosku')
    nav(`/wnioski/${d.id}`)
  }

  const cta = (
    <Button size="lg" className="w-full" onClick={start} disabled={closed || !state.profile}>
      <Sparkles className="h-4 w-4" /> {existing ? 'Kontynuuj wniosek' : 'Przygotuj wniosek'}
    </Button>
  )

  const confirmModal = (
    <Modal open={confirm} onClose={() => setConfirm(false)} title="Niespełnione wymogi obowiązkowe"
        footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>Anuluj</Button><Button onClick={start}>Utwórz szkic mimo to</Button></>}>
        <p className="text-sm text-navy-600">Na podstawie profilu ten nabór ma niespełnione wymogi obowiązkowe:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-red-700">{m?.checks.filter((c) => c.status === 'niespelnione' && c.mandatory).map((c) => <li key={c.id}>{c.label}: {c.detail}</li>)}</ul>
        <p className="mt-3 text-sm text-navy-600">Możesz przygotować szkic (np. aby wykorzystać go później), ale w obecnej formie wniosek prawdopodobnie zostanie odrzucony formalnie.</p>
      </Modal>
  )

  if (o.programmeId) {
    const fm = matchForm(o, { formId: undefined, expectedFormId: undefined, docKind: 'wniosek', altFormAck: undefined, fields: {} })
    return (
      <div>
        <Link to="/finansowanie" className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" /> Wszystkie nabory</Link>
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><Badge tone="mint">Baza wiedzy – dane z dokumentów</Badge><OpportunityStatusBadge status={o.status} /><Badge tone={fm.status === 'brak' ? 'red' : 'sand'}>{FORM_MATCH_LABELS[fm.status]}</Badge></div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-navy md:text-[28px]">{o.name}</h1>
            <p className="mt-1 text-sm text-navy-500">{o.funder}</p>
          </div>
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <RequirementsSheet o={o} />
          <div className="space-y-4">
            <Card className="p-5">
              {m ? <><div className="flex items-center gap-3"><ScoreRing value={m.score} /><EligibilityBadge value={m.eligibility} /></div><div className="mt-3"><MatchExplanation m={m} compact /></div></> : <p className="text-sm text-navy-500">Uzupełnij profil, aby ocenić dopasowanie.</p>}
              <div className="mt-4">{cta}</div>
              <p className="mt-2 text-xs text-navy-500">{closed ? 'Nabór zakończony lub historyczny – rekord służy jako przykład struktury.' : 'Przed złożeniem sprawdź aktualny regulamin u grantodawcy.'}</p>
            </Card>
          </div>
        </div>
        {confirmModal}
      </div>
    )
  }

  return (
    <div>
      <Link to="/finansowanie" className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" /> Wszystkie nabory</Link>

      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><DemoBanner /><OpportunityStatusBadge status={o.status} /></div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-navy md:text-[28px]">{o.name}</h1>
          <p className="mt-1 text-sm text-navy-500">{o.funder} · {o.funderType} <span className="text-navy-300">(organizacja fikcyjna)</span></p>
        </div>
        <Button variant="outline" onClick={() => { toggleFavorite(o.id); notify(fav ? 'Usunięto z ulubionych' : 'Dodano do ulubionych', 'info') }} aria-pressed={fav}>
          <Star className={cn('h-4 w-4', fav && 'fill-amber-400 text-amber-500')} /> {fav ? 'W ulubionych' : 'Dodaj do ulubionych'}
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
                  <CardTitle>Dopasowanie do Twojego profilu</CardTitle>
                  <div className="mt-1.5 flex flex-wrap gap-2"><EligibilityBadge value={m.eligibility} /><InformalBadge mode={m.informalGroup.mode} /></div>
                </div>
              </CardHeader>
              <CardContent className="pt-5">
                {state.profile?.orgType === 'grupa_nieformalna' && (
                  <div className={cn('mb-5 flex gap-3 rounded-xl p-4 text-sm', m.informalGroup.mode === 'direct' ? 'bg-mint text-teal-900' : m.informalGroup.mode === 'with_partner' ? 'bg-violet-50 text-violet-900' : 'bg-red-50 text-red-900')}>
                    {m.informalGroup.mode === 'direct' ? <Users className="mt-0.5 h-5 w-5 shrink-0" /> : m.informalGroup.mode === 'with_partner' ? <Handshake className="mt-0.5 h-5 w-5 shrink-0" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
                    <div><p className="font-semibold">Czy Wasza grupa nieformalna może aplikować?</p><p className="mt-0.5">{m.informalGroup.text}</p></div>
                  </div>
                )}
                <MatchExplanation m={m} />
              </CardContent>
            </Card>
          ) : (
            <Card className="flex items-center gap-3 p-4 text-sm text-navy-600"><Info className="h-5 w-5 text-navy-400" /> <span className="flex-1">Uzupełnij profil, aby zobaczyć dopasowanie i ocenę wymogów formalnych.</span><Link to="/profil"><Button size="sm">Profil</Button></Link></Card>
          )}

          {m && (
            <Section icon={<ClipboardList className="h-4 w-4" />} title="Lista kontrolna kwalifikowalności">
              <p className="mb-2 text-sm text-navy-500">Ocena wstępna na podstawie profilu i (fikcyjnego) regulaminu. Brak informacji oznaczamy jako „Do weryfikacji” – nigdy nie zakładamy, że wymóg jest spełniony.</p>
              <ul className="divide-y divide-navy-100">{m.checks.map((c) => <CheckRow key={c.id} check={c} />)}</ul>
            </Section>
          )}

          <Section icon={<Info className="h-4 w-4" />} title="Opis programu" source>
            <p className="text-sm leading-relaxed text-navy-600">{o.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{o.areas.map((a) => <Badge key={a} tone="sand">{AREA_LABELS[a]}</Badge>)}</div>
          </Section>

          <Section icon={<ShieldCheck className="h-4 w-4" />} title="Priorytety finansowania" source>
            <ul className="list-disc space-y-1 pl-5 text-sm text-navy-600">{o.priorities.map((x) => <li key={x}>{x}</li>)}</ul>
          </Section>

          <Section icon={<Users className="h-4 w-4" />} title="Kto może składać wnioski" source>
            <ul className="divide-y divide-navy-100">
              {o.eligibleApplicants.map((e) => (
                <li key={e.type} className={cn('flex flex-col gap-1 py-2.5 sm:flex-row sm:items-start sm:gap-4', state.profile?.orgType === e.type && 'rounded-lg bg-mint/50 px-2')}>
                  <span className="w-52 shrink-0 text-sm font-medium text-navy">{ORG_TYPE_LABELS[e.type]}{state.profile?.orgType === e.type && <span className="ml-1 text-xs text-teal-700">(Wy)</span>}</span>
                  <div className="text-sm">
                    <span className={cn('font-medium', e.mode === 'direct' ? 'text-teal-700' : e.mode === 'with_partner' ? 'text-violet-700' : 'text-red-700')}>{APPLICANT_MODE_LABELS[e.mode]}</span>
                    {e.note && <p className="text-navy-500">{e.note}</p>}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-navy-500"><MapPin className="h-4 w-4" /> {o.geography.note}</p>
          </Section>

          <Section icon={<PiggyBank className="h-4 w-4" />} title="Wkład własny" source>
            <p className="text-sm text-navy-600">{o.ownContribution.required ? `Wymagany: min. ${o.ownContribution.minPercent}% wartości projektu.` : 'Nie jest wymagany.'} {o.ownContribution.note}</p>
          </Section>

          <Section icon={<Coins className="h-4 w-4" />} title="Koszty kwalifikowane i niekwalifikowane" source>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-sm font-semibold text-teal-700">Można sfinansować</p>
                <ul className="space-y-1.5 text-sm text-navy-600">{o.eligibleCosts.map((c) => <li key={c} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />{c}</li>)}</ul>
              </div>
              <div>
                <p className="mb-1.5 text-sm font-semibold text-red-700">Nie można sfinansować</p>
                <ul className="space-y-1.5 text-sm text-navy-600">{o.ineligibleCosts.map((c) => <li key={c} className="flex gap-2"><XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />{c}</li>)}</ul>
              </div>
            </div>
          </Section>

          <Section icon={<FileText className="h-4 w-4" />} title="Wymagane załączniki" source>
            <ul className="divide-y divide-navy-100">
              {o.requiredDocuments.map((d) => (
                <li key={d.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div><p className="text-navy">{d.name}</p>{d.note && <p className="text-xs text-navy-400">{d.note}</p>}</div>
                  <Badge tone={d.mandatory ? 'red' : 'neutral'}>{d.mandatory ? 'Obowiązkowy' : 'Opcjonalny'}</Badge>
                </li>
              ))}
            </ul>
          </Section>

          <Section icon={<ClipboardList className="h-4 w-4" />} title="Kryteria oceny" source>
            <ul className="divide-y divide-navy-100">
              {o.evaluationCriteria.map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                  <div><p className="font-medium text-navy">{c.name}</p>{c.description && <p className="text-navy-500">{c.description}</p>}</div>
                  <span className="shrink-0 font-semibold text-navy">{c.maxPoints} pkt</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section icon={<ClipboardList className="h-4 w-4" />} title="Jak złożyć wniosek" source>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-navy-600">{o.applicationInstructions.map((x) => <li key={x}>{x}</li>)}</ol>
            <p className="mt-3 rounded-lg bg-canvas p-3 text-xs text-navy-500">ImpactBridge nie składa wniosków automatycznie. Wniosek zawsze składasz samodzielnie w systemie grantodawcy.</p>
          </Section>

          <Section icon={<ExternalLink className="h-4 w-4" />} title="Źródło i dokumentacja">
            <div className="mb-3 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              To fikcyjny nabór przykładowego projektu. Poniższe adresy są przykładowe (domena example.org) i nie prowadzą do prawdziwych dokumentów.
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs uppercase tracking-wide text-navy-400">Oficjalne źródło</dt><dd className="break-all text-navy-600">{o.sourceUrl}</dd></div>
              <div><dt className="text-xs uppercase tracking-wide text-navy-400">Ostatnia weryfikacja danych</dt><dd className="text-navy-600">{formatDate(o.lastVerified)}</dd></div>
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
              <Fact icon={<Coins className="h-4 w-4" />} label="Kwota dotacji" value={`${formatPLN(o.minGrant)} – ${formatPLN(o.maxGrant)}`} />
              <Fact icon={<CalendarClock className="h-4 w-4" />} label="Termin składania" value={`${formatDate(o.deadline)} (${deadlineLabel(o.deadline)})`} />
              {o.opensAt && <Fact icon={<CalendarClock className="h-4 w-4" />} label="Start naboru" value={formatDate(o.opensAt)} />}
              <Fact icon={<Timer className="h-4 w-4" />} label="Czas realizacji" value={`${o.minDurationMonths}–${o.maxDurationMonths} mies., zakończenie do ${formatMonth(o.latestEnd)}`} />
              <Fact icon={<PiggyBank className="h-4 w-4" />} label="Wkład własny" value={o.ownContribution.required ? `min. ${o.ownContribution.minPercent}%` : 'nie wymagany'} />
              <Fact icon={<MapPin className="h-4 w-4" />} label="Obszar" value={o.geography.scope === 'cała Polska' ? 'Cała Polska' : o.geography.voivodeships!.join(', ')} />
            </dl>
            <div className="mt-5">{cta}</div>
            {closed && <p className="mt-2 text-xs text-navy-500">Nabór jest zamknięty – nie można przygotować wniosku.</p>}
            {!state.profile && <p className="mt-2 text-xs text-navy-500">Najpierw <Link to="/profil" className="text-teal-700 underline">uzupełnij profil</Link> – na jego podstawie przygotujemy wniosek.</p>}
            {m?.eligibility === 'niespelnione' && !closed && <p className="mt-2 text-xs text-red-700">Uwaga: ten nabór ma niespełnione wymogi obowiązkowe.</p>}
          </Card>
          <Card className="p-4 text-xs leading-relaxed text-navy-500">
            <p className="mb-1 font-semibold text-navy">Skąd pochodzą informacje?</p>
            Sekcje oznaczone <Badge tone="sand">Regulamin</Badge> opisują zasady grantodawcy (tu: fikcyjne). Ocena dopasowania łączy je z danymi z Twojego profilu.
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
        {source && <Badge tone="sand">Regulamin</Badge>}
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
