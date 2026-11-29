import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Briefcase, FlaskConical, HeartHandshake, Users } from 'lucide-react'
import { Badge, Button, Card, PageHeader } from '@/components/ui'
import { DemoBadge, ErrorNote, KindBadge, Loading } from '@/components/network'
import { useStore } from '@/store/AppStore'
import { useNetwork } from '@/store/NetworkStore'
import type { AccountKind } from '@/lib/network/types'
import { EMPTY_BUSINESS, EMPTY_NGO, ProfileForm } from './ProfileForm'

/**
 * Wejście do modułu Network: wybór konta, rejestracja NGO albo firmy, albo scenariusz demonstracyjny.
 * Prototyp nie ma haseł – konto jest przypisane do tej przeglądarki (mówimy to wprost).
 */
export default function NetworkStart() {
  const { loading, error, accounts, demoAccounts, switchTo, createAccount, startDemo, reload } = useNetwork()
  const { state, notify } = useStore()
  const nav = useNavigate()
  const [creating, setCreating] = useState<AccountKind | null>(null)
  const [busy, setBusy] = useState(false)
  const gp = state.demoMode ? null : state.profile
  // NGO z modułu grantowego: wstępnie wypełniamy nazwę, misję i miejsce (do poprawy przed zapisem)
  const ngoInitial = gp ? { ...EMPTY_NGO, name: gp.name ?? '', mission: gp.mission ?? '', city: gp.city ?? '', voivodeship: gp.voivodeship ?? '', website: gp.website ?? '', projects: gp.projectTitle ?? '' } : EMPTY_NGO

  if (loading) return <Loading />
  async function create(kind: AccountKind, profile: unknown) {
    setBusy(true)
    try { await createAccount(kind, profile); notify(kind === 'ngo' ? 'Konto organizacji gotowe.' : 'Konto firmy gotowe.'); nav('/siec') } catch (e) { notify((e as Error).message, 'warn') } finally { setBusy(false) }
  }
  async function demo(role: AccountKind, demoCase: 'rower' | 'senior' = 'rower') {
    setBusy(true)
    try { await startDemo(role, false, demoCase); nav('/siec') } catch (e) { notify((e as Error).message, 'warn') } finally { setBusy(false) }
  }

  return (
    <div>
      <PageHeader eyebrow={<Badge tone="teal" icon={<Users className="h-3 w-3" />}>ImpactBridge Network</Badge>} title="Współpraca organizacji i firm"
        description="Organizacje publikują, czego potrzebują. Firmy pokazują, jak mogą pomóc: finansowo, sprzętem, wiedzą albo wolontariatem pracowniczym. Organizacje znajdują też siebie nawzajem." />
      {error && <div className="mb-4"><ErrorNote text={error} retry={reload} /></div>}

      {accounts.length > 0 && !creating && (
        <Card className="mb-6 p-5">
          <p className="font-semibold text-navy">Twoje konta</p>
          <ul className="mt-3 divide-y divide-navy-100">{accounts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-2.5"><KindBadge kind={a.kind} /><span className="flex-1 font-medium text-navy">{a.profile.name}</span><Button size="sm" onClick={() => { switchTo(a.id); nav('/siec') }}>Przejdź <ArrowRight className="h-4 w-4" /></Button></li>
          ))}</ul>
        </Card>
      )}

      {creating ? (
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between gap-2"><p className="text-lg font-semibold text-navy">{creating === 'ngo' ? 'Nowe konto organizacji' : 'Nowe konto firmy'}</p><Button variant="ghost" size="sm" onClick={() => setCreating(null)}>Wróć</Button></div>
          {creating === 'ngo' && gp?.name && <p className="mb-4 rounded-lg bg-mint/60 px-3 py-2 text-sm text-teal-900">Uzupełniliśmy część pól z profilu w module grantowym. Sprawdź je przed zapisaniem.</p>}
          <ProfileForm compact kind={creating} initial={creating === 'ngo' ? ngoInitial : EMPTY_BUSINESS} busy={busy} submitLabel="Utwórz konto" onSubmit={(p) => create(creating, p)} />
          <p className="mt-4 text-xs text-navy-500">Prototyp: konto jest przypisane do tej przeglądarki (bez hasła). Pozostałe pola profilu uzupełnisz później.</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="flex flex-col p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-teal-700"><HeartHandshake className="h-5 w-5" /></div>
            <p className="mt-3 text-lg font-semibold text-navy">Jestem organizacją</p>
            <p className="mt-1 flex-1 text-sm text-navy-500">Fundacja, stowarzyszenie albo inicjatywa nieformalna. Opublikuj prośbę o wsparcie, znajdź firmy i organizacje do współpracy.</p>
            <Button className="mt-4 self-start" onClick={() => setCreating('ngo')}>Załóż konto organizacji</Button>
          </Card>
          <Card className="flex flex-col p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-white"><Briefcase className="h-5 w-5" /></div>
            <p className="mt-3 text-lg font-semibold text-navy">Jestem firmą</p>
            <p className="mt-1 flex-1 text-sm text-navy-500">Pokaż, jak możecie wspierać projekty społeczne. Przeglądaj potrzeby organizacji i zapraszaj do współpracy.</p>
            <Button variant="secondary" className="mt-4 self-start" onClick={() => setCreating('business')}>Załóż konto firmy</Button>
          </Card>
        </div>
      )}

      {!creating && (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><FlaskConical className="h-4 w-4 text-amber-600" /> Scenariusze demonstracyjne <DemoBadge /></p>
          <p className="mt-1 max-w-3xl text-sm text-navy-600">Organizacje, firmy i wiadomości w scenariuszach są fikcyjne. Dane są oddzielone od prawdziwych kont i widzisz je tylko Ty.</p>
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
              <p className="font-semibold text-navy">Fundacja Srebrny Krok – ruch i profilaktyka dla seniorów</p>
              <p className="mt-1 text-sm text-navy-600">Fundacja z warszawskiej Pragi szuka partnerów do zajęć ruchowych dla seniorów (budżet ilustracyjny 40 000 zł). Fikcyjny sklep sportowy Kijki i Kroki oferuje kijki do nordic walking, instruktora i wolontariat.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" loading={busy} onClick={() => demo('ngo', 'senior')}><HeartHandshake className="h-4 w-4" /> Wejdź jako fundacja (demo)</Button>
                <Button size="sm" variant="outline" loading={busy} onClick={() => demo('business', 'senior')}><Briefcase className="h-4 w-4" /> Wejdź jako Kijki i Kroki (demo)</Button>
              </div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
              <p className="font-semibold text-navy">Sąsiedzka Pracownia Rowerowa – kiosk naprawczy</p>
              <p className="mt-1 text-sm text-navy-600">Grupa sąsiadów zamienia nieużywany kiosk w darmową pracownię rowerową dla dzieci 8–14 lat. Fikcyjna firma oferuje narzędzia i wolontariat.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" loading={busy} onClick={() => demo('ngo')}><HeartHandshake className="h-4 w-4" /> Wejdź jako organizacja (demo)</Button>
                <Button size="sm" variant="outline" loading={busy} onClick={() => demo('business')}><Briefcase className="h-4 w-4" /> Wejdź jako firma (demo)</Button>
              </div>
            </div>
          </div>
          {demoAccounts.length > 0 && <p className="mt-2 text-xs text-navy-500">Twój scenariusz jest zapisany – wrócisz do miejsca, w którym skończyłeś. Reset jest w menu konta.</p>}
        </div>
      )}
    </div>
  )
}
