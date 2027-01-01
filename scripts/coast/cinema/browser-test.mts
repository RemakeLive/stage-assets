// SPDX-License-Identifier: MIT
import { chromium, type Page } from '@playwright/test'
import { readFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'

const dir = 'test-results/shorelines'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
const root = process.env.COAST_URL ?? 'http://127.0.0.1:4191/'
const errors: string[] = []
function monitor(page: Page) {
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
}
const settle = (page: Page) =>
  page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  )
async function endTest(page: Page, slider: string) {
  const scrub = page.locator(slider)
  // Exclude focus rings, hover and controls drawn over the WebGL canvas.
  const frame = (label: string) =>
    page.locator('canvas').screenshot({
      style: 'header,footer,.playback,.caption,#restore{visibility:hidden!important}',
      path: dir + '/' + slider.slice(1) + '-' + label + '.png',
    })
  await scrub.fill('60')
  await settle(page)
  const end = await frame('end')
  await scrub.fill('0')
  await settle(page)
  assert.ok(!(await frame('start')).equals(end))
  await scrub.fill('59.99')
  await page.click('#play')
  await page.waitForFunction(() => document.querySelector('#play')?.textContent === 'Replay')
  await settle(page)
  assert.equal(await scrub.inputValue(), '60')
  assert.ok((await frame('held')).equals(end), 'last frame must hold after 60s')
  await page.click('#play')
  await page.waitForFunction((selector) => Number(document.querySelector<HTMLInputElement>(selector)?.value) < 10, slider)
  await scrub.fill('2.5')
}
try {
  const page = await browser.newPage({ viewport: { width: 990, height: 650 }, reducedMotion: 'reduce' })
  monitor(page)
  await page.goto(root)
  await page.getByRole('link', { name: 'Cinematic beaches' }).click()
  await page.waitForFunction(() => !!window.shorelines, null, { timeout: 60000 })
  assert.equal(await page.inputValue('#quality'), 'hero')
  await page.screenshot({ path: dir + '/viewer.png' })
  for (const id of ['cove', 'basalt', 'cape']) {
    const result = await page.evaluate((id) => {
      function capture(t: number) {
        window.shorelines.frame(id, 'shore', t)
        const canvas = document.querySelector('canvas')
        if (!canvas) throw Error('Missing canvas')
        return canvas.toDataURL()
      }
      const first = capture(3.6)
      const start = performance.now()
      const later = capture(5)
      const elapsed = performance.now() - start
      return { elapsed, moving: first !== later, reproduced: first === capture(3.6) }
    }, id)
    console.log(id, result)
    assert.ok(result.moving && result.reproduced)
  }
  await page.selectOption('#location', 'basalt')
  await page.selectOption('#shot', 'waterline')
  await endTest(page, '#scrub')
  const [saved] = await Promise.all([page.waitForEvent('download'), page.click('#save')])
  assert.equal(saved.suggestedFilename(), 'basalt-waterline-2.50.png')
  await page.click('#editor')
  await page.waitForURL('**/recipes/coast.html?preset=ceniza')
  await page.waitForFunction(() => document.querySelector('h2')?.textContent === 'Black sand')
  await endTest(page, '#time')
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  monitor(mobile)
  await mobile.context().setOffline(true)
  await mobile.setContent(await readFile('dist/recipes/beaches.html', 'utf8'))
  await mobile.waitForFunction(() => !!window.shorelines)
  assert.equal(await mobile.inputValue('#quality'), 'light')
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await mobile.screenshot({ path: dir + '/mobile.png' })
  for (const id of ['cove', 'basalt', 'cape']) {
    const stats = await mobile.evaluate((id) => {
      const data = window.shorelines.frame(id, 'aerial', 4)
      const canvas = document.querySelector('canvas')
      if (!canvas) throw Error('Missing canvas')
      const a = canvas.toDataURL()
      window.shorelines.frame(id, 'aerial', 6)
      return { ...data, changed: canvas.toDataURL() !== a }
    }, id)
    console.log(id, stats)
    assert.ok(stats.triangles < 225000 && stats.changed)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
