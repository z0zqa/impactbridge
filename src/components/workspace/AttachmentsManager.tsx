import { locale } from '@/lib/edition'
import { useEffect, useState } from 'react'
import { Download, FileText, Handshake, Paperclip, Trash2, Upload } from 'lucide-react'
import type { ApplicationDraft, AttachmentItem, AttachmentState, AttachmentStatus, Opportunity } from '@/types'
import { Badge, Button, Card, Select, Textarea } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { deleteFile, extractIdentifiers, getFile, listFiles, saveFile, type StoredFileMeta } from '@/lib/files'
import { cn } from '@/lib/format'

export const ATTACHMENT_LABELS: Record<AttachmentState, string> = {
  wymagany: 'Wymagany', opcjonalny: 'Opcjonalny', dodany: 'Dodany', brak: 'Brak', wymaga_aktualizacji: 'Wymaga aktualizacji', nie_dotyczy: 'Nie dotyczy',
}
const LEGACY: Record<AttachmentState, AttachmentStatus> = { wymagany: 'brak', opcjonalny: 'brak', dodany: 'gotowy', brak: 'brak', wymaga_aktualizacji: 'brak', nie_dotyczy: 'nie_dotyczy' }

export const OFFICIAL_FORM_ID = 'formularz-oficjalny'

export function attachmentList(o: Opportunity, d: ApplicationDraft) {
  const list = o.requiredDocuments.map((r) => ({ id: r.id, name: r.name, mandatory: r.mandatory, note: r.note }))
  if (d.attachmentItems?.[OFFICIAL_FORM_ID]) list.push({ id: OFFICIAL_FORM_ID, name: 'Oficjalny formularz naboru (wgrany przez użytkownika)', mandatory: false, note: 'Plik referencyjny – porównaj z nim pola szablonu.' })
  return list
}

export function attachmentState(d: ApplicationDraft, id: string, mandatory: boolean): AttachmentState {
  const it = d.attachmentItems?.[id]
  if (it) return it.status
  const legacy = d.attachments[id]
  if (legacy === 'gotowy') return 'dodany'
  if (legacy === 'nie_dotyczy') return 'nie_dotyczy'
  return mandatory ? 'wymagany' : 'opcjonalny'
}

/** Brakujące załączniki obowiązkowe (do licznika w nagłówku wniosku). */
export function missingMandatory(o: Opportunity, d: ApplicationDraft) {
  return attachmentList(o, d).filter((a) => a.mandatory && !['dodany', 'nie_dotyczy'].includes(attachmentState(d, a.id, a.mandatory))).length
}

