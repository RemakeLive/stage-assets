import { must, type XYZ } from '../../sdk/shared/types.mjs'
import type { Placement, Shot } from '../catalog-contract.mjs'
import type { ModelEntry as CostaModelEntry } from '../../sdk/shared/types.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { sha256, generateAsset } from './export.mjs'
import { hills } from './kiri-hills.mjs'
import { compact } from './kiri.mjs'
import { layers } from './kiri-plan.mjs'
import { placements } from './sol-plan.mjs'
import { kiriShots } from '../../src/kiri-views.js'
const { source, url, license }: { source: string; url: string; license: string } = JSON.parse(
  await readFile(new URL('../../sdk/shared/stage-adapter.json', import.meta.url), 'utf8'),
)
const zero: XYZ = [0, 0, 0],
  unit: XYZ = [1, 1, 1]
const key = (at: number, position: XYZ, interpolation: 'hold' | 'smooth') => ({
  at,
  position,
  rotation: zero,
  scale: unit,
  interpolation,
})

export async function kiriData(dir: URL, rows: CostaModelEntry[], light = false) {
  const objects: Placement[] = [],
    shots: Shot[] = []
  let duration = 0,
    serial = 0
  for (const [, seconds, from, end, to, fov, focus = to] of kiriShots) {
    shots.push({ at: duration, from, to, fov, cut: duration > 0 })
    duration += seconds * 1000
    shots.push({ at: duration - 1, from: end, to: focus, fov })
  }
  for (const [i, [label, list, offset, start, end]] of layers.entries()) {
    const parent = 'layer-' + i,
      name = '0' + (i + 1) + ' · ' + label
    const frame: Placement = { kind: 'group', id: parent, name, position: zero }
    if (offset)
      frame.keys = [
        key(0, offset, 'hold'),
        key(must(start, parent), offset, 'smooth'),
        key(must(end, parent), zero, 'hold'),
      ]
    if (i >= 7) frame.parent = 'layer-5'
    objects.push(frame)
    if (light && i < 7) {
      const { entry, glb } = await generateAsset([
        parent,
        name,
        'Buildings',
        compact(label, list),
        { height: 0 },
      ])
      if (glb.length > 8 * 1024 * 1024) throw Error('Layer exceeds GLB limit')
      objects.push({
        id: 'kiri-' + serial++,
        kind: 'model',
        parent,
        name,
        position: must(entry.placement, parent),
        rotation: zero,
        scale: unit,
        glb: Buffer.from(glb).toString('base64'),
      })
    } else
      for (const { asset, ...transform } of placements(rows, list)) {
        const row = must(
          rows.find((a) => a.id === asset),
          asset,
        )
        const glb = (await readFile(new URL(row.model, dir))).toString('base64')
        objects.push({ id: 'kiri-' + serial++, name: row.name, kind: 'model', parent, ...transform, glb })
      }
  }
  const context = await generateAsset(['kiri-context', 'Colinas', 'Landscape', hills, { height: 0 }])
  objects.push({
    kind: 'model',
    id: 'hills',
    name: 'Colinas',
    position: must(context.entry.placement, 'hills'),
    rotation: zero,
    scale: unit,
    glb: Buffer.from(context.glb).toString('base64'),
  })
  for (const [id, position, intensity] of [
    ['Luna', [0, 2.259, 3.598], 4],
    ['Arce', [-0.66, 1.062, 0.71], 2.6],
    ['Sala', [-5.501, 2.29, 2.422], 5.3],
    ['Cocina', [-4.77, 2.21, -3.291], 4.3],
    ['Suite', [5.49, 2.215, 2.678], 4.2],
    ['Baño', [5.609, 2.22, -3.51], 5.3],
  ] satisfies [string, XYZ, number][])
    objects.push({ id: 'lamp-' + id, name: id, kind: 'light', color: '#ffddaf', position, intensity })
  const props = {
    actors: [],
    objects,
    shots,
    lighting: { fill: 1.14, exposure: 1.04 },
    atmosphere: {
      sky: '#8cabbe',
      horizon: '#ffedd0',
      fogColor: '#eae1d4',
      sunColor: '#ffe1b7',
      sunPower: 2.38,
      fogNear: 21,
      fogFar: 64,
      floor: false,
    },
  }
  const name = light ? 'Kiri · ensayo' : 'Kiri'
  const slug = light ? 'costa-kiri-lite' : 'costa-kiri'
  const document = {
    version: 1,
    name,
    width: 1920,
    height: 1080,
    background: '#faeddc',
    components: { Characters: { source } },
    credits: { characters: { url, license } },
    scenes: [
      {
        id: 'main',
        duration,
        start: 'load',
        loop: true,
        layers: [{ id: 'characters', name, component: 'Characters', props }],
      },
    ],
  }
  const data = Buffer.from(JSON.stringify(document, null, 2) + '\n')
  if (data.length >= 64 * 1024 * 1024) throw Error('Stage project size exceeded')
  return {
    entry: {
      id: slug + '-tour',
      name,
      file: slug + '.stage.json',
      duration,
      shots: kiriShots.length,
      bytes: data.length,
      sha256: sha256(data),
    },
    data,
  }
}
export async function writeKiriTour(dir: URL, rows: CostaModelEntry[], light = false) {
  const { entry, data } = await kiriData(dir, rows, light)
  await writeFile(new URL(entry.file, dir), data)
  console.log(entry.name, entry.duration, 'ms', entry.bytes, 'B')
  return entry
}
