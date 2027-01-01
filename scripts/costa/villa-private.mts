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
  artwork,
} from './villa-kit.mjs'

// Quilted runner folds down both sides, outlined by a contrasting bound edge.
function throwBlanket(g: CostaObject3D) {
  const throwMat = m.moss.clone()
  throwMat.name = 'Olive wool'
  throwMat.side = T.DoubleSide
  const vi = 32,
    vj = 12,
    blanket = new T.PlaneGeometry(1, 1, vi, vj)
  const p = blanket.attributes.position
  for (let i = 0; i <= vi; i++)
    for (let j = 0; j <= vj; j++) {
      const t = (i - vi / 2) / 12,
        u = j / vj
      const off = Math.max(0, Math.abs(t) - 1)
      const x = Math.sign(t) * (0.987 * Math.min(1, Math.abs(t)) + 0.104 * off)
      const y = 0.635 - 0.014 * t * t - 0.77 * off + 0.008 * Math.sin(34 * u + 1.6 * t)
      p.setXYZ(i + j * (vi + 1), x, y, 1.718 + 0.541 * u + 0.044 * t + 0.012 * Math.sin(i * 1.14))
    }
  blanket.computeVertexNormals()
  mesh(g, throwMat, blanket, 0, 0, 0)
  for (const j of [0, vj]) {
    const pts = Array.from({ length: vi + 1 }, (_, i) =>
      new T.Vector3().fromBufferAttribute(p, i + j * (vi + 1)).toArray(),
    )
    curve(g, m.canvas, pts, 0.007, 36)
  }
}

