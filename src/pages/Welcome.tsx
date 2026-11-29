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
import type { CheckStatus, OrgType } from '@/types'

/* Strona powitalna w stylu „soft minimal”: lekka typografia geometryczna, karty-bento w trzech materiałach
 * (matowe szkło, biel z szarą kieszenią, pełny granat) nad błyszczącą kulą w kolorach marki.
 * Treści to prawdziwe funkcje i dane aplikacji – ocena w karcie jest liczona na żywo dla przykładowego (fikcyjnego) projektu. */

const STATUS: Record<CheckStatus, { label: string; color: string; bg: string; glyph: ReactNode }> = {
  spelnione: { label: 'Spełniony', color: 'text-[#12805C]', bg: 'bg-[#12805C]', glyph: <Check className="h-3.5 w-3.5" strokeWidth={3} /> },
  do_weryfikacji: { label: 'Do sprawdzenia', color: 'text-[#B7791F]', bg: 'bg-[#B7791F]', glyph: <span className="text-[0.8125rem] font-bold leading-none">!</span> },
  niespelnione: { label: 'Niespełniony', color: 'text-[#4B5F85]', bg: 'bg-[#4B5F85]', glyph: <Minus className="h-3.5 w-3.5" strokeWidth={3} /> },
}

const NOWEFIO_PDF = 'https://niw.gov.pl/wp-content/uploads/2026/11/Regulamin-NOWEFIO-2027-Priorytety-2-4.pdf'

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
        {/* HERO – po lewej obietnica; po prawej to, co aplikacja naprawdę robi: projekt → warunki z regulaminu → uczciwy wynik */}
        <section className="mx-auto grid grid-cols-1 max-w-[1296px] gap-12 px-5 pb-20 pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:items-center lg:gap-10 lg:pt-20 xl:px-0">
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

          <div className="relative" aria-label="Przykład działania aplikacji (projekt fikcyjny)">
            <div aria-hidden="true" className="ib-glow absolute left-[60%] top-[45%] h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 opacity-60" />
            {/* 1 · projekt */}
            <div className="relative rounded-[1.75rem] bg-white p-5 shadow-[0_24px_48px_-28px_rgb(10_31_68/0.25)] sm:mr-16 sm:p-6">
              <p className="font-display text-sm text-[#4B5F85]"><span className="text-[#0A1F44]">1</span> · Wasz projekt <span className="text-[#7A8BAE]">(przykład fikcyjny)</span></p>
              <p className="mt-2 font-display text-[1.25rem] leading-7 tracking-[-0.02em]">{DEMO_PROFILE.projectTitle}</p>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                <p className="text-sm text-[#4B5F85]">{DEMO_PROFILE.name} · {DEMO_PROFILE.city}</p>
                {DEMO_PROFILE.fundingNeeded && <p className="ib-num text-[1.75rem] font-light leading-none">{DEMO_PROFILE.fundingNeeded.toLocaleString('pl-PL')}<span className="ib-sub text-[1.125rem]"> zł</span></p>}
              </div>
            </div>
            {/* 2 · warunki z regulaminu (prawdziwa ocena liczona w aplikacji) */}
            <div className="ib-glass relative -mt-4 rounded-[2rem] p-5 sm:ml-12 sm:p-6">
              <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm text-[#4B5F85]"><span className="text-[#0A1F44]">2</span> · Warunki z regulaminu</p>
                  <p className="mt-2 font-display text-[1.0625rem] leading-6 tracking-[-0.01em]">{demo.o.name}</p>
                </div>
                <p className="ib-num shrink-0 text-[2.25rem] font-light leading-none" aria-label={`Spełnione warunki: ${demo.met} z ${demo.rows.length}`}>{demo.met}<span className="ib-sub">/{demo.rows.length}</span></p>
              </div>
              <ul className="mt-4 space-y-2">
                {demo.rows.map((c) => {
                  const st = STATUS[c.status]
                  return (
                    <li key={c.id} className="flex items-center gap-3 rounded-full bg-white/70 py-1.5 pl-1.5 pr-3">
                      <span className="grid grid-cols-1 h-9 w-9 shrink-0 place-items-center rounded-full bg-white" aria-hidden="true"><span className={cn('grid h-5 w-5 place-items-center rounded-full text-white', st.bg)}>{st.glyph}</span></span>
                      <p className="min-w-0 flex-1 font-display text-[0.875rem] leading-5">{c.label}</p>
                      <p className={cn('shrink-0 text-xs font-medium', st.color)}>{st.label}</p>
                    </li>
                  )
                })}
              </ul>
              <p className="mt-3 flex items-center gap-1 text-xs text-[#4B5F85]"><ArrowUpRight className="h-3.5 w-3.5" /> każdy warunek ze źródłem: profil albo przepis</p>
            </div>
            {/* 3 · wynik */}
            <div className="ib-ink relative -mt-4 rounded-[1.75rem] p-5 sm:mr-24 sm:p-6">
              <p className="font-display text-sm text-white/60"><span className="text-white">3</span> · Uczciwy wynik</p>
              <p className="mt-2 text-[0.9375rem] leading-6 text-white/85">{demo.legalFail ? 'Grupa nieformalna nie złoży tego wniosku sama – pokazujemy ścieżkę przez organizację-patrona.' : 'Widzisz, co jest spełnione, czego brakuje i gdzie to sprawdzić.'}</p>
              <button onClick={() => openDemo('/finansowanie/kb:maly-grant-19a')} className="pressable mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 font-display text-sm font-medium text-[#0A1F44]">Zobacz pełną ocenę <span aria-hidden="true">→</span></button>
            </div>
          </div>
        </section>

        {/* DWA MODUŁY – Network (biel z kieszenią) i scenariusz demo (granat) */}
        <section className="mx-auto max-w-[1296px] px-5 pb-20 xl:px-0" aria-label="Moduły ImpactBridge">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="flex flex-col gap-3 rounded-[2rem] bg-white p-3 shadow-[0_30px_60px_-30px_rgb(10_31_68/0.25)] md:flex-row">
              <div className="ib-well flex flex-col p-6 md:w-[58%] sm:p-7">
                <p className="font-display text-[clamp(2.25rem,1.6rem+2.2vw,3.5rem)] leading-[0.98] tracking-[-0.04em]">NGO <span className="ib-sub">+ firmy</span></p>
                <div className="mt-8 space-y-2">
                  <div className="rounded-[1.25rem] bg-white px-4 py-3">
                    <p className="font-display text-xs text-[#4B5F85]">Prośba organizacji</p>
                    <p className="mt-0.5 text-sm">Narzędzia, materiały i wolontariusze do pracowni rowerowej</p>
                  </div>
                  <p className="pl-4 font-display text-xs text-[#1E4DB7]">↕ wspólne: sprzęt, wolontariat · to samo województwo</p>
                  <div className="rounded-[1.25rem] bg-white px-4 py-3">
                    <p className="font-display text-xs text-[#4B5F85]">Oferta firmy</p>
                    <p className="mt-0.5 text-sm">Zestawy narzędzi i dzień wolontariatu pracowniczego</p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-[#4B5F85]">Przykład z wersji demo – organizacje i firmy fikcyjne.</p>
              </div>
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <p className="font-display text-[0.9375rem] leading-6 text-[#4B5F85] md:text-right">ImpactBridge Network<br />Współpraca z firmami</p>
                <p className="mt-6 text-sm leading-6 text-[#4B5F85] md:mt-auto">Organizacje publikują prośby o wsparcie, firmy – oferty. Pokazujemy, co ich łączy; resztę ustalacie w zaproszeniu i wiadomościach.</p>
                <div className="mt-6 flex md:justify-end"><ArrowButton onClick={() => nav('/siec')}>Network</ArrowButton></div>
              </div>
            </div>
            <button onClick={() => nav('/demo/zielony-zakatek')} className="ib-ink pressable group flex min-h-[16rem] flex-col rounded-[2rem] p-7 text-left">
              <span className="font-display text-sm text-white/60">Scenariusz demo · dane fikcyjne</span>
              <span className="mt-3 font-display text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] leading-[1.05] tracking-[-0.03em]">Zielony Zakątek</span>
              <span className="mt-3 max-w-[30ch] text-[0.9375rem] leading-6 text-white/75">Fundacja szuka 15 000 zł na osiedlowy ogród deszczowy i partnera biznesowego. Cała ścieżka w kilka minut.</span>
              <span className="mt-auto self-end pt-6 font-display text-[0.9375rem] transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none">Uruchom demo: Zielony Zakątek →</span>
            </button>
          </div>
        </section>

        {/* DLA KOGO */}
        <section id="dla-kogo" className="mx-auto max-w-[1296px] scroll-mt-28 px-5 py-16 xl:px-0">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <h2 className={cn(H2, 'max-w-[820px]')}>Dla tych, którzy działają lokalnie <span className="ib-sub">– i tych, którzy chcą ich wspierać</span></h2>
            <p className="font-display text-[0.9375rem] leading-6 text-[#4B5F85] lg:text-right">Jeden profil<br />Dwa moduły</p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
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
                    <span className="grid grid-cols-1 h-11 w-11 shrink-0 place-items-center rounded-full bg-white"><Icon className="h-5 w-5 text-[#1E4DB7]" aria-hidden="true" /></span>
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
            <h2 className={cn(H2, 'max-w-[760px]')}>Od opisu projektu do wniosku <span className="text-white/45">– z dowodem przy każdym kroku</span></h2>
            <ol className="mt-14 grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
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
        <section id="zrodla" className="mx-auto grid grid-cols-1 max-w-[1296px] scroll-mt-28 gap-12 px-5 py-20 lg:grid-cols-[minmax(0,1fr)_640px] lg:items-center lg:gap-10 xl:px-0">
          <div>
            <h2 className={cn(H2, 'max-w-[520px]')}>Każde twierdzenie <span className="ib-sub">ma źródło</span></h2>
            <p className="mt-6 max-w-[500px] text-[1.0625rem] leading-[1.7] text-[#4B5F85]">Nie zgadujemy terminów ani kwot. Jeśli czegoś nie da się potwierdzić w oficjalnym dokumencie, mówimy to wprost.</p>
            <ul className="mt-8 space-y-3">
              {['Status naboru z oficjalnego źródła grantodawcy', 'Dosłowne cytaty z regulaminów i ogłoszeń', 'Wynik dopasowania to nie szansa na dofinansowanie'].map((t) => (
                <li key={t} className="flex items-center gap-3 rounded-full bg-white/60 py-1.5 pl-1.5 pr-5 font-display text-[0.9375rem]"><span className="grid grid-cols-1 h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[#1E4DB7]"><Check className="h-4 w-4" strokeWidth={2.5} /></span>{t}</li>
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
          <div className="ib-ink ib-stack relative grid grid-cols-1 gap-10 overflow-hidden rounded-[2.5rem] p-8 sm:p-14 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center">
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
        <div className="mx-auto grid grid-cols-1 max-w-[1296px] gap-10 px-5 pb-8 pt-14 md:grid-cols-[1fr_auto] xl:px-0">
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
