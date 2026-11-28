import { Navigate, Route, Routes } from 'react-router-dom'
import { useNetwork } from '@/store/NetworkStore'
import { ErrorNote, Loading } from '@/components/network'
import NetworkStart from './Start'
import NetworkDashboard from './Dashboard'
import { FindPartners, MyRequests, NgoCommunity, SupportOpportunities } from './Discover'
import { ConnectionsPage, MessagesPage, NetworkProfilePage, OrgProfilePage } from './Pages'

/** Trasy modułu Network (/siec/*). Bez wybranego konta każda trasa prowadzi do ekranu wyboru / rejestracji. */
export default function NetworkRoutes() {
  const { loading, active, error, reload } = useNetwork()
  if (loading) return <Loading />
  if (!active) return error ? <ErrorNote text={error} retry={reload} /> : <NetworkStart />
  const ngo = active.kind === 'ngo'
  return (
    <Routes>
      <Route index element={<NetworkDashboard />} />
      <Route path="start" element={<NetworkStart />} />
      <Route path="partnerzy" element={<FindPartners />} />
      {ngo && <Route path="spolecznosc" element={<NgoCommunity />} />}
      {ngo && <Route path="ogloszenia" element={<MyRequests />} />}
      {!ngo && <Route path="mozliwosci" element={<SupportOpportunities />} />}
      <Route path="zaproszenia" element={<ConnectionsPage />} />
      <Route path="wiadomosci" element={<MessagesPage />} />
      <Route path="wiadomosci/:id" element={<MessagesPage />} />
      <Route path="organizacja/:id" element={<OrgProfilePage />} />
      <Route path="profil" element={<NetworkProfilePage />} />
      <Route path="*" element={<Navigate to="/siec" replace />} />
    </Routes>
  )
}
