import { ensureDownloads } from '../downloads.mjs'
// Compare actual Stage canvas captures from both offline project imports.
// Downsample before measuring so that antialiasing contributes less noise.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { patioShots } from '../../src/patio-views.js'
await ensureDownloads()
const master = JSON.parse((await readFile('dist/assets/costa-patio.stage.json')).toString())
const light = JSON.parse((await readFile('dist/assets/costa-patio-lite.stage.json')).toString())
const shots = (doc: import('./contracts.mjs').Document3D) => doc.scenes[0].layers[0].props.shots
assert.deepEqual(shots(master), shots(light))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] })
const samples = []
try {
  const page = await browser.newPage()
  const data = async (f: string) => (await readFile('test-results/' + f + '.png')).toString('base64')
  const output = 'docs/patio/rehearsal/'
  await mkdir(output, { recursive: true })
  for (const [i, { at }] of shots(master).entries()) {
    const [name] = patioShots[Math.floor(i / 2)]
    const result = await page.evaluate(
      async (frames) => {
        const c = document.createElement('canvas')
        c.width = 640
        c.height = 360
        const ctx = c.getContext('2d', { willReadFrequently: true })!
        const pixels = [],
          images = []
        for (const frame of frames) {
          const im = new Image()
          im.src = 'data:image/png;base64,' + frame
          await im.decode()
          ctx.drawImage(im, 0, 0, c.width, c.height)
          pixels.push(ctx.getImageData(0, 0, c.width, c.height).data)
          images.push(c.toDataURL('image/webp', 0.9).split(',')[1])
        }
        let error = 0
        for (let j = 0; j < pixels[0].length; j += 4)
          for (let k = j; k < j + 3; k++) error += Math.abs(pixels[0][k] - pixels[1][k])
        return { images, error: +(error / (640 * 360 * 3)).toFixed(3) }
      },
      [await data('patio-' + at), await data('patio-lite-' + at)],
    )
    samples.push({ name, at, meanRgbError: result.error })
    if (['District', 'Model', 'Salon'].includes(name) && i % 2 === 0)
      for (const [k, slug] of ['editable', 'light'].entries())
        await writeFile(output + slug + '-' + name + '.webp', Buffer.from(result.images[k], 'base64'))
  }
  await writeFile(
    output + 'differences.json',
    JSON.stringify({ width: 640, height: 360, samples }, null, 2) + '\n',
  )
  console.log(samples)
} finally {
  await browser.close()
}
