// Stage 3D editor smoke. Import every GLB through the native structure
// picker, then check the unchanged embedded bytes in the offline re-export.
import type { AnimalCatalog } from './generate.mjs'
import type { SceneDocument } from '../catalog-contract.mjs'
import { must, type Placement } from '../../sdk/shared/types.mjs'
import { chromium } from '@playwright/test'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { sha256 } from '../../sdk/shared/export.mjs'
const catalog: AnimalCatalog = JSON.parse(await readFile('public/assets/catalog.json', 'utf8'))
const rows = catalog.assets.filter((a) => a.id.startsWith('animal-'))
const file = 'test-results/fauna/collection.stage-prefab.json'
const layout: {
  version: number
  name: string
  assets: Record<string, string>
  objects: (Placement & { id: string })[]
} = { version: 1, name: 'Fauna', assets: {}, objects: [] }
for (const [i, a] of rows.entries()) {
  layout.assets[a.id] = (await readFile('public/assets/' + a.model)).toString('base64')
  const k = 1.25 / Math.max(...a.size)
  layout.objects.push({
    id: 'piece-' + i,
    name: a.name,
    asset: a.id,
    rotation: [0, 26, 0],
    scale: [k, k, k],
    position: [((i % 12) - 5.5) * 1.55, 0, (Math.floor(i / 12) - 2.5) * 1.55],
  })
}
await mkdir('test-results/fauna', { recursive: true })
await writeFile(file, JSON.stringify(layout))
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ locale: 'es-ES', viewport: { width: 1480, height: 960 } })
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(90000)
  await p.goto(process.env.STAGE_URL ?? 'http://127.0.0.1:4187/?view=scene')
  const button = (name: string) => p.getByRole('button', { name, exact: true })
  const ready = () => p.locator('main[aria-busy="false"]').waitFor()
  await ready()
  await p.context().setOffline(true)
  for (const choice of ['animal-koi', 'animal-voxel-cat', 'animal-elephant', 'animal-voxel-duck', null]) {
    const row = choice
      ? must(
          rows.find((a) => a.id === choice),
          choice,
        )
      : null
    await button('Ejemplos').click()
    await button('Escena vacía').click()
    await ready()
    await button('Añadir objeto').click()
    await p
      .getByLabel(row ? 'Importar GLB' : 'Importar estructura')
      .setInputFiles(row ? 'public/assets/' + row.model : file)
    await button(row?.model ?? layout.name).waitFor()
    await ready()
    await p.screenshot({ path: 'test-results/fauna/stage-' + (choice ?? 'all') + '.png' })
    const [d] = await Promise.all([p.waitForEvent('download'), button('Exportar Stage').click()])
    const data = await readFile(await d.path())
    assert.ok(data.length < 64 * 1024 * 1024)
    const project: SceneDocument = JSON.parse(data.toString('utf8'))
    const objects = project.scenes[0].layers[0].props.objects
    const models = objects.filter((o) => o.kind === 'model')
    assert.deepEqual(
      models.map((o) => sha256(Buffer.from(must(o.glb, o.id), 'base64'))),
      (row ? [row] : rows).map((a) => a.sha256),
    )
    console.log(choice ?? 'Collection', models.length, 'GLBs preserved offline in', data.length, 'bytes')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
