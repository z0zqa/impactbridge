import { tr } from '@/lib/edition'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Logo } from '@/components/layout/AppLayout'
import { useStore } from '@/store/AppStore'
import { useNetwork } from '@/store/NetworkStore'

/**
 * Stałe wejście do scenariusza demonstracyjnego „Srebrny Krok” (#/demo/srebrny-krok; stary adres #/demo/zielony-zakatek też działa):
 * świeży przykładowy projekt (osobny magazyn – konto użytkownika bez zmian) i świeży świat demo w Network.
 */
export default function DemoLauncher() {
  const { loadDemo } = useStore()
  const { startDemo } = useNetwork()
  const nav = useNavigate()
  const once = useRef(false)
  useEffect(() => {
    if (once.current) return
    once.current = true
    loadDemo('senior')
    startDemo('ngo', true, 'senior').catch(() => { /* moduł Network niedostępny – moduł grantowy działa dalej */ }).finally(() => nav('/', { replace: true }))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-navy-500" role="status">
      <Logo className="h-14" />
      <p>{tr('Uruchamiamy scenariusz demonstracyjny „Srebrny Krok”…', 'Starting the “Srebrny Krok” demo scenario…')}</p>
    </div>
  )
}
