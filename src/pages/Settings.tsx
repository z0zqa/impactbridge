import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bike, Database, Download, RotateCcw, Sparkles, Trash2, Upload, Server } from 'lucide-react'
import { Badge, Button, Card, Modal, PageHeader } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { assistant } from '@/lib/ai'
import { downloadFile } from '@/lib/application'

export default function Settings() {
  const { state, loadDemo, resetAll, notify } = useStore()
  const nav = useNavigate()
  const [confirm, setConfirm] = useState<'reset' | 'demo' | null>(null)

  return (
    <div className="space-y-6">
      <PageHeader title="Ustawienia" description="Zarządzaj danymi aplikacji i sprawdź konfigurację asystenta." />

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-teal-700"><Database className="h-5 w-5" /></div>
          <div className="flex-1">
            <p className="font-semibold text-navy">Dane w tej przeglądarce</p>
            <p className="mt-1 text-sm text-navy-500">W wersji MVP profil, wnioski i ulubione nabory zapisują się lokalnie (localStorage). Nie są wysyłane na żaden serwer. Wyczyszczenie danych przeglądarki usunie je.</p>
            <p className="mt-2 text-sm text-navy-600">Profil: <b>{state.profile ? 'zapisany' : 'brak'}</b> · Wnioski: <b>{state.applications.length}</b> · Ulubione: <b>{state.favorites.length}</b></p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => { downloadFile('impactbridge-dane.json', JSON.stringify(state, null, 2), 'application/json'); notify('Pobrano kopię danych') }}><Download className="h-4 w-4" /> Pobierz kopię danych (.json)</Button>
              <Button variant="outline" size="sm" onClick={() => setConfirm('demo')}><Bike className="h-4 w-4" /> Wczytaj scenariusz demo</Button>
              <Button variant="danger" size="sm" onClick={() => setConfirm('reset')}><Trash2 className="h-4 w-4" /> Usuń wszystkie dane</Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><Sparkles className="h-5 w-5" /></div>
          <div className="flex-1">
            <p className="font-semibold text-navy">Asystent AI</p>
            <p className="mt-1 text-sm text-navy-600">Aktywny dostawca: <Badge tone={assistant.isDemo ? 'violet' : 'teal'}>{assistant.label}</Badge></p>
            <p className="mt-2 text-sm text-navy-500">Model AI nie jest podłączony. Integracja z modelem językowym odbywa się wyłącznie przez bezpieczny backend (np. funkcję serwerową), który przechowuje klucz API. Frontend zna tylko adres własnego backendu (<code className="rounded bg-navy-50 px-1">VITE_ASSISTANT_ENDPOINT</code>).</p>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-navy-700"><Server className="h-5 w-5" /></div>
          <div className="flex-1">
            <p className="font-semibold text-navy">Planowane integracje</p>
            <ul className="mt-2 space-y-1.5 text-sm text-navy-600">
              <li>• Logowanie i baza danych (Supabase) – synchronizacja profilu między urządzeniami.</li>
              <li>• Baza zweryfikowanych naborów z oficjalnym źródłem, dokumentacją i datą weryfikacji.</li>
              <li>• Analiza regulaminów i formularzy wniosków (parsowanie dokumentów).</li>
              <li>• Współpraca NGO–biznes i NGO–NGO (kolejne moduły, poza MVP).</li>
            </ul>
          </div>
        </div>
      </Card>

      <Card className="p-5 text-sm text-navy-500">
        <p className="flex items-center gap-2 font-semibold text-navy"><Upload className="h-4 w-4" /> O wersji demonstracyjnej</p>
        <p className="mt-2">Wszystkie nabory, grantodawcy i dokumenty w aplikacji są fikcyjne i służą wyłącznie prezentacji działania produktu. Nie należy na ich podstawie podejmować decyzji.</p>
      </Card>

      <Modal open={confirm === 'reset'} onClose={() => setConfirm(null)} title="Usunąć wszystkie dane?"
        footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Anuluj</Button><Button variant="danger" onClick={() => { resetAll(); setConfirm(null); nav('/') }}><Trash2 className="h-4 w-4" /> Usuń dane</Button></>}>
        <p className="text-sm text-navy-600">Profil, wszystkie wersje robocze wniosków i ulubione zostaną usunięte z tej przeglądarki. Tej operacji nie można cofnąć.</p>
      </Modal>
      <Modal open={confirm === 'demo'} onClose={() => setConfirm(null)} title="Wczytać scenariusz demo?"
        footer={<><Button variant="ghost" onClick={() => setConfirm(null)}>Anuluj</Button><Button onClick={() => { loadDemo(); setConfirm(null); notify('Wczytano scenariusz demo'); nav('/') }}><RotateCcw className="h-4 w-4" /> Wczytaj</Button></>}>
        <p className="text-sm text-navy-600">Obecne dane (profil i wnioski) zostaną zastąpione profilem przykładowej inicjatywy „Sąsiedzka Pracownia Rowerowa”.</p>
      </Modal>
    </div>
  )
}
