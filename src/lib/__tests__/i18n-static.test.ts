/**
 * RYGORYSTYCZNA KONTROLA TŁUMACZEŃ (statyczna, AST całego src/).
 * 1. Każde tr(pl, en): tekst angielski niepusty, bez polskich słów, których nie ma w wersji polskiej (nazwy własne mogą się powtarzać),
 *    i z tymi samymi zmiennymi ${…} co wersja polska (nie gubimy ani nie dodajemy danych w tłumaczeniu).
 * 2. Zakaz porównywania danych z przetłumaczonym tekstem (np. o.geography.scope === tr('cała Polska', …)) – w EN zawsze false.
 * 3. Brak polskiego tekstu w JSX poza tr() (tekst, placeholder, aria-label, title, label, hint, alt).
 * 4. Brak tr() na poziomie modułu (liczony przy imporcie, zanim ustawimy język).
 * 5. Słowniki bilingual(): obie wersje niepuste, angielska bez polskich znaków.
 */
import { describe, expect, it } from 'vitest'
import ts from 'typescript'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(__dirname, '../../..')
const files: string[] = []
const walk = (d: string) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (!/__tests__|node_modules/.test(p)) walk(p) } else if (/\.tsx?$/.test(f) && !/\.d\.ts$/.test(f)) files.push(p) } }
walk(path.join(ROOT, 'src'))
const parsed = files.map((file) => ({ file: path.relative(ROOT, file), src: ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS) }))

const PL_CHARS = /[ąęśćżźńłóĄĘŚĆŻŹŃŁÓ]/
const PL_WORD = /[\p{L}]*[ąęśćżźńłóĄĘŚĆŻŹŃŁÓ][\p{L}]*/gu
/**
 * Polskie słowo w tekście angielskim jest dozwolone tylko jako: nazwa własna (wielka litera, nie na początku zdania),
 * cytat („…”, "…", ‘…’, “…”), oficjalny znacznik [UZUPEŁNIJ…]/[DO WERYFIKACJI…] lub tekst w nawiasie po nazwie (np. „VR (Vereinsregister)”).
 */
export function allowedPolishInEnglish(text: string, at: number, w: string): boolean {
  const before = text.slice(0, at)
  const open = (o: string, c: string) => before.split(o).length - 1 > before.split(c).length - 1
  if (open('„', '”') || open('“', '”') || open('‘', '’') || open('[', ']') || (before.split('"').length - 1) % 2 === 1) return true
  const sentenceStart = /(^|[.!?:–]\s*)$/.test(before.trimEnd() === before ? before : before.trimEnd() + ' ') && /(^|[.!?]\s+)$/.test(before) && !/\b(e\.g|i\.e|etc|cf)\.\s+$/i.test(before)
  return /^\p{Lu}/u.test(w) && !sentenceStart && before.trim().length > 0
}
const where = (src: ts.SourceFile, n: ts.Node) => `${src.fileName.replace(ROOT + '/', '')}:${src.getLineAndCharacterOfPosition(n.getStart()).line + 1}`
const isTr = (n: ts.Node): n is ts.CallExpression => ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'tr'
const isTrCall = (n: ts.Node): boolean => isTr(n)
const isTextArg = (n: ts.Node) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n)

