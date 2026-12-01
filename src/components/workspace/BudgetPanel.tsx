import { locale } from '@/lib/edition'
import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Copy, Info, Receipt, Scale, ShieldCheck, Undo2, XCircle } from 'lucide-react'
import type { ApplicationDraft, BudgetLine, InvoiceDraft, Opportunity } from '@/types'
import { Badge, Button, Card, Input, Modal } from '@/components/ui'
import { useStore } from '@/store/AppStore'
import { getProgramme, FUNDING_MODEL_LABELS } from '@/knowledge/programmes'
import { analyzeAward, AWARD_SCENARIOS, validateBudget } from '@/lib/budget'
import { budgetTotals } from '@/forms/compose'
import { emptyInvoice, invoiceDescription, invoicePending } from '@/lib/invoice'
import { cn, formatPLN } from '@/lib/format'
import { BudgetEditor } from './BudgetEditor'

const num = (v: string) => (v.trim() === '' ? null : Math.max(0, Number(v.replace(/\s/g, '').replace(',', '.'))))

/** Budżet: pozycje + walidacja + obsługa przyznania niższej kwoty + opisy faktur z potwierdzeniami. */
export function BudgetPanel({ d, o, upd }: { d: ApplicationDraft; o: Opportunity; upd: (fn: (x: ApplicationDraft) => ApplicationDraft) => void }) {
  const { state, setBudget, notify } = useStore()
  const p = getProgramme(o.programmeId)
  const lines = state.content.budget
  const report = validateBudget(lines, o, state.profile, p)
  const [invoice, setInvoice] = useState<InvoiceDraft | null>(null)
  const title = state.content.blocks.title.content.trim() || state.profile?.projectTitle || d.title

  const openInvoice = (l: BudgetLine) => setInvoice(d.invoices?.find((i) => i.budgetLineId === l.id) ?? emptyInvoice(l))
  const saveInvoice = (inv: InvoiceDraft) => upd((x) => ({ ...x, invoices: [...(x.invoices ?? []).filter((i) => i.id !== inv.id), inv] }))
  const invLine = invoice ? lines.find((l) => l.id === invoice.budgetLineId) : undefined

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-teal-600" /><p className="font-semibold text-navy">Walidacja budżetu</p>
          <Badge tone="sand">Model: {FUNDING_MODEL_LABELS[report.model]}</Badge><Badge tone="teal">reguły lokalne</Badge>
        </div>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-5">
          {[['Razem', report.totals.total], ['Z dotacji', report.totals.grant], ['Wkład finansowy', report.totals.ownFinancial], ['Wkład niefinansowy', report.totals.inKind], ['Koszty administracyjne', report.totals.admin]].map(([k, v]) => (
            <div key={k as string} className="rounded-lg bg-canvas p-2.5"><p className="text-xs text-navy-400">{k}</p><p className="font-semibold text-navy">{formatPLN(v as number)}</p></div>
          ))}
        </div>
        <ul className="mt-3 space-y-1.5 text-sm">
          {report.issues.map((i) => (
            <li key={i.code + i.text} className="flex gap-2">
              {i.level === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /> : i.level === 'blad' ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />}
              <span className="text-navy-700">{i.text}{i.source && <span className="ml-1 text-xs text-navy-400">(źródło: {i.source})</span>}</span>
            </li>
          ))}
        </ul>
      </Card>

      <BudgetEditor lines={lines} onChange={setBudget} profile={state.profile} title={title} funder={o.funder} onInvoice={openInvoice} />

      <AwardPanel d={d} upd={upd} />

      <Modal open={!!invoice} onClose={() => setInvoice(null)} title="Opis faktury / dokumentu księgowego" wide
        footer={<><Button variant="ghost" onClick={() => setInvoice(null)}>Zamknij</Button><Button variant="outline" onClick={() => { if (invoice) { saveInvoice(invoice); notify('Zapisano opis dokumentu') } }}>Zapisz</Button><Button onClick={() => { if (invoice && invLine) navigator.clipboard?.writeText(invoiceDescription(invLine, { title, orgName: state.profile?.name ?? '', funder: o.funder }, invoice)).catch(() => {}) }}><Copy className="h-4 w-4" /> Kopiuj opis</Button></>}>
        {invoice && invLine && (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 text-sm">
              {([['number', 'Numer faktury / rachunku'], ['date', 'Data wystawienia'], ['seller', 'Wystawca'], ['agreementNo', 'Numer umowy dotacyjnej'], ['activity', 'Działanie']] as const).map(([k, label]) => (
                <label key={k} className="block"><span className="text-xs text-navy-400">{label}</span><Input value={invoice[k]} onChange={(e) => setInvoice({ ...invoice, [k]: e.target.value })} /></label>
              ))}
              <div className="grid grid-cols-3 gap-2">
                {([['grossAmount', 'Wartość'], ['grantAmount', 'Z dotacji'], ['otherAmount', 'Inne źródła']] as const).map(([k, label]) => (
                  <label key={k}><span className="text-xs text-navy-400">{label} (zł)</span><Input type="number" min={0} value={invoice[k] ?? ''} onChange={(e) => setInvoice({ ...invoice, [k]: num(e.target.value) })} /></label>
                ))}
              </div>
              <fieldset className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                <legend className="px-1 text-xs font-semibold text-amber-900">Potwierdzenia – zaznacz tylko to, co jest prawdą</legend>
                {([['delivered', 'Towar dostarczono / usługę wykonano'], ['eligible', 'Wydatek jest związany z zadaniem i zgodny z umową'], ['checkedMerit', 'Dokument sprawdzono pod względem merytorycznym'], ['checkedFormal', 'Dokument sprawdzono pod względem formalnym i rachunkowym'], ['paid', 'Dokument zapłacono']] as const).map(([k, label]) => (
                  <label key={k} className="flex items-center gap-2 py-0.5 text-sm"><input type="checkbox" className="h-4 w-4 accent-teal-600" checked={invoice.confirmations[k]} onChange={(e) => setInvoice({ ...invoice, confirmations: { ...invoice.confirmations, [k]: e.target.checked } })} />{label}</label>
                ))}
                {invoice.confirmations.paid && <label className="mt-1 block"><span className="text-xs text-navy-400">Data zapłaty</span><Input value={invoice.confirmations.paidDate} onChange={(e) => setInvoice({ ...invoice, confirmations: { ...invoice.confirmations, paidDate: e.target.value } })} /></label>}
              </fieldset>
              {invoice.grossAmount != null && invoice.grantAmount != null && invoice.grantAmount > invoice.grossAmount && <p className="text-xs text-red-700">Kwota z dotacji jest większa niż wartość dokumentu.</p>}
            </div>
            <div>
              <pre className="whitespace-pre-wrap rounded-lg bg-canvas p-3 font-sans text-sm text-navy-700">{invoiceDescription(invLine, { title, orgName: state.profile?.name ?? '', funder: o.funder }, invoice)}</pre>
              {invoicePending(invLine, invoice).length > 0 && (
                <div className="mt-2 rounded-lg border border-navy-100 p-3 text-xs text-navy-600">
                  <p className="font-semibold text-navy">Do uzupełnienia / potwierdzenia przed podpisaniem:</p>
                  <ul className="mt-1 list-disc pl-4">{invoicePending(invLine, invoice).map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              )}
              <p className="mt-2 text-xs text-navy-400">Wzór na podstawie przykładowego opisu faktury jednej gminy – obowiązujący wzór określa umowa.</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

/** Przyznano niższą kwotę: różnica, scenariusze, wersja robocza budżetu i zatwierdzenie zmian. */
function AwardPanel({ d, upd }: { d: ApplicationDraft; upd: (fn: (x: ApplicationDraft) => ApplicationDraft) => void }) {
  const { state, setBudget, notify } = useStore()
  const [confirm, setConfirm] = useState(false)
  const award = d.award ?? { awarded: null, revision: null, originalBudget: null }
  const setAward = (patch: Partial<typeof award>) => upd((x) => ({ ...x, award: { ...(x.award ?? { awarded: null, revision: null, originalBudget: null }), ...patch } }))
  const base = award.appliedAt && award.originalBudget ? award.originalBudget : state.content.budget
  const requested = budgetTotals(base).grant
  const analysis = award.awarded != null && award.revision ? analyzeAward(base, award.revision, award.awarded) : null
  const diff = award.awarded != null ? requested - award.awarded : null

  return (
    <Card className="p-5">
      <p className="flex items-center gap-2 font-semibold text-navy"><Scale className="h-5 w-5 text-teal-600" /> Przyznano inną kwotę niż wnioskowana?</p>
      <p className="mt-1 text-sm text-navy-500">Wpisz przyznaną kwotę. Nie zmniejszamy pozycji automatycznie ani proporcjonalnie – wybierasz scenariusz i sam decydujesz, które koszty zmienić. Zmiany trafią do budżetu dopiero po zatwierdzeniu.</p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="text-sm"><span className="text-xs text-navy-400">Przyznana kwota (zł)</span><Input type="number" min={0} className="w-48" value={award.awarded ?? ''} onChange={(e) => setAward({ awarded: num(e.target.value) })} aria-label="Przyznana kwota" /></label>
        {diff != null && (
          <div className="flex flex-wrap gap-2 text-sm">
            <Badge tone="neutral">Wnioskowano: {formatPLN(requested)}</Badge>
            <Badge tone="neutral">Przyznano: {formatPLN(award.awarded!)}</Badge>
            <Badge tone={diff > 0 ? 'red' : diff < 0 ? 'amber' : 'teal'}>{diff > 0 ? `Brakuje: ${formatPLN(diff)}` : diff < 0 ? `Nadwyżka: ${formatPLN(-diff)}` : 'Kwoty równe'}</Badge>
          </div>
        )}
      </div>
      {award.appliedAt && <p className="mt-3 flex items-center gap-2 rounded-lg bg-mint/60 p-2.5 text-sm text-teal-900"><CheckCircle2 className="h-4 w-4" /> Korektę budżetu zastosowano {new Date(award.appliedAt).toLocaleString(locale())}. Budżet pierwotny jest zachowany w tym wniosku.
        <Button size="sm" variant="ghost" className="ml-auto" onClick={() => { if (award.originalBudget) { setBudget(award.originalBudget); setAward({ appliedAt: undefined, revision: null }); notify('Przywrócono budżet pierwotny', 'info') } }}><Undo2 className="h-3.5 w-3.5" /> Przywróć pierwotny</Button></p>}

      {diff != null && diff !== 0 && !award.appliedAt && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-2 md:grid-cols-4">
            {AWARD_SCENARIOS.map((s) => (
              <button key={s.id} onClick={() => setAward({ scenario: s.id })} className={cn('rounded-lg border p-3 text-left text-sm', award.scenario === s.id ? 'border-teal-500 bg-teal-50' : 'border-navy-100 hover:border-navy-200')} aria-pressed={award.scenario === s.id}>
                <p className="font-medium text-navy">{s.label}</p><p className="mt-0.5 text-xs text-navy-500">{s.text}</p>
              </button>
            ))}
          </div>
          {!award.revision ? (
            <Button variant="outline" disabled={!award.scenario} onClick={() => setAward({ revision: state.content.budget.map((l) => ({ ...l })) })}>Utwórz wersję roboczą budżetu po korekcie</Button>
          ) : (
            <>
              <BudgetEditor heading="Wersja robocza budżetu po korekcie" lines={award.revision} onChange={(l) => setAward({ revision: l })} profile={state.profile} />
              {analysis && (
                <div className={cn('rounded-xl border p-4 text-sm', analysis.remaining === 0 ? 'border-teal-200 bg-mint/40' : 'border-amber-200 bg-amber-50/60')}>
                  <p className="font-semibold text-navy">{analysis.remaining === 0 ? 'Suma „z dotacji” w wersji roboczej równa się przyznanej kwocie.' : analysis.remaining > 0 ? `Do zmniejszenia pozostało ${formatPLN(analysis.remaining)} (z dotacji w wersji roboczej: ${formatPLN(analysis.revisionGrant)}).` : `Wersja robocza jest o ${formatPLN(-analysis.remaining)} poniżej przyznanej kwoty.`}</p>
                  {analysis.changed.length > 0 && <ul className="mt-2 space-y-0.5 text-navy-600">{analysis.changed.map((c) => <li key={c.line.id}>• {c.line.name}: {formatPLN(c.before)} → {formatPLN(c.after)}</li>)}</ul>}
                  <p className="mt-3 flex items-center gap-1.5 font-medium text-navy"><Info className="h-4 w-4 text-teal-600" /> Konsekwencje do sprawdzenia</p>
                  <ul className="mt-1 space-y-0.5 text-navy-600">{analysis.consequences.map((c) => <li key={c}>• {c}</li>)}</ul>
                </div>
              )}
              <label className="flex items-start gap-2 text-sm text-navy-700"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-teal-600" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} />Sprawdziłem zmiany i konsekwencje; rozumiem, że budżet projektu jest wspólny dla wszystkich moich wniosków.</label>
              <div className="flex flex-wrap gap-2">
                <Button disabled={!confirm || !analysis || analysis.remaining !== 0} onClick={() => { setAward({ originalBudget: state.content.budget.map((l) => ({ ...l })), appliedAt: new Date().toISOString() }); setBudget(award.revision!); setConfirm(false); notify('Zastosowano korektę budżetu – pierwotny budżet zachowano') }}>Zatwierdź i zastosuj korektę</Button>
                <Button variant="ghost" onClick={() => setAward({ revision: null })}>Odrzuć wersję roboczą</Button>
              </div>
            </>
          )}
        </div>
      )}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-navy-400"><Receipt className="h-3.5 w-3.5" /> Po korekcie przygotuj dokument korekty (Moje wnioski → „Korekta po przyznaniu dotacji”), jeśli wymaga go grantodawca.</p>
    </Card>
  )
}
