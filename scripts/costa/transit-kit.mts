import type { Object3D as CostaObject3D, Material as CostaMaterial } from 'three'
// Shared finishes and swept sections for coastal street furniture.
import * as T from 'three'
import { finish, m, mesh } from './street-kit.mjs'

export const sides = [-1, 1]
export const { PI, sin, cos } = Math
export const series = (n: number, low = 0, high = 1) =>
  Array.from({ length: n + 1 }, (_, i) => low + (i * (high - low)) / n)
export const mat = {
  ...m,
  ocean: finish('Bay enamel', 0x14586a, 0.29, 0.23),
  orange: finish('Signal saffron', 0xe3762e, 0.33, 0.12),
  paper: finish('Warm white enamel', 0xf2ebd7, 0.46, 0.12),
  screen: finish('Deep display glass', 0x152a33, 0.12, 0.24),
  glass: finish('Sea glass', 0x458998, 0.125, 0.13, null, {
    transparent: true,
    opacity: 0.263,
    side: T.DoubleSide,
    depthWrite: false,
  }),
  light: finish('Cool light guide', 0x9febe4, 0.24, 0.11, null, { emissive: 0x76d9d9 }),
  rubber: finish('Rubber', 0x212427, 0.73, 0, 'rubber'),
}
export function tube(
  g: CostaObject3D,
  material: CostaMaterial,
  path: number[][],
  radius: number,
  steps = path.length * 2,
  facets = 8,
  closed = false,
) {
  const curve = new T.CatmullRomCurve3(
    path.map((p) => new T.Vector3(...p)),
    closed,
  )
  return mesh(g, material, new T.TubeGeometry(curve, steps, radius, facets, closed))
}
export function sheet<U, V>(
  g: CostaObject3D,
  material: CostaMaterial,
  us: U[],
  vs: V[],
  at: (u: U, v: V) => number[],
  reverse = false,
) {
  const xyz = [],
    indices: number[] = [],
    n = us.length
  for (const [j, v] of vs.entries())
    for (const [i, u] of us.entries()) {
      xyz.push(...at(u, v))
      if (!i || !j) continue
      const d = j * n + i,
        a = d - n - 1,
        b = a + 1,
        c = d - 1
      if (reverse) indices.push(a, c, b, b, c, d)
      else indices.push(a, b, c, b, d, c)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g, material, geo)
}
