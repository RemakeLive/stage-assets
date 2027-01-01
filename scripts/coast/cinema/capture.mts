// SPDX-License-Identifier: MIT
import { chromium, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { locations } from '../../../sdk/coast/cinema/location.mjs'
import assert from 'node:assert/strict'

const out = 'test-results/shorelines'
const movie = process.argv.includes('--movie')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
const url = process.env.COAST_URL ?? 'http://127.0.0.1:4191/'
const errors: string[] = []
async function motion(page: Page) {
  await mkdir(out + '/movie', { recursive: true })
  const shots: [string, string, number][] = [
    ['cove', 'track', 1.2],
    ['basalt', 'waterline', 1.5],
    ['cape', 'shore', 2.8],
  ]
  let index = 0
  for (const [id, shot, start] of shots) {
    for (let i = 0; i < 72; i++) {
      const bytes = await page.evaluate(
        ([id, shot, t]: [string, string, number]) => {
          window.shorelines.frame(id, shot, t)
          const canvas = document.querySelector('canvas')
          if (!canvas) throw Error('Missing canvas')
          return canvas.toDataURL('image/jpeg', 0.98).split(',')[1]
        },
        [id, shot, start + i / 24] satisfies [string, string, number]
      )
      await writeFile(out + '/movie/' + String(index++).padStart(4, '0') + '.jpg', Buffer.from(bytes, 'base64'))
    }
    console.log(id, shot, index, 'frames rendered')
  }
}
try {
  const viewport = movie ? { width: 1152, height: 648 } : { width: 1920, height: 1080 }
  const page = await browser.newPage({ viewport })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto(url + 'recipes/beaches.html?quality=hero&clean&still', { timeout: 90000 })
  await page.waitForFunction(() => window.shorelines)
  if (movie) await motion(page)
  else
    for (const { id } of locations) {
      for (const camera of ['shore', 'aerial', 'waterline']) {
        const start = Date.now()
        const { stats, png } = await page.evaluate(
          ([id, camera]) => {
            const stats = window.shorelines.frame(id, camera, 3.6)
            const canvas = document.querySelector('canvas')
            if (!canvas) throw Error('Missing canvas')
            return { stats, png: canvas.toDataURL().split(',')[1] }
          },
          [id, camera]
        )
        const data = Buffer.from(png, 'base64')
        assert.equal(data.readUInt32BE(16), 1920)
        assert.equal(data.readUInt32BE(20), 1080)
        assert.ok(data.length > 100000)
        await writeFile(out + '/' + id + '-' + camera + '.png', data)
        console.log(id, camera, stats, Date.now() - start, 'ms incl. PNG readback')
      }
    }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