/** Tekst stały szablonu (bez wyrażeń) – do analizy słów. */
function staticText(n: ts.Expression): string {
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return n.text
  if (ts.isTemplateExpression(n)) return [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join(' ')
  return ''
}
/** Funkcje pomocnicze/językowe – nie są „danymi” (np. odmiana liczebników tylko po polsku). */
const HELPERS = new Set(['tr', 'undefined', 'pluralPl', 'plural', 'Boolean', 'String', 'Number', 'Math', 'JSON', 'Array', 'Object', 'EU_COUNTRIES', 'REGION_PL', 'locale'])
/** Normalizacja wariantów językowych tej samej danej: namePl/nameEn → name, x.pl/x.en → x.L. */
const norm = (s: string) => s.replace(/^(pl|en)$/, 'L').replace(/\.(pl|en)\b/g, '.L').replace(/(Pl|En|PL|EN)\b/g, '')
/**
 * Sygnatura danych argumentu tr(): korzenie wolnych zmiennych (bez parametrów lambd, literałów i funkcji pomocniczych),
 * np. tr(`Nabór obejmuje woj. ${p.voivodeship}`, …) → ['p'].
 */
function dataSignature(n: ts.Expression): string[] {
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return []
  const out = new Set<string>()
  const bound = new Set<string>()
  const collectBound = (x: ts.Node) => { if ((ts.isArrowFunction(x) || ts.isFunctionExpression(x))) for (const prm of x.parameters) prm.name.getText().replace(/[{}[\]\s]/g, '').split(',').forEach((v) => bound.add(v)); ts.forEachChild(x, collectBound) }
  collectBound(n)
  const visit = (x: ts.Node) => {
    if (ts.isPropertyAccessExpression(x) || ts.isElementAccessExpression(x)) { let r: ts.Expression = x; while (ts.isPropertyAccessExpression(r) || ts.isElementAccessExpression(r) || ts.isNonNullExpression(r) || ts.isCallExpression(r)) { if (ts.isElementAccessExpression(r)) visit(r.argumentExpression); if (ts.isCallExpression(r)) r.arguments.forEach(visit); r = ts.isCallExpression(r) ? r.expression : r.expression } ; if (ts.isIdentifier(r) && !bound.has(r.text) && !HELPERS.has(r.text)) out.add(norm(r.text)); else visit(r); return }
    if (ts.isIdentifier(x) && !bound.has(x.text) && !HELPERS.has(x.text)) out.add(norm(x.text))
    if (ts.isPropertyAssignment(x)) { visit(x.initializer); return }
    ts.forEachChild(x, visit)
  }
  visit(n)
  return Array.from(out).sort()
}

/** Świadome wyjątki (plik:linia → powód): tłumaczenie z innego źródła danych o tym samym znaczeniu. */
const SIGNATURE_OK: [string, string][] = [
  ['src/components/workspace/BudgetEditor.tsx', 'etykieta typu kosztu: polska z COST_TYPE_LABELS (wartość), angielska z COST_TYPE_EN (klucz)'],
  ['src/lib/live/types.ts', 'etykieta kategorii uprawnionych: polska z danych (base), angielska ze słownika APPLICANT_EN'],
  ['src/data/sections.ts', 'getter sekcji: pl[k] i en[i] to ta sama właściwość (title/question/guidance)'],
]

const trCalls: { at: string; pl: ts.Expression; en: ts.Expression }[] = []
for (const { src } of parsed) {
  const visit = (n: ts.Node) => { if (isTr(n) && n.arguments.length === 2) trCalls.push({ at: where(src, n), pl: n.arguments[0], en: n.arguments[1] }); ts.forEachChild(n, visit) }
  visit(src)
}

describe('tr(pl, en) – każde wywołanie w kodzie', () => {
  it('znaleziono wywołania (sanity)', () => expect(trCalls.length).toBeGreaterThan(1500))

  it('tekst angielski niepusty', () => {
    const bad = trCalls.filter((c) => isTextArg(c.en) && !staticText(c.en).trim() && !ts.isTemplateExpression(c.en)).map((c) => c.at)
    expect(bad).toEqual([])
  })

  it('w tekście angielskim nie ma polskich słów spoza wersji polskiej (nazwy własne i cytaty mogą się powtarzać)', () => {
    const bad: string[] = []
    for (const c of trCalls) {
      if (!isTextArg(c.en)) continue
      const pl = staticText(c.pl)
      const en = staticText(c.en)
      for (const m of en.matchAll(PL_WORD)) {
        const w = m[0]
        if (!pl.includes(w)) { bad.push(`${c.at}: „${w}”`); continue }
        if (!allowedPolishInEnglish(en, m.index!, w)) bad.push(`${c.at}: „${w}” (polskie słowo poza nazwą własną/cytatem)`)
      }
    }
    expect(bad).toEqual([])
  })

  it('te same dane ${…} w obu wersjach (tłumaczenie nie gubi ani nie dodaje zmiennych)', () => {
    const bad: string[] = []
    for (const c of trCalls) {
      // tr(STAŁA_PL, 'English text') – tłumaczenie stałej tekstowej, nie danych
      if (ts.isIdentifier(c.pl) && /^[A-Z][A-Z0-9_]+$/.test(c.pl.text) && (ts.isStringLiteral(c.en) || ts.isNoSubstitutionTemplateLiteral(c.en))) continue
      const a = dataSignature(c.pl).join(','), b = dataSignature(c.en).join(',')
      if (a !== b && !SIGNATURE_OK.some(([f, why]) => c.at.startsWith(f) && why)) bad.push(`${c.at}: PL[${a}] ≠ EN[${b}]`)
    }
    expect(bad).toEqual([])
  })

  it('wersja angielska różni się od polskiej, gdy polska zawiera polskie znaki', () => {
    const bad = trCalls.filter((c) => isTextArg(c.pl) && isTextArg(c.en) && c.pl.getText() === c.en.getText() && PL_CHARS.test(staticText(c.pl))).map((c) => c.at)
    expect(bad).toEqual([])
  })
})

describe('logika nie zależy od języka', () => {
  it('brak porównań danych z tr() (===, !==, case, includes/startsWith/endsWith/test/match/indexOf)', () => {
    const bad: string[] = []
    for (const { src } of parsed) {
      const visit = (n: ts.Node) => {
        if (ts.isBinaryExpression(n) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken].includes(n.operatorToken.kind) && (isTr(n.left) || isTr(n.right))) bad.push(where(src, n))
        if (ts.isCaseClause(n) && isTr(n.expression)) bad.push(where(src, n))
        if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && ['includes', 'startsWith', 'endsWith', 'test', 'match', 'indexOf', 'localeCompare'].includes(n.expression.name.text) && n.arguments.some(isTr)) bad.push(where(src, n))
        ts.forEachChild(n, visit)
      }
      visit(src)
    }
    expect(bad).toEqual([])
  })

  it('tr() nie jest liczone na poziomie modułu (przed ustawieniem języka)', () => {
    const bad: string[] = []
    for (const { src } of parsed) {
      const visit = (n: ts.Node, inFn: boolean) => {
        const fn = inFn || ts.isFunctionLike(n) || ts.isGetAccessor(n)
        if (!fn && isTr(n)) bad.push(where(src, n))
        ts.forEachChild(n, (c) => visit(c, fn))
      }
      visit(src, false)
    }
    expect(bad).toEqual([])
  })
})

