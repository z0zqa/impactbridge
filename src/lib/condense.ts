/**
 * DOPASOWANIE DO LIMITU ZNAKÓW – KONDENSACJA, NIE OBCINANIE
 * 1. bezpieczne skróty sformułowań (bez zmiany sensu),
 * 2. usuwanie całych zdań o najniższej wartości informacyjnej (ogólniki, powtórzenia), z zachowaniem
 *    zdań otwierających akapit i zdań z konkretami (liczby, nazwy),
 * 3. nigdy nie tniemy w połowie zdania – jeśli to nie wystarcza, pole dostaje status „za długie”
 *    i użytkownik (albo model AI na serwerze) przeredagowuje je świadomie.
 * Zwracamy listę pominiętych zdań, żeby było widać, co wypadło.
 */

export const GENERIC_PHRASES = [
  'innowacyjn', 'kompleksow', 'szeroko pojęt', 'w dzisiejszych czasach', 'synergi', 'holistyczn', 'na wysokim poziomie',
  'wszechstronn', 'wychodząc naprzeciw', 'niezwykle ważn', 'bardzo ważn', 'kluczow', 'unikaln', 'najwyższej jakości',
  'zrównoważony rozwój społeczności', 'aktywizacja społeczności lokalnej', 'podniesienie świadomości', 'wartość dodan',
]

const SAFE_REWRITES: [RegExp, string][] = [
  [/\s*\(według profilu[^)]*\)/gi, ''],
  [/\bw ramach projektu\s+/gi, ''],
  [/\bw celu\b/g, 'aby'],
  [/\bprzede wszystkim\s+/gi, ''],
  [/\bbardzo\s+/gi, ''],
  [/\bznajdującego się\s+/gi, ''],
  [/\bco najmniej\b/gi, 'min.'],
  [/\bmiędzy innymi\b/gi, 'm.in.'],
  [/\bna przykład\b/gi, 'np.'],
  [/[ \t]{2,}/g, ' '],
  [/\n{3,}/g, '\n\n'],
]

export interface CondenseResult {
  text: string
  condensed: boolean
  /** Treść mieści się w limicie. */
  fits: boolean
  omitted: string[]
  originalLength: number
}

interface Unit { text: string; para: number; first: boolean; header: boolean; score: number; removed: boolean; sepAfter: string }

function genericCount(s: string) {
  const l = s.toLowerCase()
  return GENERIC_PHRASES.filter((g) => l.includes(g)).length
}

export function condense(text: string, limit?: number): CondenseResult {
  const originalLength = text.length
  if (!limit || text.length <= limit) return { text, condensed: false, fits: true, omitted: [], originalLength }
  let t = text
  for (const [re, rep] of SAFE_REWRITES) t = t.replace(re, rep)
  t = t.trim()
  if (t.length <= limit) return { text: t, condensed: true, fits: true, omitted: [], originalLength }

  // podział na jednostki: zdania w liniach; zapamiętujemy separatory, by odtworzyć układ
  const units: Unit[] = []
  t.split('\n').forEach((line, li, lines) => {
    const sentences = line.match(/[^.!?]+(?:[.!?]+|$)\s*/gu) ?? [line]
    sentences.forEach((s, si) => {
      const txt = s.trim()
      if (!txt) return
      const header = /:$/.test(txt) && txt.length < 120
      let score = 1
      if (si === 0) score += 1.5
      if (li === 0 && si === 0) score += 5
      if (/\d/.test(txt)) score += 1.5
      if (/[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+\s+[A-ZĄĆĘŁŃÓŚŹŻ]/.test(txt.slice(1))) score += 0.5
      score -= genericCount(txt) * 1.2
      score -= Math.min(1, txt.length / 600)
      units.push({ text: txt, para: li, first: si === 0, header, score, removed: false, sepAfter: si === sentences.length - 1 ? (li < lines.length - 1 ? '\n' : '') : ' ' })
    })
  })
  const render = () => {
    const live = units.filter((u) => !u.removed)
    // nagłówek bez treści pod spodem też wypada
    return live.map((u, i) => {
      if (u.header) {
        const next = live[i + 1]
        if (!next || next.header) return ''
      }
      return u.text + u.sepAfter
    }).join('').replace(/\n{3,}/g, '\n\n').replace(/[ \t]+\n/g, '\n').trim()
  }
  const omitted: string[] = []
  let out = render()
  const order = units.map((u, i) => ({ u, i })).filter(({ u }) => !u.header && !(u.para === 0 && u.first)).sort((a, b) => a.u.score - b.u.score || b.i - a.i)
  for (const { u } of order) {
    if (out.length <= limit) break
    u.removed = true
    omitted.push(u.text)
    out = render()
  }
  return { text: out, condensed: true, fits: out.length <= limit, omitted, originalLength }
}
