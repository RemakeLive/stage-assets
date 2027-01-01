import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
import * as T from 'three'
import { group, mesh, box, beam, cyl } from './street-kit.mjs'
import { mat as m, sides, series, PI, cos, sin, tube, sheet } from './transit-kit.mjs'

export function bollard(root: CostaGroup) {
  const post = group(root, 'Reeded drum')
  const profile = (material: CostaMaterial, rows: number[][], segments = 36) =>
    sheet(post, material, series(segments, 0, 2 * PI), rows, (a, [y, r]) => [r * sin(a), y, r * cos(a)])
  cyl(post, m.iron, 0, 0.009, 0, 0.157, 0.018, 0.153, 36)
  profile(m.dark, [
    [0.015, 0.129],
    [0.034, 0.119],
    [0.048, 0.117],
    [0.053, 0.107],
    [0.123, 0.107],
    [0.131, 0.098],
    [0.659, 0.091],
  ])
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.533
    cyl(post, m.steel, 0.138 * sin(a), 0.025, 0.138 * cos(a), 0.009, 0.013, 0.009, 6)
  }
  const slats = group(root, 'Oiled iroko')
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    const stave = box(
      slats,
      i % 3 ? m.wood : m.end,
      0.098 * sin(a),
      0.393,
      0.098 * cos(a),
      0.034,
      0.526,
      0.019,
      0.004,
    )
    stave.rotation.order = 'YXZ'
    stave.rotation.y = a
    stave.rotation.x = -0.012
  }
  const head = group(root, 'Shielded lantern')
  profile(m.dark, [
    [0.652, 0.104],
    [0.665, 0.109],
    [0.703, 0.109],
    [0.709, 0.104],
    [0.715, 0.081],
  ])
  for (const y of [0.124, 0.665]) cyl(post, m.brass, 0, y, 0, 0.11, 0.009, 0.11, 36)
  cyl(head, m.diffuser, 0, 0.767, 0, 0.08, 0.119, 0.08, 32)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    box(head, m.dark, 0.088 * sin(a), 0.767, 0.088 * cos(a), 0.018, 0.118, 0.014, 0.003).rotation.y = a
  }
  for (const y of [0.723, 0.748, 0.773, 0.798, 0.823])
    cyl(head, m.dark, 0, y, 0, 0.102, 0.006, 0.099, 32)
  profile(m.dark, [
    [0.826, 0.091],
    [0.832, 0.112],
    [0.855, 0.112],
    [0.862, 0.109],
    [0.873, 0.069],
  ])
  cyl(head, m.dark, 0, 0.872, 0, 0.071, 0.005, 0.066, 36)
  cyl(head, m.brass, 0, 0.876, 0, 0.017, 0.003, 0.016, 24)
}

function display(g: CostaObject3D) {
  // Screen, charge gauge and a raised lightning glyph drawn from points.
  box(g, m.screen, 0, 1.315, 0.146, 0.327, 0.316, 0.019, 0.009)
  const face = group(g, 'Charging gauge', 0, 1.315, 0.157)
  mesh(face, m.light, new T.TorusGeometry(0.084, 0.005, 6, 32, PI * 1.57)).rotation.z = -0.087
  const bolt = new T.Shape()
  bolt.moveTo(0.009, 0.063)
  for (const [x, y] of [
    [-0.034, -0.002],
    [-0.006, -0.002],
    [-0.017, -0.061],
    [0.036, 0.013],
    [0.006, 0.013],
  ] as const)
    bolt.lineTo(x, y)
  bolt.closePath()
  mesh(face, m.paper, new T.ShapeGeometry(bolt), 0, 0, 0.002)
  for (const x of [-0.03, -0.015, 0, 0.015, 0.03]) box(face, m.light, x, -0.106, 0, 0.009, 0.018, 0.004)
  box(g, m.dark, 0, 1.069, 0.142, 0.245, 0.083, 0.019, 0.008)
  for (const x of [-0.064, 0, 0.064])
    cyl(g, m.steel, x, 1.069, 0.154, 0.018, 0.01, 0.018, 16).rotation.x = PI / 2
  box(g, m.dark, 0, 0.899, 0.14, 0.138, 0.145, 0.026, 0.011)
  for (let j = 0; j < 3; j++) {
    const arc = new T.TorusGeometry(0.019 + j * 0.009, 0.0024, 4, 14, 1.26)
    mesh(g, m.paper, arc, -0.025, 0.898, 0.157).rotation.z = -0.63
  }
  cyl(g, m.light, -0.017, 0.898, 0.158, 0.006, 0.005, 0.006, 8).rotation.x = PI / 2
}

