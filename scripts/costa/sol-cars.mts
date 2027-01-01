// CC0. All dimensions in metres, +Z to the nose, +X to the driver's side.
// Both street silhouettes sample the same coachwork functions as the hero meshes.
import type { Definition } from '../../sdk/shared/types.mjs'
import type { CarPalette } from './cars-kit.mjs'
export interface Bodywork {
  estate: boolean
  lite: boolean
  R: number
  W: number
  axle: number
  A: number
  L: number
  floor: number
  front: number
  rear: number
  shoulder: (z: number) => number
  width: (z: number) => number
  edge: (z: number) => number
  side: (s: number, z: number, t: number, d?: number) => number[]
  deck: (z: number, u: number, d?: number) => number[]
  face: (end: number, u: number, t: number, d?: number) => number[]
  cross: number[]
}
import * as T from 'three'
import { sides, seq, mix, ease, mirror, palette, sheet, box, pod, pipe, wheel } from './cars-kit.mjs'
import { cabinAndGlass } from './sol-car-cabin.mjs'
import { valance } from './sol-car-trim.mjs'

const { abs, cos, sin, exp, PI } = Math

function tyre(root: T.Group, g: T.Group, m: CarPalette, s: number, end: number, v: Bodywork) {
  const { R, axle, W, lite, estate } = v
  const mount = new T.Group()
  mount.name = 'Wheel' + (end > 0 ? 'F' : 'R') + (s > 0 ? 'L' : 'R')
  mount.position.set(s * (W - 0.135), R, axle * end)
  root.add(mount)
  if (lite) {
    const hoop = (material: T.Material, profile: number[][]) =>
      sheet(
        mount,
        material,
        seq(12, 0, 2 * PI),
        profile,
        (a, [dx, r]) => [s * dx, r * cos(a), r * sin(a)],
        s < 0,
      )
    hoop(m.black, [
      [-0.106, 0],
      [-0.106, R],
      [0.092, R],
      [0.12, R - 0.034],
      [0.12, 0.229],
    ])
    hoop(m.alloy, [
      [0.119, 0.229],
      [0.125, 0],
    ])
    for (const a of seq(6, 0, 2 * PI).slice(1)) {
      sheet(
        mount,
        m.smoke,
        [a - 0.169, a + 0.169],
        [0.063, 0.204],
        (t, r) => [0.13 * s, r * cos(t), r * sin(t)],
        s > 0,
      )
    }
    return
  }
  wheel(mount, m, estate, s, R)
  if (estate) {
    // Six flowing, offset vanes and contrasting inner faces.
    for (const angle of seq(6, 0, 2 * PI).slice(0, -1)) {
      const samples = [
        [0.061, 0.312, 0.108],
        [0.101, 0.471, 0.109],
        [0.152, 0.942, 0.114],
        [0.182, 1, 0.118],
        [0.215, 0.837, 0.117],
      ]
      const vane = ([r, f, offset]: number[], v: number, d = 0) => {
        const a = angle + 0.115 + 0.33 * f + 0.221 * v
        return [(offset + d) * s, r * cos(a), r * sin(a)]
      }
      sheet(mount, m.smoke, samples, [0, 0.43, 1], vane, s < 0)
      sheet(mount, m.alloy, samples, [0.52, 1], (row, v) => vane(row, v, 0.001), s < 0)
      for (const edge of [0, 1])
        sheet(mount, m.smoke, samples, [-0.022, 0], (row, d) => vane(row, edge, d), (edge === 0) === s > 0)
    }
  }
  // Recessed curved saddles sit behind the spokes, attached to the chassis.
  pod(
    g,
    estate ? m.smoke : m.red,
    [s * (W - 0.057), R, axle * end - 0.154],
    [0.021, 0.094, 0.034],
    [0, 0, 0],
    8,
  )
  sheet(
    mount,
    m.gloss,
    seq(24, 0, 2 * PI),
    [
      [0.125, 0.032],
      [0.128, 0.026],
      [0.129, 0],
    ],
    (a, [x, r]) => [x * s, r * cos(a), r * sin(a)],
    s < 0,
  )
}

