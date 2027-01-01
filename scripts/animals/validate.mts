// Optional cross-check using the same validator installation as Costa.
import type { Catalog } from '../catalog-contract.mjs'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const validator: typeof import('gltf-validator') = createRequire(
  new URL('../../test-results/validation/package.json', import.meta.url),
)('gltf-validator')
const { assets }: Catalog = JSON.parse(await readFile('public/assets/catalog.json', 'utf8'))
const rows = assets.filter((a) => a.id.startsWith('animal-'))
assert.ok(rows.length)
for (const row of rows) {
  const { issues } = await validator.validateBytes(await readFile('public/assets/' + row.model))
  assert.equal(
    issues.numWarnings + issues.numErrors,
    0,
    row.id + ' ' + JSON.stringify(issues.messages.slice(0, 3)),
  )
}
console.log('Khronos', validator.version(), rows.length, 'animal GLBs, zero warnings or errors')
