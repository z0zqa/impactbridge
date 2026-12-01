import { locale } from '@/lib/edition'
import type { ApplicationDraft } from '@/types'
import type { FormTemplate } from './types'
import { budgetTable, fieldInfo, fieldValue, FIELD_STATE_LABELS, resolveSections, type FormContext } from './compose'
import type { FormMatchStatus } from '@/knowledge/formMatch'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const mark = (s: string) => esc(s).replace(/\[(UZUPEŁNIJ|DO WERYFIKACJI)([^\]]*)\]/g, '<span style="background:#FFF1C2">[$1$2]</span>').replace(/\n/g, '<br/>')


function fieldOutput(f: ReturnType<typeof resolveSections>[number]['fields'][number], d: ApplicationDraft, ctx: FormContext) {
  const st = d.fields?.[f.id]
  if (f.type === 'consent') return st?.checked ? '☑ zaznaczone przez użytkownika' : '☐ do zaznaczenia samodzielnie'
  if (f.type === 'choice') return st?.choice ? `Wybór: ${st.choice}` : `☐ ${f.options?.join(' / ')} – wybierz samodzielnie`
  if (f.type === 'manual') return st?.content?.trim() || '(do wpisania samodzielnie)'
  if (st?.notApplicable) return 'Nie dotyczy'
  return fieldValue(f, d, ctx).text || '(brak treści)'
}

function missingSummary(form: FormTemplate, d: ApplicationDraft, ctx: FormContext) {
  const qs = new Map<string, string>()
  for (const sec of resolveSections(form, ctx.opportunity)) for (const f of sec.fields) for (const m of fieldInfo(f, d, ctx).missing) qs.set(m.key, m.question)
  return [...qs.values()]
}

const altNote = (m?: FormMatchStatus) => (m === 'alternatywny' ? 'UWAGA: SZABLON ALTERNATYWNY – nie odpowiada oficjalnemu formularzowi naboru. Przenieś treści do właściwego formularza.' : m === 'odtworzony' ? 'Struktura odtworzona z oficjalnego podręcznika – porównaj z formularzem w systemie naboru.' : '')

/** Eksport „pole po polu” – ułatwia przeklejanie do formularzy online i generatorów. */
export function formToText(form: FormTemplate, d: ApplicationDraft, ctx: FormContext, matchStatus?: FormMatchStatus) {
  const out: string[] = [
    `WNIOSEK – WERSJA ROBOCZA · ${form.name}`,
    `Struktura: ${form.basedOn}`,
    `Projekt: ${d.title} · Nabór: ${ctx.opportunity.name}`,
    ctx.opportunity.isDemo ? 'UWAGA: DANE DEMONSTRACYJNE – NIE JEST TO AKTUALNY NABÓR' : '',
    altNote(matchStatus),
    'Status przy każdym polu: Puste / Uzupełniono z profilu / Propozycja AI / Wymaga weryfikacji / Zatwierdzone / Nie dotyczy. Dokument nie został nigdzie złożony.',
    '',
  ].filter((x) => x !== '')
  for (const sec of resolveSections(form, ctx.opportunity)) {
    out.push('', `== ${sec.title} ==`)
    for (const f of sec.fields) {
      const v = fieldOutput(f, d, ctx)
      const limit = f.charLimit ? ` (${v.length}/${f.charLimit} znaków)` : ''
      out.push('', `${f.label}${limit} [${FIELD_STATE_LABELS[fieldInfo(f, d, ctx).state].toUpperCase()}]`, v)
    }
  }
  const miss = missingSummary(form, d, ctx)
  if (miss.length) out.push('', '== Brakujące informacje ==', ...miss.map((m) => `• ${m}`))
  return out.join('\n')
}

export function formToHtml(form: FormTemplate, d: ApplicationDraft, ctx: FormContext, matchStatus?: FormMatchStatus) {
  const body = resolveSections(form, ctx.opportunity).map((sec) => {
    const fields = sec.fields.map((f) => {
      if (f.type === 'budget' && f.budgetLayout !== 'summary' && f.budgetLayout !== 'activity-calc' && f.budgetLayout !== 'activity-lumpsum' && ctx.content.budget.length) {
        const tb = budgetTable(f.budgetLayout ?? 'grant-other', ctx)
        return `<p><b>${esc(f.label)}</b></p><table><tr>${tb.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${tb.rows.map((r) => `<tr>${r.map((c) => `<td>${mark(c)}</td>`).join('')}</tr>`).join('')}<tr>${tb.footer.map((c) => `<td><b>${esc(c)}</b></td>`).join('')}</tr></table>`
      }
      const v = fieldOutput(f, d, ctx)
      return `<p><b>${esc(f.label)}</b>${f.charLimit ? ` <span class="note">(${v.length}/${f.charLimit} znaków)</span>` : ''}</p><p>${mark(v)}</p>`
    }).join('')
    return `<h2>${esc(sec.title)}</h2>${fields}`
  }).join('')
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(d.title)}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:10.5pt;color:#16243F}h1{font-size:15pt}h2{font-size:12pt;margin-top:16pt;color:#0F766E}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4pt;vertical-align:top}.note{font-size:9pt;color:#666}.demo{border:1px solid #c00;color:#c00;padding:5pt;font-weight:bold}</style></head><body>
<h1>${esc(d.title)} – ${esc(form.name)}</h1>
<p class="note">Struktura: ${esc(form.basedOn)}. Wersja robocza przygotowana w ImpactBridge (${new Date().toLocaleDateString(locale())}). Oświadczeń nie zaznaczamy automatycznie. Dokument nie został złożony.</p>
${ctx.opportunity.isDemo ? '<p class="demo">DANE DEMONSTRACYJNE – NIE JEST TO AKTUALNY NABÓR</p>' : ''}
${altNote(matchStatus) ? `<p class="demo">${esc(altNote(matchStatus))}</p>` : ''}
${body}${(() => { const m = missingSummary(form, d, ctx); return m.length ? `<h2>Brakujące informacje</h2><ul>${m.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '' })()}</body></html>`
}
