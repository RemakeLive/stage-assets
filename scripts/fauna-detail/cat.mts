// SPDX-License-Identifier: MIT
// Original CC0 adult domestic shorthair. Sculpt in mm, output in metres.
// Observational references only, no third-party images or geometry used.
//   https://animaldiversity.org/accounts/Felis_catus/  adult length, retractile claws
//   https://cfa.org/breed/american-shorthair/  eyes, forehead and tabby pattern
//   https://tica.org/breed/american-shorthair/  profile, ear spacing, tail taper
//   https://www.anicura.de/leistungen/katze/orthopaedische-untersuchung-katze/
//   Walking photograph for limb alignment, hock and mass distribution.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { chartUV, coat as paint, tabby } from './cat-coat.mjs'

const { cos, sin, exp, PI, abs, max, min, sqrt } = Math
const vec = (...p: number[]) => new T.Vector3(...p)
const sides = [-1, 1]
const bell = (x: number) => exp(-x * x)
const angle = (u: number) => 2 * PI * (u - 0.5)
const clamp = (t: number) => min(1, max(0, t))

function profile(rows: number[][]) {
  const last = rows.length - 1
  return (t: number) => {
    const s = clamp(t) * last,
      i = min(last - 1, Math.floor(s)),
      f = s - i
    const a = rows[max(0, i - 1)],
      b = rows[i],
      c = rows[i + 1],
      e = rows[min(last, i + 2)]
    return b.map((v, j) => {
      const p = 0.5 * (c[j] - a[j]),
        q = 0.5 * (e[j] - v)
      return v + f * (p + f * (3 * (c[j] - v) - 2 * p - q + f * (2 * (v - c[j]) + p + q)))
    })
  }
}

