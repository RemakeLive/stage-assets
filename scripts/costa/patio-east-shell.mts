import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
import {
  T,
  group,
  mesh,
  box,
  cyl,
  pi,
  m,
  pale,
  sand,
  red,
  buff,
  oxide,
  ink,
  amber,
  metal,
  opal,
  window,
  cream,
  brass,
  glass,
  forma,
  disc,
  stroke,
} from './patio-east-kit.mjs'

// Broad, shallow segmental arches over a shaded first-floor loggia.
// Generate the extrados and side cheeks as a continuous masonry return.
function head(g: CostaObject3D, span: number, base: number, height: number, lite?: CostaDetail) {
  const r = span * 0.414
  const outline = new T.Shape()
  outline.moveTo(-span / 2, 0)
  outline.lineTo(-r, 0)
  outline.bezierCurveTo(-r, height * 0.853, -r * 0.53, height, 0, height)
  outline.bezierCurveTo(r * 0.53, height, r, height * 0.853, r, 0)
  outline.lineTo(span / 2, 0)
  outline.lineTo(span / 2, height + 0.24)
  outline.lineTo(-span / 2, height + 0.24)
  outline.closePath()
  const geo = new T.ExtrudeGeometry(outline, {
    depth: 0.36,
    bevelEnabled: false,
    curveSegments: lite ? 3 : 10,
  })
  mesh(g, red, geo, 0, base, -0.36)
  if (lite) return
  const p0 = new T.Vector2(-r, 0),
    p1 = new T.Vector2(-r, height * 0.853)
  const p2 = new T.Vector2(-r * 0.53, height),
    p3 = new T.Vector2(0, height)
  const arch = new T.CubicBezierCurve(p0, p1, p2, p3)
  for (const s of [-1, 1])
    for (let i = 0; i < 12; i++) {
      const a = arch.getPointAt(i / 12),
        b = arch.getPointAt((i + 1) / 12)
      stroke(g, buff, a.x * s, base + a.y, b.x * s, base + b.y, -0.001, 0.071, 0.025)
      if (i % 2) continue
      const t = arch.getTangentAt(i / 12)
      stroke(
        g,
        red,
        a.x * s,
        base + a.y,
        (a.x - 0.132 * t.y) * s,
        base + a.y + 0.132 * t.x,
        0.013,
        0.012,
        0.006,
      )
    }
}

function gallery(
  parent: CostaObject3D,
  x: number,
  z: number,
  yaw: number,
  length: number,
  n: number,
  lite?: CostaDetail,
) {
  const g = group(parent, 'Arcade', x, 0, z, yaw)
  const sky = lite === 'distant',
    w = length / n
  const base = 5.66,
    h = 1.44
  // Opaque reflective glazing keeps the top storey closed. The first
  // daylight row is set back behind terracotta piers and operable screens.
  box(g, window, 0, 5.625, -0.705, length, 3.57, 0.115)
  box(g, oxide, 0, 4.089, -0.397, length, 0.383, 0.524)
  box(g, pale, 0, 4.308, -0.351, length, 0.056, 0.641)
  for (let i = 0; i < n; i++) {
    const f = group(g, 'Bay', (i - (n - 1) / 2) * w, 0, 0)
    head(f, w, base, h, lite)
    for (const s of [-1, 1]) box(f, red, w * 0.457 * s, 4.75, -0.18, w * 0.086, 1.82, 0.36)
    if (sky) continue
    for (let j = -1; j <= 1; j++) box(f, ink, w * 0.231 * j, 5.707, -0.62, 0.057, 2.816, 0.085)
    box(f, metal, 0, 6.427, -0.62, w * 0.91, 0.047, 0.054)
    if (!lite) {
      for (const s of [-1, 1]) {
        box(f, buff, s * w * 0.414, 4.995, -0.002, 0.07, 1.33, 0.024)
        for (let j = 0; j < 3; j++)
          box(f, buff, (w * 0.43 + j * 0.082) * s, 4.798, 0.009, 0.033, 1.707, 0.028)
      }
      for (let j = -4; j <= 4; j++) box(f, ink, j * w * 0.082, 4.613, -0.059, 0.022, 0.552, 0.023)
      box(f, brass, 0, 4.901, -0.059, w * 0.854, 0.034, 0.047)
    }
    // Window shades shift from one side of each arch to the other.
    const blades = lite ? 3 : 10,
      hand = i % 2 ? -1 : 1
    for (let j = 0; j < blades; j++) {
      const u = 0.072 + (0.34 * (j + 0.5)) / blades
      box(f, amber, hand * u * w, 5.582, -0.506, lite ? 0.16 : 0.044, 2.491, 0.135).rotation.y =
        0.49 * hand
    }
    if (!lite) box(f, ink, hand * w * 0.247, 5.69, -0.54, w * 0.393, 0.041, 0.063)
  }
}

