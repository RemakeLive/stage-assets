// 16:9 photographs for detail review. Use the same editable prefab as the
// gallery, with contact occlusion and a low sun from the terrace.
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
type XYZ = import('../../sdk/shared/types.mjs').XYZ
const photos: [string, XYZ, XYZ, number, number][] = [
  ['villa', [-8.18, 4.12, 16.74], [0, 1.54, 3.48], 46, 0.6],
  ['deck', [7.816, 1.289, 9.42], [-0.098, 1.314, 4.011], 54, 0.18],
  ['grill', [-4.25, 1.64, 9.36], [-7, 0.86, 6.7], 56, 0.098],
  ['gutter', [10.2, 1.55, 5.97], [7.78, 2.49, 4.92], 49, 0.155],
  ['kitchen', [-1.87, 1.418, 1.525], [-5.52, 1.418, -1.535], 57, 0.113],
  ['hearth', [-2.421, 1.459, 0.334], [-0.36, 1.32, -3.672], 49, 0.113],
  ['bed', [2.319, 1.167, 2.834], [6.305, 1.232, 1.703], 57, 0.09],
  ['spa', [2.114, 1.585, -1.057], [4.421, 1.263, -3.284], 65, 0.09],
]
const options = process.argv.slice(2)
const proof = options.includes('--proof')
const dir = proof ? 'test-results' : 'docs/alto'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
try {
  const page = await browser.newPage()
  await page.goto(process.env.PREVIEW_URL ?? 'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(() => typeof window.capture === 'function')
  for (const [id, eye, target, fov, near] of photos) {
    if (options.some((x) => !x.startsWith('--')) && !options.includes(id)) continue
    const opts: NonNullable<Parameters<typeof window.capture>[1]> = {
      width: proof ? 480 : 1920,
      height: proof ? 270 : 1080,
      near,
      valley: true,
      prefab: true,
      sky: true,
      photo: !proof,
      format: proof ? 'png' : 'webp',
      interior: true,
      sunDirection: [-3, 4, 6],
      eye,
      target,
      fov,
    }
    const raw = await page.evaluate((o) => window.capture('costa-alto', o), opts)
    const file = dir + '/view-' + id + '.' + opts.format
    await writeFile(file, Buffer.from(raw, 'base64'))
    console.log(file)
  }
} finally {
  await browser.close()
}
