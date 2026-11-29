import { BridgeArt } from '@/components/BridgeArt'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Briefcase, Check, FileSearch, Handshake, HeartHandshake, Inbox, MessageSquare, Plus, Send, X } from 'lucide-react'
import { Badge, Button, Card, EmptyState } from '@/components/ui'
import { ErrorNote, ListingEditor, Loading, OrgCardView, Tags, fmtTime, place, supportOf, themesOf } from '@/components/network'
import { useStore } from '@/store/AppStore'
import { RainGardenArt } from '@/components/ProjectCard'
import { useNetwork } from '@/store/NetworkStore'
import { net } from '@/lib/network/api'
import type { Connection, Dashboard as Dash } from '@/lib/network/types'
import { connectionLabel, statusLabel, supportLabel, themeLabel } from '@/lib/network/vocab'

/** Wiersz zaproszenia: przychodzące można przyjąć lub odrzucić, wysłane pokazują status. */
export function ConnectionRow({ c, onChanged }: { c: Connection; onChanged: () => void }) {
  const { notify } = useStore()
  const nav = useNavigate()
  const [busy, setBusy] = useState<'accept' | 'decline' | null>(null)
  async function respond(action: 'accept' | 'decline') {
    setBusy(action)
    try { await net.respond(c.id, action); notify(action === 'accept' ? `Przyjęto zaproszenie od: ${c.other.name}. Możecie teraz pisać wiadomości.` : 'Odrzucono zaproszenie.'); onChanged() } catch (e) { notify((e as Error).message, 'warn') } finally { setBusy(null) }
  }
  const tone = c.status === 'accepted' ? 'teal' : c.status === 'declined' ? 'neutral' : 'sand'
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-2">
        <Link to={`/siec/organizacja/${c.other.id}`} className="font-medium text-navy hover:text-teal-700">{c.other.name}</Link>
        <Badge tone={tone}>{connectionLabel[c.status]}</Badge>
        <span className="ml-auto text-xs text-navy-400">{fmtTime(c.createdAt)}</span>
      </div>
      {c.listing && <p className="mt-0.5 text-xs text-navy-500">Dotyczy: {c.listing.title}</p>}
      <p className="mt-1 text-sm text-navy-600">„{c.message}”</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {c.direction === 'in' && c.status === 'pending' && <>
          <Button size="sm" onClick={() => respond('accept')} loading={busy === 'accept'}><Check className="h-4 w-4" /> Przyjmij</Button>
          <Button size="sm" variant="outline" onClick={() => respond('decline')} loading={busy === 'decline'}><X className="h-4 w-4" /> Odrzuć</Button>
        </>}
        {c.status === 'accepted' && <Button size="sm" variant="soft" onClick={() => nav(`/siec/wiadomosci/${c.other.id}`)}><MessageSquare className="h-4 w-4" /> Wiadomości</Button>}
      </div>
    </li>
  )
}

function Section({ title, icon, action, children }: { title: string; icon: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-2 flex items-center justify-between gap-2"><p className="flex items-center gap-2 font-semibold text-navy">{icon}{title}</p>{action}</div>
      {children}
    </Card>
  )
}

