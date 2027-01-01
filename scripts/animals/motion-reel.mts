// Render the actual exported animation tracks with a fixed camera. Run after build.
import type { AnimalCatalog, AnimalRow } from './generate.mjs'
import { must } from '../../sdk/shared/types.mjs'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { once } from 'node:events'

const output = 'test-results/motion'
const fps = 20,
  frames = 54
const catalog: AnimalCatalog = JSON.parse(await readFile('dist/assets/catalog.json', 'utf8'))
const rows = catalog.assets.filter((row): row is AnimalRow => Boolean(row.species))
const panels = [
  ['Cat & dog companions', 'cat dog rabbit fox wolf squirrel'],
  ['On the farm', 'donkey pig goat horse sheep cow'],
  ['Across the grasslands', 'lion elephant zebra deer giraffe bear'],
  ['By the water', 'raccoon hedgehog frog duck turtle goose'],
  ['On the wing', 'seagull butterfly crow owl dragonfly sparrow'],
  ['In the pond & beyond', 'koi carp goldfish swan pigeon chicken'],
]
const shots = panels.map(([title, list], i) => ({
  title,
  models: list.split(' ').map((id, j) =>
    must(
      rows.find((r) => r.id === 'animal-' + ((i + j) % 2 ? 'voxel-' : '') + id),
      id,
    ),
  ),
}))
for (const row of rows.filter((r) => r.compact)) shots.push({ title: row.name, models: [row] })
await mkdir(output, { recursive: true })
const server = await createServer({
  configFile: false,
  cacheDir: 'test-results/cache-motion',
  server: { host: '127.0.0.1', port: 4310, watch: null },
  optimizeDeps: { include: ['three', 'three/addons/loaders/GLTFLoader.js'] },
})
await server.listen()
const encoder = spawn(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'image2pipe',
    '-framerate',
    String(fps),
    '-vcodec',
    'mjpeg',
    '-i',
    'pipe:0',
    '-an',
    '-c:v',
    'libx264',
    '-threads',
    '2',
    '-crf',
    '16',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    output + '/Fauna-Motion.mp4',
  ],
  { stdio: ['pipe', 'ignore', 'inherit'] },
)
const done = once(encoder, 'close')
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.error(e))
  await page.route('**/film.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<script type="module" src="/scripts/animals/motion-render.mjs"></script>',
    }),
  )
  await page.goto(must(server.resolvedUrls, 'Vite URL').local[0] + 'film.html')
  await page.waitForFunction(() => !!window.motionFrame)
  for (const [index, shot] of shots.entries()) {
    console.log('Rendering', shot.title)
    await page.evaluate((shot) => window.loadShot(shot), { ...shot, number: index + 1, total: shots.length })
    for (let i = 0; i < frames; ++i) {
      const jpeg = Buffer.from(await page.evaluate((t) => window.motionFrame(t), i / fps), 'base64')
      if (i === 5) await writeFile(output + '/shot-' + (index + 1) + '.jpg', jpeg)
      if (!encoder.stdin.write(jpeg)) await once(encoder.stdin, 'drain')
    }
  }
} finally {
  encoder.stdin.end()
  await browser?.close()
  await server.close()
}
if ((await done)[0] !== 0) throw Error('Video encoding failed')
