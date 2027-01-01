// SPDX-License-Identifier: MIT
// node scripts/costa/harbor/editor-test.mjs <engine/dist-playground> [api-dir] [output] [download.stage.json]
// Pass the original publisher's API directory and costa-tour.stage.json for a matched baseline.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'
import { preview } from 'vite'

const [engine, api = 'dist/api/v1', out = 'test-results/costa-stage',
  download = 'dist/assets/costa-harbor.stage.json'] = process.argv.slice(2)
assert(engine, 'Supply the assembled Stage Engine dist-playground directory')
const remote = 'https://remakelive.github.io/stage-assets/api/v1/'
const read = file => readFile(resolve(api, file))
const hash = data => createHash('sha256').update(data).digest('hex')
const entry = JSON.parse(await read('projects.json')).projects.find(p => p.id === 'costa')
assert.match(entry.file, /^costa-[a-f0-9]{64}\.bin$/)
const { props } = JSON.parse(gunzipSync(await read(entry.file)))
const saved = JSON.parse(await readFile(download)).scenes[0].layers[0].props
assert.equal(hash(JSON.stringify(saved)), hash(JSON.stringify(props)), 'Download and API must match')
await mkdir(out, { recursive: true })
const server = await preview({
  configFile: false, appType: 'mpa', base: '/stage-engine/',
  build: { outDir: resolve(engine) }, preview: { host: '127.0.0.1', port: 0 },
})
const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/stage-engine/stage-3d/'
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: [
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  ] })
  await exercise(false)
  await exercise(true)
} finally {
  await browser?.close()
  await server.close()
}

async function exercise(mobile) {
  const label = mobile ? 'mobile' : 'desktop'
  const ctx = await browser.newContext({
    locale: 'en-US', isMobile: mobile, hasTouch: mobile,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1840, height: 1080 },
  })
  const page = await ctx.newPage(), errors = [], binaries = []
  page.setDefaultTimeout(60000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  // Only substitute the publisher's bytes. Stage performs discovery and verification.
  await page.route(remote + '**', async route => {
    const file = route.request().url().slice(remote.length)
    assert.match(file, /^[a-z0-9-]+\.(bin|json|webp)$/)
    if (file.endsWith('.bin')) binaries.push(file)
    await route.fulfill({ body: await read(file), headers: { 'access-control-allow-origin': '*' },
      contentType: file.endsWith('.webp') ? 'image/webp' : 'application/octet-stream' })
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const seek = page.getByLabel('Seek scene', { exact: true })
  const ready = async () => {
    await page.locator('main[aria-busy="false"]').waitFor()
    assert.equal(await page.getByRole('alert').count(), 0)
  }
  const capture = async name => {
    const png = await page.locator('main canvas').evaluate(async canvas => {
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      return canvas.toDataURL('image/png').split(',')[1]
    })
    const frame = Buffer.from(png, 'base64')
    assert(frame.length > 9000)
    await writeFile(resolve(out, label + '-' + name + '.png'), frame)
    console.log(label, name, hash(frame))
    return hash(frame)
  }
  try {
    await page.goto(base + '?project=costa')
    await ready()
    assert.deepEqual(binaries, [entry.file])
    assert.equal(await page.getByLabel('Scene name').inputValue(), entry.title.en)
    assert.equal(await seek.getAttribute('max'), String(entry.duration))
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    await page.screenshot({ path: resolve(out, label + '-editor.png') })
    const seen = new Map()
    for (const ms of mobile ? [0,3999,14000,0] : [0,3999,4000,14000,8000,12000,16000,19999,0]) {
      await seek.fill(String(ms))
      assert.equal(await seek.inputValue(), String(ms))
      const digest = await capture(ms)
      if (seen.has(ms)) assert.equal(digest, seen.get(ms), 'Non-deterministic seek')
      seen.set(ms, digest)
    }
    assert.equal(new Set(seen.values()).size, seen.size)
    await button('Play').click()
    await page.waitForFunction(() => +document.querySelector('input[aria-label="Seek scene"]').value > 0)
    await button('Pause').click()
    if (!mobile) {
      await seek.fill('0')
      const fov = page.getByLabel('Field of view')
      await fov.fill('41')
      await fov.press('Tab')
      const edited = resolve(out, 'camera-edited.stage.json')
      const pending = page.waitForEvent('download')
      await button('Export Stage').click()
      await (await pending).saveAs(edited)
      const result = JSON.parse(await readFile(edited)).scenes[0].layers[0].props
      assert.deepEqual(result.shots, [{ ...props.shots[0], fov: 41 }, ...props.shots.slice(1)])
      for (const key of ['objects','lighting','atmosphere','atmosphereKeys'])
        assert.equal(hash(JSON.stringify(result[key] ?? null)), hash(JSON.stringify(props[key] ?? null)), key)
      for (const [file, expected] of [[edited, 41], [download, props.shots[0].fov]]) {
        await page.goto(base)
        await page.locator('nav a').first().waitFor()
        await page.locator('input[type=file]').setInputFiles(file)
        await ready()
        assert.equal(+await fov.inputValue(), expected)
      }
      // Separate, unsaved camera edits show the sea hidden by the original street framing.
      const fields = ['Camera X','Camera Y','Camera Z','Target X','Target Y','Target Z','Field of view']
      for (const [view, values] of Object.entries({
        promenade: [-31,5.1,23.1,5,1.3,10,49],
        bay: [-19,4.3,13,2,.5,24,52],
        skiff: [-13,3.25,16,-27,-.3,23,48],
      })) {
        await page.locator('.inspector-content input[type=number]').evaluateAll(async (inputs, values) => {
          for (const [i, value] of values.entries()) {
            inputs[i].value = String(value)
            inputs[i].dispatchEvent(new Event('change', { bubbles: true }))
            await Promise.resolve()
          }
        }, values)
        for (const [i, field] of fields.entries())
          assert.equal(+await page.getByLabel(field, { exact: true }).inputValue(), values[i])
        await capture('edited-' + view)
      }
    }
    assert.deepEqual(errors, [])
  } finally {
    await ctx.close()
  }
}