export function AttachmentsManager({ d, o, upd, partnerNeeded }: { d: ApplicationDraft; o: Opportunity; upd: (fn: (x: ApplicationDraft) => ApplicationDraft) => void; partnerNeeded: boolean }) {
  const { state, saveProfile, notify } = useStore()
  const [files, setFiles] = useState<Record<string, StoredFileMeta[]>>({})
  const [offer, setOffer] = useState<{ krs?: string; nip?: string; regon?: string } | null>(null)
  const list = attachmentList(o, d)
  const key = JSON.stringify(d.attachmentItems ?? {})

  useEffect(() => {
    let alive = true
    Promise.all(Object.entries(d.attachmentItems ?? {}).map(async ([id, it]) => [id, await listFiles(it.fileIds)] as const)).then((x) => alive && setFiles(Object.fromEntries(x)))
    return () => { alive = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  const setItem = (id: string, patch: Partial<AttachmentItem>, mandatory: boolean) => upd((x) => {
    const cur = x.attachmentItems?.[id] ?? { status: attachmentState(x, id, mandatory), fileIds: [] }
    const next = { ...cur, ...patch }
    return { ...x, attachmentItems: { ...(x.attachmentItems ?? {}), [id]: next }, attachments: { ...x.attachments, [id]: LEGACY[next.status] } }
  })

  async function upload(id: string, mandatory: boolean, file: File) {
    try {
      const meta = await saveFile(file)
      const cur = d.attachmentItems?.[id]
      setItem(id, { fileIds: [...(cur?.fileIds ?? []), meta.id], status: 'dodany' }, mandatory)
      notify(`Dodano plik „${file.name}” – status „Dodany” nie oznacza, że dokument zweryfikowano`, 'info')
      const ids = await extractIdentifiers(file)
      const p = state.profile
      if (ids && p && ((ids.krs && ids.krs !== p.registrationNumber) || (ids.nip && ids.nip !== p.nip) || (ids.regon && ids.regon !== p.regon))) setOffer(ids)
    } catch (e) { notify((e as Error).message, 'warn') }
  }

  return (
    <Card>
      <div className="border-b border-navy-100 p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-navy"><Paperclip className="h-5 w-5 text-teal-600" /> Załączniki</h2>
        <p className="mt-1 text-sm text-navy-600">Lista z wymagań naboru. Pliki zapisują się tylko w tej przeglądarce. Dodanie pliku nie oznacza, że dokument jest poprawny – sprawdź go z regulaminem.</p>
      </div>
      {offer && (
        <div className="mx-5 mt-4 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
          W pliku znaleziono dane: {[offer.krs && `KRS ${offer.krs}`, offer.nip && `NIP ${offer.nip}`, offer.regon && `REGON ${offer.regon}`].filter(Boolean).join(', ')}. Przenieść do profilu?
          <div className="mt-2 flex gap-2">
            <Button size="sm" onClick={() => { const p = state.profile!; saveProfile({ ...p, registrationNumber: offer.krs ?? p.registrationNumber, nip: offer.nip ?? p.nip, regon: offer.regon ?? p.regon }); setOffer(null); notify('Zaktualizowano profil') }}>Przenieś do profilu</Button>
            <Button size="sm" variant="ghost" onClick={() => setOffer(null)}>Nie</Button>
          </div>
        </div>
      )}
      <ul className="divide-y divide-navy-100 px-5">
        {list.length === 0 && <li className="py-4 text-sm text-navy-500">Nabór nie określa załączników w dostępnych danych.</li>}
        {list.map((a) => {
          const st = attachmentState(d, a.id, a.mandatory)
          const fl = files[a.id] ?? []
          return (
            <li key={a.id} className="py-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm">
                  <p className="font-medium text-navy"><FileText className="mr-1 inline h-4 w-4 text-navy-400" />{a.name} {a.mandatory ? <Badge tone="red" className="ml-1">Obowiązkowy</Badge> : <Badge className="ml-1">Opcjonalny</Badge>}</p>
                  {a.note && <p className="text-navy-500">{a.note}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-navy-200 px-2.5 py-1.5 text-xs font-medium text-navy hover:bg-navy-50">
                    <Upload className="h-3.5 w-3.5" /> Dodaj plik
                    <input type="file" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(a.id, a.mandatory, f); e.target.value = '' }} aria-label={`Dodaj plik: ${a.name}`} />
                  </label>
                  <Select value={st} onChange={(e) => setItem(a.id, { status: e.target.value as AttachmentState }, a.mandatory)} className={cn('w-48', st === 'dodany' ? 'border-teal-300 text-teal-800' : (st === 'wymagany' || st === 'brak') && a.mandatory ? 'border-red-200 text-red-700' : st === 'wymaga_aktualizacji' ? 'border-amber-300 text-amber-800' : '')} aria-label={`Status: ${a.name}`}>
                    {(Object.keys(ATTACHMENT_LABELS) as AttachmentState[]).map((k) => <option key={k} value={k}>{ATTACHMENT_LABELS[k]}</option>)}
                  </Select>
                </div>
              </div>
              {fl.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {fl.map((f) => (
                    <li key={f.id} className="flex items-center gap-2 text-xs text-navy-600">
                      <span className="truncate">{f.name} · {(f.size / 1024).toFixed(0)} KB · {new Date(f.addedAt).toLocaleDateString(locale())}</span>
                      <Button size="sm" variant="ghost" onClick={async () => { const x = await getFile(f.id); if (x) { const u = URL.createObjectURL(x.blob); const el = document.createElement('a'); el.href = u; el.download = f.name; el.click(); URL.revokeObjectURL(u) } }} aria-label={`Pobierz ${f.name}`}><Download className="h-3.5 w-3.5" /></Button>
                      <Button size="sm" variant="ghost" onClick={async () => { await deleteFile(f.id); const ids = (d.attachmentItems?.[a.id]?.fileIds ?? []).filter((x) => x !== f.id); setItem(a.id, { fileIds: ids, status: ids.length ? st : a.mandatory ? 'wymagany' : 'opcjonalny' }, a.mandatory) }} aria-label={`Usuń ${f.name}`}><Trash2 className="h-3.5 w-3.5 text-red-600" /></Button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
      {partnerNeeded && (
        <div className="border-t border-navy-100 p-5">
          <label className="flex items-center gap-1.5 text-sm font-medium text-navy" htmlFor="partner"><Handshake className="h-4 w-4 text-violet-600" /> Organizacja partnerska (wymagana dla grup nieformalnych)</label>
          <p className="mb-2 mt-0.5 text-xs text-navy-500">Wpisz tylko organizację, która faktycznie zgodziła się z Wami współpracować.</p>
          <Textarea id="partner" value={d.partnerNote} onChange={(e) => upd((x) => ({ ...x, partnerNote: e.target.value }))} className="min-h-[72px]" placeholder="Nazwa, osoba kontaktowa, status rozmów…" />
        </div>
      )}
    </Card>
  )
}
