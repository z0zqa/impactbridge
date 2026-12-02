/** Zamienia `nazwa: tr(…)` w obiektach na poziomie modułu na `get nazwa() { return tr(…) }` (język liczony przy odczycie). */
import ts from 'typescript'
import fs from 'node:fs'
for (const file of process.argv.slice(2)) {
  let text = fs.readFileSync(file, 'utf8')
  const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const edits = []
  const visit = (n, inFn) => {
    const fn = inFn || ts.isFunctionLike(n) || ts.isGetAccessor(n)
    if (!fn && ts.isPropertyAssignment(n) && ts.isCallExpression(n.initializer) && ts.isIdentifier(n.initializer.expression) && n.initializer.expression.text === 'tr') {
      edits.push({ start: n.getStart(), end: n.getEnd(), text: `get ${n.name.getText()}() { return ${n.initializer.getText()} }` })
      return
    }
    ts.forEachChild(n, (c) => visit(c, fn))
  }
  visit(src, false)
  for (const e of edits.sort((a, b) => b.start - a.start)) text = text.slice(0, e.start) + e.text + text.slice(e.end)
  fs.writeFileSync(file, text)
  console.log(file, edits.length)
}
