import { readFile } from 'node:fs/promises'
const total =
  JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8')).length +
  JSON.parse(await readFile('public/assets/catalog.json', 'utf8')).assets.length
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(process.env.CATALOG_URL ?? 'http://127.0.0.1:4191/')
  await page.waitForFunction((n) => document.querySelectorAll('article').length === n, total)
  // A taller collection header can place the first lazy image below Chromium's preload range.
  const first = page.locator('article img').first()
  await first.scrollIntoViewIfNeeded()
  await first.evaluate((e) => {
    if (!(e instanceof HTMLImageElement)) throw Error('Invalid preview')
    return e.decode()
  })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: '/tmp/stage-assets-gallery.png', fullPage: true })
  await page.getByRole('combobox', { name: 'Art style' }).selectOption('Voxel / Block world')
  assert.equal(await page.locator('article').count(), 40)
  await page.screenshot({ path: '/tmp/stage-assets-voxel.png', fullPage: true })
  await page.getByRole('combobox', { name: 'Art style' }).selectOption('All')
  await page.getByRole('button', { name: 'Nature', exact: true }).click()
  assert.equal(await page.locator('article').count(), 12)
  await page.getByRole('textbox', { name: 'Search assets' }).fill('Oak')
  assert.equal(await page.locator('article').count(), 2)
  await page.getByRole('button', { name: 'Preview Oak tree', exact: true }).click()
  await page.getByText('Loading model…').waitFor({ state: 'hidden' })
  assert.equal(await page.getByText('Interactive preview is unavailable.').count(), 0)
  await page.screenshot({ path: '/tmp/stage-assets-preview.png' })
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download GLB' }).click()
  assert.equal((await download).suggestedFilename(), 'oak.glb')
  await page.keyboard.press('Escape')
  assert.equal(await page.getByRole('dialog').count(), 0)
  await page.setViewportSize({ width: 390, height: 840 })
  await page.getByRole('textbox', { name: 'Search assets' }).fill('')
  await page.getByRole('button', { name: 'All', exact: true }).click()
  assert.equal(await page.locator('article').count(), total)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.screenshot({ path: '/tmp/stage-assets-mobile.png' })
  assert.deepEqual(errors, [])
  console.log(
    'Gallery tested: ' + total + ' cards, filtering, preview, download, mobile, no page errors',
  )
} finally {
  await browser.close()
}
