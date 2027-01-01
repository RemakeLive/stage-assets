import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
// A photovoltaic cargo-cycle rental point, with two offset locking bays.
import {
  T,
  group,
  mesh,
  box,
  cyl,
  beam,
  pi,
  m,
  pale,
  oxide,
  ink,
  amber,
  metal,
  opal,
  cream,
  brass,
  sun,
  mint,
  aqua,
  black,
  glass,
  signFace,
  disc,
  ring,
  stroke,
} from './patio-east-kit.mjs'
import { tube, sheet, series } from './transit-kit.mjs'

function symbol(g: CostaObject3D, x: number, y: number, z: number, size: number) {
  const p = group(g, 'Cycle symbol', x, y, z)
  p.scale.setScalar(size)
  for (const s of [-1, 1]) ring(p, opal, s * 0.467, -0.07, 0, 0.319, 0.071, 22)
  for (const [x, y, u, v] of [
    [-0.467, -0.07, -0.249, 0.349],
    [-0.467, -0.07, -0.02, -0.07],
    [-0.249, 0.349, -0.02, -0.07],
    [-0.249, 0.349, 0.264, 0.349],
    [0.264, 0.349, -0.02, -0.07],
    [0.467, -0.07, 0.17, 0.56],
    [0.17, 0.56, 0.38, 0.56],
    [-0.312, 0.383, -0.168, 0.383],
  ] as const)
    stroke(p, opal, x, y, u, v, 0, 0.071, 0.014)
}
function terminal(g: CostaObject3D, lite?: CostaDetail) {
  const panel = group(g, 'Rental kiosk', -2.644, 0, -0.23)
  box(panel, ink, 0, 0.052, 0, 1.134, 0.104, 0.578)
  box(panel, oxide, 0, 1.133, 0, 1.056, 2.071, 0.412, lite ? 0 : 0.049)
  box(panel, sun, 0, 1.957, 0.001, 1.069, 0.418, 0.449, lite ? 0 : 0.042)
  box(panel, ink, 0, 1.932, 0.224, 0.98, 0.342, 0.027)
  if (lite !== 'distant') symbol(panel, 0, 1.918, 0.243, 0.279)
  box(panel, metal, 0, 1.312, 0.221, 0.91, 0.794, 0.078, lite ? 0 : 0.024)
  box(panel, signFace, 0, 1.326, 0.266, 0.867, 0.738, 0.029)
  box(panel, ink, 0, 0.816, 0.217, 0.894, 0.154, 0.183)
  box(panel, aqua, -0.184, 0.818, 0.314, 0.313, 0.017, 0.012)
  if (lite === 'distant') return
  // Draw the rental catchment diagram from transit paths and station nodes.
  const map = group(panel, 'Route map', -0.126, 1.356, 0.283)
  box(map, pale, 0, 0, 0, 0.53, 0.571, 0.01)
  const routes = [
    [
      [-0.188, -0.232],
      [-0.188, -0.011],
      [-0.051, 0.127],
      [0.188, 0.127],
      [0.188, 0.232],
    ],
    [
      [-0.223, 0.194],
      [-0.084, 0.194],
      [0.089, 0.026],
      [0.089, -0.188],
      [0.203, -0.188],
    ],
  ]
  if (!lite)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const u = s * (i + 0.5) * 0.064
        box(map, metal, u, 0, 0.006, 0.004, 0.561, 0.002)
        box(map, metal, 0, u, 0.006, 0.527, 0.004, 0.002)
      }
  for (const [i, path] of routes.entries()) {
    for (let j = 1; j < path.length; j++)
      stroke(
        map,
        i === 0 ? oxide : m.clay,
        path[j - 1][0],
        path[j - 1][1],
        path[j][0],
        path[j][1],
        0.014 + i * 0.005,
        0.02,
        0.004,
      )
    if (!lite) for (const p of path) disc(map, ink, p[0], p[1], 0.023, 0.022, 0.008, 12)
  }
  for (let i = 0; i < 5; i++) {
    box(
      panel,
      i === 4 ? sun : aqua,
      0.273,
      1.556 - i * 0.1,
      0.287,
      0.196,
      i === 4 ? 0.087 : 0.016,
      0.009,
    )
    if (!lite) box(panel, metal, 0.246, 1.526 - i * 0.1, 0.288, 0.141, 0.008, 0.006)
  }
  box(panel, amber, 0, 0.409, 0.211, 0.808, 0.527, 0.036)
  if (lite) return
  for (let i = -5; i <= 5; i++) box(panel, ink, i * 0.068, 0.409, 0.234, 0.016, 0.487, 0.01)
  for (const x of [0.139, 0.246, 0.353])
    disc(panel, x === 0.353 ? sun : metal, x, 0.814, 0.317, 0.036, 0.019)
  for (const s of [-1, 1]) box(panel, metal, 0.508 * s, 0.771, 0.189, 0.036, 1.344, 0.053)
  // Upper hood, drip, card slot, directional markers and tactile buttons.
  box(panel, oxide, 0, 1.744, 0.304, 1.053, 0.064, 0.274)
  box(panel, aqua, 0, 1.708, 0.407, 0.916, 0.012, 0.016)
  box(panel, ink, -0.244, 1.023, 0.294, 0.284, 0.037, 0.016)
  for (let j = -1; j <= 1; j++) box(panel, mint, -0.244 + j * 0.081, 1.028, 0.305, 0.036, 0.008, 0.007)
}

