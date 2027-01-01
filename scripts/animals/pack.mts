import type { Catalog } from '../catalog-contract.mjs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { zipSync, unzipSync } from 'three/addons/libs/fflate.module.js'
import { sha256 } from '../../sdk/shared/export.mjs'

const catalog: Catalog = JSON.parse(await readFile('public/assets/catalog.json', 'utf8'))
const assets = catalog.assets.filter((a) => a.id.startsWith('animal-'))
const files: Record<string, Uint8Array> = {}
for (const a of assets) {
  files[a.model] = await readFile('public/assets/' + a.model)
  files[a.preview] = await readFile('public/assets/' + a.preview)
  assert.equal(sha256(files[a.model]), a.sha256)
}
files['catalog.json'] = Buffer.from(JSON.stringify({ version: 1, assets }, null, 2) + '\n')
files['CC0.txt'] = Buffer.from(
  'Stage Assets · Fauna\nOriginal models, animation and previews under CC0 1.0 Universal.\nhttps://creativecommons.org/publicdomain/zero/1.0/legalcode\n\nOne unit equals one metre. +Y is up, +Z is forward. The fish include a Swim clip. Other animals use static parts with named pivots.\n',
)
files['Animals.webp'] = await readFile('docs/fauna/animals.webp')
files['SHA256SUMS'] = Buffer.from(
  Object.entries(files)
    .map(([name, b]) => sha256(b) + '  ' + name + '\n')
    .join(''),
)
const zip = zipSync(files, { level: 6, mtime: new Date(2020, 0, 1) })
const unpacked = unzipSync(zip)
for (const [name, bytes] of Object.entries(files)) assert.equal(sha256(unpacked[name]), sha256(bytes))
await mkdir('dist-pack', { recursive: true })
await writeFile('dist-pack/Fauna-GLB.zip', zip)
console.log(assets.length, 'animals', zip.length, 'archive bytes', sha256(zip))
