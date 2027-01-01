// CC0 pond fish. The model faces +Z. Length units here are fractions of
// total length, with the snout at +.5. Each fish uses a single PBR draw.
import * as T from 'three'
import type { XYZ } from '../../sdk/shared/types.mjs'

const tau = Math.PI * 2
type Point = number[] | T.TypedArray
type Edge = (t: number) => number[]
const breeds: Record<string, [name: string, length: number, base: number, accent: number, fin: number]> = {
  koi: ['Kohaku koi', 0.59, 0xfff4dd, 0xe73813, 0xf6dbb5],
  carp: ['Common carp', 0.52, 0xc78b44, 0x67503a, 0xda964b],
  goldfish: ['Fantail goldfish', 0.295, 0xff8512, 0xe8430a, 0xffbc49],
}
const noise = (a: number, b: number) => ((a * 149 + b * 53 + 143) % 23) / 23
function pigment(id: string, x: number, y: number, z: number, i: number, j: number) {
  const [, , p, q] = breeds[id]
  const n = noise(i, j),
    h = y + 0.024 * n
  if (id === 'carp') return h > 0.035 + 0.012 * Math.cos(z * 22) ? q : h < -0.05 ? 0xffdfa4 : p
  if (id === 'goldfish') return h < -0.057 || (z > 0.41 && y < 0.02) ? 0xfff4cc : h > 0.051 ? q : p
  const red = Math.min(
    ...[
      [0.35, 0.075, 0.015],
      [0.13, 0.096, -0.04],
      [-0.056, 0.084, 0.038],
      [-0.226, 0.046, 0],
    ].map(([a, r, b]) => ((z - a) / r) ** 2 + ((x - b) / 0.103) ** 2),
  )
  return red < 1 + n * 0.39 && h > -0.004 - 0.035 * Math.sin(22 * z) ? q : p
}