/** Przewodnik po scenariuszu demo – sześć kroków ścieżki i szybkie przełączanie ról. */
function ScenarioGuide({ role, demoCase }: { role: 'ngo' | 'business'; demoCase: 'rower' | 'zakatek' }) {
  const { demoAccounts, switchTo } = useNetwork()
  const nav = useNavigate()
  const other = demoAccounts.find((a) => a.kind !== role && (a.profile.demoCase ?? 'rower') === demoCase)
  const steps: [string, 'ngo' | 'business', string][] = demoCase === 'zakatek' ? [
    ['Fundacja publikuje prośbę „Pomóż nam stworzyć osiedlowy ogród deszczowy!” (już opublikowana – w „Moje prośby”).', 'ngo', '/siec/ogloszenia'],
    ['EcoGarden Solutions otwiera projekt fundacji: „Odkrywaj NGO” → „Prośby o wsparcie”.', 'business', '/siec/partnerzy?tab=ogloszenia'],
    ['EcoGarden wysyła zaproszenie do współpracy (tekst jest przygotowany – wystarczy wysłać).', 'business', '/siec/partnerzy?tab=ogloszenia'],
    ['Fundacja przyjmuje zaproszenie w „Zaproszenia”.', 'ngo', '/siec/zaproszenia'],
    ['EcoGarden pisze pierwszą wiadomość, fundacja odpowiada (teksty przygotowane).', role, '/siec/wiadomosci'],
    ['Partnerstwo widać na obu pulpitach.', role, '/siec'],
  ] : [
    ['Organizacja publikuje prośbę o wsparcie (już opublikowana – możesz ją edytować w „Moje prośby”).', 'ngo', '/siec/ogloszenia'],
    ['Firma znajduje organizację i jej projekt w „Odkrywaj NGO”.', 'business', '/siec/partnerzy'],
    ['Firma wysyła zaproszenie do współpracy z krótką wiadomością.', 'business', '/siec/partnerzy'],
    ['Organizacja przyjmuje zaproszenie w „Zaproszenia”.', 'ngo', '/siec/zaproszenia'],
    ['Obie strony piszą wiadomości.', role, '/siec/wiadomosci'],
    ['Partnerstwo widać na obu pulpitach.', role, '/siec'],
  ]
  return (
    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
      <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-navy">Scenariusz demonstracyjny – krok po kroku</p></div>
      <ol className="mt-3 grid gap-2 text-sm md:grid-cols-2">
        {steps.map(([t, who, to], i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface text-xs font-semibold text-navy">{i + 1}</span>
            <span className="text-navy-600">{t} {who === role ? <button className="font-medium text-teal-700 underline-offset-2 hover:underline" onClick={() => nav(to)}>Przejdź</button> : <span className="text-xs text-navy-400">(rola: {who === 'ngo' ? 'organizacja' : 'firma'})</span>}</span>
          </li>
        ))}
      </ol>
      {other && <Button size="sm" variant="outline" className="mt-3 h-auto min-h-8 whitespace-normal py-1.5 text-left" onClick={() => { switchTo(other.id); nav('/siec') }}>{other.kind === 'ngo' ? <HeartHandshake className="h-4 w-4" /> : <Briefcase className="h-4 w-4" />} Przełącz na: {other.profile.name}</Button>}
    </div>
  )
}

