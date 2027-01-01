// SPDX-License-Identifier: MIT
import { readFile, writeFile } from 'node:fs/promises'
import { baySnapshot } from './snapshot.mjs'

// The editor uses its own fixed sun direction and GLB materials. Keep the
// adapter, models, edit handles, camera and transform tracks from the tour.
export function harborProject(data: Buffer, sky: Buffer) {
  const tour: {
    background: string
    scenes: {
      layers: {
        props: {
          objects: import('../../catalog-contract.mjs').Placement[]
          lighting: Record<string, number>
          atmosphere: { horizon: string; [k: string]: number | string | boolean }
        }
      }[]
    }[]
  } = JSON.parse(data.toString())
  const props = tour.scenes[0].layers[0].props
  const bay = props.objects.find((o) => o.id === 'costa-bay')
  if (!bay?.glb) throw Error('Missing Costa bay')
  bay.glb = baySnapshot(Buffer.from(bay.glb, 'base64'), sky).toString('base64')
  // The lighter street is an open-bottom tile. Continue it down to the
  // water with an editable quay and a dark, damp band at the waterline.
  for (const [id, name, y, height, color, overhang] of [
    ['quay', 'Malecón', -0.85, 1.7, '#b0967e', 0],
    ['tide', 'Línea de marea', -1.65, 0.55, '#544e43', 0.06],
  ] as const) {
    const position = [0, y, -6],
      scale = [60 + overhang, height, 30 + overhang]
    const key = (at: number, position: number[]) => ({
      at,
      position,
      rotation: [0, 0, 0],
      scale,
      interpolation: 'hold',
    })
    props.objects.push({
      id: 'costa-' + id,
      name,
      kind: 'box',
      position,
      scale,
      color,
      material: { roughness: overhang ? 0.38 : 0.82 },
      keys: [key(0, position), key(4000, [0, -320, 0])],
    })
  }
  props.lighting = { fill: 0.89, exposure: 1.16 }
  props.atmosphere = {
    sky: '#4387c1',
    horizon: '#ffdec2',
    fogColor: '#ecd6c4',
    sunColor: '#ffca93',
    sunPower: 4.3,
    fogNear: 16,
    fogFar: 180,
    floor: false,
  }
  tour.background = props.atmosphere.horizon
  return Buffer.from(JSON.stringify(tour, null, 2) + '\n')
}

export async function writeHarbor(dir: URL) {
  const source = await readFile(new URL('costa-tour.stage.json', dir))
  const sky = await readFile(new URL('morning.jpg', import.meta.url))
  await writeFile(new URL('costa-harbor.stage.json', dir), harborProject(source, sky))
}
