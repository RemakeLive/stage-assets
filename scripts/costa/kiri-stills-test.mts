import type { FramePair } from './kiri-stills.mjs'
// Exercise the bundled viewer with only the archive on a loopback origin.
import { unzipSync } from 'three/addons/libs/fflate.module.js'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { sha256 } from './export.mjs'
const zip = unzipSync(await readFile('dist-pack/Kiri-1080p.zip'))
const server = createServer((request, response) => {
  const key = (request.url ?? '').slice(1)
  if (!Object.hasOwn(zip, key)) return response.writeHead(404).end()
  response
    .writeHead(200, {
      'content-type': key.endsWith('.html') ? 'text/html' : 'image/png',
      'content-security-policy':
        "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'",
    })
    .end(zip[key])
})
const pairs: FramePair[] = JSON.parse(Buffer.from(zip['matches.json']).toString('utf8'))
assert.equal(pairs.length, 14)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] })
try {
  const page = await browser.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const base = 'http://127.0.0.1:' + address.port + '/'
  page.on('request', (r) => {
    if (!r.url().startsWith(base)) errors.push(r.url())
  })
  await page.goto(base + 'Comparar.html')
  for (const [i, { files, sha256: hashes }] of pairs.entries()) {
    const width = i % 2 === 0 ? 1440 : 390
    await page.setViewportSize({ width, height: 844 })
    await page.locator('select').selectOption(String(i))
    assert.deepEqual(
      await page.evaluate(async () => {
        const images = Array.from(document.images)
        await Promise.all(images.map((img) => img.decode()))
        return [
          document.documentElement.scrollWidth <= innerWidth,
          ...images.map((img) => [img.naturalWidth, img.naturalHeight]),
        ]
      }),
      [true, [1920, 1080], [1920, 1080]],
    )
    for (const [j, name] of files.entries()) {
      assert.equal(sha256(zip[name]), hashes[j])
      assert.equal(await page.locator('a').nth(j).getAttribute('href'), name)
    }
    const value = String(i * 7)
    await page.locator('input').fill(value)
    assert.equal(await page.locator('figure').evaluate((el) => el.style.getPropertyValue('--x')), value + '%')
  }
  assert.deepEqual(errors, [])
  console.log('Kiri local slider and 28 Full HD PNGs passed')
} finally {
  server.close()
  await browser.close()
}
