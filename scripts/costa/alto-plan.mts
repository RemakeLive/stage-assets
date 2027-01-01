import type { ModelEntry as CostaModelEntry, Part as CostaPart } from '../../sdk/shared/types.mjs'
import { placements } from './sol-plan.mjs'
const parts = (...ids: string[]) => ids.map<CostaPart>((s) => ['alto-' + s, 0, 0, 0])
const glazing: CostaPart[] = [
  ['alto-pivot', -3, 0, -3.9],
  ['nido-slider', 1.5, 0, -1.8, -90],
  ['nido-slider', 1.5, 0, 1.65, -90],
  ['nido-sash', 6.9, 1.15, -2, -90],
  ...[-4.95, -0.8, 4.2].map<CostaPart>((x) => ['nido-veranda', x, 0, 3.9]),
]
const furniture: CostaPart[] = [
  ['alto-hearth', -0.4, 0, -3.795],
  ['dining', -4.37, 0, -1.47],
  ...(
    [
      ['fridge', 0.42],
      ['sink', -0.93],
      ['range', -2.43],
      ['oven', -3.405],
    ] as [string, number][]
  ).map<CostaPart>(([name, z]) => ['nido-' + name, -6.791, 0, z, 90]),
  ['nido-sofa', -6.725, 0, 2.28, 90],
  ['nido-tables', -4.488, 0, 2.204],
  ['nido-bed', 6.61, 0, 1.7, -90],
  ['nido-wardrobe', 3.45, 0, -0.311],
  ['nido-bedside', 6.32, 0, 0.35, -90],
  ['nido-bedside', 6.32, 0, 3.05, -90],
  ['nido-curtains', 4.2, 0, 3.79, 180],
  ['nido-basin', 2.76, 0.006, -3.767],
  ['nido-toilet', 4.125, 0.006, -3.767],
  ['nido-shower', 5.665, 0.006, -3.767],
  ['nido-towel', 6.79, 0.006, -1.165, -90],
]
// Lift distances and settling intervals in metres and milliseconds.
// Cabinetry slides inside the frame before the enclosure caps the suite.
export const phases: [string, number, number, number, CostaPart[]][] = [
  ['Ladera', 0, 0, 0, parts('site', 'grove')],
  ['Cimientos', 1.35, 700, 1900, parts('retaining', 'piers')],
  ['Forjado', 3.85, 1850, 3170, parts('floor', 'deck', 'pool')],
  ['Pórticos', 5.82, 2790, 4620, parts('frame')],
  ['Equipamiento', 12.37, 3940, 6080, [...furniture, ...parts('grill', 'chaises')]],
  ['Cerramientos', 16.13, 5040, 7520, [...parts('walls', 'lights', 'pendants'), ...glazing]],
  ['Cubierta', 22.48, 6010, 9420, parts('roof', 'rain')],
]
export const altoPlan = phases.flatMap((p) => p[4])
export const assembly = (rows: CostaModelEntry[], exploded = false) =>
  phases.flatMap(([, dy, , , list]) =>
    placements(
      rows,
      list.map(([id, x, y, ...args]) => [id, x, exploded ? y + dy : y, ...args]),
    ),
  )
