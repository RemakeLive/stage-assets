import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
// Botanical silhouettes at three scales. Separate sequences for each
// plant keep their location and orientation stable between quality levels.
import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { group, mesh, finish, seed } from './street-kit.mjs'

const { sin, cos, PI } = Math
const two = { side: T.DoubleSide }
const bark = finish('Palm leaf scars', 0x987753, 0.83, 0, 'oak')
const trunk = finish('Palm trunk', 0x725b45, 0.89, 0, 'walnut')
const shoot = finish('Crownshaft', 0x728142, 0.71)
const lush = [0x2b5131, 0x3d6330, 0x547930, 0x769142, 0x91a043, 0xc0af51].map((c, i) =>
  finish('Palm pinnules ' + i, c, 0.64, 0, null, two),
)
const fruit = [0xcd4825, 0xea772c, 0xffb02b].map((c, i) =>
  finish('Heliconia bract ' + i, c, 0.51, 0, null, two),
)

// Indexing in the exporter welds shared positions, UVs and normals within
// each material. Keep the folded keel of each blade sharply articulated.
function painter(parent: CostaObject3D) {
  const sets = new Map()
  function tri(mat: CostaMaterial, a: number[], b: number[], c: number[]) {
    if (!sets.has(mat)) sets.set(mat, [])
    sets.get(mat).push(...a, ...b, ...c)
  }
  function quad(mat: CostaMaterial, a: number[], b: number[], c: number[], d: number[]) {
    tri(mat, a, b, c)
    tri(mat, a, c, d)
  }
  function flush() {
    for (const [mat, p] of sets) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      const welded = mergeVertices(geo, 1e-6)
      welded.computeVertexNormals()
      mesh(parent, mat, welded)
    }
  }
  return { tri, quad, flush }
}

function tuft(x: number, y: number, z: number, a: number) {
  const sx = cos(a),
    sz = sin(a)
  return (r: number, h: number, w = 0): [number, number, number] => [
    x + r * sx - w * sz,
    y + h,
    z + r * sz + w * sx,
  ]
}

// Curved column, collar scars, green neck. The bases of the pinnae
// are continuous with the rachis and the tips sweep down and forward.
function palm(
  paint: ReturnType<typeof painter>,
  ground: (x: number, z: number) => number,
  lite: CostaDetail | undefined,
  x: number,
  z: number,
  h: number,
  yaw: number,
  r: number,
) {
  const { tri, quad } = paint
  const rng = seed(Math.round(z * 610 + x * 37))
  const p = tuft(x, ground(x, z) - 0.2, z, yaw),
    n = lite ? 6 : 10
  const point = (f: number, s: number, i: number) => {
    const a = (i * 2 * PI) / n
    const [u, v, w] = p(r * (1 - cos((PI / 2) * f)), f * h)
    return [u + s * cos(a), v, w + s * sin(a)]
  }
  let foot = 0,
    width = 0.29
  function ring(t: number, s: number, mat: CostaMaterial) {
    for (let i = 0; i < n; i++)
      quad(mat, point(foot, width, i), point(t, s, i), point(t, s, i + 1), point(foot, width, i + 1))
    foot = t
    width = s
  }
  ring(0.092, 0.176, trunk)
  const nodes = lite ? 3 : 15
  for (let i = 1; i <= nodes; i++) {
    const f = 0.092 + (i * 0.785) / nodes,
      d = 0.165 - f * 0.045
    if (!lite) ring(f - 0.007, d + 0.017, trunk)
    ring(f, d, lite ? trunk : bark)
  }
  ring(0.933, 0.171, shoot)
  ring(1, 0.093, shoot)
  for (let i = 0; i < n; i++) tri(shoot, p(r, h), point(1, 0.093, i + 1), point(1, 0.093, i))
  const phase = rng() * PI
  for (let j = 0; j < 15; j++) {
    const a = j * 2.39996 + phase,
      t = j / 14
    const length = (2.74 + 0.43 * rng()) * (1 - 0.52 * t ** 3 - 0.26 * (1 - t) ** 5)
    const rise = length * (0.68 + t * 0.76),
      drop = length * (1.41 - 1.21 * t)
    const tone = Math.floor(t * 2 + rng() * 2)
    const f = 1 - (0.45 * (1 - t)) / h
    const u = tuft(...p(r * (1 - cos((PI / 2) * f)), f * h), a)
    const frond = (f: number, w = 0, sag = 0) =>
      u(f * length, f * (rise - f * drop) - sag, w + 0.142 * f * f)
    const bends = lite ? 8 : 12
    for (let i = 0; i < bends; i++) {
      const k = i / bends,
        next = (i + 1) / bends,
        thick = 0.049 * (1 - k * 0.89)
      const hue = lite ? tone + 1 : Math.min(5, tone + ((i + j) % 3))
      if (!lite || i === 0)
        quad(
          lush[tone],
          frond(k, thick),
          frond(k, -thick),
          frond(next, -thick * 0.76),
          frond(next, thick * 0.76),
        )
      for (const side of [-1, 1]) {
        const span = length * (0.07 + 0.118 * sin(PI * k)) * (0.8 + (0.28 * ((7 * i + j) % 5)) / 4)
        const d = (1 - k * 0.31) * span
        const start = frond(k, lite ? 0 : side * thick * 0.82)
        const end = frond(next, lite ? 0 : side * thick * 0.61)
        const tip = frond(k + 0.157 + 0.48 / bends, side * d, d * 0.68)
        if (lite) tri(lush[hue], start, end, tip)
        else {
          const shoulder = frond(k + 0.087, side * 0.76 * d, d * 0.205)
          const upper = frond(k + 0.081 + 0.94 / bends, side * 0.84 * d, d * 0.258)
          quad(lush[hue], start, shoulder, upper, end)
          tri(lush[hue], shoulder, tip, upper)
        }
      }
    }
  }
}

