import type { ModelEntry as CostaModelEntry } from '../../sdk/shared/types.mjs'
import { cuts, interval } from './harbor/camera.mjs'
import { readFile, writeFile } from 'node:fs/promises'
import { sha256 } from './export.mjs'

// Stage compares the component source byte-for-byte before allowing export.
// Use the same MIT adapter as its own document factory, with attribution.
const { source, url, license } = JSON.parse(
  (await readFile(new URL('../../sdk/shared/stage-adapter.json', import.meta.url))).toString(),
)

export async function tourData(dir: URL, rows: CostaModelEntry[]) {
  const shots = [],
    objects = [],
    duration = cuts.length * interval
  for (const [i, [, from, end, to, fov]] of cuts.entries()) {
    const at = i * interval
    shots.push({ at, from, to, fov, cut: i > 0 }, { at: at + interval - 1, from: end, to, fov })
  }
  // Keep the active set inside Stage's fixed sun frustum. Hold keys move
  // other sets beyond the 200 m camera far plane, without a cross-fade.
  for (const id of new Set(cuts.map((c) => c[0]))) {
    const row = rows.find((a) => a.id === id)!
    const glb = (await readFile(new URL(row.model, dir))).toString('base64')
    const keys = []
    for (const [i, [current]] of cuts.entries()) {
      const active = current === id
      if (i && active === (cuts[i - 1][0] === id)) continue
      keys.push({
        at: i * interval,
        position: active ? (row.lod?.position ?? [0, 0, 0]) : [0, -320, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        interpolation: 'hold',
      })
    }
    objects.push({ id, name: row.name, kind: 'model', glb, position: keys[0].position, keys })
  }
  // The bay is always present, with a larger drop from the penthouse.
  for (const [id, poses] of [
    [
      'costa-bay',
      [
        [0, [0, -1.75, 0]],
        [12000, [0, -8.5, 0]],
      ],
    ],
    [
      'costa-garden',
      [
        [0, [0, -320, 0]],
        [4000, [0, -0.196, 0]],
        [12000, [0, -320, 0]],
      ],
    ],
    [
      'costa-fig',
      [
        [0, [0, -320, 0]],
        [4000, [-8.79, 0, -2.36]],
        [12000, [0, -320, 0]],
      ],
    ],
  ] as const) {
    const row = rows.find((a) => a.id === id)!
    const glb = (await readFile(new URL(row.model, dir))).toString('base64')
    const keys = poses.map(([at, position]) => ({
      at,
      position,
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      interpolation: 'hold',
    }))
    objects.push({ id, name: row.name, kind: 'model', glb, position: keys[0].position, keys })
  }
  const name = 'Costa · Del paseo al ático'
  const props = {
    actors: [],
    objects,
    shots,
    lighting: { fill: 1.23, exposure: 1.08 },
    atmosphere: {
      sky: '#89bdda',
      horizon: '#fff1df',
      fogColor: '#d7e4e4',
      sunColor: '#ffe5ca',
      sunPower: 2.55,
      fogNear: 38,
      fogFar: 100,
      floor: false,
    },
  }
  const project = {
    version: 1,
    name,
    width: 1920,
    height: 1080,
    background: '#cfe0ea',
    components: { Characters: { source } },
    credits: { characters: { url, license } },
    scenes: [
      {
        id: 'main',
        duration,
        start: 'load',
        loop: true,
        layers: [{ id: 'characters', name: 'Costa', component: 'Characters', props }],
      },
    ],
  }
  const data = Buffer.from(JSON.stringify(project, null, 2) + '\n')
  if (data.length >= 64 * 1024 * 1024) throw Error('Stage project size exceeded')
  return {
    data,
    entry: {
      id: 'costa-tour',
      name,
      file: 'costa-tour.stage.json',
      duration,
      shots: cuts.length,
      bytes: data.length,
      sha256: sha256(data),
    },
  }
}
export async function writeTour(dir: URL, rows: CostaModelEntry[]) {
  const { entry, data } = await tourData(dir, rows)
  await writeFile(new URL(entry.file, dir), data)
  console.log(entry.name, entry.duration, 'ms', entry.bytes, 'B')
  return entry
}
