import type { Catalog, SceneDocument } from '../catalog-contract.mjs'
import { must } from '../../sdk/shared/types.mjs'
const documentObjects = (bytes: Uint8Array) => {
  const data: SceneDocument = JSON.parse(Buffer.from(bytes).toString('utf8'))
  return data.scenes[0].layers[0].props.objects
}
import { ensureDownloads } from '../downloads.mjs'
// Use the archive alone, with a loopback origin for Chromium downloads.
import { kiriFile } from '../../src/kiri-layout.js'
import { execFileSync } from 'node:child_process'
import { dirname } from 'node:path'
import { unzipSync } from 'three/addons/libs/fflate.module.js'
import { createServer } from 'node:http'
import { readFile, mkdir, writeFile, mkdtemp } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { sha256 } from './export.mjs'

await ensureDownloads()
await mkdir('test-results', { recursive: true })
const alto = process.argv.includes('--alto')
const patio = process.argv.includes('--patio')
const kiri = process.argv.includes('--kiri')
const folder = kiri ? 'Kiri' : patio ? 'Patio-Sur' : alto ? 'Alto' : 'Nido'
const files = unzipSync(await readFile('dist-pack/' + folder + '.zip'))
for (const name of Object.keys(files))
  assert.ok(
    /^(Kiri|Patio-Sur|Alto|Nido)\/(assets\/|source\/(scripts\/(costa\/)?|sdk\/shared\/|src\/)?)?[\w.-]+$/.test(
      name,
    ),
  )
const catalog: Catalog = JSON.parse(Buffer.from(files[folder + '/assets/catalog.json']).toString('utf8'))
assert.equal(catalog.assets.length, kiri ? 35 : patio ? 47 : alto ? 38 : 25)
assert.equal(catalog.scenes.length, kiri || patio ? 1 : alto ? 2 : 3)
assert.equal(catalog.projects.length, kiri || patio ? 2 : 1)
const hashes = new Set<string>()
for (const row of catalog.assets) {
  assert.equal(sha256(files[folder + '/assets/' + row.model]), row.sha256)
  hashes.add(row.sha256)
}
const glb = (b: string) => assert.ok(hashes.has(sha256(Buffer.from(b, 'base64'))))
for (const row of catalog.scenes) {
  const bytes = files[folder + '/assets/' + row.prefab]
  assert.equal(sha256(bytes), row.sha256)
  const prefab: { assets: Record<string, string> } = JSON.parse(Buffer.from(bytes).toString('utf8'))
  Object.values(prefab.assets).forEach(glb)
}
if (patio) {
  for (const label of ['loggias', 'terracotta']) {
    const name = 'costa-patio-' + label + '.stage-prefab.json'
    const variant = files[folder + '/assets/' + name]
    assert.equal(sha256(variant), sha256(await readFile('test-results/' + name)))
  }
  // The six animated components are shared with the Marea street project.
  const street: SceneDocument = JSON.parse(await readFile('dist/assets/costa-sol.stage.json', 'utf8'))
  const models = street.scenes[0].layers[0].props.objects.filter((o) => o.parent === 'marea')
  assert.equal(models.length, 6)
  for (const o of models) hashes.add(sha256(Buffer.from(must(o.glb, o.id), 'base64')))
}
if (patio) {
  const second = catalog.projects[1],
    bytes = files[folder + '/' + second.file]
  assert.equal(sha256(bytes), second.sha256)
  const objects = documentObjects(bytes)
  assert.equal(objects.filter((o) => o.glb).length, 8)
  for (const o of objects) if (o.glb && o.id !== 'district') glb(o.glb)
}
if (kiri) {
  const dir = await mkdtemp('test-results/kiri-rebuild-')
  for (const [key, raw] of Object.entries(files)) {
    assert.ok(!key.split('/').includes('..'))
    if (!key.startsWith('Kiri/source/')) continue
    const dest = dir + '/' + key.slice(5)
    await mkdir(dirname(dest), { recursive: true })
    await writeFile(dest, raw)
  }
  // Node resolves the pinned dependency from the repository's node_modules.
  execFileSync(process.execPath, [dir + '/source/scripts/costa/kiri-rebuild.mjs'])
  const generated = dir + '/source/output/'
  for (const a of catalog.assets) assert.equal(sha256(await readFile(generated + a.model)), a.sha256)
  for (const p of catalog.projects) {
    const raw = files[folder + '/' + p.file]
    assert.equal(sha256(raw), p.sha256)
    assert.equal(sha256(await readFile(generated + p.file)), p.sha256)
    for (const o of documentObjects(raw)) {
      if (o.id === 'hills') hashes.add(sha256(Buffer.from(must(o.glb, o.id), 'base64')))
    }
  }
  for (const file of [catalog.scenes[0].prefab, ...[1, 2, 3].map(kiriFile)]) {
    const raw = files['Kiri/assets/' + file]
    assert.equal(sha256(await readFile(generated + file)), sha256(raw))
    if (file !== catalog.scenes[0].prefab)
      assert.equal(sha256(await readFile('test-results/' + file)), sha256(raw))
  }
}
const project = catalog.projects[0]
const mainFile = files[folder + '/' + project.file]
assert.equal(sha256(mainFile), project.sha256)
for (const row of documentObjects(mainFile)) if (row.glb) glb(row.glb)

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] })
const types: Record<string, string> = {
  html: 'text/html',
  webp: 'image/webp',
  png: 'image/png',
  md: 'text/plain',
  glb: 'model/gltf-binary',
  json: 'application/json',
}
const server = createServer((request, response) => {
  const name = (request.url ?? '').slice(1)
  if (!Object.hasOwn(files, name)) return response.writeHead(404).end()
  response
    .writeHead(200, {
      'content-type': types[name.slice(name.lastIndexOf('.') + 1)],
      'content-security-policy': "default-src 'self'; style-src 'unsafe-inline'",
    })
    .end(files[name])
})
try {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const base = 'http://127.0.0.1:' + address.port + '/'
  const page = await browser.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith(base)) errors.push(r.url())
  })
  await page.goto(base + folder + '/Indice.html')
  await page.context().setOffline(true)
  assert.equal(await page.locator('article').count(), kiri ? 35 : patio ? 47 : alto ? 38 : 25)
  await page.evaluate(() => Promise.all([...document.images].map((el) => el.decode())))
  for (const href of await page.locator('a').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href'))))
    assert.ok(href && files[folder + '/' + href]?.length > 0, href ?? 'Missing href')
  for (const width of [1366, 390]) {
    await page.setViewportSize({ width, height: 850 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: 'test-results/' + folder.toLowerCase() + '-index-' + width + '.png' })
  }
  // Chromium's download manager runs outside the cached document.
  await page.context().setOffline(false)
  for (const [selector, sha] of [
    ['nav a', project.sha256],
    ['main a', catalog.assets[0].sha256],
  ] as const) {
    const download = page.waitForEvent('download')
    await page.locator(selector).first().click()
    assert.equal(sha256(await readFile(await (await download).path())), sha)
  }
  assert.deepEqual(errors, [])
  console.log('Offline ' + folder + ' kit verified', Object.keys(files).length, 'files')
} finally {
  server.close()
  await browser.close()
}
