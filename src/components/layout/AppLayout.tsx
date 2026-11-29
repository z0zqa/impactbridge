import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { FileText, LayoutDashboard, Menu, Search, Settings, Sparkles, Building2, X, FlaskConical, CheckCircle2, Info, AlertTriangle, Library, Users, Handshake, Inbox, MessageSquare, HeartHandshake, Briefcase, Megaphone, Landmark, RotateCcw, LogOut, Plus } from 'lucide-react'
import { cn } from '@/lib/format'
import { useStore } from '@/store/AppStore'
import { useNetwork } from '@/store/NetworkStore'
import { useDialogFocus, useDragToDismiss, useSpringPresence } from '@/components/ui'
import { BridgeArt } from '@/components/BridgeArt'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/profil', label: 'Profil organizacji', icon: Building2 },
  { to: '/finansowanie', label: 'Znajdź finansowanie', icon: Search },
  { to: '/asystent', label: 'Asystent grantowy', icon: Sparkles },
  { to: '/wnioski', label: 'Moje wnioski', icon: FileText },
  { to: '/wiedza', label: 'Baza wiedzy', icon: Library },
  { to: '/ustawienia', label: 'Ustawienia', icon: Settings },
]

const BRAND = `${import.meta.env.BASE_URL}brand/`
/** Logo ImpactBridge (plik od projektanta): granatowe na jasnym tle, białe na ciemnym. */
export function Logo({ light, className }: { light?: boolean; className?: string }) {
  const cls = cn('h-11 w-auto select-none', className)
  if (light) return <img src={`${BRAND}logo-white.png`} alt="ImpactBridge" className={cls} draggable={false} />
  return (
    <>
      <img src={`${BRAND}logo-navy.png`} alt="ImpactBridge" className={cn(cls, 'dark:hidden')} draggable={false} />
      <img src={`${BRAND}logo-white.png`} alt="" aria-hidden="true" className={cn(cls, 'hidden dark:block')} draggable={false} />
    </>
  )
}

type NavEntry = { to: string; label: string; icon: typeof Search; end?: boolean; badge?: number }
const NGO_NAV: NavEntry[] = [
  { to: '/siec', label: 'Pulpit', icon: LayoutDashboard, end: true },
  { to: '/siec/partnerzy', label: 'Znajdź partnerów', icon: Search },
  { to: '/siec/spolecznosc', label: 'Społeczność NGO', icon: Users },
  { to: '/siec/ogloszenia', label: 'Moje prośby', icon: Megaphone },
  { to: '/siec/zaproszenia', label: 'Zaproszenia', icon: Inbox },
  { to: '/siec/wiadomosci', label: 'Wiadomości', icon: MessageSquare },
  { to: '/siec/profil', label: 'Profil', icon: Building2 },
  { to: '/', label: 'Finansowanie grantowe', icon: Landmark, end: true },
]
const BUSINESS_NAV: NavEntry[] = [
  { to: '/siec', label: 'Pulpit', icon: LayoutDashboard, end: true },
  { to: '/siec/partnerzy', label: 'Odkrywaj NGO', icon: Search },
  { to: '/siec/mozliwosci', label: 'Możliwości wsparcia', icon: Handshake },
  { to: '/siec/zaproszenia', label: 'Prośby o partnerstwo', icon: Inbox },
  { to: '/siec/wiadomosci', label: 'Wiadomości', icon: MessageSquare },
  { to: '/siec/profil', label: 'Profil firmy', icon: Briefcase },
]

/** Przełącznik modułów: finansowanie grantowe (NGO) i sieć współpracy NGO–firmy. */
function ModuleSwitch({ onNavigate }: { onNavigate?: () => void }) {
  const loc = useLocation()
  const inNet = loc.pathname.startsWith('/siec')
  const item = (on: boolean) => cn('pressable flex-1 rounded-full px-2 py-2 text-center font-display text-[0.8125rem] font-medium', on ? 'bg-surface text-navy' : 'text-white/70 hover:text-white')
  return (
    <div className="flex rounded-full bg-surface/10 p-1" role="navigation" aria-label="Moduł">
      <NavLink to="/" onClick={onNavigate} className={item(!inNet)}>Granty</NavLink>
      <NavLink to="/siec" onClick={onNavigate} className={item(inNet)}>Network</NavLink>
    </div>
  )
}

