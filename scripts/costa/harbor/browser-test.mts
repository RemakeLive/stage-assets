// SPDX-License-Identifier: MIT
// Test the actual gallery link and built page. --movie writes 24 fps frames.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium, type BrowserContextOptions, type Page } from '@playwright/test'

const base = process.env.COSTA_URL ?? 'http://127.0.0.1:4191/'
const target = 'test-results/costa-live'
await mkdir(target + '/movie', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
})
const errors: string[] = []
try {
  if (process.argv.includes('--movie')) await capture()
  else {
    await exercise(false)
    await exercise(true)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}

async function open(options: BrowserContextOptions, gallery: boolean) {
  const page = await browser.newPage({ ...options, reducedMotion: 'reduce' })
  page.setDefaultTimeout(180000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  if (gallery) {
    await page.goto(base)
    await page.getByRole('link', { name: 'Costa at sunrise' }).click()
    await page.waitForURL('**/recipes/costa.html')
  } else await page.goto(base + 'recipes/costa.html?still&clean&quality=hero')
  await page.waitForFunction(() => !!window.costa)
  return page
}

async function frame(page: Page, id: string, t: number, mime = 'image/png') {
  const data = await page.evaluate(
    ({ id, t, mime }) => {
      window.costa.frame(id, t)
      const canvas = document.querySelector('canvas')
      if (!canvas) throw new Error('Missing Costa canvas')
      return canvas.toDataURL(mime, 0.98).split(',')[1]
    },
    { id, t, mime },
  )
  const bytes = Buffer.from(data, 'base64')
  assert(bytes.length > 15000, 'Blank Costa render')
  return bytes
}

async function exercise(mobile: boolean) {
  const label = mobile ? 'mobile' : 'desktop'
  const page = await open(
    mobile
      ? {
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
          deviceScaleFactor: 2,
        }
      : { viewport: { width: 1152, height: 648 } },
    true,
  )
  const quality = page.locator('#quality')
  assert.equal(await quality.inputValue(), mobile ? 'light' : 'hero')
  assert.equal(await page.textContent('#play'), 'Play')
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.screenshot({ path: target + '/' + label + '.png' })
  const first = await frame(page, 'strand', 1.25)
  await writeFile(target + '/' + label + '-strand.png', first)
  const later = await frame(page, 'strand', 3.6)
  assert(!first.equals(later), 'The sea must move with the camera locked')
  for (const [id, t] of [
    ['surf', 4],
    ['rooftop', 9],
    ['glide', 13],
    ['tour', 0],
    ['tour', 3.999],
    ['tour', 4],
    ['tour', 9],
    ['tour', 14],
    ['tour', 18],
  ] as const) {
    if (mobile && ['glide', 'rooftop'].includes(id)) continue
    await writeFile(target + '/' + label + '-' + id + '-' + t + '.png', await frame(page, id, t))
  }
  assert(first.equals(await frame(page, 'strand', 1.25)), 'Seek must survive a set change')
  console.log(label, 'moving surface and deterministic return to 1250 ms')
  await page.selectOption('#view', 'surf')
  await page.fill('#time', '19.5')
  assert.equal(await page.inputValue('#time'), '19.5')
  await page.click('#play')
  await page.waitForFunction(() => document.getElementById('play')?.textContent === 'Replay')
  assert.equal(await page.inputValue('#time'), '20')
  await page.click('#play')
  await page.click('#play')
  assert.equal(await page.textContent('#play'), 'Play')
  await page.click('#hide')
  await page.locator('canvas').click()
  await page.waitForSelector('#save')
  const [png] = await Promise.all([page.waitForEvent('download'), page.click('#save')])
  assert.match(png.suggestedFilename(), /^costa-surf-.*\.png$/)
  assert((await readFile(await png.path())).length > 15000)
  if (!mobile) {
    const [stage] = await Promise.all([
      page.waitForEvent('download'),
      page.getByText('Stage tour · static sea ↓').click(),
    ])
    assert((await readFile(await stage.path())).equals(await readFile('dist/assets/costa-harbor.stage.json')))
    await quality.selectOption('light')
    await page.waitForSelector('#quality:enabled')
    await frame(page, 'tour', 9)
    await quality.selectOption('hero')
    await page.waitForSelector('#quality:enabled')
    assert(first.equals(await frame(page, 'strand', 1.25)), 'Reloading High must restore the frame')
  }
  await page.close()
}

async function capture() {
  const page = await open({ viewport: { width: 960, height: 540 } }, false)
  let i = 0
  for (const [id, start, count] of [
    ['strand', 1, 72],
    ['surf', 4, 48],
    ['rooftop', 8, 48],
  ] as const) {
    for (let j = 0; j < count; j++) {
      const bytes = await frame(page, id, start + j / 24, 'image/jpeg')
      await writeFile(target + '/movie/' + String(i++).padStart(4, '0') + '.jpg', bytes)
      if (!(i % 12)) console.log(id, i, 'frames')
    }
  }
  await page.close()
}
