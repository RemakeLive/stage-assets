// SPDX-License-Identifier: MIT
import { createHash } from 'node:crypto'
import { chromium, type Page } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { catalog, recipe, type CoastRecipe } from '../../sdk/coast/index.mjs'

const out = 'test-results/coast'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  headless: true,
  args: ['--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const errors: string[] = []
const preview = process.env.COAST_URL ?? 'http://127.0.0.1:4191/'
const frames = (page: Page) =>
  page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
async function download(page: Page, id: string, name: string) {
  const event = page.waitForEvent('download')
  await page.locator('#' + id).click()
  const file = await event
  const path = out + '/' + name
  await file.saveAs(path)
  return readFile(path)
}
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 }, reducedMotion: 'reduce' })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(preview)
  await page.getByRole('link', { name: 'Coast Studio' }).click()
  await page.waitForURL('**/recipes/coast.html')
  await page.locator('#stats').filter({ hasText: 'triangles' }).waitFor()
  await frames(page)
  await page.screenshot({ path: out + '/desktop.png' })
  const seen = new Set<string>()
  for (const row of catalog) {
    await page.selectOption('#preset', row.id)
    await frames(page)
    assert.equal(await page.textContent('h2'), row.title)
    console.log(row.id)
    const image = await page.locator('section').screenshot({ path: out + '/' + row.id + '.png' })
    assert.ok(image.length > 25000)
    seen.add(createHash('sha256').update(image).digest('hex'))
    const glb = await download(page, 'export', row.id + '.glb')
    assert.equal(glb.readUInt32LE(8), glb.length)
    const json: { nodes: { name: string; extras: { recipe: CoastRecipe } }[] } =
      JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString())
    assert.deepEqual(json.nodes.find((n) => n.name === 'Coast')?.extras.recipe, row.recipe)
  }
  assert.equal(seen.size, catalog.length)
  await page.selectOption('#preset', 'salto')
  await frames(page)
  const still = () => page.screenshot({ clip: { x: 100, y: 205, width: 780, height: 485 } })
  const first = await still()
  await page.click('#play')
  await page.waitForFunction(() => Number(document.querySelector<HTMLInputElement>('#time')?.value) > 2.65)
  await page.click('#play')
  assert.ok(!(await still()).equals(first), 'Playback must change the frame')
  await page.locator('#time').fill('2.5')
  await frames(page)
  assert.ok((await still()).equals(first), 'Seek must restore the frame')
  await page.selectOption('#fluid', 'stream')
  await page.selectOption('#beach', 'dunes')
  await page.selectOption('#style', 'voxel')
  await page.locator('#level').fill('0.42')
  await page.click('summary')
  const box = await page.locator('#profile').boundingBox()
  assert(box)
  await page.mouse.move(box.x + 6, box.y + 50)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 6, box.y + 150, { steps: 5 })
  await page.mouse.up()
  await frames(page)
  const data = await download(page, 'save', 'custom.json')
  const r = recipe(JSON.parse(data.toString()))
  assert(r.shore)
  assert.equal(r.fluid, 'stream')
  assert.equal(r.level, 0.42)
  assert.ok(r.shore.some((z) => z > 0) && r.shore.some((z) => z < 0))
  await page.selectOption('#preset', 'sol')
  await page.setInputFiles('#file', out + '/custom.json')
  await page.waitForFunction(() => document.querySelector('h2')?.textContent === 'Custom coast')
  assert.deepEqual(await download(page, 'save', 'roundtrip.json'), data)
  await page.setInputFiles('#file', {
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"script":1}'),
  })
  await page.locator('#message').filter({ hasText: 'Invalid' }).waitFor()
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  mobile.on('pageerror', (e) => errors.push(e.message))
  await mobile.context().setOffline(true)
  await mobile.setContent(await readFile('dist/recipes/coast.html', 'utf8'))
  await mobile.selectOption('#preset', 'pixel')
  await frames(mobile)
  assert.equal(await mobile.textContent('h2'), 'Cube cove')
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await mobile.screenshot({ path: out + '/mobile.png', fullPage: true })
  await mobile.selectOption('#preset', 'cayo')
  await frames(mobile)
  await mobile.screenshot({ path: out + '/island.png' })
  assert.deepEqual(errors, [])
  console.log(
    'Coast Studio · gallery, ' +
      seen.size +
      ' scenes and GLBs, playback, seek, profile, recipes and offline mobile passed'
  )
} finally {
  await browser.close()
}
