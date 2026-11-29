import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Briefcase, Building2, Check, Minus, Users } from 'lucide-react'
import { Logo } from '@/components/layout/AppLayout'
import { useStore } from '@/store/AppStore'
import { DEMO_PROFILE, EMPTY_PROFILE } from '@/data/demoProfile'
import { KB_OPPORTUNITIES } from '@/knowledge/adapter'
import { matchOpportunity } from '@/lib/matching'
import { profileCompletion } from '@/lib/profile'
import { cn } from '@/lib/format'
import { ArrowButton } from '@/components/ui'
import { BridgeArt } from '@/components/BridgeArt'
import type { CheckStatus, OrgType } from '@/types'

/* Strona powitalna w stylu „soft minimal”: lekka typografia geometryczna, karty-bento w trzech materiałach
 * (matowe szkło, biel z szarą kieszenią, pełny granat) nad błyszczącą kulą w kolorach marki.
 * Treści to prawdziwe funkcje i dane aplikacji – ocena w karcie jest liczona na żywo dla przykładowego (fikcyjnego) projektu. */

const STATUS: Record<CheckStatus, { label: string; color: string; bg: string; glyph: ReactNode }> = {
  spelnione: { label: 'Spełniony', color: 'text-[#12805C]', bg: 'bg-[#12805C]', glyph: <Check className="h-3.5 w-3.5" strokeWidth={3} /> },
  do_weryfikacji: { label: 'Do sprawdzenia', color: 'text-[#B7791F]', bg: 'bg-[#B7791F]', glyph: <span className="text-[0.8125rem] font-bold leading-none">!</span> },
  niespelnione: { label: 'Niespełniony', color: 'text-[#4B5F85]', bg: 'bg-[#4B5F85]', glyph: <Minus className="h-3.5 w-3.5" strokeWidth={3} /> },
}
const SOURCE_LABEL: Record<string, string> = { profil: 'Profil', regulamin: 'Przepisy', 'profil + regulamin': 'Profil + przepisy' }

const NOWEFIO_PDF = 'https://niw.gov.pl/wp-content/uploads/2026/11/Regulamin-NOWEFIO-2027-Priorytety-2-4.pdf'

function Orb({ className, style, soft }: { className: string; style?: React.CSSProperties; soft?: boolean }) {
  return <div aria-hidden="true" className={cn(soft ? 'ib-orb-soft' : 'ib-orb', className)} style={style} />
}
const H2 = 'text-[clamp(2rem,1.4rem+2vw,3rem)] font-normal leading-[1.08]'
const VOIVODESHIPS = ['dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie', 'łódzkie', 'małopolskie', 'mazowieckie', 'opolskie', 'podkarpackie', 'podlaskie', 'pomorskie', 'śląskie', 'świętokrzyskie', 'warmińsko-mazurskie', 'wielkopolskie', 'zachodniopomorskie']

