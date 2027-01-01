import { ensureDownloads } from '../downloads.mjs'
// Offline production handoff. Use the JS ZIP library shipped with Three.js.
import { portable } from './trazo-portable.mjs'
import { indexPage } from './trazo-index.mjs'
import { configureKiri, kiriFile } from '../../src/kiri-layout.js'
import { kiriSource } from './kiri-source.mjs'
import { zipSync, unzipSync } from 'three/addons/libs/fflate.module.js'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { sha256, style } from './export.mjs'
import { nidoIndex } from './nido-index.mjs'
import { elevations, refit } from '../../src/patio-bays.js'

await ensureDownloads()
const catalog: import('./contracts.mjs').Library = JSON.parse(
  (await readFile('public/assets/catalog.json')).toString(),
)
const apartment = process.argv.includes('--nido')
const alto = process.argv.includes('--alto')
const patio = process.argv.includes('--patio')
const kiri = process.argv.includes('--kiri')
const trazo = process.argv.includes('--trazo')
const prefix = trazo
  ? 'costa-trazo'
  : kiri
    ? 'costa-kiri'
    : patio
      ? 'costa-patio'
      : alto
        ? 'costa-alto'
        : apartment
          ? 'costa-nido'
          : 'costa-'
const folder = trazo
  ? 'Trazo'
  : kiri
    ? 'Kiri'
    : patio
      ? 'Patio-Sur'
      : alto
        ? 'Alto'
        : apartment
          ? 'Nido'
          : 'Costa'
const layout =
  trazo || kiri || alto || patio
    ? JSON.parse((await readFile('dist/assets/' + prefix + '.stage-prefab.json')).toString())
    : null
const dependency = layout ? new Set(Object.keys(layout.assets)) : new Set(['costa-dining', 'costa-bay'])
const assets = catalog.assets.filter(
  (a) => a.style === style && (a.id.startsWith(prefix) || dependency.has(a.id)),
)
const scenes = catalog.scenes.filter((s) => s.id.startsWith(prefix))
const projects = catalog.projects.filter((p) => p.id.startsWith(prefix))
const files = new Map()
async function add(path: string, key = path, expected?: string) {
  const data = await readFile(path)
  if (expected) assert.equal(sha256(data), expected, path)
  files.set(key, data)
}
await add('ASSET-LICENSE.md')
if (!trazo && !kiri && !alto && !patio) await add('docs/nido/contact.png', 'Nido.png')
if (!trazo && !kiri && !apartment && !patio) {
  await add('docs/alto/contact.png', 'Alto.png')
  await add('docs/alto/assembly.png', 'Montaje.png')
  await add('scripts/costa/alto-guide.md', alto ? 'LEEME.md' : 'Alto.md')
}
if (!trazo && !kiri && !apartment && !alto) {
  await add('docs/patio/contact.png', 'Patio-Sur.png')
  await add('docs/patio/plan.png', 'Planta.png')
  await add('scripts/costa/patio-guide.md', patio ? 'LEEME.md' : 'Patio-Sur.md')
}
if (!trazo && !apartment && !alto && !patio) {
  await add('docs/kiri/contact.png', 'Kiri.png')
  await add('docs/kiri/plan.png', kiri ? 'Planta.png' : 'Kiri-Planta.png')
  await add('scripts/costa/kiri-guide.md', kiri ? 'LEEME.md' : 'Kiri.md')
}
if (trazo) {
  await add('public/assets/costa-trazo.webp', 'Trazo.webp')
  await add('docs/trazo/contact.png', 'Contact.png')
  await add('docs/trazo/plan.png', 'Plan.png')
  await add('docs/trazo/comparison.png', 'Comparison.png')
  await add('docs/trazo/alternatives.png', 'Clay.png')
  await add('scripts/costa/trazo-guide.md', 'Guide.md')
  files.set('Editor.html', Buffer.from(await portable()))
  files.set('Index.html', indexPage(assets, scenes[0], projects))
  await kiriSource(files, true)
} else if (kiri) {
  await add('public/assets/costa-kiri.webp', 'Kiri.webp')
  await add('docs/kiri/comparison.png', 'Comparacion.png')
  for (const i of [1, 2, 3]) {
    const variant = configureKiri(layout, assets, i).prefab
    files.set('assets/' + kiriFile(i), Buffer.from(JSON.stringify(variant, null, 2) + '\n'))
  }
  await kiriSource(files)
  files.set('Indice.html', nidoIndex(assets, scenes, projects[0], false, false, true))
} else if (patio) {
  await add('public/assets/costa-patio.webp', 'Patio-Sur.webp')
  for (const i of [1, 2]) {
    const { prefab } = refit(layout, assets, i)
    const file = 'costa-patio-' + elevations[i][0].toLowerCase() + '.stage-prefab.json'
    files.set('assets/' + file, Buffer.from(JSON.stringify(prefab, null, 2) + '\n'))
  }
  files.set('Indice.html', nidoIndex(assets, scenes, projects[0], false, true))
} else if (alto) {
  await add('public/assets/costa-alto.webp', 'Alto.webp')
  files.set('Indice.html', nidoIndex(assets, scenes, projects[0], true))
} else if (apartment) {
  await add('public/assets/costa-nido.webp', 'Nido.webp')
  await add('scripts/costa/nido-guide.md', 'LEEME.md')
  files.set('Indice.html', nidoIndex(assets, scenes, projects[0]))
} else {
  await add('docs/lumbre/contact.png', 'Casa-Lumbre.png')
  await add('docs/sol/contact.png', 'Cruce-del-Sol.png')
  await add('scripts/costa/LEEME.md', 'LEEME.md')
  await add('scripts/costa/nido-guide.md', 'Nido.md')
  await add('scripts/costa/trazo-guide.md', 'Trazo.md')
  files.set('Trazo.html', Buffer.from(await portable()))
  await add('public/recipes/trazo.json', 'trazo.json')
}
for (const a of assets) {
  await add('public/assets/' + a.model, 'assets/' + a.model, a.sha256)
  await add('public/assets/' + a.preview, 'assets/' + a.preview)
}
for (const p of projects) await add('dist/assets/' + p.file, p.file, p.sha256)
for (const s of scenes) await add('dist/assets/' + s.prefab, 'assets/' + s.prefab, s.sha256)
if (!trazo && !kiri && !apartment && !alto && !patio)
  for (const file of (await readdir('docs/costa')).sort()) {
    if (file.endsWith('.webp')) await add('docs/costa/' + file, '1080p/' + file)
  }
files.set(
  'assets/catalog.json',
  Buffer.from(JSON.stringify({ version: 1, assets, scenes, projects }, null, 2) + '\n'),
)
const entries = Object.fromEntries([...files].map(([key, value]) => [folder + '/' + key, value]))
const bytes = zipSync(entries, { level: 6, mtime: new Date(2026, 0, 1) })
await mkdir('dist-pack', { recursive: true })
const destination = 'dist-pack/' + folder + '.zip'
await writeFile(destination, bytes)
const contents = unzipSync(await readFile(destination))
assert.equal(Object.keys(contents).length, files.size)
for (const [key, data] of Object.entries(entries)) assert.equal(sha256(contents[key]), sha256(data), key)
console.log(destination, files.size, 'files', bytes.length, 'bytes', sha256(bytes))
