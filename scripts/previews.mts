import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import { views } from '../src/views.js'
import type { XYZ } from '../src/catalog.js'
const catalog: {
  assets: { id: string; preview: string; direction?: XYZ; lod?: { source: string; position: XYZ } }[]
} = JSON.parse(await readFile('public/assets/catalog.json', 'utf8'))
const prefixes = process.argv.slice(2)
const rows = catalog.assets.filter((a) => !prefixes.length || prefixes.some((p) => a.id.startsWith(p)))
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
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } })
  await page.goto(process.env.PREVIEW_URL ?? 'http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(() => typeof window.capture === 'function')
  for (const a of rows) {
    const opts = { direction: a.direction ?? views[a.id] }
    if (a.lod?.source === 'costa-trazo')
      Object.assign(opts, {
        sky: true,
        position: a.lod.position,
        eye: [9, 7.8, 21],
        target: [0, 2.7, 1.3],
        fov: 47,
      })
    if (a.lod?.source === 'costa-kiri')
      Object.assign(opts, {
        sky: true,
        position: a.lod.position,
        eye: [-10, 6.8, 19.2],
        target: [0, 1.4, 1.3],
        fov: 44,
      })
    if (a.lod?.source === 'costa-patio')
      Object.assign(opts, {
        sky: true,
        position: a.lod.position,
        eye: [-8.5, 14, 35],
        target: [0, 6.71, -1.5],
        fov: 45,
      })
    if (a.lod?.source === 'costa-alto')
      Object.assign(opts, {
        sky: true,
        position: a.lod.position,
        eye: [-13, 8, 23],
        target: [0, 0.44, 2.5],
        fov: 43,
      })
    if (a.id === 'costa-nido-flat' || a.id === 'costa-nido-shell')
      Object.assign(opts, { cutaway: true, direction: [0.23, 3.65, 1], padding: 1.04 })
    if (a.id === 'costa-ola-residence') Object.assign(opts, { cutaway: true, direction: [0.3, 3.33, 1] })
    if (a.lod?.source === 'costa-paseo')
      Object.assign(opts, {
        sky: true,
        position: a.lod.position,
        eye: [-22, 13, 31],
        target: [0, 5, -7],
        fov: 44,
      })
    if (a.lod?.source === 'costa-sol')
      Object.assign(opts, {
        sky: true,
        position: a.lod.position,
        eye: [5.7, 11.16, 6.75],
        target: [-11.33, 1.18, -7],
        fov: 53,
      })
    const data = await page.evaluate(([id, opts]) => window.capture(id, opts), [a.id, opts] as const)
    await writeFile('public/assets/' + a.preview, Buffer.from(data, 'base64'))
    console.log(a.id)
  }
  const showScene = !process.argv[2] || 'costa-paseo'.startsWith(process.argv[2])
  if (showScene) {
    const data = await page.evaluate(() =>
      window.capture('costa-paseo', {
        prefab: true,
        sky: true,
        photo: true,
        sunDirection: [-4, 5, 3],
        width: 1440,
        height: 680,
        eye: [-10, 4.6, 12],
        target: [0, 1.95, -10],
        fov: 37,
      }),
    )
    await writeFile('public/assets/costa-paseo.webp', Buffer.from(data, 'base64'))
  }
  const showHouse = !prefixes.length || prefixes.some((p) => 'costa-lumbre'.startsWith(p))
  if (showHouse) {
    const image = await page.evaluate(() =>
      window.capture('costa-lumbre-lot', {
        prefab: true,
        sky: true,
        photo: true,
        sunDirection: [-4, 5, 3],
        width: 1440,
        height: 720,
        eye: [-6.6, 1.75, 19.4],
        target: [0, 3.09, 0.8],
        fov: 39,
      }),
    )
    await writeFile('public/assets/costa-lumbre.webp', Buffer.from(image, 'base64'))
  }
  const showBlock = !prefixes.length || prefixes.some((p) => 'costa-sol'.startsWith(p))
  if (showBlock) {
    const image = await page.evaluate(() =>
      window.capture('costa-sol', {
        prefab: true,
        sky: true,
        photo: true,
        sunDirection: [3, 5, 4],
        width: 1440,
        height: 720,
        eye: [-7.15, 3.38, 2.89],
        target: [-14.7, 2.17, -8.71],
        fov: 55,
      }),
    )
    await writeFile('public/assets/costa-sol.webp', Buffer.from(image, 'base64'))
  }
  const showNido = !prefixes.length || prefixes.some((p) => 'costa-nido'.startsWith(p))
  if (showNido) {
    const image = await page.evaluate(() =>
      window.capture('costa-nido', {
        prefab: true,
        sky: true,
        photo: true,
        interior: true,
        sunDirection: [-2, 3, 6],
        width: 1440,
        height: 720,
        eye: [-0.15, 1.53, -0.005],
        target: [-4.234, 1.125, 1.981],
        fov: 51,
      }),
    )
    await writeFile('public/assets/costa-nido.webp', Buffer.from(image, 'base64'))
  }
  const showAlto = !prefixes.length || prefixes.some((p) => 'costa-alto'.startsWith(p))
  if (showAlto) {
    const image = await page.evaluate(() =>
      window.capture('costa-alto', {
        valley: true,
        near: 0.6,
        prefab: true,
        sky: true,
        photo: true,
        interior: true,
        sunDirection: [-3, 4, 6],
        width: 1920,
        height: 1080,
        eye: [-8.18, 4.12, 16.74],
        target: [0, 1.54, 3.48],
        fov: 46,
      }),
    )
    await writeFile('public/assets/costa-alto.webp', Buffer.from(image, 'base64'))
  }
  if (!prefixes.length || prefixes.some((p) => 'costa-kiri'.startsWith(p))) {
    const image = await page.evaluate(() =>
      window.capture('costa-kiri', {
        prefab: true,
        sky: true,
        photo: true,
        interior: true,
        sunDirection: [-2, 3, 6],
        width: 1440,
        height: 800,
        eye: [0.08, 1.413, 5.151],
        target: [0, 1.412, 0.38],
        fov: 51,
        near: 0.12,
      }),
    )
    await writeFile('public/assets/costa-kiri.webp', Buffer.from(image, 'base64'))
  }
  if (!prefixes.length || prefixes.some((p) => 'costa-trazo'.startsWith(p))) {
    const image = await page.evaluate(() =>
      window.capture('costa-trazo', {
        prefab: true,
        sky: true,
        photo: true,
        interior: true,
        sunDirection: [-2, 3, 6],
        width: 1440,
        height: 800,
        eye: [-7.54, 5.23, 16.8],
        target: [0, 2.77, 1.5],
        fov: 43,
        near: 0.12,
      }),
    )
    await writeFile('public/assets/costa-trazo.webp', Buffer.from(image, 'base64'))
  }
  const showPatio = !prefixes.length || prefixes.some((p) => 'costa-patio'.startsWith(p))
  if (showPatio) {
    const image = await page.evaluate(() =>
      window.capture('costa-patio', {
        city: true,
        near: 0.6,
        prefab: true,
        sky: true,
        photo: true,
        interior: true,
        sunDirection: [-3, 4, 6],
        width: 1920,
        height: 1080,
        eye: [-7.49, 10.24, 30.01],
        target: [0, 7, -2],
        fov: 49,
      }),
    )
    await writeFile('public/assets/costa-patio.webp', Buffer.from(image, 'base64'))
  }
  console.log(
    'Rendered',
    rows.length +
      Number(showScene) +
      Number(showHouse) +
      Number(showBlock) +
      Number(showNido) +
      Number(showAlto) +
      Number(showPatio),
    'WebP previews',
  )
} finally {
  await browser.close()
}
