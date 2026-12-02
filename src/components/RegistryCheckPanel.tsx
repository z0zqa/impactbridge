import { locale, tr } from '@/lib/edition'
import { useState } from 'react'
import { BadgeCheck, CircleHelp, Landmark, XCircle } from 'lucide-react'
import type { OrgProfile, RegistryCheck } from '@/types'
import { Badge, Button } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { cn } from '@/lib/format'

const BASE = ((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')
const LABELS: Record<string, string> = { get name() { return tr('Nazwa', 'Name') }, nip: 'NIP', regon: 'REGON', krs: 'KRS', get address() { return tr('Adres siedziby', 'Registered address') }, get legalForm() { return tr('Forma prawna', 'Legal form') }, get opp() { return tr('Status OPP', 'Public-benefit (OPP) status') }, get vatStatus() { return tr('Status VAT', 'VAT status') }, get town() { return tr('Miejscowość', 'Town / city') }, get voivodeship() { return tr('Województwo', 'Region') }, get registeredAt() { return tr('Data wpisu do KRS', 'KRS registration date') } }
const fmt = (iso: string) => new Date(iso).toLocaleString(locale(), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/**
 * Sprawdzenie danych w publicznych rejestrach (wykaz VAT, KRS, wykaz OPP).
 * Pokazuje, co potwierdzono i gdzie; niedostępny rejestr to „nie sprawdzono”, nie „potwierdzono”.
 * Dane z rejestru trafiają do profilu dopiero po kliknięciu użytkownika.
 */
export function RegistryCheckPanel({ p, onApply }: { p: OrgProfile; onApply: (patch: Partial<OrgProfile>) => void }) {
  const { notify } = useStore()
  const [busy, setBusy] = useState(false)
  const r = p.registry
  async function check() {
    setBusy(true)
    try {
      const res = await fetch(`${BASE}/registry/verify`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nip: p.nip, krs: p.registrationNumber }) })
      const j = await res.json()
      if (!res.ok) { notify(j.error ?? tr('Nie udało się sprawdzić rejestrów.', 'Could not check the registers.'), 'warn'); return }
      if (j.invalid?.length) notify(tr(`Sprawdź numer: ${j.invalid.map((x: string) => x.toUpperCase()).join(', ')} – nie ma poprawnego formatu.`, `Check the number: ${j.invalid.map((x: string) => x.toUpperCase()).join(', ')} – the format is invalid.`), 'warn')
      const result: RegistryCheck = { checkedAt: new Date().toISOString(), sources: j.sources, fields: j.fields, conflicts: j.conflicts }
      onApply({ registry: result })
      const ok = j.sources.filter((x: { status: string }) => x.status === 'ok').length
      notify(ok ? tr(`Sprawdzono ${ok} z ${j.sources.length} rejestrów.`, `Checked ${ok} of ${j.sources.length} registers.`) : tr('Nie udało się potwierdzić danych w żadnym rejestrze – szczegóły poniżej.', 'The data could not be confirmed in any register – details below.'), ok ? 'ok' : 'warn')
    } catch { notify(tr('Nie udało się połączyć z serwerem. Spróbuj ponownie później.', 'Could not connect to the server. Try again later.'), 'warn') } finally { setBusy(false) }
  }
  const first = (k: string) => r?.fields[k]?.[0]?.value
  const applyVerified = () => {
    const patch: Partial<OrgProfile> = {}
    const name = first('name'); if (name && !p.name.trim()) patch.name = name
    const regon = first('regon'); if (regon) patch.regon = regon
    const nip = first('nip'); if (nip) patch.nip = nip
    const address = first('address'); if (address && !p.address.trim()) patch.address = address
    const opp = first('opp'); const form = first('legalForm')
    const status = [form, opp === 'tak' ? tr('organizacja pożytku publicznego (OPP)', 'public-benefit organisation (OPP)') : null].filter(Boolean).join(', ')
    if (status && !p.legalStatus.trim()) patch.legalStatus = status
    onApply(patch)
    notify(tr('Uzupełniono puste pola danymi z rejestrów. Pola, które już wypełniłeś, zostały bez zmian.', 'Empty fields filled with register data. Fields you had already filled in were left unchanged.'))
  }
  const canCheck = (p.nip.replace(/\D/g, '').length === 10 || p.registrationNumber.replace(/\D/g, '').length === 10) && p.orgType !== 'grupa_nieformalna'
  return (
    <div className="rounded-xl border border-navy-100 bg-canvas/60 p-4 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-navy"><Landmark className="h-4 w-4 text-teal-600" />{tr(' Weryfikacja w rejestrach publicznych', ' Check in public registers')}</p>
        <Button size="sm" variant="outline" onClick={check} loading={busy} disabled={!canCheck}>{r ? tr('Sprawdź ponownie', 'Check again') : tr('Sprawdź w rejestrach', 'Check in registers')}</Button>
      </div>
      <p className="mt-1 text-xs text-navy-500">{canCheck ? tr('Sprawdzimy NIP i KRS w wykazie podatników VAT, w KRS i w wykazie organizacji pożytku publicznego. Wysyłamy tylko numery rejestrowe organizacji.', 'We check the NIP and KRS in the VAT taxpayer list, the KRS and the list of public-benefit organisations. Only the organisation’s registration numbers are sent.') : tr('Wpisz NIP lub numer KRS (10 cyfr), aby sprawdzić dane w rejestrach.', 'Enter the NIP or KRS number (10 digits) to check the registers.')}</p>
      {r && (
        <div className="mt-3 space-y-3 text-sm">
          <ul className="space-y-1">
            {r.sources.map((s) => (
              <li key={s.source} className="flex items-start gap-2">
                {s.status === 'ok' ? <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /> : s.status === 'not_found' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> : <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}
                <span><a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-navy hover:text-teal-700">{s.source}</a> – <span className={cn(s.status === 'ok' ? 'text-teal-700' : s.status === 'not_found' ? 'text-red-700' : 'text-amber-700')}>{s.status === 'ok' ? 'potwierdzono' : s.status === 'not_found' ? tr('nie znaleziono organizacji', 'organisation not found') : tr(`nie sprawdzono (${s.unavailableReason ?? tr('rejestr niedostępny', 'register unavailable')})`, `not checked (${s.unavailableReason ?? 'register unavailable'})`)}</span>{s.note ? <span className="block text-xs text-navy-500">{s.note}</span> : null}</span>
              </li>
            ))}
          </ul>
          {Object.keys(r.fields).length > 0 && (
            <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
              {Object.entries(r.fields).map(([k, v]) => (
                <div key={k}><dt className="text-xs text-navy-500">{LABELS[k] ?? k}</dt><dd className="text-navy">{v[0].value} <span className="text-xs text-navy-400">({v.map((x) => x.source.split(' (')[0]).join(', ')})</span></dd></div>
              ))}
            </dl>
          )}
          {r.conflicts.length > 0 && <p className="text-amber-800">{tr('⚠ Rejestry podają różne dane: ', '⚠ Registers give different data: ')}{r.conflicts.map((c) => LABELS[c] ?? c).join(', ')}. {tr('Sprawdź je przed złożeniem wniosku.', 'Check them before applying.')}</p>}
          {!r.fields.legalForm && <p className="text-xs text-navy-500">{tr('Forma prawna nie została potwierdzona w KRS', 'The legal form was not confirmed in the KRS')}{r.sources.some((s) => s.source.startsWith('Krajowy') && s.status === 'unavailable') ? tr(' (rejestr był niedostępny)', ' (register was unavailable)') : ''}{tr(' – przed złożeniem wniosku sprawdź aktualny odpis z KRS.', ' – check a current KRS extract before applying.')}</p>}
          <div className="flex flex-wrap items-center gap-2">
            {Object.keys(r.fields).length > 0 && <Button size="sm" variant="soft" onClick={applyVerified}>{tr('Uzupełnij puste pola z rejestrów', 'Fill empty fields from registers')}</Button>}
            <Badge tone="neutral">{tr('Sprawdzono ', 'Checked ')}{fmt(r.checkedAt)}</Badge>
          </div>
        </div>
      )}
    </div>
  )
}
