import type { AnswerEntry, MissingItem } from '@/types'

/**
 * PROPOZYCJE BEZ ZNACZNIKÓW W TREŚCI
 * Szablony i model zgłaszają brakujące informacje znacznikiem [UZUPEŁNIJ: …]. Zamiast zostawiać dziesiątki
 * znaczników w prozie:
 *  1. jeśli w banku odpowiedzi jest odpowiedź – wstawiamy ją,
 *  2. w przeciwnym razie usuwamy fragment, który bez tej informacji byłby pusty lub niegramatyczny,
 *     a pytanie trafia do panelu „Brakujące informacje”,
 *  3. [DO WERYFIKACJI: …] trafia na listę „do potwierdzenia”, nie do treści,
 *  4. nagłówki, pod którymi nic nie zostało, są usuwane.
 */

const FILL = /\[UZUPEŁNIJ:\s*([^\]]*)\]/g

export const questionKey = (q: string) =>
  q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)

const cap = (q: string) => q.replace(/\s+/g, ' ').trim().replace(/^./, (c) => c.toUpperCase())
const stripBullet = (s: string) => s.replace(/^[\s•\-–]*(\d+[.)]\s*)?/, '')

export interface ProcessedDraft {
  content: string
  missing: MissingItem[]
  verify: string[]
  /** Ile braków uzupełniono odpowiedziami z banku. */
  answered: number
}

const HOLLOW_LABEL = /^([\s•\-–]*(?:\d+[.)]\s*)?)([^:[\]]{1,90}):\s*\[UZUPEŁNIJ:\s*([^\]]*)\]\s*[.;]?\s*$/
const ONLY_MARK = /^\s*\[UZUPEŁNIJ:\s*([^\]]*)\]\s*[.;]?\s*$/

export function processDraft(text: string, answers: Record<string, AnswerEntry> = {}): ProcessedDraft {
  const missing = new Map<string, MissingItem>()
  const verify: string[] = []
  let answered = 0
  const ans = (k: string) => answers[k]?.answer?.trim() || ''
  const need = (m: MissingItem) => { if (!missing.has(m.key)) missing.set(m.key, m) }

  const t = text.replace(/\[DO WERYFIKACJI:\s*([^\]]*)\]/g, (_m, q: string) => { verify.push(cap(q)); return '' })

  const out = t.split('\n').map((line) => {
    if (!/\[UZUPEŁNIJ:/.test(line)) return line
    // fragmenty: zdania oraz elementy rozdzielone „·” (separator zachowujemy)
    const pieces = line.split(/(\s+·\s+|(?<=[\p{Ll}\]][.!?])\s+(?=[\p{Lu}•[]))/u)
    const head = stripBullet(pieces[0].replace(FILL, '').replace(/[:\s]+$/, '')).slice(0, 70)
    const res: string[] = []
    for (let i = 0; i < pieces.length; i += 2) {
      const seg = pieces[i]
      const sep = pieces[i - 1] ?? ''
      let value: string | null = seg
      if (/\[UZUPEŁNIJ:/.test(seg)) {
        const hl = seg.match(HOLLOW_LABEL)
        const om = seg.match(ONLY_MARK)
        if (hl) {
          // „Etykieta: [UZUPEŁNIJ: podpowiedź]” → pytanie o etykietę
          const label = hl[2].trim()
          const key = questionKey(`${label} ${hl[3]}`)
          const a = ans(key)
          if (a) { answered++; value = `${hl[1]}${label}: ${a.replace(/\.$/, '')}.` } else { need({ key, question: hl[3]?.trim() ? `${cap(label)} – ${hl[3].trim().replace(/[.:]$/, '')}` : cap(label), hint: cap(hl[3]) }); value = null }
        } else if (om) {
          // samodzielny znacznik w elemencie listy, np. „· [UZUPEŁNIJ: źródło]”
          const q = head ? `${cap(om[1])} – ${head}` : cap(om[1])
          const key = questionKey(q)
          const a = ans(key)
          if (a) { answered++; value = a } else { need({ key, question: q }); value = null }
        } else {
          // znaczniki wewnątrz zdania → pytanie „dokończ zdanie”, odpowiedź zastępuje całe zdanie
          const template = stripBullet(seg).replace(FILL, '…').replace(/\s+/g, ' ').trim()
          const hints = [...seg.matchAll(FILL)].map((x) => x[1].trim())
          const key = questionKey(template)
          const a = ans(key)
          const bullet = seg.match(/^[\s•\-–]*(\d+[.)]\s*)?/)?.[0] ?? ''
          if (a) { answered++; value = `${bullet}${a}` } else { need({ key, question: `Dokończ zdanie: „${template}”`, hint: hints.map(cap).join(' · '), sentence: true }); value = null }
        }
      }
      if (value != null && value.trim()) res.push((res.length ? sep : '') + value)
    }
    const joined = res.join('').trim()
    return /^[\s•\-–\d.):;,]*$/.test(joined) ? '' : joined
  })

  // usuń nagłówki, pod którymi nic nie zostało (np. „Cele szczegółowe:”)
  const lines = out.map((l) => l.replace(/\s+$/, ''))
  const kept: string[] = []
  lines.forEach((l, i) => {
    const isHeader = /:$/.test(l.trim()) && l.trim().length <= 160
    if (isHeader) {
      const next = lines.slice(i + 1).find((x) => x.trim())
      if (!next || (/:$/.test(next.trim()) && next.trim().length <= 160)) return
    }
    kept.push(l)
  })
  // etykieta, której treść w całości trafiła do pytań („Cel główny:” bez zdania), nie zostaje w tekście wniosku
  const pruned = kept.filter((line, i) => {
    if (!/^[^:\n]{2,60}:\s*$/.test(line.trim())) return true
    const next = kept.slice(i + 1).find((x) => x.trim())
    return !!next && !/^[^:\n]{2,60}:/.test(next.trim()) && /^\s*(\d+[.)]|[-•])/.test(next)
  })
  const content = pruned.join('\n').replace(/\n{3,}/g, '\n\n').trim()
  return { content, missing: [...missing.values()], verify, answered }
}

/** Liczy znaczniki pozostawione w tekście (wpisane ręcznie albo ze starszej wersji danych). */
export function countLegacyMarkers(text: string) {
  return (text.match(/\[UZUPEŁNIJ:[^\]]*\]/g) ?? []).length
}