function lockBay(parent: CostaObject3D, x: number, lite?: CostaDetail) {
  const g = group(parent, 'Charging rail', x, 0, -0.07)
  const far = lite === 'distant'
  // Side lock and steel protection skid leave the central loading area free.
  for (const s of [-1, 1]) {
    const z = 0.716 * s
    box(g, ink, 0, 0.023, z, 0.241, 0.046, 0.247)
    box(g, oxide, 0, 0.465, z, 0.133, 0.848, 0.173, lite ? 0 : 0.018)
    box(g, sun, 0, 0.876, z, 0.143, 0.071, 0.177)
    if (!lite)
      for (const dx of [-0.091, 0.091])
        for (const dz of [-0.093, 0.093]) cyl(g, metal, dx, 0.05, z + dz, 0.012, 0.013, 0.013, 6)
  }
  box(g, ink, 0, 0.751, 0, 0.083, 0.128, 1.32)
  box(g, metal, 0, 0.326, 0, 0.046, 0.073, 1.336)
  box(g, opal, 0, 0.807, 0.807, 0.068, 0.072, 0.012)
  box(g, ink, 0, 0.964, 0.614, 0.225, 0.166, 0.427, lite ? 0 : 0.022)
  box(g, mint, 0, 1.047, 0.614, 0.181, 0.008, 0.367)
  if (far) return
  for (const z of [-0.21, 0.13]) box(g, metal, 0.095, 0.706, z, 0.16, 0.257, 0.047)
  box(g, ink, 0.162, 0.704, -0.036, 0.103, 0.16, 0.306)
  box(g, aqua, 0.22, 0.697, -0.029, 0.019, 0.043, 0.217)
  box(g, oxide, 0, 0.967, 0.831, 0.161, 0.093, 0.023)
  disc(g, opal, 0, 0.967, 0.849, 0.032, 0.017, 10)
  if (!lite) {
    tube(
      g,
      black,
      [
        [0.09, 0.952, 0.432],
        [0.238, 0.853, 0.322],
        [0.251, 0.565, 0.295],
        [0.211, 0.476, 0.144],
        [0.165, 0.581, 0.027],
      ],
      0.015,
      12,
      6,
    )
    for (let i = 0; i < 4; i++) box(g, ink, 0, 1.056, 0.497 + i * 0.07, 0.122, 0.012, 0.023)
  }
}