function coach(root: T.Group, estate: boolean, lite = false) {
  const g = new T.Group()
  g.name = estate ? 'Touring body' : 'Open coachwork'
  root.add(g)
  const m = palette(estate)
  m.paint.name = estate ? 'Glacier mist' : 'Vermilion copper'
  m.paint.color.setHex(estate ? 0x9fbfd1 : 0xd34322)
  m.paint.metalness = estate ? 0.421 : 0.343
  m.leather.color.setHex(estate ? 0xb8a895 : 0xd59a66)
  m.leather.name = estate ? 'Driftwood hide' : 'Honey leather'
  if (lite) {
    m.black.userData = {}
    m.leather.userData = {}
    m.glass = estate ? m.gloss : m.glass
  }
  const R = estate ? 0.341 : 0.333,
    W = estate ? 0.934 : 0.936,
    axle = estate ? 1.431 : 1.254
  const A = R + (estate ? 0.047 : 0.039),
    L = estate ? 2.448 : 2.093
  const floor = estate ? 0.166 : 0.129,
    front = estate ? 1.124 : 0.609,
    rear = estate ? -2.272 : -0.94
  const gauss = (z: number, a: number, b: number) => exp(-(((z - a) / b) ** 2))
  const shoulder = (z: number) =>
    estate
      ? 0.953 -
        0.029 * z +
        0.021 * gauss(abs(z), axle, 0.411) -
        0.129 * ease((z - 1.573) / 0.923) -
        0.047 * ease((-z - 2.135) / 0.35)
      : 0.846 -
        0.021 * z +
        0.08 * gauss(abs(z), axle, 0.451) -
        0.175 * ease((z - 1.461) / 0.683) -
        0.059 * ease((-z - 1.446) / 0.749)
  const width = (z: number) =>
    W -
    (estate ? 0.017 : 0.063) * cos((PI * z) / (2 * axle)) ** 2 -
    (estate ? 0.039 : 0.081) * ease((abs(z) - axle) / (L - axle)) -
    0.091 * ease((abs(z) - L + 0.251) / 0.268)
  // The last 100mm of each horizontal section rolls in towards the deck.
  const edgeInset = estate ? 0.075 : 0.11
  const edge = (z: number) => width(z) - edgeInset
  const sideWidth = (z: number, t: number) =>
    width(z) -
    0.054 * (1 - t) ** 3 -
    edgeInset * t ** 19 -
    (estate ? 0.017 : 0.033) * sin(PI * t) ** 2 * ease((1.145 - abs(z)) / 0.39) +
    (estate ? 0.012 : 0.017) * gauss(t, 0.706, 0.082) * sin(PI * t) -
    0.016 * gauss(t, 0.197, 0.056) * sin(PI * t)
  const run = (x: number, y: number, z: number) => {
    const bow = (estate ? 0.128 : 0.171) * (x / W) ** 2
    const rake =
      y < 0.333
        ? 1.42 * (0.333 - y) ** 2
        : (z > 0 ? 1.11 : 0.422) * Math.max(0, y - (estate ? 0.576 : 0.489)) ** 2
    return z - Math.sign(z) * (bow + rake) * ease((abs(z) - L + 0.41) / 0.41)
  }
  const side = (s: number, z: number, t: number, d = 0) => {
    const x = sideWidth(z, t),
      y = mix(floor, shoulder(z), t)
    return [s * (x + d), y, run(x, y, z)]
  }
  const crown = (z: number, u: number) => {
    const ridge = gauss(abs(u), 0.754, 0.116)
    const hood = ease((z - front) / 0.39) * ease((L - z) / 0.52)
    return (
      (1 - u * u) *
      ((estate ? 0.034 : 0.019) + (estate ? 0.087 : 0.155) * ridge * hood - (estate ? 0 : 0.12) * hood * u * u)
    )
  }
  const deck = (z: number, u: number, d = 0) => {
    const x = u * edge(z),
      y = shoulder(z) + crown(z, u)
    const bow = z < 0 ? -0.062 : 0.102
    const fade = 1 - ease(abs(z - (z < 0 ? rear : front)) / 0.584)
    return [x, y + d, run(x, y, z) + bow * fade * (1 - u * u)]
  }
  const face = (end: number, u: number, t: number, d = 0) => {
    const z = end * L,
      x = u * sideWidth(z, t),
      y = mix(floor, shoulder(z), t) + crown(z, u) * t ** 4
    return [x, y, run(x, y, z) + d * end]
  }
  const lower = lite ? [0, 1] : [0, 0.316, 0.514, 0.743, 1]
  const span = lite
    ? [0, 0.22, 0.75, 0.94, 1]
    : [0, 0.08, 0.142, 0.197, 0.276, 0.377, 0.536, 0.633, 0.706, 0.793, 0.867, 0.925, 0.969, 0.991, 1]
  const cross = mirror(lite ? [0, 0.66, 1] : [0, 0.18, 0.34, 0.49, 0.611, 0.692, 0.759, 0.827, 0.913, 1])
  const p = {
    estate,
    lite,
    R,
    W,
    axle,
    A,
    L,
    floor,
    front,
    rear,
    shoulder,
    width,
    edge,
    side,
    deck,
    face,
    cross,
  }
  const all = []
  const extras = [front, rear]
  const sorted = (values: number[]) =>
    [...new Set(values)].sort((a, b) => a - b).filter((z, i, zs) => !i || z - zs[i - 1] > 1e-7)
  // Carry the wheel centreline through each lower panel. Both ends now
  // match the arch samples exactly, with no cracks along the fender returns.
  const straight = (a: number, b: number, n: number) => {
    const zs = sorted([...seq(n, a, b), ...extras.filter((z) => z > a && z < b)])
    all.push(...zs)
    for (const s of sides)
      sheet(g, m.paint, zs, lower, (z, u) => side(s, z, (u * (R - floor)) / (shoulder(z) - floor)), s > 0)
  }
  straight(-L, -axle - A, lite ? 3 : 8)
  straight(-axle + A, axle - A, lite ? 4 : 17)
  straight(axle + A, L, lite ? 3 : 8)
  for (const end of sides) {
    const z0 = end * axle,
      theta = seq(lite ? 6 : 20, 0, PI)
    all.push(...theta.map((t) => z0 - A * cos(t)), ...extras.filter((z) => abs(z - z0) < A))
    for (const s of sides) {
      tyre(root, g, m, s, end, p)
      const rim = (a: number, [dr, d]: number[]) => {
        const phi = Math.max(0, Math.min(PI, a)),
          z = z0 - (A + dr) * cos(phi)
        const y = a < 0 || a > PI ? floor : R + (A + dr) * sin(phi)
        return side(s, z, (y - floor) / (shoulder(z) - floor), d)
      }
      const arc = [-1, ...theta, 4]
      sheet(
        g,
        m.black,
        arc,
        [
          [0, -0.307],
          [0, 0.007],
        ],
        rim,
        s > 0,
      )
      if (!lite) {
        sheet(
          g,
          m.paint,
          arc,
          [
            [0, 0.006],
            [0.009, 0.014],
            [0.032, 0.003],
          ],
          rim,
          s > 0,
        )
        sheet(g, m.black, theta, [0, A + 0.004], (t, r) => [s * 0.598, R + r * sin(t), z0 - r * cos(t)], s > 0)
        box(g, m.black, [s * 0.596, (floor + R) / 2, z0], [0.062, R - floor + 0.012, 2 * A + 0.009])
      }
    }
  }
  const zs = sorted(all)
  const low = (z: number) => {
    const d = Math.abs(Math.abs(z) - axle)
    return (R + (d < A - 1e-8 ? Math.sqrt(A * A - d * d) : 0) - floor) / (shoulder(z) - floor)
  }
  for (const s of sides) sheet(g, m.paint, zs, span, (z, t) => side(s, z, mix(low(z), 1, t)), s > 0)
  for (const s of sides) {
    for (const [a, b] of [
      [-L, -axle - A],
      [-axle + A, axle - A],
      [axle + A, L],
    ])
      sheet(
        g,
        m.black,
        zs.filter((z) => z >= a - 1e-7 && z <= b + 1e-7),
        [0, 1],
        (z, t) => {
          const [x, y, q] = side(s, z, 0)
          return [
            mix(0.534 * s, x, t),
            y + 0.005 * (1 - t),
            mix(z - Math.sign(z) * 0.148 * ease((abs(z) - L + 0.31) / 0.31), q, t),
          ]
        },
        s > 0,
      )
  }
  box(g, m.black, [0, floor + 0.026, 0], [1.19, 0.052, 2 * L - 0.383])
  for (const end of sides) {
    const rows = zs.filter((z) => (end > 0 ? z >= front : z <= rear))
    sheet(g, m.paint, rows, cross, deck)
    const mid = low(end * L)
    const sections = [...lower.slice(0, -1).map((t) => mid * t), ...span.map((t) => mix(mid, 1, t))]
    sheet(g, m.paint, cross, sections, (u, t) => face(end, u, t), end < 0)
    if (!lite) {
      for (const s of sides) {
        const seam = (z: number, v: number) =>
          deck(z, s * (0.791 + v - 0.191 * ease((abs(z) - 1.362) / 0.873)), 0.0027)
        sheet(g, m.gloss, rows, [-0.005, 0.005], seam, s < 0)
      }
      sheet(
        g,
        m.black,
        cross,
        [0, 0.169],
        (x, d) => {
          const [u, y, z] = face(end, x, 0)
          return [u, y + 0.13 * d, z - d * end]
        },
        end > 0,
      )
    }
    valance(g, m, p, end)
  }
  cabinAndGlass(
    g,
    m,
    p,
    zs.filter((z) => z >= rear && z <= front),
  )
  if (!lite) flanks(g, m, p)
  else
    for (const s of sides) {
      const z = front - (estate ? 0.359 : 0.226)
      const mirror = ([w, dy]: number[], t: number) => [
        s * (0.972 + w * cos(t)),
        shoulder(z) + 0.078 + dy,
        z - 0.069 + w * 0.49 * sin(t),
      ]
      sheet(
        g,
        m.gloss,
        [
          [0, -0.049],
          [0.12, -0.014],
          [0.12, 0.007],
        ],
        seq(6, 0, 2 * PI),
        mirror,
        s < 0,
      )
      sheet(
        g,
        m.paint,
        [
          [0.12, 0.007],
          [0.109, 0.039],
          [0, 0.058],
        ],
        seq(6, 0, 2 * PI),
        mirror,
        s < 0,
      )
      box(g, m.gloss, [s * 0.87, shoulder(z) + 0.034, z - 0.03], [0.131, 0.042, 0.06], [0, 0, s * 0.54])
      sheet(g, m.black, [-axle + A, 0, axle - A], [0, 0.073], (z, t) => side(s, z, t, 0.016), s > 0)
      const handles = estate ? [-0.915, -0.091] : [-0.628]
      for (const z of handles) box(g, m.smoke, side(s, z, 0.75, 0.012), [0.018, 0.031, 0.153])
      for (const z of [...handles.map((x) => x - 0.125), estate ? 0.91 : 0.487]) {
        sheet(
          g,
          m.gloss,
          [z - 0.007, z + 0.007],
          [0.121, 0.256, 0.712, 0.813],
          (z, t) => side(s, z, t, 0.011),
          s > 0,
        )
      }
    }
}

