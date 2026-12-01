import { locale } from '@/lib/edition'
import { useState } from 'react'
import { BadgeCheck, CircleHelp, Landmark, XCircle } from 'lucide-react'
import type { OrgProfile, RegistryCheck } from '@/types'
import { Badge, Button } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { cn } from '@/lib/format'

const BASE = ((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')
const LABELS: Record<string, string> = { name: 'Nazwa', nip: 'NIP', regon: 'REGON', krs: 'KRS', address: 'Adres siedziby', legalForm: 'Forma prawna', opp: 'Status OPP', vatStatus: 'Status VAT', town: 'Miejscowość', voivodeship: 'Województwo', registeredAt: 'Data wpisu do KRS' }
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
      if (!res.ok) { notify(j.error ?? 'Nie udało się sprawdzić rejestrów.', 'warn'); return }
      if (j.invalid?.length) notify(`Sprawdź numer: ${j.invalid.map((x: string) => x.toUpperCase()).join(', ')} – nie ma poprawnego formatu.`, 'warn')
      const result: RegistryCheck = { checkedAt: new Date().toISOString(), sources: j.sources, fields: j.fields, conflicts: j.conflicts }
      onApply({ registry: result })
      const ok = j.sources.filter((x: { status: string }) => x.status === 'ok').length
      notify(ok ? `Sprawdzono ${ok} z ${j.sources.length} rejestrów.` : 'Nie udało się potwierdzić danych w żadnym rejestrze – szczegóły poniżej.', ok ? 'ok' : 'warn')
    } catch { notify('Nie udało się połączyć z serwerem. Spróbuj ponownie później.', 'warn') } finally { setBusy(false) }
  }
  const first = (k: string) => r?.fields[k]?.[0]?.value
  const applyVerified = () => {
    const patch: Partial<OrgProfile> = {}
    const name = first('name'); if (name && !p.name.trim()) patch.name = name
    const regon = first('regon'); if (regon) patch.regon = regon
    const nip = first('nip'); if (nip) patch.nip = nip
    const address = first('address'); if (address && !p.address.trim()) patch.address = address
    const opp = first('opp'); const form = first('legalForm')
    const status = [form, opp === 'tak' ? 'organizacja pożytku publicznego (OPP)' : null].filter(Boolean).join(', ')
    if (status && !p.legalStatus.trim()) patch.legalStatus = status
    onApply(patch)
    notify('Uzupełniono puste pola danymi z rejestrów. Pola, które już wypełniłeś, zostały bez zmian.')
  }
  const canCheck = (p.nip.replace(/\D/g, '').length === 10 || p.registrationNumber.replace(/\D/g, '').length === 10) && p.orgType !== 'grupa_nieformalna'
  return (
    <div className="rounded-xl border border-navy-100 bg-canvas/60 p-4 md:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-navy"><Landmark className="h-4 w-4 text-teal-600" /> Weryfikacja w rejestrach publicznych</p>
        <Button size="sm" variant="outline" onClick={check} loading={busy} disabled={!canCheck}>{r ? 'Sprawdź ponownie' : 'Sprawdź w rejestrach'}</Button>
      </div>
      <p className="mt-1 text-xs text-navy-500">{canCheck ? 'Sprawdzimy NIP i KRS w wykazie podatników VAT, w KRS i w wykazie organizacji pożytku publicznego. Wysyłamy tylko numery rejestrowe organizacji.' : 'Wpisz NIP lub numer KRS (10 cyfr), aby sprawdzić dane w rejestrach.'}</p>
      {r && (
        <div className="mt-3 space-y-3 text-sm">
          <ul className="space-y-1">
            {r.sources.map((s) => (
              <li key={s.source} className="flex items-start gap-2">
                {s.status === 'ok' ? <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /> : s.status === 'not_found' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> : <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}
                <span><a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-navy hover:text-teal-700">{s.source}</a> – <span className={cn(s.status === 'ok' ? 'text-teal-700' : s.status === 'not_found' ? 'text-red-700' : 'text-amber-700')}>{s.status === 'ok' ? 'potwierdzono' : s.status === 'not_found' ? 'nie znaleziono organizacji' : `nie sprawdzono (${s.unavailableReason ?? 'rejestr niedostępny'})`}</span>{s.note ? <span className="block text-xs text-navy-500">{s.note}</span> : null}</span>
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
          {r.conflicts.length > 0 && <p className="text-amber-800">⚠ Rejestry podają różne dane: {r.conflicts.map((c) => LABELS[c] ?? c).join(', ')}. Sprawdź je przed złożeniem wniosku.</p>}
          {!r.fields.legalForm && <p className="text-xs text-navy-500">Forma prawna nie została potwierdzona w KRS{r.sources.some((s) => s.source.startsWith('Krajowy') && s.status === 'unavailable') ? ' (rejestr był niedostępny)' : ''} – przed złożeniem wniosku sprawdź aktualny odpis z KRS.</p>}
          <div className="flex flex-wrap items-center gap-2">
            {Object.keys(r.fields).length > 0 && <Button size="sm" variant="soft" onClick={applyVerified}>Uzupełnij puste pola z rejestrów</Button>}
            <Badge tone="neutral">Sprawdzono {fmt(r.checkedAt)}</Badge>
          </div>
        </div>
      )}
    </div>
  )
}