function heliconia(
  paint: ReturnType<typeof painter>,
  lite: CostaDetail | undefined,
  x: number,
  y: number,
  z: number,
  h: number,
  phase: number,
  blooms: boolean,
) {
  const { tri, quad } = paint
  const centre = tuft(x, y - 0.052, z, phase)
  const blades = lite ? 7 : 11
  for (let j = 0; j < blades; j++) {
    const t = j / blades,
      a = phase + j * 2.4
    const u = tuft(x, y - 0.052, z, a)
    const r = h * (0.87 - 0.65 * t),
      rise = h * (0.58 + 0.64 * t),
      w = h * (0.091 + 0.052 * sin(j * 4))
    const hue = 1 + (j % 3)
    const blade = (k: number, side = 0, droop = 0) =>
      u(r * k, rise * (k + 0.48 * sin(PI * k)) - droop, side * w)
    if (lite) {
      const m = blade(0.44, 0.65),
        n = blade(0.44, -0.65)
      const b = blade(0.73, 0.93),
        c = blade(0.73, -0.93)
      tri(lush[hue], blade(0), m, n)
      quad(lush[hue], m, b, c, n)
      tri(lush[hue], b, blade(1), c)
    } else {
      for (const s of [-1, 1]) {
        const mat = lush[hue + (s === 1 ? 1 : 0)]
        const knee = blade(0.36, 0.12 * s, 0.008)
        tri(mat, blade(0), knee, blade(0.36))
        const edge = blade(0.57, s, 0.024)
        const tip = blade(0.82, 0.85 * s, 0.041)
        quad(mat, blade(0.36), knee, edge, blade(0.57))
        quad(mat, blade(0.57), edge, tip, blade(0.82))
        tri(mat, blade(0.82), tip, blade(1))
      }
    }
  }
  if (!blooms) return
  const axis = (t: number) => centre(0.178 * h * t, t * h)
  const n = lite ? 3 : 6
  const offset = (t: number) => centre(0.178 * h * t, t * h, 0.018)
  quad(lush[2], axis(0), offset(0), offset(1.29), axis(1.29))
  for (let i = 0; i < n; i++) {
    const t = 0.8 + (0.478 * i) / n,
      side = i % 2 ? 1 : -1,
      span = (0.19 - (0.085 * i) / n) * side
    const p = axis(t),
      flank = centre((0.178 * t + span * 0.59) * h, (t + 0.051) * h, 0.054 * h)
    const tip = centre((0.178 * t + span) * h, (t + 0.138) * h, 0.016 * h)
    const lip = axis(t + 0.083)
    tri(fruit[i % 2], p, flank, lip)
    tri(fruit[2], flank, tip, lip)
    if (!lite) {
      const back = centre((0.178 * t + span * 0.5) * h, (t + 0.056) * h, -0.048 * h)
      tri(fruit[1], p, lip, back)
      tri(fruit[0], back, lip, tip)
      quad(fruit[0], back, tip, flank, p)
    }
  }
}

