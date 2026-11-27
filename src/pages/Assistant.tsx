import { Link } from 'react-router-dom'
import { ArrowRight, FileText, ListChecks, SearchCheck, ShieldCheck, Sparkles, UserRound, Wand2 } from 'lucide-react'
import { OPPORTUNITIES, getOpportunity } from '@/data/opportunities'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, PageHeader, Progress, ScoreRing } from '@/components/ui'
import { EligibilityBadge, SourceLegend } from '@/components/domain'
import { PracticesLibrary } from '@/components/PracticesLibrary'
import { useStore } from '@/store/AppStore'
import { assistant } from '@/lib/ai'
import { draftContext } from '@/forms'

const ACTIONS = [
  { icon: UserRound, title: 'Uzupełnij z profilu', text: 'Wstawia do sekcji informacje, które już podałeś w profilu organizacji – bez zmian i dopisków.' },
  { icon: Wand2, title: 'Przygotuj propozycję odpowiedzi', text: 'Tworzy uporządkowany szkic na podstawie profilu, projektu i wymogów naboru. Braki oznacza znacznikami.' },
  { icon: ListChecks, title: 'Sprawdź wymagania', text: 'Porównuje odpowiedź z wytycznymi sekcji i kryteriami oceny programu.' },
  { icon: SearchCheck, title: 'Wskaż braki', text: 'Wyszukuje brakujące dane, niepotwierdzone twierdzenia i liczby, brakujące załączniki oraz pominięte kryteria.' },
]

const RULES = [
  'Nie wymyśla doświadczenia, beneficjentów, rezultatów, statystyk, finansów ani partnerstw.',
  'Nie zakłada, że spełniasz wymóg formalny, jeśli brakuje informacji.',
  'Nie tworzy zasad naboru – korzysta wyłącznie z danych regulaminu.',
  'Oddziela treści z profilu od propozycji AI i oznacza je etykietami.',
  'Oznacza niepotwierdzone informacje jako „Wymaga weryfikacji”.',
  'Nigdy nie składa wniosku automatycznie.',
  'Stosuje dobre praktyki z publicznych poradników i zawsze podaje ich źródło.',
]

export default function Assistant() {
  const { state, matches } = useStore()
  const drafts = [...state.applications].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const suggestions = OPPORTUNITIES.filter((o) => o.status !== 'zamkniety' && matches[o.id] && matches[o.id].eligibility !== 'niespelnione' && !state.applications.some((a) => a.opportunityId === o.id))
    .sort((a, b) => matches[b.id].score - matches[a.id].score).slice(0, 3)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Asystent AI"
        description="Pomaga przygotować wniosek na podstawie profilu i wymogów konkretnego naboru. Wszystkie treści możesz edytować – to Ty decydujesz, co trafi do wniosku."
        eyebrow={<Badge tone={assistant.isDemo ? 'violet' : 'teal'} icon={<Sparkles className="h-3.5 w-3.5" />}>{assistant.label}</Badge>}
      />

      <Card className="flex flex-col gap-3 p-5 md:flex-row md:items-center">
        <div className="flex-1">
          <p className="font-semibold text-navy">Baza treści projektu</p>
          <p className="mt-0.5 text-sm text-navy-500">Każdy grantodawca ma inny formularz. Dlatego projekt opisujesz raz – w blokach treści i budżecie – a asystent składa z nich pola konkretnego formularza, pilnując limitów znaków i układu tabel.</p>
        </div>
        <Link to="/baza"><Button variant="outline">Otwórz bazę treści</Button></Link>
      </Card>

      {assistant.isDemo && (
        <Card className="border-violet-200 bg-violet-50/60 p-5 text-sm text-violet-900">
          <p className="font-semibold">Asystent działa w trybie demonstracyjnym</p>
          <p className="mt-1">Nie jest połączony z modelem językowym. Propozycje powstają z przejrzystych szablonów wypełnianych danymi z profilu i regulaminu naboru. Aplikacja jest przygotowana do podłączenia prawdziwego modelu AI przez bezpieczny backend – klucz API nigdy nie trafia do przeglądarki.</p>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Twoje wnioski</CardTitle></CardHeader>
          <CardContent>
            {drafts.length === 0 ? (
              <p className="text-sm text-navy-500">Nie masz jeszcze wniosków. Wybierz nabór poniżej lub w wyszukiwarce.</p>
            ) : (
              <ul className="divide-y divide-navy-100">
                {drafts.map((a) => {
                  const pr = draftContext(a, state).progress
                  return (
                    <li key={a.id} className="flex items-center gap-3 py-3">
                      <FileText className="h-5 w-5 shrink-0 text-navy-300" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-navy">{a.title}</p>
                        <p className="truncate text-xs text-navy-500">{getOpportunity(a.opportunityId)?.name}</p>
                        <Progress value={pr.pct} className="mt-1.5 h-1.5" />
                      </div>
                      <Link to={`/wnioski/${a.id}`}><Button size="sm" variant="outline">Otwórz</Button></Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Rozpocznij nowy wniosek</CardTitle><p className="text-xs text-navy-400">Najtrafniejsze nabory bez niespełnionych wymogów (dane demo)</p></CardHeader>
          <CardContent>
            {!state.profile ? (
              <p className="text-sm text-navy-500">Najpierw <Link to="/profil" className="text-teal-700 underline">uzupełnij profil</Link>.</p>
            ) : suggestions.length === 0 ? (
              <p className="text-sm text-navy-500">Brak kolejnych propozycji. <Link to="/finansowanie" className="text-teal-700 underline">Przeglądaj wszystkie nabory</Link>.</p>
            ) : (
              <ul className="divide-y divide-navy-100">
                {suggestions.map((o) => (
                  <li key={o.id} className="flex items-center gap-3 py-3">
                    <ScoreRing value={matches[o.id].score} size={44} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-navy">{o.name}</p>
                      <EligibilityBadge value={matches[o.id].eligibility} className="mt-1" />
                    </div>
                    <Link to={`/finansowanie/${o.id}`}><Button size="sm" variant="ghost">Wybierz <ArrowRight className="h-4 w-4" /></Button></Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-navy">Co potrafi asystent</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ACTIONS.map((a) => (
            <Card key={a.title} className="p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-teal-700"><a.icon className="h-5 w-5" /></div>
              <p className="mt-3 font-semibold text-navy">{a.title}</p>
              <p className="mt-1 text-sm text-navy-500">{a.text}</p>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <p className="flex items-center gap-2 font-semibold text-navy"><ShieldCheck className="h-5 w-5 text-teal-600" /> Zasady bezpieczeństwa asystenta</p>
          <ul className="mt-3 space-y-2 text-sm text-navy-600">{RULES.map((r) => <li key={r} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />{r}</li>)}</ul>
        </Card>
        <Card className="p-5">
          <p className="font-semibold text-navy">Jak rozróżniamy źródła informacji</p>
          <p className="mb-3 mt-1 text-sm text-navy-500">Każda treść we wniosku ma widoczne oznaczenie pochodzenia i statusu.</p>
          <SourceLegend />
          <div className="mt-4 space-y-1.5 text-sm text-navy-600">
            <p><span className="mark-fill">[UZUPEŁNIJ: …]</span> – informacja, której brakuje w profilu.</p>
            <p><span className="mark-verify">[DO WERYFIKACJI: …]</span> – twierdzenie wymagające potwierdzenia.</p>
          </div>
        </Card>
      </div>
      <div id="praktyki"><PracticesLibrary /></div>
    </div>
  )
}
