import type { Part as CostaPart } from '../../sdk/shared/types.mjs'
import { patioLandPlan } from './patio-land.mjs'
import { patioEastPlan } from './patio-east.mjs'
import { patioUpperPlan } from './patio-upper.mjs'

const lobby: CostaPart[] = [
  ...['podium', 'stair', 'lift', 'post', 'library'].map<CostaPart>((id) => ['patio-' + id, 0, 0, 0]),
  ['patio-portal', -8, 0, -2.12],
  ['patio-portal', 0, 0, -2.12],
  ['patio-bay', 8, 0, -2.12],
]
const flat: CostaPart[] = [
  ['nido-slider', 4, 0, -7, -90],
  ['nido-slider', 6.3, 0, -8.87],
  ['nido-slider', 10.11, 0, -8.87],
  ['nido-sash', 11.9, 0.85, -12.38, -90],
  ...(
    [
      ['fridge', -8.18],
      ['sink', -6.83],
      ['range', -5.33],
      ['oven', -4.355],
    ] as [string, number][]
  ).map<CostaPart>(([id, z]) => ['nido-' + id, 11.79, 0.004, z, -90]),
  ['dining', 9.216, 0.004, -4.151],
  ['nido-sofa', 4.191, 0.004, -4.48, 90],
  ['nido-tables', 6.473, 0.004, -4.366],
  ['nido-bed', 10.01, 0.004, -13.73],
  ['nido-wardrobe', 11.78, 0.004, -10.128, -90],
  ...[8.66, 11.36].map<CostaPart>((x) => ['nido-bedside', x, 0.004, -13.422]),
  ['nido-basin', 4.85, 0.006, -13.782],
  ['nido-toilet', 6.041, 0.006, -13.782],
  ['nido-shower', 7.201, 0.006, -13.782],
  ['nido-towel', 4.102, 0.006, -11.197, 90],
]
export const precincts: [string, CostaPart[]][] = [
  ['Plaza', patioLandPlan],
  ['Forma', patioEastPlan],
  ['Galerías', patioUpperPlan],
  ['Portal', lobby],
  ['Vivienda', flat],
  ['Avenida', [['marea', -18.15, -0.14, 19.87, 90]]],
]
export const patioPlan = precincts.flatMap(([, parts]) => parts)
