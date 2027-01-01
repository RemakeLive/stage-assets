import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { tours } from '../../src/views.js'

const fromTour = (id: string, shot: string) => {
  const [, eye, target, fov] = tours[id].find(([name]) => name === shot)!
  return { eye, target, fov }
}
const shots: Record<string, [string, NonNullable<Parameters<typeof window.capture>[1]>]> = {
  parada: [
    'costa-parada',
    { prefab: true, ...fromTour('costa-parada', 'Stop 07'), sunDirection: [-4, 5, 3] },
  ],
  bicycle: [
    'costa-parada',
    { prefab: true, ...fromTour('costa-parada', 'Cycle rack'), sunDirection: [-4, 5, 3] },
  ],
  penthouse: ['costa-ola-furnished', { ...fromTour('costa-ola-furnished', 'Salon'), interior: true }],
  suite: ['costa-ola-residence', { ...fromTour('costa-ola-residence', 'Suite'), interior: true }],
  'floor-plan': ['costa-ola-residence', { cutaway: true, direction: [0.16, 3.56, 1], padding: 1.03 }],
  street: [
    'costa-paseo',
    { prefab: true, ...fromTour('costa-paseo', 'Mirador'), sunDirection: [-4, 5, 3] },
  ],
  living: ['costa-villa', { ...fromTour('costa-villa', 'Salon'), sunDirection: [-2, 3, 4] }],
  kitchen: ['costa-villa', { ...fromTour('costa-villa', 'Kitchen'), sunDirection: [-2, 3, 4] }],
  cutaway: ['costa-villa', { cutaway: true, direction: [0.17, 3.65, 1], padding: 1.03 }],
  fastback: ['costa-nacar', { direction: [1.1, 0.39, 1.45] }],
  crossover: ['costa-brasa', { direction: [-1.34, 0.42, -1.34] }],
  delivery: ['costa-vela', { direction: [1.1, 0.51, -1.6], cargo: true }],
  rooftop: ['costa-ola', { eye: [11.1, 26.1, 13.4], target: [0, 17.85, 0], fov: 44 }],
}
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
  const page = await browser.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.goto('http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(() => typeof window.capture === 'function')
  await mkdir('docs/costa', { recursive: true })
  for (const [name, [id, options]] of Object.entries(shots)) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue
    const opts = { width: 1920, height: 1080, photo: true, sky: !!options.eye, ...options }
    const data = await page.evaluate(([id, opts]) => window.capture(id, opts), [id, opts] as const)
    if (errors.length) throw Error(errors.join('\n'))
    await writeFile('docs/costa/' + name + '.webp', Buffer.from(data, 'base64'))
    console.log(name, '1920 × 1080')
  }
} finally {
  await browser.close()
}
