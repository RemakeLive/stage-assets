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
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  let staticFetches = 0
  page.on('request', (r) => {
    if (r.url().endsWith('.glb')) staticFetches++
  })
  await page.goto(process.env.CATALOG_URL ?? 'http://127.0.0.1:4191/')
  await page.getByRole('button', { name: 'Preview Plains cottage', exact: true }).click()
  const slider = page.locator('#build-progress')
  await slider.waitFor()
  const label = page.locator('label[for=build-progress]')
  assert.match(await label.innerText(), /199 \/ 199/)
  for (const progress of [0, 25, 60, 100, 25]) {
    await slider.fill(String(progress))
    assert.match(await label.innerText(), new RegExp(`${Math.floor((progress / 100) * 199)} / 199`))
    await page.waitForTimeout(250)
    if (progress !== 0) await page.screenshot({ path: `/tmp/voxel-${progress}.png` })
  }
  await slider.fill('0')
  await page.getByRole('button', { name: 'Play build', exact: true }).click()
  await page.waitForFunction(
    () => Number(document.querySelector<HTMLInputElement>('#build-progress')?.value) > 0,
  )
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  const paused = await slider.inputValue()
  await page.waitForTimeout(250)
  assert.equal(await slider.inputValue(), paused)
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Voxel composition' }).click()
  assert.equal((await download).suggestedFilename(), 'voxel-cottage.stage-voxels.json')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Preview Blacksmith workshop', exact: true }).click()
  await slider.waitFor()
  assert.match(await label.innerText(), /275 \/ 275/)
  await slider.fill('50')
  assert.match(await label.innerText(), /137 \/ 275/)
  await page.setViewportSize({ width: 390, height: 840 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.equal(staticFetches, 0)
  assert.deepEqual(errors, [])
  console.log('Browser: rewind, full build, download, smithy and mobile passed')
} finally {
  await browser.close()
}
