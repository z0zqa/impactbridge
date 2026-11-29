import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppStoreProvider, useStore } from '@/store/AppStore'
import { AppLayout } from '@/components/layout/AppLayout'
import Welcome from '@/pages/Welcome'
import Dashboard from '@/pages/Dashboard'
import Profile from '@/pages/Profile'
import Discover from '@/pages/Discover'
import OpportunityDetail from '@/pages/OpportunityDetail'
import Workspace from '@/pages/Workspace'
import Review from '@/pages/Review'
import Applications from '@/pages/Applications'
import KnowledgeBase from '@/pages/KnowledgeBase'
import LiveSearch from '@/pages/LiveSearch'
import Funders from '@/pages/Funders'
import LiveGrantDetail from '@/pages/LiveGrantDetail'
import GrantAssistant from '@/pages/GrantAssistant'
import Settings from '@/pages/Settings'
import ContentBasePage from '@/pages/ContentBasePage'
import AdminDiagnostics from '@/pages/AdminDiagnostics'
import NetworkRoutes from '@/pages/network/NetworkRoutes'
import DemoLauncher from '@/pages/DemoLauncher'
import { NetworkProvider } from '@/store/NetworkStore'

function Routed() {
  const { state, workspace } = useStore()
  const loc = useLocation()
  // panel administratora – osobna, chroniona strona (bez nawigacji użytkownika)
  if (loc.pathname.startsWith('/admin')) return <AdminDiagnostics />
  // stary adres scenariusza (Zielony Zakątek) prowadzi do obecnego demo
  if (loc.pathname === '/demo/srebrny-krok' || loc.pathname === '/demo/zielony-zakatek') return <DemoLauncher />
  // moduł Network działa niezależnie od profilu grantowego (firmy nie potrzebują profilu NGO)
  if (loc.pathname.startsWith('/siec')) return <AppLayout><Routes><Route path="/siec/*" element={<NetworkRoutes />} /></Routes></AppLayout>
  if (!state.started) return <Welcome />
  return (
    <AppLayout>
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
    </AppLayout>
  )
}

export default function App() {
  return (
    <AppStoreProvider>
      <NetworkProvider>
        <HashRouter>
          <Routed />
        </HashRouter>
      </NetworkProvider>
    </AppStoreProvider>
  )
}
