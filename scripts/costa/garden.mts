import type { Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type {
  Object3D as CostaObject3D,
  Material as CostaMaterial,
  ColorRepresentation as CostaColorRepresentation,
} from 'three'
import * as T from 'three'
import { finish, m, group, mesh, box, cyl, beam, seed } from './street-kit.mjs'

const leaf = (name: string, color: CostaColorRepresentation) =>
  finish(name, color, 0.76, 0, null, { side: T.DoubleSide })
const aloe = [leaf('Agave wax', 0x749687), leaf('Agave teal', 0x437765), leaf('Agave lime', 0xa5b778)]
const reed = [leaf('Blue fescue', 0x566d4c), leaf('Dune grass', 0x98a054), leaf('Straw', 0xceaf6c)]
const palm = [
  leaf('Shaded date leaf', 0x2f5333),
  leaf('Mature date leaf', 0x537334),
  leaf('Young date leaf', 0x86963b),
]
const trunk = finish('Palm bark', 0x80573a, 0.8, 0, 'walnut')
const bark = finish('Boot scars', 0xb6875d, 0.75, 0, 'oak')
const flower = finish('Coral flower', 0xe45a32, 0.65)
const { sin, cos } = Math
const vec = (angle: number, r: number, h: number) => new T.Vector3(cos(angle) * r, h, sin(angle) * r)

// Folded leaf blade swept down an arch, split along its midrib.
function blade(
  g: CostaObject3D,
  mat: CostaMaterial,
  base: import('three').Vector3,
  a: number,
  length: number,
  rise: number,
  bend: number,
  width: number,
  n = 4,
) {
  const pos: number[] = [],
    indices: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const p = vec(a, length * t, rise * t + bend * 4 * t * (1 - t)).add(base)
    const half = width * (1 - t) ** 0.65 * (0.45 + 1.12 * t)
    for (const side of [-1, 0, 1]) {
      const v = vec(a + Math.PI / 2, side * half, side ? half * 0.36 : 0).add(p)
      pos.push(...v.toArray())
    }
    if (!i) continue
    const k = 3 * i
    indices.push(k - 3, k - 2, k, k - 2, k - 1, k + 2)
    if (i < n) indices.push(k, k - 2, k + 1, k + 1, k - 2, k + 2)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g, mat, geo)
}
function agave(g: CostaObject3D, x: number, y: number, z: number, s = 1) {
  const base = new T.Vector3(x, y, z)
  for (let i = 0; i < 26; i++) {
    const t = i / 26
    blade(
      g,
      aloe[i % 3],
      base,
      i * 2.4,
      s * (0.57 - 0.52 * t),
      s * (0.1 + 0.65 * t),
      s * (1 - t) * 0.15,
      0.094 * s,
      5,
    )
  }
}
function rush(g: CostaObject3D, x: number, y: number, z: number, s: number, rng: () => number) {
  for (let i = 0; i < 39; i++) {
    const a = i * 2.4
    const base = vec(a, 0.085 * s * rng(), 0).add(new T.Vector3(x, y, z))
    const t = rng()
    blade(g, reed[i % 3], base, a, 0.29 * s * t, s * (0.16 + 0.33 * (1 - t)), 0.09 * s, 0.017 * s, 3)
  }
}
function bloom(g: CostaObject3D, x: number, y: number, z: number, s: number) {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4
    const tip = vec(a, 0.1 * s, (0.52 + 0.073 * i) * s).add(new T.Vector3(x, y, z))
    beam(g, reed[0], [x, y, z], tip.toArray(), 0.007 * s, 0.005 * s, 5)
    for (let j = 0; j < 3; j++)
      blade(g, flower, tip, a + 0.6 * j, 0.095 * s, 0.038 * s * (j + 1), 0.009 * s, 0.027 * s, 3)
  }
}
function planter(g: CostaObject3D) {
  const shell = group(g, 'Folded corten')
  box(shell, m.dark, 0, 0.061, 0, 2, 0.122, 0.545, 0.024)
  box(shell, m.rust, 0, 0.291, 0, 2.24, 0.453, 0.713, 0.023)
  box(shell, m.earth, 0, 0.52, 0, 2.149, 0.008, 0.62)
  for (const z of [-0.341, 0.341]) box(shell, m.rust, 0, 0.538, z, 2.24, 0.051, 0.034, 0.006)
  for (const x of [-1.103, 1.103]) box(shell, m.rust, x, 0.538, 0, 0.034, 0.051, 0.668, 0.006)
  const bed = group(g, 'Agave and dune grass', 0, 0.524, 0),
    rng = seed(460)
  for (const x of [-0.73, 0.04, 0.74]) agave(bed, x, 0, 0, x === 0.04 ? 0.97 : 0.73)
  for (let i = 0; i < 6; i++) rush(bed, (i - 2.5) * 0.366, 0, i % 2 ? 0.19 : -0.18, 0.81, rng)
  for (const x of [-0.51, 0.36]) bloom(bed, x, 0, 0.018, 1.14)
}
// A phyllotactic spiral lifts younger fronds above the hanging skirt.
function datePalm(g: CostaObject3D) {
  const rng = seed(115),
    stem = group(g, 'Arched trunk')
  const at = (t: number) => [0.26 * t * t, 0.01 + t * 4.37, 0.13 * sin(t * Math.PI)]
  for (let i = 0; i < 29; i++) {
    const a = i / 29,
      b = (i + 1) / 29
    const radius = 0.142 + 0.14 * (1 - a) ** 8 + 0.04 * a ** 4
    const start = at(a),
      end = at(b)
    end[1] += 0.014
    beam(stem, i % 3 ? trunk : bark, start, end, radius, radius + 0.015, 13)
  }
  cyl(stem, trunk, 0, 0.052, 0, 0.304, 0.104, 0.265, 14)
  for (let i = 0; i < 34; i++) {
    const angle = i * 2.4
    beam(
      stem,
      i % 4 ? trunk : bark,
      [0.26, 3.73 + 0.021 * i, 0],
      [0.26 + cos(angle) * 0.313, 3.91 + 0.02 * i, sin(angle) * 0.313],
      0.107,
      0.046,
      5,
    )
  }
  const crown = group(g, 'Feather crown', 0.26, 4.28, 0)
  for (let i = 0; i < 24; i++) {
    const t = i / 24,
      a = 2.4 * i + 0.23 * rng()
    const r = (1.45 + 1.02 * sin(t * Math.PI)) * (0.82 + 0.18 * rng()) * (1 - t ** 8)
    const mid = (u: number) => vec(a, r * u, (3.84 * t - 1.62) * u + (0.82 - 0.45 * t) * 4 * u * (1 - u))
    const points = Array.from({ length: 10 }, (_, k) => mid(k / 9))
    mesh(crown, reed[1], new T.TubeGeometry(new T.CatmullRomCurve3(points), 10, 0.018, 5, false))
    for (let j = 0; j < 19; j++)
      for (const side of [-1, 1]) {
        const u = 0.13 + (j + (side > 0 ? 0.45 : 0)) * 0.045
        const length = (0.33 + 0.32 * sin(u * Math.PI)) * (1 - u ** 4) * (0.75 + 0.25 * rng())
        const base = mid(u)
        const dy = mid(u + 0.02).y - base.y
        blade(
          crown,
          palm[Math.min(2, Math.floor(t * 1.6 + rng() * 1.5))],
          base,
          a + side * (0.62 + 0.32 * sin(u * Math.PI)),
          length,
          dy * length * 12 - (0.42 - 0.32 * t) * length,
          0.09 * length,
          0.054,
          3,
        )
      }
  }
}
function garden(g: CostaObject3D) {
  const paving = group(g, 'Entry path')
  box(paving, m.grout, 0, 0.088, 0, 20, 0.176, 18)
  box(paving, m.grass, 0, 0.186, 0, 20, 0.02, 18)
  for (let i = 0; i < 5; i++) {
    for (const d of [-1, 1])
      box(paving, m.sand, 0.66 + 0.729 * d, 0.217, 6.2 + i * 0.621, 1.44, 0.066, 0.601, 0.006)
  }
  const walls = group(g, 'Boundary and mailbox')
  box(walls, m.sand, 0, 0.86, -8.88, 20, 1.38, 0.24, 0.016)
  for (const d of [-1, 1]) {
    box(walls, m.sand, 9.88 * d, 0.831, -0.6, 0.24, 1.34, 16.45, 0.02)
    box(walls, m.edge, 9.88 * d, 1.505, -0.6, 0.24, 0.034, 16.45, 0.005)
    for (let i = -4; i <= 4; i++) box(walls, m.stone, 9.753 * d, 0.85, i * 1.7 - 0.5, 0.025, 1.26, 0.021)
  }
  box(walls, m.stone, 2.73, 0.76, 8.521, 1.04, 1.128, 0.359, 0.018)
  box(walls, m.dark, 2.73, 1.068, 8.706, 0.711, 0.127, 0.04, 0.01)
  box(walls, m.brass, 2.73, 1.093, 8.74, 0.61, 0.026, 0.033)
  // Number 17 in individual bronze strokes.
  box(walls, m.brass, 2.57, 0.686, 8.716, 0.037, 0.29, 0.035)
  box(walls, m.brass, 2.795, 0.816, 8.716, 0.185, 0.03, 0.035)
  box(walls, m.brass, 2.808, 0.677, 8.716, 0.034, 0.286, 0.035).rotation.z = -0.449
  for (let j = 0; j < 5; j++) {
    const x = 3.91 + j * 1.28
    box(walls, m.sand, x, 0.416, 8.52, 1.272, 0.45, 0.232, 0.009)
    for (let i = 0; i < 11; i++)
      box(walls, i % 4 ? m.wood : m.end, x + (i - 5) * 0.116, 0.947, 8.52, 0.081, 0.67, 0.119)
  }
  const planting = group(g, 'Xeric border'),
    rng = seed(824)
  for (const [x, w] of [
    [-5.62, 8.21],
    [6.13, 5.45],
  ] as const) {
    box(planting, m.earth, x, 0.208, 7.14, w, 0.026, 1.61, 0.009)
    for (const z of [6.33, 7.95]) box(planting, m.rust, x, 0.229, z, w, 0.074, 0.016)
    const count = Math.floor(w / 1.18)
    for (let i = 0; i < count; i++) {
      const cx = x + w * ((i + 0.5) / count - 0.5)
      agave(planting, cx, 0.22, 7.05, 0.88 + 0.56 * rng())
      for (const d of [-1, 1]) rush(planting, cx + 0.39 * d, 0.22, 7.62, 0.77 + 0.54 * rng(), rng)
      if (i % 2) bloom(planting, cx - 0.354, 0.22, 7.15, 1.11)
    }
  }
  for (const x of [-1.137, 2.41])
    for (const z of [6.29, 7.87]) {
      cyl(walls, m.dark, x, 0.416, z, 0.058, 0.44, 0.058)
      cyl(walls, m.diffuser, x, 0.672, z, 0.049, 0.072)
      cyl(walls, m.dark, x, 0.724, z, 0.069, 0.032)
    }
}
export const landscape: CostaDefinition[] = [
  ['costa-garden', 'Mirador garden', 'Landscape', garden],
  ['costa-palm', 'Date palm', 'Landscape', datePalm],
  ['costa-planter', 'Corten planter', 'Landscape', planter],
]