function NetworkNav({ onNavigate }: { onNavigate?: () => void }) {
  const { active, unread } = useNetwork()
  if (!active) return <p className="px-3 text-sm text-navy-200">Wybierz albo załóż konto, aby korzystać z sieci współpracy.</p>
  const items = (active.kind === 'ngo' ? NGO_NAV : BUSINESS_NAV).map((x) => (x.to === '/siec/wiadomosci' ? { ...x, badge: unread } : x))
  return <LinkList items={items} onNavigate={onNavigate} label="Nawigacja modułu Network" />
}

function LinkList({ items, onNavigate, label }: { items: NavEntry[]; onNavigate?: () => void; label: string }) {
  return (
    <nav className="flex flex-col gap-1" aria-label={label}>
      {items.map(({ to, label: l, icon: Icon, end, badge }) => (
        <NavLink key={to} to={to} end={end} onClick={onNavigate}
          className={({ isActive }) => cn('pressable flex items-center gap-3 rounded-full px-4 py-2.5 font-display text-[0.875rem] font-normal', isActive && to !== '/' ? 'bg-surface text-navy' : 'text-white/75 hover:bg-surface/10 hover:text-white')}>
          <Icon className="h-[18px] w-[18px]" />
          <span className="flex-1">{l}</span>
          {!!badge && <span className="rounded-full bg-teal-500 px-2 text-xs text-white">{badge}</span>}
        </NavLink>
      ))}
    </nav>
  )
}

/** Konto w module Network: kto teraz działa, przełączanie kont, scenariusz demo (reset / wyjście). */
function AccountMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { active, accounts, demoAccounts, switchTo, startDemo } = useNetwork()
  const { notify } = useStore()
  const nav = useNavigate()
  if (!active) return null
  const caseOf = (a: typeof active) => a.profile.demoCase ?? 'rower'
  const pool = active.isDemo ? demoAccounts.filter((a) => caseOf(a) === caseOf(active)) : accounts
  const others = pool.filter((a) => a.id !== active.id)
  const go = (to: string) => { onNavigate?.(); nav(to) }
  return (
    <div className="mt-auto space-y-2 rounded-[1.25rem] bg-surface/[0.07] p-4 text-xs text-navy-200">
      {active.isDemo && <p className="flex items-center gap-1.5 font-semibold text-amber-200"><FlaskConical className="h-3.5 w-3.5" /> Scenariusz demo – dane fikcyjne</p>}
      <p className="flex items-center gap-1.5 text-sm font-medium text-white">{active.kind === 'ngo' ? <HeartHandshake className="h-4 w-4 text-teal-300" /> : <Briefcase className="h-4 w-4 text-teal-300" />}<span className="truncate">{active.profile.name}</span></p>
      <p>{active.kind === 'ngo' ? 'Konto organizacji' : 'Konto firmy'}</p>
      {others.map((a) => <button key={a.id} onClick={() => { switchTo(a.id); go('/siec') }} className="block text-left font-medium text-white underline-offset-2 hover:underline">Przełącz na: {a.profile.name}</button>)}
      {active.isDemo ? <>
        <button onClick={async () => { try { await startDemo(active.kind, true, caseOf(active)); notify('Scenariusz demo przywrócony do stanu początkowego.'); go('/siec') } catch (e) { notify((e as Error).message, 'warn') } }} className="flex items-center gap-1.5 font-medium text-white hover:underline"><RotateCcw className="h-3.5 w-3.5" /> Zresetuj scenariusz</button>
        <button onClick={() => { switchTo(accounts[0]?.id ?? null); go('/siec') }} className="flex items-center gap-1.5 font-medium text-white hover:underline"><LogOut className="h-3.5 w-3.5" /> Wyjdź ze scenariusza</button>
      </> : <>
        <button onClick={() => go('/siec/start')} className="flex items-center gap-1.5 font-medium text-white hover:underline"><Plus className="h-3.5 w-3.5" /> Dodaj konto lub otwórz demo</button>
      </>}
    </div>
  )
}

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const { state } = useStore()
  const loc = useLocation()
  if (loc.pathname.startsWith('/siec')) return <><ModuleSwitch onNavigate={onNavigate} /><NetworkNav onNavigate={onNavigate} /></>
  return (
    <>
    <ModuleSwitch onNavigate={onNavigate} />
    <nav className="flex flex-col gap-1" aria-label="Nawigacja główna">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'pressable flex items-center gap-3 rounded-full px-4 py-2.5 font-display text-[0.875rem] font-normal',
              isActive ? 'bg-surface text-navy' : 'text-white/75 hover:bg-surface/10 hover:text-white',
            )
          }
        >
          <Icon className="h-[18px] w-[18px]" />
          <span className="flex-1">{label}</span>
          {to === '/wnioski' && state.applications.length > 0 && (
            <span className="rounded-full bg-teal-500 px-2 text-xs text-white">{state.applications.length}</span>
          )}
        </NavLink>
      ))}
    </nav>
    </>
  )
}

