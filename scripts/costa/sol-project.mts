import { must, type Placement, type XYZ, type ModelEntry } from '../../sdk/shared/types.mjs'
import type { Placement as StageObject, Shot } from '../catalog-contract.mjs'
type StreetEntry = Pick<ModelEntry, 'id' | 'name' | 'model' | 'placement'>
import { driver } from './sol-driver.mjs'
import * as T from 'three'
import { readFile, writeFile } from 'node:fs/promises'
import { batch, serialize, sha256 } from './export.mjs'
import { solCars } from './sol-cars.mjs'
import { placements } from './sol-plan.mjs'
import { streetShots } from '../../src/sol-views.js'

const { source, url, license }: { source: string; url: string; license: string } = JSON.parse(
  await readFile(new URL('../../sdk/shared/stage-adapter.json', import.meta.url), 'utf8'),
)
const zero: XYZ = [0, 0, 0],
  unit: XYZ = [1, 1, 1]
const end = 11000,
  distance = 38.5
function motion(position: XYZ, rotation: XYZ, finish: XYZ, turn: XYZ) {
  return [
    { at: 0, position, rotation, scale: unit, interpolation: 'linear' },
    { at: end, position: finish, rotation: turn, scale: unit, interpolation: 'hold' },
  ]
}

// Stage animates object transforms. Split the wagon at its real axle pivots
// before GLB serialization so each wheel rolls in the chassis coordinate frame.
export async function wagon(
  objects: StageObject[],
  placement: Placement,
  row: Pick<ModelEntry, 'id' | 'name'>,
) {
  const src = new T.Group()
  must(
    solCars.find(([id]) => id === row.id),
    row.id,
  )[3](src)
  const body = batch(src)
  const bounds = new T.Box3().setFromObject(body, true)
  const pivot = bounds.getCenter(new T.Vector3())
  pivot.y = bounds.min.y
  body.position.copy(pivot).negate()
  const { position, rotation, scale } = placement
  const id = 'marea'
  objects.push({
    id,
    name: row.name,
    kind: 'group',
    position,
    rotation,
    scale,
    keys: motion(position, rotation, [position[0] + distance, position[1], position[2]], rotation),
  })
  const wheels = body.children.filter((part) => /^Wheel[FR][LR]$/.test(part.name))
  if (wheels.length !== 4) throw Error('Missing rolling assemblies')
  for (const wheel of wheels) {
    const axle = wheel.position.clone().sub(pivot).toArray()
    wheel.removeFromParent()
    wheel.position.set(0, 0, 0)
    const rotation: XYZ = [((distance / axle[1]) * 180) / Math.PI, 0, 0]
    objects.push({
      id: wheel.name,
      name: wheel.name,
      parent: id,
      kind: 'model',
      position: axle,
      keys: motion(axle, zero, axle, rotation),
      glb: (await serialize(wheel)).toString('base64'),
    })
  }
  const figure = new T.Group()
  driver(figure)
  objects.push({
    id: 'driver',
    name: 'Marea · driver',
    kind: 'model',
    parent: id,
    position: body.position.toArray(),
    glb: (await serialize(batch(figure))).toString('base64'),
  })
  objects.push({
    id: 'coachwork',
    name: 'Marea · body',
    kind: 'model',
    parent: id,
    position: zero,
    glb: (await serialize(body)).toString('base64'),
  })
}

export async function streetData(dir: URL, rows: readonly StreetEntry[]) {
  const objects: StageObject[] = [],
    shots: Shot[] = []
  let duration = 0
  for (const [, seconds, from, finish, to, fov, focus = to] of streetShots) {
    shots.push({ at: duration, from, to, fov, cut: duration > 0 })
    duration += seconds * 1000
    shots.push({ at: duration - 1, from: finish, to: focus, fov })
  }
  for (const [i, part] of placements(rows).entries()) {
    const { asset, ...transform } = part
    const row = must(
      rows.find((a) => a.id === asset),
      asset,
    )
    if (asset === 'costa-marea') await wagon(objects, part, row)
    else
      objects.push({
        id: 'sol-' + i,
        name: row.name,
        kind: 'model',
        ...transform,
        glb: (await readFile(new URL(row.model, dir))).toString('base64'),
      })
  }
  for (const [id, x, z, power] of [
    ['Pastry', -17.5, -14.37, 5.6],
    ['Bar', -14.41, -14.32, 4.6],
    ['Seating', -11.53, -11.35, 4.4],
    ['Entry', -15.25, -10.8, 3.1],
  ] as const) {
    objects.push({ id, name: id, kind: 'light', color: '#ffdeb1', position: [x, 2.801, z], intensity: power })
  }
  const props = {
    actors: [],
    objects,
    shots,
    lighting: { fill: 1.21, exposure: 1.07 },
    atmosphere: {
      sky: '#6b9cc0',
      horizon: '#ffead4',
      fogColor: '#e7dacd',
      sunColor: '#ffdeb6',
      sunPower: 2.65,
      fogNear: 29,
      fogFar: 64,
      floor: false,
    },
  }
  const name = 'Cruce del Sol'
  const project = {
    version: 1,
    name,
    width: 1920,
    height: 1080,
    background: '#b7d7ed',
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
  const data = Buffer.from(JSON.stringify(project, null, 2) + '\n')
  if (data.length >= 64 * 1024 * 1024) throw Error('Street project size exceeded')
  return {
    entry: {
      id: 'costa-sol-tour',
      name,
      file: 'costa-sol.stage.json',
      duration,
      shots: streetShots.length,
      bytes: data.length,
      sha256: sha256(data),
    },
    data,
  }
}
export async function writeStreetTour(dir: URL, rows: readonly StreetEntry[]) {
  const { entry, data } = await streetData(dir, rows)
  await writeFile(new URL(entry.file, dir), data)
  console.log(entry.name, entry.duration, 'ms', entry.bytes, 'B')
  return entry
}
