import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight, Briefcase, Building2, Check, Minus, Users } from 'lucide-react'
import { Logo } from '@/components/layout/AppLayout'
import { useStore } from '@/store/AppStore'
import { EMPTY_PROFILE } from '@/data/demoProfile'
import { cn } from '@/lib/format'
import { ArrowButton } from '@/components/ui'
import type { CheckStatus, OrgType } from '@/types'
import { countryName, currentCountry, isEU, tr } from '@/lib/edition'
import { RegionSwitcher } from '@/components/RegionPicker'

/* Strona powitalna w stylu „soft minimal”: lekka typografia geometryczna, karty-bento w trzech materiałach
 * (matowe szkło, biel z szarą kieszenią, pełny granat) nad błyszczącą kulą w kolorach marki.
 * Treści to prawdziwe funkcje i dane aplikacji – ocena w karcie jest liczona na żywo dla przykładowego (fikcyjnego) projektu. */

const STATUS = (): Record<CheckStatus, { label: string; color: string; bg: string; glyph: ReactNode }> => ({
  spelnione: { label: tr('Spełniony', 'Met'), color: 'text-[#12805C]', bg: 'bg-[#12805C]', glyph: <Check className="h-3.5 w-3.5" strokeWidth={3} /> },
  do_weryfikacji: { label: tr('Do sprawdzenia', 'To check'), color: 'text-[#B7791F]', bg: 'bg-[#B7791F]', glyph: <span className="text-[0.8125rem] font-bold leading-none">!</span> },
  niespelnione: { label: tr('Niespełniony', 'Not met'), color: 'text-[#4B5F85]', bg: 'bg-[#4B5F85]', glyph: <Minus className="h-3.5 w-3.5" strokeWidth={3} /> },
})

const NOWEFIO_PDF = 'https://niw.gov.pl/wp-content/uploads/2026/11/Regulamin-NOWEFIO-2027-Priorytety-2-4.pdf'

const H2 = 'text-[clamp(2rem,1.4rem+2vw,3rem)] font-normal leading-[1.08]'
const VOIVODESHIPS = ['dolnośląskie', 'kujawsko-pomorskie', 'lubelskie', 'lubuskie', 'łódzkie', 'małopolskie', 'mazowieckie', 'opolskie', 'podkarpackie', 'podlaskie', 'pomorskie', 'śląskie', 'świętokrzyskie', 'warmińsko-mazurskie', 'wielkopolskie', 'zachodniopomorskie']

