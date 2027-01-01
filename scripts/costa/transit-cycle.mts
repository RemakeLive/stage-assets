import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
import * as T from 'three'
import { group, mesh, box, cyl, beam, finish } from './street-kit.mjs'
import { sides, series, mat as m, tube, sheet, PI, sin, cos } from './transit-kit.mjs'

const hide = finish('Cognac saddle', 0x894528, 0.52, 0, 'leather')
const cloth = finish('Olive canvas', 0x77774e, 0.81, 0, 'linen')
const tail = finish('Ruby reflector', 0xac1225, 0.18, 0.18, null, { emissive: 0x8b150e })
const wheelY = 0.349,
  rear = -0.529,
  front = 0.53
const spin = (
  g: CostaObject3D,
  mat: CostaMaterial,
  x: number,
  y: number,
  z: number,
  r: number,
  w: number,
  n = 16,
) => {
  const o = cyl(g, mat, x, y, z, r, w, r, n)
  o.rotation.x = PI / 2
}

function wheels(g: CostaObject3D) {
  for (const x of [front, rear]) {
    mesh(g, m.rubber, new T.TorusGeometry(0.327, 0.022, 8, 44), x, wheelY, 0)
    const ring = (mat: CostaMaterial, path: number[], profile: number[][]) =>
      sheet(g, mat, path, profile, (a, [r, z]) => [x + r * cos(a), wheelY + r * sin(a), z])
    const path = series(44, 0, 2 * PI)
    ring(m.steel, path, [
      [0.307, 0.013],
      [0.297, 0.011],
      [0.29, 0],
      [0.297, -0.011],
      [0.307, -0.013],
    ])
    for (const s of sides)
      ring(m.paper, path, [
        [0.318, 0.02 * s],
        [0.322, 0.022 * s],
      ])
    spin(g, m.steel, x, wheelY, 0, 0.021, 0.101)
    for (const s of sides) {
      spin(g, m.dark, x, wheelY, 0.041 * s, 0.034, 0.008)
      spin(g, m.steel, x, wheelY, 0.064 * s, 0.015, 0.012, 6)
    }
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12,
        b = a + (i % 2 ? 0.417 : -0.417)
      beam(
        g,
        m.steel,
        [x + 0.029 * cos(b), wheelY + 0.029 * sin(b), i % 2 ? 0.041 : -0.041],
        [x + 0.293 * cos(a), wheelY + 0.293 * sin(a), 0],
        0.00172,
        0.00172,
        4,
      )
    }
    beam(g, m.dark, [x, wheelY - 0.291, 0], [x, wheelY - 0.269, 0], 0.0042)
    for (const a of [0.083, 0.083 + PI]) {
      box(
        g,
        m.orange,
        x + 0.232 * cos(a),
        wheelY + 0.232 * sin(a),
        0,
        0.021,
        0.074,
        0.008,
        0.003,
      ).rotation.z = a
    }
    // Rolled-edge mudguards, stay bridges, rubber flap and brake light.
    const sweep = series(24, x === rear ? 0.31 : 0.965, x === rear ? 3.337 : 3.552)
    ring(m.ocean, sweep, [
      [0.352, -0.032],
      [0.365, -0.029],
      [0.371, -0.012],
      [0.371, 0.012],
      [0.365, 0.029],
      [0.352, 0.032],
    ])
    for (const s of sides) {
      for (const a of x === rear ? [2.14, 3.049] : [3.268]) {
        beam(
          g,
          m.steel,
          [x, wheelY, 0.054 * s],
          [x + 0.363 * cos(a), wheelY + 0.363 * sin(a), 0.026 * s],
          0.003,
          0.003,
          6,
        )
      }
    }
    const a = sweep.at(-1)!
    box(
      g,
      m.rubber,
      x + 0.364 * cos(a) + 0.009,
      wheelY + 0.364 * sin(a) - 0.038,
      0,
      0.013,
      0.082,
      0.063,
    ).rotation.z = a - PI
  }
  box(g, tail, -0.899, 0.399, 0, 0.018, 0.046, 0.047, 0.006)
}

