// Run against the Vite server or the built catalog, including a subpath.
import type { MotionData } from '../../sdk/motion/types.mjs'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createSampler } from '../../sdk/motion/pose.mjs'
import { readDocument } from '../../sdk/motion/glb.mjs'

const url = new URL(
  'recipes/motion.html?asset=animal-fox&clip=walk&time=0.12',
  process.env.CATALOG_URL ?? 'http://127.0.0.1:4191/',
)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 820 } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const file = async (selector: string) => {
    const [d] = await Promise.all([page.waitForEvent('download'), page.click(selector)])
    return readFile(await d.path())
  }
  const ready = async (id: string) => {
    await page.locator('#download[href][download="' + id + '.motion.glb"]').waitFor()
    assert.equal(await page.textContent('#notice'), '')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  const frameAt = (fraction: number) =>
    page.locator('#seek').evaluate((slider, f) => {
      if (!(slider instanceof HTMLInputElement)) throw Error('Expected timeline slider')
      slider.value = String(Number(slider.max) * f)
      slider.dispatchEvent(new Event('input'))
      // Read back this render directly, before the browser clears the WebGL
      // drawing buffer. A screenshot may still contain the previous frame.
      const canvas = document.querySelector('canvas')
      if (!canvas) throw Error('Missing preview canvas')
      const gl = canvas.getContext('webgl2')
      if (!gl) throw Error('WebGL2 unavailable')
      const w = canvas.width,
        h = canvas.height,
        pixels = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      let opaque = 0
      for (let i = 0; i < w * h; i++) {
        if (pixels[i * 4 + 3] < 180) continue // ignore the floor shadow
        if (i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1)) throw Error('Clipped model')
        opaque++
      }
      if (opaque < 100) throw Error('Empty model')
      return canvas.toDataURL()
    }, fraction)
  const changing = async () => {
    const first = await frameAt(0.17)
    assert.ok(first !== (await frameAt(0.41)), 'seeking changes the rendered animal')
    assert.ok(first === (await frameAt(0.17)), 'reverse seek returns to the same pixels')
  }
  await page.goto(url.href)
  await ready('animal-fox')
  assert.equal(await page.inputValue('#clip'), 'walk')
  assert.equal(await page.inputValue('#seek'), '0.12')
  await changing()
  const data: MotionData = JSON.parse((await file('#manifest')).toString('utf8'))
  assert.ok(createSampler(data)('walk', 0.12).length)
  await page.click('#pivots summary')
  assert.ok((await page.textContent('#pivots p'))?.trim())
  await page.click('#pivots summary')
  const doc = readDocument(await file('#download'))
  assert.deepEqual(
    doc.animations?.map((a) => a.name),
    data.clips.map((c) => c.id),
  )
  await page.click('#loop')
  await page.click('#reverse')
  await page.selectOption('#speed', '2')
  await page.click('#play')
  await page.waitForFunction(() => document.querySelector<HTMLInputElement>('#seek')?.value === '0')
  assert.equal(await page.getAttribute('#play', 'aria-label'), 'Play')
  await page.selectOption('#clip', 'idle')
  await page.click('#frame')
  await page.screenshot({ path: 'test-results/motion/desktop.png', fullPage: true })

  await page.selectOption('#clip', 'run')
  await page.click('#play')
  await page.locator('#species').evaluate((select) => {
    if (!(select instanceof HTMLSelectElement)) throw Error('Expected species selector')
    for (const id of ['horse', 'cat']) {
      select.value = id
      select.dispatchEvent(new Event('change'))
    }
  })
  await ready('animal-cat')
  assert.equal(await page.inputValue('#clip'), 'run')
  assert.equal(await page.getAttribute('#play', 'aria-label'), 'Pause')
  await page.click('#play')

  await page.setViewportSize({ width: 390, height: 844 })
  await page.selectOption('#species', 'koi')
  await page.selectOption('#style', 'animal-voxel-koi')
  await ready('animal-voxel-koi')
  await page.selectOption('#clip', { value: 'Swim' })
  assert.equal(await page.inputValue('#clip'), 'Swim')
  await changing()
  await page.selectOption('#clip', 'swim')
  await changing()
  await page.screenshot({ path: 'test-results/motion/mobile.png', fullPage: true })
  await page.selectOption('#species', 'seagull')
  await ready('animal-voxel-seagull')
  await page.selectOption('#clip', 'fly')
  await changing()
  await page.selectOption('#clip', 'land')
  assert.equal(await page.getAttribute('#loop', 'aria-pressed'), 'false')
  const start = await frameAt(0)
  await frameAt(0.5)
  assert.ok(start !== (await frameAt(1)), 'landing reaches a different endpoint')
  assert.ok(start === (await frameAt(0)), 'fixed framing survives reverse seek')
  await page.selectOption('#species', 'cat')
  for (const id of ['animal-detail-tabby', 'animal-detail-tuxedo-compact']) {
    await page.selectOption('#style', id)
    await ready(id)
    await changing()
  }
  // Optional catalog sweep. Exercise a locomotion clip on every available
  // style and coat through the actual selectors, including compact models.
  if (process.env.MOTION_ALL === '1') {
    const options = (id: string) =>
      page.locator(id + ' option').evaluateAll((list) =>
        list.map((o) => {
          if (!(o instanceof HTMLOptionElement)) throw Error('Expected option')
          return o.value
        }),
      )
    const tested = new Set<string>()
    for (const species of await options('#species')) {
      await page.selectOption('#species', species)
      for (const id of await options('#style')) {
        await page.selectOption('#style', id)
        await ready(id)
        const move = (await options('#clip')).find((c) => ['walk', 'run', 'swim', 'fly', 'hop'].includes(c))
        assert.ok(move, id)
        await page.selectOption('#clip', { value: move })
        assert.ok((await frameAt(0.16)) !== (await frameAt(0.48)), id)
        tested.add(id)
      }
    }
    assert.ok(tested.size >= 82)
    console.log('Checked visible motion on', tested.size, 'models')
  }
  assert.deepEqual(errors, [])
  console.log(
    'Motion Studio passed desktop and mobile seek, reverse, GLB and JSON downloads, coat and LOD checks',
  )
} finally {
  await browser.close()
}
