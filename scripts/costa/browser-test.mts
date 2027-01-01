import { timeline } from '../../sdk/architecture/assembly.mjs'
import { kiriFile, kiriOptions, configureKiri } from '../../src/kiri-layout.js'
import { elevations, refit } from '../../src/patio-bays.js'
import { readFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { actions, tours } from '../../src/views.js'
import { sha256 } from './export.mjs'
import { chromium } from '@playwright/test'
const catalog: import('./contracts.mjs').Library = JSON.parse(
  (await readFile('public/assets/catalog.json')).toString(),
)
const costa = catalog.assets.filter((a) => a.style === 'Costa / Architecture')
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
await mkdir('test-results', { recursive: true })
async function checkCatalog() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const ready = async () => {
    await page.getByRole('dialog').waitFor()
    await page.getByText('Loading model…').waitFor({ state: 'hidden' })
    assert.equal(await page.locator('.viewport p').count(), 0)
    await page.locator('canvas').waitFor()
    assert.ok(
      await page
        .locator('canvas')
        .evaluate((el) => el instanceof HTMLCanvasElement && el.width > 250 && el.height > 200),
    )
  }
  const close = async () => {
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  const fit = async () =>
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('.dialog')].every((d) => d.scrollWidth <= d.clientWidth),
      ),
    )
  await page.goto(process.env.CATALOG_URL ?? 'http://127.0.0.1:4191/')
  await page.getByRole('link', {name:'Costa architecture'}).click()
  await button('Browse Costa ↓').click()
  assert.equal(await page.locator('article').count(), costa.length)
  await page.locator('.feature img').evaluate((el) => {
    if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
    return el.decode()
  })
  await page.locator('.house img').evaluate((el) => {
    if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
    return el.decode()
  })
  await page.locator('.junction img').evaluate((el) => {
    if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
    return el.decode()
  })
  await page.screenshot({ path: 'test-results/gallery.png' })
  if (!process.argv.slice(2).length || process.argv.includes('--trazo')) {
    const card = page.locator('.trazo')
    await card.locator('img').evaluate((el) => {
      if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
      return el.decode()
    })
    const recipe = JSON.parse((await readFile('public/recipes/trazo.json')).toString())
    const prefab = JSON.parse((await readFile('dist/assets/costa-trazo.stage-prefab.json')).toString())
    const sequence = timeline(recipe, prefab)
    const links = card.locator('a[download]')
    assert.equal(await links.count(), 6)
    for (const [i, file] of [
      ...catalog.projects.slice(9, 12).map((p) => 'assets/' + p.file),
      'recipes/trazo.json',
      'recipes/alameda.json',
      'recipes/trazo-editor.html',
    ].entries()) {
      const wait = page.waitForEvent('download')
      await links.nth(i).click()
      const handle = await wait
      assert.equal(handle.suggestedFilename(), i === 5 ? 'Trazo.html' : file.split('/')[1])
      assert.equal(sha256(await readFile(await handle.path())), sha256(await readFile('dist/' + file)))
    }
    await card.getByRole('link', { name: /Edit plan/ }).click()
    await page.getByText(/50 placements · 47 steps/).waitFor()
    await page.locator('#example').selectOption({ label: 'Alameda' })
    await page.locator('#build').waitFor()
    await page.locator('#upper').click()
    await page.locator('#terrace').fill('1.45')
    await page.getByText('1.45 m', { exact: true }).waitFor()
    await page.goBack()
    await button('Tour Casa Senda').click()
    await ready()
    for (const q of ['medium', 'distant', 'high']) {
      await button(q).click()
      await ready()
      await fit()
      const view = tours[q === 'high' ? 'costa-trazo' : 'costa-trazo-' + q]
      if (q === 'distant') assert.equal(await button('Bath').count(), 0)
      const hashes = new Set()
      for (const [label] of view) {
        await button(label).click()
        const png = await page
          .locator('canvas')
          .screenshot({ path: 'test-results/trazo-' + q + '-' + label.replaceAll(' ', '-') + '.png' })
        assert.ok(png.length > 20000)
        hashes.add(sha256(png))
      }
      assert.equal(hashes.size, view.length)
    }
    const bar = page.locator('#step-progress')
    await button('Play steps').click()
    await button('Pause').click()
    for (const percent of [50, 100, 0, 50]) {
      await bar.fill(String(percent))
      const ms = (percent * sequence.duration) / 100,
        n = sequence.count(ms)
      await page.getByText('Step ' + n + ' / 47', { exact: true }).waitFor()
      const wait = page.waitForEvent('download')
      await button('Save step ↓').click()
      const handle = await wait
      const path = 'test-results/costa-trazo-step-' + n + '.stage-prefab.json'
      await handle.saveAs(path)
      const actual = JSON.parse((await readFile(path)).toString())
      assert.equal(sha256(JSON.stringify(actual)), sha256(JSON.stringify(sequence.snapshot(ms))))
      assert.equal(actual.objects.length, n + 3)
    }
    await close()
    await page.locator('section.trazo').getByRole('button', { name: 'Browse kit ↓', exact: true }).click()
    assert.equal(
      await page.locator('article').count(),
      costa.filter((a) => a.id.startsWith('costa-trazo')).length,
    )
    await button('Preview Casa Senda · flight').click()
    await ready()
    await close()
    await page.getByRole('textbox', { name: 'Search assets' }).fill('')
    await page.setViewportSize({ width: 390, height: 844 })
    for (const [btn, label] of [
      ['Preview Casa Senda', 'Living'],
      ['Build in steps', 'Upper plan'],
    ] as const) {
      await button(btn).click()
      await ready()
      await button(label).click()
      await ready()
      await fit()
      await page.screenshot({ path: 'test-results/trazo-mobile-' + label.replace(' ', '-') + '.png' })
      await close()
    }
    await page.setViewportSize({ width: 1440, height: 1000 })
    assert.deepEqual(errors, [])
    console.log('Trazo browser checks passed')
    if (process.argv.includes('--trazo')) return
  }
  if (!process.argv.includes('--alto') && !process.argv.includes('--patio')) {
    await page.locator('.kiri img').evaluate((el) => {
      if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
      return el.decode()
    })
    for (const [label, id] of [
      [/Kiri project/, 'costa-kiri-tour'],
      [/Rehearsal/, 'costa-kiri-lite-tour'],
      [/Furnished house/, 'costa-kiri'],
    ] as const) {
      const entry = [...catalog.scenes, ...catalog.projects].find((row) => row.id === id)!
      const download = page.waitForEvent('download')
      await page.locator('.kiri').getByRole('link', { name: label }).click()
      const handle = await download
      assert.equal(handle.suggestedFilename(), 'file' in entry ? entry.file : entry.prefab)
      assert.equal(sha256(await readFile(await handle.path())), entry.sha256)
    }
    await button('Visit Kiri').click()
    await ready()
    for (const q of ['medium', 'distant', 'high']) {
      await button(q).click()
      await ready()
      await fit()
      if (q === 'distant') assert.equal(await button('Bath').count(), 0)
      const hashes = new Set()
      const views = tours[q === 'high' ? 'costa-kiri' : 'costa-kiri-' + q]
      for (const [label] of views) {
        await button(label).click()
        const path = 'test-results/kiri-' + q + '-' + label.replaceAll(' ', '-') + '.png'
        const png = await page.locator('canvas').screenshot({ path })
        assert.ok(png.length > 12500, label)
        hashes.add(sha256(png))
      }
      assert.equal(hashes.size, views.length)
      if (q !== 'high') {
        const request = page.waitForEvent('download')
        await page.getByRole('link', { name: /Static GLB/ }).click()
        const expected = costa.find((a) => a.id === 'costa-kiri-' + q)!
        assert.equal(sha256(await readFile(await (await request).path())), expected.sha256)
      }
    }
    await close()
    await button('Edit layers').click()
    await ready()
    const layout = JSON.parse((await readFile('dist/assets/costa-kiri.stage-prefab.json')).toString())
    const previews = new Set()
    for (const i of [1, 2, 3]) {
      const label = kiriOptions[i]
      await button(label).click()
      await ready()
      const request = page.waitForEvent('download')
      await page.getByRole('link', { name: 'Save ' + label + ' prefab ↓', exact: true }).click()
      const handle = await request
      assert.equal(handle.suggestedFilename(), kiriFile(i))
      const path = 'test-results/' + kiriFile(i)
      await handle.saveAs(path)
      assert.deepEqual(
        JSON.parse((await readFile(path)).toString()),
        configureKiri(layout, costa, i).prefab,
      )
      previews.add(
        sha256(
          await page.locator('canvas').screenshot({ path: 'test-results/kiri-option-' + i + '.png' }),
        ),
      )
    }
    assert.equal(previews.size, 3)
    await close()
    await button('Browse Kiri ↓').click()
    assert.equal(
      await page.locator('article').count(),
      costa.filter((a) => a.id.startsWith('costa-kiri')).length,
    )
    await button('Preview Kiri · sliding kozo leaf').click()
    await ready()
    await close()
    await page.getByRole('textbox', { name: 'Search assets' }).fill('')
    await page.setViewportSize({ width: 390, height: 844 })
    for (const label of ['Bath', 'Ground plan']) {
      await button('Preview Kiri').click()
      await ready()
      await button(label).click()
      await ready()
      await fit()
      await page.screenshot({ path: 'test-results/kiri-mobile-' + label.replace(' ', '-') + '.png' })
      await close()
    }
    await page.setViewportSize({ width: 1440, height: 1000 })
    assert.deepEqual(errors, [])
    console.log('Kiri browser checks passed')
    if (process.argv.includes('--kiri')) return
  }
  if (!process.argv.includes('--alto')) {
    await page.locator('.patio img').evaluate((el) => {
      if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
      return el.decode()
    })
    for (const [label, id] of [
      [/District project/, 'costa-patio-tour'],
      [/Light project/, 'costa-patio-lite-tour'],
      [/Original district/, 'costa-patio'],
    ] as const) {
      const entry = [...catalog.scenes, ...catalog.projects].find((row) => row.id === id)!
      const download = page.waitForEvent('download')
      await page.locator('.patio').getByRole('link', { name: label }).click()
      const handle = await download
      assert.equal(handle.suggestedFilename(), 'file' in entry ? entry.file : entry.prefab)
      assert.equal(sha256(await readFile(await handle.path())), entry.sha256)
    }
    await button('Tour the district').click()
    await ready()
    for (const q of ['medium', 'distant', 'high']) {
      await button(q).click()
      await ready()
      await fit()
      if (q === 'distant') assert.equal(await button('Suite').count(), 0)
      const compare = new Set()
      const views = tours[q === 'high' ? 'costa-patio' : 'costa-patio-' + q]
      for (const [label] of views) {
        await button(label).click()
        const path = 'test-results/patio-' + q + '-' + label.replaceAll(' ', '-') + '.png'
        const png = await page.locator('canvas').screenshot({ path })
        assert.ok(png.length > 12500, label)
        compare.add(sha256(png))
      }
      assert.equal(compare.size, views.length)
      if (q !== 'high') {
        const request = page.waitForEvent('download')
        await page.getByRole('link', { name: /Static GLB/ }).click()
        const expected = costa.find((a) => a.id === 'costa-patio-' + q)!
        assert.equal(sha256(await readFile(await (await request).path())), expected.sha256)
      }
    }
    await close()
    await button('Design façades').click()
    await ready()
    const doc = JSON.parse((await readFile('dist/assets/costa-patio.stage-prefab.json')).toString())
    const images = new Set()
    for (const i of [1, 2, 0]) {
      const [name] = elevations[i]
      await button(name).click()
      await ready()
      assert.equal(await button(name).getAttribute('aria-pressed'), 'true')
      await button('Balconies').click()
      images.add(
        sha256(
          await page.locator('canvas').screenshot({ path: 'test-results/patio-pattern-' + i + '.png' }),
        ),
      )
      if (i === 0) continue
      const request = page.waitForEvent('download')
      await page.getByRole('link', { name: 'Save ' + name + ' prefab ↓' }).click()
      const file = await request
      const bytes = await readFile(await file.path())
      assert.equal(sha256(bytes), sha256(JSON.stringify(refit(doc, costa, i).prefab, null, 2) + '\n'))
      await file.saveAs('test-results/' + file.suggestedFilename())
    }
    assert.equal(images.size, elevations.length)
    await close()
    await button('Browse Patio Sur ↓').click()
    assert.equal(
      await page.locator('article').count(),
      costa.filter((a) => a.id.startsWith('costa-patio')).length,
    )
    await button('Preview Patio Sur · cargo tricycle').click()
    await ready()
    await close()
    await page.getByRole('textbox', { name: 'Search assets' }).fill('')
    await page.setViewportSize({ width: 390, height: 844 })
    for (const [launch, label] of [
      ['Preview Patio Sur', 'Model'],
      ['Design façades', 'Terracotta'],
    ] as const) {
      await button(launch).click()
      await ready()
      await button(label).click()
      await ready()
      await fit()
      await page.screenshot({ path: 'test-results/patio-mobile-' + label + '.png' })
      await close()
    }
    await page.setViewportSize({ width: 1440, height: 1000 })
    assert.deepEqual(errors, [])
    console.log('Patio Sur browser checks passed')
    if (process.argv.includes('--patio')) return
  }
  await page.locator('.alto img').evaluate((el) => {
    if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
    return el.decode()
  })
  for (const [label, id] of [
    [/Assembly project/, 'costa-alto-tour'],
    [/Furnished villa/, 'costa-alto'],
    [/Exploded layers/, 'costa-alto-stack'],
  ] as const) {
    const expected = [...catalog.scenes, ...catalog.projects].find((x) => x.id === id)!
    const request = page.waitForEvent('download')
    await page.locator('.alto').getByRole('link', { name: label }).click()
    const handle = await request
    assert.equal(handle.suggestedFilename(), 'file' in expected ? expected.file : expected.prefab)
    assert.equal(sha256(await readFile(await handle.path())), expected.sha256)
  }
  await button('Explore assembly').click()
  await ready()
  const assembly = page.locator('#assembly-progress')
  await page.locator('canvas').screenshot({ path: 'test-results/alto-stack.png' })
  await button('Play assembly').click()
  await button('Pause').click()
  for (const [t, n] of [
    [40, 2],
    [100, 6],
    [0, 0],
  ] as const) {
    await assembly.fill(String(t))
    await page.getByText('Assembly · ' + n + ' / 6').waitFor()
    await page.locator('canvas').screenshot({ path: 'test-results/alto-build-' + t + '.png' })
  }
  for (const [label] of tours['costa-alto-stack']) await button(label).click()
  await fit()
  await close()
  await button('Tour the villa').click()
  await ready()
  for (const quality of ['medium', 'distant', 'high']) {
    await button(quality).click()
    await ready()
    await fit()
    if (quality === 'distant') assert.equal(await button('Suite').count(), 0)
    const frames = new Set()
    for (const [label] of tours[quality === 'high' ? 'costa-alto' : 'costa-alto-' + quality]) {
      await button(label).click()
      const path = 'test-results/alto-' + quality + '-' + label.replaceAll(' ', '-') + '.png'
      const png = await page.locator('canvas').screenshot({ path })
      assert.ok(png.length > 15000, label)
      frames.add(sha256(png))
    }
    assert.equal(frames.size, quality === 'distant' ? 4 : 9)
    if (quality !== 'high') {
      const request = page.waitForEvent('download')
      await page.getByRole('link', { name: /Static GLB/ }).click()
      const expected = costa.find((a) => a.id === 'costa-alto-' + quality)!
      assert.equal(sha256(await readFile(await (await request).path())), expected.sha256)
    }
  }
  await close()
  await button('Browse Alto ↓').click()
  assert.equal(
    await page.locator('article').count(),
    costa.filter((a) => a.id.startsWith('costa-alto')).length,
  )
  await button('Preview Alto · cedar pivot entry').click()
  await ready()
  await button('Open').click()
  await close()
  await page.getByRole('textbox', { name: 'Search assets' }).fill('')
  await page.setViewportSize({ width: 390, height: 844 })
  for (const [name, label] of [
    ['Preview Alto', 'Grill'],
    ['Explore assembly', 'Layers'],
  ] as const) {
    await button(name).click()
    await ready()
    await button(label).click()
    await fit()
    await page.screenshot({ path: 'test-results/alto-mobile-' + label + '.png' })
    await close()
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
  if (process.argv.includes('--alto')) {
    assert.deepEqual(errors, [])
    console.log('Alto browser checks passed')
    return
  }
  await page.locator('.nido img').evaluate((el) => {
    if (!(el instanceof HTMLImageElement)) throw Error('Expected image')
    return el.decode()
  })
  for (const [label, id] of [
    [/Apartment project/, 'costa-nido-tour'],
    [/Editable apartment/, 'costa-nido'],
    [/Kitchen wall/, 'costa-nido-cook'],
    [/Bath fittings/, 'costa-nido-wash'],
  ] as const) {
    const expected = [...catalog.scenes, ...catalog.projects].find((x) => x.id === id)!
    const request = page.waitForEvent('download')
    await page.locator('.nido').getByRole('link', { name: label }).click()
    const handle = await request
    assert.equal(handle.suggestedFilename(), 'file' in expected ? expected.file : expected.prefab)
    assert.equal(sha256(await readFile(await handle.path())), expected.sha256)
  }
  await button('Tour the apartment').click()
  await ready()
  for (const quality of ['medium', 'high']) {
    await button(quality).click()
    await ready()
    await fit()
    const frames = []
    for (const [shot] of tours['costa-nido']) {
      await button(shot).click()
      const path = 'test-results/nido-' + quality + '-' + shot.replaceAll(' ', '-') + '.png'
      const png = await page.locator('canvas').screenshot({ path })
      assert.ok(png.length > 15000, shot)
      frames.push(sha256(png))
    }
    assert.equal(new Set(frames).size, frames.length)
    const link = page.getByRole('link', { name: /Static GLB/ })
    if (quality === 'high') assert.equal(await link.count(), 0)
    else assert.equal(await link.getAttribute('download'), 'costa-nido-flat.glb')
  }
  await close()
  await button('Browse the kit ↓').click()
  assert.equal(
    await page.locator('article').count(),
    costa.filter((x) => x.id.startsWith('costa-nido')).length,
  )
  for (const id of ['costa-nido-slider', 'costa-nido-flat']) {
    await button('Preview ' + costa.find((a) => a.id === id)!.name).click()
    await ready()
    await button(id.endsWith('slider') ? 'Close' : 'Suite').click()
    await fit()
    await close()
  }
  await page.getByRole('textbox', { name: 'Search assets' }).fill('')
  await page.setViewportSize({ width: 390, height: 844 })
  await button('Preview Nido').click()
  await ready()
  await button('Suite').click()
  await fit()
  await page.screenshot({ path: 'test-results/nido-mobile.png' })
  await close()
  await page.setViewportSize({ width: 1440, height: 1000 })
  const drive = catalog.projects.find((p) => p.id === 'costa-sol-tour')!
  const miga = catalog.scenes.find((p) => p.id === 'costa-miga-corner')!
  for (const [label, expected] of [
    [/Drive-by project/, drive],
    [/Editable café/, miga],
  ] as const) {
    const request = page.waitForEvent('download')
    await page.getByRole('link', { name: label }).click()
    const handle = await request
    assert.equal(handle.suggestedFilename(), 'file' in expected ? expected.file : expected.prefab)
    assert.equal(sha256(await readFile(await handle.path())), expected.sha256)
  }
  await button('Explore the block').click()
  await ready()
  for (const quality of ['medium', 'distant', 'high']) {
    await button(quality).click()
    await ready()
    assert.equal(await button(quality).getAttribute('aria-pressed'), 'true')
    const link = page.getByRole('link', { name: /Static GLB/ })
    if (quality === 'high') assert.equal(await link.count(), 0)
    else assert.equal(await link.getAttribute('download'), 'costa-sol-' + quality + '.glb')
    for (const [shot] of tours['costa-sol']) await button(shot).click()
    await button('Corner').click()
    await fit()
    await page.screenshot({ path: 'test-results/sol-view-' + quality + '.png' })
  }
  await close()
  await button('Inside MIGA').click()
  await ready()
  for (const [shot] of tours['costa-miga-corner']) await button(shot).click()
  await close()
  for (const id of ['costa-savia', 'costa-marea']) {
    await button('Preview ' + costa.find((a) => a.id === id)!.name).click()
    await ready()
    const frames = []
    for (const [name] of tours[id]) {
      await button(name).click()
      await fit()
      const frame = await page
        .locator('canvas')
        .screenshot({ path: 'test-results/' + id + '-' + name + '.png' })
      assert.ok(frame.length > 15000)
      frames.push(sha256(frame))
    }
    assert.equal(new Set(frames).size, frames.length)
    await close()
  }
  const houseTour = page.waitForEvent('download')
  await page.getByRole('link', { name: /House project/ }).click()
  const project = catalog.projects.find((p) => p.id === 'costa-lumbre-tour')!
  assert.equal((await houseTour).suggestedFilename(), project.file)
  assert.equal(sha256(await readFile(await (await houseTour).path())), project.sha256)
  const rooms = page.waitForEvent('download')
  await page
    .locator('.house')
    .getByRole('link', { name: /Editable rooms/ })
    .click()
  assert.equal((await rooms).suggestedFilename(), 'costa-lumbre.stage-prefab.json')
  await button('Tour the house').click()
  await ready()
  for (const q of ['medium', 'high']) {
    await button(q).click()
    await ready()
    assert.equal(await button(q).getAttribute('aria-pressed'), 'true')
    const link = page.getByRole('link', { name: /Static GLB/ })
    if (q === 'high') assert.equal(await link.count(), 0)
    else assert.equal(await link.getAttribute('download'), 'costa-lumbre-home.glb')
    const plans = []
    for (const [name] of tours['costa-lumbre']) {
      await button(name).click()
      if (name.endsWith('plan')) {
        const path = 'test-results/' + q + '-' + name.split(' ')[0] + '.png'
        const frame = await page.locator('canvas').screenshot({ path })
        assert.ok(frame.length > 15000)
        plans.push(sha256(frame))
      }
    }
    assert.equal(new Set(plans).size, 2)
    await button('Salon').click()
    await fit()
  }
  await close()
  await button('Full property').click()
  await ready()
  await button('Water garden').click()
  await page.screenshot({ path: 'test-results/garden.png' })
  await button('Overview').click()
  await close()
  await button('Preview Casa Lumbre').click()
  await ready()
  assert.equal(await button('medium').getAttribute('aria-pressed'), 'true')
  await close()
  await button('Explore in 3D').click()
  await ready()
  for (const name of ['Overview', 'Ola', 'Avenue', 'Mirador']) await button(name).click()
  for (const q of ['medium', 'distant', 'high', 'medium']) {
    await button(q).click()
    await ready()
    assert.equal(await button(q).getAttribute('aria-pressed'), 'true')
    const link = page.getByRole('link', { name: /Static GLB/ })
    if (q === 'high') assert.equal(await link.count(), 0)
    else assert.equal(await link.getAttribute('download'), 'costa-paseo-' + q + '.glb')
  }
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Editable Stage prefab ↓' }).click()
  assert.equal((await download).suggestedFilename(), 'costa-paseo.stage-prefab.json')
  await close()
  const tour = page.waitForEvent('download')
  await page.getByRole('link', { name: /Stage tour/ }).click()
  assert.equal(sha256(await readFile(await (await tour).path())), catalog.projects[0].sha256)
  await button('Explore Parada 07').click()
  await ready()
  for (const shot of ['Facade', 'Cycle rack', 'Stop 07']) await button(shot).click()
  await close()
  for (const id of [...Object.keys(actions), 'costa-ola-residence', 'costa-ola-furnished']) {
    await button('Preview ' + costa.find((a) => a.id === id)!.name).click()
    await ready()
    const shots = actions[id] ? ['Open'] : ['Kitchen', 'Suite', 'Salon']
    if (id === 'costa-ola-residence') shots.unshift('Cutaway')
    for (const shot of shots) await button(shot).click()
    if (id.startsWith('costa-nido-')) {
      await page.locator('canvas').screenshot({ path: 'test-results/' + id + '-open.png' })
      await fit()
    }
    await button('Overview').click()
    await close()
  }
  for (const name of ['Casa Mirador', 'Nácar fastback', 'Vela service van', 'Casa Mirador']) {
    await button('Preview ' + name).click()
    await ready()
    if (name === 'Vela service van') {
      await button('Cargo bay').click()
      await page.screenshot({ path: 'test-results/van.png' })
      await button('Overview').click()
    }
    if (name === 'Casa Mirador') {
      for (const preset of ['Cutaway', 'Kitchen', 'Entrance', 'Overview', 'Salon'])
        await button(preset).click()
      await page.screenshot({ path: 'test-results/interior.png' })
    }
    await close()
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await fit()
  await button('Preview Cruce del Sol').click()
  await ready()
  await fit()
  await button('Bakery').click()
  await page.screenshot({ path: 'test-results/mobile-sol.png' })
  await close()
  await button('Tour the house').click()
  await ready()
  await button('Kitchen').click()
  await fit()
  await page.screenshot({ path: 'test-results/mobile-house.png' })
  await close()
  await button('Explore in 3D').click()
  await ready()
  await fit()
  await close()
  await button('Vehicles').click()
  assert.equal(
    await page.locator('article').count(),
    costa.filter((x) => x.category === 'Vehicles').length,
  )
  await button('Preview Brasa crossover').click()
  await ready()
  await fit()
  await page.screenshot({ path: 'test-results/mobile.png' })
  await close()
  assert.deepEqual(errors, [])
  console.log(
    'Costa browser checks passed',
    costa.length,
    'cards, camera presets, prefab download, reopens, mobile',
  )
}
try {
  await checkCatalog()
} finally {
  await browser.close()
}