export function rental(root: CostaGroup, lite: CostaDetail = false) {
  const g = group(root, 'Photovoltaic awning')
  const sky = lite === 'distant'
  for (const x of [-3.211, -1.633, 0.896, 3.199]) {
    box(g, ink, x, 0.047, -1.27, 0.324, 0.094, 0.361)
    box(g, oxide, x, 1.247, -1.27, 0.157, 2.358, 0.186)
    box(g, amber, x, 1.181, -1.156, 0.119, 2.152, 0.052)
    box(g, ink, x, 2.415, -0.09, 0.121, 0.182, 2.944)
    if (!sky) {
      beam(g, oxide, [x, 1.743, -1.263], [x, 2.415, 0.106], 0.063, 0.039, lite ? 5 : 10)
      beam(g, metal, [x, 2.217, -1.185], [x, 2.399, 0.689], 0.019)
    }
  }
  box(g, ink, 0, 2.533, -0.087, 6.848, 0.104, 3.039)
  box(g, sun, 0, 2.52, 1.453, 6.854, 0.225, 0.079)
  box(g, opal, 0, 2.384, 1.337, 6.682, 0.034, 0.039)
  box(g, oxide, 0, 2.616, -0.09, 6.633, 0.076, 2.948)
  if (!sky) {
    for (let i = -3; i <= 3; i++) box(g, metal, i * 1.091, 2.656, -0.09, 0.024, 0.032, 2.916)
    for (let j = -1; j <= 1; j++) box(g, metal, 0, 2.657, -0.09 + j * 0.964, 6.609, 0.034, 0.023)
    if (!lite) {
      for (let i = -8; i <= 8; i++) box(g, amber, 0, 2.314, -0.098 + i * 0.162, 6.713, 0.031, 0.086)
      for (let i = -5; i <= 5; i++) box(g, opal, i * 0.545, 2.515, 1.498, 0.276, 0.024, 0.012)
    }
    box(g, glass, 0, 1.341, -1.366, 6.323, 1.738, 0.021)
    box(g, amber, 0, 0.426, -1.375, 6.449, 0.124, 0.091)
    box(g, ink, 0, 2.213, -1.375, 6.446, 0.064, 0.062)
    for (const x of [-0.368, 2.062]) {
      const way = group(g, 'Dock availability', x, 1.689, -1.297)
      box(way, oxide, 0, 0, 0, 1.021, 0.493, 0.057)
      for (const s of [-1, 1]) box(way, metal, 0.372 * s, 0.341, -0.044, 0.042, 0.355, 0.042)
      symbol(way, -0.16, -0.032, 0.047, 0.373)
      disc(way, aqua, 0.316, 0, 0.045, 0.091, 0.013, 12)
    }
  }
  const docks = group(root, 'Checkout and key posts')
  terminal(docks, lite)
  lockBay(docks, -1.365, lite)
  lockBay(docks, 1.134, lite)
}

// Electric-assist reverse trike. The front axle is mounted under a wooden
// cargo tub with an independent steering pivot and a pair of 20-inch wheels.
function wheel(
  g: CostaObject3D,
  x: number,
  r: number,
  z: number,
  lite: CostaDetail | undefined,
  rear = false,
) {
  const sky = lite === 'distant'
  const n = sky ? 12 : lite ? 16 : 32,
    profile = sky ? 3 : lite ? 4 : 7
  const frame = group(g, 'Wheel', x, r, z)
  mesh(frame, black, new T.TorusGeometry(r - 0.034, 0.034, profile, n), 0, 0, 0)
  disc(frame, metal, 0, 0, 0, 0.049, 0.092, lite ? 6 : 14)
  if (sky) return
  mesh(frame, metal, new T.TorusGeometry(r - 0.066, 0.013, lite ? 3 : 6, n), 0, 0, 0)
  for (let i = 0; i < (lite ? 5 : 16); i++) {
    const a = (i * 2 * pi) / (lite ? 5 : 16)
    beam(
      frame,
      metal,
      [0.03 * Math.cos(a + 0.487), 0.03 * Math.sin(a + 0.487), i % 2 ? 0.038 : -0.038],
      [(r - 0.066) * Math.cos(a), (r - 0.066) * Math.sin(a), 0],
      lite ? 0.005 : 0.002,
      undefined,
      lite ? 3 : 4,
    )
  }
  if (!lite) {
    for (const s of [-1, 1]) {
      mesh(frame, cream, new T.TorusGeometry(r - 0.036, 0.0035, 4, 32), 0, 0, 0.034 * s)
      disc(frame, ink, 0, 0, 0.05 * s, 0.036, 0.015)
      disc(frame, brass, 0, 0, 0.066 * s, 0.015, 0.021, 6)
    }
    // Half-shell wheel guards follow the exact local tyre profile.
    sheet(
      frame,
      oxide,
      series(18, 0.147, rear ? 3.192 : 2.968),
      [
        [-0.052, 0.007],
        [-0.043, 0.022],
        [0.043, 0.022],
        [0.052, 0.007],
      ],
      (a, [dz, dr]) => [(r + dr) * Math.cos(a), (r + dr) * Math.sin(a), dz],
    )
    for (const a of [0.568, 2.616]) {
      beam(
        frame,
        metal,
        [0, 0, z < 0 ? 0.052 : -0.052],
        [r * Math.cos(a), r * Math.sin(a), z < 0 ? 0.039 : -0.039],
        0.006,
      )
      box(
        frame,
        sun,
        0.66 * r * Math.cos(a),
        0.66 * r * Math.sin(a),
        0,
        0.054,
        0.018,
        0.021,
      ).rotation.z = a
    }
  }
}

