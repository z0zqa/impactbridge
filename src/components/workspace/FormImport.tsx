import { tr } from '@/lib/edition'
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

const TYPES = (): [Field['type'], string][] => [
  ['long', tr('Opis (dłuższy tekst)', 'Description (longer text)')], ['short', tr('Krótka odpowiedź', 'Short answer')], ['amount', tr('Kwota', 'Amount')], ['dates', tr('Daty / termin', 'Dates / deadline')],
  ['budget', tr('Budżet (tabela kosztów)', 'Budget (cost table)')], ['choice', tr('Wybór Tak/Nie', 'Yes/No choice')], ['consent', tr('Oświadczenie (zaznaczasz sam)', 'Declaration (you tick it yourself)')],
]

/** Czy pole wypełnia użytkownik sam (bez treści projektu) – decyzja na danych, nie na przetłumaczonym tekście. */
function manualFill(f: Field) {
  if (f.type === 'consent' || f.type === 'budget' || f.type === 'amount' || f.type === 'dates') return false
  const b = blocksForLabel(`${f.label} ${f.instruction ?? ''}`)
  return f.type === 'short' ? b?.[0] !== 'title' : !b
}

/** Skąd pole będzie uzupełniane – widoczne w podglądzie, zanim powstanie szablon. */
function fillHint(f: Field) {
  if (f.type === 'consent') return tr('Zaznaczasz samodzielnie', 'You tick it yourself')
  if (f.type === 'short') { const b = blocksForLabel(`${f.label} ${f.instruction ?? ''}`); return b?.[0] === 'title' ? tr(`Z bazy treści: ${blockTitle('title')}`, `From the content base: ${blockTitle('title')}`) : tr('Wpiszesz sam albo poprosisz asystenta o propozycję', 'Type it yourself or ask the assistant for a suggestion') }
  if (f.type === 'budget') return tr('Z budżetu projektu', 'From the project budget')
  if (f.type === 'amount' || f.type === 'dates') return tr('Z profilu i budżetu', 'From the profile and budget')
  const b = blocksForLabel(`${f.label} ${f.instruction ?? ''}`)
  return b ? tr(`Z bazy treści: ${b.map(blockTitle).join(', ')}`, `From the content base: ${b.map(blockTitle).join(', ')}`) : tr('Wpiszesz sam albo poprosisz asystenta o propozycję', 'Type it yourself or ask the assistant for a suggestion')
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
  const addField = (si: number) => setSections((ss) => ss.map((s, i) => (i !== si ? s : { ...s, fields: [...s.fields, { label: tr('Nowe pole', 'New field'), instruction: null, type: 'long', char_limit: null, required: true, quote: tr('(dodane ręcznie)', '(added manually)') }] })))
  const valid = total > 0 && sections.every((s) => s.fields.every((f) => f.label.trim().length >= 2))

  return (
    <Modal open={open} onClose={onClose} title={tr('Podgląd wgranego wzoru formularza', 'Preview of the uploaded form')} wide
      footer={<><Button variant="ghost" onClick={onClose}>{tr('Anuluj', 'Cancel')}</Button><Button disabled={!valid} onClick={() => parsed && onConfirm({ form_title: title.trim() || fileName, language: parsed.form.language, sections: sections.filter((s) => s.fields.length).map((s) => ({ ...s, fields: s.fields.map((f) => ({ ...f, label: f.label.trim() })) })), source_title: fileName, read_at: new Date().toISOString(), method: parsed.method })}>{tr('Utwórz szablon (', 'Create template (')}{total} {total === 1 ? 'pole' : total < 5 ? 'pola' : 'pól'})</Button></>}>
      {parsed && (
        <div className="space-y-4">
          <div className="rounded-xl border border-navy-100 bg-navy-50/50 p-3 text-sm text-navy-600">
            <p className="flex items-start gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <span>{tr('Odczytaliśmy', 'We read')} <b className="text-navy">{parsed.stats.fields}</b> {tr('pól z pliku', 'fields from the file')} „{fileName}” {parsed.method === 'ai' ? tr('z pomocą asystenta (każde pole ma cytat z dokumentu)', 'with the assistant (each field has a quote from the document)') : tr('na podstawie układu dokumentu (numeracja, nagłówki, tabele, limity znaków)', 'based on the document layout (numbering, headings, tables, character limits)')}. {tr('Sprawdź je z oryginałem: popraw nazwy i limity, usuń zbędne pozycje, dodaj brakujące.', 'Check them against the original: fix names and limits, remove unnecessary items, add missing ones.')}</span></p>
            {parsed.warnings.map((w) => <p key={w} className="mt-1.5 text-amber-800">⚠ {w}</p>)}
          </div>
          <label className="block text-sm font-medium text-navy">{tr('Nazwa formularza', 'Form name')}<Input className="mt-1" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          {sections.map((s, si) => (
            <div key={si} className="rounded-xl border border-navy-100">
              <div className="flex items-center gap-2 border-b border-navy-100 bg-canvas/60 px-3 py-2">
                <Input value={s.title} onChange={(e) => setSections((ss) => ss.map((x, i) => (i === si ? { ...x, title: e.target.value } : x)))} className="h-9 flex-1 font-medium" aria-label={tr('Nazwa sekcji', 'Section name')} />
                <Button size="sm" variant="ghost" onClick={() => setSections((ss) => ss.filter((_, i) => i !== si))} aria-label={tr(`Usuń sekcję ${s.title}`, `Remove section ${s.title}`)}><Trash2 className="h-4 w-4" /></Button>
              </div>
              <ul className="divide-y divide-navy-100">
                {s.fields.map((f, fi) => {
                  const key = `${si}-${fi}`
                  return (
                    <li key={key} className="space-y-2 px-3 py-2.5">
                      <div className="flex flex-wrap items-start gap-2">
                        <Textarea value={f.label} onChange={(e) => setField(si, fi, { label: e.target.value })} className="min-h-[40px] min-w-[220px] flex-1 py-1.5" aria-label={tr('Nazwa pola', 'Field name')} rows={Math.min(4, Math.max(1, Math.ceil(f.label.length / 34)))} />
                        <Select value={f.type} onChange={(e) => setField(si, fi, { type: e.target.value as Field['type'] })} className="h-9 w-48" aria-label={tr('Rodzaj pola', 'Field type')}>{TYPES().map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
                        <Input type="number" min={0} value={f.char_limit ?? ''} onChange={(e) => setField(si, fi, { char_limit: e.target.value ? Math.max(0, Number(e.target.value)) : null })} placeholder={tr('limit znaków', 'character limit')} className="h-9 w-32" aria-label={tr('Limit znaków', 'Character limit')} />
                        <label className="flex h-9 items-center gap-1.5 text-xs text-navy-600"><input type="checkbox" checked={f.required} onChange={(e) => setField(si, fi, { required: e.target.checked })} />{tr(' obowiązkowe', ' mandatory')}</label>
                        <div className="flex">
                          <Button size="icon" variant="ghost" onClick={() => moveField(si, fi, -1)} disabled={fi === 0} aria-label={tr('Przesuń w górę', 'Move up')}><ArrowUp className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" onClick={() => moveField(si, fi, 1)} disabled={fi === s.fields.length - 1} aria-label={tr('Przesuń w dół', 'Move down')}><ArrowDown className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" onClick={() => removeField(si, fi)} aria-label={`${tr('Usuń pole', 'Remove field')} ${f.label}`}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge tone={manualFill(f) ? 'amber' : 'mint'}>{fillHint(f)}</Badge>
                        <button className="inline-flex items-center gap-1 text-navy-500 hover:text-navy" onClick={() => setOpenInstr(openInstr === key ? null : key)} aria-expanded={openInstr === key}>{tr('Instrukcja i cytat ', 'Instruction and quote ')}<ChevronDown className={cn('h-3.5 w-3.5 transition-transform', openInstr === key && 'rotate-180')} /></button>
                      </div>
                      {openInstr === key && (
                        <div className="space-y-1.5">
                          <Textarea value={f.instruction ?? ''} onChange={(e) => setField(si, fi, { instruction: e.target.value || null })} placeholder={tr('Instrukcja z formularza (opcjonalnie)', 'Instruction from the form (optional)')} className="min-h-[56px] text-sm" aria-label={tr('Instrukcja', 'Instruction')} />
                          <p className="text-xs text-navy-500">{tr('Fragment dokumentu: „', 'Document excerpt: “')}{f.quote}”</p>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              <div className="px-3 py-2"><Button size="sm" variant="ghost" onClick={() => addField(si)}><Plus className="h-4 w-4" />{tr(' Dodaj pole', ' Add field')}</Button></div>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => setSections((ss) => [...ss, { title: tr('Nowa sekcja', 'New section'), fields: [] }])}><Plus className="h-4 w-4" />{tr(' Dodaj sekcję', ' Add section')}</Button>
        </div>
      )}
    </Modal>
  )
}
