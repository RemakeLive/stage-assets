import type { Row } from './types.mjs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { zipSync, unzipSync } from 'three/addons/libs/fflate.module.js'
import { sha256 } from '../../sdk/shared/export.mjs'

const manifest = await readFile('scripts/fauna-detail/manifest.json')
const files: Record<string, Buffer> = {
  'manifest.json': manifest,
  'README.md': await readFile('docs/fauna/detail.md'),
  'CC0.txt': Buffer.from(
    'Stage Assets / Fauna. Original models, surface maps and preview images.\nCC0 1.0 Universal\nhttps://creativecommons.org/publicdomain/zero/1.0/legalcode\n',
  ),
}
for (const row of JSON.parse(manifest.toString()) as Row[]) {
  files[row.preview] = await readFile('public/assets/' + row.preview)
  for (const asset of [row, row.compact]) {
    files[asset.model] = await readFile('dist/assets/' + asset.model)
    assert.equal(sha256(files[asset.model]), asset.sha256)
    files[asset.model.replace('.glb', '.json')] = Buffer.from(
      JSON.stringify(asset.recipe, null, 2) + '\n',
    )
  }
}
files.SHA256SUMS = Buffer.from(
  Object.entries(files)
    .map(([name, b]) => sha256(b) + '  ' + name + '\n')
    .join(''),
)
const bytes = zipSync(files, { level: 6, mtime: new Date(2020, 0, 1) })
const reopened = unzipSync(bytes)
for (const [name, b] of Object.entries(files)) assert.equal(sha256(reopened[name]), sha256(b))
await mkdir('dist-pack', { recursive: true })
await writeFile('dist-pack/Fauna-Detail.zip', bytes)
console.log('Verified', Object.keys(reopened).length, 'files', bytes.length, 'bytes', sha256(bytes))
