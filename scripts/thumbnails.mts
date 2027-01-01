// Regenerate gallery previews with a trusted, local Stage Engine build.
// Review the output in dist-pack/previews before replacing tracked JPEGs.
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { checkPins, recipes } from './example-api.mjs'

import type { Block } from './example-api.mjs'
interface PreviewDocument {
  width: number
  height: number
  background?: string
  version: number
  styles?: string
  components: Record<string, { source: string }>
  scenes: { id: string; start?: string; layers: unknown[] }[]
  sequence?: unknown
}
declare global {
  var renderStage: (request: { bundle: unknown; position: unknown }) => Promise<unknown[]>
}
const moments: Record<string, [string, number, string?]> = {
  engine: ['engine', 2700],
  impact: ['arena', 2800],
  music: ['session', 3000],
  animation: ['name', 2300],
  overlay: ['alert', 3000, 'live'],
  presentation: ['cover', 3000],
  webgl: ['volcano', 19200],
  yoru: ['main', 13500],
  nadir: ['expedition', 6000],
}
const blockTimes: Record<string, number> = { goal: 3000, stinger: 1740, chart: 1560 }

function picture(id: string, { block, document }: { block?: Block; document?: PreviewDocument }) {
  if (block) {
    const { source, styles, layer } = block
    const full = layer.width === 1920 && layer.height === 1080
    const width = full
      ? 1920
      : id === 'ticker'
        ? 900
        : Math.max(layer.width + 100, ((layer.height + 100) * 16) / 9)
    const height = (width * 9) / 16
    const placed = { ...layer, id, component: id }
    if (!full) {
      if (id === 'ticker') placed.width = 900
      placed.x = (width - placed.width) / 2
      placed.y = (height - placed.height) / 2
    }
    document = {
      version: 1,
      width,
      height,
      background: '#3d4b63',
      styles,
      components: { [id]: { source } },
      scenes: [{ id: 'main', start: 'load', layers: [placed] }],
    }
  }
  assert(document)
  if (id === 'overlay') document.background = '#3d4b63'
  if (id === 'engine') document.height = (document.width * 9) / 16
  const [scene, time, also] = block ? ['main', blockTimes[id] ?? 1500] : moments[id]
  const at = { scene, time, data: {} }
  const position = document.sequence
    ? { current: { ...at, step: 0 }, open: [] }
    : { current: null, open: [...(also ? [{ scene: also, time: 4000, data: {} }] : []), at] }
  return { document, position }
}

assert(
  process.argv[2],
  'Pass the path to a local Stage Engine checkout with dist and dist-playground built',
)
const engine = resolve(process.argv[2])
const { createNodeCompiler } = await import(pathToFileURL(join(engine, 'dist/compiler-node.js')).href)
const compiler = await createNodeCompiler()
const modules = { animejs: await readFile(join(engine, 'dist/anime.mjs'), 'utf8') }
const out = resolve('dist-pack/previews')
await mkdir(out, { recursive: true })
const rows = await recipes()
checkPins(
  rows,
  JSON.parse(await readFile(new URL('../examples/reviewed.json', import.meta.url), 'utf8')),
)
const server = await preview({
  configFile: false,
  appType: 'mpa',
  build: { outDir: join(engine, 'dist-playground') },
  preview: { host: '127.0.0.1', port: 0 },
})
let browser
try {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } })
  const address = server.httpServer.address()
  assert(address && typeof address !== 'string')
  await page.goto('http://127.0.0.1:' + address.port + '/capture.html')
  await page.waitForFunction(() => globalThis.renderStage !== undefined)
  for (const { entry, body } of rows) {
    const { document, position } = picture(entry.id, JSON.parse(gunzipSync(body).toString()))
    const bundle = await compiler.compile(document, { modules })
    const failures = await page.evaluate((request) => globalThis.renderStage(request), {
      bundle,
      position,
    })
    assert.deepEqual(failures, [], entry.id)
    await page.frameLocator('iframe').locator('[aria-busy=true]').first().waitFor({ state: 'detached' })
    await page
      .frameLocator('iframe')
      .locator('body')
      .evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      )
    await page.screenshot({ path: join(out, entry.thumbnail), type: 'jpeg', quality: 82 })
  }
  console.log('Wrote', rows.length, 'previews to', out)
} finally {
  await browser?.close()
  await server.close()
}