function fern(
  paint: ReturnType<typeof painter>,
  lite: CostaDetail | undefined,
  x: number,
  y: number,
  z: number,
  h: number,
  phase: number,
) {
  const { quad, tri } = paint
  for (let j = 0; j < (lite ? 5 : 6); j++) {
    const a = phase + j * 2.4,
      u = tuft(x, y - 0.062, z, a)
    const tone = j % 3,
      run = h * (1 - (0.63 * j) / 8)
    const leaf = (t: number, w = 0, dy = 0) =>
      u(run * t, h * (t * (2.35 - 1.96 * t + j * 0.079) + dy), w * h)
    if (lite) {
      const a = leaf(0.34, -0.103),
        b = leaf(0.34, 0.103),
        c = leaf(0.71, -0.122),
        d = leaf(0.71, 0.122)
      tri(lush[tone + 1], leaf(0), a, b)
      quad(lush[tone + 2], a, c, d, b)
      tri(lush[tone + 1], c, leaf(1), d)
      continue
    }
    for (let k = 0; k < 5; k++) {
      const t = 0.2 * k,
        w = 0.055 + 0.108 * sin(PI * t)
      quad(lush[tone], leaf(t, -0.017), leaf(t + 0.2, -0.014), leaf(t + 0.2, 0.014), leaf(t, 0.017))
      for (const s of [-1, 1]) {
        const edge = leaf(t + 0.142, s * w, -0.055)
        const tip = leaf(t + 0.264, s * w * 0.92, -0.076)
        quad(lush[tone + (s === 1 ? 2 : 1)], leaf(t), edge, tip, leaf(t + 0.154))
      }
    }
  }
}

export function grove(
  root: CostaGroup,
  lite: CostaDetail | undefined,
  ground: (x: number, z: number) => number,
) {
  const canopy = painter(group(root, 'Royal palms'))
  for (const args of [
    [-13, -4, 8.8, 2.5, 1.36],
    [-10.9, -6.2, 6.58, 0.51, 0.82],
    [11.5, -5.3, 7.51, -0.37, 1.41],
    [12.1, 2.61, 8.07, 1.32, 1.03],
    [-12.36, 6.7, 7.4, 2.73, 1.09],
    [6.35, -12.74, 5.95, 1.1, 1.03],
  ] as [number, number, number, number, number][])
    palm(canopy, ground, lite, ...args)
  canopy.flush()
  const plants = painter(group(root, 'Heliconias and tree ferns'))
  const rng = seed(82577)
  function bed(x: number, z: number, h: number, n: number) {
    const phase = rng() * 6.28
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + phase,
        r = i === 0 ? 0 : h * (0.58 + rng() * 0.83)
      let u = x + r * cos(a),
        v = z + r * sin(a)
      if (z > 11.5) v = Math.max(v, 11.59 + 1.06 * h)
      if (z > -7 && z < -5) v = Math.max(v, -7.5 + 1.13 * h)
      if (z < -8) u = x > 0 ? Math.max(u, 0.06 + 1.07 * h) : Math.min(u, -5.96 - 1.07 * h)
      const args = [plants, lite, u, ground(u, v), v, h * (0.69 + rng() * 0.31), a] as const
      if (i < 2) heliconia(...args, i === 0 || h > 1)
      else fern(...args)
    }
  }
  for (const [x, z, h] of [
    [-11, -6, 1.48],
    [10.8, -4, 1.36],
    [12.6, 2.85, 1.62],
    [-11.98, 5.58, 1.42],
    [11.7, 8, 1.1],
    [-11, 9.9, 1.55],
    [-6.9, 12, 1.35],
    [3.5, 13, 1.18],
    [-2.4, 12.44, 1.06],
    [9.2, 12.6, 1.48],
    [2.4, -7.76, 1.14],
    [7, -10.9, 1.64],
    [0.09, -6.33, 0.66],
    [-5.53, -6.3, 0.68],
    [0.7, -10, 1.01],
    [-6.75, -11, 1.18],
    [8.95, -2.95, 0.96],
    [-9.1, -2, 1.1],
  ])
    bed(x, z, h, 5)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = -3 + 1.708 * s,
        z = -7.31 - i * 1.103
      fern(plants, lite, x, ground(x, z), z, 0.386 + rng() * 0.114, rng() * 6.28)
    }
  }
  // Cascades of strap leaves soften the cap at the terrace edge.
  for (let i = 0; i < 25; i++) {
    const x = -9.76 + 0.812 * i,
      z = 10.186 + 0.101 * sin(1.7 * i)
    const h = 0.43 + 0.51 * rng(),
      phase = rng() * PI
    for (let j = 0; j < (lite ? 7 : 16); j++) {
      const u = tuft(x, ground(x, z) - 0.052, z, phase + 2.4 * j)
      const f = j / 16,
        w = 0.046 * h + 0.008,
        reach = h * (0.9 - 0.68 * f)
      const shoulder = 0.43 * h * (1 + f)
      const a = u(0, 0, -w),
        b = u(0, 0, w),
        c = u(0.51 * reach, shoulder, w * 0.7),
        d = u(0.51 * reach, shoulder, -w * 0.7)
      const tip = u(reach, h * (0.33 + 0.67 * f)),
        mat = lush[1 + ((j + i) % 4)]
      if (lite) plants.quad(mat, a, b, c, tip)
      else {
        plants.quad(mat, a, b, c, d)
        plants.tri(mat, c, tip, d)
      }
    }
  }
  plants.flush()
}
