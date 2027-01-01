import type { Prefab } from '../../src/catalog.js'
import type { Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
// Rebuild the editable kit in isolation. The gallery server, Vue, Chromium
// and the Stage editor are not required. Generated files stay in output/.
import { configureKiri, kiriFile } from '../../src/kiri-layout.js'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { generateAsset } from './export.mjs'
import { writePrefab } from './prefab.mjs'
import { kiri } from './kiri.mjs'
import { nido } from './nido.mjs'
import { dining } from './villa-social.mjs'
import { kiriPlan } from './kiri-plan.mjs'
import { placements } from './sol-plan.mjs'
import { writeKiriTour } from './kiri-project.mjs'
const dir = new URL('../../output/', import.meta.url)
await mkdir(dir, { recursive: true })
const used = new Set(kiriPlan.map(([id]) => 'costa-' + id))
const definitions: CostaDefinition[] = [
  ['costa-dining', 'Mirador dining for four', 'Furniture', dining],
  ...nido.filter(([id]) => used.has(id)),
  ...kiri,
]
const rows = []
for (const def of definitions) {
  const { entry, glb } = await generateAsset(def)
  await writeFile(new URL(entry.model, dir), glb)
  rows.push(entry)
}
const index = new Map(rows.map((a) => [a.id, a]))
const prefab = await writePrefab(dir, index, 'costa-kiri', 'Kiri · garden house', placements(rows, kiriPlan))
const master: Prefab = JSON.parse(await readFile(new URL(prefab.prefab, dir), 'utf8'))
for (const i of [1, 2, 3]) {
  const layout = configureKiri(master, rows, i).prefab
  await writeFile(new URL(kiriFile(i), dir), JSON.stringify(layout, null, 2) + '\n')
}
const projects = [await writeKiriTour(dir, rows), await writeKiriTour(dir, rows, true)]
const models = rows.map(({ preview, ...data }) => data)
await writeFile(new URL('manifest.json', dir), JSON.stringify({ models, prefab, projects }, null, 2) + '\n')