/** Dyskretna informacja tylko w przykładowym projekcie – z powrotem do własnego konta. */
function SidebarFooter({ onNavigate }: { onNavigate?: () => void }) {
  const { workspace, exitSample } = useStore()
  const loc = useLocation()
  if (loc.pathname.startsWith('/siec')) return <AccountMenu onNavigate={onNavigate} />
  if (workspace !== 'sample') return null
  return (
    <div className="mt-auto rounded-[1.25rem] bg-surface/[0.07] p-4 text-xs text-navy-200">
      <p className="flex items-center gap-1.5 font-semibold text-amber-200"><FlaskConical className="h-3.5 w-3.5" /> Przykładowy projekt</p>
      <p className="mt-1 leading-relaxed text-white/85">Oglądasz przykładowe dane. Twoje konto pozostaje bez zmian.</p>
      <button onClick={exitSample} className="mt-2 font-medium text-white underline">Wróć do swojego konta</button>
    </div>
  )
}

/** Tytuł bieżącej sekcji – w nagłówku na telefonie odpowiada na pytanie „gdzie jestem?”. */
function sectionTitle(path: string) {
  if (path.startsWith('/admin')) return 'Diagnostyka'
  if (path.startsWith('/granty')) return 'Znajdź finansowanie'
  if (path.startsWith('/przyklady')) return 'Przykładowe nabory'
  if (path.startsWith('/siec')) return [...NGO_NAV, ...BUSINESS_NAV].reverse().find((n) => (n.end ? path === n.to : path.startsWith(n.to)))?.label ?? 'Network'
  const hit = [...NAV].reverse().find((n) => (n.end ? path === n.to : path === n.to || path.startsWith(`${n.to}/`)))
  return hit?.label ?? 'ImpactBridge'
}

/** Menu na telefonie: wysuwa się z lewej i chowa tą samą drogą; można je zsunąć palcem w lewo. */
function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panel = useRef<HTMLElement>(null)
  const scrim = useRef<HTMLDivElement>(null)
  const measure = () => panel.current?.offsetWidth || 288
  const apply = (x: number, h: number) => {
    if (panel.current) panel.current.style.transform = `translateX(${-x}px)`
    if (scrim.current) scrim.current.style.opacity = String(Math.max(0, Math.min(1, 1 - x / h)))
  }
  const presence = useSpringPresence(open, measure, apply, 0.32)
  const drag = useDragToDismiss(presence, { axis: 'x', sign: -1, measure, apply, onClose })
  useDialogFocus(presence.mounted && open, panel, onClose)
  if (!presence.mounted) return null
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <div ref={scrim} className="absolute inset-0 bg-navy-900/40 dark:bg-black/60" style={{ opacity: 0 }} onClick={onClose} aria-hidden="true" />
      <aside ref={panel} role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1} {...drag}
        className="theme-light-scope ib-grad-dark absolute inset-y-0 left-0 flex w-72 rounded-r-[2rem] touch-pan-y flex-col gap-8 px-4 py-5 outline-none will-change-transform" style={{ transform: 'translateX(-100%)' }}>
        <div className="flex items-center justify-between px-2">
          <Logo light />
          <button onClick={onClose} className="pressable rounded-lg p-1.5 text-navy-200 hover:bg-surface/10" aria-label="Zamknij menu"><X className="h-5 w-5" /></button>
        </div>
        <NavItems onNavigate={onClose} />
        <SidebarFooter onNavigate={onClose} />
      </aside>
    </div>
  )
}

