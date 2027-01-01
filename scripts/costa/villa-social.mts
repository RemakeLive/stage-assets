import type { Object3D as CostaObject3D } from 'three'
import * as T from 'three'
import {
  m,
  pi,
  group,
  mesh,
  box,
  cyl,
  lathe,
  beam,
  curve,
  soft,
  books,
  vase,
  globe,
} from './villa-kit.mjs'

function rug(g: CostaObject3D, x: number, z: number, w: number, d: number) {
  box(g, m.canvas, x, 0.009, z, w, 0.018, d, 0.009)
  box(g, m.wool, x, 0.019, z, w - 0.08, 0.005, d - 0.08)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      box(
        g,
        j === 1 ? m.clay : m.canvas,
        x + s * (w / 2 - 0.125 - j * 0.054),
        0.022,
        z,
        0.028,
        0.003,
        d - 0.12,
      )
      box(g, m.canvas, x, 0.022, z + s * (d / 2 - 0.12 - j * 0.043), w - 0.55, 0.003, 0.019)
    }
  }
}

function strelitzia(g: CostaObject3D, x: number, z: number) {
  const pot = group(g, 'Bird of paradise', x, 0, z)
  lathe(
    pot,
    m.stone,
    0,
    0,
    0,
    [
      [0, 0],
      [0.165, 0],
      [0.216, 0.046],
      [0.253, 0.398],
      [0.25, 0.432],
      [0.219, 0.432],
      [0.217, 0.389],
      [0, 0.389],
    ],
    24,
  )
  cyl(pot, m.walnut, 0, 0.397, 0, 0.215, 0.014)
  // Curved blades with a raised midrib, arching out from the rhizome.
  for (let i = 0; i < 13; i++) {
    const leaf = group(pot, 'Leaf', 0, 0.399, 0, i * 2.4)
    const h = 0.32 + 0.054 * i,
      r = 0.23 - 0.012 * i
    beam(leaf, m.olive, [0.067, 0, 0], [r, h, 0], 0.01, 0.007, 6)
    const geo = new T.PlaneGeometry(1, 1, 3, 8)
    const p = geo.attributes.position
    for (let j = 0; j <= 8; j++)
      for (let k = 0; k < 4; k++) {
        const u = j / 8,
          v = k - 1.5
        const w = 0.006 + 0.091 * Math.sin(pi * u) ** 0.67
        const x = r + (0.289 - 0.011 * i) * u + 0.094 * u * u
        const y = h + 0.489 * u - (0.526 - 0.032 * i) * u * u + 0.19 * w * Math.abs(v)
        p.setXYZ(j * 4 + k, x, y, v * w + 0.028 * Math.sin(7 * u))
      }
    geo.computeVertexNormals()
    mesh(leaf, i % 4 ? m.sage : m.olive, geo, 0, 0, 0)
  }
}

