import type { ModelEntry as CostaModelEntry } from '../../sdk/shared/types.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { sha256 } from './export.mjs'
import { phases } from './alto-plan.mjs'
import { placements } from './sol-plan.mjs'
import { altoShots } from '../../src/alto-views.js'
const { source, url, license } = JSON.parse(
  (await readFile(new URL('../../sdk/shared/stage-adapter.json', import.meta.url))).toString(),
)

// A single model instance per placement. Animate the local datum of the
// assembly group so the objects remain directly editable in Stage.
export async function altoData(dir: URL, rows: CostaModelEntry[]) {
  const objects = [],
    shots = []
  let duration = 0,
    serial = 0
  for (const [, seconds, from, end, to, fov, focus = to] of altoShots) {
    shots.push({ at: duration, from, to, fov, cut: duration > 0 })
    duration += seconds * 1000
    shots.push({ at: duration - 1, from: end, to: focus, fov })
  }
  for (const [i, [label, lift, start, end, parts]] of phases.entries()) {
    const parent = 'phase-' + i
    const key = (at: number, y: number, interpolation: string) => ({
      at,
      position: [0, y, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      interpolation,
    })
    const frame: import('../catalog-contract.mjs').Placement = {
      kind: 'group',
      id: parent,
      name: '0' + (i + 1) + ' · ' + label,
      position: [0, 0, 0],
    }
    if (lift) frame.keys = [key(0, lift, 'hold'), key(start, lift, 'smooth'), key(end, 0, 'hold')]
    objects.push(frame)
    const list: import('../../sdk/shared/types.mjs').Part[] =
      i === 0 ? [...parts, ['alto-valley', 0, 0, 0]] : parts
    for (const { asset, ...transform } of placements(rows, list)) {
      const row = rows.find((a) => a.id === asset)!
      const glb = (await readFile(new URL(row.model, dir))).toString('base64')
      objects.push({ id: 'alto-' + serial++, name: row.name, kind: 'model', parent, ...transform, glb })
    }
  }
  for (const [id, position, intensity] of [
    ['Mesa', [-4.37, 1.928, -1.47], 4],
    ['Cocina', [-5.67, 2.347, -1.96], 4.4],
    ['Sala', [-2.81, 2.55, 1.78], 5.2],
    ['Hogar', [-0.4, 1.25, -2.739], 2.1],
    ['Suite', [4.057, 2.417, 1.75], 4.4],
    ['Baño', [3.944, 2.47, -2.042], 4.6],
  ])
    objects.push({ id: 'light-' + id, name: id, kind: 'light', color: '#ffdcb1', position, intensity })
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
      fogNear: 29,
      fogFar: 101,
      floor: false,
    },
  }
  const name = 'Alto'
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
      id: 'costa-alto-tour',
      name,
      file: 'costa-alto.stage.json',
      duration,
      shots: altoShots.length,
      bytes: data.length,
      sha256: sha256(data),
    },
    data,
  }
}
export async function writeAltoTour(dir: URL, rows: CostaModelEntry[]) {
  const { entry, data } = await altoData(dir, rows)
  await writeFile(new URL(entry.file, dir), data)
  console.log(entry.name, entry.duration, 'ms', entry.bytes, 'B')
  return entry
}
