import type { AnimalCatalog } from './generate.mjs'
import { chromium } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { sha256 } from '../../sdk/shared/export.mjs'
const catalog: AnimalCatalog = JSON.parse(await readFile('public/assets/catalog.json', 'utf8'))
const list = catalog.assets.filter((a) => a.id.startsWith('animal-'))
const detailed: unknown[] = JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8'))
const dir = 'test-results/fauna/'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1260, height: 880 }, reducedMotion: 'reduce' })
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(process.env.CATALOG_URL ?? 'http://127.0.0.1:4191/')
  await p.getByRole('link', { name: /Browse animals/ }).click()
  await p.waitForFunction(
    (n) => document.querySelectorAll('article').length === n,
    list.length + detailed.length,
  )
  await p.locator('article img').evaluateAll((imgs) =>
    Promise.all(
      imgs.map((i) => {
        if (!(i instanceof HTMLImageElement)) throw Error('Expected image')
        i.loading = 'eager'
        return i.decode()
      }),
    ),
  )
  const style = p.getByLabel('Art style')
  await p.screenshot({ path: dir + 'gallery.png', fullPage: true })
  const dialog = p.getByRole('dialog')
  for (const voxel of [false, true]) {
    if (voxel) await p.setViewportSize({ width: 390, height: 844 })
    await style.selectOption(voxel ? 'Fauna / Voxel' : 'Fauna / Low poly')
    assert.equal(await p.locator('article').count(), list.length / 2)
    await p.getByRole('button', { name: 'Fish', exact: true }).click()
    assert.equal(await p.locator('article').count(), 3)
    const row = list.find((x) => x.species === 'koi' && x.style.endsWith(voxel ? 'Voxel' : 'poly'))
    assert.ok(row, 'Missing koi preview')
    await p.getByRole('button', { name: 'Preview ' + row.name, exact: true }).click()
    const play = dialog.getByRole('button', { name: 'Play swim' })
    await play.waitFor()
    const frame = async () => sha256(await dialog.locator('canvas').screenshot({ timeout: 15000 }))
    const before = await frame()
    await play.click()
    await p.waitForTimeout(320)
    await dialog.getByRole('button', { name: 'Pause swim' }).click()
    assert.notEqual(before, await frame())
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await p.screenshot({ path: dir + (voxel ? 'mobile' : 'desktop') + '.png' })
    const [download] = await Promise.all([
      p.waitForEvent('download'),
      dialog.getByRole('link', { name: 'Download GLB' }).click(),
    ])
    assert.equal(sha256(await readFile(await download.path())), row.sha256)
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
  }
  assert.deepEqual(errors, [])
  console.log(
    'Decoded',
    list.length + detailed.length,
    'previews. Both style filters, playback and downloads passed.',
  )
} finally {
  await browser.close()
}