function storefront(
  parent: CostaObject3D,
  x: number,
  z: number,
  yaw: number,
  length: number,
  entry: boolean,
  lite?: CostaDetail,
) {
  const g = group(parent, 'Window line', x, 0, z, yaw)
  const sky = lite === 'distant'
  const glazing = sky ? window : glass
  const bay = length / 4
  for (let j = 0; j < 4; j++) {
    const u = entry && j === 2 ? 2 : (j - 1.5) * bay
    if (j === 2 && entry) {
      // 2.0 m wide walk-through below the transom. Both leaves have slid
      // behind the sidelights with only the finger pulls still visible.
      for (const s of [-1, 1]) {
        box(g, glazing, u + s * 1.49, 1.318, 0, 0.946, 2.61, 0.017)
        box(g, ink, u + s * 1.026, 1.32, 0.02, 0.048, 2.64, 0.151)
        if (!lite) {
          box(g, glass, u + s * 1.557, 1.295, -0.092, 1.01, 2.58, 0.02)
          for (const t of [-1, 1])
            box(g, metal, u + s * 1.557, 1.297 + t * 1.255, -0.092, 1.014, 0.061, 0.059)
          cyl(g, brass, u + s * 1.092, 1.067, 0.109, 0.016, 0.55, 0.016, 12)
          for (const t of [-1, 1])
            box(g, brass, u + s * 1.092, 1.067 + t * 0.206, 0.055, 0.021, 0.028, 0.127)
        }
      }
      box(g, oxide, u, 2.699, 0.044, 3.791, 0.155, 0.19)
      if (!sky) forma(g, u, 3.077, 0.083, 0.401, true)
      box(g, oxide, u, 3.152, 0, 3.884, 0.751, 0.107)
      box(g, brass, u, 0.005, 0, 2.002, 0.01, 0.188)
      continue
    }
    box(g, glazing, u, 1.817, 0, bay - 0.177, 3.425, 0.018)
    box(g, ink, u, 0.061, 0, bay - 0.169, 0.122, 0.111)
    if (sky) continue
    box(g, oxide, u, 2.75, 0, bay - 0.154, 0.077, 0.127)
    for (const s of [-1, 1]) {
      box(g, ink, u + bay * 0.157 * s, 1.817, 0.012, 0.043, 3.426, 0.105)
      if (!lite) box(g, brass, u + bay * 0.157 * s, 1.82, 0.069, 0.021, 3.408, 0.009)
    }
    if (!lite) {
      box(g, pale, u, 0.052, 0.108, bay - 0.133, 0.104, 0.109)
      for (const y of [0.967, 1.037]) box(g, cream, u, y, 0.013, bay - 0.17, 0.013, 0.004)
    }
  }
  for (let j = -2; j <= 2; j++) {
    const v = j * bay
    box(g, pale, v, 1.765, 0.017, 0.214, 3.53, 0.291)
    if (!lite) {
      box(g, m.travertine, v, 0.19, 0.018, 0.214, 0.38, 0.319)
      box(g, red, v, 1.947, 0.167, 0.103, 3.134, 0.057)
      box(g, brass, v, 1.945, 0.2, 0.023, 3.12, 0.012)
    }
  }
}

function rooftop(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Parapets and plant')
  box(g, pale, 0, 7.419, 0, 16, 0.158, 10)
  box(g, m.basalt, 0, 7.533, 0, 15.82, 0.069, 9.83)
  for (const s of [-1, 1]) {
    box(g, red, 0, 7.667, s * 4.875, 15.99, 0.343, 0.175)
    box(g, pale, 0, 7.87, s * 4.875, 16, 0.065, 0.218)
    box(g, red, s * 7.878, 7.667, 0, 0.17, 0.343, 9.589)
    box(g, pale, s * 7.878, 7.87, 0, 0.213, 0.065, 9.557)
  }
  box(g, pale, -5.801, 8.257, -2.658, 3.143, 1.38, 2.779)
  box(g, ink, -5.801, 8.947, -2.658, 3.248, 0.145, 2.869)
  box(g, oxide, -5.801, 8.208, -1.247, 1.167, 1.282, 0.081)
  if (lite === 'distant') return
  for (const x of [-3.174, -1.902]) {
    box(g, cream, x, 8.048, -2.569, 1.142, 0.975, 1.603)
    box(g, ink, x, 8.061, -1.761, 0.985, 0.794, 0.051)
    if (!lite) {
      for (let i = 0; i < 8; i++) box(g, metal, x, 7.724 + i * 0.092, -1.719, 0.949, 0.037, 0.049)
      cyl(g, ink, x, 8.546, -2.569, 0.482, 0.069, 0.482, 22)
      for (let i = 0; i < 7; i++)
        box(g, metal, x, 8.584, -2.569, 0.912, 0.016, 0.019).rotation.y = (i * pi) / 7
    }
  }
  // Pairs of tilted photovoltaic arrays on triangular rail mounts.
  for (const z of [-2.514, 0.452]) {
    for (const x of [0.35, 3.572, 6.69]) {
      box(g, metal, x, 7.722, z - 0.713, 0.087, 0.319, 0.087)
      box(g, metal, x, 7.615, z + 0.655, 0.087, 0.102, 0.087)
    }
    const p = group(g, 'Solar array', 3.523, 7.812, z)
    p.rotation.x = 0.16
    box(p, metal, 0, 0, 0, 6.662, 0.08, 1.998)
    box(p, oxide, 0, 0.047, 0, 6.588, 0.029, 1.946)
    if (!lite) {
      for (let i = -5; i <= 5; i++) box(p, metal, i * 0.553, 0.063, 0, 0.019, 0.014, 1.953)
      for (let i = -3; i <= 3; i++) box(p, ink, 0, 0.063, i * 0.244, 6.569, 0.016, 0.015)
    }
  }
}

