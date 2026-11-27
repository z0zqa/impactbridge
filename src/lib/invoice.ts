import type { BudgetLine } from '@/types'
import { fill } from './ai/types'
import { formatPLN } from './format'
import { lineTotal } from '@/forms/compose'

/**
 * Opis faktury / rachunku do zadania finansowanego z dotacji – na podstawie przykładowego wzoru opisu stosowanego przez gminę.
 * Dokładny wzór opisu określa umowa z grantodawcą – ten tekst jest szkicem do uzupełnienia i podpisania.
 */
export function invoiceDescription(l: BudgetLine, ctx: { title: string; orgName: string; funder?: string }) {
  if (l.costType === 'wklad_osobowy' || l.costType === 'wklad_rzeczowy') {
    return `Pozycja „${l.name}” to wkład niefinansowy – nie dokumentuje się jej fakturą.\n` +
      (l.costType === 'wklad_osobowy'
        ? 'Pracę wolontariuszy i społeczną pracę członków dokumentuje się porozumieniem wolontariackim oraz ewidencją godzin (karta pracy), z wyceną według stawek rynkowych.'
        : 'Wkład rzeczowy dokumentuje się np. umową użyczenia lub oświadczeniem o udostępnieniu zasobu, z wyceną według cen rynkowych (np. koszt wynajmu).')
  }
  // Jedna pozycja budżetu to zwykle kilka faktur – kwoty z konkretnej faktury wpisuje użytkownik, budżet pokazujemy jako odniesienie.
  const planned = lineTotal(l) ? formatPLN(lineTotal(l)) : null
  const isG = l.costType === 'dotacja'
  const ref = (forThis: boolean) => (planned && forThis ? ` (w budżecie tej pozycji: ${planned})` : '')
  return [
    `Faktura / rachunek nr ${fill('numer dokumentu')} dotyczy realizacji zadania „${ctx.title || fill('tytuł zadania')}”, zgodnie z umową nr ${fill('numer umowy')} zawartą pomiędzy ${ctx.funder && ctx.funder !== '—' ? ctx.funder : fill('grantodawca')} a ${ctx.orgName || fill('nazwa organizacji')}.`,
    `Dotyczy zakupu towaru / usługi z przeznaczeniem na: ${l.name}${l.activity ? ` (działanie: ${l.activity})` : ''}.`,
    'Sposób finansowania:',
    `• z dotacji: ${isG ? fill('kwota z tej faktury') : '0 zł'}${ref(isG)}`,
    `• ze środków własnych lub innych źródeł: ${isG ? fill('kwota lub 0 zł') : fill('kwota z tej faktury')}${ref(!isG)}`,
    `• poza zadaniem: ${fill('kwota lub 0 zł')}`,
    `• razem – wartość faktury: ${fill('wartość z faktury')}`,
    `Podatek VAT ${fill('jest / nie jest')} kosztem.`,
    '',
    'Sprawdzono pod względem merytorycznym. Stwierdzam, że wydatek jest legalny, celowy, oszczędny. Zakupiony towar faktycznie dostarczony, usługa zrealizowana.',
    'Data: ………… Podpis osoby uprawnionej (zgodnie z KRS lub innym rejestrem): …………',
    'Sprawdzono pod względem rachunkowym i formalnym. Data: ………… Podpis osoby prowadzącej księgi: …………',
    'Zapłacono gotówką / przelewem w dniu: ………… Nr z dziennika księgowego: …………',
  ].join('\n')
}