function frame(g: CostaObject3D) {
  const axle = [-0.104, 0.298, 0],
    seat = [-0.244, 0.815, 0],
    crown = [0.377, 0.797, 0]
  beam(g, m.orange, axle, seat, 0.018, 0.016, 12)
  beam(g, m.steel, seat, [-0.268, 0.919, 0], 0.012, 0.012, 12)
  tube(g, m.orange, [axle, [0.041, 0.395, 0], [0.168, 0.587, 0], [0.246, 0.69, 0], crown], 0.022, 12, 12)
  tube(
    g,
    m.orange,
    [
      [-0.206, 0.69, 0],
      [0.058, 0.724, 0],
      [0.241, 0.807, 0],
      [0.361, 0.845, 0],
    ],
    0.016,
    10,
    10,
  )
  const top = [0.347, 0.88, 0]
  beam(g, m.orange, [0.408, 0.699, 0], top, 0.024, 0.022, 12)
  beam(g, m.steel, [0.394, 0.735, 0], [0.403, 0.699, 0], 0.026, 0.026, 12)
  beam(g, m.dark, [0.347, 0.878, 0], [0.329, 0.929, 0], 0.021, 0.018, 12)
  beam(g, m.steel, [0.332, 0.91, 0], [0.37, 0.972, 0], 0.014, 0.014)
  for (const s of sides) {
    const a = [rear, wheelY, 0.054 * s]
    beam(g, m.orange, [-0.104, 0.298, 0.028 * s], a, 0.012, 0.009)
    beam(g, m.orange, [-0.225, 0.752, 0.012 * s], a, 0.011, 0.008)
    tube(
      g,
      m.orange,
      [
        [front, wheelY, 0.054 * s],
        [0.475, 0.421, 0.054 * s],
        [0.402, 0.656, 0.043 * s],
        [0.396, 0.71, 0.017 * s],
      ],
      0.012,
      9,
    )
    spin(g, m.steel, rear, wheelY, 0.054 * s, 0.014, 0.012, 8)
  }
  // The saddle widens behind the seatpost and narrows toward the stem.
  for (const s of sides)
    beam(g, m.steel, [-0.351, 0.914, 0.043 * s], [-0.152, 0.922, 0.012 * s], 0.005, 0.005, 6)
  const saddle = [
    [-0.392, 0.047, 0.943],
    [-0.378, 0.073, 0.946],
    [-0.334, 0.082, 0.947],
    [-0.284, 0.079, 0.942],
    [-0.231, 0.046, 0.938],
    [-0.166, 0.025, 0.939],
    [-0.134, 0.016, 0.94],
  ]
  sheet(
    g,
    hide,
    saddle,
    [
      [-1, -0.019],
      [-0.938, 0.001],
      [-0.6, 0.014],
      [0, 0.018],
      [0.6, 0.014],
      [0.938, 0.001],
      [1, -0.019],
    ],
    ([x, r, h], [s, dy]) => [x, h + dy, r * s],
    true,
  )
  for (const [x, r, h] of [saddle[0], saddle.at(-1)!])
    box(g, hide, x, h - 0.003, 0, 0.011, 0.031, 2 * r, 0.004)
  // Bowed handlebars and brake cables routed to each caliper.
  const bar = [
    [0.202, 1.021, -0.303],
    [0.278, 1.007, -0.197],
    [0.364, 0.979, -0.124],
    [0.37, 0.971, 0],
    [0.364, 0.979, 0.124],
    [0.278, 1.007, 0.197],
    [0.202, 1.021, 0.303],
  ]
  tube(g, m.steel, bar, 0.012, 20, 10)
  for (const s of sides) {
    beam(g, hide, [0.202, 1.021, -0.303 * s], [0.272, 1.008, -0.203 * s], 0.018, 0.017, 10)
    beam(g, m.dark, [0.274, 1.008, -0.2 * s], [0.291, 1.006, -0.182 * s], 0.018, 0.018)
    beam(g, m.dark, [0.28, 1.002, -0.191 * s], [0.283, 1.011, -0.287 * s], 0.007, 0.004)
    tube(
      g,
      m.dark,
      [
        [0.288, 1.003, -0.189 * s],
        [0.399, 0.933, -0.136 * s],
        [0.435, 0.822, -0.059 * s],
        [0.374, 0.78, -0.035 * s],
      ],
      0.0034,
      12,
      5,
    )
  }
  beam(g, m.dark, [0.326, 0.987, 0.148], [0.324, 1.014, 0.135], 0.009)
  cyl(g, m.brass, 0.324, 1.018, 0.135, 0.025, 0.009, 0.024, 14)
  cyl(g, m.brass, 0.324, 1.028, 0.135, 0.024, 0.012, 0.014, 14)
  for (const s of sides) {
    beam(g, m.dark, [0.431, 0.627, 0.044 * s], [0.413, 0.691, 0.038 * s], 0.006)
    box(g, m.dark, 0.437, 0.628, 0.021 * s, 0.041, 0.012, 0.018)
  }
  tube(
    g,
    m.dark,
    [
      [0.584, 0.737, 0],
      [0.435, 0.763, 0],
      [0.393, 0.704, 0],
    ],
    0.006,
    6,
  )
  beam(g, m.dark, [0.539, 0.753, 0], [0.598, 0.753, 0], 0.036, 0.044, 14)
  beam(g, m.diffuser, [0.599, 0.753, 0], [0.61, 0.753, 0], 0.037, 0.036, 14)
}
function drive(g: CostaObject3D) {
  spin(g, m.dark, -0.104, 0.298, 0, 0.035, 0.114)
  spin(g, m.dark, -0.104, 0.298, 0.061, 0.088, 0.009, 28)
  spin(g, m.steel, -0.104, 0.298, 0.067, 0.079, 0.006, 28)
  spin(g, m.dark, rear, wheelY, 0.059, 0.043, 0.012)
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5
    spin(g, m.dark, -0.104 + 0.051 * cos(a), 0.298 + 0.051 * sin(a), 0.071, 0.018, 0.003, 10)
  }
  for (const s of sides) {
    const end = [-0.104 + 0.114 * s, 0.298 - 0.106 * s, 0.081 * s]
    beam(g, m.steel, [-0.104, 0.298, 0.077 * s], end, 0.014, 0.011, 8)
    spin(g, m.dark, end[0], end[1], 0.121 * s, 0.008, 0.101)
    box(g, m.dark, end[0], end[1], 0.132 * s, 0.072, 0.017, 0.086)
    box(g, m.orange, end[0] - 0.036, end[1], 0.132 * s, 0.006, 0.009, 0.057)
    beam(
      g,
      m.dark,
      [rear, wheelY + 0.043 * s, 0.064],
      [-0.104, 0.298 + 0.088 * s, 0.064],
      0.004,
      0.004,
      5,
    )
  }
  spin(g, m.steel, -0.104, 0.298, 0.086, 0.018, 0.015, 8)
}