function model(id: string, voxel = false) {
  const gold = id === 'goldfish',
    carp = id === 'carp'
  const [, len, , accent, fin] = breeds[id]
  const positions: number[] = [],
    colors: number[] = []
  function face(a: Point, b: Point, c: Point, color: number, k = 1) {
    const tint = new T.Color(color).multiplyScalar(k)
    for (const p of [a, b, c]) {
      positions.push(...p.map((v) => v * len))
      colors.push(...tint.toArray().map((c) => Math.min(255, Math.round(c * 255))))
    }
  }
  function quad(a: number[], b: number[], c: number[], d: number[], col: number, k: number) {
    face(a, b, d, col, k)
    face(b, c, d, col, k)
  }
  // Profile through the caudal peduncle, shoulder, cheeks and muzzle.
  const sections = gold
    ? [
        [-0.19, 0.025, 0.043, 0],
        [-0.105, 0.067, 0.085, 0],
        [0, 0.113, 0.14, 0],
        [0.125, 0.143, 0.181, 0.01],
        [0.23, 0.144, 0.176, 0.014],
        [0.32, 0.131, 0.146, 0],
        [0.414, 0.099, 0.098, 0],
        [0.465, 0.064, 0.054, -0.01],
        [0.5, 0.019, 0.015, -0.025],
      ]
    : [
        [-0.31, 0.018, 0.028, 0],
        [-0.24, 0.027, 0.037, 0],
        [-0.155, 0.046, 0.061, 0.004],
        [-0.04, 0.066, 0.084, 0.008],
        [0.105, 0.083, 0.102, 0.01],
        [0.21, 0.084, 0.102, 0.01],
        [0.29, 0.075, 0.086, 0],
        [0.38, 0.062, 0.068, 0],
        [0.46, 0.043, 0.039, -0.012],
        [0.5, 0.017, 0.013, -0.022],
      ]
  function profile(z: number) {
    const i = Math.max(
      1,
      sections.findIndex((p) => p[0] >= z),
    )
    const a = sections[i - 1],
      b = sections[i]
    return b.map((v, j) => T.MathUtils.lerp(a[j], v, (z - a[0]) / (b[0] - a[0])))
  }
  const start = sections[0][0]
  if (voxel) {
    const grid = gold ? 24 : 32,
      s = 1 / grid,
      cells = new Map<string, [number, number, number, number]>()
    function put(x: number, y: number, z: number, c: number) {
      cells.set([x, y, z].join(), [x, y, z, c])
    }
    for (let iz = -grid / 2; iz < grid / 2; iz++) {
      const z = (iz + 0.5) * s
      if (z < start) {
        const t = (start - z) / (start + 0.5)
        for (let j = -6; j <= 6; j++) {
          if (Math.abs(j) > 1 + t * (gold ? 5 : 3) || t > 0.71 + (0.3 * Math.abs(j)) / 4) continue
          for (const side of [-1, 1]) put(gold ? side * Math.round(t * 2) : 0, j, iz, j % 3 ? fin : accent)
        }
        continue
      }
      const [, w, h, y0] = profile(z)
      for (let i = -4; i <= 4; i++)
        for (let j = -5; j <= 5; j++) {
          const x = i * s,
            y = j * s
          if ((x / w) ** 2 + ((y - y0) / h) ** 2 > 1.07) continue
          put(i, j, iz, pigment(id, x, y, z, i + 6, iz + 16))
        }
      if (z > -0.12 && z < 0.18)
        for (let j = 0; j < (gold ? 3 : 2); j++) put(0, Math.round((h + y0) / s) + j, iz, j ? fin : accent)
      for (const sign of [-1, 1]) {
        if (z > 0.055 && z < 0.22) {
          const k = Math.round((0.22 - z) * grid * 0.55)
          for (let x = 2; x <= k + 2; x++) put(sign * x, -1 - Math.round(k / 2), iz, fin)
        }
        if (iz === Math.floor(grid * 0.38)) put(sign * (gold ? 3 : 2), 1, iz, 0x181729)
      }
    }
    for (const [x, y, z, col] of cells.values())
      for (let a = 0; a < 3; a++)
        for (const d of [-1, 1]) {
          const v = [x, y, z]
          v[a] += d
          if (cells.has(v.join())) continue
          const point = (b: number, c: number) => {
            const u = [x, y, z + 0.5]
            u[a] += 0.5 * d
            u[(a + 1) % 3] += 0.5 * b * d
            u[(a + 2) % 3] += 0.5 * c
            return u.map((n) => n * s)
          }
          quad(
            point(-1, -1),
            point(1, -1),
            point(1, 1),
            point(-1, 1),
            col,
            0.88 + 0.18 * noise(z + 17, x + y + 12),
          )
        }
  } else {
    const count = gold ? 17 : 24
    let prev: number[][] | undefined
    for (let i = 0; i <= count; i++) {
      const z = start + ((0.5 - start) * i) / count,
        [, w, h, y0] = profile(z)
      const ring = Array.from({ length: 16 }, (_, j) => [
        w * Math.cos((j * tau) / 16),
        y0 + h * Math.sin((j * tau) / 16),
        z,
      ])
      for (let j = 0; j < 16; j++) {
        const k = (j + 1) % 16,
          a = ring[j],
          b = ring[k]
        if (prev) {
          const x = (a[0] + b[0]) * 0.5,
            y = (a[1] + b[1]) * 0.5
          quad(
            prev[j],
            prev[k],
            b,
            a,
            pigment(id, x, y, z - 0.015, i, j),
            0.89 + noise(i, j) * (carp ? 0.34 : 0.17),
          )
        }
        if (i === 0 || i === count) face(i ? a : b, i ? b : a, [0, y0, z], i ? 0xde814d : fin)
      }
      prev = ring
    }
    // Pleated membranes with lighter edges and split, swept tail lobes.
    function fan(base: Edge, end: Edge, n = 12) {
      const row = (i: number) => {
        const t = i / n,
          a = base(t),
          b = end(t),
          m = a.map((v, j) => T.MathUtils.lerp(v, b[j], 0.78))
        m[0] += 0.004 * (i % 2)
        return [a, m, b]
      }
      for (let i = 0; i < n; i++) {
        const [a, b, c] = row(i),
          [d, e, f] = row(i + 1)
        quad(a, d, e, b, i % 3 ? fin : accent, 0.94)
        quad(b, e, f, c, fin, 1.14)
      }
    }
    for (const side of gold ? [-1, 1] : [0])
      fan(
        (t) => [0, 0.054 * (t - 0.5), start + 0.018],
        (t) => {
          const u = 2 * t - 1
          return [
            side * (0.106 - 0.048 * u * u),
            u * (gold ? 0.186 : 0.121),
            -0.5 + (gold ? 0.105 : 0.066) * (1 - Math.abs(u)) + 0.013 * Math.sin(u * Math.PI),
          ]
        },
      )
    fan(
      (t) => [0, profile(0.17 - 0.29 * t)[2] * 0.9, 0.17 - 0.29 * t],
      (t) => [
        0.009 * Math.sin(t * 5),
        (gold ? 0.197 : 0.123) + 0.059 * Math.sin(Math.PI * (0.23 + t * 0.94)),
        0.12 - 0.31 * t,
      ],
    )
    function bead(p: T.Vector3Tuple, scale: T.Vector3Tuple, color: number) {
      const g = new T.SphereGeometry(1, 9, 6).toNonIndexed()
      g.scale(...scale)
      g.translate(...p)
      const a = g.attributes.position.array
      for (let j = 0; j < a.length; j += 9)
        face(a.slice(j, j + 3), a.slice(j + 3, j + 6), a.slice(j + 6, j + 9), color)
      g.dispose()
    }
    for (const sign of [-1, 1]) {
      for (const z of [0.234, -0.006]) {
        const [, w, h] = profile(z),
          k = z > 0 ? 1 : 0.61
        fan(
          (t) => [sign * w * 0.74, -h * 0.48, z - 0.057 * t],
          (t) => [
            sign * (w + k * (0.104 - 0.043 * t)),
            -h * 0.7 - 0.035 * Math.sin(t * 2),
            z - k * (0.052 + 0.14 * t),
          ],
          8,
        )
      }
      const x = gold ? 0.107 : 0.059,
        r = gold ? 0.036 : 0.018
      bead([sign * x, 0.018, 0.385], [r, r, r], 0xf5bc53)
      bead([sign * (x + 0.41 * r), 0.023, 0.385 + 0.36 * r], [r * 0.83, r * 0.81, r * 0.82], 0x151426)
      bead(
        [sign * (x + 0.85 * r), 0.023 + 0.41 * r, 0.385 + 0.83 * r],
        [r * 0.215, r * 0.215, r * 0.215],
        0xffffff,
      )
      if (!gold)
        fan(
          (t) => [sign * 0.023, -0.024, 0.48 - 0.006 * t],
          (t) => [sign * 0.054, -0.062 - 0.006 * t, 0.473],
          2,
        )
    }
    bead([0, -0.023, 0.497], [0.022, 0.008, 0.005], 0x813828)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
  g.computeVertexNormals()
  const mat = new T.MeshStandardMaterial({
    roughness: 0.48,
    metalness: 0.035,
    vertexColors: true,
    side: T.DoubleSide,
  })
  mat.name = 'Scales and rays'
  const fish = new T.Mesh(g, mat)
  fish.name = 'Swimmer'
  const root = new T.Group()
  root.add(fish)
  return root
}

// Two phase-shifted shape deltas form a travelling wave. Weight tracks
// stay periodic and can also be driven exactly from a scrubbed scene clock.
export function swimming(root: T.Group, id: string, voxel: boolean) {
  const m = root.getObjectByName('Swimmer')
  if (!(m instanceof T.Mesh)) throw Error('Missing Swimmer mesh')
  const g: T.BufferGeometry = m.geometry,
    len = breeds[id][1]
  const points = g.attributes.position.array
  g.morphTargetsRelative = true
  g.morphAttributes.position = [0, Math.PI / 2].map((phase) => {
    const delta = new Float32Array(points.length)
    for (let i = 0; i < points.length; i += 3) {
      const u = 0.5 - points[i + 2] / len
      const t = voxel ? Math.floor(u * 8 + 0.01) / 8 : u
      const angle = phase - 4.7 * t
      delta[i] = len * (0.005 + 0.098 * t ** 3) * Math.cos(angle)
      delta[i + 2] = points[i] * 0.26 * t ** 2 * Math.sin(angle)
    }
    return new T.BufferAttribute(delta, 3)
  })
  m.updateMorphTargets()
  const times = Array.from({ length: 33 }, (_, i) => i / 32)
  const values = times.flatMap((t) => [Math.sin(t * tau), Math.cos(t * tau)])
  return new T.AnimationClip('Swim', 1, [
    new T.NumberKeyframeTrack('Swimmer.morphTargetInfluences', times, values),
  ])
}
export const animals = Object.entries(breeds).map(([id, [name]]) => ({
  id,
  name,
  group: 'Fish',
  build: (voxel: boolean) => model(id, voxel),
  clip: swimming,
  direction: [1.2, 0.74, 0.63] satisfies XYZ,
}))
