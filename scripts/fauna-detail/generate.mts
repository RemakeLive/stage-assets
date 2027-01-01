import type { Entry, Full, Row } from './types.mjs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { specimens, renderAsset, generate } from './index.mjs'

const manifest = new URL('manifest.json', import.meta.url)
const out = new URL('../../dist/assets/', import.meta.url)
const source = new URL('../../public/assets/catalog.json', import.meta.url)
export async function publish({ refresh = false, only }: { refresh?: boolean; only?: string } = {}) {
  await mkdir(out, { recursive: true })
  const rows: Full[] = []
  const expected: Row[] = refresh ? [] : JSON.parse(await readFile(manifest, 'utf8'))
  for (const preset of specimens) {
    let row: (Full & { compact?: Entry }) | undefined
    for (const lod of ['hero', 'compact']) {
      if (
        only &&
        only !== 'animal-detail-' + preset.key + (lod === 'compact' ? '-compact' : '') + '.glb'
      )
        continue
      const { entry, glb } = await renderAsset(preset, lod)
      if (!refresh) {
        const { compact, ...full } = expected.find((x) => x.id === 'animal-detail-' + preset.key)!
        assert.deepEqual(
          entry,
          lod === 'hero' ? full : compact,
          entry.model + ' differs from the reviewed recipe',
        )
      }
      await writeFile(new URL(entry.model, out), glb)
      console.log(entry.model, entry.bytes, entry.triangles, entry.draws, entry.sha256)
      if (only) return
      if (lod === 'hero') {
        assert('id' in entry)
        row = entry
      } else {
        assert(row)
        row.compact = entry
      }
    }
    if (row) rows.push(row)
  }
  if (only) throw Error('Unknown detail asset')
  if (refresh) await writeFile(manifest, JSON.stringify(rows, null, 2) + '\n')
  const catalog: { assets: { id: string }[] } = JSON.parse(await readFile(source, 'utf8'))
  catalog.assets.push(...rows)
  assert.equal(new Set(catalog.assets.map((r) => r.id)).size, catalog.assets.length)
  await writeFile(new URL('catalog.json', out), JSON.stringify(catalog, null, 2) + '\n')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [arg, output] = process.argv.slice(2)
  if (arg?.endsWith('.json')) {
    if (!output?.endsWith('.glb')) throw Error('Specify a new .glb output path')
    const { entry, glb } = await generate(JSON.parse(await readFile(arg, 'utf8')))
    await writeFile(output, glb, { flag: 'wx' })
    console.log(entry)
  } else await publish({ refresh: arg === '--refresh', only: arg === '--only' ? output : undefined })
}
