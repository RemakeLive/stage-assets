// Capture the infinite-zoom example at fixed cycle phases.
// Serves nothing itself: point PREVIEW_URL at a running Vite dev server
// (bun run dev -- --host 127.0.0.1 --port 4190), then: node scripts/costa/zoom-shots.mjs
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'

const base = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4190'
const phases = [0.02, 0.35, 0.7, 0.98]
const outDir = new URL('../../docs/zoom/', import.meta.url)
await mkdir(outDir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', error => console.error('pageerror:', error.message))
  page.on('console', message => { if (message.type() === 'error') console.error('console:', message.text()) })
  for (const phase of phases) {
    await page.goto(`${base}/recipes/zoom.html?p=${phase}&clean`, { waitUntil: 'load' })
    await page.waitForFunction(() => (window as unknown as { __zoom?: { ready: boolean } }).__zoom?.ready === true, null, { timeout: 60000 })
    await page.waitForTimeout(1200)
    const name = `zoom-${String(Math.round(phase * 100)).padStart(2, '0')}.png`
    await writeFile(new URL(name, outDir), await page.screenshot())
    console.log(name)
  }
} finally {
  await browser.close()
}
