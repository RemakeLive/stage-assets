import type { Entry, Row } from './types.mjs'
// Exercise the editor's native file picker and reopen the exported scene in
// an empty workspace. No programmatic calls into the Stage importer.
import { chromium } from '@playwright/test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { sha256 } from '../../sdk/shared/export.mjs'
const rows: Row[] = JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8'))
const gallery = process.argv.includes('--gallery')
const dir = gallery ? 'test-results/detail/gallery/' : 'test-results/detail/'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ locale: 'es-ES', viewport: { width: 1440, height: 940 } })
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  // Only the scratch scene in this isolated context can be replaced.
  p.on('dialog', async (dialog) => {
    if (dialog.type() === 'confirm' && dialog.message() === '¿Reemplazar cambios sin guardar?')
      await dialog.accept()
    else {
      errors.push(dialog.message())
      await dialog.dismiss()
    }
  })
  p.setDefaultTimeout(45000)
  await p.goto(process.env.STAGE_URL ?? 'http://127.0.0.1:4187/?view=scene')
  const button = (name: string) => p.getByRole('button', { name, exact: true })
  const ready = () => p.locator('main[aria-busy="false"]').waitFor()
  let blank: { name: string; mimeType: string; buffer: Buffer }
  if (gallery) {
    // The newer gallery opens saved projects. Reuse the verified component
    // from a built document and start every test with an empty scene.
    const { components } = JSON.parse(await readFile('dist/assets/hanami-light.stage.json', 'utf8'))
    const project = {
      version: 1,
      name: 'Fauna',
      width: 1920,
      height: 1080,
      background: '#cfe0ea',
      components,
      scenes: [
        {
          id: 'main',
          start: 'load',
          loop: true,
          duration: 10000,
          layers: [
            {
              id: 'characters',
              component: 'Characters',
              props: {
                actors: [],
                objects: [],
                shots: [{ at: 0, from: [0, 7, 17], to: [0, 2, 0], fov: 42 }],
              },
            },
          ],
        },
      ],
    }
    blank = {
      name: 'study.stage.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(project)),
    }
    await p.getByLabel('Abrir un proyecto guardado').setInputFiles(blank)
  }
  await ready()
  await p.context().setOffline(true)
  async function clear() {
    if (gallery) await p.getByLabel('Abrir documento').setInputFiles(blank)
    else {
      await button('Ejemplos').click()
      await button('Escena vacía').click()
    }
    await ready()
  }
  async function check(asset: Entry) {
    await button(asset.model).waitFor()
    await ready()
    const [download] = await Promise.all([p.waitForEvent('download'), button('Exportar Stage').click()])
    const file = await download.path()
    const bytes = await readFile(file)
    assert.ok(bytes.length < 64 * 1024 * 1024)
    const objects: { kind: string; glb: string }[] = JSON.parse(bytes.toString()).scenes[0].layers[0]
      .props.objects
    const models = objects.filter((o) => o.kind === 'model')
    assert.deepEqual(
      models.map((o) => sha256(Buffer.from(o.glb, 'base64'))),
      [asset.sha256],
    )
    return { name: asset.model + '.stage.json', mimeType: 'application/json', buffer: bytes }
  }
  for (const row of rows)
    for (const asset of [row, row.compact]) {
      await clear()
      const [, h, z] = asset.size
      const d = Math.max(1.82 * h, 0.94 * z) + 0.24 * z
      for (const [key, value] of Object.entries({
        'Objetivo Y': h / 2,
        'Objetivo Z': 4,
        'Cámara X': d * 0.82,
        'Cámara Y': h / 2 + d * (row.species === 'koi' ? 0.5 : 0.17),
        'Cámara Z': 4 + d * 0.57,
      })) {
        const input = p.getByLabel(key, { exact: true })
        await input.fill(value.toFixed(3))
        await input.blur()
      }
      await button('Añadir objeto').click()
      await p.getByLabel('Importar GLB').setInputFiles('dist/assets/' + asset.model)
      const exported = await check(asset)
      if (asset.model === 'animal-detail-tabby.glb')
        await writeFile(dir + 'Fauna-Tabby.stage.json', exported.buffer)
      await clear()
      await button(asset.model).waitFor({ state: 'detached' })
      await p.getByLabel('Abrir documento').setInputFiles(exported)
      await check(asset)
      // A round trip with correct bytes but empty sky/grass fails this test.
      const pixels = await p.getByLabel('Vista previa 3D').screenshot()
      const coverage = await p.evaluate(async (data) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + data
        await img.decode()
        const c = document.createElement('canvas')
        c.width = 240
        c.height = 135
        const ctx = c.getContext('2d')!
        ctx.drawImage(img, 0, 0, c.width, c.height)
        const rgba = ctx.getImageData(0, 0, c.width, c.height).data
        let count = 0
        for (let i = 0; i < rgba.length; i += 4)
          if (rgba[i] > rgba[i + 1] + 6 || rgba[i + 1] < 145) count++
        return count / (c.width * c.height)
      }, pixels.toString('base64'))
      assert.ok(coverage > 0.012 && coverage < 0.8, 'Expected a framed animal, got ' + coverage)
      await p.screenshot({ path: dir + 'stage-' + asset.model + '.png' })
      console.log(asset.model, 'offline round trip', exported.buffer.length, 'bytes')
    }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
