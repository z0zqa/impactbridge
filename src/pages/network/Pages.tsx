import { tr } from '@/lib/edition'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Globe, Inbox, Mail, MapPin, MessageSquare, RefreshCw, Send, User } from 'lucide-react'
import { Badge, Button, Card, EmptyState, PageHeader, Textarea } from '@/components/ui'
import { ConnectAction, DEMO_TEXTS, DemoBadge, ErrorNote, KindBadge, ListingCardView, Loading, Tags, fmtTime, place, supportOf, themesOf } from '@/components/network'
import { useStore } from '@/store/AppStore'
import { useNetwork } from '@/store/NetworkStore'
import { net } from '@/lib/network/api'
import type { BusinessProfile, Connection, Conversation, Listing, Message, NgoProfile, OrgCard, Brief } from '@/lib/network/types'
import { coopLabel, supportLabel, themeLabel } from '@/lib/network/vocab'
import { cn } from '@/lib/format'
import { ConnectionRow } from './Dashboard'
import { ProfileForm } from './ProfileForm'

/** Profil innej organizacji lub firmy: opis, obszary, wsparcie, ogłoszenia i działanie współpracy. */
export function OrgProfilePage() {
  const { id = '' } = useParams()
  const { active } = useNetwork()
  const nav = useNavigate()
  const [o, setO] = useState<(OrgCard & { listings: Listing[] }) | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const load = useCallback(() => { net.org(id).then((x) => { setO(x); setErr(null) }).catch((e) => setErr(e.message)) }, [id])
  useEffect(() => { load() }, [load, active?.id])
  if (err) return <ErrorNote text={err} />
  if (!o) return <Loading />
  const p = o.profile, mine = o.id === active?.id
  const n = p as NgoProfile, b = p as BusinessProfile
  return (
    <div>
      <button onClick={() => nav(-1)} className="mb-4 inline-flex items-center gap-1 text-sm text-navy-500 hover:text-navy"><ArrowLeft className="h-4 w-4" />{tr(' Wróć', ' Back')}</button>
      <Card className={cn('p-6', o.kind === 'business' && 'border-navy-200')}>
        <div className="flex flex-wrap items-center gap-2"><KindBadge kind={o.kind} /><DemoBadge show={o.isDemo} />{o.connection?.status === 'accepted' && <Badge tone="teal">Partner</Badge>}</div>
        <h1 className="mt-2 text-display font-semibold text-navy">{p.name}</h1>
        <p className="text-sm text-navy-500">{o.kind === 'ngo' ? n.legalForm : b.industry}</p>
        <p className="mt-3 max-w-3xl text-[0.9375rem] text-navy-700">{p.description}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-navy-500">
          <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{place(p) || tr('Miejsce nie podane', 'Location not given')}</span>
          {p.website && <a href={p.website} target="_blank" rel="noreferrer noopener" className="flex items-center gap-1.5 text-teal-700 hover:underline"><Globe className="h-4 w-4" />{p.website.replace(/^https?:\/\//, '')}</a>}
          {p.contactName && <span className="flex items-center gap-1.5"><User className="h-4 w-4" />{p.contactName}</span>}
          {p.contactEmail && <a href={`mailto:${p.contactEmail}`} className="flex items-center gap-1.5 text-teal-700 hover:underline"><Mail className="h-4 w-4" />{p.contactEmail}</a>}
        </div>
        {!mine && <div className="mt-4"><ConnectAction org={o} onDone={load} size="md" /></div>}
        {!mine && !o.connection && <p className="mt-2 text-xs text-navy-500">{tr('E-mail kontaktowy i wiadomości są dostępne po przyjęciu zaproszenia.', 'Contact e-mail and messages are available after the invitation is accepted.')}</p>}
      </Card>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {o.kind === 'ngo' && n.mission && <Card className="p-5"><p className="font-semibold text-navy">{tr('Misja', 'Mission')}</p><p className="mt-1 text-sm text-navy-600">{n.mission}</p></Card>}
        {o.kind === 'ngo' && n.projects && <Card className="p-5"><p className="font-semibold text-navy">{tr('Bieżące projekty', 'Current projects')}</p><p className="mt-1 whitespace-pre-line text-sm text-navy-600">{n.projects}</p></Card>}
        {o.kind === 'business' && b.csrNote && <Card className="p-5"><p className="font-semibold text-navy">{tr('Zaangażowanie CSR / ESG', 'CSR / ESG engagement')}</p><p className="mt-1 text-sm text-navy-600">{b.csrNote}</p></Card>}
        <Card className="p-5 space-y-3">
          <div><p className="text-sm font-semibold text-navy">{o.kind === 'ngo' ? tr('Obszary tematyczne', 'Thematic areas') : tr('Obszary CSR / ESG', 'CSR / ESG areas')}</p><div className="mt-1.5"><Tags ids={themesOf(o.kind, p)} labels={themeLabel} /></div></div>
          <div><p className="text-sm font-semibold text-navy">{o.kind === 'ngo' ? tr('Potrzebne wsparcie', 'Support needed') : tr('Oferowane wsparcie', 'Support offered')}</p><div className="mt-1.5"><Tags ids={supportOf(o.kind, p)} labels={supportLabel} tone="mint" /></div>{o.kind === 'ngo' && n.supportNote && <p className="mt-1.5 text-sm text-navy-600">{n.supportNote}</p>}</div>
          {o.kind === 'ngo' && n.cooperation?.length > 0 && <div><p className="text-sm font-semibold text-navy">{tr('Współpraca z organizacjami', 'Cooperation with organisations')}</p><div className="mt-1.5"><Tags ids={n.cooperation} labels={coopLabel} tone="sand" /></div></div>}
        </Card>
      </div>
      <h2 className="mb-3 mt-8 text-lg font-semibold text-navy">{o.kind === 'ngo' ? tr('Prośby o wsparcie', 'Support requests') : tr('Oferty wsparcia', 'Support offers')}</h2>
      {o.listings.length ? <div className="grid gap-4 md:grid-cols-2">{o.listings.map((l) => <ListingCardView key={l.id} l={{ ...l, owner: o }} mine={mine} onChanged={load} />)}</div> : <p className="text-sm text-navy-500">{tr('Brak aktywnych ogłoszeń.', 'No active listings.')}</p>}
    </div>
  )
}

/** Zaproszenia: otrzymane (przyjmij / odrzuć), wysłane i ich statusy. */
export function ConnectionsPage() {
  const { active } = useNetwork()
  const [d, setD] = useState<{ incoming: Connection[]; outgoing: Connection[] } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const load = useCallback(() => { net.connections().then((x) => { setD(x); setErr(null) }).catch((e) => setErr(e.message)) }, [])
  useEffect(() => { load() }, [load, active?.id])
  return (
    <div>
      <PageHeader title={active?.kind === 'business' ? tr('Prośby o partnerstwo', 'Partnership requests') : tr('Zaproszenia do współpracy', 'Invitations to cooperate')} description={tr('Zaproszenia mają trzy statusy: oczekuje, zaakceptowane, odrzucone. Po akceptacji możecie pisać wiadomości.', 'Invitations have three statuses: pending, accepted, declined. After acceptance you can exchange messages.')} />
      {err ? <ErrorNote text={err} retry={load} /> : !d ? <Loading /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="p-5"><p className="font-semibold text-navy">{tr('Otrzymane', 'Received')}</p>{d.incoming.length ? <ul className="divide-y divide-navy-100">{d.incoming.map((c) => <ConnectionRow key={c.id} c={c} onChanged={load} />)}</ul> : <p className="py-3 text-sm text-navy-500">{tr('Nikt jeszcze nie wysłał Wam zaproszenia.', 'Nobody has sent you an invitation yet.')}</p>}</Card>
          <Card className="p-5"><p className="font-semibold text-navy">{tr('Wysłane', 'Sent')}</p>{d.outgoing.length ? <ul className="divide-y divide-navy-100">{d.outgoing.map((c) => <ConnectionRow key={c.id} c={c} onChanged={load} />)}</ul> : <p className="py-3 text-sm text-navy-500">{tr('Nie wysłaliście jeszcze zaproszeń. Zrobisz to z karty organizacji lub ogłoszenia.', 'You haven’t sent any invitations yet. You can do it from an organisation’s or listing’s card.')}</p>}</Card>
        </div>
      )}
    </div>
  )
}

/** Wiadomości: lista rozmów + wątek. Odświeżanie co 8 s (bez połączenia w czasie rzeczywistym) i ręcznie. */
export function MessagesPage() {
  const { id } = useParams()
  const { active, refreshUnread } = useNetwork()
  const nav = useNavigate()
  const [list, setList] = useState<Conversation[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const loadList = useCallback(() => { net.conversations().then((r) => { setList(r.conversations); setErr(null) }).catch((e) => setErr(e.message)) }, [])
  useEffect(() => { loadList() }, [loadList, active?.id, id])
  useEffect(() => { const t = setInterval(loadList, 8000); return () => clearInterval(t) }, [loadList])
  return (
    <div>
      <PageHeader title={tr('Wiadomości', 'Messages')} description={tr('Rozmowy z organizacjami i firmami, z którymi współpracujecie.', 'Conversations with the organisations and companies you work with.')} />
      {err && <ErrorNote text={err} retry={loadList} />}
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <Card className={cn('p-2', id && 'hidden lg:block')}>
          {!list ? <Loading /> : !list.length ? <div className="p-4"><EmptyState icon={<Inbox className="h-5 w-5" />} title={tr('Brak rozmów', 'No conversations')} text={tr('Rozmowa pojawi się, gdy ktoś przyjmie Wasze zaproszenie albo Wy przyjmiecie cudze.', 'A conversation appears when someone accepts your invitation or you accept theirs.')} /></div> : (
            <ul>{list.map((c) => (
              <li key={c.otherId}>
                <button onClick={() => nav(`/siec/wiadomosci/${c.otherId}`)} className={cn('pressable flex w-full flex-col items-start rounded-xl px-3 py-2.5 text-left', id === c.otherId ? 'bg-navy-50' : 'hover:bg-navy-50/60')}>
                  <span className="flex w-full items-center gap-2"><span className="flex-1 truncate font-medium text-navy">{c.other.name}</span>{c.unread > 0 && <span className="rounded-full bg-teal-600 px-1.5 text-xs font-semibold text-white">{c.unread}</span>}</span>
                  <span className="w-full truncate text-xs text-navy-500">{c.last ? `${c.last.fromId === active?.id ? `${tr('Ty', 'You')}: ` : ''}${c.last.body}` : tr('Rozpocznij rozmowę', 'Start the conversation')}</span>
                </button>
              </li>
            ))}</ul>
          )}
        </Card>
        {id ? <Thread otherId={id} onSent={() => { loadList(); refreshUnread() }} /> : <Card className="hidden items-center justify-center p-10 text-sm text-navy-500 lg:flex">{tr('Wybierz rozmowę z listy.', 'Choose a conversation from the list.')}</Card>}
      </div>
    </div>
  )
}

function Thread({ otherId, onSent }: { otherId: string; onSent: () => void }) {
  const { active, refreshUnread } = useNetwork()
  const { notify } = useStore()
  const nav = useNavigate()
  const [t, setT] = useState<{ other: Brief; canWrite: boolean; messages: Message[] } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const showcase = !!active?.isDemo && active.profile.demoCase === 'senior'
  const [preset, setPreset] = useState(false)
  const load = useCallback(() => { net.conversation(otherId).then((x) => {
    setT(x); setErr(null); refreshUnread()
    // scenariusz demo: podpowiedź kolejnej wiadomości (pierwsza od firmy, odpowiedź fundacji) – wysyła użytkownik
    if (showcase && x.canWrite) {
      const mine = x.messages.filter((m) => m.fromId === active?.id).length
      const text = active?.kind === 'business' && x.messages.length === 0 ? DEMO_TEXTS.business : active?.kind === 'ngo' && mine === 0 && x.messages.length > 0 ? DEMO_TEXTS.ngo : ''
      if (text) { setBody((b) => b || text); setPreset(true) }
    }
  }).catch((e) => setErr(e.message)) }, [otherId, refreshUnread, showcase, active?.id, active?.kind])
  useEffect(() => { setT(null); load() }, [load])
  useEffect(() => { const i = setInterval(load, 8000); return () => clearInterval(i) }, [load])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [t?.messages.length])
  async function send() {
    const text = body.trim(); if (!text) return
    setBusy(true)
    try { const r = await net.send(otherId, text); setT((x) => (x ? { ...x, messages: r.messages } : x)); setBody(''); setPreset(false); onSent() } catch (e) { notify((e as Error).message, 'warn') } finally { setBusy(false) }
  }
  if (err) return <ErrorNote text={err} />
  if (!t) return <Card className="p-6"><Loading /></Card>
  return (
    <Card className="flex min-h-[420px] flex-col">
      <div className="flex items-center gap-2 border-b border-navy-100 px-4 py-3">
        <button className="lg:hidden" onClick={() => nav('/siec/wiadomosci')} aria-label={tr('Wróć do listy rozmów', 'Back to conversations')}><ArrowLeft className="h-4 w-4" /></button>
        <Link to={`/siec/organizacja/${t.other.id}`} className="font-semibold text-navy hover:text-teal-700">{t.other.name}</Link>
        <button onClick={load} className="pressable ml-auto rounded-lg p-1.5 text-navy-400 hover:bg-navy-50 hover:text-navy" aria-label={tr('Odśwież rozmowę', 'Refresh conversation')}><RefreshCw className="h-4 w-4" /></button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {!t.messages.length && <p className="py-8 text-center text-sm text-navy-500">{tr('Napiszcie pierwszą wiadomość.', 'Write the first message.')}</p>}
        {t.messages.map((m) => {
          const mine = m.fromId === active?.id
          return (
            <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
              <span className="mb-0.5 text-[11px] text-navy-400">{mine ? tr('Ty', 'You') : t.other.name} · {fmtTime(m.createdAt)}</span>
              <p className={cn('max-w-[80%] whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm', mine ? 'rounded-br-md bg-teal-600 text-white' : 'rounded-bl-md bg-navy-50 text-navy')}>{m.body}</p>
            </div>
          )
        })}
        <div ref={end} />
      </div>
      {t.canWrite ? (
        <form className="flex flex-wrap items-end gap-2 border-t border-navy-100 p-3" onSubmit={(e) => { e.preventDefault(); void send() }}>
          {preset && body && <p className="w-full text-xs text-amber-800">{tr('Tekst przygotowany w scenariuszu demo (fikcyjny) – możesz go zmienić i wysłać.', 'Text prepared for the demo scenario (fictional) – you can change and send it.')}</p>}
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={2} maxLength={2000} placeholder={tr('Napisz wiadomość…', 'Write a message…')} className="min-h-[44px] flex-1" aria-label={tr('Treść wiadomości', 'Message text')}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }} />
          <Button type="submit" loading={busy} disabled={!body.trim()}><Send className="h-4 w-4" /><span className="sr-only sm:not-sr-only">{tr('Wyślij', 'Send')}</span></Button>
        </form>
      ) : <p className="border-t border-navy-100 p-3 text-sm text-navy-500">{tr('Wiadomości można wysyłać po przyjęciu zaproszenia do współpracy.', 'Messages can be sent after an invitation to cooperate is accepted.')}</p>}
    </Card>
  )
}

