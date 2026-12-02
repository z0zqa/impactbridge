import { locale, tr } from '@/lib/edition'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Briefcase, Clock, FlaskConical, HeartHandshake, MapPin, MessageSquare, Search, Send, Sparkles, UserPlus } from 'lucide-react'
import { Badge, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui'
import { cn } from '@/lib/format'
import { useStore } from '@/store/AppStore'
import { useNetwork } from '@/store/NetworkStore'
import { net, type Filters } from '@/lib/network/api'
import type { AccountKind, AnyProfile, BusinessProfile, Listing, NgoProfile, OrgCard } from '@/lib/network/types'
import { OFFER_STATUS, REACH, REQUEST_STATUS, SUPPORT, THEMES, coopLabel, reachLabel, statusLabel, supportLabel, themeLabel } from '@/lib/network/vocab'

/** Teksty scenariusza „Srebrny Krok” (fikcyjne) – podpowiadane w polach, wysyła użytkownik. */
export const DEMO_TEXTS = {
  invite: 'Dzień dobry! Chętnie wesprzemy Wasze zajęcia dla seniorów z Pragi – kijkami do nordic walking, instruktorem i wolontariatem pracowniczym.',
  business: 'Dzień dobry! Chętnie wesprzemy projekt Srebrny Krok. Możemy przekazać 30 par kijków do nordic walking, a nasz instruktor poprowadzi raz w miesiącu spacer z seniorami w ramach wolontariatu pracowniczego.',
  ngo: 'Dziękujemy! To bardzo nam pomoże. Chętnie umówimy pierwszy wspólny spacer w parku i omówimy, kiedy możemy odebrać kijki.',
}
export const themesOf = (kind: AccountKind, p: AnyProfile) => (kind === 'ngo' ? (p as NgoProfile).themes : (p as BusinessProfile).csrFocus) ?? []
export const supportOf = (kind: AccountKind, p: AnyProfile) => (kind === 'ngo' ? (p as NgoProfile).supportNeeded : (p as BusinessProfile).supportTypes) ?? []
export const place = (p: { city?: string; voivodeship?: string; reach?: string }) => [p.city, p.voivodeship].filter(Boolean).join(', ') + (p.reach ? ` · ${reachLabel[p.reach] ?? p.reach}` : '')
export const fmtTime = (iso: string) => new Date(iso).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Oznaczenie treści fikcyjnej – zawsze widoczne przy danych scenariusza demonstracyjnego. */
export function DemoBadge({ show = true }: { show?: boolean }) {
  if (!show) return null
  return <Badge tone="amber" icon={<FlaskConical className="h-3 w-3" />}>{tr('Demo – fikcyjne', 'Demo – fictional')}</Badge>
}
export function KindBadge({ kind }: { kind: AccountKind }) {
  return kind === 'ngo' ? <Badge tone="teal" icon={<HeartHandshake className="h-3 w-3" />}>{tr('Organizacja', 'Organisation')}</Badge> : <Badge tone="navy" icon={<Briefcase className="h-3 w-3" />}>{tr('Firma', 'Company')}</Badge>
}
export function Tags({ ids, labels, tone = 'neutral' }: { ids: string[]; labels: Record<string, string>; tone?: 'neutral' | 'mint' | 'sand' | 'blue' }) {
  if (!ids?.length) return null
  return <div className="flex flex-wrap gap-1.5">{ids.map((x) => <Badge key={x} tone={tone}>{labels[x] ?? x}</Badge>)}</div>
}

/** Wybór wielu wartości ze słownika (przyciski-przełączniki). */
export function ChipSelect({ options, value, onChange, label }: { options: { id: string; label: string }[]; value: string[]; onChange: (v: string[]) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.id)
        return (
          <button key={o.id} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])}
            className={cn('pressable rounded-full border px-3 py-1.5 text-sm', on ? 'border-teal-600 bg-teal-600 text-white' : 'border-navy-100 bg-surface text-navy-600 hover:bg-navy-50')}>{o.label}</button>
        )
      })}
    </div>
  )
}

