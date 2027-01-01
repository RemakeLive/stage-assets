import type { Row } from './types.mjs'
import { chromium } from '@playwright/test'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { sha256 } from '../../sdk/shared/export.mjs'
const rows: Row[] = JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8'))
const base = process.env.CATALOG_URL ?? 'http://127.0.0.1:4191/'
const dir = 'test-results/detail/'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 960 },
      reducedMotion: 'reduce',
      isMobile: mobile,
      hasTouch: mobile,
    })
    const errors: string[] = []
    p.setDefaultTimeout(45000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await p.goto(base)
    await p.getByRole('link', { name: /Detailed fauna/ }).click()
    const style = p.getByLabel('Art style')
    await p.waitForFunction((n) => document.querySelectorAll('article').length === n, rows.length)
    assert.equal(await style.inputValue(), 'Fauna / Detailed')
    await p.locator('article img').evaluateAll((imgs) =>
      Promise.all(
        imgs.map((i) => {
          if (!(i instanceof HTMLImageElement)) throw Error('Expected image')
          i.loading = 'eager'
          return i.decode()
        }),
      ),
    )
    const size = mobile ? 'phone' : 'desktop'
    const fit = async () =>
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await fit()
    await p.screenshot({ path: dir + size + '.png', fullPage: true })
    await style.selectOption('Fauna / Low poly')
    assert.equal(await p.locator('article').count(), 36)
    await style.selectOption('Fauna / Detailed')
    const dlg = p.getByRole('dialog')
    const button = (name: string) => dlg.getByRole('button', { name, exact: true })
    async function capture() {
      await p.waitForFunction(() => !document.querySelector('.detail-controls button:disabled'))
      await p.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      return sha256(await dlg.locator('canvas').screenshot())
    }
    for (const r of mobile ? [rows[0], rows[3]] : rows) {
      await p.getByRole('button', { name: 'Preview ' + r.name, exact: true }).click()
      await button('Front').waitFor()
      const frames = new Set()
      for (const name of ['Front', 'Profile', 'Close-up']) {
        await button(name).click()
        frames.add(await capture())
      }
      assert.equal(frames.size, 3)
      await fit()
      await p.screenshot({ path: dir + size + '-' + r.id + '.png' })
      await button('Overview').click()
      const first = await capture()
      await button('Turntable').click()
      await p.waitForTimeout(460)
      await button('Pause turntable').click()
      assert.notEqual(first, await capture())
      for (const item of [r, r.compact]) {
        if (item === r.compact) await button('Compact').click()
        await capture()
        const [file] = await Promise.all([
          p.waitForEvent('download'),
          dlg.getByRole('link', { name: 'Download GLB' }).click(),
        ])
        assert.equal(file.suggestedFilename(), item.model)
        assert.equal(sha256(await readFile(await file.path())), item.sha256)
      }
      await button('Close preview').click()
      console.log(size, r.name, 'views, turntable and two GLBs passed')
    }
    assert.deepEqual(errors, [])
    await p.close()
  }
} finally {
  await browser.close()
}