export function bedroom(g: CostaObject3D) {
  const bed = group(g, 'Platform bed', 4.09, 0, 0.086)
  box(bed, m.canvas, 0.126, 0.009, 1.976, 2.97, 0.018, 2.38, 0.009)
  for (const s of [-1, 1]) {
    box(bed, m.wool, 0.126 + s * 1.41, 0.02, 1.976, 0.033, 0.004, 2.38)
    box(bed, m.wool, 0.126, 0.02, 1.976 + s * 1.118, 2.83, 0.004, 0.034)
  }
  box(bed, m.walnut, 0, 0.653, 0.038, 3.38, 1.306, 0.072, 0.013)
  for (let j = 0; j < 46; j++)
    box(bed, j % 7 ? m.oak : m.timber, (j - 22.5) * 0.073, 0.658, 0.084, 0.047, 1.29, 0.03)
  box(bed, m.moss, 0, 0.697, 0.14, 1.908, 0.951, 0.142, 0.067)
  box(bed, m.walnut, 0, 0.124, 1.213, 1.689, 0.247, 1.927)
  box(bed, m.oak, 0, 0.259, 1.241, 2.025, 0.131, 2.194, 0.026)
  box(bed, m.linen, 0, 0.417, 1.238, 1.849, 0.21, 2.054, 0.054)
  box(bed, m.wool, 0, 0.547, 1.555, 1.931, 0.117, 1.495, 0.057)
  box(bed, m.linen, 0, 0.601, 0.914, 1.918, 0.102, 0.284, 0.051)
  throwBlanket(bed)
  for (const s of [-1, 1]) {
    soft(bed, m.linen, s * 0.477, 0.731, 0.43, 0.868, 0.56, 0.307).rotation.x = -0.24
    soft(bed, s < 0 ? m.rust : m.blue, s * 0.377, 0.71, 0.675, 0.627, 0.337, 0.248).rotation.set(
      -0.19,
      0.06 * s,
      0.08 * s,
    )
    const night = group(bed, 'Nightstand', s * 1.354, 0, 0.339)
    box(night, m.dark, 0, 0.285, 0, 0.518, 0.46, 0.408)
    box(night, m.stone, 0, 0.536, 0, 0.585, 0.052, 0.481, 0.012)
    for (const y of [0.172, 0.392]) {
      box(night, m.oak, 0, y, 0.214, 0.53, 0.21, 0.037, 0.008)
      box(night, m.brass, 0, y + 0.056, 0.243, 0.13, 0.013, 0.034)
    }
    // Projected opal wall sconces on brass backplates.
    cyl(night, m.brass, 0, 1.095, -0.223, 0.091, 0.045).rotation.x = pi / 2
    beam(night, m.brass, [0, 1.094, -0.209], [0, 1.094, -0.038], 0.016)
    globe(night, 0, 1.094, 0.02, 0.115)
    if (s < 0) books(night, 0, 0.562, 0.016, 2, 0.12)
    else vase(night, 0.065, 0.562, -0.025, m.clay, 0.677, 3)
  }
  artwork(bed, 0, 2.079, 0.021, 1.257, 1.217)
  const robes = group(g, 'Wardrobe', 1.789, 0, 2.876, pi / 2)
  box(robes, m.walnut, 0, 1.349, 0.286, 2.168, 2.698, 0.572)
  for (const x of [-0.81, -0.27, 0.27, 0.81]) {
    box(robes, m.timber, x, 1.355, 0.58, 0.532, 2.631, 0.031, 0.006)
    box(robes, m.brass, x - Math.sign(x) * 0.215, 1.123, 0.615, 0.017, 0.537, 0.047)
  }
  const bureau = group(g, 'Chest of drawers', 7.074, 0, 1.228, -pi / 2)
  box(bureau, m.walnut, 0, 0.361, 0.235, 1.53, 0.657, 0.469, 0.009)
  for (const x of [-0.379, 0.379])
    for (const y of [0.176, 0.37, 0.564]) {
      box(bureau, m.oak, x, y, 0.481, 0.747, 0.187, 0.04, 0.006)
      box(bureau, m.brass, x, y, 0.513, 0.154, 0.012, 0.026)
    }
  box(bureau, m.stone, 0, 0.702, 0.247, 1.559, 0.047, 0.524, 0.011)
  books(bureau, -0.5, 0.726, 0.222)
  vase(bureau, 0.439, 0.726, 0.245, m.art, 1.234, 5)
  for (const [mat, r, z] of [
    [m.brass, 0.486, 0.026],
    [m.mirror, 0.459, 0.049],
  ] as const)
    cyl(bureau, mat, 0, 1.613, z, r, 0.028, r, 40).rotation.x = pi / 2
}
function faucet(g: CostaObject3D, x: number, z: number) {
  curve(
    g,
    m.brass,
    [
      [x, 0.762, z],
      [x, 1.03, z],
      [x, 1.068, z + 0.035],
      [x, 1.068, z + 0.16],
      [x, 1.034, z + 0.182],
    ],
    0.014,
  )
  cyl(g, m.brass, x + 0.083, 0.793, z, 0.018, 0.056)
  box(g, m.brass, x + 0.102, 0.823, z, 0.061, 0.009, 0.014)
}
export function bathroom(g: CostaObject3D) {
  const vanity = group(g, 'Floating double vanity', 4.593, 0, -1.336, -pi / 2)
  box(vanity, m.walnut, 0, 0.499, 0.242, 1.837, 0.422, 0.478, 0.013)
  box(vanity, m.stone, 0, 0.735, 0.274, 1.921, 0.074, 0.552, 0.011)
  for (const x of [-0.459, 0.459]) {
    for (const y of [0.394, 0.601]) {
      box(vanity, m.oak, x, y, 0.499, 0.907, 0.195, 0.044, 0.009)
      box(vanity, m.brass, x, y + 0.022, 0.529, 0.222, 0.012, 0.024)
    }
    const bowl = lathe(
      vanity,
      m.bone,
      x,
      0.772,
      0.319,
      [
        [0, 0],
        [0.115, 0],
        [0.176, 0.037],
        [0.183, 0.118],
        [0.17, 0.118],
        [0.153, 0.046],
        [0.106, 0.026],
        [0, 0.026],
      ],
      24,
    )
    bowl.scale.x = 1.317
    cyl(vanity, m.frame, x, 0.8, 0.319, 0.023, 0.008)
    faucet(vanity, x, 0.092)
    for (const [mat, r, z] of [
      [m.brass, 0.391, 0.022],
      [m.mirror, 0.373, 0.039],
    ] as const)
      cyl(vanity, mat, x, 1.562, z, r, 0.024, r, 36).rotation.x = pi / 2
    box(vanity, m.brass, x, 2.098, 0.054, 0.554, 0.049, 0.087, 0.009)
    box(vanity, m.lamp, x, 2.069, 0.069, 0.518, 0.014, 0.045)
    const pump = group(vanity, 'Soap', x - 0.336, 0.772, 0.237)
    cyl(pump, m.art, 0, 0.068, 0, 0.037, 0.136)
    cyl(pump, m.brass, 0, 0.149, 0, 0.013, 0.026)
    box(pump, m.brass, 0.017, 0.166, 0, 0.046, 0.008, 0.013)
  }
  const wet = group(g, 'Walk-in shower', 3.19, 0, -4.767)
  box(wet, m.basalt, 0, 0.018, 0.648, 2.807, 0.036, 1.286)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++)
      box(wet, m.travertine, (i - 2.5) * 0.467, 0.041, 0.204 + j * 0.408, 0.463, 0.017, 0.403)
  box(wet, m.frame, 0, 0.043, 1.252, 2.767, 0.014, 0.043)
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 4; j++)
      box(
        wet,
        (i + j) % 5 ? m.stone : m.travertine,
        (i - 6.5) * 0.2,
        0.285 + j * 0.569,
        0.017,
        0.196,
        0.564,
        0.026,
      )
  box(wet, m.glass, -0.495, 1.124, 1.29, 1.81, 2.19, 0.016)
  for (const x of [-1.388, 0.407]) box(wet, m.frame, x, 1.121, 1.29, 0.021, 2.223, 0.031)
  box(wet, m.frame, 0, 2.23, 1.29, 2.795, 0.028, 0.03)
  for (const y of [0.919, 1.888]) {
    beam(wet, m.brass, [-0.657, y, 0.023], [-0.657, y, 0.083], 0.021)
    beam(wet, m.brass, [-0.657, y, 0.022], [-0.657, y, 0.037], 0.041)
  }
  beam(wet, m.brass, [-0.657, 0.921, 0.083], [-0.657, 2.014, 0.083], 0.018)
  beam(wet, m.brass, [-0.657, 2.014, 0.083], [-0.657, 2.014, 0.578], 0.018)
  cyl(wet, m.brass, -0.657, 1.985, 0.578, 0.167, 0.045, 0.086, 24)
  cyl(wet, m.basalt, -0.657, 1.962, 0.578, 0.151, 0.006, 0.151, 24)
  for (const x of [-0.763, -0.568]) cyl(wet, m.brass, x, 0.919, 0.063, 0.047, 0.092).rotation.x = pi / 2
  box(wet, m.stone, 0.955, 0.287, 0.281, 0.881, 0.496, 0.501, 0.009)
  box(wet, m.basalt, 0.955, 0.536, 0.281, 0.904, 0.042, 0.536, 0.009)
  for (let i = 0; i < 3; i++) {
    const h = 0.177 - 0.03 * i,
      x = 0.83 + 0.135 * i
    cyl(wet, [m.art, m.clay, m.bone][i], x, 0.557 + h / 2, 0.204, 0.048, h)
    cyl(wet, m.frame, x, 0.571 + h, 0.204, 0.026, 0.028)
  }

  const wc = group(g, 'Toilet', 1.784, 0, -2.729, pi / 2)
  box(wc, m.bone, 0, 0.462, 0.091, 0.413, 0.778, 0.18, 0.061)
  cyl(wc, m.brass, 0, 0.854, 0.091, 0.034, 0.013)
  lathe(
    wc,
    m.bone,
    0,
    0,
    0.369,
    [
      [0, 0],
      [0.136, 0],
      [0.117, 0.189],
      [0.186, 0.316],
      [0.192, 0.391],
      [0, 0.391],
    ],
    24,
  ).scale.z = 1.367
  box(wc, m.bone, 0, 0.421, 0.413, 0.393, 0.055, 0.46, 0.027)
  const towels = group(g, 'Towels', 4.585, 0, -2.884, -pi / 2)
  for (const s of [-1, 1]) box(towels, m.brass, s * 0.356, 1.284, 0.061, 0.019, 0.019, 0.12)
  beam(towels, m.brass, [-0.37, 1.284, 0.119], [0.37, 1.284, 0.119], 0.014)
  box(towels, m.wool, 0, 0.992, 0.119, 0.585, 0.645, 0.076, 0.036)
  box(towels, m.moss, 0, 0.938, 0.168, 0.417, 0.567, 0.042, 0.021)
  box(towels, m.wool, 0, 0.71, 0.19, 0.404, 0.024, 0.009)
  box(g, m.canvas, 3.56, 0.009, -1.335, 0.644, 0.018, 1.653, 0.009)
}

