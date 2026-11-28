import { useNavigate } from 'react-router-dom'
import { ArrowRight, Bike, Building2, FileSearch, Handshake, ShieldCheck, Sparkles } from 'lucide-react'
import { Logo } from '@/components/layout/AppLayout'
import { Button, Card } from '@/components/ui'
import { useStore } from '@/store/AppStore'

export default function Welcome() {
  const { loadDemo, startEmpty } = useStore()
  const nav = useNavigate()

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto flex max-w-5xl flex-col px-4 py-8 sm:px-6 md:py-14">
        <Logo />
        <div className="mt-10 grid gap-10 md:mt-16 md:grid-cols-[1.1fr_1fr] md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">Dla małych NGO i inicjatyw oddolnych</p>
            <h1 className="mt-3 text-[clamp(1.875rem,1.3rem+2.2vw,2.625rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-navy">
              Dobre inicjatywy nie powinny przegrywać z papierologią.
            </h1>
            <p className="mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-navy-500 md:text-base">
              ImpactBridge pomaga znaleźć pasujące nabory, zrozumieć wymogi formalne i przygotować mocniejszy wniosek – na podstawie profilu, który wypełniasz tylko raz.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-navy-600">
              {[
                [FileSearch, 'Aktualne nabory z oficjalnych źródeł – z jasnym wyjaśnieniem, czy możecie aplikować'],
                [Sparkles, 'Asystent grantowy, który opiera się na dokumentach naboru i nie wymyśla faktów'],
                [ShieldCheck, 'Kontrola jakości wniosku przed wysłaniem – bez automatycznego składania'],
              ].map(([Icon, text], i) => {
                const I = Icon as typeof FileSearch
                return (
                  <li key={i} className="flex items-start gap-2.5"><I className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />{text as string}</li>
                )
              })}
            </ul>
          </div>

          <div className="space-y-4">
            <Card className="p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-700"><Building2 className="h-5 w-5" /></div>
                <div className="flex-1">
                  <p className="font-semibold text-navy">Zacznij od profilu organizacji</p>
                  <p className="mt-1 text-sm text-navy-500">Cztery krótkie kroki: kim jesteście, co chcecie zrobić, ile potrzebujecie i gdzie działacie. Na tej podstawie dopasujemy nabory i przygotujemy wniosek.</p>
                  <Button className="mt-4 w-full sm:w-auto" onClick={() => { startEmpty(); nav('/profil') }}>
                    Utwórz profil <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-white"><Handshake className="h-5 w-5" /></div>
                <div className="flex-1">
                  <p className="font-semibold text-navy">ImpactBridge Network – organizacje i firmy</p>
                  <p className="mt-1 text-sm text-navy-500">Szukasz partnera, sprzętu albo wolontariuszy? A może jesteś firmą, która chce wspierać projekty społeczne? Załóż konto organizacji lub firmy.</p>
                  <Button variant="secondary" className="mt-4 w-full sm:w-auto" onClick={() => nav('/siec')}>Przejdź do Network <ArrowRight className="h-4 w-4" /></Button>
                </div>
              </div>
            </Card>
            <div className="flex items-start gap-3 rounded-xl border border-navy-100 bg-surface/60 p-4">
              <Bike className="mt-0.5 h-5 w-5 shrink-0 text-navy-400" />
              <div className="flex-1 text-sm text-navy-600">
                <p>Chcesz najpierw zobaczyć, jak to działa? Otwórz przykładowy projekt sąsiedzkiej pracowni rowerowej. Jest oddzielony od Twoich danych, a jego nabory są fikcyjne.</p>
                <button className="mt-2 font-medium text-teal-700 underline-offset-2 hover:underline" onClick={() => { loadDemo(); nav('/') }}>Wypróbuj na przykładowym projekcie</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
