import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { FileText, LayoutDashboard, Menu, Search, Settings, Sparkles, Building2, X, FlaskConical, CheckCircle2, Info, AlertTriangle, Library } from 'lucide-react'
import { cn } from '@/lib/format'
import { useStore } from '@/store/AppStore'
import { useDialogFocus, useDragToDismiss, useSpringPresence } from '@/components/ui'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/profil', label: 'Profil organizacji', icon: Building2 },
  { to: '/finansowanie', label: 'Znajdź finansowanie', icon: Search },
  { to: '/asystent', label: 'Asystent grantowy', icon: Sparkles },
  { to: '/wnioski', label: 'Moje wnioski', icon: FileText },
  { to: '/wiedza', label: 'Baza wiedzy', icon: Library },
  { to: '/ustawienia', label: 'Ustawienia', icon: Settings },
]

export function Logo({ light }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <rect width="32" height="32" rx="8" fill={light ? 'rgb(var(--canvas))' : 'rgb(var(--navy-900))'} />
        <path d="M6 21c3-7 7-10 10-10s7 3 10 10" stroke="#41A999" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M6 21h20" stroke={light ? 'rgb(var(--navy-900))' : 'rgb(var(--canvas))'} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <span className={cn('text-lg font-semibold', light ? 'text-white' : 'text-navy')}>ImpactBridge</span>
    </div>
  )
}

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const { state } = useStore()
  return (
    <nav className="flex flex-col gap-1" aria-label="Nawigacja główna">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'pressable flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
              isActive ? 'bg-surface/10 text-white' : 'text-navy-200 hover:bg-surface/5 hover:text-white',
            )
          }
        >
          <Icon className="h-[18px] w-[18px]" />
          <span className="flex-1">{label}</span>
          {to === '/wnioski' && state.applications.length > 0 && (
            <span className="rounded-full bg-teal-500/20 px-2 text-xs text-teal-200">{state.applications.length}</span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

/** Dyskretna informacja tylko w przykładowym projekcie – z powrotem do własnego konta. */
function SidebarFooter() {
  const { workspace, exitSample } = useStore()
  if (workspace !== 'sample') return null
  return (
    <div className="mt-auto rounded-xl bg-surface/5 p-3 text-xs text-navy-200">
      <p className="flex items-center gap-1.5 font-semibold text-amber-200"><FlaskConical className="h-3.5 w-3.5" /> Przykładowy projekt</p>
      <p className="mt-1 leading-relaxed">Oglądasz przykładowe dane. Twoje konto pozostaje bez zmian.</p>
      <button onClick={exitSample} className="mt-2 font-medium text-white underline">Wróć do swojego konta</button>
    </div>
  )
}

/** Tytuł bieżącej sekcji – w nagłówku na telefonie odpowiada na pytanie „gdzie jestem?”. */
function sectionTitle(path: string) {
  if (path.startsWith('/admin')) return 'Diagnostyka'
  if (path.startsWith('/granty')) return 'Znajdź finansowanie'
  if (path.startsWith('/przyklady')) return 'Przykładowe nabory'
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
        className="theme-light-scope absolute inset-y-0 left-0 flex w-72 touch-pan-y flex-col gap-8 bg-navy px-4 py-5 outline-none will-change-transform" style={{ transform: 'translateX(-100%)' }}>
        <div className="flex items-center justify-between px-2">
          <Logo light />
          <button onClick={onClose} className="pressable rounded-lg p-1.5 text-navy-200 hover:bg-surface/10" aria-label="Zamknij menu"><X className="h-5 w-5" /></button>
        </div>
        <NavItems onNavigate={onClose} />
        <SidebarFooter />
      </aside>
    </div>
  )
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
    <div className="min-h-screen bg-canvas">
      <aside className="theme-light-scope fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-8 bg-navy px-4 py-6 lg:flex">
        <div className="px-2"><Logo light /></div>
        <NavItems />
        <SidebarFooter />
      </aside>

      {/* Nagłówek na telefonie: półprzezroczysty materiał, treść przewija się pod spodem; krawędź pojawia się dopiero przy przewinięciu */}
      <header className={cn('glass-canvas sticky top-0 z-30 flex h-14 items-center gap-3 px-4 transition-shadow duration-200 lg:hidden', scrolled ? 'shadow-[0_1px_0_rgb(var(--navy-100)),0_4px_12px_rgb(10_18_34/0.06)]' : 'shadow-none')}>
        <Logo />
        <span className="min-w-0 flex-1 truncate text-right text-sm font-medium text-navy-500" aria-live="polite">{sectionTitle(loc.pathname)}</span>
        <button onClick={() => setOpen(true)} className="pressable -mr-2 rounded-lg p-2 text-navy hover:bg-navy-50" aria-label="Otwórz menu" aria-expanded={open}><Menu className="h-5 w-5" /></button>
      </header>
      <MobileDrawer open={open} onClose={() => setOpen(false)} />

      <main className="lg:pl-64">
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 md:py-8 lg:px-10">{children}</div>
      </main>

      {/* Powiadomienia: wjeżdżają od dołu i tą samą drogą znikają; czas zależy od długości tekstu */}
      <div className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-4 sm:items-end" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={cn('pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-xl border border-navy-100 bg-surface px-4 py-3 text-sm text-navy shadow-pop', t.leaving ? 'toast-out' : 'toast-in')}>
            {t.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /> : t.tone === 'warn' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />}
            <span className="flex-1">{t.text}</span>
            <button onClick={() => dismissToast(t.id)} className="pressable -mr-1 rounded p-0.5 text-navy-400 hover:text-navy" aria-label="Zamknij powiadomienie"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </div>
  )
}