export function lounge(g: CostaObject3D) {
  rug(g, 0, 0.15, 3.87, 2.8)
  const sofa = group(g, 'Deep sofa', 0, 0, -1.146)
  for (const x of [-1.35, 0, 1.35])
    for (const z of [-0.32, 0.32]) cyl(sofa, m.frame, x, 0.062, z, 0.032, 0.124, 0.044, 8)
  box(sofa, m.walnut, 0, 0.148, 0, 3.33, 0.09, 0.923, 0.032)
  box(sofa, m.wool, 0, 0.224, 0, 3.37, 0.138, 0.948, 0.055)
  box(sofa, m.wool, 0, 0.471, -0.371, 3.31, 0.55, 0.217, 0.104)
  for (const s of [-1, 1]) box(sofa, m.wool, s * 1.571, 0.43, 0.028, 0.25, 0.453, 0.948, 0.102)
  for (const x of [-0.952, 0, 0.952]) {
    box(sofa, m.linen, x, 0.365, 0.097, 0.943, 0.184, 0.803, 0.087)
    box(sofa, m.linen, x, 0.636, -0.218, 0.952, 0.5, 0.2, 0.09).rotation.x = -0.19
    curve(
      sofa,
      m.canvas,
      [
        [x - 0.46, 0.342, 0.44],
        [x - 0.42, 0.344, 0.495],
        [x, 0.344, 0.499],
        [x + 0.42, 0.344, 0.495],
        [x + 0.46, 0.342, 0.44],
      ],
      0.004,
      10,
    )
  }
  for (const [x, mat, angle] of [
    [-1.163, m.rust, -0.19],
    [-0.773, m.moss, 0.17],
    [1.175, m.blue, 0.21],
  ] as const) {
    const o = soft(sofa, mat, x, 0.67, 0.047, 0.496, 0.471, 0.237)
    o.rotation.set(-0.23, angle, angle)
  }
  // Oval stone table, ribbed plinth and turned side stool.
  const table = group(g, 'Limestone table', -0.18, 0.021, 0.172, 0.048)
  for (const x of [-0.41, 0.41]) {
    cyl(table, m.walnut, x, 0.138, 0, 0.172, 0.276, 0.172, 24)
    for (let i = 0; i < 16; i++) {
      const a = (i * pi) / 8
      box(
        table,
        m.oak,
        x + 0.174 * Math.sin(a),
        0.138,
        0.174 * Math.cos(a),
        0.039,
        0.273,
        0.013,
      ).rotation.y = a
    }
  }
  const top = lathe(
    table,
    m.stone,
    0,
    0.273,
    0,
    [
      [0, 0],
      [0.43, 0],
      [0.454, 0.016],
      [0.454, 0.065],
      [0.443, 0.076],
      [0, 0.076],
    ],
    36,
  )
  top.scale.x = 1.826
  vase(table, -0.279, 0.349, -0.056, m.clay, 0.79, 3)
  books(table, 0.338, 0.349, 0.04, 2, 0.21)
  lathe(
    g,
    m.moss,
    1.222,
    0.022,
    0.742,
    [
      [0, 0],
      [0.303, 0],
      [0.361, 0.051],
      [0.369, 0.29],
      [0.374, 0.341],
      [0.343, 0.397],
      [0.209, 0.414],
      [0, 0.415],
    ],
    24,
  )
  cyl(g, m.brass, 1.222, 0.334, 0.742, 0.372, 0.012, 0.373, 24)
  // Offset reading lamp on a weighted plinth.
  const lamp = group(g, 'Reading light', -1.848, 0, -0.633)
  cyl(lamp, m.basalt, 0, 0.037, 0, 0.174, 0.074, 0.141, 20)
  curve(
    lamp,
    m.brass,
    [
      [0, 0.066, 0],
      [0, 1.35, 0],
      [0, 1.52, 0.04],
      [0, 1.541, 0.16],
      [0, 1.493, 0.388],
    ],
    0.015,
  )
  cyl(lamp, m.frame, 0, 1.479, 0.38, 0.069, 0.08, 0.032)
  cyl(lamp, m.rust, 0, 1.4, 0.38, 0.173, 0.128, 0.079)
  globe(lamp, 0, 1.336, 0.38, 0.073)
  strelitzia(g, 1.989, 1.729)
  const console = group(g, 'Sofa console', 0, 0, -1.863)
  for (const x of [-1.176, 1.176])
    for (const z of [-0.123, 0.123]) cyl(console, m.frame, x, 0.359, z, 0.019, 0.718, 0.019, 8)
  box(console, m.walnut, 0, 0.192, 0, 2.482, 0.045, 0.336, 0.01)
  box(console, m.oak, 0, 0.628, 0, 2.495, 0.133, 0.339, 0.012)
  box(console, m.stone, 0, 0.714, 0, 2.531, 0.042, 0.372, 0.009)
  for (const x of [-0.818, 0, 0.818]) {
    box(console, m.walnut, x, 0.631, -0.172, 0.804, 0.112, 0.017, 0.006)
    box(console, m.brass, x, 0.631, -0.189, 0.161, 0.013, 0.021)
  }
  books(console, -0.629, 0.215, 0.006, 4, 0.12)
  books(console, -0.242, 0.215, -0.023, 3, -0.05)
  books(console, 0.517, 0.735, 0.007, 2, 0.13)
  vase(console, -0.834, 0.735, 0, m.art, 0.921, 4)
  vase(console, -0.549, 0.735, 0.039, m.bone, 0.695)
}

