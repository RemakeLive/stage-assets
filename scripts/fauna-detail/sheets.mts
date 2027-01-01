import type { Entry, Row, Frame } from './types.mjs'
// Frame grids for visual review. Use only the captured WebGL frames.
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
const rows: Row[] = JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8'))
const dir = 'test-results/detail/'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  async function sheet(
    name: string,
    title: string,
    selection: Row[],
    columns: [string, string][],
    tile: number,
  ) {
    const data = []
    for (const r of selection) {
      const images = []
      for (const [key] of columns) {
        const webp = await readFile(dir + r.id + '-' + key + '.webp')
        images.push('data:image/webp;base64,' + webp.toString('base64'))
      }
      data.push({ row: r, images })
    }
    const jpg = await page.evaluate(
      async ({ title, columns, tile, data }) => {
        const margin = 56,
          gap = 14,
          head = 174,
          h = tile * 0.75,
          step = h + 85
        const canvas = document.createElement('canvas')
        canvas.width = 2 * margin + columns.length * (tile + gap) - gap
        canvas.height = head + step * data.length + 42
        const ctx = canvas.getContext('2d')!
        ctx.fillStyle = '#f6f6f0'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const label = (
          text: string,
          x: number,
          y: number,
          size: number,
          color = '#112e25',
          weight = 600,
        ) => {
          ctx.fillStyle = color
          ctx.font = weight + ' ' + size + 'px "DejaVu Sans"'
          ctx.fillText(text, x, y)
        }
        label('STAGE   /   FAUNA      •      MATERIAL STUDIES', margin, 51, 20, '#30775d')
        label(title, margin, 118, 54)
        label('GLB     /     CC0 1.0', canvas.width - 260, 51, 20)
        for (let i = 0; i < columns.length; i++)
          label(columns[i][1], margin + i * (tile + gap), head - 13, 22)
        for (const [j, { row, images }] of data.entries()) {
          const y = head + step * j
          for (const [i, src] of images.entries()) {
            const img = new Image()
            img.src = src
            await img.decode()
            ctx.drawImage(img, margin + (tile + gap) * i, y, tile, h)
          }
          label(row.name, margin, y + h + 38, 26)
          const cost = (r: Entry) =>
            r.triangles.toLocaleString('en-US') +
            ' tris   /   ' +
            (r.bytes / 1048576).toFixed(2) +
            ' MiB'
          label(
            'HIGH     ' + cost(row) + '         •         COMPACT     ' + cost(row.compact),
            margin + 345,
            y + h + 37,
            20,
            '#3b6556',
            400,
          )
        }
        label(
          'Real-time GLB renders     /     View and scale fit each specimen independently.',
          margin,
          canvas.height - 29,
          19,
          '#3b6556',
          400,
        )
        return canvas.toDataURL('image/jpeg', 0.965).split(',')[1]
      },
      { title, columns, tile, data },
    )
    await writeFile(dir + name + '.jpg', Buffer.from(jpg, 'base64'))
  }
  await sheet(
    'Fauna-Detail',
    'Four species, five studies',
    rows,
    [
      ['prior', 'Low poly'],
      ['angle', 'High  /  45°'],
      ['profile', 'Profile'],
      ['face', 'Detail'],
      ['compact', 'Compact  /  45°'],
    ],
    432,
  )
  await sheet(
    'Fauna-Coats',
    'One silhouette, two coats',
    rows.filter((r) => r.species === 'cat'),
    [
      ['front', 'Front'],
      ['angle', '45°'],
      ['profile', 'Profile'],
      ['rim', 'Backlight'],
    ],
    624,
  )
} finally {
  await browser.close()
}
