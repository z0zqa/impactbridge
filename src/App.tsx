import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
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
import Assistant from '@/pages/Assistant'
import KnowledgeBase from './pages/KnowledgeBase'
import LiveSearch from './pages/LiveSearch'
import LiveGrantDetail from './pages/LiveGrantDetail'
import Copilot from './pages/Copilot'
import Settings from '@/pages/Settings'
import ContentBasePage from '@/pages/ContentBasePage'

function Routed() {
  const { state } = useStore()
  // Pierwsze wejście: ekran powitalny (scenariusz demo lub pusty profil).
  if (!state.started) return <Welcome />
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/profil" element={<Profile />} />
        <Route path="/finansowanie" element={<Discover />} />
        <Route path="/finansowanie/:id" element={<OpportunityDetail />} />
        <Route path="/wnioski" element={<Applications />} />
        <Route path="/wnioski/:id" element={<Workspace />} />
        <Route path="/wnioski/:id/ocena" element={<Review />} />
        <Route path="/asystent" element={<Assistant />} />
        <Route path="/baza" element={<ContentBasePage />} />
        <Route path="/granty" element={<LiveSearch />} />
        <Route path="/granty/:id" element={<LiveGrantDetail />} />
        <Route path="/copilot" element={<Copilot />} />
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
      <HashRouter>
        <Routed />
      </HashRouter>
    </AppStoreProvider>
  )
}
