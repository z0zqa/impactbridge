import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Info, Plus, Trash2 } from 'lucide-react'
import type { UploadedForm } from '@/types'
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/ui'
import { blocksForLabel } from '@/lib/live/adapter'
import { blockTitle } from '@/forms/compose'
import type { ParsedForm } from '@/lib/live/api'
import { cn } from '@/lib/format'

type Field = UploadedForm['sections'][number]['fields'][number]
type Section = UploadedForm['sections'][number]

const TYPES: [Field['type'], string][] = [
  ['long', 'Opis (dłuższy tekst)'], ['short', 'Krótka odpowiedź'], ['amount', 'Kwota'], ['dates', 'Daty / termin'],
  ['budget', 'Budżet (tabela kosztów)'], ['choice', 'Wybór Tak/Nie'], ['consent', 'Oświadczenie (zaznaczasz sam)'],
]

/** Skąd pole będzie uzupełniane – widoczne w podglądzie, zanim powstanie szablon. */
function fillHint(f: Field) {
  if (f.type === 'consent') return 'Zaznaczasz samodzielnie'
  if (f.type === 'short') { const b = blocksForLabel(`${f.label} ${f.instruction ?? ''}`); return b?.[0] === 'title' ? `Z bazy treści: ${blockTitle('title')}` : 'Wpiszesz sam albo poprosisz asystenta o propozycję' }
  if (f.type === 'budget') return 'Z budżetu projektu'
  if (f.type === 'amount' || f.type === 'dates') return 'Z profilu i budżetu'
  const b = blocksForLabel(`${f.label} ${f.instruction ?? ''}`)
  return b ? `Z bazy treści: ${b.map(blockTitle).join(', ')}` : 'Wpiszesz sam albo poprosisz asystenta o propozycję'
}

/**
 * Podgląd odczytanego wzoru: użytkownik poprawia, scala, usuwa i dodaje pola, zanim powstanie szablon.
 * Nic nie trafia do wniosku bez zatwierdzenia.
 */
