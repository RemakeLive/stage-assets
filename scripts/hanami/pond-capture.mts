// SPDX-License-Identifier: MIT
declare const year:import('./year-view.mjs').YearAPI
// Capture the actual gallery entry offline. Advance one absolute date per
// image so compression and GPU latency cannot change the timing.
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const root = process.env.CATALOG_URL ?? 'http://127.0.0.1:4191/'
const film = process.argv.includes('--movie')
const dir = 'test-results/pond/' + (film ? 'frames/' : 'stills/')
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1450, height: 980 } })
  p.setDefaultTimeout(120000)
  const errors:string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(root)
  await p.locator('a[href$="year.html#pond"]').click()
  await p.waitForFunction(() => window.year)
  await p.context().setOffline(true)
  const width = film ? 960 : 1920
  await p.evaluate((w) => year.resize(w, (w * 9) / 16), width)
  const shots:[string,number,import('./year-life.mjs').SkyPreset][] = film
    ? [
        ['pond', 84, 'day'],
        ['bank', 81, 'sunset'],
        ['fixed', 298, 'night'],
      ]
    : [
        ['pond', 88, 'day'],
        ['school', 88, 'day'],
        ['bank', 88, 'day'],
        ['fixed', 88, 'day'],
        ['pond', 316, 'day'],
        ['bank', 88, 'sunset'],
        ['bank', 88, 'overcast'],
        ['bank', 88, 'night'],
        ['fixed', 316, 'night'],
        ['fixed', 21, 'day'],
      ]
  let index = 0
  for (const [view, start, sky] of shots) {
    const n = film ? 40 : 1
    for (let i = 0; i < n; i++) {
      const pixels = await p.evaluate(
        ({ view, day, sky }) => {
          const selector=document.querySelector<HTMLSelectElement>('#view')
          const canvas=document.querySelector<HTMLCanvasElement>('#screen')
          if(!selector||!canvas)throw Error('Missing pond controls')
          selector.value = view
          year.plan().sky = sky
          year.draw(day)
          return canvas.toDataURL().split(',')[1]
        },
        { view, day: start + i * 0.46, sky }
      )
      const bytes = Buffer.from(pixels, 'base64')
      assert.equal(bytes.readUInt32BE(16), width)
      assert.equal(bytes.readUInt32BE(20), (width * 9) / 16)
      assert.ok(bytes.length > 50000)
      const name = film ? String(index).padStart(4, '0') : [view, start, sky].join('-')
      await writeFile(dir + name + '.png', bytes)
      index++
      if (!film || index % 10 === 0) {
        const { calls, triangles } = await p.evaluate(() => year.renderer.info.render)
        console.log(index, view, start, sky, calls, triangles)
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