export default function Welcome() {
  const { loadDemo, startEmpty, saveProfile } = useStore()
  const nav = useNavigate()
  const [role, setRole] = useState<OrgType | 'firma'>('fundacja')
  const [region, setRegion] = useState('')
  const st = STATUS()
  const eu = isEU()


  // przy „ogranicz ruch” bez animowanego przewijania
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  const startProfile = () => { startEmpty(); nav('/profil') }
  const openDemo = (to = '/') => { loadDemo(); nav(to) }
  const startFromForm = () => {
    if (role === 'firma') { nav('/siec'); return }
    startEmpty(); saveProfile({ ...EMPTY_PROFILE, orgType: role, country: currentCountry(), voivodeship: eu ? '' : region as typeof EMPTY_PROFILE.voivodeship }); nav('/profil')
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#DCE7FB_0%,#EEF3FD_30%,#F7F9FD_100%)] text-[#0A1F44]">

      {/* NAWIGACJA – szklana kapsuła */}
      <header className="sticky top-4 z-40 mx-auto max-w-[1296px] px-4 sm:top-6 sm:px-5 xl:px-0">
        <nav className="ib-glass flex h-[4.25rem] items-center gap-4 rounded-full pl-6 pr-2.5" aria-label={tr('Nawigacja strony', 'Site navigation')}>
          <Logo className="h-11" />
          <div className="ml-auto hidden items-center gap-9 font-display text-[0.9375rem] text-[#4B5F85] md:flex">
            <button onClick={() => scrollTo('dla-kogo')} className="hover:text-[#0A1F44]">{tr('Dla kogo', 'Who it is for')}</button>
            <button onClick={() => scrollTo('jak-to-dziala')} className="hover:text-[#0A1F44]">{tr('Jak to działa', 'How it works')}</button>
            <button onClick={() => scrollTo('zrodla')} className="hover:text-[#0A1F44]">{tr('Źródła', 'Sources')}</button>
            <button onClick={() => nav('/siec')} className="hover:text-[#0A1F44]">Network</button>
          </div>
          <RegionSwitcher tone="light" className="ml-auto md:ml-6" />
          <button onClick={startProfile} className="pressable inline-flex h-12 shrink-0 items-center rounded-full bg-[#0A1F44] px-6 font-display text-[0.9375rem] font-medium text-white hover:bg-[#12306B]">{tr('Utwórz profil', 'Create profile')}</button>
        </nav>
      </header>

      <main className="relative">
        {/* HERO – po lewej obietnica, po prawej trzy kroki pracy w aplikacji (bez danych przykładowych – demo jest opcją) */}
        <section className="mx-auto grid grid-cols-1 max-w-[1296px] gap-12 px-5 pb-20 pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:items-center lg:gap-10 lg:pt-20 xl:px-0">
          <div>
            <p className="font-display text-[0.9375rem] text-[#4B5F85]">{eu ? tr(`${countryName(currentCountry())} + UE · oficjalne źródła · cytaty z regulaminów`, `${countryName(currentCountry())} + EU · official sources · quotes from call rules`) : tr('Oficjalne źródła · cytaty z regulaminów', 'Official sources · quotes from call rules')}</p>
            <h1 className="mt-5 text-[clamp(2.75rem,1.7rem+3.6vw,4.5rem)] font-normal leading-[1.03] tracking-[-0.04em]">
              {tr('Dobre inicjatywy nie powinny przegrywać', 'Good initiatives shouldn’t lose')} <span className="ib-sub">{tr('z papierologią.', 'to paperwork.')}</span>
            </h1>
            <p className="mt-7 max-w-[540px] text-[1.0625rem] leading-[1.7] text-[#4B5F85]">{eu ? tr(`ImpactBridge znajduje nabory w kraju (${countryName(currentCountry())}) i programach UE, sprawdza warunki w oficjalnych dokumentach i pomaga przygotować wniosek – a firmom i organizacjom ułatwia współpracę.`, `ImpactBridge finds funding calls in ${countryName(currentCountry())} and EU programmes, checks the conditions in official documents and helps you prepare the application – and makes it easier for companies and organisations to work together.`) : tr('ImpactBridge znajduje pasujące nabory, sprawdza warunki w oficjalnych dokumentach i pomaga przygotować wniosek – a firmom i organizacjom ułatwia współpracę.', 'ImpactBridge finds matching calls, checks conditions in official documents and helps you prepare the application – and makes it easier for companies and organisations to work together.')}</p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <ArrowButton onClick={startProfile}>{tr('Utwórz profil', 'Create profile')}</ArrowButton>
              <button onClick={() => openDemo()} className="pressable inline-flex h-12 items-center rounded-full border border-[#0A1F44]/20 bg-white/50 px-6 font-display text-[0.9375rem] font-medium hover:bg-white/80">{tr('Zobacz przykład', 'See an example')}</button>
            </div>
          </div>

          {/* jak to działa – trzy kroki, równe karty w trzech materiałach */}
          <ol id="jak-to-dziala" className="relative flex scroll-mt-28 flex-col gap-3" aria-label={tr('Jak to działa', 'How it works')}>
            <div aria-hidden="true" className="ib-glow absolute left-[60%] top-[45%] h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 opacity-60" />
            <li className="relative rounded-[1.75rem] bg-white p-6 shadow-[0_24px_48px_-28px_rgb(10_31_68/0.25)]">
              <p className="font-display text-sm text-[#4B5F85]"><span className="text-[#0A1F44]">1</span> · {tr('Profil', 'Profile')}</p>
              <p className="mt-2 font-display text-[1.25rem] leading-7 tracking-[-0.02em]">{tr('Opisujecie organizację i projekt – raz', 'Describe your organisation and project – once')}</p>
              <p className="mt-2 text-[0.9375rem] leading-6 text-[#4B5F85]">{tr('Te same informacje trafiają do każdego formularza. Nie przepisujecie ich od nowa.', 'The same information goes into every form. No retyping.')}</p>
            </li>
            <li className="ib-glass relative rounded-[1.75rem] p-6">
              <p className="font-display text-sm text-[#4B5F85]"><span className="text-[#0A1F44]">2</span> · {tr('Warunki z dowodem', 'Conditions with evidence')}</p>
              <p className="mt-2 font-display text-[1.25rem] leading-7 tracking-[-0.02em]">{tr('Sprawdzamy warunki w oficjalnych regulaminach', 'We check conditions in the official call rules')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(['spelnione', 'do_weryfikacji', 'niespelnione'] as CheckStatus[]).map((k) => (
                  <span key={k} className="inline-flex h-9 items-center gap-2 rounded-full bg-white/75 pl-1.5 pr-3.5 text-[0.8125rem] font-medium"><span className={cn('grid h-6 w-6 place-items-center rounded-full text-white', st[k].bg)} aria-hidden="true">{st[k].glyph}</span><span className={st[k].color}>{st[k].label}</span></span>
                ))}
              </div>
              <p className="mt-3 text-[0.9375rem] leading-6 text-[#4B5F85]">{tr('Każdy warunek z cytatem i linkiem do źródła: Komisja Europejska, NIW-CRSO, organizatorzy konkursów.', 'Every condition with a quote and a link to the source: the European Commission, national agencies, call organisers.')}</p>
            </li>
            <li className="ib-ink relative rounded-[1.75rem] p-6">
              <p className="font-display text-sm text-white/60"><span className="text-white">3</span> · {tr('Wniosek', 'Application')}</p>
              <p className="mt-2 font-display text-[1.25rem] leading-7 tracking-[-0.02em]">{tr('Przygotowujecie wniosek na oficjalnym wzorze', 'Prepare the application on the official template')}</p>
              <p className="mt-2 text-[0.9375rem] leading-6 text-white/75">{tr('Z pytaniami o braki i oceną jakości przed złożeniem. Niczego nie składamy za Was.', 'With questions about gaps and a quality review before submission. We never submit anything for you.')}</p>
            </li>
          </ol>
        </section>

        {/* DWA MODUŁY – równe karty: biel z szarą kieszenią */}
        <section className="mx-auto max-w-[1296px] px-5 pb-16 xl:px-0" aria-label={tr('Moduły ImpactBridge', 'ImpactBridge modules')}>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {[
              { big: tr('Granty', 'Grants'), sub: tr('+ dowody', '+ evidence'), side: [tr('Finansowanie', 'Grant'), tr('grantowe', 'funding')], items: [tr('Nabory dopasowane do projektu', 'Calls matched to your project'), tr('Ocena warunków z dowodami', 'Eligibility checks with evidence'), tr('Wniosek na oficjalnym wzorze', 'Application on the official template')], desc: tr('Szukamy w oficjalnych źródłach i mówimy wprost, czego nie da się potwierdzić.', 'We search official sources and say plainly what cannot be confirmed.'), cta: tr('Utwórz profil', 'Create profile'), go: startProfile },
              { big: 'NGO', sub: tr('+ firmy', '+ companies'), side: ['ImpactBridge', 'Network'], items: [tr('Prośby organizacji o wsparcie', 'Requests for support from organisations'), tr('Oferty firm: sprzęt, wiedza, wolontariat', 'Company offers: equipment, expertise, volunteering'), tr('Zaproszenia i wiadomości', 'Invitations and messages')], desc: tr('Pokazujemy, co łączy prośbę organizacji z ofertą firmy. Resztę ustalacie bezpośrednio.', 'We show what links an organisation’s request with a company’s offer. You agree the rest directly.'), cta: 'Network', go: () => nav('/siec') },
            ].map((m) => (
              <div key={m.big} className="flex flex-col gap-3 rounded-[2rem] bg-white p-3 shadow-[0_30px_60px_-30px_rgb(10_31_68/0.25)] sm:flex-row">
                <div className="ib-well flex flex-col p-6 sm:w-[55%] sm:p-7">
                  <p className="font-display text-[clamp(2.25rem,1.6rem+2.2vw,3.25rem)] leading-[1] tracking-[-0.04em]">{m.big}<span className="ib-sub block">{m.sub}</span></p>
                  <ul className="mt-8 space-y-2">
                    {m.items.map((t) => <li key={t} className="flex items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-sm"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#EEF3FD] text-[#1E4DB7]"><Check className="h-3.5 w-3.5" strokeWidth={2.5} /></span>{t}</li>)}
                  </ul>
                </div>
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <p className="font-display text-[0.9375rem] leading-6 text-[#4B5F85] sm:text-right">{m.side[0]}<br />{m.side[1]}</p>
                  <p className="mt-6 text-sm leading-6 text-[#4B5F85] sm:mt-auto">{m.desc}</p>
                  <div className="mt-6 flex sm:justify-end"><ArrowButton onClick={m.go}>{m.cta}</ArrowButton></div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* DLA KOGO */}
        <section id="dla-kogo" className="mx-auto max-w-[1296px] scroll-mt-28 px-5 py-16 xl:px-0">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <h2 className={cn(H2, 'max-w-[820px]')}>{tr('Dla tych, którzy działają lokalnie', 'For those who act locally')} <span className="ib-sub">{tr('– i tych, którzy chcą ich wspierać', '– and those who want to support them')}</span></h2>
            <p className="font-display text-[0.9375rem] leading-6 text-[#4B5F85] lg:text-right">{tr('Jeden profil', 'One profile')}<br />{tr('Dwa moduły', 'Two modules')}</p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              [Building2, tr('Organizacje', 'Non-profit'), tr('pozarządowe', 'organisations'), tr('Fundacje i stowarzyszenia: aktualne nabory z oficjalnych źródeł, ocena warunków i wniosek na oficjalnym wzorze.', 'Foundations and associations: current calls from official sources, eligibility checks and the application on the official template.')],
              [Users, tr('Grupy', 'Informal'), tr('nieformalne', 'groups'), tr('Sąsiedzi i inicjatywy bez osobowości prawnej: jasna informacja, co możecie sami, a gdzie potrzebny jest patron.', 'Neighbours and unregistered initiatives: clear information on what you can apply for yourselves and where you need a host organisation.')],
              [Briefcase, tr('Firmy', 'Companies'), tr('i ich zespoły', 'and their teams'), tr('Wsparcie projektów społecznych sprzętem, wiedzą, wolontariatem albo finansowo – w module Network.', 'Support social projects with equipment, expertise, volunteering or money – in the Network module.')],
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

        {/* ŹRÓDŁA I DOWODY */}
        <section id="zrodla" className="mx-auto grid grid-cols-1 max-w-[1296px] scroll-mt-28 gap-12 px-5 py-20 lg:grid-cols-[minmax(0,1fr)_640px] lg:items-center lg:gap-10 xl:px-0">
          <div>
            <h2 className={cn(H2, 'max-w-[520px]')}>{tr('Każde twierdzenie', 'Every claim')} <span className="ib-sub">{tr('ma źródło', 'has a source')}</span></h2>
            <p className="mt-6 max-w-[500px] text-[1.0625rem] leading-[1.7] text-[#4B5F85]">{tr('Nie zgadujemy terminów ani kwot. Jeśli czegoś nie da się potwierdzić w oficjalnym dokumencie, mówimy to wprost.', 'We never guess deadlines or amounts. If something cannot be confirmed in an official document, we say so.')}</p>
            <ul className="mt-8 space-y-3">
              {[tr('Status naboru z oficjalnego źródła grantodawcy', 'Call status from the funder’s official source'), tr('Dosłowne cytaty z regulaminów i ogłoszeń', 'Verbatim quotes from call rules and announcements'), tr('Wynik dopasowania to nie szansa na dofinansowanie', 'A match score is not a chance of being funded')].map((t) => (
                <li key={t} className="flex items-center gap-3 rounded-full bg-white/60 py-1.5 pl-1.5 pr-5 font-display text-[0.9375rem]"><span className="grid grid-cols-1 h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-[#1E4DB7]"><Check className="h-4 w-4" strokeWidth={2.5} /></span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-[2rem] bg-white p-3 shadow-[0_30px_60px_-30px_rgb(10_31_68/0.25)]">
            <div className="ib-well p-7">
              <div className="flex items-start justify-between gap-4">
                <p className="ib-num text-[clamp(2.5rem,1.8rem+2.4vw,3.75rem)] font-light leading-none">100–300<span className="ib-sub block text-[0.55em]">{tr('tys. zł', 'thousand PLN')}</span></p>
                <p className="text-right font-display text-sm leading-5 text-[#4B5F85]">{tr('Cytat z regulaminu', 'Quote from the rules')}<br />NOWEFIO 2027 · P2–4{eu ? ' (Poland)' : ''}</p>
              </div>
              <p lang="pl" className="mt-8 border-l-2 border-[#1E4DB7] pl-4 text-[1.0625rem] leading-[1.65]">„W ramach konkursu w Priorytetach 2-4 można ubiegać się o dotację w wysokości od 100 tysięcy do 300 tysięcy zł”</p>
            </div>
            <div className="px-4 pb-3 pt-5">
              <p className="font-display text-[1.0625rem] tracking-[-0.01em]">{tr('Kwota dotacji: 100 000–300 000 zł – potwierdzona w oficjalnym dokumencie.', 'Grant amount: PLN 100,000–300,000 – confirmed in the official document (quote kept in the original language).')}</p>
              <div className="mt-4 flex flex-wrap gap-2" aria-label={tr('Statusy warunków w aplikacji', 'Condition statuses in the app')}>
                <span className="inline-flex h-8 items-center rounded-full bg-[#12805C]/[0.1] px-3.5 text-[0.8125rem] font-medium text-[#12805C]">● {st.spelnione.label}</span>
                <span className="inline-flex h-8 items-center rounded-full bg-[#B7791F]/[0.12] px-3.5 text-[0.8125rem] font-medium text-[#8A5A12]">● {st.do_weryfikacji.label}</span>
                <span className="inline-flex h-8 items-center rounded-full bg-[#4B5F85]/[0.1] px-3.5 text-[0.8125rem] font-medium text-[#4B5F85]">● {tr('Brak danych', 'No data')}</span>
              </div>
              <a href={NOWEFIO_PDF} target="_blank" rel="noreferrer noopener" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#1E4DB7] hover:underline"><ArrowUpRight className="h-4 w-4" />{tr('niw.gov.pl – Regulamin NOWEFIO 2027, Priorytety 2–4', 'niw.gov.pl – NOWEFIO 2027 rules, Priorities 2–4 (PL)')}</a>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-[1296px] px-5 pb-24 xl:px-0">
          <div className="ib-ink ib-stack relative grid grid-cols-1 gap-10 overflow-hidden rounded-[2.5rem] p-8 sm:p-14 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-center">
            <div>
              <h2 className={cn(H2, 'max-w-[620px]')}>{tr('Zacznij od profilu', 'Start with a profile')} <span className="text-white/45">{tr('– wypełniasz go raz', '– you fill it in once')}</span></h2>
              <p className="mt-5 max-w-[520px] text-[1.0625rem] leading-[1.65] text-white/75">{tr('Profil zostaje na Twoim urządzeniu. Na jego podstawie dopasujemy nabory i przygotujemy wniosek.', 'Your profile stays on your device. We use it to match calls and prepare the application.')}</p>
              <ArrowButton tone="white" onClick={startProfile} className="mt-8">{tr('Utwórz profil', 'Create profile')}</ArrowButton>
            </div>
            <form className="ib-glass-dark rounded-[2rem] p-6" onSubmit={(e) => { e.preventDefault(); startFromForm() }}>
              <label className="block px-1 font-display text-sm text-white/70" htmlFor="w-role">{tr('Kim jesteście?', 'Who are you?')}</label>
              <select id="w-role" value={role} onChange={(e) => setRole(e.target.value as OrgType | 'firma')} className="mt-2 h-12 w-full appearance-none rounded-full bg-white/90 px-5 text-[0.9375rem] text-[#0A1F44]">
                <option value="fundacja">{tr('Fundacja', 'Foundation')}</option>
                <option value="stowarzyszenie">{tr('Stowarzyszenie', 'Association')}</option>
                <option value="grupa_nieformalna">{tr('Grupa nieformalna', 'Informal group')}</option>
                <option value="firma">{tr('Firma (moduł Network)', 'Company (Network module)')}</option>
              </select>
              {eu ? <p className="mt-5 px-1 font-display text-sm text-white/70">{tr('Kraj', 'Country')}: <span className="text-white">{countryName(currentCountry())}</span> <RegionSwitcher className="ml-2 align-middle" /></p> : <>
              <label className="mt-5 block px-1 font-display text-sm text-white/70" htmlFor="w-region">{tr('Województwo', 'Region')}</label>
              <select id="w-region" value={region} onChange={(e) => setRegion(e.target.value)} disabled={role === 'firma'} className="mt-2 h-12 w-full appearance-none rounded-full bg-white/90 px-5 text-[0.9375rem] text-[#0A1F44] disabled:opacity-60">
                <option value="">{tr('— wybierz —', '— choose —')}</option>
                {VOIVODESHIPS.map((v) => <option key={v} value={v}>{v}</option>)}
              </select></>}
              <button type="submit" className="pressable mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-white font-display text-[0.9375rem] font-medium text-[#0A1F44]">{role === 'firma' ? tr('Przejdź do Network', 'Go to Network') : tr('Rozpocznij', 'Start')}</button>
            </form>
          </div>
        </section>
      </main>

      {/* STOPKA */}
      <footer className="relative bg-[#0A1F44] text-white">
        <div className="mx-auto grid grid-cols-1 max-w-[1296px] gap-10 px-5 pb-8 pt-14 md:grid-cols-[1fr_auto] xl:px-0">
          <div>
            <Logo light className="h-12" />
            <p className="mt-5 max-w-[380px] text-sm leading-[1.6] text-white/65">{tr('Nabory z oficjalnych źródeł, warunki z dowodami i współpraca organizacji z firmami – w jednym miejscu.', 'Calls from official sources, conditions with evidence and NGO–business cooperation – in one place.')}</p>
          </div>
          <div className="grid grid-cols-2 gap-12 sm:gap-20">
            <div>
              <p className="font-display text-sm text-white/50">{tr('Moduły', 'Modules')}</p>
              <ul className="mt-4 space-y-2.5 font-display text-[0.9375rem] text-white/85">
                <li><button onClick={startProfile} className="hover:text-white">{tr('Finansowanie grantowe', 'Grant funding')}</button></li>
                <li><button onClick={() => nav('/siec')} className="hover:text-white">Network</button></li>
              </ul>
            </div>
            <div>
              <p className="font-display text-sm text-white/50">{tr('Na start', 'Get started')}</p>
              <ul className="mt-4 space-y-2.5 font-display text-[0.9375rem] text-white/85">
                <li><button onClick={() => openDemo()} className="hover:text-white">{tr('Przykładowy projekt', 'Sample project')}</button></li>
                <li><button onClick={() => nav('/demo/srebrny-krok')} className="hover:text-white">Demo: Srebrny Krok</button></li>
                <li><button onClick={() => scrollTo('jak-to-dziala')} className="hover:text-white">{tr('Jak to działa', 'How it works')}</button></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-[1296px] px-5 xl:px-0"><div className="h-px bg-white/[0.14]" /><p className="py-5 text-[0.8125rem] leading-relaxed text-white/60">{tr('© 2026 Zespół ImpactBridge · powstało podczas II edycji Ideathonu (28.11.2026) · bezpłatnie dla organizacji społecznych – ', '© 2026 ImpactBridge team · built at the 2nd Ideathon (28 Nov 2026) · free for civil society organisations – ')}<a href="https://github.com/z0zqa/ideathon/blob/claude/amazing-maxwell-pvq06w/NOTICE.md" target="_blank" rel="noreferrer noopener" className="underline underline-offset-2 hover:text-white">{tr('licencja niekomercyjna', 'non-commercial licence')}</a></p></div>
      </footer>
    </div>
  )
}
