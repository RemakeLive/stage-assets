import { stageModels, output } from '../downloads.mjs'
import { writeCosta } from './downloads.mjs'
import { editor } from './trazo-editor.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { generateAsset, style } from './export.mjs'
const dir = new URL('../../public/assets/', import.meta.url)
const args = process.argv.slice(2)
const packs = args.length
  ? args
  : [
      'villa',
      'urban',
      'cars',
      'street',
      'district',
      'modules',
      'transit',
      'apartment',
      'bay',
      'lumbre',
      'sol',
      'nido',
      'alto',
      'patio',
      'kiri',
      'trazo',
    ]
const rows = []
for (const pack of packs) {
  const definitions: import('./contracts.mjs').CostaDefinition[] = (await import('./' + pack + '.mjs'))[
    pack
  ]
  for (const def of definitions) {
    const { entry, glb } = await generateAsset(def)
    console.log(entry.id, entry.size, entry.triangles, 'tris', entry.draws, 'draws', entry.bytes, 'B')
    await writeFile(new URL(entry.model, dir), glb)
    rows.push(entry)
  }
}
if (!args.length) {
  const catalog: {
    assets: import('../../sdk/shared/types.mjs').ModelEntry[]
    scenes: unknown[]
    projects: { id: string }[]
  } = JSON.parse((await readFile(new URL('catalog.json', dir))).toString())
  // A standalone Costa rebuild must keep later collections and project IDs.
  const later = (a: { id: string }) => /^(hanami|animal)-/.test(a.id)
  catalog.assets = [
    ...catalog.assets.filter((a) => a.style !== style && !later(a)),
    ...rows,
    ...catalog.assets.filter(later),
  ]
  await stageModels(rows)
  const { scenes, projects } = await writeCosta(output, rows)
  catalog.scenes = scenes
  catalog.projects = [...projects, ...(catalog.projects ?? []).filter((p) => !p.id.startsWith('costa-'))]
  await writeFile(new URL('../recipes/trazo-editor.html', dir), editor(rows))
  await writeFile(new URL('catalog.json', dir), JSON.stringify(catalog, null, 2) + '\n')
}