export default function Welcome() {
  const { loadDemo, startEmpty, saveProfile } = useStore()
  const nav = useNavigate()
  const [role, setRole] = useState<OrgType | 'firma'>('fundacja')
  const [region, setRegion] = useState('')

  // prawdziwa ocena aplikacji: przykładowy projekt × mały grant z art. 19a (opis programu z bazy wiedzy)
  const demo = useMemo(() => {
    const o = KB_OPPORTUNITIES.find((x) => x.id === 'kb:maly-grant-19a') ?? KB_OPPORTUNITIES[0]
    const m = matchOpportunity(DEMO_PROFILE, o)
    const rows = m.checks.filter((c) => c.mandatory).slice(0, 4)
    return { o, m, rows, met: rows.filter((c) => c.status === 'spelnione').length, readiness: profileCompletion(DEMO_PROFILE).pct, legalFail: m.checks.some((c) => c.id === 'legal' && c.status === 'niespelnione') }
  }, [])

  // przy „ogranicz ruch” bez animowanego przewijania
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  const startProfile = () => { startEmpty(); nav('/profil') }
  const openDemo = (to = '/') => { loadDemo(); nav(to) }
  const startFromForm = () => {
    if (role === 'firma') { nav('/siec'); return }
    startEmpty(); saveProfile({ ...EMPTY_PROFILE, orgType: role, voivodeship: region as typeof EMPTY_PROFILE.voivodeship }); nav('/profil')
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#DCE7FB_0%,#EEF3FD_30%,#F7F9FD_100%)] text-[#0A1F44]">
      <Orb soft className="h-[56rem] w-[56rem]" style={{ left: '38%', top: '6rem' }} />

      {/* NAWIGACJA – szklana kapsuła */}
      <header className="sticky top-4 z-40 mx-auto max-w-[1296px] px-4 sm:top-6 sm:px-5 xl:px-0">
        <nav className="ib-glass flex h-[4.25rem] items-center gap-4 rounded-full pl-6 pr-2.5" aria-label="Nawigacja strony">
          <Logo className="h-11" />
          <div className="ml-auto hidden items-center gap-9 font-display text-[0.9375rem] text-[#4B5F85] md:flex">
            <button onClick={() => scrollTo('dla-kogo')} className="hover:text-[#0A1F44]">Dla kogo</button>
            <button onClick={() => scrollTo('jak-to-dziala')} className="hover:text-[#0A1F44]">Jak to działa</button>
            <button onClick={() => scrollTo('zrodla')} className="hover:text-[#0A1F44]">Źródła</button>
            <button onClick={() => nav('/siec')} className="hover:text-[#0A1F44]">Network</button>
          </div>
          <button onClick={startProfile} className="pressable ml-auto inline-flex h-12 shrink-0 items-center rounded-full bg-[#0A1F44] px-6 font-display text-[0.9375rem] font-medium text-white hover:bg-[#12306B] md:ml-6">Utwórz profil</button>
        </nav>
      </header>

      <main className="relative">
        {/* HERO – po lewej obietnica, po prawej most: organizacje ↔ wspierający */}
        <section className="mx-auto grid max-w-[1296px] gap-10 px-5 pb-12 pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-6 lg:pt-20 xl:px-0">
          <div>
            <p className="font-display text-[0.9375rem] text-[#4B5F85]">Oficjalne źródła · cytaty z regulaminów</p>
            <h1 className="mt-5 text-[clamp(2.75rem,1.7rem+3.6vw,4.5rem)] font-normal leading-[1.03] tracking-[-0.04em]">
              Dobre inicjatywy nie powinny przegrywać <span className="ib-sub">z papierologią.</span>
            </h1>
            <p className="mt-7 max-w-[540px] text-[1.0625rem] leading-[1.7] text-[#4B5F85]">ImpactBridge znajduje pasujące nabory, sprawdza warunki w oficjalnych dokumentach i pomaga przygotować wniosek – a firmom i organizacjom ułatwia współpracę.</p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <ArrowButton onClick={startProfile}>Utwórz profil</ArrowButton>
              <button onClick={() => openDemo()} className="pressable inline-flex h-12 items-center rounded-full border border-[#0A1F44]/20 bg-white/50 px-6 font-display text-[0.9375rem] font-medium hover:bg-white/80">Zobacz przykład</button>
            </div>
          </div>
          <div className="relative">
            <div aria-hidden="true" className="ib-orb-soft absolute left-1/2 top-[42%] h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 opacity-40" />
            <BridgeArt travel labels={['Organizacje społeczne', 'Grantodawcy i firmy']} className="relative w-full" />
          </div>
        </section>

        {/* BENTO – trzy materiały nad kulą */}
        <section className="relative mx-auto max-w-[1296px] px-5 pb-24 xl:px-0" aria-label="Co potrafi ImpactBridge">
          <Orb soft className="hidden h-[34rem] w-[34rem] lg:block" style={{ left: '-6rem', top: '-4rem' }} />
          <div className="relative grid gap-5 lg:grid-cols-2">
            <div className="flex flex-col gap-5">
              {/* szkło: prawdziwa ocena przykładowego projektu */}
              <div className="ib-glass rounded-[2rem] p-7">
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-sm text-[#4B5F85]">Przykładowa ocena · projekt fikcyjny</p>
                    <p className="mt-2 font-display text-[1.375rem] leading-7 tracking-[-0.02em]">{demo.o.name}</p>
                    <p className="mt-1.5 text-sm text-[#4B5F85]">{DEMO_PROFILE.name} · {DEMO_PROFILE.city}</p>
                  </div>
                  <div className="shrink-0 text-right" aria-label={`Spełnione warunki: ${demo.met} z ${demo.rows.length}`}>
                    <p className="ib-num text-[2.75rem] font-light leading-none">{demo.met}<span className="ib-sub">/{demo.rows.length}</span></p>
                    <p className="mt-1 font-display text-xs text-[#4B5F85]">warunki</p>
                  </div>
                </div>
                <ul className="mt-6 space-y-2.5">
                  {demo.rows.map((c) => {
                    const st = STATUS[c.status]
                    return (
                      <li key={c.id} className="flex min-h-[3.75rem] items-center gap-3 rounded-full bg-white/60 py-2 pl-2 pr-2">
                        <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white', st.color)} aria-hidden="true"><span className={cn('grid h-6 w-6 place-items-center rounded-full text-white', st.bg)}>{st.glyph}</span></span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-[0.9375rem] leading-5">{c.label}</p>
                          <p className={cn('text-xs font-medium', st.color)}>{st.label}</p>
                        </div>
                        <span className="hidden h-9 shrink-0 items-center gap-1 rounded-full bg-white px-3.5 text-xs font-medium text-[#1E4DB7] sm:inline-flex"><ArrowUpRight className="h-3.5 w-3.5" />{SOURCE_LABEL[c.source] ?? c.source}</span>
                      </li>
                    )
                  })}
                </ul>
                <div className="mt-6 flex items-center justify-between font-display text-[0.8125rem]"><span className="text-[#4B5F85]">Gotowość profilu</span><span>{demo.readiness}%</span></div>
                <div className="mt-2 h-1.5 rounded-full bg-white/70"><i className="block h-full rounded-full bg-[#0A1F44]" style={{ width: `${demo.readiness}%` }} /></div>
                {demo.legalFail && <p className="mt-5 text-[0.8125rem] leading-5 text-[#4B5F85]"><b className="font-medium text-[#0A1F44]">Uczciwy wynik:</b> grupa nieformalna nie złoży małego grantu sama – pokazujemy ścieżkę przez organizację-patrona.</p>}
                <div className="mt-5 flex justify-end"><ArrowButton onClick={() => openDemo('/finansowanie/kb:maly-grant-19a')}>Zobacz pełną ocenę</ArrowButton></div>
              </div>
              {/* granat: wejście do scenariusza demo */}
              <button onClick={() => nav('/demo/zielony-zakatek')} className="ib-ink pressable group flex min-h-[11rem] flex-col rounded-[2rem] p-7 text-left">
                <span className="font-display text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] leading-[1.05] tracking-[-0.03em]">Zielony Zakątek</span>
                <span className="font-display text-[clamp(1.25rem,1.1rem+0.5vw,1.5rem)] tracking-[-0.02em] text-white/50">Demo · dane fikcyjne</span>
                <span className="mt-auto self-end pt-6 font-display text-[0.9375rem] transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none">Uruchom demo: Zielony Zakątek →</span>
              </button>
            </div>

            {/* biel z szarą kieszenią: drugi moduł – Network */}
            <div className="flex rounded-[2rem] bg-white p-3 shadow-[0_30px_60px_-30px_rgb(10_31_68/0.25)]">
              <div className="ib-well relative flex w-[52%] flex-col overflow-hidden p-6 sm:p-8">
                <p className="font-display text-[clamp(2.5rem,1.6rem+3vw,4.25rem)] font-normal leading-[0.95] tracking-[-0.04em]">NGO</p>
                <p className="ib-sub font-display text-[clamp(2.5rem,1.6rem+3vw,4.25rem)] font-normal leading-[0.95] tracking-[-0.04em]">+ firmy</p>
                <BridgeArt variant="line" travel className="relative -mx-2 mt-auto w-[calc(100%+1rem)] pt-10" />
                <p className="relative mt-6 font-display text-[0.9375rem] leading-6 text-[#344A79]">Sprzęt<br />Wiedza<br />Wolontariat</p>
                <p className="relative mt-10 font-display text-sm">ImpactBridge Network</p>
              </div>
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <p className="text-right font-display text-[0.9375rem] leading-6 text-[#4B5F85]">Współpraca<br />organizacji z firmami</p>
                <p className="mt-auto text-sm leading-6 text-[#4B5F85]">Prośby o wsparcie, zaproszenia do współpracy i wiadomości – w jednym miejscu.</p>
                <div className="mt-6 flex justify-end"><ArrowButton onClick={() => nav('/siec')}>Network</ArrowButton></div>
              </div>
            </div>
          </div>
        </section>

        {/* DLA KOGO */}
        <section id="dla-kogo" className="mx-auto max-w-[1296px] scroll-mt-28 px-5 py-16 xl:px-0">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <h2 className={cn(H2, 'max-w-[820px]')}>Dla tych, którzy działają lokalnie <span className="ib-sub">– i tych, którzy chcą ich wspierać</span></h2>
            <p className="font-display text-[0.9375rem] leading-6 text-[#4B5F85] lg:text-right">Jeden profil<br />Dwa moduły</p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {[
              [Building2, 'Organizacje', 'pozarządowe', 'Fundacje i stowarzyszenia: aktualne nabory z oficjalnych źródeł, ocena warunków i wniosek na oficjalnym wzorze.'],
              [Users, 'Grupy', 'nieformalne', 'Sąsiedzi i inicjatywy bez osobowości prawnej: jasna informacja, co możecie sami, a gdzie potrzebny jest patron.'],
              [Briefcase, 'Firmy', 'i ich zespoły', 'Wsparcie projektów społecznych sprzętem, wiedzą, wolontariatem albo finansowo – w module Network.'],
            ].map(([I, t, t2, d]) => {
              const Icon = I as typeof Users
              return (
                <div key={t as string} className="flex flex-col rounded-[2rem] bg-white p-3 shadow-[0_24px_48px_-28px_rgb(10_31_68/0.2)]">
                  <div className="ib-well flex items-start justify-between p-6">
                    <p className="font-display text-[1.75rem] leading-[1.1] tracking-[-0.03em]">{t as string}<span className="ib-sub block">{t2 as string}</span></p>
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white"><Icon className="h-5 w-5 text-[#1E4DB7]" aria-hidden="true" /></span>
                  </div>
                  <p className="px-4 pb-4 pt-5 text-[0.9375rem] leading-[1.6] text-[#4B5F85]">{d as string}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* JAK TO DZIAŁA – granatowa karta */}
        <section id="jak-to-dziala" className="mx-auto max-w-[1296px] scroll-mt-24 px-5 py-10 xl:px-0">
          <div className="ib-ink ib-stack relative overflow-hidden rounded-[2.5rem] px-7 py-14 sm:px-14">
            <BridgeArt variant="line" tone="white" reflection={false} className="absolute -right-24 -top-10 w-[34rem] opacity-30" />
            <h2 className={cn(H2, 'max-w-[760px]')}>Od opisu projektu do wniosku <span className="text-white/45">– z dowodem przy każdym kroku</span></h2>
            <ol className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Profil raz', 'Opisujecie organizację i projekt. Te same informacje trafiają do każdego formularza.'],
                ['Oficjalne źródła', 'Szukamy w API Komisji Europejskiej, na stronach NIW-CRSO i organizatorów. Agregatory są tylko wskazówką.'],
                ['Warunki z dowodami', 'Każdy warunek: spełniony, niespełniony albo do sprawdzenia – z cytatem z regulaminu.'],
                ['Wniosek i kontrola', 'Formularz na oficjalnym wzorze, pytania o braki i ocena jakości przed złożeniem.'],
              ].map(([t, d], i) => (
                <li key={t} className="border-t border-white/15 pt-6">
                  <span className="ib-num text-[2.75rem] font-light leading-none text-white/35">{String(i + 1).padStart(2, '0')}</span>
                  <p className="mt-5 font-display text-[1.25rem] tracking-[-0.02em]">{t}</p>
                  <p className="mt-2.5 text-[0.9375rem] leading-6 text-white/70">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ŹRÓDŁA I DOWODY */}
        <section id="zrodla" className="mx-auto grid max-w-[1296px] scroll-mt-28 gap-12 px-5 py-20 lg:grid-cols-[minmax(0,1fr)_640px] lg:items-center lg:gap-10 xl:px-0">
          <div>
            <h2 className={cn(H2, 'max-w-[520px]')}>Każde twierdzenie <span className="ib-sub">ma źródło</span></h2>
            <p className="mt-6 max-w-[500px] text-[1.0625rem] leading-[1.7] text-[#4B5F85]">Nie zgadujemy terminów ani kwot. Jeśli czegoś nie da się potwierdzić w oficjalnym dokumencie, mówimy to wprost.</p>
            <ul className="mt-8 space-y-3">
              {['Status naboru z oficjalnego źródła grantodawcy', 'Dosłowne cytaty z regulaminów i ogłoszeń', 'Wynik dopasowania to nie szansa na dofinansowanie'].map((t) => (
                <li key={t} className="flex items-center gap-3 rounded-full bg-white/60 py-1.5 pl-1.5 pr-5 font-display text-[0.9375rem]"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[#1E4DB7]"><Check className="h-4 w-4" strokeWidth={2.5} /></span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-[2rem] bg-white p-3 shadow-[0_30px_60px_-30px_rgb(10_31_68/0.25)]">
            <div className="ib-well p-7">
              <div className="flex items-start justify-between gap-4">
                <p className="ib-num text-[clamp(2.5rem,1.8rem+2.4vw,3.75rem)] font-light leading-none">100–300<span className="ib-sub block text-[0.55em]">tys. zł</span></p>
                <p className="text-right font-display text-sm leading-5 text-[#4B5F85]">Cytat z regulaminu<br />NOWEFIO 2027 · P2–4</p>
              </div>
              <p className="mt-8 border-l-2 border-[#1E4DB7] pl-4 text-[1.0625rem] leading-[1.65]">„W ramach konkursu w Priorytetach 2-4 można ubiegać się o dotację w wysokości od 100 tysięcy do 300 tysięcy zł”</p>
            </div>
            <div className="px-4 pb-3 pt-5">
              <p className="font-display text-[1.0625rem] tracking-[-0.01em]">Kwota dotacji: 100 000–300 000 zł – potwierdzona w oficjalnym dokumencie.</p>
              <div className="mt-4 flex flex-wrap gap-2" aria-label="Statusy warunków w aplikacji">
                <span className="inline-flex h-8 items-center rounded-full bg-[#12805C]/[0.1] px-3.5 text-[0.8125rem] font-medium text-[#12805C]">● Spełniony</span>
                <span className="inline-flex h-8 items-center rounded-full bg-[#B7791F]/[0.12] px-3.5 text-[0.8125rem] font-medium text-[#8A5A12]">● Do sprawdzenia</span>
                <span className="inline-flex h-8 items-center rounded-full bg-[#4B5F85]/[0.1] px-3.5 text-[0.8125rem] font-medium text-[#4B5F85]">● Brak danych</span>
              </div>
              <a href={NOWEFIO_PDF} target="_blank" rel="noreferrer noopener" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#1E4DB7] hover:underline"><ArrowUpRight className="h-4 w-4" />niw.gov.pl – Regulamin NOWEFIO 2027, Priorytety 2–4</a>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-[1296px] px-5 pb-24 xl:px-0">
          <div className="ib-ink ib-stack relative grid gap-10 overflow-hidden rounded-[2.5rem] p-8 sm:p-14 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center">
            <BridgeArt variant="line" tone="white" className="absolute -bottom-28 left-[30%] w-[44rem] opacity-25" />
            <div>
              <h2 className={cn(H2, 'max-w-[620px]')}>Zacznij od profilu <span className="text-white/45">– wypełniasz go raz</span></h2>
              <p className="mt-5 max-w-[520px] text-[1.0625rem] leading-[1.65] text-white/75">Profil zostaje na Twoim urządzeniu. Na jego podstawie dopasujemy nabory i przygotujemy wniosek.</p>
              <ArrowButton tone="white" onClick={startProfile} className="mt-8">Utwórz profil</ArrowButton>
            </div>
            <form className="ib-glass-dark rounded-[2rem] p-6" onSubmit={(e) => { e.preventDefault(); startFromForm() }}>
              <label className="block px-1 font-display text-sm text-white/70" htmlFor="w-role">Kim jesteście?</label>
              <select id="w-role" value={role} onChange={(e) => setRole(e.target.value as OrgType | 'firma')} className="mt-2 h-12 w-full appearance-none rounded-full bg-white/90 px-5 text-[0.9375rem] text-[#0A1F44]">
                <option value="fundacja">Fundacja</option>
                <option value="stowarzyszenie">Stowarzyszenie</option>
                <option value="grupa_nieformalna">Grupa nieformalna</option>
                <option value="firma">Firma (moduł Network)</option>
              </select>
              <label className="mt-5 block px-1 font-display text-sm text-white/70" htmlFor="w-region">Województwo</label>
              <select id="w-region" value={region} onChange={(e) => setRegion(e.target.value)} disabled={role === 'firma'} className="mt-2 h-12 w-full appearance-none rounded-full bg-white/90 px-5 text-[0.9375rem] text-[#0A1F44] disabled:opacity-60">
                <option value="">— wybierz —</option>
                {VOIVODESHIPS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <button type="submit" className="pressable mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-white font-display text-[0.9375rem] font-medium text-[#0A1F44]">{role === 'firma' ? 'Przejdź do Network' : 'Rozpocznij'}</button>
            </form>
          </div>
        </section>
      </main>

      {/* STOPKA */}
      <footer className="relative bg-[#0A1F44] text-white">
        <div className="mx-auto grid max-w-[1296px] gap-10 px-5 pb-8 pt-14 md:grid-cols-[1fr_auto] xl:px-0">
          <div>
            <Logo light className="h-12" />
            <p className="mt-5 max-w-[380px] text-sm leading-[1.6] text-white/65">Nabory z oficjalnych źródeł, warunki z dowodami i współpraca organizacji z firmami – w jednym miejscu.</p>
          </div>
          <div className="grid grid-cols-2 gap-12 sm:gap-20">
            <div>
              <p className="font-display text-sm text-white/50">Moduły</p>
              <ul className="mt-4 space-y-2.5 font-display text-[0.9375rem] text-white/85">
                <li><button onClick={startProfile} className="hover:text-white">Finansowanie grantowe</button></li>
                <li><button onClick={() => nav('/siec')} className="hover:text-white">Network</button></li>
              </ul>
            </div>
            <div>
              <p className="font-display text-sm text-white/50">Na start</p>
              <ul className="mt-4 space-y-2.5 font-display text-[0.9375rem] text-white/85">
                <li><button onClick={() => openDemo()} className="hover:text-white">Przykładowy projekt</button></li>
                <li><button onClick={() => scrollTo('jak-to-dziala')} className="hover:text-white">Jak to działa</button></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-[1296px] px-5 xl:px-0"><div className="h-px bg-white/[0.14]" /><p className="py-5 text-[0.8125rem] text-white/50">© 2026 ImpactBridge · prototyp</p></div>
      </footer>
    </div>
  )
}
