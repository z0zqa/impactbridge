import { tr, currency } from '@/lib/edition'
import { useState } from 'react'
import { Copy, Plus, Receipt, Trash2, Wand2 } from 'lucide-react'
import type { BudgetLine, CostType, OrgProfile } from '@/types'
import { Button, Card, Input, Modal, Select } from '@/components/ui'
import { invoiceDescription } from '@/lib/invoice'
import { budgetTotals, COST_TYPE_LABELS, lineTotal } from '@/forms/compose'

const COST_TYPE_EN: Record<keyof typeof COST_TYPE_LABELS, string> = { dotacja: 'from grant', wklad_finansowy: 'own financial contribution', wklad_osobowy: 'volunteer work (in-kind)', wklad_rzeczowy: 'in-kind contribution', inne_zrodla: 'other sources' }
import { cn, formatPLN, uid } from '@/lib/format'

const splitItems = (s: string) => s.split(/[;\n]+/).map((x) => x.trim().replace(/\.$/, '')).filter(Boolean)

/**
 * Budżet w postaci strukturalnej – jedna lista pozycji, z której formularze budują własne układy
 * (opis do 1000 znaków, kosztorys „z dotacji / z innych źródeł”, koszty według działań, wydatki ogółem / dofinansowanie).
 */
export function BudgetEditor({ lines, onChange, profile, title = '', funder, onInvoice, heading }: { lines: BudgetLine[]; onChange: (l: BudgetLine[]) => void; profile: OrgProfile | null; title?: string; funder?: string; onInvoice?: (l: BudgetLine) => void; heading?: string }) {
  const [invoiceFor, setInvoiceFor] = useState<BudgetLine | null>(null)
  const t = budgetTotals(lines)
  const set = (id: string, patch: Partial<BudgetLine>) => onChange(lines.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  const add = (patch: Partial<BudgetLine> = {}) =>
    onChange([...lines, { id: uid(), name: '', activity: '', unit: 'szt.', qty: null, unitPrice: null, costType: 'dotacja', justification: '', priceSource: '', ...patch }])
  const fromActivities = () => {
    const acts = splitItems(profile?.projectActivities ?? '')
    onChange([...lines, ...acts.map((a) => ({ id: uid(), name: `Koszty: ${a}`, activity: a, unit: 'szt.', qty: null, unitPrice: null, costType: 'dotacja' as CostType, justification: '', priceSource: '' }))])
  }
  const num = (v: string) => (v.trim() === '' ? null : Math.max(0, Number(v.replace(',', '.'))))
  const mismatch = profile?.fundingNeeded != null && lines.length > 0 && t.grant !== profile.fundingNeeded

  return (
    <Card>
      <div className="border-b border-navy-100 p-5">
        <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">{tr('Budżet – pozycje', 'Budget – items')}</span>
        <h2 className="mt-1 text-lg font-semibold text-navy">{heading ?? tr('Pozycje budżetu', 'Budget items')}</h2>
        <p className="mt-1 text-sm text-navy-600">{tr('Wpisz koszty raz – każdy formularz pokaże je we własnym układzie. Nie wpisujemy kwot za Ciebie: ceny ustal na podstawie ofert lub cenników.', 'Enter costs once – each form shows them in its own layout. We never enter amounts for you: base prices on quotes or price lists.')}</p>
      </div>
      <div className="space-y-3 p-5">
        {lines.length === 0 && (
          <div className="rounded-xl border border-dashed border-navy-200 p-4 text-sm text-navy-500">
            {tr('Brak pozycji. Możesz zacząć od pozycji odpowiadających planowanym działaniom z profilu – kwoty uzupełnisz samodzielnie.', 'No items. You can start from items matching the planned activities in your profile – you fill in the amounts yourself.')}
          </div>
        )}
        {lines.map((l, i) => (
          <div key={l.id} className="rounded-xl border border-navy-100 p-3">
            <div className="grid gap-2 md:grid-cols-12">
              <label className="md:col-span-5"><span className="text-xs text-navy-400">{tr('Pozycja ', 'Item ')}{i + 1}</span><Input value={l.name} onChange={(e) => set(l.id, { name: e.target.value })} placeholder={tr('np. Klucze i narzędzia rowerowe', 'e.g. Bicycle keys and tools')} /></label>
              <label className="md:col-span-4"><span className="text-xs text-navy-400">{tr('Działanie', 'Activity')}</span><Input value={l.activity} onChange={(e) => set(l.id, { activity: e.target.value })} placeholder={tr('np. Zakup narzędzi', 'e.g. Purchase of tools')} /></label>
              <label className="md:col-span-3"><span className="text-xs text-navy-400">{tr('Finansowanie', 'Funding')}</span>
                <Select value={l.costType} onChange={(e) => set(l.id, { costType: e.target.value as CostType })}>
                  {Object.entries(COST_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{tr(v, COST_TYPE_EN[k as keyof typeof COST_TYPE_EN])}</option>)}
                </Select>
              </label>
              <label className="md:col-span-2"><span className="text-xs text-navy-400">{tr('Jednostka', 'Unit')}</span><Input value={l.unit} onChange={(e) => set(l.id, { unit: e.target.value })} /></label>
              <label className="md:col-span-2"><span className="text-xs text-navy-400">{tr('Ilość', 'Quantity')}</span><Input type="number" min={0} value={l.qty ?? ''} onChange={(e) => set(l.id, { qty: num(e.target.value) })} /></label>
              <label className="md:col-span-2"><span className="text-xs text-navy-400">{tr('Cena jedn.', 'Unit price')} ({currency()})</span><Input type="number" min={0} value={l.unitPrice ?? ''} onChange={(e) => set(l.id, { unitPrice: num(e.target.value) })} /></label>
              <div className="flex flex-col justify-end md:col-span-2"><span className="text-xs text-navy-400">{tr('Wartość', 'Value')}</span><span className="h-10 py-2 text-sm font-semibold text-navy">{lineTotal(l) ? formatPLN(lineTotal(l)) : '—'}</span></div>
              <label className="md:col-span-3"><span className="text-xs text-navy-400">{tr('Kategoria', 'Category')}</span>
                <Select value={l.category ?? 'programowe'} onChange={(e) => set(l.id, { category: e.target.value as BudgetLine['category'] })}>
                  <option value="programowe">{tr('programowe', 'programme')}</option><option value="administracyjne">{tr('administracyjne', 'administrative')}</option><option value="pozostale">{tr('pozostałe', 'other')}</option>
                </Select>
              </label>
              <label className="flex items-end gap-2 pb-2 text-sm text-navy-600 md:col-span-2"><input type="checkbox" className="h-4 w-4 accent-teal-600" checked={!!l.isEquipment} onChange={(e) => set(l.id, { isEquipment: e.target.checked })} />{tr(' sprzęt / wyposażenie', ' equipment')}</label>
              <label className="md:col-span-3"><span className="text-xs text-navy-400">{tr('Faktycznie wydano (sprawozdanie)', 'Actually spent (report)')}</span><Input type="number" min={0} value={l.actual ?? ''} onChange={(e) => set(l.id, { actual: num(e.target.value) })} /></label>
              <label className="md:col-span-4"><span className="text-xs text-navy-400">{tr('Źródło ceny', 'Price source')}</span><Input value={l.priceSource} onChange={(e) => set(l.id, { priceSource: e.target.value })} placeholder={tr('np. oferta sklepu, cennik', 'e.g. shop quote, price list')} /></label>
              <label className="md:col-span-11"><span className="text-xs text-navy-400">{tr('Uzasadnienie – co obejmuje i dlaczego jest niezbędne', 'Justification – what it covers and why it is necessary')}</span><Input value={l.justification} onChange={(e) => set(l.id, { justification: e.target.value })} /></label>
              <div className="flex items-end md:col-span-1"><Button variant="ghost" size="icon" onClick={() => onChange(lines.filter((x) => x.id !== l.id))} aria-label={tr('Usuń pozycję', 'Remove item')}><Trash2 className="h-4 w-4 text-red-600" /></Button></div>
              <div className="md:col-span-12"><Button variant="ghost" size="sm" onClick={() => (onInvoice ? onInvoice(l) : setInvoiceFor(l))}><Receipt className="h-3.5 w-3.5" />{tr(' Opis faktury do tej pozycji', ' Invoice description for this item')}</Button></div>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => add()}><Plus className="h-4 w-4" />{tr(' Dodaj pozycję', ' Add item')}</Button>
          <Button variant="soft" size="sm" onClick={fromActivities} disabled={!profile?.projectActivities}><Wand2 className="h-4 w-4" />{tr(' Pozycje z planowanych działań', ' Items from planned activities')}</Button>
        </div>
        <div className="grid gap-2 rounded-xl bg-canvas p-3 text-sm sm:grid-cols-4">
          <div><p className="text-xs text-navy-400">{tr('Razem', 'Total')}</p><p className="font-semibold text-navy">{formatPLN(t.total)}</p></div>
          <div><p className="text-xs text-navy-400">{tr('Z dotacji', 'From the grant')}</p><p className={cn('font-semibold', mismatch ? 'text-red-700' : 'text-navy')}>{formatPLN(t.grant)}</p></div>
          <div><p className="text-xs text-navy-400">{tr('Wkład niefinansowy', 'In-kind contribution')}</p><p className="font-semibold text-navy">{formatPLN(t.inKind)}</p></div>
          <div><p className="text-xs text-navy-400">{tr('Inne źródła / wkład finansowy', 'Other sources / financial contribution')}</p><p className="font-semibold text-navy">{formatPLN(t.other - t.inKind)}</p></div>
        </div>
        <Modal open={!!invoiceFor} onClose={() => setInvoiceFor(null)} title={tr('Opis faktury / rachunku', 'Invoice / bill description')} wide
          footer={<><Button variant="ghost" onClick={() => setInvoiceFor(null)}>{tr('Zamknij', 'Close')}</Button><Button onClick={() => { if (invoiceFor) navigator.clipboard?.writeText(invoiceDescription(invoiceFor, { title, orgName: profile?.name ?? '', funder })).catch(() => {}) }}><Copy className="h-4 w-4" />{tr(' Kopiuj', ' Copy')}</Button></>}>
          <p className="mb-2 text-xs text-navy-500">{tr('Szkic na podstawie przykładowego wzoru opisu faktury stosowanego przez gminę. Dokładny wzór określa Twoja umowa. Oświadczenia o dostawie, zapłacie i sprawdzeniu dokumentu dodajesz w zakładce „Budżet” wniosku po ich potwierdzeniu.', 'Draft based on an example invoice description used by a municipality. The exact template is set by your agreement. Statements on delivery, payment and document checks are added in the application’s “Budget” tab after you confirm them.')}</p>
          <pre className="whitespace-pre-wrap rounded-lg bg-canvas p-3 font-sans text-sm text-navy-700">{invoiceFor ? invoiceDescription(invoiceFor, { title, orgName: profile?.name ?? '', funder }) : ''}</pre>
        </Modal>
        {mismatch && <p className="text-sm text-red-700">{tr(`Suma „z dotacji” (${formatPLN(t.grant)}) różni się od wnioskowanej kwoty w profilu (${formatPLN(profile!.fundingNeeded)}).`, `The grant-funded total (${formatPLN(t.grant)}) differs from the amount requested in the profile (${formatPLN(profile!.fundingNeeded)}).`)}</p>}
      </div>
    </Card>
  )
}