// Parametric tube with duplicate UV seam and welded shading normals.
// A second mapping lets a domed iris use planar coordinates.
function surface(
  chart: string | null | undefined,
  U: number,
  V: number,
  sample: (u: number, v: number) => number[],
  project?: ((u: number, v: number) => number[]) | null,
  reverse = false,
  caps = [0, V],
) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [],
    step = U + 1
  function add(p: number[]) {
    positions.push(...p.map((v) => v * 0.001))
    return positions.length / 3 - 1
  }
  function tri(a: number, b: number, c: number) {
    if (reverse) indices.push(a, c, b)
    else indices.push(a, b, c)
  }
  for (let j = 0; j <= V; j++) {
    const v = j / V
    for (let i = 0; i <= U; i++) {
      const u = i / U
      const index = add(sample(i === U ? 0 : u, v))
      const [s, t] = chart && project ? project(u, v) : [u, v]
      uv.push(...(chart ? chartUV(chart, s, t) : [u, v]))
      if (i && j) {
        tri(index - step - 1, index - step, index)
        tri(index - step - 1, index, index - 1)
      }
    }
  }
  for (const j of caps) {
    const m = vec()
    for (let i = 0; i < U; i++) m.add(vec().fromArray(positions, (j * step + i) * 3))
    const pole = m.multiplyScalar(1000 / U).toArray()
    for (let i = 0; i < U; i++) {
      // Split the UV pole too. No cap spans an entire atlas island.
      const center = add(pole),
        k = j * step + i
      const p = project ? [0.5, 0.5] : [(i + 0.5) / U, j ? 0.998 : 0.002]
      uv.push(...(chart ? chartUV(chart, p[0], p[1]) : p))
      if (j) tri(center, k, k + 1)
      else tri(center, k + 1, k)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const normal = g.attributes.normal
  for (let j = 0; j <= V; j++) {
    const a = j * step,
      b = a + U
    const p = vec().fromBufferAttribute(normal, a).add(vec().fromBufferAttribute(normal, b)).normalize()
    for (const k of [a, b]) normal.setXYZ(k, p.x, p.y, p.z)
  }
  return g
}

// Tapered guard hairs at the cheeks, nape and chest break the contour.
// Roots inherit their UV and growth direction from the skin. No alpha cards.
function tufts(chart: string, sample: (u: number, v: number) => number[], count: number, seed: number) {
  const positions = [],
    normals = [],
    uv = [],
    indices = []
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < count; i++) {
    const face = chart === 'face',
      side = i % 2 ? 1 : -1
    const u = 0.5 + side * (face ? 0.13 + 0.2 * rnd() : 0.02 + 0.46 * rnd())
    const v = face ? 0.13 + 0.38 * rnd() : 0.11 + 0.74 * rnd()
    const p = vec(...sample(u, v))
    const du = vec(...sample(u + 0.001, v))
      .sub(p)
      .normalize()
    const dv = vec(...sample(u, v + 0.001))
      .sub(p)
      .normalize()
    const n = du.clone().cross(dv).normalize()
    const tangent = face
      ? du
          .clone()
          .multiplyScalar(side)
          .addScaledVector(dv, -0.25 - 0.6 * rnd())
      : dv.clone().addScaledVector(du, side * (0.1 + 0.56 * rnd()))
    tangent.normalize()
    const lateral = n.clone().cross(tangent).normalize()
    const width = 0.32 + 0.28 * rnd(),
      length = (face ? 3.65 : 5.4) * (1 + rnd())
    const base = p.clone().addScaledVector(n, -0.65)
    const apex = p
      .clone()
      .addScaledVector(tangent, length)
      .addScaledVector(n, 0.65 + 1.35 * rnd())
    const axis = apex.clone().sub(base).normalize()
    const up = axis.clone().cross(lateral).normalize()
    const offset = positions.length / 3
    for (let j = 0; j < 4; j++) {
      const a = (j * PI * 2) / 3
      const vertex =
        j === 3
          ? apex
          : base
              .clone()
              .addScaledVector(lateral, width * cos(a))
              .addScaledVector(up, width * sin(a))
      positions.push(...vertex.multiplyScalar(0.001).toArray())
      const radial = lateral.clone().multiplyScalar(cos(a)).addScaledVector(up, sin(a))
      const normal =
        j === 3
          ? axis.clone().addScaledVector(n, 0.42).normalize()
          : radial.addScaledVector(axis, 0.38).normalize()
      normals.push(...normal.toArray())
      uv.push(...chartUV(chart, u + 0.001 * cos(a), v + (j === 3 ? 0.005 : 0.001 * sin(a))))
    }
    for (let j = 0; j < 3; j++) indices.push(offset + j, offset + ((j + 1) % 3), offset + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}

function sweep(
  points: number[][],
  radius: (v: number) => number,
  U: number,
  V: number,
  chart?: string | null,
) {
  const spine = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
  const { normals, binormals } = spine.computeFrenetFrames(V, false)
  const centers = spine.getSpacedPoints(V)
  return surface(chart, U, V, (u, v) => {
    const j = Math.round(v * V),
      a = angle(u),
      r = radius(v)
    return centers[j]
      .clone()
      .addScaledVector(normals[j], r * cos(a))
      .addScaledVector(binormals[j], r * sin(a))
      .toArray()
  })
}

function oval(center: number[], axes: number[], U = 12, V = 8, chart?: string | null) {
  const g = new T.SphereGeometry(1, U, V)
  g.scale(axes[0] * 0.001, axes[1] * 0.001, axes[2] * 0.001)
  g.translate(center[0] * 0.001, center[1] * 0.001, center[2] * 0.001)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const u = 0.5 + (uv.getX(i) - 0.5) * 0.85,
      v = uv.getY(i)
    const [s, t] = chart ? chartUV(chart, u, v) : [u, v]
    uv.setXY(i, s, t)
  }
  return g
}

// [half breadth, centre Z, depth radius]. Includes chin, zygomatic arch,
// stop and transition to the crown.
const skull = profile([
  [2, 220, 3],
  [26, 214, 36],
  [40, 205, 44],
  [50, 196, 52],
  [54, 195, 49],
  [54, 195, 47],
  [52, 196, 48],
  [51, 195, 49],
  [49, 193, 48],
  [43, 192, 42],
  [30, 192, 30],
  [2, 192, 2],
])
function frontDepth(x: number, y: number) {
  const [breadth, z, depth] = skull((y - 234) / 94)
  const w = abs(x),
    c = sqrt(max(0, 1 - (x / breadth) ** 2))
  const socket = bell((w - 21) / 13) * bell((y - 281 - 0.18 * (w - 21)) / 9)
  const cheek = bell((w - 34) / 16) * bell((y - 265) / 13)
  const brow = bell((w - 22) / 15) * bell((y - 294) / 7)
  const pad = bell((w - 10) / 13) * bell((y - 255) / 9.5)
  const stop = bell(w / 9) * bell((y - 268) / 14)
  const chin = bell(w / 15) * bell((y - 244) / 5.5)
  const lip = bell((y - 248 + 2 * sin(w * 0.18)) / 1.2) * bell(w / 18)
  return (
    z +
    c * depth +
    c * (5 * cheek - 4 * socket + 3.0 * brow + 11.2 * pad + 14.5 * stop + 3.9 * chin - 1.6 * lip)
  )
}
function headPoint(u: number, v: number) {
  const y = 234 + v * 94,
    a = angle(u),
    [breadth, z, depth] = skull(v),
    x = breadth * sin(a)
  // Ease the polar rings into a round crown and chin.
  const h =
    v > 0.905
      ? 319.07 + 5.6 * (1 - (1 - v) ** 2 / 0.095 ** 2)
      : v < 0.091
        ? 242.554 - 6.8 * (1 - (v * v) / 0.091 ** 2)
        : y
  return [x, h, cos(a) > 0 ? frontDepth(x, y) : z + depth * cos(a)]
}

const tuxedo = ['#39383e', '#1f2027', '#333136', '#fff9f1']
export function build({
  seed = 17,
  lod = 'hero',
  coat = 'tabby',
  palette = coat === 'tabby' ? tabby : tuxedo,
  iris = '#a9cb71',
  size = 1,
  build = 'standard',
}: {
  seed?: number
  lod?: string
  coat?: string
  palette?: string[]
  iris?: string
  size?: number
  build?: string
} = {}) {
  if (!['hero', 'compact'].includes(lod) || !['tabby', 'tuxedo'].includes(coat))
    throw Error('Expected hero or compact LOD and tabby or tuxedo coat')
  if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw Error('Invalid seed')
  if (
    !Array.isArray(palette) ||
    palette.length !== 4 ||
    ![...palette, iris].every((s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s))
  )
    throw Error('Expected four coat colors and iris in hex')
  if (
    !Number.isFinite(size) ||
    size < 0.5 ||
    size > 1.6 ||
    !['standard', 'slender', 'stocky'].includes(build)
  )
    throw Error('Invalid cat proportions')
  const compact = lod === 'compact'
  const d = (n: number, low: number) => (compact ? low : n)
  const mass = build === 'slender' ? 0.9 : build === 'stocky' ? 1.1 : 1
  const root = new T.Group()
  root.name = 'Domestic shorthair'
  const legs: Record<string, (u: number, v: number) => number[]> = {}
  function mat(name: string, color: T.ColorRepresentation, roughness: number, extras = {}) {
    return new T.MeshStandardMaterial({ name, color, roughness, ...extras })
  }
  const fur = mat(coat === 'tabby' ? 'Ticked mackerel' : 'Dinner jacket', 0xffffff, 1)
  const leather = mat('Paw pads', 0x935f5a, 0.74)
  const lining = mat('Lid and lip', 0x231418, 0.53)
  const rose = mat('Nose leather', 0xb96259, 0.47)
  const hair = mat('Vibrissae', 0xffeed5, 0.59)
  const gleam = mat('Corneal glint', 0xffffff, 0.12)
  const origins = new Map<T.Object3D, T.Vector3>([[root, vec()]])
  function joint(parent: T.Object3D, name: string, p: number[]) {
    const group = new T.Group(),
      origin = vec(...p).multiplyScalar(0.001)
    origins.set(group, origin)
    group.name = name
    group.position.copy(origin).sub(origins.get(parent)!)
    parent.add(group)
    return group
  }
  function part(
    parent: T.Object3D,
    name: string,
    material: T.Material,
    ...geometries: T.BufferGeometry[]
  ) {
    const g = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries)
    g.translate(...origins.get(parent)!.clone().negate().toArray())
    const m = new T.Mesh(g, material)
    m.name = name
    parent.add(m)
  }
  // The loft changes direction at the withers. A single continuous skin
  // from throat to pelvis avoids a joint around the entire neckline.
  // Each row gives dorsal Z/Y, ventral Z/Y and flank half-breadth.
  const trunk = profile([
    [172, 290, 205, 266, 29],
    [146, 287, 214, 246, 46],
    [117, 270, 202, 216, 53],
    [93, 259, 185, 182, 56],
    [74, 255, 166, 147, 59],
    [51, 253, 143, 120, 60],
    [27, 253, 110, 108, 61],
    [0, 254, 69, 110, 61],
    [-39, 258, 16, 116, 60],
    [-75, 264, -42, 124, 57],
    [-99, 265, -89, 132, 59],
    [-129, 265, -128, 132, 62],
    [-160, 260, -163, 134, 60],
    [-184, 249, -186, 153, 49],
    [-199, 236, -199, 175, 34],
    [-203, 222, -203, 218, 2],
  ])
  function trunkPoint(u: number, v: number) {
    const a = angle(u),
      [back, top, breast, bottom, width] = trunk(v)
    return [
      mass * width * sin(a),
      (top + bottom) * 0.5 + (top - bottom) * 0.5 * cos(a),
      (back + breast) * 0.5 + (back - breast) * 0.5 * cos(a),
    ]
  }
  part(
    root,
    'Thorax, ruff and lumbar arch',
    fur,
    surface('body', d(72, 42), d(67, 35), trunkPoint),
    tufts('body', trunkPoint, d(1350, 190), seed),
  )
  // Project the outside of each shoulder and haunch onto the body chart.
  // Use the same projection when blending the coat and its shading normals.
  function flank([x, y, z]: number[]) {
    let lo = 0,
      hi = 1,
      t = 0,
      c = 0,
      w = 0
    for (let k = 0; k < 12; k++) {
      t = (lo + hi) / 2
      const [back, top, breast, bottom, width] = trunk(t)
      w = width
      c = clamp((y - bottom) / (top - bottom))
      if (back * c + breast * (1 - c) > z) lo = t
      else hi = t
    }
    const s = Math.sign(x),
      a = Math.acos(2 * c - 1)
    const amount =
      clamp((y - 126) / 38) * clamp((x * s - 29) / 11) * clamp((w * mass * sin(a) - abs(x) + 20) / 18)
    return [0.5 + (s * a) / (2 * PI), t, amount]
  }
  const tail = joint(root, 'Tail', [0, 221, -185])
  part(
    tail,
    'Ringed tail',
    fur,
    sweep(
      [
        [0, 221, -174],
        [0, 237, -213],
        [0, 263, -248],
        [0, 306, -271],
        [0, 353, -273],
        [0, 389, -259],
        [0, 413, -232],
        [0, 421, -203],
        [0, 414, -180],
      ],
      (t) =>
        (22 - 8 * t + 1.1 * sin(t * 7)) * (t > 0.95 ? sqrt(1 - 0.987 * ((t - 0.95) / 0.05) ** 2) : 1),
      d(32, 18),
      d(72, 38),
      'tail',
    ),
  )

  // High, forward stifle, caudal hock and a fine metatarsus at the back.
  // Forelegs carry a small carpal stop and the elevated fifth digit.
  for (const hind of [false, true])
    for (const s of sides) {
      const hand = s === 1 ? 'L' : 'R',
        tag = (hind ? 'Hind' : 'Fore') + hand,
        axis = hind ? -145 : 125
      const upper = joint(root, tag, [s * 41, 199, axis])
      const z0 = hind ? -140 : 126,
        x0 = hind ? 40 : 37
      const limb = profile(
        hind
          ? [
              [9, x0, z0, 14, 17],
              [22, x0, z0 - 2, 16, 18],
              [45, 41, -152, 14, 16],
              [71, 42, -165, 16, 19],
              [83, 42, -166, 18, 22],
              [103, 43, -150, 22, 28],
              [128, 43, -134, 27, 43],
              [154, 42, -129, 32, 54],
              [188, 39, -139, 31, 53],
              [217, 31, -146, 27, 44],
              [240, 29, -146, 18, 28],
            ]
          : [
              [9, x0, z0, 14, 16],
              [23, x0, z0 - 3, 16, 17],
              [43, 37, 119, 15, 16],
              [68, 37, 115, 16, 17],
              [99, 37, 107, 19, 21],
              [125, 39, 103, 22, 27],
              [151, 37, 111, 27, 33],
              [179, 36, 117, 28, 39],
              [203, 34, 116, 28, 37],
              [227, 29, 109, 22, 31],
              [244, 26, 107, 14, 23],
            ],
      )
      const chart = hind ? 'hind' : 'fore'
      function limbPoint(u: number, v: number) {
        const [y, x, z, w, r] = limb(v),
          a = angle(u)
        return [s * (x + w * sin(a)) * mass, y, z + r * cos(a)]
      }
      if (s > 0) legs[chart] = (u, v) => flank(limbPoint(u, v))
      const g = surface(chart, d(36, 22), d(44, 24), limbPoint, null, s < 0)
      const { position, normal } = g.attributes
      for (let i = 0; i < position.count; i++) {
        const [u, v, amount] = flank(
          vec().fromBufferAttribute(position, i).multiplyScalar(1000).toArray(),
        )
        if (!amount) continue
        const p = vec(...trunkPoint(u, v))
        const du = vec(...trunkPoint(u + 0.001, v)).sub(p)
        const dv = vec(...trunkPoint(u, v + 0.001)).sub(p)
        const blend = vec().fromBufferAttribute(normal, i)
        const bodyNormal = du.cross(dv).normalize()
        if (blend.dot(bodyNormal) <= 0) continue
        blend.lerp(bodyNormal, amount).normalize()
        normal.setXYZ(i, blend.x, blend.y, blend.z)
      }
      part(upper, tag + ' outline', fur, g)
      const x = s * x0 * mass
      const foot = joint(upper, tag + ' paw', [x, 29, z0])
      const toes = [oval([x, 14, z0 + 5], [19, 13, 23], d(22, 14), d(13, 9), 'toe')]
      const pads = [oval([x, 4, z0 + 4], [12, 3.85, 11], d(14, 10), d(8, 6))]
      for (let j = 0; j < 4; j++) {
        const k = j - 1.5,
          toeZ = z0 + 25 - 4 * abs(k),
          toeX = x + k * 9.65
        toes.push(oval([toeX, 10, toeZ], [6.8, 9.4, 12], d(15, 9), d(10, 6), 'toe'))
        pads.push(oval([toeX, 3.1, toeZ + 2], [3.5, 3.1, 4.9], d(11, 8), d(7, 5)))
      }
      if (!hind) {
        toes.push(oval([x - 14 * s, 43, z0 - 4], [4, 7, 6], d(12, 8), d(8, 6), 'toe'))
        pads.push(oval([x, 45, z0 - 21], [6, 6, 3], d(12, 8), d(8, 6)))
      }
      part(foot, tag + ' digits', fur, ...toes)
      part(foot, tag + ' pads', leather, ...pads)
    }

  const head = joint(root, 'Head', [0, 261, 166])
  part(
    head,
    'Brow, sockets, cheekbones and muzzle',
    fur,
    surface('face', d(132, 80), d(76, 42), headPoint),
    tufts('face', headPoint, d(690, 110), seed),
  )
  const nose = profile([
    [260, 0.9, 261, 1],
    [262, 3.4, 262, 2.3],
    [265, 7.1, 262, 3.1],
    [267, 7.7, 261, 3],
    [269, 5, 260, 2.5],
    [270, 1, 260, 0.75],
  ])
  part(
    head,
    'Rhinarium',
    rose,
    surface(null, d(28, 18), d(14, 8), (u, v) => {
      const [y, w, z, r] = nose(v),
        a = angle(u)
      return [w * sin(a), y - 0.6 * bell(sin(a) / 0.24) * bell((y - 265) / 3), z + r * cos(a)]
    }),
  )
  const philtrum = [261, 259, 257, 255, 253, 251, 249, 248].map((y) => [0, y, frontDepth(0, y) + 0.25])
  const ink = [sweep(philtrum, (t) => 0.52 - 0.18 * t, 6, 12)]
  const whiskers = []
  for (const s of sides) {
    const hand = s === 1 ? 'L' : 'R'
    const ear = joint(head, 'Ear' + hand, [s * 34, 298, 186])
    const pinna = profile([
      [286, 37, 181, 13, 9],
      [299, 39, 185, 20, 14],
      [311, 41, 187, 21, 14],
      [327, 45, 189, 16, 10],
      [341, 49, 190, 10, 6],
      [351, 53, 192, 5, 3.2],
      [354, 54, 193, 1, 0.8],
    ])
    const earPoint = (u: number, v: number) => {
      const [y, x, z, w, d] = pinna(v),
        a = angle(u),
        c = cos(a)
      const cup = max(0, c) ** 4 * (1.36 * bell((v - 0.45) / 0.43))
      return [s * (x + w * sin(a)), y, z + d * (c - cup) - w * 0.48 * sin(a)]
    }
    part(ear, 'Pinna' + hand, fur, surface('ear', d(46, 28), d(28, 16), earPoint, null, s < 0))
    const filaments = []
    for (let h = 0; h < d(18, 6); h++) {
      const side = h % 2 === 1 ? 1 : -1,
        v = 0.32 + 0.44 * (h / d(18, 6))
      const [x, y, z] = earPoint(0.5 + 0.168 * side, v)
      filaments.push(
        sweep(
          [
            [x, y, z - 1],
            [x - s * side * 3, y + 2, z + 2],
            [x - s * side * (8 + 4 * sin(h)), y + 11 + 4 * cos(h * 2), z + 6],
          ],
          (t) => 0.52 * (1 - 0.94 * t),
          3,
          3,
        ),
      )
    }
    part(ear, 'Conchal hairs' + hand, hair, ...filaments)
    // Aperture follows the sculpted skull surface. The arched lid and
    // projected iris meet the orbit at the same depth.
    const eye = joint(head, 'Eye' + hand, [s * 21, 281, 230])
    const aperture = (u: number, r: number) => {
      const a = angle(u),
        x = 10.65 * r * cos(a),
        dy = r * (sin(a) > 0 ? 7.2 : 8.7) * sin(a)
      return [21 + x, 281 + 0.2 * x + dy * (1 - 0.16 * (x / 10.65) ** 2)]
    }
    const lensPoint = (u: number, v: number) => {
      const r = 0.014 + 0.986 * v,
        [x, y] = aperture(u, r)
      return [s * x, y, frontDepth(x, y) + 1.1 + 5.55 * (1 - r * r)]
    }
    part(
      eye,
      'Iris and pupil' + hand,
      fur,
      surface(
        'eye',
        d(64, 40),
        d(13, 8),
        lensPoint,
        (u, v) => {
          const [x, y] = aperture(u, 0.014 + 0.986 * v)
          return [0.5 + (x - 21) / 21.6, 0.5 + (y - 281) / 19.2]
        },
        s > 0,
        [0],
      ),
    )
    const eyelid = surface(
      null,
      d(64, 40),
      d(8, 4),
      (u, v) => {
        const [x, y] = aperture(u, 0.971 + 0.19 * v)
        return [s * x, y, frontDepth(x, y) + 1.25 + sin(v * PI) * 0.6 - 1.8 * v ** 3]
      },
      null,
      s > 0,
      [],
    )
    const glints = []
    for (const [k, r] of [
      [-0.28, 1.37],
      [0.01, 0.48],
    ]) {
      const x = 21 + s * 10.65 * k,
        y = 284.5 + 3 * k
      const l = k * k + ((y - 281 - 0.2 * (x - 21)) / 7.2) ** 2
      glints.push(
        oval(
          [s * x, y, frontDepth(x, y) + 1.2 + 5.55 * (1 - l)],
          [r, r * 0.84, 0.42],
          d(12, 8),
          d(8, 5),
        ),
      )
    }
    part(eye, 'Catchlight' + hand, gleam, ...glints)
    part(head, 'Lid' + hand, lining, eyelid)
    ink.push(
      sweep(
        [
          [s * 6.1, 266.7, 263],
          [s * 5.2, 265.4, 264.2],
          [s * 3, 264.3, 264.5],
        ],
        (t) => 0.84 - 0.48 * t,
        6,
        5,
      ),
    )
    const lip = []
    for (let i = 0; i <= 6; i++) {
      const x = i * 3.1,
        y = 248 - 2 * sin(x * 0.18)
      lip.push([s * x, y, frontDepth(x, y) + d(0.28, 0.72)])
    }
    ink.push(sweep(lip, (t) => 0.63 - 0.45 * t, 6, d(16, 8)))
    for (const i of compact ? [0, 1, 2, 5, 7, 8, 11] : Array.from({ length: 12 }, (_, j) => j)) {
      const row = i % 3,
        x = 7 + 3 * (i % 4) + row * 1.5,
        y = 260 - 2.75 * row - 0.24 * x,
        z = frontDepth(x, y)
      ink.push(oval([s * x, y, z], [0.69, 0.63, 0.69], 7, 5))
      const length = 55 + ((i * 31) % 23),
        slope = 15 - 3.1 * i
      whiskers.push(
        sweep(
          [
            [s * x, y, z - 1],
            [s * (x + 13), y + slope * 0.28, z + 6],
            [s * (x + length * 0.63), y + slope * 0.72, z + 12 - i * 0.35],
            [s * (x + length), y + slope - 5, z + 10 - i * 0.86],
          ],
          (t) => 0.34 * (1 - 0.9 * t),
          d(5, 3),
          d(11, 6),
        ),
      )
    }
    for (let i = 0; i < 3; i++) {
      const x = 17 + i * 4,
        y = 298 - i,
        z = frontDepth(x, y)
      whiskers.push(
        sweep(
          [
            [s * x, y, z - 1],
            [s * (x + 5), y + 10, z + 6],
            [s * (x + 15 + 3 * i), y + 26 - i * 3, z + 10],
          ],
          (t) => 0.36 * (1 - 0.88 * t),
          3,
          6,
        ),
      )
    }
  }
  part(head, 'Nostrils, whisker follicles and mouth', lining, ...ink)
  part(head, 'Vibrissae', hair, ...whiskers)
  Object.assign(fur, paint(seed, compact, palette, iris, coat === 'tuxedo', legs))
  head.scale.setScalar(1.055)
  head.rotation.x = -0.07
  root.scale.setScalar(size)
  return root
}