/**
 * Wykrywanie polskiego tekstu także BEZ polskich znaków („Dodaj plik”, „Czego brakuje do wniosku?”):
 * polskie znaki albo typowe polskie słowo interfejsu.
 */
const PL_LEXICON = /\b(nie|jest|oraz|lub|albo|dla|przez|czy|jak|jaki|jakie|czego|brakuje|wniosku|wniosek|naboru|nabory|projektu|projekt|organizacji|zapytaj|dodaj|pobierz|wybierz|zapisz|edytuj|ukryj|zamknij|szukaj|wczytywanie|brak|termin|kwota|tak|wszystkie|wyniki|plik|profil|misja|odbiorcy|miejsce|tematy|warunki|dotyczy|sprawdzono|dopasowanie|rekomendacja|sugestia|przyznano|wnioskowano|historia|faktycznie|programowe|administracyjne|zrealizowane|niezrealizowane|ustawiona|sekcja|dlaczego|rola|firma|od|wersji|asystent|asystenta|pkt|maks)\b/i
const isPolish = (t: string) => PL_CHARS.test(t) || PL_LEXICON.test(t)
/** Teksty identyczne w obu językach (marki, skróty, terminy międzynarodowe). */
const SAME_IN_BOTH = /^(ImpactBridge( · EU| Network)?|Network|Word|Partner|Status|Model:|Problem:|demo|Menu|E-mail|KB ·|: Node|, port|, API|NOWEFIO 2027 · P2–4|Demo: Srebrny Krok)$/

