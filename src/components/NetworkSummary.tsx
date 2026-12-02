import { tr } from '@/lib/edition'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Handshake } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { useNetwork } from '@/store/NetworkStore'
import { net } from '@/lib/network/api'
import type { Dashboard } from '@/lib/network/types'
import { supportLabel } from '@/lib/network/vocab'

/** Partnerzy biznesowi i aktywność partnerstw z modułu Network – na dashboardzie grantowym (gdy organizacja ma konto w Network). */
export function NetworkSummary() {
  const { active } = useNetwork()
  const [d, setD] = useState<Dashboard | null>(null)
  useEffect(() => { if (active?.kind === 'ngo') net.dashboard().then(setD).catch(() => setD(null)) }, [active?.id, active?.kind])
  if (active?.kind !== 'ngo' || !d) return null
  const biz = d.recommended.business.slice(0, 2)
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-semibold text-navy"><Handshake className="h-5 w-5 text-teal-600" />{tr(' Partnerzy w ImpactBridge Network ', ' Partners in ImpactBridge Network ')}{active.isDemo && <Badge tone="amber">{tr('demo – fikcyjne', 'demo – fictional')}</Badge>}</p>
        <Link to="/siec" className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline">{tr('Otwórz Network ', 'Open Network ')}<ArrowRight className="h-4 w-4" /></Link>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div className="ib-well p-4"><p className="text-xs text-navy-500">{tr('Prośby o wsparcie', 'Support requests')}</p><p className="ib-num mt-1 text-[2rem] font-light leading-none text-navy">{d.listings.length}</p></div>
        <div className="ib-well p-4"><p className="text-xs text-navy-500">{tr('Zaproszenia w toku', 'Invitations in progress')}</p><p className="ib-num mt-1 text-[2rem] font-light leading-none text-navy">{d.incoming.length + d.outgoing.length}</p></div>
        <div className="ib-well p-4"><p className="text-xs text-navy-500">{tr('Partnerstwa', 'Partnerships')}</p><p className="ib-num mt-1 text-[2rem] font-light leading-none text-navy">{d.partners.length}</p></div>
      </div>
      {biz.length > 0 && (
        <ul className="mt-3 divide-y divide-navy-100/70">
          {biz.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
              <Link to={`/siec/organizacja/${b.id}`} className="font-medium text-navy hover:text-teal-700">{b.profile.name}</Link>
              <span className="text-navy-500">{tr('oferuje', 'offers')}: {(b.fit?.support ?? []).map((x) => supportLabel[x].toLowerCase()).join(', ') || '—'}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