/** Wyszukiwanie i filtry: tekst, obszar tematyczny, rodzaj wsparcia, miejsce. */
export function FilterBar({ value, onChange, supportLabelText = tr('Rodzaj wsparcia', 'Type of support') }: { value: Filters; onChange: (f: Filters) => void; supportLabelText?: string }) {
  const [q, setQ] = useState(value.q ?? '')
  const [placeTxt, setPlace] = useState(value.place ?? '')
  // pola tekstowe z opóźnieniem; zawsze na najnowszych filtrach (wybór z listy w trakcie pisania nie może przepaść)
  const latest = useRef(value); latest.current = value
  useEffect(() => {
    if ((latest.current.q ?? '') === q && (latest.current.place ?? '') === placeTxt) return
    const t = setTimeout(() => onChange({ ...latest.current, q, place: placeTxt }), 300)
    return () => clearTimeout(t)
  }, [q, placeTxt]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mb-5 grid gap-2 rounded-2xl border border-navy-100 bg-surface p-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
      <label className="relative block"><span className="sr-only">{tr('Szukaj', 'Search')}</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Szukaj po nazwie lub opisie', 'Search by name or description')} className="pl-9" /></label>
      <Select aria-label={tr('Obszar tematyczny', 'Thematic area')} value={value.theme ?? ''} onChange={(e) => onChange({ ...value, theme: e.target.value })}><option value="">{tr('Wszystkie obszary', 'All areas')}</option>{THEMES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</Select>
      <Select aria-label={supportLabelText} value={value.support ?? ''} onChange={(e) => onChange({ ...value, support: e.target.value })}><option value="">{supportLabelText}: {tr('wszystkie', 'all')}</option>{SUPPORT.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</Select>
      <Input aria-label={tr('Miejscowość lub województwo', 'Town or region')} value={placeTxt} onChange={(e) => setPlace(e.target.value)} placeholder={tr('Miejscowość / województwo', 'Town / region')} />
    </div>
  )
}

/** Działanie współpracy zależne od stanu połączenia – każdy stan robi coś realnego albo jasno mówi, na co czekamy. */
export function ConnectAction({ org, listing, onDone, size = 'sm' }: { org: OrgCard; listing?: { id: string; title: string }; onDone?: () => void; size?: 'sm' | 'md' }) {
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const c = org.connection
  if (c?.status === 'accepted') return <Button size={size} variant="soft" onClick={() => nav(`/siec/wiadomosci/${org.id}`)}><MessageSquare className="h-4 w-4" />{tr(' Napisz wiadomość', ' Write a message')}</Button>
  if (c?.status === 'pending' && c.direction === 'out') return <Badge tone="sand" icon={<Clock className="h-3 w-3" />}>{tr('Zaproszenie wysłane – oczekuje', 'Invitation sent – pending')}</Badge>
  if (c?.status === 'pending' && c.direction === 'in') return <Button size={size} variant="outline" onClick={() => nav('/siec/zaproszenia')}>{tr('Odpowiedz na zaproszenie', 'Reply to the invitation')}</Button>
  return (
    <>
      <Button size={size} onClick={() => setOpen(true)}><UserPlus className="h-4 w-4" />{tr(' Zaproś do współpracy', ' Invite to cooperate')}</Button>
      <ConnectModal open={open} onClose={() => setOpen(false)} org={org} listing={listing} onDone={() => { setOpen(false); onDone?.() }} />
    </>
  )
}

export function ConnectModal({ open, onClose, org, listing, onDone }: { open: boolean; onClose: () => void; org: OrgCard; listing?: { id: string; title: string }; onDone: () => void }) {
  const { notify } = useStore()
  const { active } = useNetwork()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const preset = active?.isDemo && active.profile.demoCase === 'senior' && active.kind === 'business' ? DEMO_TEXTS.invite : ''
  useEffect(() => { if (open) setMsg(preset) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const ok = msg.trim().length >= 10
  async function send() {
    setBusy(true)
    try { await net.connect(org.id, msg.trim(), listing?.id); notify(tr(`Wysłano zaproszenie do: ${org.profile.name}.`, `Invitation sent to: ${org.profile.name}.`)); onDone() } catch (e) { notify((e as Error).message, 'warn') } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} title={tr(`Zaproszenie do współpracy: ${org.profile.name}`, `Invitation to cooperate: ${org.profile.name}`)}
      footer={<><Button variant="ghost" onClick={onClose}>{tr('Anuluj', 'Cancel')}</Button><Button onClick={send} loading={busy} disabled={!ok}><Send className="h-4 w-4" />{tr(' Wyślij zaproszenie', ' Send invitation')}</Button></>}>
      <div className="space-y-3 text-sm">
        {listing && <p className="rounded-lg bg-navy-50 px-3 py-2 text-navy-600">{tr('Dotyczy ogłoszenia: ', 'About the listing: ')}<b className="text-navy">{listing.title}</b></p>}
        <Field label={tr('Krótka wiadomość na powitanie', 'Short welcome message')} hint={tr('Napisz, kim jesteście i jak chcecie pomóc lub współpracować (min. 10 znaków).', 'Say who you are and how you want to help or cooperate (min. 10 characters).')} required>
          <Textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} maxLength={1000} placeholder={active?.kind === 'business' ? tr('Np. Możemy przekazać narzędzia i zorganizować dzień wolontariatu przy remoncie.', 'E.g. We can donate tools and organise a volunteering day for the renovation.') : tr('Np. Działamy podobnie na sąsiednim osiedlu – może wspólny projekt?', 'E.g. We do similar work in the neighbouring district – how about a joint project?')} />
        </Field>
        {preset && <p className="text-xs text-amber-800">{tr('Tekst przygotowany w scenariuszu demo (fikcyjny) – możesz go zmienić.', 'Text prepared for the demo scenario (fictional) – you can change it.')}</p>}
        <p className="text-xs text-navy-500">{tr('Po przyjęciu zaproszenia obie strony mogą pisać wiadomości i widzą swoje dane kontaktowe.', 'Once the invitation is accepted, both sides can message each other and see contact details.')}</p>
      </div>
    </Modal>
  )
}

/** Karta organizacji w wynikach odkrywania. */
export function OrgCardView({ org, onChanged, highlight }: { org: OrgCard; onChanged?: () => void; highlight?: ReactNode }) {
  const p = org.profile
  const sup = (org.fit?.support ?? []).map((x) => supportLabel[x].toLowerCase())
  const reasons = [
    ...(sup.length ? [`${org.kind === 'ngo' ? tr('potrzebuje', 'needs') : tr('oferuje', 'offers')}: ${sup.join(', ')}`] : []),
    ...(org.fit?.themes ?? []).map((x) => themeLabel[x]),
    ...(org.fit?.cooperation ?? []).map((x) => coopLabel[x]),
    ...(org.fit?.sameRegion ? [tr('ten sam region', 'same region')] : []),
  ]
  return (
    <article className="flex flex-col rounded-2xl border border-navy-100 bg-surface p-5">
      <div className="flex flex-wrap items-center gap-2"><KindBadge kind={org.kind} /><DemoBadge show={org.isDemo} />{org.openListings > 0 && <Badge tone="mint">{org.openListings} {org.kind === 'ngo' ? tr(org.openListings === 1 ? 'prośba' : 'prośby', org.openListings === 1 ? 'request' : 'requests') : tr(org.openListings === 1 ? 'oferta' : 'oferty', org.openListings === 1 ? 'offer' : 'offers')}</Badge>}</div>
      <h3 className="mt-2 text-base font-semibold text-navy"><Link to={`/siec/organizacja/${org.id}`} className="hover:text-teal-700">{p.name}</Link></h3>
      {org.kind === 'business' && <p className="text-xs text-navy-500">{(p as BusinessProfile).industry}</p>}
      <p className="mt-1.5 line-clamp-3 text-sm text-navy-600">{p.description}</p>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-navy-500"><MapPin className="h-3.5 w-3.5" />{place(p) || tr('Miejsce nie podane', 'Location not given')}</p>
      <div className="mt-3 space-y-1.5">
        <Tags ids={themesOf(org.kind, p)} labels={themeLabel} />
        <Tags ids={supportOf(org.kind, p)} labels={supportLabel} tone="mint" />
      </div>
      {reasons.length > 0 && <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-canvas px-2.5 py-1.5 text-xs text-navy-600"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" /><span>{tr('Wspólne', 'Shared')}: {reasons.slice(0, 4).join(' · ')}</span></p>}
      {highlight}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
        <Link to={`/siec/organizacja/${org.id}`} className="pressable inline-flex h-8 items-center rounded-lg border border-navy-100 bg-surface px-3 text-sm font-medium text-navy hover:bg-navy-50">{tr('Zobacz profil', 'View profile')}</Link>
        <ConnectAction org={org} onDone={onChanged} />
      </div>
    </article>
  )
}

/** Karta ogłoszenia (prośba NGO albo oferta firmy). */
export function ListingCardView({ l, onChanged, mine, onEdit }: { l: Listing; onChanged?: () => void; mine?: boolean; onEdit?: () => void }) {
  const tone = ['open', 'available'].includes(l.status) ? 'teal' : l.status === 'discussion' ? 'sand' : 'neutral'
  return (
    <article className="flex flex-col rounded-2xl border border-navy-100 bg-surface p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={l.kind === 'request' ? 'blue' : 'violet'}>{l.kind === 'request' ? tr('Prośba o wsparcie', 'Support request') : tr('Oferta wsparcia', 'Support offer')}</Badge>
        <Badge tone={tone}>{statusLabel[l.status] ?? l.status}</Badge>
        <DemoBadge show={!!l.owner?.isDemo} />
      </div>
      <h3 className="mt-2 text-base font-semibold text-navy">{l.title}</h3>
      {l.owner && <p className="text-sm text-navy-500"><Link to={`/siec/organizacja/${l.owner.id}`} className="font-medium text-teal-700 hover:underline">{l.owner.profile.name}</Link></p>}
      {l.project && <p className="mt-1 text-xs text-navy-500">{tr('Projekt', 'Project')}: {l.project}</p>}
      <p className="mt-2 text-sm text-navy-600">{l.description}</p>
      <div className="mt-3"><Tags ids={l.supportTypes} labels={supportLabel} tone="mint" /></div>
      <dl className="mt-3 space-y-1 text-xs text-navy-500">
        {l.estimate && <div><dt className="inline font-medium text-navy-600">{tr('Szacunkowa wartość / ilość: ', 'Estimated value / quantity: ')}</dt><dd className="inline">{l.estimate}</dd></div>}
        {l.conditions && <div><dt className="inline font-medium text-navy-600">{tr('Warunki', 'Conditions')}: </dt><dd className="inline">{l.conditions}</dd></div>}
        <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{[l.location, reachLabel[l.reach]].filter(Boolean).join(' · ')}</div>
      </dl>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {mine ? <Button size="sm" variant="outline" onClick={onEdit}>{tr('Edytuj', 'Edit')}</Button> : l.owner && <ConnectAction org={l.owner} listing={{ id: l.id, title: l.title }} onDone={onChanged} />}
      </div>
    </article>
  )
}

/** Tworzenie i edycja ogłoszenia – prośby NGO albo oferty firmy. */
export function ListingEditor({ open, onClose, kind, listing, onSaved }: { open: boolean; onClose: () => void; kind: AccountKind; listing?: Listing | null; onSaved: () => void }) {
  const { notify } = useStore()
  const isReq = kind === 'ngo'
  const empty = { title: '', description: '', project: '', supportTypes: [] as string[], estimate: '', conditions: '', reach: 'lokalny', location: '', status: isReq ? 'open' : 'available' }
  const [f, setF] = useState(empty)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) setF(listing ? { ...empty, ...listing, project: listing.project ?? '', estimate: listing.estimate ?? '', conditions: listing.conditions ?? '' } : empty) }, [open, listing]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof typeof empty, v: unknown) => setF((x) => ({ ...x, [k]: v }))
  const valid = f.title.trim().length >= 2 && f.description.trim().length >= 2 && f.supportTypes.length > 0
  async function save() {
    setBusy(true)
    try { await net.saveListing({ ...f, id: listing?.id }); notify(listing ? tr('Zapisano zmiany.', 'Changes saved.') : isReq ? tr('Opublikowano prośbę o wsparcie.', 'Support request published.') : tr('Opublikowano ofertę wsparcia.', 'Support offer published.')); onSaved(); onClose() } catch (e) { notify((e as Error).message, 'warn') } finally { setBusy(false) }
  }
  return (
    <Modal open={open} onClose={onClose} wide title={listing ? tr('Edytuj ogłoszenie', 'Edit listing') : isReq ? tr('Nowa prośba o wsparcie', 'New support request') : tr('Nowa oferta wsparcia', 'New support offer')}
      footer={<><Button variant="ghost" onClick={onClose}>{tr('Anuluj', 'Cancel')}</Button><Button onClick={save} loading={busy} disabled={!valid}>{listing ? tr('Zapisz zmiany', 'Save changes') : tr('Opublikuj', 'Publish')}</Button></>}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label={tr('Tytuł', 'Title')} required className="md:col-span-2"><Input value={f.title} maxLength={120} onChange={(e) => set('title', e.target.value)} placeholder={isReq ? tr('Np. Narzędzia i wolontariusze do pracowni rowerowej', 'E.g. Tools and volunteers for a bike workshop') : tr('Np. Zestawy narzędzi i dzień wolontariatu', 'E.g. Tool sets and a volunteering day')} /></Field>
        <Field label={tr('Opis', 'Description')} required className="md:col-span-2"><Textarea rows={4} maxLength={1500} value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
        {isReq && <Field label={tr('Projekt lub inicjatywa', 'Project or initiative')}><Input value={f.project} maxLength={160} onChange={(e) => set('project', e.target.value)} /></Field>}
        {isReq ? <Field label={tr('Szacunkowa wartość lub ilość', 'Estimated value or quantity')} hint={tr('Opcjonalnie, np. „ok. 5 000 zł” albo „10 stojaków”.', 'Optional, e.g. “about €1,200” or “10 bike racks”.')}><Input value={f.estimate} maxLength={120} onChange={(e) => set('estimate', e.target.value)} /></Field>
          : <Field label={tr('Warunki lub ograniczenia', 'Conditions or limits')} className="md:col-span-2"><Textarea rows={2} maxLength={600} value={f.conditions} onChange={(e) => set('conditions', e.target.value)} placeholder={tr('Np. tylko województwo łódzkie, termin do uzgodnienia', 'E.g. only one region, date to be agreed')} /></Field>}
        <Field label={isReq ? tr('Potrzebne wsparcie', 'Support needed') : tr('Oferowane wsparcie', 'Support offered')} required className="md:col-span-2"><ChipSelect label={tr('Rodzaj wsparcia', 'Type of support')} options={SUPPORT} value={f.supportTypes} onChange={(v) => set('supportTypes', v)} /></Field>
        <Field label={tr('Zasięg', 'Reach')}><Select value={f.reach} onChange={(e) => set('reach', e.target.value)}>{REACH.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</Select></Field>
        <Field label={tr('Miejsce', 'Location')}><Input value={f.location} maxLength={80} onChange={(e) => set('location', e.target.value)} placeholder={tr('Np. Łódź (Teofilów)', 'E.g. Łódź (Teofilów)')} /></Field>
        <Field label={tr('Status', 'Status')}><Select value={f.status} onChange={(e) => set('status', e.target.value)}>{(isReq ? REQUEST_STATUS : OFFER_STATUS).map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</Select></Field>
      </div>
    </Modal>
  )
}

export function Loading({ text = 'Wczytywanie…' }: { text?: string }) {
  return <p className="py-10 text-center text-sm text-navy-500" role="status">{text}</p>
}
export function ErrorNote({ text, retry }: { text: string; retry?: () => void }) {
  return <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">{text} {retry && <button className="ml-1 font-medium underline" onClick={retry}>{tr('Spróbuj ponownie', 'Try again')}</button>}</div>
}
