import type { BudgetLine, InvoiceDraft } from '@/types'
import { formatPLN, uid } from './format'
import { lineTotal } from '@/forms/compose'

/**
 * OPIS FAKTURY / DOKUMENTU KSIĘGOWEGO
 * Szkic na podstawie przykładowego wzoru opisu stosowanego przez gminę (baza wiedzy: opis-faktury-siedlce).
 * Wiążący wzór opisu określa umowa dotacyjna.
 * Zasada: opis NIE stwierdza dostawy, kwalifikowalności, zapłaty ani sprawdzenia dokumentu, dopóki użytkownik
 * tego nie potwierdzi – niepotwierdzone oświadczenia trafiają na listę „do potwierdzenia”, nie do treści.
 */

export const emptyInvoice = (l: BudgetLine): InvoiceDraft => ({
  id: uid(), budgetLineId: l.id, number: '', date: '', seller: '', grossAmount: null, grantAmount: null, otherAmount: null, agreementNo: '', activity: l.activity,
  confirmations: { delivered: false, paid: false, paidDate: '', checkedMerit: false, checkedFormal: false, eligible: false },
})

const blank = '…………'
const val = (s: string | null | undefined) => (s && String(s).trim() ? String(s).trim() : blank)
const pln = (n: number | null | undefined) => (n == null ? blank : formatPLN(n))

export function invoicePending(l: BudgetLine, inv?: InvoiceDraft): string[] {
  if (l.costType === 'wklad_osobowy' || l.costType === 'wklad_rzeczowy') return []
  const i = inv ?? emptyInvoice(l)
  const out: string[] = []
  if (!i.number.trim()) out.push('numer faktury / rachunku')
  if (!i.date.trim()) out.push('data wystawienia')
  if (!i.agreementNo.trim()) out.push('numer umowy dotacyjnej')
  if (i.grossAmount == null) out.push('wartość dokumentu')
  if (i.grantAmount == null) out.push('kwota z dotacji z tego dokumentu')
  if (!i.confirmations.delivered) out.push('potwierdzenie dostawy towaru / wykonania usługi')
  if (!i.confirmations.eligible) out.push('potwierdzenie, że wydatek jest kwalifikowalny i zgodny z umową')
  if (!i.confirmations.checkedMerit) out.push('sprawdzenie pod względem merytorycznym (osoba uprawniona)')
  if (!i.confirmations.checkedFormal) out.push('sprawdzenie pod względem formalnym i rachunkowym')
  if (!i.confirmations.paid) out.push('potwierdzenie zapłaty (data i sposób)')
  return out
}

export function invoiceDescription(l: BudgetLine, ctx: { title: string; orgName: string; funder?: string }, inv?: InvoiceDraft) {
  if (l.costType === 'wklad_osobowy' || l.costType === 'wklad_rzeczowy') {
    return `Pozycja „${l.name}” to wkład niefinansowy – nie dokumentuje się jej fakturą.\n` +
      (l.costType === 'wklad_osobowy'
        ? 'Pracę wolontariuszy i społeczną pracę członków dokumentuje się porozumieniem wolontariackim oraz ewidencją godzin (karta pracy), z wyceną według stawek rynkowych.'
        : 'Wkład rzeczowy dokumentuje się np. umową użyczenia lub oświadczeniem o udostępnieniu zasobu, z wyceną według cen rynkowych (np. koszt wynajmu).')
  }
  const i = inv ?? emptyInvoice(l)
  const c = i.confirmations
  const planned = lineTotal(l) ? formatPLN(lineTotal(l)) : null
  const other = i.grossAmount != null && i.grantAmount != null ? i.grossAmount - i.grantAmount - (i.otherAmount ?? 0) : null
  const lines = [
    `Faktura / rachunek nr ${val(i.number)} z dnia ${val(i.date)}${i.seller.trim() ? `, wystawca: ${i.seller.trim()}` : ''}, dotyczy realizacji zadania „${ctx.title || blank}” zgodnie z umową nr ${val(i.agreementNo)} zawartą pomiędzy ${ctx.funder && ctx.funder !== '—' ? ctx.funder : blank} a ${ctx.orgName || blank}.`,
    `Pozycja budżetu: ${l.name}${i.activity || l.activity ? ` (działanie: ${i.activity || l.activity})` : ''}${planned ? ` – w budżecie: ${planned}` : ''}.`,
    'Sposób finansowania:',
    `• z dotacji: ${pln(i.grantAmount)}`,
    `• ze środków własnych lub innych źródeł: ${pln(i.otherAmount)}`,
    `• poza zadaniem: ${other == null ? blank : formatPLN(Math.max(0, other))}`,
    `• razem – wartość dokumentu: ${pln(i.grossAmount)}`,
  ]
  // oświadczenia – wyłącznie potwierdzone przez użytkownika
  if (c.delivered) lines.push('Towar został dostarczony / usługa została wykonana.')
  if (c.eligible) lines.push('Wydatek jest związany z realizacją zadania i zgodny z umową.')
  if (c.checkedMerit) lines.push('Sprawdzono pod względem merytorycznym. Data: ………… Podpis osoby uprawnionej: …………')
  if (c.checkedFormal) lines.push('Sprawdzono pod względem formalnym i rachunkowym. Data: ………… Podpis: …………')
  if (c.paid) lines.push(`Zapłacono w dniu ${val(c.paidDate)}. Nr z dziennika księgowego: …………`)
  return lines.join('\n')
}