function pannier(g: CostaObject3D) {
  for (const s of sides) {
    tube(
      g,
      m.dark,
      [
        [rear, wheelY, 0.069 * s],
        [-0.764, 0.692, 0.076 * s],
        [-0.742, 0.736, 0.073 * s],
        [-0.327, 0.736, 0.073 * s],
        [-0.294, 0.71, 0.073 * s],
        [rear, wheelY, 0.069 * s],
      ],
      0.005,
      16,
      6,
    )
    beam(g, m.dark, [-0.279, 0.71, 0.064 * s], [-0.216, 0.719, 0.012 * s], 0.005)
  }
  for (const x of [-0.695, -0.611, -0.523, -0.426, -0.35])
    beam(g, m.dark, [x, 0.738, -0.074], [x, 0.738, 0.074], 0.006)
  const bag = group(g, 'Waxed pannier', -0.568, 0.534, 0.166)
  const outline = [
    [-0.91, -1],
    [0.91, -1],
    [1, -0.77],
    [1, 0.77],
    [0.91, 1],
    [-0.91, 1],
    [-1, 0.77],
    [-1, -0.77],
    [-0.91, -1],
  ]
  sheet(
    bag,
    cloth,
    outline,
    [
      [-0.169, 0.107, 0.053],
      [-0.147, 0.119, 0.064],
      [0.108, 0.153, 0.069],
      [0.153, 0.129, 0.059],
    ],
    ([x, z], [y, w, d]) => [x * w, y, z * d],
    true,
  )
  box(bag, hide, 0, -0.163, 0, 0.214, 0.016, 0.108, 0.006)
  box(bag, cloth, 0, 0.161, 0.002, 0.317, 0.038, 0.129, 0.017)
  box(bag, cloth, 0, 0.103, 0.067, 0.299, 0.119, 0.021, 0.009)
  for (const s of sides) {
    box(bag, hide, 0.083 * s, 0.036, 0.082, 0.023, 0.261, 0.008).rotation.x = 0.047
    box(bag, m.brass, 0.083 * s, 0.058, 0.089, 0.032, 0.034, 0.009)
    box(bag, hide, 0.083 * s, 0.058, 0.095, 0.014, 0.017, 0.005)
    box(bag, hide, 0.083 * s, 0.177, -0.034, 0.022, 0.014, 0.239)
    box(bag, hide, 0.083 * s, 0.192, -0.117, 0.022, 0.046, 0.012)
  }
  for (const x of [-0.093, 0.093]) {
    box(bag, hide, x, 0.164, -0.092, 0.028, 0.109, 0.012)
    box(bag, m.brass, x, 0.128, -0.088, 0.032, 0.014, 0.024)
  }
  box(bag, m.paper, 0, -0.071, 0.068, 0.071, 0.015, 0.009)
}