function ceiling(g: CostaObject3D, lite?: CostaDetail) {
  for (const x of [-6, -2, 2, 6]) {
    box(g, ink, x, 3.479, -0.241, 0.054, 0.088, 8.149)
    if (lite) {
      box(g, opal, x, 3.428, -0.241, 0.038, 0.021, 7.904)
      continue
    }
    for (let j = 0; j < 5; j++) {
      const z = -3.72 + j * 1.733
      box(g, ink, x, 3.384, z, 0.03, 0.113, 0.048)
      const p = group(g, 'Pin spot', x, 3.333, z)
      p.rotation.z = 0.26 * Math.sin(4 * j + x)
      cyl(p, oxide, 0, -0.043, 0, 0.081, 0.129, 0.073, 10)
      cyl(p, opal, 0, -0.113, 0, 0.065, 0.018, 0.065, 10)
    }
  }
}

export function atelier(root: CostaGroup, lite: CostaDetail = false) {
  const sky = lite === 'distant'
  const g = group(root, 'Studio shell')
  box(g, m.shell, 0, -0.118, 0, 16, 0.164, 10)
  box(g, sand, 0, -0.018, 0, 16, 0.036, 10)
  if (!lite)
    for (const s of [-1, 1]) {
      box(g, brass, s * 7.347, 0.001, 0, 0.025, 0.002, 8.724)
      box(g, brass, 0, 0.001, s * 4.126, 14.698, 0.002, 0.023)
    }
  box(g, pale, 0, 1.765, -4.859, 16, 3.53, 0.262)
  box(g, pale, -7.859, 1.765, -0.189, 0.261, 3.53, 9.109)
  box(g, pale, 7.859, 1.765, -3.836, 0.261, 3.53, 2.116)
  // Local X = 2 m on the courtyard elevation aligns with world Z = 2 m.
  storefront(g, 0, 4.382, 0, 15.784, true, lite)
  storefront(g, 7.778, 0.774, pi / 2, 7.027, false, lite)
  box(g, oxide, 0, 3.613, 0, 16, 0.166, 10)
  box(g, pale, 0, 3.768, 0, 16, 0.148, 10)
  if (!sky) {
    box(g, cream, 0, 3.505, -0.161, 15.525, 0.046, 9.02)
    box(g, amber, 0, 3.499, 4.8, 15.571, 0.059, 0.386)
    box(g, opal, 0, 3.464, 4.905, 15.668, 0.014, 0.027)
    ceiling(g, lite)
    // A closed lift and a staff door serve the private top floor.
    for (const x of [-5.804, -3.092]) {
      const leaf = group(g, 'Service core', x, 0, -4.719)
      box(leaf, ink, 0, 1.301, 0, 1.956, 2.602, 0.061)
      for (const s of [-1, 1])
        box(leaf, x < -4 ? metal : amber, 0.444 * s, 1.212, 0.044, 0.88, 2.42, 0.038)
      if (!lite) {
        box(leaf, oxide, 0, 2.51, 0.04, 0.465, 0.146, 0.027)
        disc(leaf, opal, 0, 2.51, 0.06, 0.034)
        box(leaf, metal, 1.089, 1.08, 0.024, 0.125, 0.28, 0.058)
        for (const s of [-1, 1]) disc(leaf, ink, 1.089, 1.08 + s * 0.06, 0.058, 0.028)
      }
    }
  }
  const upper = group(root, 'Terracotta arcade')
  gallery(upper, 0, 4.954, 0, 15.862, 4, lite)
  gallery(upper, 0, -4.954, pi, 15.862, 4, lite)
  for (const s of [-1, 1]) {
    gallery(upper, s * 7.946, 0, (s * pi) / 2, 8.291, 2, lite)
    for (const j of [-1, 1]) box(upper, red, s * 7.646, 5.593, j * 4.371, 0.609, 3.504, 0.472)
  }
  rooftop(root, lite)
}
