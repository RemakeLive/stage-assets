import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'

const [id, options = '{}', out = 'test-results/' + id + '.png'] = process.argv.slice(2)
await mkdir('test-results', { recursive: true })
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
  page.on('pageerror', (e) => console.error(e))
  await page.goto('http://127.0.0.1:4190/preview.html')
  await page.waitForFunction(() => typeof window.capture === 'function')
  const data = await page.evaluate(
    ([id, opts]) => window.capture(id, opts),
    [id, { width: 960, height: 660, format: 'png', ...JSON.parse(options.toString()) }],
  )
  await writeFile(out, Buffer.from(data, 'base64'))
} finally {
  await browser.close()
}