// Bentwood armchair with four raked feet and a steam-bent back rail.
function chair(g: CostaObject3D, x: number, z: number, yaw = 0) {
  const seat = group(g, 'Bentwood chair', x, 0, z, yaw)
  for (const s of [-1, 1]) {
    for (const p of [-1, 1])
      beam(seat, m.walnut, [s * 0.197, 0.002676, p * 0.209], [s * 0.154, 0.411, p * 0.154], 0.016, 0.026)
    beam(seat, m.walnut, [s * 0.154, 0.38, -0.172], [s * 0.19, 0.744, -0.203], 0.023, 0.017)
    box(seat, m.oak, s * 0.166, 0.366, 0, 0.034, 0.041, 0.36)
  }
  box(seat, m.oak, 0, 0.393, 0, 0.44, 0.046, 0.442, 0.022)
  box(seat, m.moss, 0, 0.437, 0.004, 0.439, 0.057, 0.44, 0.026)
  const rail = [
    [-0.244, 0.729, -0.093],
    [-0.193, 0.752, -0.205],
    [0, 0.765, -0.257],
    [0.193, 0.752, -0.205],
    [0.244, 0.729, -0.093],
  ]
  for (const dy of [-0.057, 0, 0.057]) {
    curve(
      seat,
      m.oak,
      rail.map(([x, y, z]) => [x, y + dy, z]),
      0.029,
      14,
    )
    for (const s of [-1, 1])
      beam(
        seat,
        m.oak,
        [s * 0.244, 0.729 + dy, -0.093],
        [s * 0.245, 0.728 + dy, -0.091],
        0.029,
        0.028,
        6,
      )
  }
}
export function dining(g: CostaObject3D) {
  lathe(
    g,
    m.walnut,
    0,
    0,
    0,
    [
      [0, 0],
      [0.309, 0],
      [0.309, 0.053],
      [0.184, 0.231],
      [0.135, 0.584],
      [0.264, 0.693],
      [0, 0.693],
    ],
    24,
  )
  cyl(g, m.brass, 0, 0.055, 0, 0.308, 0.017, 0.299, 24)
  lathe(
    g,
    m.timber,
    0,
    0.686,
    0,
    [
      [0, 0],
      [0.649, 0],
      [0.707, 0.039],
      [0.71, 0.061],
      [0.699, 0.074],
      [0, 0.074],
    ],
    40,
  )
  for (let i = 0; i < 4; i++) {
    const a = pi * (0.25 + 0.5 * i)
    const person = group(g, 'Place setting', 0, 0, 0, a)
    chair(person, 0, 0.849, pi)
    lathe(
      person,
      m.bone,
      0,
      0.76,
      0.49,
      [
        [0, 0],
        [0.083, 0],
        [0.137, 0.018],
        [0.137, 0.025],
        [0.073, 0.012],
        [0, 0.012],
      ],
      16,
    )
    box(person, m.blue, 0.007, 0.787, 0.491, 0.083, 0.015, 0.17, 0.006)
    for (const s of [-1, 1]) {
      box(person, m.brass, s * 0.165, 0.766, 0.535, 0.014, 0.01, 0.143)
      box(person, m.brass, s * 0.165, 0.766, 0.43, 0.023, 0.007, 0.078)
    }
    cyl(person, m.glass, 0.177, 0.821, 0.328, 0.037, 0.12, 0.042, 12)
    cyl(person, m.mirror, 0.177, 0.819, 0.328, 0.04, 0.01, 0.04, 12)
  }
  vase(g, 0, 0.76, -0.031, m.bone, 0.963, 5)
}
function oven(g: CostaObject3D, x: number, y: number, z: number) {
  box(g, m.frame, x, y, z, 0.596, 0.595, 0.059, 0.009)
  box(g, m.dark, x, y - 0.024, z + 0.033, 0.522, 0.377, 0.018, 0.008)
  box(g, m.mirror, x, y - 0.032, z + 0.044, 0.439, 0.27, 0.006)
  box(g, m.frame, x, y + 0.087, z + 0.093, 0.505, 0.03, 0.036, 0.007)
  for (const s of [-1, 1]) {
    box(g, m.frame, x + s * 0.22, y + 0.087, z + 0.067, 0.029, 0.029, 0.038)
    cyl(g, m.brass, x + s * 0.205, y + 0.224, z + 0.046, 0.036, 0.032).rotation.x = pi / 2
  }
  box(g, m.lamp, x, y + 0.222, z + 0.031, 0.092, 0.028, 0.006)
}
export function kitchen(g: CostaObject3D) {
  // Built-in fridge, tower oven, pantry, and eight lower drawer units.
  const rear = group(g, 'Kitchen run', -7.01, 0, -4.753)
  box(rear, m.dark, 2.997, 0.429, 0.279, 5.994, 0.858, 0.558)
  box(rear, m.oak, 0.65, 1.311, 0.291, 1.3, 2.59, 0.582)
  for (const [y, h] of [
    [0.43, 0.798],
    [1.463, 1.252],
    [2.356, 0.515],
  ] as const)
    box(rear, m.walnut, 0.348, y, 0.606, 0.682, h, 0.044, 0.007)
  for (const y of [0.59, 1.15]) box(rear, m.brass, 0.633, y, 0.652, 0.026, 0.4, 0.055)
  for (const [y, h] of [
    [0.395, 0.726],
    [1.733, 0.721],
    [2.356, 0.515],
  ] as const)
    box(rear, m.oak, 0.995, y, 0.606, 0.592, h, 0.044, 0.007)
  oven(rear, 0.995, 1.065, 0.614)
  for (let i = 0; i < 8; i++) {
    const x = 1.595 + i * 0.586
    for (const [y, h] of [
      [0.258, 0.308],
      [0.536, 0.208],
      [0.756, 0.18],
    ] as const) {
      box(rear, m.oak, x, y, 0.579, 0.577, h, 0.042, 0.004)
      box(rear, m.brass, x, y + h / 2 - 0.033, 0.614, 0.204, 0.014, 0.038)
    }
    box(rear, m.timber, x, 2.174, 0.182, 0.581, 0.847, 0.353, 0.007)
    box(rear, m.frame, x, 1.758, 0.354, 0.283, 0.013, 0.031)
  }
  box(rear, m.lamp, 3.648, 1.744, 0.288, 4.606, 0.013, 0.034)
  box(rear, m.stone, 3.648, 0.879, 0.319, 4.696, 0.052, 0.638, 0.006)
  for (const i of [0, 1, 2]) {
    const x = 1.587 + i * 0.233
    cyl(rear, i === 1 ? m.canvas : m.bone, x, 1.009, 0.217, 0.084, 0.208)
    cyl(rear, m.timber, x, 1.122, 0.217, 0.09, 0.023)
    cyl(rear, m.walnut, x, 1.143, 0.217, 0.018, 0.023)
  }
  box(rear, m.frame, 3.43, 0.913, 0.311, 0.819, 0.018, 0.501, 0.008)
  for (const x of [3.23, 3.63])
    for (const z of [0.188, 0.436]) {
      cyl(rear, m.basalt, x, 0.925, z, 0.101, 0.007, 0.101, 20)
      cyl(rear, m.dark, x, 0.93, z, 0.093, 0.005, 0.093, 20)
    }
  lathe(
    rear,
    m.clay,
    3.23,
    0.934,
    0.187,
    [
      [0, 0],
      [0.083, 0],
      [0.11, 0.124],
      [0.101, 0.124],
      [0.09, 0.018],
      [0, 0.018],
    ],
    16,
  )
  cyl(rear, m.dark, 3.23, 1.062, 0.187, 0.112, 0.016, 0.076)
  cyl(rear, m.walnut, 3.23, 1.085, 0.187, 0.021, 0.034)
  vase(rear, 5.574, 0.905, 0.202, m.blue, 0.821, 4)

  // A real opening in the waterfall island top, with an inset sink and drain.
  const island = group(g, 'Waterfall island', -4.745, 0, -2.59)
  box(island, m.dark, 0, 0.325, -0.132, 2.735, 0.65, 0.618)
  box(island, m.walnut, 0, 0.377, -0.132, 2.809, 0.554, 0.699)
  box(island, m.walnut, 0, 0.744, 0.169, 0.791, 0.23, 0.093)
  box(island, m.walnut, 0, 0.744, -0.401, 0.791, 0.23, 0.172)
  for (const s of [-1, 1]) {
    box(island, m.stone, s * 1.436, 0.427, 0, 0.064, 0.854, 1.024, 0.007)
    box(island, m.stone, s * 0.924, 0.876, 0, 1.088, 0.056, 1.024, 0.005)
    box(island, m.walnut, s * 0.899, 0.752, -0.132, 1.012, 0.207, 0.699)
    box(island, m.frame, s * 0.372, 0.789, -0.095, 0.016, 0.23, 0.439)
    box(island, m.frame, 0, 0.789, -0.095 + s * 0.211, 0.729, 0.23, 0.016)
  }
  box(island, m.stone, 0, 0.876, -0.413, 0.76, 0.056, 0.198)
  box(island, m.stone, 0, 0.876, 0.318, 0.76, 0.056, 0.388)
  box(island, m.frame, 0, 0.665, -0.095, 0.782, 0.025, 0.455)
  cyl(island, m.mirror, 0, 0.682, -0.095, 0.046, 0.009)
  for (let i = 0; i < 6; i++)
    cyl(
      island,
      m.dark,
      0.025 * Math.cos((i * pi) / 3),
      0.687,
      -0.095 + 0.025 * Math.sin((i * pi) / 3),
      0.006,
      0.002,
      0.006,
      6,
    )
  cyl(island, m.frame, 0, 0.936, -0.403, 0.033, 0.064)
  curve(
    island,
    m.frame,
    [
      [0, 0.938, -0.403],
      [0, 1.198, -0.403],
      [0, 1.24, -0.35],
      [0, 1.24, -0.226],
      [0, 1.179, -0.173],
    ],
    0.017,
  )
  for (let i = 0; i < 39; i++) box(island, m.oak, -1.357 + i * 0.0714, 0.479, 0.219, 0.041, 0.749, 0.034)
  for (let j = 0; j < 4; j++)
    box(island, m.timber, -1.049 + j * 0.699, 0.468, -0.498, 0.692, 0.752, 0.035, 0.005)
  lathe(
    island,
    m.bone,
    0.978,
    0.904,
    0.048,
    [
      [0, 0],
      [0.095, 0],
      [0.204, 0.087],
      [0.199, 0.096],
      [0.091, 0.012],
      [0, 0.012],
    ],
    20,
  )
  for (let i = 0; i < 6; i++) {
    const a = (2 * pi * i) / 6
    globe(island, 0.978 + 0.095 * Math.cos(a), 0.981, 0.048 + 0.095 * Math.sin(a), 0.048).material =
      i % 2 ? m.umber : m.olive
  }
  for (const x of [-0.92, 0, 0.92]) {
    const stool = group(island, 'Counter stool', x, 0, 0.735)
    for (const s of [-1, 1])
      for (const p of [-1, 1])
        beam(stool, m.walnut, [s * 0.15, 0.001628, p * 0.15], [s * 0.106, 0.61, p * 0.106], 0.016, 0.026)
    for (const s of [-1, 1]) {
      beam(stool, m.brass, [-0.137, 0.186, s * 0.137], [0.137, 0.186, s * 0.137], 0.012)
      beam(stool, m.brass, [s * 0.137, 0.186, -0.137], [s * 0.137, 0.186, 0.137], 0.012)
    }
    cyl(stool, m.walnut, 0, 0.619, 0, 0.196, 0.036, 0.209, 20)
    cyl(stool, m.rust, 0, 0.657, 0, 0.208, 0.049, 0.196, 20)
  }
}
