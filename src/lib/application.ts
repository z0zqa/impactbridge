import type { ApplicationDraft, Opportunity, OrgProfile, SectionId, SectionState, SectionStatus } from '@/types'
import { SECTIONS, SECTION_BY_ID } from '@/data/sections'
import { FILL_RE, VERIFY_RE } from './ai/types'
import { uid, formatDate, formatPLN } from './format'
import { matchOpportunity } from './matching'
import { ORG_TYPE_LABELS } from './labels'
import { evaluateDraftPractices } from './practices'
import { formatRefs } from '@/data/bestPractices'

export function createDraft(o: Opportunity, p: OrgProfile): ApplicationDraft {
  const now = new Date().toISOString()
  const sections = Object.fromEntries(
    SECTIONS.map((s) => [s.id, { content: '', origin: 'empty', confirmed: false } satisfies SectionState]),
  ) as Record<SectionId, SectionState>
  const attachments: ApplicationDraft['attachments'] = {}
  for (const d of o.requiredDocuments) {
    const onlyInformal = /grup nieformalnych|grupy nieformalnej/i.test(d.note ?? '') || /grupy nieformalnej/i.test(d.name)
    attachments[d.id] = onlyInformal && p.orgType && p.orgType !== 'grupa_nieformalna' ? 'nie_dotyczy' : 'brak'
  }
  return { id: uid(), opportunityId: o.id, title: p.projectTitle || o.name, createdAt: now, updatedAt: now, sections, attachments, partnerNote: '' }
}

export function sectionStatus(s: SectionState): SectionStatus {
  const c = s.content.trim()
  if (!c || HAS_FILL.test(c)) return 'wymaga_uzupelnienia'
  if (HAS_VERIFY.test(c) || (s.origin === 'ai' && !s.confirmed)) return 'wymaga_weryfikacji'
  return 'gotowe'
}
const HAS_FILL = /\[UZUPEŁNIJ:/
const HAS_VERIFY = /\[DO WERYFIKACJI:/

export function countMarks(text: string) {
  return { fill: (text.match(FILL_RE) || []).length, verify: (text.match(VERIFY_RE) || []).length }
}

export function draftProgress(d: ApplicationDraft) {
  const statuses = SECTIONS.map((s) => sectionStatus(d.sections[s.id]))
  const done = statuses.filter((s) => s === 'gotowe').length
  const verify = statuses.filter((s) => s === 'wymaga_weryfikacji').length
  const att = Object.values(d.attachments)
  const attDone = att.filter((a) => a !== 'brak').length
  // sekcje ważą 85%, załączniki 15%
  const pct = Math.round((done / SECTIONS.length) * 85 + (att.length ? (attDone / att.length) * 15 : 15))
  return { done, verify, total: SECTIONS.length, attDone, attTotal: att.length, pct }
}

// ================= Kontrola jakości wniosku =================

export type QualityStatus = 'kompletne' | 'do_poprawy' | 'brak_informacji' | 'weryfikacja'
export interface QualityItem {
  id: string
  title: string
  status: QualityStatus
  why: string
  fixes: string[]
  sections: SectionId[]
}

const strip = (s: string) => s.replace(FILL_RE, ' ').replace(VERIFY_RE, ' ')
const words = (s: string) =>
  new Set(strip(s).toLowerCase().replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 4).map((w) => w.slice(0, 6)))
const overlap = (a: string, b: string) => {
  const A = words(a), B = words(b)
  let n = 0
  A.forEach((w) => B.has(w) && n++)
  return n
}
const listItems = (s: string) => strip(s).split('\n').filter((l) => /^\s*(\d+[.)]|[-•])\s+/.test(l)).length
const hasNum = (s: string) => /\d/.test(strip(s))