function cargo(g: CostaObject3D, lite?: CostaDetail) {
  const far = lite === 'distant'
  box(g, ink, 0.583, 0.253, 0, 1.077, 0.087, 0.71)
  box(g, amber, 0.584, 0.304, 0, 1.087, 0.04, 0.724)
  beam(g, ink, [0.689, 0.261, -0.452], [0.689, 0.261, 0.452], 0.039)
  box(g, oxide, 0.596, 0.373, 0, 1.086, 0.131, 0.682)
  // Forward-facing reflector blade with a recessed wheel-house stripe.
  box(g, oxide, 1.158, 0.594, 0, 0.026, 0.087, 0.615)
  box(g, cream, 1.172, 0.593, 0, 0.01, 0.038, 0.576)
  box(g, sun, 1.181, 0.593, 0, 0.009, 0.045, 0.236)
  if (!lite) {
    // Hinged drop panel. A rolled waxed cover is secured by leather ties.
    const mat = m.moss
    disc(g, mat, 0.157, 0.766, 0, 0.071, 0.601, 18)
    for (const s of [-1, 1]) {
      disc(g, m.walnut, 0.157, 0.766, 0.191 * s, 0.074, 0.037, 14)
      box(g, brass, 0.142, 0.841, 0.191 * s, 0.029, 0.014, 0.044)
      for (const y of [0.461, 0.728]) {
        beam(g, brass, [1.169, y, 0.342 * s], [1.186, y, 0.342 * s], 0.015, 0.015, 8)
      }
      disc(g, ink, 1.175, 0.476, 0.125 * s, 0.022, 0.115, 12)
    }
    for (let i = 0; i < 5; i++) box(g, black, 0.599, 0.447, 0.116 * (i - 2), 1.027, 0.014, 0.019)
  }
  const n = lite ? 1 : 4
  for (const s of [-1, 1]) {
    for (let j = 0; j < n; j++) {
      const y = 0.438 + ((j + 0.5) * 0.366) / n
      box(g, j % 2 ? m.timber : amber, 0.596, y, 0.346 * s, 1.074, 0.366 / n - 0.005, 0.025)
      box(g, j % 2 ? amber : m.timber, 0.596 + 0.543 * s, y, 0, 0.025, 0.366 / n - 0.005, 0.681)
    }
    box(g, oxide, 0.595, 0.821, 0.349 * s, 1.135, 0.047, 0.042)
    box(g, oxide, 0.596 + 0.545 * s, 0.821, 0, 0.041, 0.047, 0.679)
    for (const q of [-1, 1]) {
      box(g, ink, 0.596 + 0.545 * q, 0.593, 0.34 * s, 0.052, 0.459, 0.062)
      if (!lite)
        for (const y of [0.447, 0.772]) disc(g, brass, 0.596 + 0.545 * q, y, 0.373 * s, 0.014, 0.008, 8)
    }
    if (far) continue
    box(g, oxide, 0.627, 0.679, 0.363 * s, 0.393, 0.191, 0.021)
    const mark = group(g, 'Cargo emblem', 0.627, 0.68, 0.378 * s, s > 0 ? 0 : pi)
    symbol(mark, 0, 0, 0.002, 0.152)
    beam(g, ink, [1.153, 0.404, 0.244 * s], [1.186, 0.404, 0.244 * s], 0.056, 0.058, lite ? 6 : 16)
    beam(g, opal, [1.184, 0.404, 0.244 * s], [1.191, 0.404, 0.244 * s], 0.046, 0.048, lite ? 6 : 16)
    if (!lite) {
      for (const q of [-1, 1]) box(g, metal, 0.367 + q * 0.131, 0.819, 0.391 * s, 0.033, 0.026, 0.058)
      box(g, ink, 0.367, 0.819, 0.423 * s, 0.303, 0.029, 0.031)
    }
  }
}

