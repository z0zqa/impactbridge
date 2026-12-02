import { lazy, Suspense, type ComponentType } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppStoreProvider, useStore } from '@/store/AppStore'
import { AppLayout } from '@/components/layout/AppLayout'
import Welcome from '@/pages/Welcome'
import Dashboard from '@/pages/Dashboard'
import { NetworkProvider } from '@/store/NetworkStore'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { RegionGate } from '@/components/RegionPicker'
import { regionChosen, tr } from '@/lib/edition'

/**
 * Ekrany ładowane dopiero przy pierwszym wejściu (mniejszy pierwszy plik JS). Po nowym wdrożeniu stary plik ekranu
 * może już nie istnieć na serwerze – wtedy jednorazowo przeładowujemy stronę, żeby pobrać aktualną wersję.
 */
function lazyPage<T extends ComponentType<object>>(load: () => Promise<{ default: T }>) {
  return lazy(() => load().then((m) => { try { sessionStorage.removeItem('ib_chunk_reload') } catch { /* brak dostępu */ } return m }).catch((e) => {
    let reloaded = false
    try { reloaded = sessionStorage.getItem('ib_chunk_reload') === '1'; sessionStorage.setItem('ib_chunk_reload', '1') } catch { /* brak dostępu */ }
    if (!reloaded) { location.reload(); return new Promise<{ default: T }>(() => {}) }
    throw e
  }))
}
const Profile = lazyPage(() => import('@/pages/Profile'))
const Discover = lazyPage(() => import('@/pages/Discover'))
const OpportunityDetail = lazyPage(() => import('@/pages/OpportunityDetail'))
const Workspace = lazyPage(() => import('@/pages/Workspace'))
const Review = lazyPage(() => import('@/pages/Review'))
const Applications = lazyPage(() => import('@/pages/Applications'))
const KnowledgeBase = lazyPage(() => import('@/pages/KnowledgeBase'))
const LiveSearch = lazyPage(() => import('@/pages/LiveSearch'))
const Funders = lazyPage(() => import('@/pages/Funders'))
const LiveGrantDetail = lazyPage(() => import('@/pages/LiveGrantDetail'))
const GrantAssistant = lazyPage(() => import('@/pages/GrantAssistant'))
const Settings = lazyPage(() => import('@/pages/Settings'))
const ContentBasePage = lazyPage(() => import('@/pages/ContentBasePage'))
const AdminDiagnostics = lazyPage(() => import('@/pages/AdminDiagnostics'))
const NetworkRoutes = lazyPage(() => import('@/pages/network/NetworkRoutes'))
const DemoLauncher = lazyPage(() => import('@/pages/DemoLauncher'))

const PageFallback = () => <div className="space-y-4 pt-2" aria-busy="true" aria-label={tr('Wczytywanie', 'Loading')}><div className="skeleton h-12 w-2/3 rounded-2xl" /><div className="skeleton h-64 rounded-[1.75rem]" /></div>

function Routed() {
  const { state, workspace } = useStore()
  const loc = useLocation()
  // panel administratora – osobna, chroniona strona (bez nawigacji użytkownika)
  if (loc.pathname.startsWith('/admin')) return <Suspense fallback={null}><AdminDiagnostics /></Suspense>
  // stary adres scenariusza (Zielony Zakątek) prowadzi do obecnego demo
  if (loc.pathname === '/demo/srebrny-krok' || loc.pathname === '/demo/zielony-zakatek') return <Suspense fallback={null}><DemoLauncher /></Suspense>
  // moduł Network działa niezależnie od profilu grantowego (firmy nie potrzebują profilu NGO)
  if (loc.pathname.startsWith('/siec')) return <AppLayout><ErrorBoundary resetKey={loc.pathname}><Routes><Route path="/siec/*" element={<Suspense fallback={<PageFallback />}><NetworkRoutes /></Suspense>} /></Routes></ErrorBoundary></AppLayout>
  // pierwsza wizyta: pytamy, skąd jest organizacja (kraj UE → źródła finansowania i język); dotychczasowi użytkownicy zostają w edycji polskiej
  if (!state.started && !regionChosen()) return <RegionGate />
  if (!state.started) return <Welcome />
  return (
    <AppLayout>
      <ErrorBoundary resetKey={loc.pathname}>
      <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/profil" element={<Profile />} />
        <Route path="/finansowanie" element={<LiveSearch />} />
        <Route path="/grantodawcy" element={<Funders />} />
        <Route path="/finansowanie/:id" element={<OpportunityDetail />} />
        <Route path="/granty" element={<Navigate to="/finansowanie" replace />} />
        <Route path="/granty/:id" element={<LiveGrantDetail />} />
        {workspace === 'sample' && <Route path="/przyklady/nabory" element={<Discover />} />}
        <Route path="/wnioski" element={<Applications />} />
        <Route path="/wnioski/:id" element={<Workspace />} />
        <Route path="/wnioski/:id/ocena" element={<Review />} />
        <Route path="/asystent" element={<GrantAssistant />} />
        <Route path="/copilot" element={<Navigate to="/asystent" replace />} />
        <Route path="/baza" element={<ContentBasePage />} />
        <Route path="/wiedza" element={<KnowledgeBase />} />
        <Route path="/ustawienia" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
      </ErrorBoundary>
    </AppLayout>
  )
}

export default function App() {
  return (
    <AppStoreProvider>
      <NetworkProvider>
        <HashRouter>
          <ErrorBoundary>
            <Routed />
          </ErrorBoundary>
        </HashRouter>
      </NetworkProvider>
    </AppStoreProvider>
  )
}
