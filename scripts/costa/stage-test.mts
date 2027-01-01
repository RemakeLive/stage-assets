import { ensureDownloads } from '../downloads.mjs'
import { measure } from './alameda-metrics.mjs'
import { kiriFile } from '../../src/kiri-layout.js'
import { chromium } from '@playwright/test'
import { readFile, mkdir } from 'node:fs/promises'
import { sha256 } from './export.mjs'
import assert from 'node:assert/strict'

await ensureDownloads()
const { scenes, projects }: import('./contracts.mjs').Library = JSON.parse(
  await readFile('public/assets/catalog.json', 'utf8'),
)
const url = process.env.STAGE_URL ?? 'http://127.0.0.1:4187/?view=scene'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
await mkdir('test-results', { recursive: true })
try {
  const frames24 = process.argv.includes('--film-frames')
  const stills = process.argv.includes('--stills')
  const page = await browser.newPage({
    locale: 'es-ES',
    viewport: stills
      ? { width: 3200, height: 1480 }
      : frames24
        ? { width: 1920, height: 1130 }
        : { width: 1440, height: 900 },
  })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(url)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const ready = () => page.locator('main[aria-busy="false"]').waitFor({ timeout: 60000 })
  await ready()
  if (stills)
    await page.addStyleTag({
      content: '.scene-stage .viewport{width:1920px!important;height:1080px!important}',
    })
  else if (frames24)
    await page.addStyleTag({
      content: '.scene-stage .viewport{width:1280px!important;height:720px!important}',
    })
  await page.context().setOffline(true)
  const hanami = process.argv.find((x) => x.startsWith('--hanami'))
  const cases = hanami
    ? [
        'hanami-sakura',
        'hanami-pine',
        'hanami-oak',
        'hanami-voxel-sakura',
        'hanami-voxel-pine',
        'hanami-voxel-oak',
      ]
    : [
        'costa-villa',
        'costa-nacar',
        'costa-lounge',
        'costa-paseo-medium',
        'costa-paseo-distant',
        'costa-ola-residence',
        'costa-ola-furnished',
        'costa-lumbre-home',
        'costa-sol-medium',
        'costa-sol-distant',
        'costa-miga',
        'costa-marea',
        'costa-savia',
        'costa-nido-flat',
        'costa-nido-bed',
        'costa-nido-shower',
        'costa-nido-sink',
        'costa-alto-medium',
        'costa-alto-distant',
        'costa-alto-pivot',
        'costa-alto-roof',
        'costa-alto-pool',
        'costa-patio-medium',
        'costa-patio-distant',
        'costa-patio-portal',
        'costa-patio-carga',
        'costa-patio-arc',
        'costa-kiri-medium',
        'costa-kiri-distant',
        'costa-kiri-shoji',
        'costa-kiri-ofuro',
        'costa-kiri-acer',
        'costa-kiri-moon',
        'costa-trazo-medium',
        'costa-trazo-distant',
        'costa-trazo-flight',
        'costa-trazo-entrance',
        ...scenes,
      ]
  const kiri = process.argv.includes('--kiri-edits')
  const steps = process.argv.includes('--trazo-edits')
  const alameda = process.argv.includes('--alameda')
  const designs = steps || kiri || process.argv.includes('--patio-edits')
  const custom = steps
    ? [0, 22, 47].map((n) => ({
        id: 'trazo-step-' + n,
        prefab: 'costa-trazo-step-' + n + '.stage-prefab.json',
      }))
    : kiri
      ? [1, 2, 3].map((i) => ({ id: 'kiri-' + i, prefab: kiriFile(i) }))
      : ['loggias', 'terracotta'].map((label) => ({
          id: 'patio-' + label,
          prefab: 'costa-patio-' + label + '.stage-prefab.json',
        }))
  for (const item of designs ? custom : process.argv.includes('--tour') ? [] : cases) {
    const prefab = typeof item !== 'string'
    const file = prefab ? item.prefab : item + '.glb',
      id = prefab ? item.id : item
    const source = (designs ? 'test-results/' : prefab ? 'dist/assets/' : 'public/assets/') + file
    const layout = prefab ? JSON.parse((await readFile(source)).toString()) : null
    if (prefab && !designs) {
      assert.ok('name' in item)
      assert.equal(item.name, layout.name)
      assert.equal(item.parts, layout.objects.length)
    }
    await button('Ejemplos').click()
    await button('Escena vacía').click()
    await ready()
    await button('Añadir objeto').click()
    await page.getByLabel(prefab ? 'Importar estructura' : 'Importar GLB').setInputFiles(source)
    await button(prefab ? layout.name : file).waitFor()
    await ready()
    await page.waitForTimeout(650)
    await page.screenshot({ path: 'test-results/stage-' + id + '.png' })
    const download = page.waitForEvent('download', { timeout: 60000 })
    await button('Exportar Stage').click()
    const handle = await download
    const raw = await readFile(await handle.path())
    const objects = JSON.parse(raw.toString()).scenes[0].layers[0].props.objects
    assert.ok(raw.length < 64 * 1024 * 1024)
    assert.equal(objects.length, prefab ? layout.objects.length + 1 : 1)
    if (prefab) {
      const doc = layout
      for (const [i, part] of doc.objects.entries()) {
        const row = objects[i + 1]
        assert.equal(row.parent, objects[0].id)
        for (const key of ['position', 'rotation', 'scale']) assert.deepEqual(row[key], part[key])
        assert.equal(row.glb, doc.assets[part.asset])
      }
    } else
      assert.deepEqual(Buffer.from(objects[0].glb, 'base64'), await readFile('public/assets/' + file))
    console.log(file, 'offline round trip', objects.length, 'objects', raw.length, 'bytes')
    assert.deepEqual(errors, [])
  }
  if (steps) {
    const dir = 'test-results/trazo-starter/'
    const starter = JSON.parse((await readFile(dir + 'manifest.json')).toString())
    for (const project of starter.projects) await testTour(project, dir)
  }
  if (alameda) {
    const dir = 'test-results/alameda/'
    const manifest = JSON.parse((await readFile(dir + 'manifest.json')).toString())
    for (const project of manifest.projects) {
      if (process.argv.includes('--camera-only') && project.id !== 'costa-alameda-camera-tour') continue
      await testTour(project, dir)
    }
  }
  if (hanami === '--hanami-pond')
    await testTour({ id: 'hanami-pond-tour', file: 'hanami-pond.stage.json' }, 'test-results/pond/')
  for (const project of designs || alameda ? [] : projects) {
    if (hanami) {
      if (
        !project.id.startsWith('hanami-') ||
        (hanami !== '--hanami' && project.id !== hanami.slice(2) + '-tour')
      )
        continue
    }
    if (process.argv.includes('--sol') && project.id !== 'costa-sol-tour') continue
    if (process.argv.includes('--lumbre') && project.id !== 'costa-lumbre-tour') continue
    if (process.argv.includes('--nido') && project.id !== 'costa-nido-tour') continue
    if (process.argv.includes('--alto') && project.id !== 'costa-alto-tour') continue
    if (process.argv.includes('--patio') && project.id !== 'costa-patio-tour') continue
    if (process.argv.includes('--patio-lite') && project.id !== 'costa-patio-lite-tour') continue
    if (process.argv.includes('--kiri') && project.id !== 'costa-kiri-tour') continue
    if (process.argv.includes('--kiri-lite') && project.id !== 'costa-kiri-lite-tour') continue
    const filter = process.argv.find((v) => v.startsWith('--trazo'))
    if (filter && project.id !== 'costa-' + filter.slice(2) + '-tour') continue
    await testTour(project)
  }
  async function testTour(
    project: Pick<import('../catalog-contract.mjs').Tour, 'id' | 'file'>,
    dir = 'dist/assets/',
  ) {
    const file = dir + project.file
    const slug = project.id.startsWith('hanami-')
      ? project.id.slice(0, -5)
      : project.id === 'costa-tour'
        ? 'tour'
        : project.id.slice(6, -5)
    const doc = JSON.parse((await readFile(file)).toString()),
      scene = doc.scenes[0],
      props = scene.layers[0].props
    // Equal-duration projects have indistinguishable seek ranges. The file
    // is read asynchronously, so the old renderer can still report ready.
    const before = await page.locator('main canvas').elementHandle()
    await page.getByLabel('Abrir documento').setInputFiles(file)
    await before.waitForElementState('hidden', { timeout: 60000 })
    await before.dispose()
    await page.waitForFunction(
      (name) =>
        document.querySelector<HTMLInputElement>('input[aria-label="Nombre de la escena"]')?.value ===
        name,
      doc.name,
    )
    const seek = page.getByLabel('Buscar en la escena')
    await page
      .locator('input[type=range][max="' + scene.duration + '"]')
      .first()
      .waitFor()
    await ready()
    if (hanami && process.argv.includes('--play')) {
      await button('Reproducir').click()
      await page.waitForFunction(
        () =>
          +document.querySelector<HTMLInputElement>('input[aria-label="Buscar en la escena"]')!.value >
          420,
      )
      await button('Pausar').click()
      await ready()
      console.log(slug, 'native play and pause', await seek.inputValue())
    }
    if ((alameda || hanami) && process.argv.includes('--measure')) await measure(page, project, props)
    const frames = new Set()
    const selected = process.argv
      .slice(2)
      .filter((t) => /^\d+$/.test(t))
      .map(Number)
    // A cut key is 1 ms before the next shot, after the final sample at 24 fps.
    const sampled = (t: number) => (frames24 ? Math.round((Math.floor((t * 24) / 1000) * 1000) / 24) : t)
    const prefix = stills ? slug + '-1080' : frames24 ? slug + '-frame' : slug
    const times = selected.length ? selected : props.shots.map((s: { at: number }) => sampled(s.at))
    for (const time of times) {
      await seek.fill(String(time))
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
      const path = 'test-results/' + prefix + '-' + time + '.png'
      const canvas = page.locator('main canvas')
      // A fractional CSS origin can add an extra column to a locator capture.
      // Use the canvas's native pixel rectangle without scaling the image.
      const bounds = stills ? await canvas.boundingBox() : null
      if (stills)
        assert.ok(
          await canvas.evaluate((c) => {
            const { left, top, width, height } = c.getBoundingClientRect()
            return [4, width / 2, width - 4].every((x) =>
              [4, height / 2, height - 4].every(
                (y) => document.elementFromPoint(left + x, top + y) === c,
              ),
            )
          }),
          'Stage editor overlaps still',
        )
      const shot = stills
        ? await page.screenshot({
            path,
            clip: {
              x: Math.round(bounds!.x),
              y: Math.round(bounds!.y),
              width: 1920,
              height: 1080,
            },
          })
        : await canvas.screenshot({ path })
      if (stills) {
        assert.deepEqual([shot.readUInt32BE(16), shot.readUInt32BE(20)], [1920, 1080])
        assert.deepEqual(
          await page
            .locator('main canvas')
            .evaluate((c) => (c instanceof HTMLCanvasElement ? [c.width, c.height] : [])),
          [1920, 1080],
        )
      }
      assert.ok(shot.length > 15000, 'Empty shot at ' + time)
      frames.add(sha256(shot))
      console.log(time, shot.length, 'B')
    }
    assert.equal(frames.size, times.length)
    const download = page.waitForEvent('download', { timeout: 60000 })
    await button('Exportar Stage').click()
    const raw = await readFile(await (await download).path())
    const saved = JSON.parse(raw.toString()).scenes[0],
      out = saved.layers[0].props
    assert.ok(raw.length < 64 * 1024 * 1024)
    assert.equal(saved.duration, scene.duration)
    if (project.id.startsWith('hanami-')) assert.deepEqual(out.shaderPack, props.shaderPack)
    for (const key of ['objects', 'shots', 'atmosphere', 'lighting'])
      assert.equal(sha256(JSON.stringify(out[key])), sha256(JSON.stringify(props[key])), key)
    assert.deepEqual(errors, [])
    console.log(project.id, 'offline import, seek and export', raw.length, 'B')
  }
} finally {
  await browser.close()
}