describe('JSX – brak polskiego tekstu poza tr()', () => {
  const ATTRS = new Set(['placeholder', 'aria-label', 'title', 'label', 'hint', 'alt', 'heading', 'description', 'emptyText'])
  const insidePl = (n: ts.Node) => { for (let p: ts.Node | undefined = n.parent; p; p = p.parent) { const el = ts.isJsxElement(p) ? p.openingElement : ts.isJsxSelfClosingElement(p) ? p : null; if (el?.attributes.properties.some((a) => ts.isJsxAttribute(a) && a.name.getText() === 'lang' && a.initializer?.getText().includes('pl'))) return true } return false }
  const tplStatic = (e: ts.Expression) => (ts.isTemplateExpression(e) ? [e.head.text, ...e.templateSpans.map((x) => x.literal.text)].join(' ') : ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e) ? e.text : '')
  it('tekst JSX, atrybuty (także szablony `…${x}`) i literały w {…} – po polsku tylko przez tr() albo w elemencie lang="pl"', () => {
    const bad: string[] = []
    for (const { src } of parsed.filter((x) => x.file.endsWith('.tsx'))) {
      const visit = (n: ts.Node) => {
        if (ts.isJsxText(n)) { const t = n.text.replace(/\s+/g, ' ').trim(); if (/\p{L}{2,}/u.test(t) && !SAME_IN_BOTH.test(t) && isPolish(t) && !insidePl(n)) bad.push(`${where(src, n)}: ${t.slice(0, 60)}`) }
        if (ts.isJsxAttribute(n) && ATTRS.has(n.name.getText()) && n.initializer) {
          const e = ts.isJsxExpression(n.initializer) ? n.initializer.expression : n.initializer
          if (e && !isTr(e)) { const t = tplStatic(e as ts.Expression); if (t && !SAME_IN_BOTH.test(t.trim()) && isPolish(t)) bad.push(`${where(src, n)}: ${n.name.getText()}=${e.getText().slice(0, 60)}`) }
        }
        if (ts.isJsxExpression(n) && n.expression && (ts.isStringLiteral(n.expression) || ts.isNoSubstitutionTemplateLiteral(n.expression)) && isPolish(n.expression.text) && !insidePl(n)) bad.push(`${where(src, n)}: {'${n.expression.text.slice(0, 50)}'}`)
        ts.forEachChild(n, visit)
      }
      visit(src)
    }
    expect(bad).toEqual([])
  })

  it('literały w wyrażeniach JSX (gałęzie ? :, ||, ??) – po polsku tylko przez tr()', () => {
    const bad: string[] = []
    const insideTr = (x: ts.Node) => { for (let q = x.parent; q; q = q.parent) if (isTrCall(q)) return true; return false }
    for (const { src } of parsed.filter((x) => x.file.endsWith('.tsx'))) {
      const visit = (n: ts.Node, inJsx: boolean) => {
        const here = inJsx || ts.isJsxExpression(n)
        if (here && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && /\p{L}+\s+\p{L}+/u.test(n.text) && isPolish(n.text) && !insideTr(n) && !insidePl(n)) {
          const p = n.parent
          const neutral = (ts.isBinaryExpression(p) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(p.operatorToken.kind)) || ts.isCaseClause(p) || ts.isElementAccessExpression(p) || (ts.isPropertyAssignment(p) && p.name === n) || ts.isCallExpression(p)
          if (!neutral) bad.push(`${where(src, n)}: '${n.text.slice(0, 60)}'`)
        }
        ts.forEachChild(n, (c) => visit(c, here && !ts.isJsxElement(c) && !ts.isJsxSelfClosingElement(c)))
      }
      visit(src, false)
    }
    expect(bad).toEqual([])
  })

  it('argumenty i wartości domyślne w komponentach: polskie zdania tylko przez tr()', () => {
    // literał z co najmniej dwoma słowami w pliku .tsx, przekazany jako argument wywołania lub wartość domyślna parametru
    const bad: string[] = []
    for (const { src } of parsed.filter((x) => x.file.endsWith('.tsx'))) {
      const visit = (n: ts.Node) => {
        const lit = (e: ts.Node | undefined) => e && (ts.isStringLiteral(e) || ts.isNoSubstitutionTemplateLiteral(e)) && /\p{L}+\s+\p{L}+/u.test(e.text) && isPolish(e.text)
        const inTr = (x: ts.Node) => { for (let q = x.parent; q; q = q.parent) if (isTr(q)) return true; return false }
        const isConsole = ts.isCallExpression(n) && /^console\./.test(n.expression.getText())
        if (ts.isCallExpression(n) && !isTrCall(n) && !isConsole && !inTr(n) && !(ts.isIdentifier(n.expression) && ['bilingual', 'cn', 'clsx', 'require', 'test', 'match', 'replace', 'split', 'includes', 'startsWith'].includes(n.expression.text)) && !(ts.isPropertyAccessExpression(n.expression) && ['test', 'match', 'replace', 'split', 'includes', 'startsWith', 'endsWith', 'indexOf', 'get', 'setItem', 'getItem', 'querySelector'].includes(n.expression.name.text)))
          for (const a of n.arguments) if (lit(a)) bad.push(`${where(src, a)}: ${a.getText().slice(0, 60)}`)
        if (ts.isBindingElement(n) && lit(n.initializer)) bad.push(`${where(src, n)}: ${n.getText().slice(0, 60)}`)
        if (ts.isParameter(n) && lit(n.initializer)) bad.push(`${where(src, n)}: ${n.getText().slice(0, 60)}`)
        ts.forEachChild(n, visit)
      }
      visit(src)
    }
    expect(bad).toEqual([])
  })
})

