import type { Part as CostaPart } from '../../sdk/shared/types.mjs'
// Nominal dimensions in metres. The room elevations are shared by the
// independent Stage structure, the camera tour and the material-batched GLB.
const id = (s: string) => 'nido-' + s
const joinery: CostaPart[] = [
  ['fridge', -4.77, 0, -4.071],
  ['sink', -3.42, 0, -4.071],
  ['range', -1.92, 0, -4.071],
  ['oven', -0.945, 0, -4.071],
]
const spa: CostaPart[] = [
  ['basin', 2.012, 0.006, -4.075],
  ['toilet', 3.282, 0.006, -4.075],
  ['shower', 4.697, 0.006, -4.075],
  ['towel', 5.5, 0.006, -2.112, -90],
]
const salon: CostaPart[] = [
  ['display', -5.491, 0, -1.105, 90],
  ['sofa', -5.455, 0, 1.804, 90],
  ['tables', -3.156, 0, 1.87],
  ['lamp', -5.279, 0, 3.438, 90],
  ['curtains', -2.6, 0, 4.047, 180],
]
const bedroom: CostaPart[] = [
  ['bed', 5.415, 0, 1.908, -90],
  ['wardrobe', 2.93, 0, -0.367],
  ['bedside', 5.041, 0, 0.563, -90],
  ['bedside', 5.041, 0, 3.257, -90],
  ['curtains', 3.15, 0, 4.047, 180],
]
const plan: CostaPart[] = [
  ['shell', 0, 0, 0],
  ['slider', 0.9, 0, -2.06, -90],
  ['slider', 0.9, 0, 1.59, -90],
  ['sash', 5.6, 1.19, -2.36, -90],
  ['veranda', -2.6, 0, 4.2],
  ['veranda', 3.15, 0, 4.2],
  ['screen', -5.597, -0.007, 5.147, 90],
  ['screen', 5.597, -0.007, 5.147, -90],
  ...Array.from({ length: 6 }, (_, i): CostaPart => ['rail', (i - 2.5) * 1.9, -0.007, 6.017]),
  ...joinery,
  ...spa,
  ...salon,
  ...bedroom,
]
const prefix = (rows: CostaPart[]) => rows.map(([model, ...rest]): CostaPart => [id(model), ...rest])
export const nidoKitchenPlan = prefix(joinery.map(([model, x, y]) => [model, x + 2.895, y, 0]))
export const nidoBathPlan = prefix(
  spa.map(([model, x, y, z, a]) => [model, x - 3.25, y - 0.006, z + 4.075, a]),
)
export const nidoPlan: CostaPart[] = [...prefix(plan), ['dining', -2.94, 0, -1.204]]
