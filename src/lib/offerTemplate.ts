import type { ApplicationDraft, Opportunity, OrgProfile } from '@/types'
import { OFFER_DECLARATIONS, REG_SHORT, spheresForAreas, sphereLabel } from '@/data/legal'
import { ORG_TYPE_LABELS } from './labels'
import { addMonths, formatMonth, formatPLN } from './format'

/**
 * Eksport w układzie wzoru oferty realizacji zadania publicznego
 * (załącznik nr 1 do rozporządzenia z 24.10.2018, Dz.U. 2018 poz. 2057).
 * Pola, których nie znamy, oznaczamy [UZUPEŁNIJ]; oświadczeń z sekcji VII nigdy nie zaznaczamy automatycznie.
 */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const para = (s: string) => esc(s.trim() || '[UZUPEŁNIJ]').replace(/\[(UZUPEŁNIJ|DO WERYFIKACJI)([^\]]*)\]/g, '<span style="background:#FFF1C2">[$1$2]</span>').replace(/\n/g, '<br/>')

export function draftToOfferHtml(d: ApplicationDraft, o: Opportunity, p: OrgProfile) {
  const S = (id: keyof ApplicationDraft['sections']) => d.sections[id].content
  const start = p.projectStart ? formatMonth(p.projectStart) : '[UZUPEŁNIJ]'
  const end = p.projectStart && p.projectDurationMonths ? formatMonth(addMonths(p.projectStart, p.projectDurationMonths - 1)) : '[UZUPEŁNIJ]'
  const total = p.projectBudget, grant = p.fundingNeeded
  const own = total != null && grant != null ? total - grant : null
  const pct = (v: number | null) => (v != null && total ? `${((v / total) * 100).toFixed(1)}%` : '—')
  const finOwn = p.ownContribution === 'finansowy' ? own : p.ownContribution === 'oba' ? null : 0
  const nonFinOwn = p.ownContribution === 'niefinansowy' ? own : p.ownContribution === 'oba' ? null : 0
  const spheres = spheresForAreas(p.areas)
  const row = (a: string, b: string) => `<tr><td style="width:38%;background:#F3ECE1">${a}</td><td>${b}</td></tr>`

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Oferta – ${esc(d.title)}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:10.5pt;color:#16243F}h1{font-size:15pt}h2{font-size:12pt;margin-top:16pt;color:#0F766E}table{border-collapse:collapse;width:100%;margin:4pt 0}td,th{border:1px solid #999;padding:4pt;vertical-align:top}.note{font-size:9pt;color:#555}.demo{border:1px solid #c00;color:#c00;padding:5pt;font-weight:bold}</style></head><body>
<h1>OFERTA REALIZACJI ZADANIA PUBLICZNEGO – wersja robocza</h1>
<p class="note">Układ według wzoru z załącznika nr 1 do ${REG_SHORT}. Dokument przygotowany w ImpactBridge (${new Date().toLocaleDateString('pl-PL')}). Sprawdź, czy organ ogłaszający konkurs nie wymaga innego, aktualnego wzoru lub generatora. Nie został nigdzie złożony.</p>
${o.isDemo ? '<p class="demo">Nabór DEMONSTRACYJNY – NIE JEST TO AKTUALNY NABÓR</p>' : ''}
<h2>I. Podstawowe informacje o złożonej ofercie</h2>
<table>${row('1. Organ administracji publicznej, do którego jest adresowana oferta', '[UZUPEŁNIJ – dotyczy konkursów ogłaszanych przez organ administracji]')}${row('2. Rodzaj zadania publicznego', spheres.length ? esc(spheres.map((s) => `art. 4 ust. 1 pkt ${s} – ${sphereLabel(s)}`).join('; ')) + ' <span style="background:#FFF1C2">[DO WERYFIKACJI: wpisz rodzaj zadania z ogłoszenia konkursu]</span>' : '[UZUPEŁNIJ]')}</table>
<h2>II. Dane oferenta</h2>
<table>${row('1. Nazwa, forma prawna, numer KRS lub innej ewidencji, adres, www, e-mail, telefon', esc(`${p.name || '[UZUPEŁNIJ]'}; ${p.orgType ? ORG_TYPE_LABELS[p.orgType] : '[UZUPEŁNIJ]'}; ${p.registrationNumber || (p.orgType === 'grupa_nieformalna' ? 'brak – grupa nieformalna (ofertę składa organizacja partnerska)' : '[UZUPEŁNIJ]')}; ${p.city || '[UZUPEŁNIJ]'}; ${p.website || ''}`) + ' [UZUPEŁNIJ: adres, e-mail, telefon]')}${row('2. Osoba upoważniona do składania wyjaśnień', '[UZUPEŁNIJ]')}</table>
<h2>III. Opis zadania</h2>
<table>${row('1. Tytuł zadania publicznego', para(S('title')))}${row('2. Termin realizacji', `${start} – ${end}`)}</table>
<p><b>3. Syntetyczny opis zadania</b> (miejsce realizacji, grupa docelowa, sposób rozwiązywania problemów, komplementarność z innymi działaniami)</p>
<p>${para([S('problem'), S('objectives'), S('target')].filter((x) => x.trim()).join('\n\n'))}</p>
<p><b>4. Plan i harmonogram działań</b></p><p>${para([S('activities'), S('timeline')].filter((x) => x.trim()).join('\n\n'))}</p>
<p><b>5. Opis zakładanych rezultatów</b> (efekt bezpośredni, zmiana społeczna, trwałość)</p><p>${para([S('results'), S('sustainability')].filter((x) => x.trim()).join('\n\n'))}</p>
<p><b>6. Dodatkowe informacje dotyczące rezultatów</b> (nazwa rezultatu, wartość docelowa, sposób monitorowania / źródło informacji)</p><p>${para(S('indicators'))}</p>
<h2>IV. Charakterystyka oferenta</h2>
<p><b>1. Wcześniejsza działalność</b> oraz <b>2. Zasoby kadrowe, rzeczowe i finansowe</b></p><p>${para(S('team'))}</p>
<h2>V. Kalkulacja przewidywanych kosztów</h2>
<p><b>V.A Zestawienie kosztów</b> – uzupełnij tabelę: rodzaj kosztu, rodzaj miary, koszt jednostkowy, liczba jednostek, wartość. Koszty grupuje się według działań; osobno koszty administracyjne.</p>
<p>${para(S('budget'))}</p>
<p><b>V.B Źródła finansowania</b></p>
<table><tr><th>Źródło</th><th>Wartość</th><th>Udział</th></tr>
<tr><td>1. Suma wszystkich kosztów</td><td>${formatPLN(total)}</td><td>100%</td></tr>
<tr><td>2. Planowana dotacja</td><td>${formatPLN(grant)}</td><td>${pct(grant)}</td></tr>
<tr><td>3. Wkład własny</td><td>${formatPLN(own)}</td><td>${pct(own)}</td></tr>
<tr><td>3.1 Wkład własny finansowy</td><td>${finOwn == null ? '[UZUPEŁNIJ]' : formatPLN(finOwn)}</td><td>${finOwn == null ? '' : pct(finOwn)}</td></tr>
<tr><td>3.2 Wkład własny niefinansowy (osobowy i rzeczowy)</td><td>${nonFinOwn == null ? '[UZUPEŁNIJ]' : formatPLN(nonFinOwn)}</td><td>${nonFinOwn == null ? '' : pct(nonFinOwn)}</td></tr>
<tr><td>4. Świadczenia pieniężne od odbiorców zadania</td><td>[UZUPEŁNIJ lub „nie dotyczy”]</td><td></td></tr></table>
<h2>VI. Inne informacje</h2>
<p><b>1. Deklaracja o zamiarze odpłatnego lub nieodpłatnego wykonania zadania:</b> [UZUPEŁNIJ]</p>
<p><b>3. Inne działania mogące mieć znaczenie przy ocenie oferty</b> (m.in. ryzyka, wyjaśnienia do kosztorysu)</p><p>${para(S('risks'))}</p>
<h2>VII. Oświadczenia</h2>
<p class="note">Oświadczenia zaznacz samodzielnie po weryfikacji – ImpactBridge ich nie wypełnia. Uważaj na pozycje „nie zalega / zalega” – skreśla się niewłaściwą odpowiedź.</p>
<ol>${OFFER_DECLARATIONS.map((x) => `<li>${esc(x)} ☐</li>`).join('')}</ol>
<p>Data: ............ Podpis osoby upoważnionej / osób upoważnionych: ................................</p>
</body></html>`
}
