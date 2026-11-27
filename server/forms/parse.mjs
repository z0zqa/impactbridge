/**
 * Odczyt struktury wzoru formularza BEZ modelu AI – reguły na tekście z PDF/DOCX/ODT.
 * Rozpoznaje: sekcje (I., II., CZĘŚĆ A, nagłówki Worda, wiersze WIELKIMI LITERAMI), pola (1., 2.1, listy numerowane,
 * etykiety z dwukropkiem, pytania), limity znaków, pola obowiązkowe (*, „opcjonalnie”), typ pola (opis, krótki tekst,
 * kwota, daty, oświadczenie, budżet, tabela) i instrukcje pod etykietą.
 * Każde pole ma `quote` – dosłowny fragment dokumentu, z którego powstało (do sprawdzenia przez użytkownika).
 * Wynik zawsze trafia do podglądu, w którym użytkownik poprawia i zatwierdza pola.
 */

const NOISE = [
  /^\d{1,3}\s*\/\s*\d{1,3}$/, /^(strona|str\.|page)\s*\d+(\s*(z|of|\/)\s*\d+)?$/i, /^https?:\/\/\S+(\s+\d+\/\d+)?$/i, /^[.…_\-–—=·•\s]{3,}$/,
  /^przejdź do pytania/i, /^twoja odpowiedź$/i, /^wybierz$/i, /^\(?\s*wypełnia\s+(organ|urząd|grantodawca)/i, /^\d{1,2}\.\d{1,2}\.\d{4},\s*\d{1,2}:\d{2}/,
  /^\* wskazuje wymagane pytanie$/i, /^(tak|nie)$/i, /^x$/i,
]
const isNoise = (l) => !l || NOISE.some((r) => r.test(l))

const ROMAN = /^([IVXL]{1,6})(?:[.)]\s+|\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ]{3}))(\S.*)$/
const PART = /^(?:CZĘŚĆ|Część|SEKCJA|Sekcja|Section|SECTION|Part|PART|Moduł|MODUŁ|Blok|BLOK)\s+([0-9IVXA-Z]{1,4})\b[.:)–-]?\s*(.*)$/
// „1.”, „2)”, „2.1”, „2.1.” – sama liczba bez kropki (np. „17 celów”) nie jest numerem pola
const NUM = /^(\d{1,2}(?:\.\d{1,2}){1,3}\.?|\d{1,2}[.)]|(?:[IVXL]{1,5}|[A-H])\.\d{1,2}(?:\.\d{1,2}){0,3}\.?)\s+(\S.*)$/
const LETTER = /^([a-h])[.)]\s+(\S.*)$/
const INSTR_START = /^(należy|proszę|prosimy|pouczenie|uwaga|przykład|w przypadku|wypełnia|instrukcja|zaznaczenie|ofertę należy|pamiętaj|opis powinien|please|note:|nb\b)/i
const CONSENT = /oświadcza(m|my)|wyrażam(y)? zgodę|potwierdzam(y)?\b|i declare|we declare|declaration/i

const letters = (s) => s.replace(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/g, '')
const isUpper = (s) => { const L = letters(s); return L.length >= 4 && L === L.toUpperCase() }
const isCaps = (s) => isUpper(s) && s.length <= 100
const DANGLING = /\s(na|w|i|do|o|z|oraz|dla|lub|że|od|po|przy|przez|a)$/i
const cleanLabel = (s) => s.replace(/\[\d+\]\s*⁾?|⁾|\s*\*+\s*$/g, '').replace(/\s{2,}/g, ' ').replace(/[:\s]+$/, '').trim()

export function charLimitOf(text) {
  const m = text.match(/(?:max(?:ymalnie|\.)?|maks(?:ymalnie|\.)?|do|limit(?:\s+znaków)?|nie więcej niż|up to|maximum|max\.?)\s*:?\s*(\d{1,2}[\s.]?\d{3}|\d{2,5})\s*(?:znak|zn\.|characters|chars|char\b)/i)
    ?? text.match(/(\d{1,2}[\s.]?\d{3}|\d{3,5})\s*(?:znaków|znaki|zn\.|characters)(?:\s*ze spacjami|\s*including spaces)?/i)
  if (!m) return null
  const n = Number(m[1].replace(/[\s.]/g, ''))
  return n >= 50 && n <= 50000 ? n : null
}

