import type { ModelEntry as CostaModelEntry } from '../../sdk/shared/types.mjs'
import { senda } from './trazo.mjs'
import { kiriPlan } from './kiri-plan.mjs'
import { patioPlan } from './patio-plan.mjs'
import { assembly } from './alto-plan.mjs'
import { nidoPlan, nidoBathPlan, nidoKitchenPlan } from './nido-plan.mjs'
import { placements, cafeParts } from './sol-plan.mjs'
import { writePrefab } from './prefab.mjs'
import { villaPlacements } from './villa.mjs'

function place(
  slug: string,
  x: number,
  y: number,
  z: number,
  yaw = 0,
  s = 1,
): import('../../sdk/shared/types.mjs').Placement {
  return { asset: 'costa-' + slug, position: [x, y, z], rotation: [0, yaw, 0], scale: [s, s, s] }
}
// The grade at the top of a street tile is shared with the forecourt and
// the last tread of the garden. The villa sits on the lower lawn.
export const paseo = [
  place('garden', 0, 0, -12),
  place('villa', 0, 0.196, -12),
  place('plaza', 20, 0, -12),
  place('ola', 20, 0.25, -10.44),
  place('plaza', -20, 0, -12),
  place('ola-cafe', -23.68, 0.25, -8.08),
  place('bruma', -13.81, 0.25, -8.65),
  ...[-24, -12, 0, 12, 24].map((x) => place(x === 12 ? 'crossing' : 'avenue', x, 0, 3)),
  place('vela', -23, 0.1, 4.81, 90),
  place('nacar', -4.6, 0.1, 1.24, -90),
  place('brasa', 20.4, 0.1, 4.81, 90),
  place('palm', -8.68, 0.196, -6.3, 35, 1.09),
  place('palm', 8.91, 0.196, -5.84, 148, 1.14),
  place('palm', -8.82, 0.196, -16.87, 228, 0.96),
  place('palm', -17.5, 0.25, -3.26, 12, 0.84),
  place('palm', 28.9, 0.25, -4.03, 54),
  place('palm', -29, 0.25, -4.7, 224),
  place('lamp', -12, 0.25, -0.48),
  place('lamp', 7.94, 0.25, -0.48),
  place('lamp', 25.2, 0.25, -0.48),
  place('bench', 15.13, 0.25, -2.42),
  place('bin', 16.61, 0.25, -2.42),
  place('bench', -12.21, 0.25, -2.81),
  place('planter', -16.01, 0.25, -2.66),
  place('planter', 18.55, 0.25, -3.55),
  place('planter', 24.25, 0.25, -3.55),
]
// One 20 × 18 m plaza behind two 12 m road tiles. The glazed shelter
// stands at the back of the footway with a clear path in front.
const parada = [
  place('plaza', 0, 0, -15),
  place('ola-furnished', 0, 0.25, -14.3),
  place('avenue', -6, 0, 0),
  place('crossing', 6, 0, 0),
  place('shelter', -3.65, 0.25, -5.15),
  place('cycle', 0.12, 0.25, -4.19),
  place('fig', -7.38, 0.25, -4.24),
  place('fig', 8.32, 0.25, -4.24, 90),
  place('bollard', -5.88, 0.25, -3.99),
  place('charge', -1.19, 0.25, -4.11),
  place('bench', 3.1, 0.25, -6.52),
  place('bin', 4.6, 0.25, -6.55),
  place('brasa', -0.95, 0.1, -1.76, -90),
  place('lamp', -9.66, 0.25, -3.58),
]
export function houseParts(rows: CostaModelEntry[]) {
  const room = (id: string) => {
    const { placement } = rows.find((row) => row.id === 'costa-lumbre-' + id)!
    return place('lumbre-' + id, ...placement!)
  }
  return [
    room('shell'),
    place('stair', 0, 0, 0),
    room('salon'),
    room('kitchen'),
    room('suite'),
    room('spa'),
  ]
}
export function propertyParts(rows: CostaModelEntry[]) {
  return [
    ...houseParts(rows),
    place('lumbre-court', ...rows.find((r) => r.id === 'costa-lumbre-court')!.placement!),
    place('avenue', -6, -0.43, 16),
    place('avenue', 6, -0.43, 16),
    place('nacar', -9.45, -0.33, 14.24, -90),
    place('palm', -8.22, -0.18, 5.58, 41, 1.13),
    place('palm', 8.4, -0.18, -4.26, 156, 1.07),
    place('fig', 7.72, -0.18, 7.95, 180, 1.09),
    place('lamp', 10.64, -0.18, 12.38),
    place('bay', 0, -1.46, 0),
  ]
}

export async function writeScenes(dir: URL, rows: CostaModelEntry[]) {
  const index = new Map(rows.map((a) => [a.id, a]))
  const scenes = []
  for (const [id, name, parts] of [
    ['costa-mirador', 'Casa Mirador · editable rooms', villaPlacements],
    ['costa-paseo', 'Paseo del Sol', paseo],
    ['costa-parada', 'Parada 07 · Ola', parada],
    ['costa-lumbre', 'Casa Lumbre · editable rooms', houseParts(rows)],
    ['costa-lumbre-lot', 'Casa Lumbre · street to garden', propertyParts(rows)],
    ['costa-miga-corner', 'MIGA · furnished café', placements(rows, cafeParts)],
    ['costa-sol', 'Cruce del Sol', placements(rows)],
    ['costa-nido-cook', 'Nido · kitchen wall', placements(rows, nidoKitchenPlan)],
    ['costa-nido-wash', 'Nido · washroom fixtures', placements(rows, nidoBathPlan)],
    ['costa-nido', 'Nido · furnished rooms', placements(rows, nidoPlan)],
    ['costa-alto', 'Alto · mountain villa', assembly(rows)],
    ['costa-alto-stack', 'Alto · exploded assembly', assembly(rows, true)],
    ['costa-patio', 'Patio Sur · mixed-use district', placements(rows, patioPlan)],
    ['costa-kiri', 'Kiri · garden house', placements(rows, kiriPlan)],
    [senda.id, senda.name, senda.placements(rows)],
  ] as const) {
    scenes.push(await writePrefab(dir, index, id, name, parts))
  }
  return scenes
}
