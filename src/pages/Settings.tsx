import { tr } from '@/lib/edition'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, Bike, Database, Download, LogOut, Monitor, Moon, ShieldCheck, Sun, SunMoon, Trash2 } from 'lucide-react'
import { getThemePref, setThemePref, type ThemePref } from '@/lib/theme'
import { cn } from '@/lib/format'
import { Button, Card, Modal, PageHeader } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { downloadFile } from '@/lib/application'
import { DEFAULT_PREFS } from '@/lib/storage'

/** Ustawienia – prostym językiem: gdzie są dane, eksport, usuwanie, prywatność, powiadomienia, przykładowy projekt. */
export default function Settings() {
  const { state, workspace, loadDemo, enterSample, exitSample, resetAll, notify, setPrefs } = useStore()
  const nav = useNavigate()
  const [confirm, setConfirm] = useState<'reset' | null>(null)
  const [theme, setTheme] = useState<ThemePref>(getThemePref)
  const prefs = { ...DEFAULT_PREFS, ...state.prefs }
  const sample = workspace === 'sample'

  return (
    <div className="space-y-6">
      <PageHeader title={tr('Ustawienia', 'Settings')} description={tr('Twoje dane, prywatność i powiadomienia.', 'Your data, privacy and notifications.')} />

      {sample && (
        <Card className="flex flex-col gap-3 border-sand-200 bg-sand p-4 sm:flex-row sm:items-center">
          <Bike className="h-5 w-5 shrink-0 text-navy-500" />
          <p className="flex-1 text-sm text-navy-700">{tr('Przeglądasz przykładowy projekt. Zmiany w nim nie wpływają na Twoje konto.', 'You are viewing the sample project. Changes do not affect your account.')}</p>
          <Button size="sm" variant="outline" onClick={() => { exitSample(); nav('/') }}><LogOut className="h-4 w-4" />{tr(' Wróć do swojego konta', ' Back to your account')}</Button>
        </Card>
      )}

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-700"><Database className="h-5 w-5" /></div>
          <div className="flex-1">
            <p className="font-semibold text-navy">{tr('Twoje dane', 'Your data')}</p>
            <p className="mt-1 text-sm text-navy-600">{tr('Twoje dane są obecnie zapisywane na tym urządzeniu. Synchronizacja między urządzeniami nie jest jeszcze dostępna.', 'Your data is currently saved on this device. Syncing between devices is not available yet.')}</p>
            <p className="mt-1 text-sm text-navy-500">{tr('Jeśli wyczyścisz dane przeglądarki albo otworzysz aplikację na innym komputerze, nie zobaczysz tam swojego profilu i wniosków. Dlatego warto co jakiś czas pobrać kopię.', 'If you clear your browser data or open the app on another computer, your profile and applications won’t be there. It is worth downloading a copy from time to time.')}</p>
            <p className="mt-2 text-sm text-navy-600">{tr('Profil', 'Profile')}: <b>{state.profile ? tr('zapisany', 'saved') : tr('brak', 'none')}</b>{tr(' · Wnioski: ', ' · Applications: ')}<b>{state.applications.length}</b>{tr(' · Ulubione nabory: ', ' · Starred calls: ')}<b>{state.favorites.length}</b></p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => { downloadFile(sample ? 'impactbridge-przyklad.json' : 'impactbridge-moje-dane.json', JSON.stringify(state, null, 2), 'application/json'); notify(tr('Pobrano kopię danych', 'Data copy downloaded')) }}><Download className="h-4 w-4" />{tr(' Pobierz kopię danych', ' Download a copy of your data')}</Button>
              <Button variant="danger" size="sm" onClick={() => setConfirm('reset')}><Trash2 className="h-4 w-4" /> {sample ? tr('Zacznij przykład od nowa', 'Restart the example') : tr('Usuń moje dane', 'Delete my data')}</Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-navy-700"><ShieldCheck className="h-5 w-5" /></div>
          <div className="flex-1 text-sm text-navy-600">
            <p className="font-semibold text-navy">{tr('Prywatność', 'Privacy')}</p>
            <ul className="mt-2 space-y-1.5">
              <li>{tr('• Profil organizacji w module grantowym i treść wniosków nie trafiają do żadnej bazy danych na serwerze.', '• The organisation profile in the grants module and application content are not stored in any server database.')}</li>
              <li>{tr('• W module Network profil organizacji lub firmy, ogłoszenia, zaproszenia i wiadomości są zapisywane na serwerze – tak, aby widziały je inne organizacje. Adres e-mail pokazujemy tylko partnerom.', '• In the Network module, organisation or company profiles, requests, invitations and messages are saved on the server so that other organisations can see them. E-mail addresses are shown to partners only.')}</li>
              <li>{tr('• Gdy korzystasz z wyszukiwania naborów lub asystenta, potrzebne informacje (np. opis projektu, pytanie) są przesyłane do naszego serwera wyłącznie w celu przygotowania odpowiedzi.', '• When you use call search or the assistant, the necessary information (e.g. project description, question) is sent to our server only to prepare the answer.')}</li>
              <li>{tr('• Nie składamy wniosków w Twoim imieniu. Każdy dokument pobierasz i wysyłasz samodzielnie.', '• We never submit applications on your behalf. You download and send every document yourself.')}</li>
              <li>{tr('• Nie wpisuj do aplikacji danych osobowych uczestników (np. PESEL) – nie są potrzebne do przygotowania wniosku.', '• Do not enter participants’ personal data (e.g. national ID numbers) – it is not needed to prepare an application.')}</li>
            </ul>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><Bell className="h-5 w-5" /></div>
          <div className="flex-1 text-sm text-navy-600">
            <p className="font-semibold text-navy">{tr('Przypomnienia', 'Reminders')}</p>
            <p className="mt-1 text-navy-500">{tr('Przypomnienia pokazujemy na stronie głównej, gdy otworzysz aplikację. Nie wysyłamy e-maili.', 'Reminders appear on the dashboard when you open the app. We don’t send e-mails.')}</p>
            <label className="mt-3 flex flex-wrap items-center gap-2">{tr('Przypominaj o terminach zapisanych naborów i wniosków', 'Remind me of deadlines of saved calls and applications')}
              <select className="rounded-lg border border-navy-200 bg-surface px-2 py-1 text-navy" value={prefs.deadlineReminderDays} onChange={(e) => setPrefs({ deadlineReminderDays: Number(e.target.value) })}>
                <option value={0}>{tr('nie przypominaj', 'don’t remind')}</option><option value={7}>{tr('7 dni wcześniej', '7 days before')}</option><option value={14}>{tr('14 dni wcześniej', '14 days before')}</option><option value={30}>{tr('30 dni wcześniej', '30 days before')}</option>
              </select>
            </label>
            <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={prefs.notifyChanges} onChange={(e) => setPrefs({ notifyChanges: e.target.checked })} />{tr(' Informuj o zmianach w zapisanych naborach (np. przesunięty termin)', ' Notify me of changes in saved calls (e.g. a moved deadline)')}</label>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><SunMoon className="h-5 w-5" /></div>
          <div className="flex-1 text-sm text-navy-600">
            <p className="font-semibold text-navy">{tr('Wygląd', 'Appearance')}</p>
            <p className="mt-1 text-navy-500">{tr('Wybór dotyczy tego urządzenia.', 'Applies to this device.')}</p>
            <div role="radiogroup" aria-label={tr('Wygląd', 'Appearance')} className="mt-3 grid w-full max-w-sm grid-cols-3 rounded-full bg-navy-50 p-1">
              {([['system', tr('Systemowy', 'System'), Monitor], ['light', tr('Jasny', 'Light'), Sun], ['dark', tr('Ciemny', 'Dark'), Moon]] as const).map(([v, label, Icon]) => (
                <button key={v} role="radio" aria-checked={theme === v} onClick={() => { setTheme(v); setThemePref(v) }}
                  className={cn('pressable flex min-w-0 items-center justify-center gap-1.5 rounded-full px-2 py-2 text-sm font-medium', theme === v ? 'bg-surface text-navy shadow-card' : 'text-navy-500 hover:text-navy')}>
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {!sample && (
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-700"><Bike className="h-5 w-5" /></div>
            <div className="flex-1 text-sm text-navy-600">
              <p className="font-semibold text-navy">{tr('Przykładowy projekt', 'Sample project')}</p>
              <p className="mt-1">{tr('Możesz zobaczyć, jak działa aplikacja, na przykładzie fundacji, która prowadzi zajęcia ruchowe i profilaktykę dla seniorów, albo sąsiedzkiej pracowni rowerowej. Przykłady są oddzielone od Twoich danych, a ich organizacje i nabory są fikcyjne.', 'See how the app works with the example of a foundation running exercise and health activities for older people, or a neighbourhood bike workshop. Examples are kept separate from your data; their organisations and calls are fictional.')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => nav('/demo/srebrny-krok')}>{tr('Uruchom demo: Srebrny Krok', 'Launch demo: Srebrny Krok')}</Button>
                <Button size="sm" variant="outline" onClick={() => { loadDemo('rower'); notify(tr('Otwarto przykład: pracownia rowerowa', 'Example opened: bike workshop')); nav('/') }}>{tr('Przykład: pracownia rowerowa', 'Example: bike workshop')}</Button>
                <Button size="sm" variant="ghost" onClick={() => { enterSample(); nav('/') }}>{tr('Wróć do ostatniego przykładu', 'Back to the last example')}</Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card className="p-5">
        <p className="font-semibold text-navy">{tr('O ImpactBridge', 'About ImpactBridge')}</p>
        <p className="mt-1 text-sm leading-relaxed text-navy-600">{tr('Aplikacja powstała podczas II edycji Ideathonu (28 listopada 2026). Zespół udostępnia ją bezpłatnie organizacjom pozarządowym, grupom nieformalnym, szkołom, instytucjom publicznym i projektom społecznym – na licencji niekomercyjnej (PolyForm Noncommercial 1.0.0). Komercyjne wykorzystanie, także przerobionych wersji, nie jest dozwolone.', 'The app was created at the 2nd Ideathon (28 November 2026). The team provides it free of charge to NGOs, informal groups, schools, public institutions and social projects under a non-commercial licence (PolyForm Noncommercial 1.0.0). Commercial use, including of modified versions, is not allowed.')}</p>
        <p className="mt-2 text-sm"><a href="https://github.com/z0zqa/ideathon/blob/claude/amazing-maxwell-pvq06w/NOTICE.md" target="_blank" rel="noreferrer noopener" className="font-medium text-teal-700 underline-offset-2 hover:underline">{tr('Licencja i informacje prawne', 'Licence and legal information')}</a><span className="sr-only">{tr(' (otwiera się w nowej karcie)', ' (opens in a new tab)')}</span></p>
      </Card>

      <p className="text-right text-xs text-navy-400"><Link to="/admin" className="hover:text-navy-600">{tr('Panel administratora', 'Admin panel')}</Link></p>

      <Modal open={confirm === 'reset'} onClose={() => setConfirm(null)} title={sample ? tr('Zacząć przykład od nowa?', 'Restart the example?') : tr('Usunąć Twoje dane?', 'Delete your data?')}
        footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>{tr('Anuluj', 'Cancel')}</Button><Button variant="danger" onClick={() => { resetAll(); setConfirm(null); if (sample) loadDemo(); nav('/') }}><Trash2 className="h-4 w-4" /> {sample ? tr('Zacznij od nowa', 'Start over') : tr('Usuń dane', 'Delete data')}</Button></>}>
        <p className="text-sm text-navy-600">{sample ? tr('Zmiany w przykładowym projekcie zostaną usunięte. Twoje konto pozostanie bez zmian.', 'Changes in the sample project will be deleted. Your account stays unchanged.') : tr('Profil, wszystkie wersje robocze wniosków i ulubione nabory zostaną usunięte z tego urządzenia. Tej operacji nie można cofnąć – jeśli chcesz, najpierw pobierz kopię danych.', 'Your profile, all application drafts and starred calls will be deleted from this device. This cannot be undone – download a copy first if you wish.')}</p>
      </Modal>
    </div>
  )
}
