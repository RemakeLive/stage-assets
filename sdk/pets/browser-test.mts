// SPDX-License-Identifier: MIT
import type { Page } from '@playwright/test'
import type { Recipe } from '../fauna/types.mjs'
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { generatePet, sha256 } from './index.mjs'
import { profiles, createVariant } from '../fauna/index.mjs'

const detailed: { name: string }[] = JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8'))
const dir = 'test-results/pets'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 4193 } })
const base = server.resolvedUrls?.local[0]
assert.ok(base)
const errors: string[] = []
async function download(page: Page, selector: string) {
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator(selector).click()])
  return readFile(await file.path())
}
const ready = (page: Page) =>
  page.waitForFunction(() => document.getElementById('status')?.textContent?.includes('KiB'))
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 965 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text() + ' ' + m.location().url)
    })
    await page.goto(base + '?collection=animals#browse')
    await page.waitForFunction((n) => document.querySelectorAll('article').length === 72 + n, detailed.length)
    const species = mobile ? 'dog' : 'cat'
    assert.equal(
      await page.getByRole('link', { name: 'Open Pet Studio' }).getAttribute('href'),
      './recipes/pet-studio.html',
    )
    await page.getByLabel('Art style').selectOption(mobile ? 'Fauna / Voxel' : 'Fauna / Low poly')
    await page
      .getByRole('button', { name: mobile ? 'Preview Dog · voxel' : 'Preview Cat', exact: true })
      .click()
    await page.getByRole('link', { name: 'Customize in Pet Studio' }).click()
    await ready(page)
    assert.ok(page.url().includes('species=' + species))
    assert.equal(
      await page.locator('#style [aria-pressed=true]').textContent(),
      mobile ? 'Voxel' : 'Low poly',
    )
    assert.equal(await page.locator('#tiles button').count(), mobile ? 6 : 8)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: dir + (mobile ? '/mobile' : '/desktop') + '.png', fullPage: true })
    const canvas = page.locator('canvas')
    const before = await sha256(await canvas.screenshot())
    await page.locator('#tiles button').nth(2).click()
    await ready(page)
    assert.notEqual(await sha256(await canvas.screenshot()), before)
    await page.locator('#shape').selectOption(mobile ? 'runner' : 'oriental')
    await page.locator('#ears').selectOption('folded')
    await page.locator('#muzzle').selectOption('long')
    await page.locator('#fur').selectOption('long')
    await page.locator('#tail').selectOption('swept')
    await page.locator('#build').selectOption('stocky')
    await page.locator('#resolution').selectOption('256')
    await page.locator('#pattern').selectOption(mobile ? 'merle' : 'tortoiseshell')
    await page.locator('#seed').fill('9001')
    await page.locator('#seed').blur()
    await page
      .locator('#colors input')
      .first()
      .evaluate((e) => {
        if (!(e instanceof HTMLInputElement)) throw Error('Expected color input')
        e.value = '#3c4f89'
        e.dispatchEvent(new Event('input'))
      })
    await ready(page)
    const recipe: Recipe = JSON.parse((await download(page, '#json')).toString('utf8'))
    assert.equal(recipe.seed, 9001)
    assert.equal(recipe.palette[0], '#3c4f89')
    assert.equal(recipe.ears, 'folded')
    assert.equal(recipe.resolution, 256)
    const expected = generatePet(recipe)
    const model = await download(page, '#save')
    assert.equal(await sha256(model), await sha256(expected.glb))
    assert.equal(await sha256(await download(page, '#png')), await sha256(expected.texture))
    await page.locator('#reset').click()
    await ready(page)
    await page
      .locator('#file')
      .setInputFiles({
        name: 'pet.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(recipe)),
      })
    await ready(page)
    assert.equal(await sha256(await download(page, '#save')), await sha256(model))
    const scaled = { ...recipe, size: 1.023 }
    await page
      .locator('#file')
      .setInputFiles({
        name: 'scale.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(scaled)),
      })
    await page.waitForFunction(() => document.getElementById('scale')?.textContent === '1.023×')
    await ready(page)
    assert.equal(await page.locator('#size').inputValue(), '1.023')
    assert.equal(JSON.parse((await download(page, '#json')).toString('utf8')).size, scaled.size)
    assert.equal(await sha256(await download(page, '#save')), await sha256(generatePet(scaled).glb))
    await page.locator('#species').selectOption(mobile ? 'cat' : 'dog')
    await page
      .locator('#style button')
      .nth(mobile ? 0 : 1)
      .click()
    await ready(page)
    assert.equal(await page.locator('#tiles button').count(), mobile ? 8 : 6)
    await page.goto(base + '?collection=animals#browse')
    await page.waitForFunction((n) => document.querySelectorAll('article').length === 72 + n, detailed.length)
    const previewAnimal = (name: string) =>
      page.getByRole('button', { name: 'Preview ' + name, exact: true }).click()
    const customize = page.getByRole('link', { name: 'Customize in Pet Studio' })
    for (const name of ['Rabbit', detailed[0].name]) {
      await previewAnimal(name)
      await page.getByRole('dialog').waitFor()
      assert.equal(await customize.count(), 0)
      await page.getByRole('button', { name: 'Close preview' }).click()
    }
    await previewAnimal(mobile ? 'Kohaku koi · voxel' : 'Duck')
    await customize.click()
    await ready(page)
    assert.equal(await page.locator('#species').inputValue(), mobile ? 'koi' : 'duck')
    assert.equal(
      await page.locator('#style [aria-pressed=true]').textContent(),
      mobile ? 'Voxel' : 'Low poly',
    )
    await page.screenshot({ path: dir + (mobile ? '/koi-mobile' : '/duck-desktop') + '.png', fullPage: true })
    assert.equal(await page.locator('#species option').count(), profiles.length)
    for (const p of profiles.filter((p) => !Object.keys(p.options).length)) {
      await page.locator('#species').selectOption(p.species)
      assert.equal(await page.locator('#shape,#ears').count(), 0)
      assert.equal((await page.locator('#surface').textContent())?.toLowerCase(), p.surface)
      assert.equal(await page.locator('#tiles button').count(), p.presets.length)
      await page.locator('#tiles button').last().click()
      await page.locator('#resolution').selectOption(mobile ? '256' : '1024')
      await ready(page)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      const r: Recipe = JSON.parse((await download(page, '#json')).toString('utf8'))
      assert.equal(r.species, p.species)
      assert.equal(r.pattern, p.presets.at(-1)?.pattern)
      assert.equal(r.style, mobile ? 'voxel' : 'lowpoly')
      assert.equal(r.resolution, mobile ? 256 : 1024)
      const variant = createVariant(r)
      const { texture, glb } = variant.render()
      for (const [button, data] of [
        ['#mask', variant.regionMap()],
        ['#png', texture],
        ['#save', glb],
      ] as const)
        assert.equal(await sha256(await download(page, button)), await sha256(data), p.species + ' ' + button)
    }
    await page.close()
  }
  const standalone = await browser.newPage()
  const requests: string[] = []
  await standalone.route('**/*', (route) => {
    requests.push(route.request().url())
    return requests.length === 1 ? route.fulfill({ path: 'dist/recipes/pet-studio.html' }) : route.abort()
  })
  await standalone.goto('https://offline.invalid/')
  await ready(standalone)
  await standalone.locator('#tiles button').last().click()
  await ready(standalone)
  assert.ok((await download(standalone, '#save')).length > 30000)
  assert.equal(requests.length, 1)
  assert.deepEqual(errors, [])
  console.log(
    'Gallery, 72 original animals plus detailed models,',
    profiles.length,
    'profiles, desktop and touch mobile, isolated HTML, recipes and byte-matched mask/PNG/GLB exports passed.',
  )
} finally {
  await browser.close()
  await server.close()
}
