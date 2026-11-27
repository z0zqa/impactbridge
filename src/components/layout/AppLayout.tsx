import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { FileText, LayoutDashboard, Menu, Search, Settings, Sparkles, Building2, X, FlaskConical, CheckCircle2, Info, AlertTriangle, Library } from 'lucide-react'
import { cn } from '@/lib/format'
import { useStore } from '@/store/AppStore'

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
        <rect width="32" height="32" rx="8" fill={light ? '#FAF8F4' : '#16243F'} />
        <path d="M6 21c3-7 7-10 10-10s7 3 10 10" stroke="#41A999" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M6 21h20" stroke={light ? '#16243F' : '#FAF8F4'} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <span className={cn('text-[17px] font-semibold tracking-tight', light ? 'text-white' : 'text-navy')}>ImpactBridge</span>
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
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              isActive ? 'bg-white/10 text-white' : 'text-navy-200 hover:bg-white/5 hover:text-white',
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
    <div className="mt-auto rounded-xl bg-white/5 p-3 text-xs text-navy-200">
      <p className="flex items-center gap-1.5 font-semibold text-amber-200"><FlaskConical className="h-3.5 w-3.5" /> Przykładowy projekt</p>
      <p className="mt-1 leading-relaxed">Oglądasz przykładowe dane. Twoje konto pozostaje bez zmian.</p>
      <button onClick={exitSample} className="mt-2 font-medium text-white underline">Wróć do swojego konta</button>
    </div>
  )
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const { toasts } = useStore()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])

  return (
    <div className="min-h-screen bg-canvas">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-8 bg-navy px-4 py-6 lg:flex">
        <div className="px-2"><Logo light /></div>
        <NavItems />
        <SidebarFooter />
      </aside>

      {/* Top bar mobile */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-navy-100 bg-canvas/95 px-4 backdrop-blur lg:hidden">
        <Logo />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-navy hover:bg-navy-50" aria-label="Otwórz menu"><Menu className="h-5 w-5" /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-navy/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col gap-8 bg-navy px-4 py-5">
            <div className="flex items-center justify-between px-2">
              <Logo light />
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-navy-200 hover:bg-white/10" aria-label="Zamknij menu"><X className="h-5 w-5" /></button>
            </div>
            <NavItems onNavigate={() => setOpen(false)} />
            <SidebarFooter />
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 md:py-8 lg:px-10">{children}</div>
      </main>

      {/* Toasty */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto flex max-w-sm items-start gap-2 rounded-xl border border-navy-100 bg-white px-4 py-3 text-sm text-navy shadow-pop">
            {t.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-teal-600" /> : t.tone === 'warn' ? <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-600" /> : <Info className="mt-0.5 h-4 w-4 text-navy-400" />}
            {t.text}
          </div>
        ))}
      </div>
    </div>
  )
}
