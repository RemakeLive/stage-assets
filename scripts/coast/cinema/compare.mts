// SPDX-License-Identifier: MIT
import { build } from 'vite'
import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { locations } from '../../../sdk/coast/cinema/location.mjs'
declare global {
  interface Window { Before: typeof import('./baseline.mjs') }
}
const dir = 'test-results/shorelines'
await mkdir(dir, { recursive: true })
const kit = await build({
  configFile: false,
  logLevel: 'error',
  publicDir: false,
  build: {
    write: false,
    lib: { entry: 'scripts/coast/cinema/baseline.mjs', formats: ['iife'], name: 'Before' },
  },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const built = [kit].flat()[0]
  if (!('output' in built) || built.output[0].type !== 'chunk') throw Error('Expected a built script')
  await page.addScriptTag({ content: built.output[0].code })
  for (const { id } of locations)
    for (const shot of ['shore', 'aerial']) {
      const image = await page.evaluate(([id, shot]) => window.Before.baseline(id, shot), [id, shot])
      await writeFile(dir + '/before-' + id + '-' + shot + '.png', Buffer.from(image, 'base64'))
    }
} finally {
  await browser.close()
}