export function bicycle(root: CostaGroup) {
  const stand = group(root, 'Steel staple', 0, 0, -0.192)
  tube(
    stand,
    m.steel,
    [
      [-0.414, 0.01, 0],
      [-0.414, 0.613, 0],
      [-0.396, 0.718, 0],
      [-0.303, 0.751, 0],
      [0.303, 0.751, 0],
      [0.396, 0.718, 0],
      [0.414, 0.613, 0],
      [0.414, 0.01, 0],
    ],
    0.024,
    30,
    12,
  )
  for (const x of [-0.414, 0.414]) {
    cyl(stand, m.dark, x, 0.011, 0, 0.092, 0.022, 0.092, 16)
    cyl(stand, m.steel, x, 0.028, 0, 0.045, 0.024, 0.034, 12)
    for (const dx of [-0.065, 0.065]) cyl(stand, m.steel, x + dx, 0.024, 0, 0.009, 0.01, 0.009, 6)
  }
  const cycle = group(root, 'Marigold commuter')
  wheels(cycle)
  frame(cycle)
  drive(cycle)
  pannier(cycle)
  tube(
    cycle,
    m.rubber,
    [
      [-0.105, 0.654, 0.034],
      [-0.105, 0.654, -0.179],
      [-0.105, 0.686, -0.232],
      [-0.105, 0.777, -0.226],
      [-0.105, 0.804, -0.189],
      [-0.105, 0.805, 0.034],
    ],
    0.011,
    12,
  )
  beam(cycle, m.dark, [-0.105, 0.637, 0.034], [-0.105, 0.819, 0.034], 0.019, 0.019, 10)
  beam(cycle, m.orange, [-0.105, 0.711, 0.034], [-0.105, 0.732, 0.034], 0.021, 0.021, 10)
}
