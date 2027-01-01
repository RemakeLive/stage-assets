// The publisher hashes the complete SFC, including its whitespace. Emit the
// original setup dialect only for the components already reviewed in that
// format. New SFCs use Stage's native TypeScript support and pass through.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { relative, sep } from 'node:path'
import { parse } from 'vue/compiler-sfc'
import ts from 'typescript'
import type { Plugin } from 'vite'

export const compatibility = new Set([
  'examples/engine/Motor.vue',
  'examples/nadir/01-mar.vue',
  'examples/nadir/02-relieve.vue',
  'examples/nadir/03-plancton.vue',
  'examples/nadir/04-sonar.vue',
  'examples/nadir/05-medusa.vue',
  'examples/nadir/07-profundidad.vue',
  'examples/nadir/08-espectro.vue',
  'examples/nadir/09-contacto.vue',
  'examples/nadir/10-trayectoria.vue',
  'examples/nadir/11-marco.vue',
  'examples/nadir/12-recompensa.vue',
  'examples/yoru/Lettering.vue',
  'examples/yoru/Petals.vue',
  'examples/yoru/Yoru.vue',
])

export function emitSetup(source: string, filename: string) {
  const { descriptor, errors } = parse(source, { filename })
  assert.deepEqual(errors, [])
  const setup = descriptor.scriptSetup
  const opening = '<script setup lang="ts">'
  assert(setup && source.startsWith(opening), filename)
  const text = setup.content
  const tree = ts.createSourceFile(filename + '.ts', text, ts.ScriptTarget.Latest, true)
  const cuts: [number, number][] = []
  function visit(node: ts.Node) {
    if (
      ts.isTypeAliasDeclaration(node) ||
      ts.isInterfaceDeclaration(node) ||
      (ts.isImportDeclaration(node) && node.importClause?.isTypeOnly)
    ) {
      assert.equal(text[node.end], '\n', 'Keep standalone type declarations on separate lines')
      cuts.push([node.getStart(tree), node.end + 1])
      return
    }
    if (ts.isTypeNode(node)) return
    if ((ts.isVariableDeclaration(node) || ts.isParameter(node)) && node.type)
      cuts.push([node.name.end, node.type.end])
    if (ts.isFunctionLike(node) && node.type) {
      const close = node.getChildren(tree).find((c) => c.kind === ts.SyntaxKind.CloseParenToken)
      assert(close)
      cuts.push([close.end, node.type.end])
    }
    if ((ts.isCallExpression(node) || ts.isNewExpression(node)) && node.typeArguments)
      cuts.push([node.expression.end, node.typeArguments.end + 1])
    if (ts.isNonNullExpression(node)) cuts.push([node.expression.end, node.end])
    if (ts.isAsExpression(node)) {
      // Only a bare identifier can lose parentheses without changing precedence.
      if (ts.isParenthesizedExpression(node.parent) && ts.isIdentifier(node.expression)) {
        cuts.push(
          [node.parent.getStart(tree), node.expression.getStart(tree)],
          [node.expression.end, node.parent.end],
        )
      } else cuts.push([node.expression.end, node.end])
    }
    ts.forEachChild(node, visit)
  }
  visit(tree)
  let cursor = 0
  const output = ['<script setup>']
  for (const [start, end] of cuts.sort(([a], [b]) => a - b)) {
    assert(start >= cursor && end <= text.length, 'Overlapping type syntax in ' + filename)
    output.push(text.slice(cursor, start))
    cursor = end
  }
  output.push(text.slice(cursor), source.slice(setup.loc.end.offset))
  return output.join('')
}

// Run before Vite's ?raw loader. Stage still verifies every complete payload
// against reviewed.json before any file can be published.
export function reviewedSetup(root: string): Plugin {
  return {
    name: 'reviewed-setup',
    enforce: 'pre',
    async load(id) {
      if (!id.endsWith('.vue?raw')) return
      const file = id.slice(0, -4)
      const name = relative(root, file).split(sep).join('/')
      if (!compatibility.has(name)) return
      const text = emitSetup(await readFile(file, 'utf8'), name)
      return 'export default ' + JSON.stringify(text)
    },
  }
}
