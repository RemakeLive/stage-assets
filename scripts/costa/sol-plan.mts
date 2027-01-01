// The café and civil works use a common survey frame. Imported GLBs are
// floor-centred. Rotate the individual survey offsets with each placement.
import type { Group } from 'three'
import { must, type Part, type ModelEntry, type XYZ, type Placement } from '../../sdk/shared/types.mjs'
export type SolDefinition = [id: string, name: string, category: string, build: (root: Group) => void]
export type SolPart = [...Part, scale?: number]
export const shop: XYZ = [-15.25, 0.254, -13.75]
export const cafeParts: SolPart[] = [
  ['miga', ...shop],
  ['miga-bakery', ...shop],
  ['mesa', -11.87, 0.25, -8.13],
  ['mesa', -18.59, 0.25, -8.13, 180],
]
export const solParts: SolPart[] = [
  ['cruce', 0, 0, 0],
  ['cruce-signals', 0, 0, 0],
  ['alameda', 0, 0, 0],
  ...cafeParts,
  ['portal', 11.94, 0.25, -14.17, 0, 0.97],
  ['portal', 19.99, 0.25, -14.17, 0, 0.97],
  ['portal', -11.95, 0.25, 14.11, 180, 0.97],
  ['portal', -19.99, 0.25, 14.11, 180, 0.97],
  ['shelter', -21.27, 0.25, -5.575],
  ['cycle', -17.81, 0.25, -5.93],
  ['savia', -12.11, 0.1, -2.174, -90],
  ['marea', -18.15, 0.1, 1.75, 90],
  ['palm', -6.954, 0.25, -10.141, 25, 0.669],
  ['palm', 7.202, 0.25, -7.464, 141, 0.86],
  ['palm', -7.212, 0.25, 7.421, 262, 0.865],
  ['palm', 16.81, 0.25, 17.54, 93, 1.14],
  ['fig', -22.77, 0.25, -7.752, 117, 0.616],
  ['fig', 10.08, 0.25, 8.04, 9],
  ['bench', 14.31, 0.25, 11.88, -90],
  ['bench', 10.89, 0.25, 14.97, 180],
  ['horizonte', 0, 0, 0],
]
export function placements(
  rows: readonly Pick<ModelEntry, 'id' | 'placement'>[],
  parts: readonly SolPart[] = solParts,
): Placement[] {
  return parts.map(([slug, x, y, z, yaw = 0, k = 1]) => {
    const asset = 'costa-' + slug
    const entry = must(
      rows.find((r) => r.id === asset),
      asset,
    )
    const [dx, dy, dz] = entry.placement ?? [0, 0, 0],
      angle = (yaw * Math.PI) / 180
    const c = k * Math.cos(angle),
      s = k * Math.sin(angle)
    const round = (v: number) => +v.toFixed(6)
    const position: XYZ = [round(x + c * dx + s * dz), round(y + k * dy), round(z - s * dx + c * dz)]
    return { asset, position, rotation: [0, yaw, 0], scale: [k, k, k] }
  })
}