function flanks(g: T.Group, m: CarPalette, { estate, axle, A, side, deck, front, shoulder }: Bodywork) {
  for (const s of sides) {
    const trim = (mat: T.Material, rows: number[][], d: number) =>
      sheet(g, mat, rows, [0, 1], ([z, a, b], t) => side(s, z, mix(a, b, t), d), s > 0)
    const aft = estate ? -axle + A + 0.073 : -0.806
    const fwd = estate ? 0.929 : 0.471
    const seams: ((t: number) => number)[] = [
      (t) => aft - (estate ? 0.403 : 0.081) * ease((t - 0.506) / 0.492) + 0.048 * (1 - t) ** 8,
      (t) => fwd + 0.055 * t,
    ]
    if (estate) seams.push((t) => -0.217 - 0.071 * t)
    for (const curve of seams)
      sheet(g, m.gloss, seq(22, 0.111, 1), [-0.0045, 0.0045], (t, d) => side(s, curve(t) + d, t, 0.004), s < 0)
    trim(
      m.gloss,
      seq(16, aft + 0.042, fwd).map((z) => [z, 0.108, 0.122]),
      0.004,
    )
    trim(
      m.smoke,
      seq(18, -axle + A, axle - A).map((z) => [z, 0, 0.065]),
      0.017,
    )
    trim(
      estate ? m.alloy : m.gloss,
      seq(18, -axle + A, axle - A).map((z) => [z, 0.037, 0.065]),
      0.023,
    )
    for (const z of estate ? [-0.915, -0.091] : [-0.628]) {
      const [x, y] = side(s, z, 0.777)
      pod(g, m.gloss, [x, y, z], [0.012, 0.026, 0.104], [0, 0, 0], 8)
      box(g, m.alloy, [x + 0.013 * s, y + 0.006, z], [0.014, 0.024, 0.156])
    }
    if (!estate) {
      trim(
        m.gloss,
        [
          [0.536, 0.63, 0.653],
          [0.64, 0.392, 0.667],
          [0.766, 0.334, 0.66],
          [0.824, 0.379, 0.639],
        ],
        0.013,
      )
      for (const t of [0.46, 0.523, 0.591]) {
        trim(
          m.smoke,
          [
            [0.644, t + 0.031, t + 0.055],
            [0.708, t, t + 0.032],
            [0.805, t + 0.003, t + 0.032],
          ],
          0.037,
        )
        trim(
          m.alloy,
          [
            [0.644, t + 0.041, t + 0.048],
            [0.708, t + 0.017, t + 0.023],
            [0.805, t + 0.016, t + 0.026],
          ],
          0.039,
        )
      }
      for (const z of seq(5, 0.92, 1.213))
        sheet(g, m.gloss, [z, z + 0.018], [0.344, 0.477, 0.556], (z, u) => deck(z, u * s, 0.003), s < 0)
    } else {
      trim(
        m.alloy,
        seq(24, -1.936, 1.42).map((z) => [z, 0.844, 0.858]),
        0.005,
      )
      // A recessed rear-side fuel door and a high light-catching crease.
      if (s < 0)
        sheet(
          g,
          m.gloss,
          seq(28, 0, 2 * PI),
          [0.098, 0.106],
          (a, r) => side(s, -1.873 + r * cos(a), 0.683 + r * 1.177 * sin(a), 0.005),
          s < 0,
        )
      trim(
        m.smoke,
        seq(12, -0.938, 0.934).map((z) => [z, 0.173, 0.203]),
        0.008,
      )
      trim(
        m.alloy,
        seq(12, -0.938, 0.934).map((z) => [z, 0.194, 0.204]),
        0.013,
      )
    }
    const z = front - (estate ? 0.359 : 0.226),
      y = shoulder(z) + 0.078
    pipe(g, m.gloss, [side(s, z + 0.017, 0.986), [s * 0.916, y, z - 0.061]], 0.024, 2, 8)
    pod(g, m.gloss, [s * 0.973, y, z - 0.069], [0.124, 0.062, 0.066], [0, -s * 0.25, 0])
    pod(g, m.paint, [s * 0.973, y + 0.016, z - 0.061], [0.122, 0.058, 0.066], [0, -s * 0.25, 0])
    pod(g, m.alloy, [s * 0.975, y, z - 0.124], [0.096, 0.043, 0.013], [0, -s * 0.25, 0], 10)
    if (estate) box(g, m.led, [s * 1.016, y - 0.009, z + 0.002], [0.091, 0.009, 0.012], [0, s * 0.271, 0])
  }
}

export const lightSavia = (root: T.Group) => coach(root, false, true)
export const lightMarea = (root: T.Group) => coach(root, true, true)
export const solCars: Definition[] = [
  ['costa-savia', 'Savia roadster', 'Vehicles', (g) => coach(g, false)],
  ['costa-marea', 'Marea touring wagon', 'Vehicles', (g) => coach(g, true)],
]