export function runQualityCheck(d: ApplicationDraft, o: Opportunity, p: OrgProfile): QualityItem[] {
  const S = (id: SectionId) => d.sections[id].content.trim()
  const filled = (id: SectionId) => strip(S(id)).trim().length > 0
  const marks = (id: SectionId) => countMarks(S(id))
  const items: QualityItem[] = []

  // 1. Diagnoza problemu
  {
    const t = S('problem')
    if (!filled('problem')) items.push({ id: 'problem', title: 'Czy diagnoza problemu jest jasna?', status: 'brak_informacji', why: 'Sekcja „Diagnoza problemu” jest pusta.', fixes: ['Opisz problem: kogo dotyczy, gdzie występuje i skąd o nim wiecie.'], sections: ['problem'] })
    else {
      const fixes: string[] = []
      if (strip(t).length < 300) fixes.push('Rozwiń opis – komisje oczekują zwykle co najmniej kilku zdań konkretnego opisu sytuacji (obecnie poniżej 300 znaków).')
      if (!/ankiet|rozmow|obserw|dane|zgłosz|konsultac|badani/i.test(strip(t))) fixes.push('Dodaj źródło wiedzy o problemie (np. „w rozmowach z rodzicami…”, „obserwujemy, że…”).')
      if (marks('problem').fill) fixes.push(`Uzupełnij ${marks('problem').fill} brakujące informacje oznaczone [UZUPEŁNIJ].`)
      items.push({ id: 'problem', title: 'Czy diagnoza problemu jest jasna?', status: fixes.length ? (marks('problem').fill ? 'brak_informacji' : 'do_poprawy') : marks('problem').verify ? 'weryfikacja' : 'kompletne', why: fixes.length ? 'Diagnoza wymaga doprecyzowania.' : 'Problem jest opisany i osadzony w kontekście.', fixes, sections: ['problem'] })
    }
  }

  // 2. Cele vs problem
  {
    if (!filled('objectives')) items.push({ id: 'objectives', title: 'Czy cele odpowiadają na zidentyfikowany problem?', status: 'brak_informacji', why: 'Brak sformułowanych celów.', fixes: ['Sformułuj cel główny i 2–4 cele szczegółowe.'], sections: ['objectives'] })
    else {
      const ov = overlap(S('objectives'), S('problem'))
      const fixes: string[] = []
      if (!/cel główny|celem głównym|głównym celem/i.test(S('objectives'))) fixes.push('Wyodrębnij jeden cel główny („Celem głównym projektu jest…”).')
      if (ov < 2) fixes.push('Cele powinny używać tych samych pojęć co diagnoza – pokaż, jak cel rozwiązuje opisany problem.')
      if (marks('objectives').fill) fixes.push('Doprecyzuj cele w miejscach oznaczonych [UZUPEŁNIJ] (mierzalny efekt i termin).')
      items.push({ id: 'objectives', title: 'Czy cele odpowiadają na zidentyfikowany problem?', status: marks('objectives').fill ? 'brak_informacji' : fixes.length ? 'do_poprawy' : 'kompletne', why: ov >= 2 ? `Cele i diagnoza mają wspólne pojęcia (${ov}).` : 'Słaby związek między celami a diagnozą problemu.', fixes, sections: ['objectives', 'problem'] })
    }
  }

  // 3. Działania vs cele
  {
    if (!filled('activities')) items.push({ id: 'activities', title: 'Czy planowane działania wspierają cele?', status: 'brak_informacji', why: 'Brak opisu działań.', fixes: ['Wypisz działania w kolejności realizacji.'], sections: ['activities'] })
    else {
      const ov = overlap(S('activities'), S('objectives'))
      const n = listItems(S('activities'))
      const fixes: string[] = []
      if (n < 3) fixes.push('Przedstaw co najmniej 3 działania w formie listy.')
      if (ov < 2) fixes.push('Każdy cel szczegółowy powinien mieć działanie, które go realizuje – nawiąż do celów w opisie działań.')
      if (marks('activities').fill) fixes.push('Uzupełnij osoby odpowiedzialne i częstotliwość działań.')
      items.push({ id: 'activities', title: 'Czy planowane działania wspierają cele?', status: marks('activities').fill ? 'brak_informacji' : fixes.length ? 'do_poprawy' : 'kompletne', why: `Liczba wypunktowanych działań: ${n}; wspólne pojęcia z celami: ${ov}.`, fixes, sections: ['activities', 'objectives'] })
    }
  }

  // 4. Rezultaty mierzalne
  {
    const t = S('results')
    if (!filled('results')) items.push({ id: 'results', title: 'Czy rezultaty są mierzalne?', status: 'brak_informacji', why: 'Brak opisu rezultatów.', fixes: ['Opisz rezultaty z liczbami (np. liczba warsztatów, uczestników).'], sections: ['results'] })
    else items.push({ id: 'results', title: 'Czy rezultaty są mierzalne?', status: marks('results').fill ? 'brak_informacji' : hasNum(t) ? 'kompletne' : 'do_poprawy', why: hasNum(t) ? 'Rezultaty zawierają wartości liczbowe.' : 'Rezultaty nie zawierają wartości liczbowych.', fixes: hasNum(t) && !marks('results').fill ? [] : ['Przy każdym rezultacie podaj wartość i jednostkę (np. „30 warsztatów po 2 godziny”). Podawaj tylko realistyczne wartości.'], sections: ['results'] })
  }

  // 5. Wskaźniki
  {
    const t = S('indicators')
    const src = /lista obecności|listy obecności|ankiet|dokumentacj|zdjęci|protok|dziennik|rejestr/i.test(t)
    if (!filled('indicators')) items.push({ id: 'indicators', title: 'Czy określono wskaźniki?', status: 'brak_informacji', why: 'Brak wskaźników.', fixes: ['Dodaj 2–4 wskaźniki z wartością docelową i źródłem weryfikacji.'], sections: ['indicators'] })
    else {
      const fixes: string[] = []
      if (!hasNum(t.replace(/^\s*\d+[.)]/gm, '')) || marks('indicators').fill) fixes.push('Uzupełnij wartości docelowe wskaźników.')
      if (!src) fixes.push('Dodaj źródło weryfikacji do każdego wskaźnika (lista obecności, ankieta, dokumentacja zdjęciowa).')
      items.push({ id: 'indicators', title: 'Czy określono wskaźniki?', status: marks('indicators').fill ? 'brak_informacji' : fixes.length ? 'do_poprawy' : 'kompletne', why: src ? 'Wskaźniki mają źródła weryfikacji.' : 'Brak źródeł weryfikacji wskaźników.', fixes, sections: ['indicators', 'results'] })
    }
  }

  // 6. Budżet
  {
    const t = strip(S('budget')).replace(/(\d)\s(?=\d{3}\b)/g, '$1')
    const fixes: string[] = []
    let status: QualityStatus = 'kompletne'
    if (!filled('budget')) { status = 'brak_informacji'; fixes.push('Uzasadnij koszty i powiąż je z działaniami.') }
    else {
      if (p.fundingNeeded != null && !t.includes(String(p.fundingNeeded))) fixes.push(`Kwota wnioskowana z profilu (${formatPLN(p.fundingNeeded)}) nie pojawia się w uzasadnieniu budżetu – sprawdź spójność.`)
      if (p.fundingNeeded != null && (p.fundingNeeded > o.maxGrant || p.fundingNeeded < o.minGrant)) fixes.push(`Wnioskowana kwota jest poza zakresem programu (${formatPLN(o.minGrant)}–${formatPLN(o.maxGrant)}).`)
      if (overlap(S('budget'), S('activities')) < 2) fixes.push('Nazwij pozycje budżetu tak samo jak działania, których dotyczą.')
      if (/remont|adaptac/i.test(S('budget') + S('activities')) && o.ineligibleCosts.some((c) => /remont/i.test(c))) fixes.push('Regulamin wyklucza prace remontowe – usuń je z budżetu lub sfinansuj z innego źródła.')
      if (o.ownContribution.required && !/wkład/i.test(t)) fixes.push(`Program wymaga wkładu własnego (min. ${o.ownContribution.minPercent}%) – opisz go w budżecie.`)
      if (marks('budget').fill) { status = 'brak_informacji'; fixes.push('Uzupełnij kwoty dla poszczególnych działań.') }
      else if (fixes.length) status = 'do_poprawy'
      else if (marks('budget').verify) status = 'weryfikacja'
    }
    items.push({ id: 'budget', title: 'Czy budżet jest spójny z planowanymi działaniami?', status, why: status === 'kompletne' ? 'Budżet odnosi się do działań i kwoty wnioskowanej.' : 'Budżet wymaga uzupełnienia lub uspójnienia.', fixes, sections: ['budget', 'activities'] })
  }

  // 7. Kryteria oceny programu
  {
    const all = strip(SECTIONS.map((s) => S(s.id)).join(' ')).toLowerCase()
    const missing = o.evaluationCriteria.filter((c) => !c.keywords.some((k) => all.includes(k.toLowerCase())))
    items.push({
      id: 'criteria', title: 'Czy wniosek odnosi się do kryteriów oceny programu?',
      status: missing.length === 0 ? 'kompletne' : missing.length === o.evaluationCriteria.length ? 'brak_informacji' : 'do_poprawy',
      why: missing.length === 0 ? `Wniosek odnosi się do wszystkich ${o.evaluationCriteria.length} kryteriów oceny.` : `Nie znaleziono odniesień do ${missing.length} z ${o.evaluationCriteria.length} kryteriów.`,
      fixes: missing.map((c) => `Kryterium „${c.name}” (${c.maxPoints} pkt): ${c.description} Najlepiej w sekcji: ${c.sections.map((s) => SECTION_BY_ID[s].title).join(', ')}.`),
      sections: Array.from(new Set(missing.flatMap((c) => c.sections))),
    })
  }

  // 8. Dokumenty obowiązkowe
  {
    const missingDocs = o.requiredDocuments.filter((doc) => doc.mandatory && d.attachments[doc.id] === 'brak')
    items.push({
      id: 'documents', title: 'Czy przygotowano obowiązkowe załączniki?',
      status: missingDocs.length ? 'brak_informacji' : 'kompletne',
      why: missingDocs.length ? `Brakuje ${missingDocs.length} obowiązkowych załączników.` : 'Wszystkie obowiązkowe załączniki oznaczono jako gotowe lub niedotyczące.',
      fixes: missingDocs.map((doc) => `Przygotuj: ${doc.name}${doc.note ? ` (${doc.note})` : ''}`),
      sections: [],
    })
  }

  // 9. Dobre praktyki z poradników dla wnioskodawców
  {
    const res = evaluateDraftPractices(d, p, o)
    const failed = res.filter((r) => r.result === false)
    const verifyP = res.filter((r) => r.result === 'verify')
    const okN = res.filter((r) => r.result === true).length
    items.push({
      id: 'practices', title: 'Czy wniosek stosuje dobre praktyki z poradników?',
      status: !res.length ? 'brak_informacji' : failed.length ? 'do_poprawy' : verifyP.length ? 'weryfikacja' : 'kompletne',
      why: res.length ? `Spełnione wskazówki: ${okN} z ${res.length}. Wskazówki pochodzą z publicznych poradników (np. Podręcznik Wnioskodawcy PROO, webinarium NOWEFIO, Erasmus+ Programme Guide).` : 'Uzupełnij sekcje wniosku, aby ocenić stosowanie dobrych praktyk.',
      fixes: [
        ...failed.map((r) => `${r.practice.title} (${r.sectionId === 'general' ? 'cały wniosek' : SECTION_BY_ID[r.sectionId].title}): ${r.practice.text} [źródło: ${formatRefs(r.practice.refs)}]`),
        ...verifyP.map((r) => `Do sprawdzenia – ${r.practice.title}: ${r.practice.text} [źródło: ${formatRefs(r.practice.refs)}]`),
      ],
      sections: Array.from(new Set([...failed, ...verifyP].map((r) => r.sectionId).filter((s): s is SectionId => s !== 'general'))),
    })
  }

  // 10. Weryfikacja człowieka
  {
    const m = matchOpportunity(p, o)
    const unconfirmed = SECTIONS.filter((s) => d.sections[s.id].origin === 'ai' && !d.sections[s.id].confirmed)
    const verifyMarks = SECTIONS.filter((s) => marks(s.id).verify > 0)
    const formal = m.checks.filter((c) => c.status !== 'spelnione')
    const fixes = [
      ...unconfirmed.map((s) => `Przeczytaj i potwierdź propozycję AI w sekcji „${s.title}”.`),
      ...verifyMarks.map((s) => `Usuń lub potwierdź ${marks(s.id).verify} znacznik(i) [DO WERYFIKACJI] w sekcji „${s.title}”.`),
      ...formal.map((c) => `Wymóg formalny „${c.label}”: ${c.status === 'niespelnione' ? 'NIESPEŁNIONY' : 'do weryfikacji'} – ${c.detail}`),
    ]
    items.push({ id: 'human', title: 'Elementy wymagające weryfikacji przez człowieka', status: fixes.length ? 'weryfikacja' : 'kompletne', why: fixes.length ? 'Te elementy muszą zostać sprawdzone przez osobę składającą wniosek.' : 'Brak elementów oznaczonych do weryfikacji.', fixes, sections: [...unconfirmed.map((s) => s.id), ...verifyMarks.map((s) => s.id)] })
  }

  return items
}