function rider(g: CostaObject3D, lite?: CostaDetail) {
  const a = [-0.462, 0.286, 0],
    b = [-0.633, 0.831, 0],
    c = [-0.013, 0.747, 0]
  const sky = lite === 'distant'
  const n = lite ? 5 : 10
  beam(g, sun, a, b, 0.026, 0.025, n)
  beam(g, sun, a, [-0.037, 0.446, 0], 0.046, 0.039, n)
  beam(g, sun, [-0.037, 0.446, 0], c, 0.035, 0.033, n)
  beam(g, metal, b, [-0.661, 0.902, 0], 0.018, 0.018, n)
  // The steering post carries the tub via the low cross-member.
  beam(g, ink, [-0.037, 0.446, 0], [0.016, 0.242, 0], 0.036, 0.037, n)
  beam(g, ink, [0.007, 0.242, 0], [0.179, 0.255, 0], 0.039, 0.039, n)
  cyl(g, metal, 0.017, 0.26, 0, 0.056, 0.041, 0.056, n)
  box(g, black, -0.679, 0.932, 0, 0.239, 0.063, 0.163, lite ? 0 : 0.031)
  box(g, black, -0.529, 0.554, 0, 0.101, 0.366, 0.092, lite ? 0 : 0.031).rotation.z = 0.303
  beam(g, ink, c, [-0.041, 0.996, 0], 0.025, 0.022, n)
  beam(g, ink, [-0.041, 0.987, -0.326], [-0.041, 0.987, 0.326], 0.016, 0.016, n)
  for (const s of [-1, 1]) {
    const hub = [-0.874, 0.34, s * 0.062]
    beam(g, sun, a, hub, 0.017, 0.012, n)
    beam(g, sun, b, hub, 0.011, 0.01, n)
    beam(g, black, [-0.041, 0.987, 0.211 * s], [-0.081, 1.014, 0.349 * s], 0.024, 0.022, n)
  }
  if (sky) return
  disc(g, ink, -0.462, 0.286, 0, 0.091, 0.112, lite ? 8 : 20)
  disc(g, brass, -0.462, 0.286, 0.059, 0.074, 0.009, lite ? 8 : 18)
  for (const s of [-1, 1]) {
    const end = [-0.462 + s * 0.124, 0.286 - 0.083 * s, s * 0.09]
    beam(g, metal, [-0.462, 0.286, s * 0.064], end, 0.016, 0.012, n)
    box(g, black, end[0], end[1], s * 0.139, 0.082, 0.019, 0.101)
    beam(
      g,
      black,
      [-0.874, 0.34 + s * 0.042, 0.058],
      [-0.462, 0.286 + s * 0.092, 0.058],
      0.006,
      0.006,
      n,
    )
  }
  if (lite) return
  for (const s of [-1, 1]) {
    box(g, sun, -0.462 + s * 0.124, 0.288 - 0.083 * s, s * 0.178, 0.024, 0.012, 0.015)
    beam(g, metal, [-0.05, 0.994, s * 0.17], [0.013, 0.992, s * 0.288], 0.009, 0.007)
    tube(
      g,
      black,
      [
        [0.012, 0.984, s * 0.215],
        [0.045, 0.811, s * 0.194],
        [-0.017, 0.655, s * 0.126],
        [0.001, 0.52, s * 0.023],
      ],
      0.006,
      10,
      5,
    )
  }
  cyl(g, brass, -0.037, 1.029, 0.133, 0.03, 0.055, 0.028, 12)
  box(g, ink, -0.055, 1.031, 0, 0.094, 0.048, 0.126, 0.009)
  box(g, aqua, -0.055, 1.057, 0, 0.078, 0.007, 0.088)
  box(g, sun, -0.528, 0.568, 0.047, 0.058, 0.128, 0.006).rotation.z = 0.303
  box(g, m.clay, -1.229, 0.393, 0, 0.033, 0.068, 0.058, 0.013)
  beam(g, metal, [-1.224, 0.39, 0], [-1.193, 0.397, 0], 0.022)
  for (const s of [-1, 1]) {
    const z = 0.093 * s
    tube(
      g,
      ink,
      [
        [-0.872, 0.351, 0.064 * s],
        [-1.016, 0.684, z],
        [-0.971, 0.733, z],
        [-0.664, 0.731, z],
      ],
      0.009,
      10,
      6,
    )
    beam(g, metal, [-0.658, 0.728, z], [-0.649, 0.756, 0], 0.01)
  }
  for (let i = 0; i < 4; i++)
    beam(g, metal, [-0.971 + 0.093 * i, 0.733, -0.095], [-0.971 + 0.093 * i, 0.733, 0.095], 0.007)
}

export function trike(root: CostaGroup, lite: CostaDetail = false) {
  wheel(root, -0.874, 0.34, 0, lite, true)
  for (const s of [-1, 1]) wheel(root, 0.689, 0.261, 0.442 * s, lite)
  cargo(group(root, 'Cargo bed'), lite)
  rider(group(root, 'Electric drivetrain'), lite)
}