function flex(g: CostaObject3D) {
  // One continuous cable from the strain relief, past the lowest bend, to the plug.
  const route = [
    [-0.151, 0.762, 0.013],
    [-0.248, 0.693, 0.052],
    [-0.278, 0.477, 0.126],
    [-0.252, 0.236, 0.16],
    [-0.113, 0.137, 0.192],
    [0.133, 0.144, 0.191],
    [0.297, 0.281, 0.176],
    [0.325, 0.55, 0.123],
    [0.322, 0.769, 0.036],
    [0.356, 0.947, 0.029],
  ]
  tube(g, m.rubber, route, 0.018, 45, 10)
  beam(g, m.dark, [-0.143, 0.792, 0], [-0.238, 0.703, 0.052], 0.041, 0.029, 14)
  for (let i = 0; i < 4; i++) {
    const a = new T.Vector3(...route[0]),
      b = new T.Vector3(...route[1])
    const at = (t: number) => a.clone().lerp(b, t).toArray()
    beam(g, m.rubber, at(0.748 + i * 0.071), at(0.791 + i * 0.071), 0.031, 0.031, 12)
  }
  beam(g, m.dark, [0.201, 1.111, 0.021], [0.267, 1.111, 0.021], 0.086, 0.077, 18)
  beam(g, m.orange, [0.263, 1.111, 0.021], [0.296, 1.111, 0.021], 0.061, 0.063, 18)
  tube(
    g,
    m.dark,
    [
      [0.277, 1.111, 0.021],
      [0.318, 1.109, 0.022],
      [0.387, 1.076, 0.024],
      [0.385, 1.03, 0.026],
      [0.355, 0.947, 0.029],
    ],
    0.037,
    15,
    12,
  )
  beam(g, m.orange, [0.354, 0.939, 0.029], [0.363, 0.966, 0.027], 0.033, 0.038, 14)
  beam(g, m.rubber, [0.356, 0.944, 0.029], [0.342, 0.894, 0.028], 0.026, 0.021, 12)
  tube(
    g,
    m.steel,
    [
      [0.306, 1.089, 0.02],
      [0.284, 1.024, 0.02],
      [0.294, 0.979, 0.022],
      [0.366, 0.979, 0.022],
    ],
    0.011,
    9,
  )
  box(g, m.orange, 0.339, 1.139, 0.021, 0.053, 0.012, 0.032, 0.005).rotation.z = -0.24
}

export function charger(root: CostaGroup) {
  const lower = group(root, 'Service plinth')
  box(lower, m.iron, 0, 0.026, 0, 0.548, 0.052, 0.401, 0.022)
  box(lower, m.dark, 0, 0.094, 0, 0.399, 0.087, 0.313, 0.021)
  box(lower, m.ocean, 0, 0.488, 0, 0.34, 0.791, 0.222, 0.034)
  box(lower, m.dark, 0, 0.51, 0.112, 0.254, 0.564, 0.012, 0.005)
  box(lower, m.ocean, 0, 0.51, 0.118, 0.236, 0.54, 0.009, 0.004)
  for (const s of sides) {
    for (const k of sides) cyl(lower, m.steel, 0.229 * s, 0.058, 0.159 * k, 0.013, 0.016, 0.013, 6)
    for (const y of [0.27, 0.735])
      cyl(lower, m.steel, 0.087 * s, y, 0.124, 0.007, 0.009, 0.007, 6).rotation.x = PI / 2
  }
  for (let i = 0; i < 7; i++) box(lower, m.dark, 0, 0.323 + 0.024 * i, 0.125, 0.162, 0.01, 0.012)
  const head = group(root, 'Enamel head')
  box(head, m.dark, 0, 1.164, 0, 0.454, 0.82, 0.271, 0.039)
  box(head, m.paper, 0, 1.167, 0.099, 0.406, 0.772, 0.084, 0.036)
  box(head, m.ocean, 0, 1.164, -0.079, 0.449, 0.815, 0.132, 0.042)
  box(head, m.dark, 0, 1.577, 0, 0.404, 0.022, 0.22, 0.007)
  box(head, m.light, 0, 1.577, 0.111, 0.366, 0.013, 0.012, 0.005)
  box(head, m.dark, 0, 1.601, 0, 0.443, 0.039, 0.253, 0.015)
  for (const s of sides) {
    box(head, m.orange, 0.226 * s, 1.16, -0.012, 0.009, 0.671, 0.016)
    for (let j = 0; j < 8; j++)
      box(head, m.iron, 0.226 * s, 0.837 + j * 0.017, -0.069, 0.009, 0.008, 0.073)
  }
  display(head)
  flex(group(root, 'Docked plug'))
}