// ================= Eksport =================

export function draftToText(d: ApplicationDraft, o: Opportunity, p: OrgProfile) {
  const prog = draftProgress(d)
  const lines: string[] = []
  lines.push(`WNIOSEK – WERSJA ROBOCZA`, `Projekt: ${d.title}`, `Nabór: ${o.name} (${o.funder})`)
  if (o.isDemo) lines.push(`UWAGA: DANE DEMONSTRACYJNE – NIE JEST TO AKTUALNY NABÓR`)
  lines.push(`Wnioskodawca: ${p.name || '—'} (${p.orgType ? ORG_TYPE_LABELS[p.orgType] : '—'})`, `Termin naboru: ${formatDate(o.deadline)}`, `Postęp: ${prog.pct}% · sekcje gotowe: ${prog.done}/${prog.total}`, `Wygenerowano w ImpactBridge: ${new Date().toLocaleString('pl-PL')}`, '')
  lines.push('Legenda: [UZUPEŁNIJ: …] – brakująca informacja; [DO WERYFIKACJI: …] – wymaga potwierdzenia. Dokument nie został złożony w instytucji.', '')
  for (const s of SECTIONS) {
    const st = d.sections[s.id]
    const origin = st.origin === 'ai' ? (st.confirmed ? 'propozycja AI – potwierdzona' : 'propozycja AI – NIEPOTWIERDZONA') : st.origin === 'profile' ? 'uzupełniono z profilu' : st.origin === 'user' ? 'treść użytkownika' : 'pusta'
    lines.push(`${s.number}. ${s.title.toUpperCase()}  [${origin}]`, st.content.trim() || '(brak odpowiedzi)', '')
  }
  lines.push('ZAŁĄCZNIKI')
  for (const doc of o.requiredDocuments) {
    const st = d.attachments[doc.id]
    lines.push(`- ${doc.name}${doc.mandatory ? ' (obowiązkowy)' : ''}: ${st === 'gotowy' ? 'gotowy' : st === 'nie_dotyczy' ? 'nie dotyczy' : 'BRAK'}`)
  }
  if (d.partnerNote) lines.push('', `Organizacja partnerska: ${d.partnerNote}`)
  return lines.join('\n')
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function draftToWordHtml(d: ApplicationDraft, o: Opportunity, p: OrgProfile) {
  const body = SECTIONS.map((s) => {
    const st = d.sections[s.id]
    const content = escapeHtml(st.content.trim() || '(brak odpowiedzi)')
      .replace(/\[(UZUPEŁNIJ|DO WERYFIKACJI):([^\]]*)\]/g, '<span style="background:#FFF1C2">[$1:$2]</span>')
      .replace(/\n/g, '<br/>')
    return `<h2>${s.number}. ${escapeHtml(s.title)}</h2><p>${content}</p>`
  }).join('')
  const docs = o.requiredDocuments.map((doc) => `<li>${escapeHtml(doc.name)}${doc.mandatory ? ' (obowiązkowy)' : ''}: <b>${d.attachments[doc.id] === 'gotowy' ? 'gotowy' : d.attachments[doc.id] === 'nie_dotyczy' ? 'nie dotyczy' : 'BRAK'}</b></li>`).join('')
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${escapeHtml(d.title)}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#16243F}h1{font-size:18pt}h2{font-size:13pt;margin-top:18pt;color:#0F766E}.demo{border:1px solid #c00;color:#c00;padding:6pt;font-weight:bold}</style></head><body>
<h1>${escapeHtml(d.title)}</h1>
${o.isDemo ? '<p class="demo">DANE DEMONSTRACYJNE – NIE JEST TO AKTUALNY NABÓR</p>' : ''}
<p>Nabór: ${escapeHtml(o.name)} (${escapeHtml(o.funder)})<br/>Wnioskodawca: ${escapeHtml(p.name || '—')}<br/>Termin: ${formatDate(o.deadline)}<br/>Wersja robocza wygenerowana w ImpactBridge – ${new Date().toLocaleString('pl-PL')}. Dokument nie został złożony.</p>
${body}<h2>Załączniki</h2><ul>${docs}</ul></body></html>`
}

export function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob(['﻿' + content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'wniosek'