export function study(g: CostaObject3D) {
  const desk = group(g, 'Writing desk', 5.932, 0, -4.311)
  box(desk, m.oak, 0, 0.725, 0, 1.862, 0.052, 0.767, 0.017)
  for (const s of [-1, 1]) {
    box(desk, m.walnut, s * 0.825, 0.357, 0, 0.061, 0.714, 0.635, 0.009)
    box(desk, m.walnut, s * 0.431, 0.645, -0.094, 0.735, 0.108, 0.474)
    box(desk, m.timber, s * 0.431, 0.637, 0.151, 0.722, 0.093, 0.028, 0.004)
    box(desk, m.brass, s * 0.431, 0.639, 0.175, 0.108, 0.017, 0.023)
  }
  const laptop = group(desk, 'Notebook computer', -0.094, 0.751, 0.074, -0.102)
  box(laptop, m.mirror, 0, 0.009, 0, 0.381, 0.018, 0.264, 0.006)
  box(laptop, m.dark, 0, 0.021, -0.035, 0.342, 0.007, 0.134)
  box(laptop, m.basalt, 0, 0.019, 0.079, 0.134, 0.004, 0.069)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 13; i++) {
      if (j === 0 && i > 3 && i < 10) continue
      box(laptop, m.frame, (i - 6) * 0.025, 0.025, 0.012 - j * 0.024, 0.022, 0.004, 0.021)
    }
  box(laptop, m.frame, 0, 0.024, 0.012, 0.146, 0.004, 0.021)
  const screen = group(laptop, 'Screen', 0, 0.017, -0.128)
  screen.rotation.x = -0.214
  box(screen, m.frame, 0, 0.118, 0, 0.383, 0.236, 0.013, 0.006)
  box(screen, m.art, 0, 0.118, 0.008, 0.367, 0.211, 0.006)
  for (const s of [-1, 1]) {
    box(screen, m.mirror, 0.071 * s, 0.123, 0.012, 0.124, 0.151, 0.002)
    for (let i = 0; i < 6; i++)
      box(
        screen,
        i % 2 ? m.art : m.basalt,
        0.071 * s - 0.009,
        0.163 - i * 0.017,
        0.014,
        0.075 + 0.02 * Math.sin(i),
        0.005,
        0.003,
      )
  }
  books(desk, 0.596, 0.751, 0.016, 2, 0.14)
  // Jointed task light with brass hinge pins.
  const lamp = group(desk, 'Desk lamp', -0.65, 0.751, -0.116, 0.31)
  cyl(lamp, m.frame, 0, 0.016, 0, 0.137, 0.032, 0.127)
  const joints = [
    [0, 0.03, 0],
    [-0.085, 0.354, 0],
    [0.209, 0.519, 0],
  ]
  for (let i = 0; i < 2; i++) beam(lamp, m.frame, joints[i], joints[i + 1], 0.015)
  for (const point of joints)
    cyl(lamp, m.brass, point[0], point[1], point[2], 0.025, 0.059).rotation.x = pi / 2
  cyl(lamp, m.frame, 0.209, 0.467, 0, 0.097, 0.111, 0.044)
  globe(lamp, 0.209, 0.409, 0, 0.041)
  const chair = group(g, 'Swivel chair', 5.903, 0, -3.364, pi + 0.175)
  for (let j = 0; j < 5; j++) {
    const leg = group(chair, 'Caster', 0, 0, 0, (2 * pi * j) / 5)
    beam(leg, m.frame, [0, 0.133, 0], [0, 0.068, 0.309], 0.026)
    cyl(leg, m.dark, 0, 0.035, 0.309, 0.035, 0.046, 0.035, 10).rotation.z = pi / 2
  }
  cyl(chair, m.frame, 0, 0.238, 0, 0.044, 0.301)
  box(chair, m.blue, 0, 0.419, 0, 0.529, 0.111, 0.501, 0.051)
  box(chair, m.blue, 0, 0.657, -0.238, 0.526, 0.534, 0.128, 0.061).rotation.x = -0.137
  for (const s of [-1, 1]) {
    box(chair, m.frame, 0.266 * s, 0.497, -0.046, 0.028, 0.267, 0.048)
    box(chair, m.oak, 0.266 * s, 0.637, -0.029, 0.065, 0.036, 0.341, 0.017)
  }
  const shelf = group(g, 'Library', 7.084, 0, -1.568, -pi / 2)
  box(shelf, m.walnut, 0, 1.241, 0.018, 2.367, 2.482, 0.036)
  for (const x of [-1.164, 0, 1.164]) box(shelf, m.oak, x, 1.241, 0.189, 0.036, 2.482, 0.375)
  for (let i = 0; i < 5; i++) box(shelf, m.timber, 0, 0.766 + i * 0.425, 0.189, 2.369, 0.036, 0.378)
  for (let j = 0; j < 4; j++) {
    const y = 0.784 + j * 0.425
    for (let i = 0; i < 9; i++) {
      const h = 0.197 + 0.034 * ((i + 3 * j) % 5),
        x = (0.286 + i * 0.078) * (j % 2 ? 1 : -1)
      box(
        shelf,
        [m.clay, m.stone, m.walnut, m.moss, m.blue][(i + j) % 5],
        x,
        y + h / 2,
        0.181,
        0.071,
        h,
        0.226,
      )
      box(shelf, m.brass, x, y + 0.053, 0.296, 0.062, 0.017, 0.005)
    }
    if (j % 2) vase(shelf, -0.596, y, 0.194, j === 3 ? m.clay : m.bone, 0.987)
    else books(shelf, 0.514, y, 0.194, j + 3, 0.154)
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.581
    box(shelf, m.oak, x, 0.386, 0.372, 0.571, 0.722, 0.045, 0.008)
    box(shelf, m.brass, x, 0.576, 0.408, 0.164, 0.014, 0.031)
  }
}
