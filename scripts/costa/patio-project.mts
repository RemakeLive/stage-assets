import type { ModelEntry as CostaModelEntry } from '../../sdk/shared/types.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { sha256, generateAsset } from './export.mjs'
import { rehearsal } from './patio.mjs'
import { wagon } from './sol-project.mjs'
import { precincts } from './patio-plan.mjs'
import { placements } from './sol-plan.mjs'
import { patioShots } from '../../src/patio-views.js'
const { source, url, license } = JSON.parse(
  (await readFile(new URL('../../sdk/shared/stage-adapter.json', import.meta.url))).toString(),
)

export async function patioData(dir: URL, rows: CostaModelEntry[], compact = false) {
  const objects = [],
    shots = []
  let duration = 0,
    serial = 0
  for (const [, seconds, from, end, to, fov, focus = to] of patioShots) {
    shots.push({ at: duration, from, to, fov, cut: duration > 0 })
    duration += seconds * 1000
    shots.push({ at: duration - 1, from: end, to: focus, fov })
  }
  if (compact) {
    const name = 'Patio Sur · manzana'
    const { entry, glb } = await generateAsset([
      'patio-set',
      name,
      'Buildings',
      rehearsal,
      { height: 0 },
    ])
    objects.push({
      id: 'district',
      name,
      kind: 'model',
      position: entry.placement!,
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      glb: glb.toString('base64'),
    })
  }
  for (const [i, [label, parts]] of (
    [...precincts, ['Entorno', [['patio-edge', 0, 0, 0]]]] satisfies typeof precincts
  ).entries()) {
    if (compact && !['Avenida', 'Entorno'].includes(label)) continue
    const parent = 'zone-' + i
    if (label !== 'Avenida')
      objects.push({ kind: 'group', id: parent, name: label, position: [0, 0, 0] })
    for (const { asset, ...transform } of placements(rows, parts)) {
      const row = rows.find((a) => a.id === asset)!
      if (asset === 'costa-marea') {
        await wagon(objects, { asset, ...transform }, row)
        continue
      }
      const glb = (await readFile(new URL(row.model, dir))).toString('base64')
      objects.push({ id: 'patio-' + serial++, name: row.name, kind: 'model', parent, ...transform, glb })
    }
  }
  for (const [id, position, intensity] of [
    ['Portal', [0.041, 2.389, -5.026], 6.2],
    ['Sala', [6.217, 2.429, -4.345], 5.4],
    ['Cocina', [9.875, 2.36, -6.523], 5.37],
    ['Suite', [10.052, 2.393, -11.703], 4.57],
    ['Taller', [18.614, 2.781, 4.346], 6.1],
    ['Libros', [-8.074, 2.516, -8.752], 5.6],
  ])
    objects.push({ id: 'light-' + id, name: id, kind: 'light', color: '#ffddb4', position, intensity })
  const props = {
    actors: [],
    objects,
    shots,
    lighting: { fill: 1.18, exposure: 1.06 },
    atmosphere: {
      sky: '#79a9c1',
      horizon: '#ffead4',
      fogColor: '#dce1d9',
      sunColor: '#ffe0b5',
      sunPower: 2.62,
      fogNear: 33,
      fogFar: 73,
      floor: false,
    },
  }
  const name = compact ? 'Patio Sur · ensayo' : 'Patio Sur'
  const slug = compact ? 'costa-patio-lite' : 'costa-patio'
  const document = {
    version: 1,
    name,
    width: 1920,
    height: 1080,
    background: '#b6d3e5',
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
      shots: patioShots.length,
      bytes: data.length,
      sha256: sha256(data),
    },
    data,
  }
}
export async function writePatioTour(dir: URL, rows: CostaModelEntry[], compact = false) {
  const { entry, data } = await patioData(dir, rows, compact)
  await writeFile(new URL(entry.file, dir), data)
  console.log(entry.name, entry.duration, 'ms', entry.bytes, 'B')
  return entry
}
