import type { Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
// Distances are physical. Keep an open 32 m radius for architecture, then
// irregular shoals and a far headland so the horizon moves in parallax.
import * as T from 'three'
import { group, mesh, beam, box, finish, seed } from './street-kit.mjs'
const double = { side: T.DoubleSide }
const sea = finish('Turquoise bay', 0x418d99, 0.37, 0.03)
const hull = finish('Lacquered hull', 0x385058, 0.46, 0.18)
const cloth = finish('Mainsail', 0xfff2df, 0.74, 0, null, double)
const ochre = finish('Ochre jib', 0xd97946, 0.81, 0, null, double)
const light = finish('Foam', 0xc4dcda, 0.54)
const rock = finish('Sandstone', 0xba9365, 0.9, 0, 'stone', double)
const scrub = finish('Coastal scrub', 0x748151, 0.94, 0, 'grass', double)
const ridge = finish('Distant headland', 0x4f7174, 0.95, 0, null, double)

function sheet(g: CostaObject3D, mat: CostaMaterial, points: number[][]) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  geo.computeVertexNormals()
  mesh(g, mat, geo)
}
function skiff(g: CostaObject3D, x: number, z: number, yaw: number) {
  const boat = group(g, 'Sloop', x, 0.05, z, yaw)
  beam(boat, hull, [-1.93, 0.16, 0], [1.96, 0.16, 0], 0.26, 0.064, 7)
  box(boat, cloth, -0.43, 0.33, 0, 2.6, 0.16, 0.56)
  beam(boat, hull, [0, 0, 0], [0, 4.77, 0], 0.035, 0.017, 6)
  for (const sign of [-1, 1]) {
    const a = [0.07 * sign, 0.58, 0],
      b = [1.73 * sign, 0.63, 0.18]
    const c = [0.08 * sign, sign < 0 ? 4.71 : 3.83, 0],
      d = [0.6 * sign, 1.44, 0.38]
    sheet(boat, sign < 0 ? cloth : ochre, [a, b, d, b, c, d, c, a, d])
    beam(boat, hull, a, b, 0.017, 0.013, 5)
  }
}
function island(
  g: CostaObject3D,
  rng: () => number,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  far = false,
) {
  const points: number[][] = [],
    sides = 25
  for (let k = 0; k < sides; k++) {
    const a = (2 * Math.PI * k) / sides,
      b = 0.85 + 0.3 * rng()
    points.push([w * b * Math.cos(a), 0.7 + 0.35 * rng(), d * b * Math.sin(a)])
  }
  const rings = [
    [1, 0.001],
    [0.89, 0.108],
    [0.63, 0.51],
    [0.22, 0.88],
  ]
  const at = (i: number, n: number) => {
    if (n === rings.length) return [x + w * 0.12, h, z + d * 0.15]
    const [u, v, j] = points[i % sides],
      [r, t] = rings[n]
    return [x + u * r + w * 0.12 * t, 0.035 + v * h * t, z + j * r + d * 0.15 * t]
  }
  for (let n = 0; n < rings.length; n++) {
    const vertices: number[][] = []
    for (let i = 0; i < sides; i++) {
      vertices.push(at(i, n), at(i, n + 1), at(i + 1, n))
      if (n + 1 < rings.length) vertices.push(at(i + 1, n), at(i, n + 1), at(i + 1, n + 1))
    }
    sheet(g, far ? ridge : n === 0 ? rock : scrub, vertices)
  }
}
function build(root: CostaGroup) {
  const rng = seed(194)
  const g = group(root, 'Bahía')
  mesh(g, sea, new T.PlaneGeometry(180, 180).rotateX(-Math.PI / 2))
  const glitter = []
  for (let i = 0; i < 950; i++) {
    const t = rng() * Math.PI * 2,
      r = 14 + 40 * rng(),
      w = 0.18 + 0.79 * rng()
    const x = r * Math.cos(t),
      z = r * Math.sin(t)
    glitter.push([x - w, 0.024, z], [x, 0.024, z + 0.032 + rng() * 0.09], [x + w, 0.024, z])
  }
  sheet(g, light, glitter)
  for (let i = 0; i < 10; i++) {
    const t = (i * Math.PI) / 5 + 0.14
    island(
      g,
      rng,
      62 * Math.cos(t),
      62 * Math.sin(t),
      13 + 7 * rng(),
      11 + 8 * rng(),
      5 + 9 * rng(),
      true,
    )
  }
  for (const [x, z] of [
    [-32, -34],
    [-46, 6],
    [13, -41],
    [44, 12],
    [19, 39],
    [-17, 42],
  ] as const) {
    island(g, rng, x, z, 8, 6, 3.9)
    island(g, rng, x + 5, z - 3, 3, 2, 1.3)
  }
  skiff(g, -22, -9, 0.18)
  skiff(g, -14, -31, 1.26)
  skiff(g, 23, 19, 0.69)
  skiff(g, -31, 22, -1.02)
}
export const bay: CostaDefinition[] = [
  ['costa-bay', 'Bahía · islands and sailboats', 'Landscape', build],
]