export function fieldTypeOf(label, instruction = '') {
  const t = `${label} ${instruction}`.toLowerCase()
  if (CONSENT.test(t)) return 'consent'
  const lab = label.toLowerCase()
  if (/^(budżet|kosztorys|szacunkowa kalkulacja|kalkulacj\w* (przewidywanych )?koszt|zestawienie koszt|preliminarz|budget)/.test(lab)) return 'budget'
  if (/termin realizacji|okres realizacji|data rozpoczęcia|data zakończenia|czas trwania projektu|start date|end date|duration/.test(lab)) return 'dates'
  if (/^(ile|ilu)\b|^liczba\b|^number of/.test(lab) && label.length < 100) return 'short'
  if (/(wnioskowan\w*|kwota|wartość|wysokość) (dotacji|dofinansowania|grantu|wsparcia|kwota)|kwot[aęy](?![a-ząćęłńóśźż])|amount requested|wkład własny \(kwota/.test(label.toLowerCase()) && label.length < 120 && !/na co|uzasadn|opisz/i.test(label)) return 'amount'
  if (/^(nazwa|adres|numer|nr\b|krs|nip|regon|e-?mail|telefon|imię|osoba (do kontaktu|upoważniona)|forma prawna|strona www|województwo|gmina|miejscowość|kod pocztowy|data\b|tytuł|organ\b|rodzaj zadania|dane osoby|powiat|ulica|pełna nazwa|bank)/.test(label.toLowerCase()) || /\b(e-mail|nip|regon|krs|telefon|kod pocztowy)\b/.test(label.toLowerCase())) return 'short'
  return 'long'
}

const isOptional = (s) => /\(?\s*(opcjonaln\w*|nieobowiązkow\w*|jeśli dotyczy|o ile dotyczy|jeżeli dotyczy|optional|if applicable)\s*\)?/i.test(s)

/** Usuwa nagłówki/stopki stron powtarzające się w PDF (data wydruku, adres, tytuł formularza na każdej stronie). */
function dropRepeated(lines) {
  const count = new Map()
  for (const l of lines) if (l.length > 8) count.set(l, (count.get(l) ?? 0) + 1)
  const pages = Math.max(1, lines.filter((l) => /\f/.test(l)).length)
  return lines.filter((l) => !(l.length > 8 && (count.get(l) ?? 0) >= Math.max(3, Math.ceil(pages * 0.6))))
}

/**
 * @param {string} text – tekst z extractText (z ewentualnymi znacznikami „§ ”, „№ ”, „ | ”)
 * @param {{ filename?: string }} opts
 */
export function parseFormStructure(text, { filename = 'formularz' } = {}) {
  const raw = text.replace(/\r/g, '').split(/\n|\f/).map((l) => l.replace(/ /g, ' ').replace(/\s+$/g, ''))
  // kilka pól w jednej linii (np. „Województwo *   I.3.2. Powiat”) → osobne linie
  const split = raw.flatMap((l) => l.trim().split(/\s+(?=(?:(?:[IVXL]{1,5}|[A-H])\.\d{1,2}(?:\.\d{1,2}){0,3}|\d{1,2}\.\d{1,2}(?:\.\d{1,2}){0,2})\.?\s+[A-ZĄĆĘŁŃÓŚŹŻ])/))
  const lines = dropRepeated(split.map((l) => l.trim())).filter((l) => !isNoise(l))
  const numberedDoc = lines.filter((x) => NUM.test(x.replace(/^[§№¦] /, ''))).length >= 4
  const sections = []
  let section = null
  let field = null
  let title = null
  let inConsent = false
  let subMode = false
  let lastTop = 0
  const ensureSection = () => { if (!section) { section = { title: 'Informacje ogólne', fields: [] }; sections.push(section) } return section }
  const pushField = (label, quote, extra = {}) => {
    const lab = cleanLabel(label)
    // wiersze kosztorysu („Koszt 1”, „Pozycja 2”) to dane tabeli budżetu, nie osobne pola
    if (/^(koszt|pozycja|wydatek|kategoria)\s*\d+$/i.test(lab)) {
      const sec = ensureSection()
      if (!sec.fields.some((f) => f.type === 'budget')) { field = { label: cleanLabel(sec.title.replace(/^[IVXL]+\.\s*/, '')) || 'Budżet', instruction: '', char_limit: null, required: true, type: 'budget', quote: sec.title, _star: false }; sec.fields.push(field) }
      return
    }
    if (lab.length < 3 || lab.length > 260) return
    const sec = ensureSection()
    if (sec.fields.some((f) => f.label.toLowerCase() === lab.toLowerCase())) { field = null; return }
    field = { label: lab, instruction: '', char_limit: null, required: !isOptional(label), type: 'long', quote: quote.slice(0, 300), _star: /\*\s*$/.test(label), ...extra }
    sec.fields.push(field)
  }
  const addInstruction = (l) => {
    if (!field || field.instruction.length > 600) return
    field.instruction = `${field.instruction} ${l}`.trim()
  }

  for (let i = 0; i < lines.length; i++) {
    let l = lines[i]
    const styledHeading = l.startsWith('§ ')
    const listItem = l.startsWith('№ ')
    const tableRow = l.startsWith('¦ ') || /\s\|(\s|$)/.test(l)
    l = l.replace(/^[§№¦] /, '')
    const next = lines[i + 1] ?? ''
    // podpunkty oświadczenia („Oświadczam(-my), że:” + lista) należą do jednego pola
    if (inConsent && (listItem || /^[a-z0-9]{1,2}[.)]\s/.test(l) || /^[a-ząćęłńóśźż]/.test(l))) { addInstruction(l); continue }

    // tytuł formularza
    if (!title && i < 60 && /(wniosek|oferta|formularz|sprawozdanie|application|karta zgłoszenia|zgłoszenie)/i.test(l) && l.length <= 140 && (isCaps(l) || styledHeading || i < 8)) {
      let t = l
      while (i + 1 < lines.length && t.length < 160 && lines[i + 1].length < 70 && !NUM.test(lines[i + 1]) && !ROMAN.test(lines[i + 1]) && /^[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/.test(lines[i + 1]) && !/[.!:]$/.test(t) && /(do|dla|na|i|w|o|z|NGO\.?)$/i.test(t.split(' ').pop() ?? '')) t = `${t} ${lines[++i]}`
      title = cleanLabel(t.replace(/\s+(POUCZENIE|Pouczenie|INSTRUKCJA|Instrukcja)\b.*$/, '')); continue
    }

    // wiersz tabeli
    if (tableRow) {
      const cells = l.split(/\s*\|\s*/).map((c) => c.trim()).map((c) => (/^(\S ){3,}\S$/.test(c) ? c.replace(/ /g, '') : c))
      const filled = cells.filter(Boolean)
      if (!filled.length) continue
      const first = filled[0]
      // wiersze z danymi tabeli (Lp. 1., „Koszt 1”, suma) – nie są polami
      if (/^\d{1,2}\.?$/.test(first) || /^(suma|razem|ogółem|total)\b/i.test(first) || /^lp\.?$/i.test(first)) { if (!field && section && /^lp\.?$/i.test(first)) pushField(section.title, section.title, { type: 'budget' }); if (field && /^lp\.?$/i.test(first)) { field._table = true; field.instruction = `${field.instruction} Tabela – kolumny: ${filled.slice(1).join(', ')}.`.trim(); if (/koszt|kwota|zł|pln|cena|wartość/i.test(filled.join(' '))) field.type = 'budget' } continue }
      const m = first.match(NUM)
      const label = m ? m[2] : first
      if (filled.length === 1 || m || (label.length >= 22 && filled.slice(1).every((c) => c.length <= 40))) {
        if (label.length <= 260 && !INSTR_START.test(label)) { pushField(label, first); if (filled.length > 1 && filled.slice(1).join(' ').length < 120) addInstruction(`(${filled.slice(1).join(', ')})`) } else addInstruction(label)
        continue
      }
      // nagłówek tabeli (kilka kolumn z tekstem) → pole tabelaryczne pod bieżącą etykietą albo nowe pole
      const header = filled.join(' / ')
      if (field && !field._table && filled.every((c) => c.length < 80)) { field._table = true; field.instruction = `${field.instruction} Tabela – kolumny: ${filled.join(', ')}.`.trim(); if (/koszt|kwota|zł|cena|wartość/i.test(header)) field.type = 'budget' }
      continue
    }

    // podwójna numeracja (np. wydruk formularza Google: „12.  13. OPIS PROJEKTU”) – zostaje numer autora formularza
    l = l.replace(/^\d{1,3}\.\s+(?=\d{1,3}(?:\.\d{1,2})*[.)]\s)/, '')
    // podpunkty po etykiecie zakończonej dwukropkiem („Opiszcie w skrócie:”, „Dane partnerów w tym:”) → instrukcja pola
    const subNum = l.match(/^(\d{1,2})[.)]\s+\S/)
    if (field && (/^\d{1,2}\)\s/.test(l) || (subMode && subNum && Number(subNum[1]) <= lastTop))) { addInstruction(l); continue }
    if (field && /:\s*\*?$/.test(l) && !NUM.test(l)) { addInstruction(l); subMode = true; continue }
    const numFirst = l.match(NUM)
    if (numFirst) {
      const key = numFirst[1].replace(/\.$/, '')
      const nx = next.replace(/^[§№¦] /, '').match(NUM)
      if (nx && nx[1].replace(/\.$/, '').startsWith(`${key}.`) && numFirst[2].length <= 120 && !/[?*]\s*$/.test(numFirst[2])) {
        section = { title: cleanLabel(`${key}. ${numFirst[2]}`), fields: [] }; sections.push(section); field = null; inConsent = false; subMode = false
        continue
      }
    }
    const numIsField = numFirst && !INSTR_START.test(numFirst[2])

    // sekcje
    const rm = l.match(ROMAN), pm = l.match(PART)
    if (!numIsField && ((rm && rm[2].length <= 140 && !INSTR_START.test(rm[2])) || (pm && l.length <= 140) || (styledHeading && l.length <= 140 && !NUM.test(l)) || (isCaps(l) && !CONSENT.test(l) && !/^(pouczenie|uwaga|instrukcja)/i.test(l) && !l.endsWith(':') && l.length >= 6))) {
      const t = cleanLabel(rm ? `${rm[1]}. ${rm[2]}` : l)
      if (/^(pouczenie|instrukcja|uwagi)/i.test(t.replace(/^[IVXL]+\.\s*/, ''))) { section = null; field = null; continue }
      section = { title: t, fields: [] }; sections.push(section); field = null; inConsent = false; subMode = false
      continue
    }

    // pola
    const nm = l.match(NUM)
    const looksDate = nm && /^\d{1,2}\s+(stycznia|lutego|marca|kwietnia|maja|czerwca|lipca|sierpnia|września|października|listopada|grudnia)/i.test(l)
    // pozycja listy numerowanej, po której zaczyna się tabela pól → to nagłówek sekcji (np. „II. Dane oferenta” jako lista w Wordzie)
    if (listItem && l.length <= 90 && !/[:?;.]$/.test(l) && (next.startsWith('¦ ') || /\s\|(\s|$)/.test(next)) && !/\*\s*$/.test(l) && !charLimitOf(l) && /^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(l)) {
      section = { title: cleanLabel(l), fields: [] }; sections.push(section); field = null; inConsent = false
      continue
    }
    if ((nm && !looksDate && !INSTR_START.test(nm[2]) && nm[2].length <= 240) || (listItem && !INSTR_START.test(l))) {
      let label = nm ? nm[2] : l
      let star = /\*\s*$/.test(label)
      label = label.replace(/\s*\*\s*$/, '')
      // etykieta zawinięta na kilka linii (PDF): dołącz krótkie kontynuacje zaczynające się małą literą
      while (i + 1 < lines.length && label.length < 220 && !/[:?)]$/.test(label) && lines[i + 1].length < 90 && !NUM.test(lines[i + 1]) && (/^[a-ząćęłńóśźż(]/.test(lines[i + 1]) || DANGLING.test(label) || (isUpper(label) && isCaps(lines[i + 1]) && !ROMAN.test(lines[i + 1])))) { const c = lines[++i]; if (/\*\s*$/.test(c)) star = true; label = `${label} ${c.replace(/\s*\*\s*$/, '')}` }
      if (star) label = `${label} *`
      if (nm) { lastTop = parseInt(nm[1], 10) || lastTop; subMode = false }
      if (CONSENT.test(label) && label.length > 120) { pushField('Oświadczenia', l, { type: 'consent' }); addInstruction(label); continue }
      pushField(label, nm ? l : l)
      continue
    }
    if (field && LETTER.test(l)) { addInstruction(l); continue }

    if (CONSENT.test(l) && /^oświadcza|^wyrażam|^i declare|^we declare/i.test(l)) {
      if (!field || field.type !== 'consent') pushField('Oświadczenia', l, { type: 'consent' })
      addInstruction(l)
      inConsent = /[:,]\s*$|że\s*:?$/.test(l)
      continue
    }
    // pytanie / etykieta z dwukropkiem; w formularzu z numeracją pytania bez numeru pod polem to podpowiedzi do tego pola
    if (field && numberedDoc && !/\*\s*$/.test(l)) { addInstruction(l); continue }
    if ((/\?\s*\*?$/.test(l) && l.length <= 220 && /^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(l)) || (/:\s*\*?$/.test(l) && l.length <= 120 && /^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(l) && !INSTR_START.test(l))) {
      pushField(l, l)
      continue
    }
    addInstruction(l)
  }

  const out = sections.map((s) => ({
    title: s.title,
    fields: s.fields.map((f) => {
      const instruction = f.instruction.replace(/\s+/g, ' ').trim().slice(0, 500) || null
      const type = f.type === 'long' ? fieldTypeOf(f.label, instruction ?? '') : f.type
      return { label: f.label, instruction, type, char_limit: charLimitOf(`${f.label} ${instruction ?? ''}`), required: f._star ? true : f.required, quote: f.quote }
    }),
  })).filter((s) => s.fields.length)

  // jeśli dokument używa gwiazdek do oznaczania wymaganych pól, pola bez gwiazdki są opcjonalne
  const starred = sections.some((s) => s.fields.some((f) => f._star))
  if (starred) for (const [si, s] of out.entries()) for (const [fi, f] of s.fields.entries()) { const src = sections.filter((x) => x.fields.length)[si]?.fields[fi]; if (src && !src._star && f.type !== 'consent' && f.type !== 'budget') f.required = false }

  const all = out.flatMap((s) => s.fields)
  const en = (text.match(/\b(the|and|of|project|organisation|please|describe)\b/gi) ?? []).length
  const pl = (text.match(/\b(oraz|projektu|zadania|który|należy|opis|organizacji)\b/gi) ?? []).length
  const warnings = []
  if (all.length < 3) warnings.push('Odczytano bardzo mało pól – dokument może mieć nietypowy układ. Dodaj brakujące pola ręcznie w podglądzie.')
  if (all.length > 120) warnings.push('Odczytano bardzo dużo pozycji – część może być instrukcjami, a nie polami. Usuń zbędne w podglądzie.')
  if (!all.some((f) => f.char_limit)) warnings.push('W dokumencie nie znaleziono limitów znaków – jeśli grantodawca je podaje (np. w systemie online), uzupełnij je.')
  return {
    form_title: title ?? filename.replace(/\.[a-z0-9]+$/i, ''),
    language: en > pl * 1.5 ? 'en' : 'pl',
    sections: out.slice(0, 40).map((s) => ({ ...s, fields: s.fields.slice(0, 60) })),
    warnings,
  }
}
