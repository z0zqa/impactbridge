import { useState } from 'react'
import { FileText, Paperclip, Trash2, Wand2 } from 'lucide-react'
import type { OrgProfile } from '@/types'
import { Badge, Button, Select } from '@/components/ui'
import { tr } from '@/lib/edition'
import { deleteFile, saveFile } from '@/lib/files'
import { DOCUMENT_KINDS, documentKindLabel, suggestIdentifiers, type DocumentKind, type IdentifierSuggestion } from '@/lib/org/documents'
import { identifierById } from '@/lib/org/config'
import { getIdentifier, identifierLabel, profileCountry, profileLegalForm, setIdentifier } from '@/lib/org/profile-fields'
import { uid } from '@/lib/format'

const BASE = ((import.meta.env?.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '')

/** Tekst dokumentu: pliki tekstowe w przeglądarce, PDF/DOCX/ODT przez serwer (plik nie jest tam zapisywany). */
async function documentText(file: File): Promise<string> {
  if (/^text\//.test(file.type) || /\.(txt|csv|md)$/i.test(file.name)) return file.text()
  if (!/\.(pdf|docx|odt)$/i.test(file.name)) return ''
  const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] ?? ''); r.onerror = () => rej(r.error); r.readAsDataURL(file) })
  const resp = await fetch(`${BASE}/documents/text`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: file.name, data }) })
  if (!resp.ok) return ''
  return ((await resp.json()) as { text?: string }).text ?? ''
}

/**
 * Dokumenty organizacji przypisane do kraju i formy prawnej. Z treści proponujemy numery do profilu –
 * każda propozycja wymaga zatwierdzenia („Użyj”); nic nie jest zapisywane automatycznie.
 */
export function OrgDocuments({ p, onChange }: { p: OrgProfile; onChange: (n: OrgProfile) => void }) {
  const [kind, setKind] = useState<DocumentKind>('registration_certificate')
  const [busy, setBusy] = useState(false)
  const [suggest, setSuggest] = useState<IdentifierSuggestion[]>([])
  const [info, setInfo] = useState('')
  const docs = p.documents ?? []
  const country = profileCountry(p)

  async function upload(file: File) {
    setBusy(true); setInfo('')
    try {
      const meta = await saveFile(file)
      onChange({ ...p, documents: [...docs, { id: uid(), fileId: meta.id, name: file.name, kind, country, legalForm: profileLegalForm(p)?.id, addedAt: meta.addedAt }] })
      const found = suggestIdentifiers(await documentText(file).catch(() => ''), country).filter((s) => { const d = identifierById(s.identifierId); return d && getIdentifier(p, d) !== s.value })
      setSuggest(found)
      if (!found.length) setInfo(tr('Nie rozpoznano numerów w treści (skany bez warstwy tekstowej nie są odczytywane).', 'No numbers recognised in the content (scans without a text layer are not read).'))
    } catch (e) { setInfo((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-3 md:col-span-2">
      <div>
        <p className="text-sm font-semibold text-navy">{tr('Dokumenty organizacji', 'Organisation documents')}</p>
        <p className="text-xs text-navy-400">{tr('Przechowywane tylko w tej przeglądarce. Wykorzystamy je przy wnioskach i zaproponujemy numery do profilu.', 'Stored only in this browser. Used in applications; we can suggest numbers for your profile.')}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Select value={kind} onChange={(e) => setKind(e.target.value as DocumentKind)} className="w-auto" aria-label={tr('Rodzaj dokumentu', 'Document type')}>
          {DOCUMENT_KINDS.map((d) => <option key={d.id} value={d.id}>{tr(d.pl, d.en)}</option>)}
        </Select>
        <label className="pressable inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-navy-100 px-4 text-sm font-medium text-navy hover:bg-navy-50">
          <Paperclip className="h-4 w-4" />{busy ? tr('Wczytywanie…', 'Loading…') : tr('Dodaj plik', 'Add file')}
          <input type="file" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = '' }} />
        </label>
      </div>
      {docs.length > 0 && (
        <ul className="divide-y divide-navy-100 rounded-xl border border-navy-100 text-sm">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
              <FileText className="h-4 w-4 text-navy-400" /><span className="min-w-0 flex-1 truncate text-navy">{d.name}</span>
              <Badge tone="neutral">{documentKindLabel(d.kind)}</Badge><span className="text-xs text-navy-400">{d.country}</span>
              <button type="button" onClick={() => { void deleteFile(d.fileId).catch(() => {}); onChange({ ...p, documents: docs.filter((x) => x.id !== d.id) }) }} className="pressable rounded p-1 text-navy-400 hover:text-red-700" aria-label={tr('Usuń dokument', 'Remove document')}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      {suggest.length > 0 && (
        <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3 text-sm">
          <p className="flex items-center gap-1.5 font-medium text-teal-900"><Wand2 className="h-4 w-4" />{tr('Rozpoznane w dokumencie – sprawdź i zatwierdź', 'Found in the document – check and confirm')}</p>
          <ul className="mt-2 space-y-2">
            {suggest.map((s) => { const def = identifierById(s.identifierId)!; return (
              <li key={`${s.identifierId}-${s.value}`} className="flex flex-wrap items-center gap-2">
                <span className="text-navy"><b>{identifierLabel(def)}</b>: {s.value}</span>
                {!s.valid && <Badge tone="amber">{tr('format/cyfra kontrolna do sprawdzenia', 'check format/check digit')}</Badge>}
                <span className="w-full text-xs text-navy-500">„…{s.snippet}…”</span>
                <Button size="sm" variant="outline" onClick={() => { onChange(setIdentifier(p, def, s.value)); setSuggest((x) => x.filter((y) => y !== s)) }}>{tr('Użyj w profilu', 'Use in profile')}</Button>
                <Button size="sm" variant="ghost" onClick={() => setSuggest((x) => x.filter((y) => y !== s))}>{tr('Pomiń', 'Skip')}</Button>
              </li>
            ) })}
          </ul>
        </div>
      )}
      {info && <p className="text-xs text-navy-500" role="status">{info}</p>}
    </div>
  )
}
