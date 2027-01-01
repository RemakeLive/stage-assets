import type { Row } from './types.mjs'
// Optional validator installed under test-results as in the Costa workflow.
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const validator = createRequire(new URL('../../test-results/validation/package.json', import.meta.url))(
  'gltf-validator',
)
const rows: Row[] = JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8'))
for (const row of rows)
  for (const { model } of [row, row.compact]) {
    const { issues } = await validator.validateBytes(await readFile('dist/assets/' + model), {
      maxIssues: 10000,
    })
    console.log(model, issues.numErrors, issues.numWarnings, issues.numInfos)
    assert.equal(
      issues.numWarnings + issues.numErrors,
      0,
      JSON.stringify(issues.messages.filter((x: { severity: number }) => x.severity < 2).slice(0, 4)),
    )
  }