export function FormImportModal({ open, onClose, parsed, fileName, onConfirm }: { open: boolean; onClose: () => void; parsed: ParsedForm | null; fileName: string; onConfirm: (f: UploadedForm) => void }) {
  const [title, setTitle] = useState('')
  const [sections, setSections] = useState<Section[]>([])
  const [openInstr, setOpenInstr] = useState<string | null>(null)
  useEffect(() => { if (parsed) { setTitle(parsed.form.form_title); setSections(parsed.form.sections.map((s) => ({ ...s, fields: s.fields.map((f) => ({ ...f })) }))) } }, [parsed])

  const total = sections.reduce((a, s) => a + s.fields.length, 0)
  const setField = (si: number, fi: number, patch: Partial<Field>) => setSections((ss) => ss.map((s, i) => (i !== si ? s : { ...s, fields: s.fields.map((f, j) => (j === fi ? { ...f, ...patch } : f)) })))
  const moveField = (si: number, fi: number, dir: -1 | 1) => setSections((ss) => ss.map((s, i) => {
    if (i !== si) return s
    const fields = [...s.fields]; const j = fi + dir
    if (j < 0 || j >= fields.length) return s
    ;[fields[fi], fields[j]] = [fields[j], fields[fi]]
    return { ...s, fields }
  }))
  const removeField = (si: number, fi: number) => setSections((ss) => ss.map((s, i) => (i !== si ? s : { ...s, fields: s.fields.filter((_, j) => j !== fi) })))
  const addField = (si: number) => setSections((ss) => ss.map((s, i) => (i !== si ? s : { ...s, fields: [...s.fields, { label: 'Nowe pole', instruction: null, type: 'long', char_limit: null, required: true, quote: '(dodane ręcznie)' }] })))
  const valid = total > 0 && sections.every((s) => s.fields.every((f) => f.label.trim().length >= 2))

  return (
    <Modal open={open} onClose={onClose} title="Podgląd wgranego wzoru formularza" wide
      footer={<><Button variant="ghost" onClick={onClose}>Anuluj</Button><Button disabled={!valid} onClick={() => parsed && onConfirm({ form_title: title.trim() || fileName, language: parsed.form.language, sections: sections.filter((s) => s.fields.length).map((s) => ({ ...s, fields: s.fields.map((f) => ({ ...f, label: f.label.trim() })) })), source_title: fileName, read_at: new Date().toISOString(), method: parsed.method })}>Utwórz szablon ({total} {total === 1 ? 'pole' : total < 5 ? 'pola' : 'pól'})</Button></>}>
      {parsed && (
        <div className="space-y-4">
          <div className="rounded-xl border border-navy-100 bg-navy-50/50 p-3 text-sm text-navy-600">
            <p className="flex items-start gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <span>Odczytaliśmy <b className="text-navy">{parsed.stats.fields}</b> pól z pliku „{fileName}” {parsed.method === 'ai' ? 'z pomocą asystenta (każde pole ma cytat z dokumentu)' : 'na podstawie układu dokumentu (numeracja, nagłówki, tabele, limity znaków)'}. Sprawdź je z oryginałem: popraw nazwy i limity, usuń zbędne pozycje, dodaj brakujące.</span></p>
            {parsed.warnings.map((w) => <p key={w} className="mt-1.5 text-amber-800">⚠ {w}</p>)}
          </div>
          <label className="block text-sm font-medium text-navy">Nazwa formularza<Input className="mt-1" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          {sections.map((s, si) => (
            <div key={si} className="rounded-xl border border-navy-100">
              <div className="flex items-center gap-2 border-b border-navy-100 bg-canvas/60 px-3 py-2">
                <Input value={s.title} onChange={(e) => setSections((ss) => ss.map((x, i) => (i === si ? { ...x, title: e.target.value } : x)))} className="h-9 flex-1 font-medium" aria-label="Nazwa sekcji" />
                <Button size="sm" variant="ghost" onClick={() => setSections((ss) => ss.filter((_, i) => i !== si))} aria-label={`Usuń sekcję ${s.title}`}><Trash2 className="h-4 w-4" /></Button>
              </div>
              <ul className="divide-y divide-navy-100">
                {s.fields.map((f, fi) => {
                  const key = `${si}-${fi}`
                  return (
                    <li key={key} className="space-y-2 px-3 py-2.5">
                      <div className="flex flex-wrap items-start gap-2">
                        <Textarea value={f.label} onChange={(e) => setField(si, fi, { label: e.target.value })} className="min-h-[40px] min-w-[220px] flex-1 py-1.5" aria-label="Nazwa pola" rows={Math.min(4, Math.max(1, Math.ceil(f.label.length / 34)))} />
                        <Select value={f.type} onChange={(e) => setField(si, fi, { type: e.target.value as Field['type'] })} className="h-9 w-48" aria-label="Rodzaj pola">{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
                        <Input type="number" min={0} value={f.char_limit ?? ''} onChange={(e) => setField(si, fi, { char_limit: e.target.value ? Math.max(0, Number(e.target.value)) : null })} placeholder="limit znaków" className="h-9 w-32" aria-label="Limit znaków" />
                        <label className="flex h-9 items-center gap-1.5 text-xs text-navy-600"><input type="checkbox" checked={f.required} onChange={(e) => setField(si, fi, { required: e.target.checked })} /> obowiązkowe</label>
                        <div className="flex">
                          <Button size="icon" variant="ghost" onClick={() => moveField(si, fi, -1)} disabled={fi === 0} aria-label="Przesuń w górę"><ArrowUp className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" onClick={() => moveField(si, fi, 1)} disabled={fi === s.fields.length - 1} aria-label="Przesuń w dół"><ArrowDown className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" onClick={() => removeField(si, fi)} aria-label={`Usuń pole ${f.label}`}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge tone={fillHint(f).startsWith('Wpiszesz') ? 'amber' : 'mint'}>{fillHint(f)}</Badge>
                        <button className="inline-flex items-center gap-1 text-navy-500 hover:text-navy" onClick={() => setOpenInstr(openInstr === key ? null : key)} aria-expanded={openInstr === key}>Instrukcja i cytat <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', openInstr === key && 'rotate-180')} /></button>
                      </div>
                      {openInstr === key && (
                        <div className="space-y-1.5">
                          <Textarea value={f.instruction ?? ''} onChange={(e) => setField(si, fi, { instruction: e.target.value || null })} placeholder="Instrukcja z formularza (opcjonalnie)" className="min-h-[56px] text-sm" aria-label="Instrukcja" />
                          <p className="text-xs text-navy-500">Fragment dokumentu: „{f.quote}”</p>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              <div className="px-3 py-2"><Button size="sm" variant="ghost" onClick={() => addField(si)}><Plus className="h-4 w-4" /> Dodaj pole</Button></div>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => setSections((ss) => [...ss, { title: 'Nowa sekcja', fields: [] }])}><Plus className="h-4 w-4" /> Dodaj sekcję</Button>
        </div>
      )}
    </Modal>
  )
}
