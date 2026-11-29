import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Info, Pencil, Save, Search, Wand2 } from 'lucide-react'
import type { Area, OrgProfile, OrgType, OwnContribution, Voivodeship } from '@/types'
import { Badge, Button, Card, Field, Input, PageHeader, Progress, Select, Textarea } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { EMPTY_PROFILE, DEMO_PROFILE } from '@/data/demoProfile'
import { AREA_LABELS, ORG_TYPE_LABELS, OWN_CONTRIBUTION_LABELS, VOIVODESHIPS } from '@/lib/labels'
import { RegistryCheckPanel } from '@/components/RegistryCheckPanel'
import { PROFILE_STEPS, isFilled, profileCompletion, stepCompletion } from '@/lib/profile'
import { cn, formatMonth, formatPLN } from '@/lib/format'
import { LAW_SHORT, sphereLabel, spheresForAreas } from '@/data/legal'

const STEP_COUNT = PROFILE_STEPS.length // + podsumowanie

export default function Profile() {
  const { state, saveProfile, notify, workspace } = useStore()
  const nav = useNavigate()
  const [p, setP] = useState<OrgProfile>(() => ({ ...EMPTY_PROFILE, ...(state.profile ?? {}) }))
  // podsumowanie tylko dla profilu z nazwą; świeży profil (np. z formularza na stronie powitalnej) zaczyna od kroku 1
  const [step, setStep] = useState(() => (state.profile?.name?.trim() ? STEP_COUNT : 0))
  const [dirty, setDirty] = useState(false)
  const completion = useMemo(() => profileCompletion(p), [p])

  const set = <K extends keyof OrgProfile>(k: K, v: OrgProfile[K]) => {
    setP((prev) => ({ ...prev, [k]: v }))
    setDirty(true)
  }
  const numVal = (v: number | null) => (v == null ? '' : String(v))
  const toNum = (s: string) => (s.trim() === '' ? null : Math.max(0, Number(s.replace(/\s/g, '').replace(',', '.'))))

  const save = (msg = 'Profil zapisany') => {
    saveProfile(p)
    setDirty(false)
    notify(msg)
  }
  const goTo = (n: number) => {
    if (dirty) save('Zapisano zmiany w profilu')
    setStep(n)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const fillDemoStep = () => {
    if (step >= STEP_COUNT) return
    const keys = PROFILE_STEPS[step].fields.map((f) => f.key)
    const patch: Partial<OrgProfile> = {}
    for (const k of keys) (patch as Record<string, unknown>)[k] = DEMO_PROFILE[k]
    if (PROFILE_STEPS[step].id === 'resources') patch.ownContributionDetails = DEMO_PROFILE.ownContributionDetails
    setP((prev) => ({ ...prev, ...patch }))
    setDirty(true)
    notify('Wstawiono dane przykładowego projektu', 'info')
  }

  const current = PROFILE_STEPS[step]

  return (
    <div>
      <PageHeader
        title="Profil organizacji"
        description="Wypełniasz go raz. Na jego podstawie dopasowujemy nabory i uzupełniamy wnioski. Podawaj tylko prawdziwe informacje – asystent nie dopisuje faktów, których tu nie ma."
        actions={
          <Button variant="outline" onClick={() => save()} disabled={!dirty}><Save className="h-4 w-4" /> Zapisz profil</Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Stepper */}
        <Card className="h-fit min-w-0 p-4 lg:sticky lg:top-6">
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium text-navy">Kompletność</span>
              <span className="font-semibold text-teal-700">{completion.pct}%</span>
            </div>
            <Progress value={completion.pct} />
          </div>
          <ol className="flex gap-1 overflow-x-auto lg:flex-col">
            {[...PROFILE_STEPS, null].map((s, i) => {
              const c = s ? stepCompletion(p, s) : null
              const done = c ? c.done === c.total : completion.missingRequired.length === 0
              return (
                <li key={i} className="shrink-0">
                  <button
                    onClick={() => goTo(i)}
                    className={cn('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors', step === i ? 'bg-mint text-teal-800' : 'text-navy-600 hover:bg-navy-50')}
                  >
                    <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold', done ? 'bg-teal-600 text-white' : step === i ? 'bg-surface text-teal-700 ring-1 ring-teal-300' : 'bg-navy-50 text-navy-500')}>
                      {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span className="whitespace-nowrap font-medium lg:whitespace-normal">{s ? s.title : 'Podsumowanie'}</span>
                    {c && <span className="ml-auto hidden text-xs text-navy-400 lg:inline">{c.done}/{c.total}</span>}
                  </button>
                </li>
              )
            })}
          </ol>
        </Card>

        <div className="min-w-0">
          {current ? (
            <Card>
              <div className="flex flex-col gap-3 border-b border-navy-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">Krok {step + 1} z {STEP_COUNT}</p>
                  <h2 className="mt-0.5 text-lg font-semibold text-navy">{current.title}</h2>
                </div>
                {workspace === 'sample' && <Button variant="soft" size="sm" onClick={fillDemoStep}><Wand2 className="h-4 w-4" /> Wstaw dane przykładowego projektu</Button>}
              </div>
              <div className="grid gap-5 p-5 md:grid-cols-2">
                {current.id === 'basic' && (
                  <>
                    <Field label="Nazwa organizacji lub inicjatywy" required className="md:col-span-2">
                      <Input value={p.name} onChange={(e) => set('name', e.target.value)} placeholder="np. Sąsiedzka Pracownia Rowerowa" />
                    </Field>
                    <Field label="Forma organizacji" required hint="Od formy zależy, do których naborów możesz aplikować samodzielnie.">
                      <Select value={p.orgType} onChange={(e) => set('orgType', e.target.value as OrgType)}>
                        <option value="">Wybierz…</option>
                        {Object.entries(ORG_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </Select>
                    </Field>
                    <Field label="Status prawny" hint="Np. wpis do KRS, ewidencja starosty, grupa bez osobowości prawnej.">
                      <Input value={p.legalStatus} onChange={(e) => set('legalStatus', e.target.value)} />
                    </Field>
                    <Field label="Numer KRS / ewidencji" hint={p.orgType === 'grupa_nieformalna' ? 'Grupy nieformalne nie mają numeru rejestrowego – zostaw puste.' : 'Jeśli dotyczy.'}>
                      <Input value={p.registrationNumber} onChange={(e) => set('registrationNumber', e.target.value)} disabled={p.orgType === 'grupa_nieformalna'} />
                    </Field>
                    <Field label="Strona www / media społecznościowe">
                      <Input value={p.website} onChange={(e) => set('website', e.target.value)} placeholder="np. facebook.com/…" />
                    </Field>
                    <Field label="Miejscowość" required>
                      <Input value={p.city} onChange={(e) => set('city', e.target.value)} />
                    </Field>
                    <Field label="Województwo" required>
                      <Select value={p.voivodeship} onChange={(e) => set('voivodeship', e.target.value as Voivodeship)}>
                        <option value="">Wybierz…</option>
                        {VOIVODESHIPS.map((v) => <option key={v} value={v}>{v}</option>)}
                      </Select>
                    </Field>
                    <div className="md:col-span-2 border-t border-navy-100 pt-4">
                      <p className="text-sm font-semibold text-navy">Dane formalne i kontaktowe</p>
                      <p className="text-xs text-navy-400">Nieobowiązkowe w profilu, ale potrzebne w niemal każdym formularzu – wpisz je raz, a trafią do wszystkich wniosków.</p>
                    </div>
                    <Field label="Adres siedziby / do korespondencji" className="md:col-span-2"><Input value={p.address} onChange={(e) => set('address', e.target.value)} /></Field>
                    <Field label="E-mail"><Input type="email" value={p.email} onChange={(e) => set('email', e.target.value)} /></Field>
                    <Field label="Telefon"><Input value={p.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
                    {p.orgType !== 'grupa_nieformalna' && (
                      <>
                        <Field label="NIP"><Input value={p.nip} onChange={(e) => set('nip', e.target.value)} /></Field>
                        <Field label="REGON"><Input value={p.regon} onChange={(e) => set('regon', e.target.value)} /></Field>
                        <RegistryCheckPanel p={p} onApply={(patch) => { setP((x) => ({ ...x, ...patch })); setDirty(true) }} />
                      </>
                    )}
                    <Field label="Osoby upoważnione do reprezentacji" hint="Imiona, nazwiska i funkcje zgodnie z rejestrem – dla grupy nieformalnej: osoby podpisujące wniosek."><Input value={p.representatives} onChange={(e) => set('representatives', e.target.value)} /></Field>
                    <Field label="Osoba do kontaktu w sprawie wniosku" hint="Imię i nazwisko, telefon, e-mail."><Input value={p.contactPerson} onChange={(e) => set('contactPerson', e.target.value)} /></Field>
                    <Field label="Numer rachunku bankowego" className="md:col-span-2" hint="Wymagany m.in. w ofertach do samorządu."><Input value={p.bankAccount} onChange={(e) => set('bankAccount', e.target.value)} /></Field>
                    {p.orgType === 'grupa_nieformalna' && (
                      <div className="flex gap-2 rounded-xl bg-mint p-3 text-sm text-teal-900 md:col-span-2">
                        <Info className="mt-0.5 h-4 w-4 shrink-0" />
                        Grupa nieformalna nie jest organizacją pozarządową w rozumieniu ustawy o pożytku publicznym (art. 3 ust. 2), dlatego część programów wymaga zarejestrowanego partnera. Przy każdym naborze pokażemy, która opcja obowiązuje – oraz ścieżki dostępne bezpośrednio dla mieszkańców, np. inicjatywę lokalną (art. 19b).
                      </div>
                    )}
                  </>
                )}

                {current.id === 'mission' && (
                  <>
                    <Field label="Misja i główne cele" required className="md:col-span-2">
                      <Textarea value={p.mission} onChange={(e) => set('mission', e.target.value)} />
                    </Field>
                    <Field label="Obszary działalności" required className="md:col-span-2" hint="Wybierz wszystkie pasujące – wpływają na dopasowanie tematyczne.">
                      <div className="flex flex-wrap gap-2">
                        {(Object.keys(AREA_LABELS) as Area[]).map((a) => {
                          const on = p.areas.includes(a)
                          return (
                            <button key={a} type="button" onClick={() => set('areas', on ? p.areas.filter((x) => x !== a) : [...p.areas, a])}
                              className={cn('rounded-full border px-3 py-1.5 text-sm transition-colors', on ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-navy-100 bg-surface text-navy-600 hover:border-navy-200')}
                              aria-pressed={on}>
                              {on && <Check className="-ml-0.5 mr-1 inline h-3.5 w-3.5" />}{AREA_LABELS[a]}
                            </button>
                          )
                        })}
                      </div>
                    </Field>
                    <Field label="Grupy docelowe" required className="md:col-span-2">
                      <Input value={p.targetGroups} onChange={(e) => set('targetGroups', e.target.value)} placeholder="np. dzieci w wieku 8–14 lat z osiedla" />
                    </Field>
                    <Field label="Bieżące działania" className="md:col-span-2">
                      <Textarea value={p.activities} onChange={(e) => set('activities', e.target.value)} />
                    </Field>
                    <Field label="Dotychczasowe projekty i doświadczenie" className="md:col-span-2" hint="Jeśli nie macie jeszcze doświadczenia grantowego – napisz to wprost. To normalne i nie dyskwalifikuje.">
                      <Textarea value={p.previousProjects} onChange={(e) => set('previousProjects', e.target.value)} />
                    </Field>
                  </>
                )}

                {current.id === 'resources' && (
                  <>
                    <Field label="Liczba członków" required><Input type="number" min={0} value={numVal(p.members)} onChange={(e) => set('members', toNum(e.target.value))} /></Field>
                    <Field label="Liczba wolontariuszy"><Input type="number" min={0} value={numVal(p.volunteers)} onChange={(e) => set('volunteers', toNum(e.target.value))} /></Field>
                    <Field label="Liczba pracowników"><Input type="number" min={0} value={numVal(p.employees)} onChange={(e) => set('employees', toNum(e.target.value))} /></Field>
                    <Field label="Przybliżony roczny budżet (zł)" hint="Zostaw puste, jeśli nie macie budżetu."><Input type="number" min={0} value={numVal(p.annualBudget)} onChange={(e) => set('annualBudget', toNum(e.target.value))} /></Field>
                    <Field label="Sprzęt i infrastruktura" className="md:col-span-2"><Textarea value={p.equipment} onChange={(e) => set('equipment', e.target.value)} /></Field>
                    <Field label="Możliwość wniesienia wkładu własnego" required className="md:col-span-2">
                      <Select value={p.ownContribution} onChange={(e) => set('ownContribution', e.target.value as OwnContribution)}>
                        <option value="">Wybierz…</option>
                        {Object.entries(OWN_CONTRIBUTION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </Select>
                    </Field>
                    <Field label="Opis wkładu własnego" className="md:col-span-2" hint="Np. praca wolontariuszy, użyczenie sprzętu – z szacunkową wartością, jeśli ją znacie.">
                      <Textarea value={p.ownContributionDetails} onChange={(e) => set('ownContributionDetails', e.target.value)} className="min-h-[72px]" />
                    </Field>
                  </>
                )}

                {current.id === 'project' && (
                  <>
                    <Field label="Tytuł projektu" required className="md:col-span-2"><Input value={p.projectTitle} onChange={(e) => set('projectTitle', e.target.value)} /></Field>
                    <Field label="Problem, który rozwiązuje projekt" required className="md:col-span-2"><Textarea value={p.projectProblem} onChange={(e) => set('projectProblem', e.target.value)} /></Field>
                    <Field label="Planowane działania" required className="md:col-span-2" hint="Oddziel działania średnikiem lub nową linią – asystent zamieni je na listę."><Textarea value={p.projectActivities} onChange={(e) => set('projectActivities', e.target.value)} /></Field>
                    <Field label="Odbiorcy projektu" required className="md:col-span-2"><Textarea value={p.projectBeneficiaries} onChange={(e) => set('projectBeneficiaries', e.target.value)} className="min-h-[72px]" /></Field>
                    <Field label="Oczekiwany wpływ społeczny" required className="md:col-span-2"><Textarea value={p.projectImpact} onChange={(e) => set('projectImpact', e.target.value)} className="min-h-[72px]" /></Field>
                    <Field label="Szacowany budżet projektu (zł)" required><Input type="number" min={0} value={numVal(p.projectBudget)} onChange={(e) => set('projectBudget', toNum(e.target.value))} /></Field>
                    <Field label="Potrzebne dofinansowanie (zł)" required hint={p.projectBudget && p.fundingNeeded ? `Wkład własny: ${formatPLN(p.projectBudget - p.fundingNeeded)} (${(((p.projectBudget - p.fundingNeeded) / p.projectBudget) * 100).toFixed(1)}%)` : undefined}>
                      <Input type="number" min={0} value={numVal(p.fundingNeeded)} onChange={(e) => set('fundingNeeded', toNum(e.target.value))} />
                    </Field>
                    <Field label="Miejsce realizacji" required className="md:col-span-2"><Input value={p.projectLocation} onChange={(e) => set('projectLocation', e.target.value)} /></Field>
                    <Field label="Czas trwania (miesiące)" required><Input type="number" min={1} max={36} value={numVal(p.projectDurationMonths)} onChange={(e) => set('projectDurationMonths', toNum(e.target.value))} /></Field>
                    <Field label="Planowany start"><Input type="month" value={p.projectStart} onChange={(e) => set('projectStart', e.target.value)} /></Field>
                    <Field label="Planowana liczba uczestników" hint="Realna liczba – wiele formularzy pyta o nią w osobnym polu."><Input type="number" min={0} value={numVal(p.projectParticipants)} onChange={(e) => set('projectParticipants', toNum(e.target.value))} /></Field>
                  </>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-navy-100 p-4">
                <Button variant="ghost" onClick={() => goTo(Math.max(0, step - 1))} disabled={step === 0}><ArrowLeft className="h-4 w-4" /> Wstecz</Button>
                <Button onClick={() => goTo(step + 1)}>Zapisz i dalej <ArrowRight className="h-4 w-4" /></Button>
              </div>
            </Card>
          ) : (
            <Summary p={p} completion={completion} onEdit={goTo} onFind={() => { if (dirty) save(); nav('/finansowanie') }} />
          )}
        </div>
      </div>
    </div>
  )
}

function Summary({ p, completion, onEdit, onFind }: { p: OrgProfile; completion: ReturnType<typeof profileCompletion>; onEdit: (n: number) => void; onFind: () => void }) {
  const display = (k: keyof OrgProfile): string => {
    const v = p[k]
    if (!isFilled(v)) return ''
    if (k === 'orgType') return ORG_TYPE_LABELS[v as OrgType]
    if (k === 'areas') return (v as Area[]).map((a) => AREA_LABELS[a]).join(', ')
    if (k === 'ownContribution') return OWN_CONTRIBUTION_LABELS[v as Exclude<OwnContribution, ''>]
    if (k === 'projectBudget' || k === 'fundingNeeded' || k === 'annualBudget') return formatPLN(v as number)
    if (k === 'projectStart') return formatMonth(v as string)
    return String(v)
  }
  return (
    <div className="space-y-4">
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <CheckCircle2 className={cn('mt-0.5 h-6 w-6 shrink-0', completion.missingRequired.length ? 'text-amber-500' : 'text-teal-600')} />
          <div>
            <p className="font-semibold text-navy">{completion.missingRequired.length ? `Brakuje ${completion.missingRequired.length} wymaganych informacji` : 'Profil gotowy do dopasowania naborów'}</p>
            <p className="text-sm text-navy-500">
              {completion.missingRequired.length
                ? `Uzupełnij: ${completion.missingRequired.map((f) => f.label.toLowerCase()).join(', ')}. Brakujące dane oznaczymy jako „Do weryfikacji”.`
                : 'Profil jest zapisany w tej przeglądarce i będzie używany we wszystkich wnioskach.'}
            </p>
          </div>
        </div>
        <Button onClick={onFind} className="shrink-0"><Search className="h-4 w-4" /> Znajdź finansowanie</Button>
      </Card>
      {p.areas.length > 0 && (
        <Card className="p-5">
          <p className="font-semibold text-navy">Sfery pożytku publicznego</p>
          <p className="mt-0.5 text-sm text-navy-500">Wasze obszary działalności odpowiadają sferom zadań publicznych z art. 4 ust. 1 ustawy. Przyda się to przy wypełnianiu pola „Rodzaj zadania publicznego” w ofertach do samorządu.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {spheresForAreas(p.areas).map((s) => <li key={s}><Badge tone="sand">pkt {s} – {sphereLabel(s)}</Badge></li>)}
          </ul>
          <p className="mt-2 text-xs text-navy-400">Przypisanie przybliżone – zweryfikuj w ogłoszeniu konkursu. Źródło: {LAW_SHORT}, art. 4 ust. 1.</p>
        </Card>
      )}
      {PROFILE_STEPS.map((s, i) => (
        <Card key={s.id}>
          <div className="flex items-center justify-between border-b border-navy-100 px-5 py-3">
            <h3 className="font-semibold text-navy">{s.title}</h3>
            <Button variant="ghost" size="sm" onClick={() => onEdit(i)}><Pencil className="h-3.5 w-3.5" /> Edytuj</Button>
          </div>
          <dl className="grid gap-x-6 gap-y-3 p-5 sm:grid-cols-2">
            {s.fields.map((f) => {
              const v = display(f.key)
              return (
                <div key={f.key} className={cn(['mission', 'projectProblem', 'projectActivities', 'activities', 'previousProjects', 'projectBeneficiaries', 'projectImpact', 'equipment'].includes(f.key) && 'sm:col-span-2')}>
                  <dt className="text-xs font-medium uppercase tracking-wide text-navy-400">{f.label}</dt>
                  <dd className="mt-0.5 text-sm text-navy">
                    {v || (f.key === 'registrationNumber' && p.orgType === 'grupa_nieformalna'
                      ? <span className="text-navy-400">Nie dotyczy</span>
                      : <Badge tone={f.required ? 'red' : 'neutral'}>{f.required ? 'Wymaga uzupełnienia' : 'Nie podano'}</Badge>)}
                  </dd>
                </div>
              )
            })}
          </dl>
        </Card>
      ))}
    </div>
  )
}
