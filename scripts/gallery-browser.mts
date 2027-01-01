// Run against the production build (including build:api), under a subpath or at /.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { archive, engine, featured, selection, studios } from '../src/library.js'
import type { Catalog } from '../src/catalog.js'

const site = process.env.CATALOG_URL ?? 'http://127.0.0.1:4191/'
const catalog: Catalog = JSON.parse(await readFile('dist/assets/catalog.json', 'utf8'))
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 975 } })
  const errors: string[] = [],
    requests: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  page.on('request', (r) => requests.push(r.url()))
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const link = (name: string) => page.getByRole('link', { name, exact: true })
  const width = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.goto(site, { waitUntil: 'networkidle' })
  await link('Open in Stage').waitFor()
  assert(
    !requests.some((url) => /three[.-]|GLTFLoader|OrbitControls|\.glb$|\.bin$/.test(url)),
    'Eager 3D resources',
  )
  const images = requests.filter((p) => p.endsWith('.webp')).length
  assert(images > 0 && images < 50, 'Thumbnail loading budget')
  assert.equal(await page.locator('article').count(), catalog.assets.length)
  for (const item of featured) {
    assert.equal(await link('Open in Stage').getAttribute('href'), engine + '#' + item.id)
    const label = 'Download ' + item.title + ' project'
    const row = catalog.projects?.find((p) => p.id === item.id)
    assert(row)
    assert.equal(await link(label).getAttribute('download'), row.file)
    if (item === featured[0]) {
      const [file] = await Promise.all([page.waitForEvent('download'), link(label).click()])
      const hash = async (path: string) =>
        createHash('sha256')
          .update(await readFile(path))
          .digest('hex')
      assert.equal(await hash(await file.path()), await hash('dist/assets/' + row.file))
    }
    await button('Next project').press('Enter')
  }
  await page.keyboard.press('ArrowLeft')
  assert.equal(await link('Open in Stage').getAttribute('href'), engine + '#' + featured.at(-1)?.id)
  await button('Show all categories').click()
  await button('Fish').press('Space')
  assert.equal(
    await page.locator('article').count(),
    catalog.assets.filter((a) => a.category === 'Fish').length,
  )
  await page.getByLabel('Search assets').fill('ZZZ-no-such-model')
  await button('Show all assets').click()
  await page.getByLabel('Sort assets').selectOption('Size')
  assert.equal(
    await page.locator('article h3').first().textContent(),
    catalog.assets.slice().sort((a, b) => a.bytes - b.bytes)[0].name,
  )
  const opener = button('Preview Oak tree')
  await opener.press('Enter')
  await page.getByRole('dialog').waitFor()
  await page.getByText('Loading model…').waitFor({ state: 'hidden' })
  assert(!(await page.getByRole('alert').count()))
  assert(await page.evaluate(() => document.querySelector('dialog')?.matches(':modal')))
  await page.keyboard.press('Tab')
  assert(await page.evaluate(() => document.activeElement?.matches('dialog a[download]')))
  await page.keyboard.press('Shift+Tab')
  assert(await page.evaluate(() => document.activeElement?.closest('dialog') != null))
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert(await opener.evaluate((el) => el === document.activeElement), 'Return focus to asset')
  for (const [path, ids] of [
    ['projects', selection],
    ['archive', archive.flatMap((group) => group.ids)],
  ] as const) {
    await link(path === 'projects' ? 'Projects' : 'Project archive').click()
    await page
      .getByRole('heading', { name: path === 'projects' ? 'Projects' : 'Project archive', exact: true })
      .waitFor()
    const links = page.locator('.work > a[target]')
    await links.first().waitFor()
    assert.deepEqual(
      await links.evaluateAll((list) => list.map((a) => a.getAttribute('href'))),
      ids.map((id) => engine + '#' + id),
    )
    await page.locator('.work img').evaluateAll((list) =>
      Promise.all(
        list.map((el) => {
          if (!(el instanceof HTMLImageElement)) throw Error()
          el.loading = 'eager'
          return el.decode()
        }),
      ),
    )
    await page.getByLabel('Search projects').fill(ids[0])
    assert.equal(await links.first().getAttribute('href'), engine + '#' + ids[0])
  }
  await link('Studios').click()
  await page.locator('a.work[href*="coast.html"]').waitFor()
  assert.equal(await page.locator('.work').count(), studios.length)
  for (const path of ['collections', 'projects', 'archive', 'studios', 'library', 'garden', 'architecture']) {
    await page.goto(site + '#' + path)
    const ready: Record<string, string> = {
      collections: '.work[href="#architecture"]',
      projects: '.work a[href$="#three-shores"]',
      archive: '.work a[href$="#engine"]',
      studios: '.work[href$="coast.html"]',
      library: '.spotlight',
      garden: '.hanami',
      architecture: '.stories',
    }
    await page.locator(ready[path]).first().waitFor()
    for (const w of [320, 390, 710, 880, 1024, 1280]) {
      await page.setViewportSize({ width: w, height: 844 })
      await width()
    }
  }
  await page.goto(site + '?collection=detail#browse')
  await page.locator('article').first().waitFor()
  assert.equal(await page.locator('article').count(), catalog.assets.filter((a) => a.compact).length)
  assert.deepEqual(errors, [])
  // Only this final recovery test intercepts a request.
  await page.route('**/assets/catalog.json', (r) => r.fulfill({ status: 503 }), { times: 1 })
  await page.reload()
  await button('Try again').click()
  await page.locator('article').first().waitFor()
  assert.deepEqual(
    errors.map((e) => new URL(e).pathname.split('/').at(-1)),
    ['catalog.json'],
  )
  console.log(
    'Gallery navigation, keyboard, focus, downloads, archive, recovery and responsive checks passed.',
    images,
    'initial WebPs.',
  )
} finally {
  await browser.close()
}