/** Edycja własnego profilu (NGO albo firma). */
export function NetworkProfilePage() {
  const { active, replaceActive } = useNetwork()
  const { notify } = useStore()
  const [busy, setBusy] = useState(false)
  if (!active) return null
  async function save(p: unknown) {
    setBusy(true)
    try { const { account } = await net.saveProfile(p); replaceActive(account); notify(tr('Zapisano profil.', 'Profile saved.')) } catch (e) { notify((e as Error).message, 'warn') } finally { setBusy(false) }
  }
  return (
    <div>
      <PageHeader eyebrow={<div className="flex gap-2"><KindBadge kind={active.kind} /></div>} title={active.kind === 'ngo' ? tr('Profil organizacji', 'Organisation profile') : tr('Profil firmy', 'Company profile')} description={tr('Tak widzą Was inne organizacje i firmy. E-mail kontaktowy pokazujemy tylko partnerom.', 'This is how other organisations and companies see you. The contact e-mail is shown to partners only.')} />
      <Card className="p-6"><ProfileForm key={active.id + (active.updatedAt ?? '')} kind={active.kind} initial={active.profile as never} busy={busy} submitLabel="Zapisz profil" onSubmit={save} /></Card>
      <p className="mt-3 text-sm"><Link to={`/siec/organizacja/${active.id}`} className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"><MessageSquare className="h-4 w-4" />{tr(' Zobacz, jak wygląda Wasz profil publiczny', ' See your public profile')}</Link></p>
    </div>
  )
}
