import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Briefcase, Building2, Check, Minus, Sprout, Users } from 'lucide-react'
import { Logo } from '@/components/layout/AppLayout'
import { useStore } from '@/store/AppStore'
import { DEMO_PROFILE, EMPTY_PROFILE } from '@/data/demoProfile'
import { KB_OPPORTUNITIES } from '@/knowledge/adapter'
import { matchOpportunity } from '@/lib/matching'
import { profileCompletion } from '@/lib/profile'
import { cn } from '@/lib/format'
import type { CheckStatus, OrgType } from '@/types'

/* Strona powitalna według projektu graficznego (handoff ImpactBridge): szkło nad rozmytym światłem, granat i błękit.
 * Treści to prawdziwe funkcje i dane aplikacji – ocena w karcie jest liczona na żywo dla przykładowego (fikcyjnego) projektu. */

const STATUS: Record<CheckStatus, { label: string; color: string; bg: string; glyph: ReactNode }> = {
  spelnione: { label: 'Spełniony', color: 'text-[#12805C]', bg: 'bg-[#12805C]', glyph: <Check className="h-3.5 w-3.5" strokeWidth={3} /> },
  do_weryfikacji: { label: 'Do sprawdzenia', color: 'text-[#B7791F]', bg: 'bg-[#B7791F]', glyph: <span className="text-[0.8125rem] font-bold leading-none">!</span> },
  niespelnione: { label: 'Niespełniony', color: 'text-[#4B5F85]', bg: 'bg-[#4B5F85]', glyph: <Minus className="h-3.5 w-3.5" strokeWidth={3} /> },
}
const SOURCE_LABEL: Record<string, string> = { profil: 'Profil', regulamin: 'Przepisy', 'profil + regulamin': 'Profil + przepisy' }

const NOWEFIO_PDF = 'https://niw.gov.pl/wp-content/uploads/2026/11/Regulamin-NOWEFIO-2027-Priorytety-2-4.pdf'