/** Pasek nad treścią w scenariuszu demo modułu Network – dane fikcyjne nie mogą wyglądać na prawdziwe. */
function NetworkDemoBanner() {
  const loc = useLocation()
  const { active } = useNetwork()
  if (!loc.pathname.startsWith('/siec') || !active?.isDemo) return null
  return <div className="mb-5 flex items-start gap-2 rounded-[1.25rem] border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900" role="note"><FlaskConical className="mt-0.5 h-4 w-4 shrink-0" /><span><b>Scenariusz demonstracyjny.</b> Wszystkie organizacje, firmy, oferty i wiadomości w tym widoku są fikcyjne i widoczne tylko w Twojej przeglądarce – to nie są prawdziwe organizacje ani partnerstwa.</span></div>
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()
  const { toasts, dismissToast } = useStore()
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 4)
    h(); window.addEventListener('scroll', h, { passive: true })
    return () => window.removeEventListener('scroll', h)
  }, [])

  return (
    <div className="relative min-h-screen">
      {/* w tle: konturowy most ImpactBridge wychodzący zza krawędzi i delikatna poświata – bez filtrów rozmycia */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-0 overflow-hidden lg:left-64">
        <div className="ib-orb-soft h-[40rem] w-[40rem] opacity-50" style={{ right: '-16rem', top: '-22rem' }} />
        <div className="ib-orb-soft h-[44rem] w-[44rem]" style={{ right: '-14rem', bottom: '-20rem' }} />
        <BridgeArt variant="line" className="absolute -bottom-16 -right-40 w-[48rem] opacity-[0.12] dark:hidden" />
        <BridgeArt variant="line" tone="white" className="absolute -bottom-16 -right-40 hidden w-[48rem] opacity-[0.08] dark:block" />
      </div>
      <aside className="theme-light-scope ib-grad-dark fixed inset-y-3 left-3 z-30 hidden w-[15.25rem] flex-col gap-7 overflow-y-auto rounded-[2rem] px-4 py-6 lg:flex">
        <div className="relative px-3"><Logo light className="h-12" /></div>
        <NavItems />
        <SidebarFooter />
      </aside>

      {/* Nagłówek na telefonie: półprzezroczysty materiał, treść przewija się pod spodem; krawędź pojawia się dopiero przy przewinięciu */}
      <header className={cn('glass-canvas sticky top-0 z-30 flex h-14 items-center gap-3 px-4 transition-shadow duration-200 lg:hidden', scrolled ? 'shadow-[0_1px_0_rgb(var(--navy-100)),0_4px_12px_rgb(10_18_34/0.06)]' : 'shadow-none')}>
        <Logo className="h-9" />
        <span className="min-w-0 flex-1 truncate text-right text-sm font-medium text-navy-500" aria-live="polite">{sectionTitle(loc.pathname)}</span>
        <button onClick={() => setOpen(true)} className="pressable -mr-2 rounded-lg p-2 text-navy hover:bg-navy-50" aria-label="Otwórz menu" aria-expanded={open}><Menu className="h-5 w-5" /></button>
      </header>
      <MobileDrawer open={open} onClose={() => setOpen(false)} />

      <main className="relative lg:pl-[16.5rem]">
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 md:py-8 lg:px-10"><NetworkDemoBanner />{children}</div>
      </main>

      {/* Powiadomienia: wjeżdżają od dołu i tą samą drogą znikają; czas zależy od długości tekstu */}
      <div className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:items-end" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={cn('pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-[1.25rem] border border-navy-100 bg-surface px-4 py-3 text-sm text-navy shadow-pop', t.leaving ? 'toast-out' : 'toast-in')}>
            {t.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /> : t.tone === 'warn' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />}
            <span className="flex-1">{t.text}</span>
            <button onClick={() => dismissToast(t.id)} className="pressable -mr-1 rounded p-0.5 text-navy-400 hover:text-navy" aria-label="Zamknij powiadomienie"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </div>
  )
}
