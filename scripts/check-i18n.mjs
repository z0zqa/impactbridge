/**
 * Kontrola tłumaczeń: wywołania tr() poza funkcjami (na poziomie modułu) liczą się przy imporcie – zanim aplikacja ustawi język –
 * więc zawsze dałyby tekst polski. Skrypt zgłasza takie miejsca (zamień na funkcję, getter albo bilingual()).
 * Uruchomienie: node scripts/check-i18n.mjs
 */
import ts from 'typescript'
import fs from 'node:fs'
import path from 'node:path'
const files = []
const walk = (d) => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) { if (!/__tests__|node_modules/.test(p)) walk(p) } else if (/\.tsx?$/.test(f)) files.push(p) } }
walk('src')
let bad = 0
for (const file of files) {
  const src = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const visit = (n, inFn) => {
    const fn = inFn || ts.isFunctionLike(n) || ts.isGetAccessor(n)
    if (!fn && ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'tr') {
      const { line } = src.getLineAndCharacterOfPosition(n.getStart())
      console.log(`${file}:${line + 1}: tr() na poziomie modułu`); bad++
    }
    ts.forEachChild(n, (c) => visit(c, fn))
  }
  visit(src, false)
}
console.log(bad ? `${bad} problemów` : 'OK: brak tr() na poziomie modułu')
process.exitCode = bad ? 1 : 0