export default function NetworkDashboard() {
  const { active, inDemo, refreshUnread } = useNetwork()
  const nav = useNavigate()
  const [d, setD] = useState<Dash | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [editor, setEditor] = useState(false)
  const load = useCallback(() => { net.dashboard().then((x) => { setD(x); setErr(null) }).catch((e) => setErr(e.message)); refreshUnread() }, [refreshUnread])
  useEffect(() => { load() }, [load, active?.id])
  if (!active) return null
  if (err) return <ErrorNote text={err} retry={load} />
  if (!d) return <Loading />
  const p = d.account.profile
  const ngo = active.kind === 'ngo'
  const myListings = d.listings.filter((l) => !['fulfilled', 'closed'].includes(l.status))

  const hero = ngo ? (
    <div className="ib-card relative mb-6 overflow-hidden rounded-[2rem] p-7">
      {active.profile.demoCase === 'zakatek' && <div className="ib-well pointer-events-none absolute bottom-2 right-2 top-2 hidden w-[18rem] items-center p-4 xl:flex"><RainGardenArt className="w-full rounded-[1.25rem]" /></div>}
      <div className="flex flex-wrap items-center gap-2"><Badge tone="teal" icon={<HeartHandshake className="h-3 w-3" />}>Pulpit organizacji</Badge></div>
      <h1 className="mt-3 text-[clamp(2rem,1.5rem+1.8vw,2.75rem)] font-normal leading-[1.1] text-navy xl:max-w-[calc(100%-20rem)]">{p.name}</h1>
      <p className="mt-2 max-w-3xl text-sm text-navy-600 xl:max-w-[calc(100%-20rem)]">{p.description}</p>
      <div className="mt-3 flex flex-wrap gap-1.5"><Tags ids={themesOf('ngo', p)} labels={themeLabel} /></div>
      {active.profile.demoCase === 'zakatek' && (
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span className="text-navy-600">Bieżący projekt: <b className="text-navy">Zielony Zakątek – osiedlowy ogród deszczowy</b></span>
          <span className="text-navy-600">Potrzebne finansowanie: <b className="tabular-nums text-navy">15 000 zł</b> <span className="text-xs text-navy-400">(kwota ilustracyjna)</span></span>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => setEditor(true)}><Plus className="h-4 w-4" /> Nowa prośba o wsparcie</Button>
        <Button variant="outline" onClick={() => nav('/siec/partnerzy')}>Znajdź partnerów</Button>
      </div>
    </div>
  ) : (
    <div className="ib-ink ib-stack relative mb-6 overflow-hidden rounded-[2rem] p-7 text-white">
      <BridgeArt variant="line" tone="white" reflection={false} className="absolute -right-10 -top-6 w-[26rem] opacity-30" />
      <div className="flex flex-wrap items-center gap-2"><span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium"><Briefcase className="h-3 w-3" /> Pulpit firmy</span></div>
      <h1 className="mt-3 text-[clamp(2rem,1.5rem+1.8vw,2.75rem)] font-normal leading-[1.1]">{p.name}</h1>
      <p className="mt-1 max-w-3xl text-sm text-navy-200">{p.description}</p>
      <dl className="mt-4 grid max-w-xl grid-cols-3 gap-3 text-center">
        {[[myListings.length, 'aktywne oferty'], [d.partners.length, 'partnerstwa'], [d.incoming.length + d.outgoing.length, 'zaproszenia w toku']].map(([n, l]) => (
          <div key={l as string} className="rounded-[1.25rem] bg-white/[0.08] px-2 py-3"><dt className="text-xs text-navy-200">{l}</dt><dd className="ib-num text-[2rem] font-light">{n}</dd></div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => nav('/siec/partnerzy')} className="!bg-white !text-[#0A1F44]">Odkrywaj organizacje</Button>
        <Button variant="outline" onClick={() => setEditor(true)} className="border-white/20 bg-white/10 text-white hover:bg-white/20"><Plus className="h-4 w-4" /> Nowa oferta wsparcia</Button>
      </div>
    </div>
  )

  return (
    <div>
      {hero}
      {inDemo && <ScenarioGuide role={active.kind} demoCase={active.profile.demoCase ?? 'rower'} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Zaproszenia do Ciebie" icon={<Inbox className="h-4 w-4 text-teal-600" />} action={<Link to="/siec/zaproszenia" className="text-sm text-teal-700 hover:underline">Wszystkie</Link>}>
          {d.incoming.length ? <ul className="divide-y divide-navy-100">{d.incoming.map((c) => <ConnectionRow key={c.id} c={c} onChanged={load} />)}</ul> : <p className="py-2 text-sm text-navy-500">Brak nowych zaproszeń.</p>}
          {d.outgoing.length > 0 && <p className="mt-2 flex items-center gap-1.5 text-xs text-navy-500"><Send className="h-3.5 w-3.5" /> Wysłane, czekają na odpowiedź: {d.outgoing.map((c) => c.other.name).join(', ')}</p>}
        </Section>
        <Section title="Partnerstwa" icon={<Handshake className="h-4 w-4 text-teal-600" />}>
          {d.partners.length ? (
            <ul className="divide-y divide-navy-100">{d.partners.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-2 py-2.5">
                <Link to={`/siec/organizacja/${c.other.id}`} className="font-medium text-navy hover:text-teal-700">{c.other.name}</Link>
                <span className="text-xs text-navy-400">od {fmtTime(c.respondedAt ?? c.createdAt)}</span>
                <Button size="sm" variant="soft" className="ml-auto" onClick={() => nav(`/siec/wiadomosci/${c.other.id}`)}><MessageSquare className="h-4 w-4" /> Wiadomości</Button>
              </li>
            ))}</ul>
          ) : <p className="py-2 text-sm text-navy-500">Jeszcze nie macie partnerów. Zaproszenie możesz wysłać z karty organizacji.</p>}
          {d.unread > 0 && <p className="mt-2 text-sm"><Link to="/siec/wiadomosci" className="font-medium text-teal-700 hover:underline">Nieprzeczytane wiadomości: {d.unread}</Link></p>}
        </Section>
        <Section title={ngo ? 'Twoje prośby o wsparcie' : 'Twoje oferty wsparcia'} icon={<FileSearch className="h-4 w-4 text-teal-600" />} action={<Link to={ngo ? '/siec/ogloszenia' : '/siec/mozliwosci?tab=moje'} className="text-sm text-teal-700 hover:underline">Zarządzaj</Link>}>
          {d.listings.length ? (
            <ul className="divide-y divide-navy-100">{d.listings.slice(0, 4).map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-2 py-2.5"><span className="flex-1 text-sm font-medium text-navy">{l.title}</span><Badge tone={['open', 'available'].includes(l.status) ? 'teal' : l.status === 'discussion' ? 'sand' : 'neutral'}>{statusLabel[l.status]}</Badge></li>
            ))}</ul>
          ) : <EmptyState icon={<Plus className="h-5 w-5" />} title={ngo ? 'Brak prośb o wsparcie' : 'Brak ofert'} text={ngo ? 'Opisz, czego potrzebujecie – firmy i organizacje zobaczą to w wyszukiwaniu.' : 'Pokaż, jak możecie pomóc – organizacje zobaczą ofertę w wyszukiwaniu.'} action={<Button size="sm" onClick={() => setEditor(true)}>Dodaj</Button>} />}
        </Section>
        <Section title="Profil" icon={ngo ? <HeartHandshake className="h-4 w-4 text-teal-600" /> : <Briefcase className="h-4 w-4 text-teal-600" />} action={<Link to="/siec/profil" className="text-sm text-teal-700 hover:underline">Edytuj</Link>}>
          <p className="text-sm text-navy-600">{place(p) || 'Uzupełnij miejsce działania, żeby łatwiej było Was znaleźć.'}</p>
          <div className="mt-2"><Tags ids={supportOf(active.kind, p)} labels={supportLabel} tone="mint" /></div>
          {ngo && <Link to="/" className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline">Finansowanie grantowe – moduł ImpactBridge <ArrowRight className="h-4 w-4" /></Link>}
        </Section>
      </div>

      {ngo && d.recommended.business.length > 0 && (
        <section className="mt-8"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold text-navy">Firmy, które mogą pomóc</h2><Link to="/siec/partnerzy" className="text-sm text-teal-700 hover:underline">Zobacz wszystkie</Link></div>
          <div className="grid gap-4 md:grid-cols-3">{d.recommended.business.map((o) => <OrgCardView key={o.id} org={o} onChanged={load} />)}</div></section>
      )}
      {d.recommended.ngo.length > 0 && (
        <section className="mt-8"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold text-navy">{ngo ? 'Organizacje do współpracy' : 'Organizacje, którym możesz pomóc'}</h2><Link to={ngo ? '/siec/spolecznosc' : '/siec/partnerzy'} className="text-sm text-teal-700 hover:underline">Zobacz wszystkie</Link></div>
          <div className="grid gap-4 md:grid-cols-3">{d.recommended.ngo.map((o) => <OrgCardView key={o.id} org={o} onChanged={load} />)}</div></section>
      )}
      <p className="mt-6 text-xs text-navy-400">Polecenia to proste porównanie wspólnych obszarów, rodzajów wsparcia i regionu – każda karta pokazuje, co jest wspólne.</p>
      <ListingEditor open={editor} onClose={() => setEditor(false)} kind={active.kind} onSaved={load} />
    </div>
  )
}
