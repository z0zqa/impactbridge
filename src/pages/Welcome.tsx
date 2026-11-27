import { useNavigate } from 'react-router-dom'
import { ArrowRight, Bike, Building2, CheckCircle2, FileSearch, ShieldCheck, Sparkles } from 'lucide-react'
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
            <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-navy md:text-[42px]">
              Dobre inicjatywy nie powinny przegrywać z papierologią.
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-navy-500 md:text-base">
              ImpactBridge pomaga znaleźć pasujące nabory, zrozumieć wymogi formalne i przygotować mocniejszy wniosek – na podstawie profilu, który wypełniasz tylko raz.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-navy-600">
              {[
                [FileSearch, 'Dopasowanie naborów z jawnym uzasadnieniem i osobną oceną wymogów formalnych'],
                [Sparkles, 'Asystent wniosku, który nie wymyśla faktów i oznacza braki'],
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
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-700"><Bike className="h-5 w-5" /></div>
                <div className="flex-1">
                  <p className="font-semibold text-navy">Scenariusz demonstracyjny</p>
                  <p className="mt-1 text-sm text-navy-500">
                    Czworo sąsiadów chce zamienić nieużywany kiosk w darmową pracownię rowerową dla dzieci. Potrzebują ok. 35 000 zł i nie wiedzą, czy mogą aplikować jako grupa nieformalna.
                  </p>
                  <Button className="mt-4 w-full sm:w-auto" onClick={() => { loadDemo(); nav('/') }}>
                    Uruchom scenariusz demo <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-navy-700"><Building2 className="h-5 w-5" /></div>
                <div className="flex-1">
                  <p className="font-semibold text-navy">Utwórz profil swojej inicjatywy</p>
                  <p className="mt-1 text-sm text-navy-500">Przejdź przez 4 krótkie kroki. W każdym kroku możesz też wstawić przykładowe dane.</p>
                  <Button variant="outline" className="mt-4 w-full sm:w-auto" onClick={() => { startEmpty(); nav('/profil') }}>
                    Zacznij od pustego profilu
                  </Button>
                </div>
              </div>
            </Card>
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              Wersja demonstracyjna: wszystkie nabory są fikcyjne, a asystent działa na szablonach (bez modelu AI). Dane zapisują się wyłącznie w Twojej przeglądarce.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
