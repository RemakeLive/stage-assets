// Compose the shipped Chromium captures in pairs at the same thumbnail size.
import type { AnimalCatalog } from './generate.mjs'
import { chromium } from '@playwright/test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
const { assets }: AnimalCatalog = JSON.parse(await readFile('public/assets/catalog.json', 'utf8'))
const rows = assets.filter((a) => a.id.startsWith('animal-'))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] })
try {
  const page = await browser.newPage()
  const sources = await Promise.all(
    rows.map(async (a) => ({
      name: a.name,
      group: a.category,
      src: 'data:image/webp;base64,' + (await readFile('public/assets/' + a.preview)).toString('base64'),
    })),
  )
  const image = await page.evaluate(async (items) => {
    const canvas = document.createElement('canvas')
    canvas.width = 2000
    canvas.height = 230 + Math.ceil(items.length / 8) * 245
    const g = canvas.getContext('2d')
    if (!g) throw Error('2D context unavailable')
    g.fillStyle = '#f8f7f3'
    g.fillRect(0, 0, canvas.width, canvas.height)
    const label = (s: string, x: number, y: number, size = 26, weight = 600, color = '#1a3f35') => {
      g.font = weight + ' ' + size + 'px sans-serif'
      g.fillStyle = color
      g.fillText(s, x, y)
    }
    label('STAGE ASSETS    /    FAUNA', 56, 60, 21, 700)
    label('Animal library', 54, 135, 68, 700)
    label('Low poly on the left   ·   Voxel on the right', 1340, 90, 26)
    label(items.length / 2 + ' species   /   ' + items.length + ' GLBs   /   CC0 1.0', 1340, 133, 24, 400)
    for (const [i, item] of items.entries()) {
      const img = new Image()
      img.src = item.src
      await img.decode()
      const x = 55 + (Math.floor(i / 2) % 4) * 478,
        y = 184 + Math.floor(i / 8) * 245
      g.drawImage(img, x + (i % 2) * 228, y, 228, 171)
      if (i % 2 === 0) {
        label(item.name, x + 1, y + 205)
        const category = item.group.toUpperCase()
        g.textAlign = 'right'
        label(category, x + 455, y + 204, 16, 600, '#4d7163')
        g.textAlign = 'left'
      }
    }
    return canvas.toDataURL('image/webp', 0.92).split(',')[1]
  }, sources)
  await mkdir('docs/fauna', { recursive: true })
  await writeFile('docs/fauna/animals.webp', Buffer.from(image, 'base64'))
} finally {
  await browser.close()
}
