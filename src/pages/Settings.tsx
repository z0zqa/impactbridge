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
      <PageHeader title="Ustawienia" description="Twoje dane, prywatność i powiadomienia." />

      {sample && (
        <Card className="flex flex-col gap-3 border-sand-200 bg-sand p-4 sm:flex-row sm:items-center">
          <Bike className="h-5 w-5 shrink-0 text-navy-500" />
          <p className="flex-1 text-sm text-navy-700">Przeglądasz przykładowy projekt. Zmiany w nim nie wpływają na Twoje konto.</p>
          <Button size="sm" variant="outline" onClick={() => { exitSample(); nav('/') }}><LogOut className="h-4 w-4" /> Wróć do swojego konta</Button>
        </Card>
      )}

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-700"><Database className="h-5 w-5" /></div>
          <div className="flex-1">
            <p className="font-semibold text-navy">Twoje dane</p>
            <p className="mt-1 text-sm text-navy-600">Twoje dane są obecnie zapisywane na tym urządzeniu. Synchronizacja między urządzeniami nie jest jeszcze dostępna.</p>
            <p className="mt-1 text-sm text-navy-500">Jeśli wyczyścisz dane przeglądarki albo otworzysz aplikację na innym komputerze, nie zobaczysz tam swojego profilu i wniosków. Dlatego warto co jakiś czas pobrać kopię.</p>
            <p className="mt-2 text-sm text-navy-600">Profil: <b>{state.profile ? 'zapisany' : 'brak'}</b> · Wnioski: <b>{state.applications.length}</b> · Ulubione nabory: <b>{state.favorites.length}</b></p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => { downloadFile(sample ? 'impactbridge-przyklad.json' : 'impactbridge-moje-dane.json', JSON.stringify(state, null, 2), 'application/json'); notify('Pobrano kopię danych') }}><Download className="h-4 w-4" /> Pobierz kopię danych</Button>
              <Button variant="danger" size="sm" onClick={() => setConfirm('reset')}><Trash2 className="h-4 w-4" /> {sample ? 'Zacznij przykład od nowa' : 'Usuń moje dane'}</Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-navy-700"><ShieldCheck className="h-5 w-5" /></div>
          <div className="flex-1 text-sm text-navy-600">
            <p className="font-semibold text-navy">Prywatność</p>
            <ul className="mt-2 space-y-1.5">
              <li>• Profil organizacji w module grantowym i treść wniosków nie trafiają do żadnej bazy danych na serwerze.</li>
              <li>• W module Network profil organizacji lub firmy, ogłoszenia, zaproszenia i wiadomości są zapisywane na serwerze – tak, aby widziały je inne organizacje. Adres e-mail pokazujemy tylko partnerom.</li>
              <li>• Gdy korzystasz z wyszukiwania naborów lub asystenta, potrzebne informacje (np. opis projektu, pytanie) są przesyłane do naszego serwera wyłącznie w celu przygotowania odpowiedzi.</li>
              <li>• Nie składamy wniosków w Twoim imieniu. Każdy dokument pobierasz i wysyłasz samodzielnie.</li>
              <li>• Nie wpisuj do aplikacji danych osobowych uczestników (np. PESEL) – nie są potrzebne do przygotowania wniosku.</li>
            </ul>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><Bell className="h-5 w-5" /></div>
          <div className="flex-1 text-sm text-navy-600">
            <p className="font-semibold text-navy">Przypomnienia</p>
            <p className="mt-1 text-navy-500">Przypomnienia pokazujemy na stronie głównej, gdy otworzysz aplikację. Nie wysyłamy e-maili.</p>
            <label className="mt-3 flex flex-wrap items-center gap-2">Przypominaj o terminach zapisanych naborów i wniosków
              <select className="rounded-lg border border-navy-200 bg-surface px-2 py-1 text-navy" value={prefs.deadlineReminderDays} onChange={(e) => setPrefs({ deadlineReminderDays: Number(e.target.value) })}>
                <option value={0}>nie przypominaj</option><option value={7}>7 dni wcześniej</option><option value={14}>14 dni wcześniej</option><option value={30}>30 dni wcześniej</option>
              </select>
            </label>
            <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={prefs.notifyChanges} onChange={(e) => setPrefs({ notifyChanges: e.target.checked })} /> Informuj o zmianach w zapisanych naborach (np. przesunięty termin)</label>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><SunMoon className="h-5 w-5" /></div>
          <div className="flex-1 text-sm text-navy-600">
            <p className="font-semibold text-navy">Wygląd</p>
            <p className="mt-1 text-navy-500">Wybór dotyczy tego urządzenia.</p>
            <div role="radiogroup" aria-label="Wygląd" className="mt-3 grid w-full max-w-sm grid-cols-3 rounded-full bg-navy-50 p-1">
              {([['system', 'Systemowy', Monitor], ['light', 'Jasny', Sun], ['dark', 'Ciemny', Moon]] as const).map(([v, label, Icon]) => (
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
              <p className="font-semibold text-navy">Przykładowy projekt</p>
              <p className="mt-1">Możesz zobaczyć, jak działa aplikacja, na przykładzie fundacji, która prowadzi zajęcia ruchowe i profilaktykę dla seniorów, albo sąsiedzkiej pracowni rowerowej. Przykłady są oddzielone od Twoich danych, a ich organizacje i nabory są fikcyjne.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => nav('/demo/srebrny-krok')}>Uruchom demo: Srebrny Krok</Button>
                <Button size="sm" variant="outline" onClick={() => { loadDemo('rower'); notify('Otwarto przykład: pracownia rowerowa'); nav('/') }}>Przykład: pracownia rowerowa</Button>
                <Button size="sm" variant="ghost" onClick={() => { enterSample(); nav('/') }}>Wróć do ostatniego przykładu</Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card className="p-5">
        <p className="font-semibold text-navy">O ImpactBridge</p>
        <p className="mt-1 text-sm leading-relaxed text-navy-600">Aplikacja powstała podczas II edycji Ideathonu (28 listopada 2026). Zespół udostępnia ją bezpłatnie organizacjom pozarządowym, grupom nieformalnym, szkołom, instytucjom publicznym i projektom społecznym – na licencji niekomercyjnej (PolyForm Noncommercial 1.0.0). Komercyjne wykorzystanie, także przerobionych wersji, nie jest dozwolone.</p>
        <p className="mt-2 text-sm"><a href="https://github.com/z0zqa/ideathon/blob/claude/amazing-maxwell-pvq06w/NOTICE.md" target="_blank" rel="noreferrer noopener" className="font-medium text-teal-700 underline-offset-2 hover:underline">Licencja i informacje prawne</a><span className="sr-only"> (otwiera się w nowej karcie)</span></p>
      </Card>

      <p className="text-right text-xs text-navy-400"><Link to="/admin" className="hover:text-navy-600">Panel administratora</Link></p>

      <Modal open={confirm === 'reset'} onClose={() => setConfirm(null)} title={sample ? 'Zacząć przykład od nowa?' : 'Usunąć Twoje dane?'}
        footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Anuluj</Button><Button variant="danger" onClick={() => { resetAll(); setConfirm(null); if (sample) loadDemo(); nav('/') }}><Trash2 className="h-4 w-4" /> {sample ? 'Zacznij od nowa' : 'Usuń dane'}</Button></>}>
        <p className="text-sm text-navy-600">{sample ? 'Zmiany w przykładowym projekcie zostaną usunięte. Twoje konto pozostanie bez zmian.' : 'Profil, wszystkie wersje robocze wniosków i ulubione nabory zostaną usunięte z tego urządzenia. Tej operacji nie można cofnąć – jeśli chcesz, najpierw pobierz kopię danych.'}</p>
      </Modal>
    </div>
  )
}
