import type { XYZ } from '../../sdk/shared/types.mjs'
import type { Part as CostaPart } from '../../sdk/shared/types.mjs'
import { kiriRoofPlan } from './kiri-roof.mjs'
import { kiriSpaPlan } from './kiri-spa.mjs'
import { kiriGardenPlan } from './kiri-garden.mjs'
const day: CostaPart[] = [
  ['dining', -4.91, 0, -2.27],
  ['kiri-cocoon', -4.91, 0, -2.27],
  ...(
    [
      ['fridge', -6.794],
      ['sink', -5.444],
      ['range', -3.944],
      ['oven', -2.969],
    ] as const
  ).map(([part, x]): CostaPart => ['nido-' + part, x, 0, -5.333]),
  ['nido-sofa', -4.618, 0, 5.061, 180],
  ['nido-tables', -4.58, 0, 2.796, 180],
  ['kiri-tokonoma', -7.334, 0, 1.82, 90],
]
const spa: CostaPart[] = [
  ['nido-shower', 3.935, 0, -5.335],
  ['nido-basin', 3.86, 0, -0.087, 180],
  ['nido-toilet', 5.13, 0, -0.088, 180],
  ...kiriSpaPlan,
]
const night: CostaPart[] = [
  ['nido-bed', 7.325, 0, 2.77, -90],
  ['nido-wardrobe', 4.401, 0, 0.09],
  ...[1.419, 4.121].map((z): CostaPart => ['nido-bedside', 7.01, 0, z, -90]),
]
const shell: CostaPart[] = [
  ['kiri-walls', 0, 0, 0],
  ['kiri-linings', 0, 0, 0],
  ['kiri-rooms', 0, 0, 0],
  ['kiri-glass', 0, 0, 0],
  ['kiri-moon', 0, 0, 2.082],
  ['kiri-rail', 0, 0, 5.42],
  ...[-1.5, 1.5].map((x): CostaPart => ['kiri-shoji', x, 0.005, 5.38]),
]
// One group per motion. The return stroke of each front screen is 955 mm.
// Label, assembled coordinates, initial offset, starting and settling times.
type Layer =
  | [name: string, parts: CostaPart[]]
  | [name: string, parts: CostaPart[], offset: XYZ, start: number, end: number]
export const layers: Layer[] = [
  ['Jardines', kiriGardenPlan],
  ['Pavimento', [['kiri-floor', 0, 0, 0]]],
  ['Sala y cocina', day],
  ['Baño', spa],
  ['Dormitorio', night],
  ['Cerramientos', shell, [0, 3.16, 0], 375, 2375],
  ['Cubierta y cadenas', kiriRoofPlan, [0, 7.08, 0], 1225, 4175],
  ...[-1, 1].map(
    (s): Layer => [
      s < 0 ? 'Hoja izquierda' : 'Hoja derecha',
      [['kiri-shoji', 1.455 * s, 0.005, 5.46]],
      [-0.955 * s, 0, 0],
      4700,
      6920,
    ],
  ),
]
export const kiriPlan = layers.flatMap(([, list]) => list)
