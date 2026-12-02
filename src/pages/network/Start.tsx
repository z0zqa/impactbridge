import { tr } from '@/lib/edition'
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
    try { await createAccount(kind, profile); notify(kind === 'ngo' ? tr('Konto organizacji gotowe.', 'Organisation account ready.') : tr('Konto firmy gotowe.', 'Company account ready.')); nav('/siec') } catch (e) { notify((e as Error).message, 'warn') } finally { setBusy(false) }
  }
  async function demo(role: AccountKind, demoCase: 'rower' | 'senior' = 'rower') {
    setBusy(true)
    try { await startDemo(role, false, demoCase); nav('/siec') } catch (e) { notify((e as Error).message, 'warn') } finally { setBusy(false) }
  }

  return (
    <div>
      <PageHeader eyebrow={<Badge tone="teal" icon={<Users className="h-3 w-3" />}>ImpactBridge Network</Badge>} title={tr('Współpraca organizacji i firm', 'Cooperation between organisations and companies')}
        description={tr('Organizacje publikują, czego potrzebują. Firmy pokazują, jak mogą pomóc: finansowo, sprzętem, wiedzą albo wolontariatem pracowniczym. Organizacje znajdują też siebie nawzajem.', 'Organisations publish what they need. Companies show how they can help: money, equipment, expertise or employee volunteering. Organisations also find each other.')} />
      {error && <div className="mb-4"><ErrorNote text={error} retry={reload} /></div>}

      {accounts.length > 0 && !creating && (
        <Card className="mb-6 p-5">
          <p className="font-semibold text-navy">{tr('Twoje konta', 'Your accounts')}</p>
          <ul className="mt-3 divide-y divide-navy-100">{accounts.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-2.5"><KindBadge kind={a.kind} /><span className="flex-1 font-medium text-navy">{a.profile.name}</span><Button size="sm" onClick={() => { switchTo(a.id); nav('/siec') }}>{tr('Przejdź ', 'Go ')}<ArrowRight className="h-4 w-4" /></Button></li>
          ))}</ul>
        </Card>
      )}

      {creating ? (
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between gap-2"><p className="text-lg font-semibold text-navy">{creating === 'ngo' ? tr('Nowe konto organizacji', 'New organisation account') : tr('Nowe konto firmy', 'New company account')}</p><Button variant="ghost" size="sm" onClick={() => setCreating(null)}>{tr('Wróć', 'Back')}</Button></div>
          {creating === 'ngo' && gp?.name && <p className="mb-4 rounded-lg bg-mint/60 px-3 py-2 text-sm text-teal-900">{tr('Uzupełniliśmy część pól z profilu w module grantowym. Sprawdź je przed zapisaniem.', 'We pre-filled some fields from your grants profile. Check them before saving.')}</p>}
          <ProfileForm compact kind={creating} initial={creating === 'ngo' ? ngoInitial : EMPTY_BUSINESS} busy={busy} submitLabel={tr('Utwórz konto', 'Create account')} onSubmit={(p) => create(creating, p)} />
          <p className="mt-4 text-xs text-navy-500">{tr('Prototyp: konto jest przypisane do tej przeglądarki (bez hasła). Pozostałe pola profilu uzupełnisz później.', 'Prototype: the account is tied to this browser (no password). You can fill in the remaining profile fields later.')}</p>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="flex flex-col p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-teal-700"><HeartHandshake className="h-5 w-5" /></div>
            <p className="mt-3 text-lg font-semibold text-navy">{tr('Jestem organizacją', 'I’m an organisation')}</p>
            <p className="mt-1 flex-1 text-sm text-navy-500">{tr('Fundacja, stowarzyszenie albo inicjatywa nieformalna. Opublikuj prośbę o wsparcie, znajdź firmy i organizacje do współpracy.', 'A foundation, association or informal initiative. Publish a support request and find companies and organisations to work with.')}</p>
            <Button className="mt-4 self-start" onClick={() => setCreating('ngo')}>{tr('Załóż konto organizacji', 'Create an organisation account')}</Button>
          </Card>
          <Card className="flex flex-col p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy text-white"><Briefcase className="h-5 w-5" /></div>
            <p className="mt-3 text-lg font-semibold text-navy">{tr('Jestem firmą', 'I’m a company')}</p>
            <p className="mt-1 flex-1 text-sm text-navy-500">{tr('Pokaż, jak możecie wspierać projekty społeczne. Przeglądaj potrzeby organizacji i zapraszaj do współpracy.', 'Show how you can support social projects. Browse organisations’ needs and invite them to cooperate.')}</p>
            <Button variant="secondary" className="mt-4 self-start" onClick={() => setCreating('business')}>{tr('Załóż konto firmy', 'Create a company account')}</Button>
          </Card>
        </div>
      )}

      {!creating && (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><FlaskConical className="h-4 w-4 text-amber-600" />{tr(' Scenariusze demonstracyjne ', ' Demo scenarios ')}<DemoBadge /></p>
          <p className="mt-1 max-w-3xl text-sm text-navy-600">{tr('Organizacje, firmy i wiadomości w scenariuszach są fikcyjne. Dane są oddzielone od prawdziwych kont i widzisz je tylko Ty.', 'Organisations, companies and messages in the scenarios are fictional. The data is kept separate from real accounts and only you can see it.')}</p>
          <div className="mt-4 grid gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
              <p className="font-semibold text-navy">{tr('Fundacja Srebrny Krok – ruch i profilaktyka dla seniorów', 'Fundacja Srebrny Krok – exercise and health for older people')}</p>
              <p className="mt-1 text-sm text-navy-600">{tr('Fundacja z warszawskiej Pragi szuka partnerów do zajęć ruchowych dla seniorów (budżet ilustracyjny 40 000 zł). Fikcyjny sklep sportowy Kijki i Kroki oferuje kijki do nordic walking, instruktora i wolontariat.', 'A foundation from Warsaw’s Praga district looks for partners for exercise classes for older people (illustrative budget PLN 40,000). The fictional sports shop Kijki i Kroki offers nordic-walking poles, an instructor and volunteering.')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" loading={busy} onClick={() => demo('ngo', 'senior')}><HeartHandshake className="h-4 w-4" />{tr(' Wejdź jako fundacja (demo)', ' Enter as the foundation (demo)')}</Button>
                <Button size="sm" variant="outline" loading={busy} onClick={() => demo('business', 'senior')}><Briefcase className="h-4 w-4" />{tr(' Wejdź jako Kijki i Kroki (demo)', ' Enter as Kijki i Kroki (demo)')}</Button>
              </div>
            </div>
            <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
              <p className="font-semibold text-navy">{tr('Sąsiedzka Pracownia Rowerowa – kiosk naprawczy', 'Neighbourhood Bike Workshop – repair kiosk')}</p>
              <p className="mt-1 text-sm text-navy-600">{tr('Grupa sąsiadów zamienia nieużywany kiosk w darmową pracownię rowerową dla dzieci 8–14 lat. Fikcyjna firma oferuje narzędzia i wolontariat.', 'A group of neighbours turns an unused kiosk into a free bike workshop for children aged 8–14. A fictional company offers tools and volunteering.')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" loading={busy} onClick={() => demo('ngo')}><HeartHandshake className="h-4 w-4" />{tr(' Wejdź jako organizacja (demo)', ' Enter as the organisation (demo)')}</Button>
                <Button size="sm" variant="outline" loading={busy} onClick={() => demo('business')}><Briefcase className="h-4 w-4" />{tr(' Wejdź jako firma (demo)', ' Enter as the company (demo)')}</Button>
              </div>
            </div>
          </div>
          {demoAccounts.length > 0 && <p className="mt-2 text-xs text-navy-500">{tr('Twój scenariusz jest zapisany – wrócisz do miejsca, w którym skończyłeś. Reset jest w menu konta.', 'Your scenario is saved – you will return where you left off. Reset is in the account menu.')}</p>}
        </div>
      )}
    </div>
  )
}