function Blob({ className, style }: { className: string; style?: React.CSSProperties }) {
  return <div aria-hidden="true" className={cn('ib-blob', className)} style={style} />
}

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
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#FFFFFF_0%,#E9F0FD_100%)] text-[#0A1F44]">
      <Blob className="h-[560px] w-[560px] bg-[#2F6BFF] opacity-45" style={{ left: '61%', top: 40 }} />
      <Blob className="h-[480px] w-[480px] bg-[#12306B] opacity-[0.28]" style={{ left: -160, top: 380 }} />
      <Blob className="h-[380px] w-[380px] bg-[#8DB4FF] opacity-50" style={{ left: '69%', top: 560 }} />
      <Blob className="h-[520px] w-[520px] bg-[#2F6BFF] opacity-30" style={{ left: '57%', top: 2000 }} />
      <Blob className="h-[420px] w-[420px] bg-[#12306B] opacity-20" style={{ left: -120, top: 2250 }} />

      {/* NAWIGACJA – szklana kapsuła */}
      <header className="sticky top-4 z-40 mx-auto max-w-[1296px] px-4 sm:top-6 sm:px-5 xl:px-0">
        <nav className="ib-glass flex h-[4.25rem] items-center gap-4 rounded-[34px] pl-6 pr-3" aria-label="Nawigacja strony">
          <Logo className="h-11" />
          <div className="ml-auto hidden items-center gap-10 text-[0.9375rem] font-medium text-[#4B5F85] md:flex">
            <button onClick={() => scrollTo('dla-kogo')} className="hover:text-[#0A1F44]">Dla kogo</button>
            <button onClick={() => scrollTo('jak-to-dziala')} className="hover:text-[#0A1F44]">Jak to działa</button>
            <button onClick={() => scrollTo('zrodla')} className="hover:text-[#0A1F44]">Źródła</button>
            <button onClick={() => nav('/siec')} className="hover:text-[#0A1F44]">Network</button>
          </div>
          <button onClick={startProfile} className="ib-lift ml-auto inline-flex h-[2.875rem] shrink-0 items-center rounded-full bg-[#0A1F44] px-6 text-[0.9375rem] font-semibold text-white shadow-[0_10px_24px_rgb(30_77_183/0.35)] hover:brightness-110 md:ml-6">Utwórz profil</button>
        </nav>
      </header>

      <main className="relative">
        {/* HERO */}
        <section className="mx-auto grid max-w-[1296px] gap-12 px-5 pb-20 pt-16 lg:grid-cols-[minmax(0,1fr)_588px] lg:gap-8 lg:pt-[78px] xl:px-0">
          <div className="pt-2">
            <span className="ib-glass inline-flex h-9 items-center rounded-full px-4 text-[0.8125rem] font-semibold text-[#1E4DB7]">Oficjalne źródła · cytaty z regulaminów</span>
            <h1 className="mt-6 max-w-[650px] text-[clamp(2.375rem,1.6rem+3vw,3.875rem)] font-bold leading-[1.13] tracking-[-0.02em]">
              Dobre inicjatywy nie powinny przegrywać z <span className="text-[#1E4DB7]">papierologią</span>.
            </h1>
            <p className="mt-6 max-w-[560px] text-[1.0625rem] leading-[1.65] text-[#4B5F85] sm:text-lg">
              ImpactBridge znajduje pasujące nabory, sprawdza warunki w oficjalnych dokumentach i pomaga przygotować wniosek – a firmom i organizacjom ułatwia współpracę.
            </p>
            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <button onClick={startProfile} className="ib-lift inline-flex h-14 items-center justify-center rounded-full bg-[#0A1F44] px-8 text-[0.9375rem] font-semibold text-white shadow-[0_10px_24px_rgb(30_77_183/0.35)] hover:brightness-110 sm:w-[13.75rem]">Utwórz profil</button>
              <button onClick={() => openDemo()} className="ib-glass ib-lift inline-flex h-14 items-center justify-center rounded-full px-8 text-[0.9375rem] font-semibold sm:w-[13.75rem]">Zobacz przykład</button>
            </div>
            <button onClick={() => nav('/demo/zielony-zakatek')} className="mt-5 inline-flex items-center gap-2 text-[0.9375rem] font-semibold text-[#1E4DB7] hover:underline">
              <Sprout className="h-4 w-4" aria-hidden="true" /> Uruchom demo: Zielony Zakątek <span className="rounded-full bg-[#DCE8FB] px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide">demo</span>
            </button>
            <ul className="mt-10 flex flex-wrap gap-x-10 gap-y-3 text-sm font-medium text-[#4B5F85]">
              {['Komisja Europejska i NIW-CRSO', 'Każdy warunek ze źródłem', 'Bez automatycznego składania'].map((t) => (
                <li key={t} className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#2F6BFF]" aria-hidden="true" />{t}</li>
              ))}
            </ul>
          </div>

          {/* Karta oceny – prawdziwy wynik dopasowania dla przykładowego projektu */}
          <div className="relative">
            <div className="ib-glass rounded-[28px] p-7">
              <div className="flex items-start gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5F85]">Przykładowa ocena · projekt fikcyjny</p>
                  <p className="mt-2 max-w-[380px] text-[1.375rem] font-bold leading-7">{demo.o.name}</p>
                  <p className="mt-2 text-sm text-[#4B5F85]">{DEMO_PROFILE.name} · {DEMO_PROFILE.city}</p>
                </div>
                <div className="ib-grad-blue flex h-[5.25rem] w-[5.25rem] shrink-0 flex-col items-center justify-center rounded-full text-white" aria-label={`Spełnione warunki: ${demo.met} z ${demo.rows.length}`}>
                  <span className="text-2xl font-bold leading-none">{demo.met}/{demo.rows.length}</span>
                  <span className="mt-1 text-[0.6875rem] text-white/80">warunki</span>
                </div>
              </div>
              <ul className="mt-6 space-y-3">
                {demo.rows.map((c) => {
                  const st = STATUS[c.status]
                  return (
                    <li key={c.id} className="ib-row relative flex min-h-[3.875rem] items-center rounded-2xl py-2.5 pl-[52px] pr-4">
                      <span className={cn('absolute left-4 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-white', st.bg)} aria-hidden="true">{st.glyph}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[0.9375rem] font-semibold leading-5">{c.label}</p>
                        <p className={cn('mt-0.5 text-xs font-medium', st.color)}>{st.label}</p>
                      </div>
                      <span className="ml-3 inline-flex h-[1.875rem] shrink-0 items-center gap-1 rounded-full bg-[#DCE8FB] px-3 text-xs font-medium text-[#1E4DB7]"><ArrowUpRight className="h-3.5 w-3.5" />{SOURCE_LABEL[c.source] ?? c.source}</span>
                    </li>
                  )
                })}
              </ul>
              <div className="mt-6 flex items-center justify-between text-[0.8125rem]"><span className="font-medium text-[#4B5F85]">Gotowość profilu</span><span className="font-bold">{demo.readiness}%</span></div>
              <div className="mt-2 h-2 rounded bg-[#DCE8FB]"><i className="ib-grad-progress block h-full rounded" style={{ width: `${demo.readiness}%` }} /></div>
              <button onClick={() => openDemo('/finansowanie/kb:maly-grant-19a')} className="ib-lift mt-5 inline-flex h-[2.375rem] w-full items-center justify-center rounded-full bg-[#0A1F44] text-[0.9375rem] font-semibold text-white hover:brightness-110">Zobacz pełną ocenę</button>
            </div>
            {demo.legalFail && (
              <div className="ib-glass-dark relative mt-4 w-full rounded-[22px] !bg-[rgb(10_31_68/0.78)] p-5 lg:absolute lg:-bottom-[104px] lg:-left-[120px] lg:mt-0 lg:w-[18.75rem]">
                <p className="flex items-center gap-2.5 text-[0.9375rem] font-bold"><span className="grid h-[1.625rem] w-[1.625rem] place-items-center rounded-full bg-[#2F6BFF]"><Check className="h-4 w-4" strokeWidth={3} /></span>Uczciwy wynik</p>
                <p className="mt-2.5 text-[0.8125rem] leading-[1.1875rem] text-white/80">Grupa nieformalna nie złoży małego grantu sama – pokazujemy ścieżkę przez organizację-patrona.</p>
              </div>
            )}
          </div>
        </section>

        {/* DLA KOGO */}
        <section id="dla-kogo" className="mx-auto max-w-[1296px] scroll-mt-28 px-5 py-16 xl:px-0">
          <p className="ib-eyebrow">Dla kogo</p>
          <h2 className="mt-3 max-w-[760px] text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] font-bold leading-[1.2] tracking-[-0.01em]">Dla tych, którzy działają lokalnie – i tych, którzy chcą ich wspierać</h2>
          <p className="mt-4 max-w-[620px] text-[1.0625rem] leading-[1.625rem] text-[#4B5F85]">Jeden profil, dwa moduły: finansowanie grantowe i współpraca z firmami oraz innymi organizacjami.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              [Building2, 'Organizacje pozarządowe', 'Fundacje i stowarzyszenia: aktualne nabory z oficjalnych źródeł, ocena warunków i wniosek na oficjalnym wzorze.'],
              [Users, 'Grupy nieformalne', 'Sąsiedzi i inicjatywy bez osobowości prawnej: jasna informacja, co możecie sami, a gdzie potrzebny jest patron.'],
              [Briefcase, 'Firmy', 'Wsparcie projektów społecznych sprzętem, wiedzą, wolontariatem albo finansowo – w module Network.'],
            ].map(([I, t, d]) => {
              const Icon = I as typeof Users
              return (
                <div key={t as string} className="ib-glass ib-lift rounded-3xl p-7">
                  <div className="ib-grad-blue grid h-[3.25rem] w-[3.25rem] place-items-center rounded-2xl"><Icon className="h-6 w-6 text-white/90" aria-hidden="true" /></div>
                  <p className="mt-6 text-[1.375rem] font-bold leading-7">{t as string}</p>
                  <p className="mt-2 text-[0.9375rem] leading-[1.4375rem] text-[#4B5F85]">{d as string}</p>
                </div>
              )
            })}
          </div>
        </section>

        {/* JAK TO DZIAŁA – ciemny pas */}
        <section id="jak-to-dziala" className="ib-grad-dark ib-stack relative mt-10 scroll-mt-24 overflow-hidden py-20 text-white">
          <Blob className="h-[520px] w-[520px] bg-[#2F6BFF] opacity-45" style={{ left: '68%', top: -120 }} />
          <Blob className="h-[420px] w-[420px] bg-[#4A7DFF] opacity-30" style={{ left: -100, top: 300 }} />
          <div className="mx-auto max-w-[1296px] px-5 xl:px-0">
            <p className="ib-eyebrow !text-[#8DB4FF]">Jak to działa</p>
            <h2 className="mt-3 max-w-[760px] text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] font-bold leading-[1.2] tracking-[-0.01em]">Od opisu projektu do wniosku – z dowodem przy każdym kroku</h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Profil raz', 'Opisujecie organizację i projekt. Te same informacje trafiają do każdego formularza.'],
                ['Oficjalne źródła', 'Szukamy w API Komisji Europejskiej, na stronach NIW-CRSO i organizatorów. Agregatory są tylko wskazówką.'],
                ['Warunki z dowodami', 'Każdy warunek: spełniony, niespełniony albo do sprawdzenia – z cytatem z regulaminu.'],
                ['Wniosek i kontrola', 'Formularz na oficjalnym wzorze, pytania o braki i ocena jakości przed złożeniem.'],
              ].map(([t, d], i) => (
                <div key={t} className="ib-glass-dark flex flex-col rounded-3xl p-7">
                  <span className="inline-flex h-7 w-fit items-center rounded-full border border-white/25 bg-white/[0.14] px-3 text-[0.8125rem] font-bold text-[#BBD0FF]">{String(i + 1).padStart(2, '0')}</span>
                  <p className="mt-7 text-[1.375rem] font-bold leading-7">{t}</p>
                  <p className="mt-3 text-[0.9375rem] leading-6 text-white/75">{d}</p>
                  <div className="mt-auto pt-8"><div className="h-px bg-white/[0.18]" /></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ŹRÓDŁA I DOWODY */}
        <section id="zrodla" className="mx-auto grid max-w-[1296px] scroll-mt-28 gap-12 px-5 py-24 lg:grid-cols-[minmax(0,1fr)_688px] lg:gap-10 xl:px-0">
          <div>
            <p className="ib-eyebrow">Źródła i dowody</p>
            <h2 className="mt-3 max-w-[520px] text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] font-bold leading-[1.2] tracking-[-0.01em]">Każde twierdzenie ma źródło</h2>
            <p className="mt-5 max-w-[500px] text-[1.0625rem] leading-[1.6875rem] text-[#4B5F85]">Nie zgadujemy terminów ani kwot. Jeśli czegoś nie da się potwierdzić w oficjalnym dokumencie, mówimy to wprost.</p>
            <ul className="mt-8 space-y-5">
              {['Status naboru z oficjalnego źródła grantodawcy', 'Dosłowne cytaty z regulaminów i ogłoszeń', 'Wynik dopasowania to nie szansa na dofinansowanie'].map((t) => (
                <li key={t} className="flex items-center gap-3.5 text-base font-medium"><span className="grid h-[1.625rem] w-[1.625rem] shrink-0 place-items-center rounded-full bg-[#1E4DB7] text-white"><Check className="h-4 w-4" strokeWidth={3} /></span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="ib-glass rounded-[28px] p-7">
            <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xl font-bold">Dowód przy warunku naboru</p><span className="inline-flex h-7 items-center rounded-full bg-[#DCE8FB] px-3 text-xs font-medium text-[#1E4DB7]">przykład z działania aplikacji</span></div>
            <div className="relative mt-6 overflow-hidden rounded-[18px] border border-white bg-white/70 py-5 pl-7 pr-6">
              <span className="absolute inset-y-0 left-0 w-[0.3125rem] bg-[#1E4DB7]" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5F85]">Cytat z regulaminu – NOWEFIO 2027, Priorytety 2–4</p>
              <p className="mt-2.5 text-[1.0625rem] leading-[1.625rem]">„W ramach konkursu w Priorytetach 2-4 można ubiegać się o dotację w wysokości od 100 tysięcy do 300 tysięcy zł”</p>
            </div>
            <p className="mt-7 text-xs font-semibold uppercase tracking-[0.08em] text-[#4B5F85]">Co pokazuje aplikacja</p>
            <p className="mt-2 text-[1.1875rem] font-bold leading-[1.625rem]">Kwota dotacji: 100 000–300 000 zł – potwierdzona w oficjalnym dokumencie.</p>
            <div className="mt-5 flex flex-wrap gap-2.5" aria-label="Statusy warunków w aplikacji">
              <span className="inline-flex h-[1.875rem] items-center rounded-full border border-[#12805C]/30 bg-[#12805C]/[0.12] px-3.5 text-[0.8125rem] font-medium text-[#12805C]">● Spełniony</span>
              <span className="inline-flex h-[1.875rem] items-center rounded-full border border-[#B7791F]/30 bg-[#B7791F]/[0.12] px-3.5 text-[0.8125rem] font-medium text-[#B7791F]">● Do sprawdzenia</span>
              <span className="inline-flex h-[1.875rem] items-center rounded-full border border-[#4B5F85]/30 bg-[#4B5F85]/[0.12] px-3.5 text-[0.8125rem] font-medium text-[#4B5F85]">● Brak danych</span>
            </div>
            <div className="mt-6 h-px bg-[rgb(10_31_68/0.08)]" />
            <a href={NOWEFIO_PDF} target="_blank" rel="noreferrer noopener" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E4DB7] hover:underline"><ArrowUpRight className="h-4 w-4" />niw.gov.pl – Regulamin NOWEFIO 2027, Priorytety 2–4</a>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-[1296px] px-5 pb-24 xl:px-0">
          <div className="ib-grad-blue ib-stack relative grid gap-10 overflow-hidden rounded-[36px] p-8 text-white sm:p-16 lg:grid-cols-[minmax(0,1fr)_472px] lg:items-center">
            <Blob className="h-[420px] w-[420px] bg-[#6FA0FF] opacity-55 !blur-[100px]" style={{ left: '58%', top: -140 }} />
            <Blob className="h-[18.75rem] w-[18.75rem] bg-[#2F6BFF] opacity-35 !blur-[90px]" style={{ left: -120, top: 200 }} />
            <div>
              <h2 className="max-w-[620px] text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] font-bold leading-[1.2] tracking-[-0.01em]">Zacznij od profilu – wypełniasz go raz</h2>
              <p className="mt-5 max-w-[560px] text-[1.0625rem] leading-[1.625rem] text-white/80">Profil zostaje na Twoim urządzeniu. Na jego podstawie dopasujemy nabory i przygotujemy wniosek.</p>
              <button onClick={startProfile} className="ib-lift mt-8 inline-flex h-14 w-full items-center justify-center rounded-full bg-white px-8 text-[0.9375rem] font-semibold text-[#0A1F44] sm:w-[14.375rem]">Utwórz profil</button>
            </div>
            <form className="ib-glass-dark rounded-3xl !bg-white/[0.14] p-6" onSubmit={(e) => { e.preventDefault(); startFromForm() }}>
              <label className="block text-xs font-medium text-white/70" htmlFor="w-role">Kim jesteście?</label>
              <select id="w-role" value={role} onChange={(e) => setRole(e.target.value as OrgType | 'firma')} className="mt-2 h-10 w-full appearance-none rounded-xl bg-white/[0.88] px-3 text-[0.9375rem] font-medium text-[#0A1F44]">
                <option value="fundacja">Fundacja</option>
                <option value="stowarzyszenie">Stowarzyszenie</option>
                <option value="grupa_nieformalna">Grupa nieformalna</option>
                <option value="firma">Firma (moduł Network)</option>
              </select>
              <label className="mt-5 block text-xs font-medium text-white/70" htmlFor="w-region">Województwo</label>
              <select id="w-region" value={region} onChange={(e) => setRegion(e.target.value)} disabled={role === 'firma'} className="mt-2 h-10 w-full appearance-none rounded-xl bg-white/[0.88] px-3 text-[0.9375rem] font-medium text-[#0A1F44] disabled:opacity-60">
                <option value="">— wybierz —</option>
                {['dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie', 'łódzkie', 'małopolskie', 'mazowieckie', 'opolskie', 'podkarpackie', 'podlaskie', 'pomorskie', 'śląskie', 'świętokrzyskie', 'warmińsko-mazurskie', 'wielkopolskie', 'zachodniopomorskie'].map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <button type="submit" className="ib-lift mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-white text-[0.9375rem] font-semibold text-[#0A1F44]">{role === 'firma' ? 'Przejdź do Network' : 'Rozpocznij'}</button>
            </form>
          </div>
        </section>
      </main>

      {/* STOPKA */}
      <footer className="ib-stack relative overflow-hidden bg-[#0A1F44] text-white">
        <Blob className="h-[420px] w-[420px] bg-[#1E4DB7] opacity-35" style={{ left: '69%', top: -160 }} />
        <div className="mx-auto grid max-w-[1296px] gap-10 px-5 pb-8 pt-14 md:grid-cols-[1fr_auto] xl:px-0">
          <div>
            <Logo light className="h-12" />
            <p className="mt-5 max-w-[380px] text-sm leading-[1.3125rem] text-white/65">Nabory z oficjalnych źródeł, warunki z dowodami i współpraca organizacji z firmami – w jednym miejscu.</p>
          </div>
          <div className="grid grid-cols-2 gap-12 sm:gap-20">
            <div>
              <p className="text-[0.8125rem] font-semibold uppercase tracking-[0.06em] text-[#8DB4FF]">Moduły</p>
              <ul className="mt-4 space-y-2.5 text-[0.9375rem] text-white/80">
                <li><button onClick={startProfile} className="hover:text-white">Finansowanie grantowe</button></li>
                <li><button onClick={() => nav('/siec')} className="hover:text-white">Network</button></li>
              </ul>
            </div>
            <div>
              <p className="text-[0.8125rem] font-semibold uppercase tracking-[0.06em] text-[#8DB4FF]">Na start</p>
              <ul className="mt-4 space-y-2.5 text-[0.9375rem] text-white/80">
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
