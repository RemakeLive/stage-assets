import type { Frame } from './types.mjs'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'
export async function withStudio(
  fn: (
    open: (path: string) => Promise<void>,
    frame: (options: Frame) => Promise<Buffer>,
  ) => Promise<void>,
) {
  const server = await createServer({
    configFile: false,
    cacheDir: 'test-results/cache-' + process.pid,
    server: { host: '127.0.0.1', port: 4300, watch: null },
    optimizeDeps: { include: ['three', 'three/addons/loaders/GLTFLoader.js'] },
  })
  await server.listen()
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.error(e))
    await page.route('**/photo.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<script type="module" src="/scripts/fauna-detail/render.mjs"></script>',
      }),
    )
    await page.goto(server.resolvedUrls!.local[0] + 'photo.html')
    await page.waitForFunction(() => !!window.frameAnimal)
    return await fn(
      (path) => page.evaluate((path) => window.openAnimal(path), path),
      async (options) =>
        Buffer.from(await page.evaluate((opts) => window.frameAnimal(opts), options), 'base64'),
    )
  } finally {
    await browser.close()
    await server.close()
  }
}