describe('polskie stałe tekstowe', () => {
  it('stała modułu z polskim tekstem nie trafia do JSX wprost (tylko przez tr() albo funkcję)', () => {
    const consts = new Set<string>()
    for (const { src } of parsed) for (const st of src.statements) if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) {
      const init = d.initializer
      if (ts.isIdentifier(d.name) && init && (ts.isStringLiteral(init) || ts.isNoSubstitutionTemplateLiteral(init)) && PL_CHARS.test(init.text)) consts.add(d.name.text)
    }
    expect(consts.size).toBeGreaterThan(0)
    const bad: string[] = []
    for (const { src } of parsed.filter((x) => x.file.endsWith('.tsx'))) {
      const visit = (n: ts.Node) => {
        if (ts.isJsxExpression(n) && n.expression && ts.isIdentifier(n.expression) && consts.has(n.expression.text)) bad.push(`${where(src, n)}: {${n.expression.text}}`)
        if (ts.isJsxAttribute(n) && n.initializer && ts.isJsxExpression(n.initializer) && n.initializer.expression && ts.isIdentifier(n.initializer.expression) && consts.has(n.initializer.expression.text)) bad.push(`${where(src, n)}: ${n.name.getText()}={${n.initializer.expression.text}}`)
        ts.forEachChild(n, visit)
      }
      visit(src)
    }
    expect(bad).toEqual([])
  })
})

describe('słowniki bilingual()', () => {
  it('każda para [pl, en]: obie niepuste, angielska bez polskich słów spoza polskiej', () => {
    const bad: string[] = []
    let n = 0
    for (const { src } of parsed) {
      const visit = (x: ts.Node) => {
        if (ts.isCallExpression(x) && ts.isIdentifier(x.expression) && x.expression.text === 'bilingual' && x.arguments[0] && ts.isObjectLiteralExpression(x.arguments[0])) {
          for (const p of x.arguments[0].properties) {
            if (!ts.isPropertyAssignment(p) || !ts.isArrayLiteralExpression(p.initializer)) { bad.push(`${where(src, p)}: wpis nie jest parą`); continue }
            const [a, b] = p.initializer.elements
            if (!a || !b || !ts.isStringLiteral(a) || !ts.isStringLiteral(b)) { bad.push(`${where(src, p)}: para nie jest literałami`); continue }
            n++
            if (!a.text.trim() || !b.text.trim()) bad.push(`${where(src, p)}: pusta etykieta`)
            for (const w of b.text.match(PL_WORD) ?? []) if (!a.text.includes(w)) bad.push(`${where(src, p)}: „${w}”`)
          }
        }
        ts.forEachChild(x, visit)
      }
      visit(src)
    }
    expect(n).toBeGreaterThan(50)
    expect(bad).toEqual([])
  })
})
