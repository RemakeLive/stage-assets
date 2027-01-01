import type { Object3D as CostaObject3D, Material as CostaMaterial } from 'three'
import * as T from 'three'
import { m, pi, group, box, cyl } from './villa-kit.mjs'
import { clear, edge, steel, profile } from './modules-kit.mjs'

// Handrail and glass end cuts remain vertical at the landing. Both sloping
// and level runs terminate on the same 900 mm bay and 1050 mm cap datum.
function guard(g: CostaObject3D, bays: number, rise = 0) {
  const pitch = rise / 0.3,
    length = bays * 0.9
  const shear = new T.Matrix4().set(1, 0, 0, 0, pitch, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)
  function rake(
    mat: CostaMaterial,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    radius?: number,
  ) {
    box(g, mat, x, y + x * pitch, z, w, h, d, radius).geometry.applyMatrix4(shear)
  }
  const cap = profile(
    g,
    m.oak,
    [
      [-0.022, -0.028],
      [0.022, -0.028],
      [0.031, -0.024],
      [0.034, -0.016],
      [0.034, 0.016],
      [0.031, 0.024],
      [0.022, 0.028],
      [-0.022, 0.028],
      [-0.031, 0.024],
      [-0.034, 0.016],
      [-0.034, -0.016],
      [-0.031, -0.024],
    ],
    0,
    length,
  )
  cap.geometry
    .translate(0, 0, -length / 2)
    .rotateY(pi / 2)
    .applyMatrix4(shear)
  cap.position.set(0, 1.022, 0)
  rake(m.frame, 0, 0.988, 0, length, 0.019, 0.041, 0.004)
  for (const s of [-1, 1]) rake(m.brass, 0, 1.014, s * 0.034, length, 0.006, 0.003)
  const clearance = 0.109 + rise / 2
  for (let i = 0; i < bays; i++) {
    const x = (i - (bays - 1) / 2) * 0.9
    rake(clear, x, (0.989 + clearance) / 2, 0, 0.888, 0.989 - clearance, 0.018)
    rake(edge, x, clearance, 0, 0.889, 0.003, 0.019)
    for (const s of [-1, 1]) {
      const xp = x + s * 0.444
      box(g, edge, xp, (0.989 + clearance) / 2 + pitch * xp, 0, 0.003, 0.989 - clearance, 0.019)
      // Clamp shoes sit at the middle of every third tread.
      const foot = group(g, 'Shoe', x + s * 0.3, pitch * (x + s * 0.3) + rise / 2, 0)
      box(foot, m.frame, 0, 0.007, 0, 0.132, 0.014, 0.095)
      box(foot, steel, 0, 0.016, 0, 0.124, 0.005, 0.084)
      box(foot, m.frame, 0, 0.045, 0, 0.067, 0.059, 0.048)
      for (const side of [-1, 1]) {
        box(foot, m.frame, 0, 0.118, side * 0.019, 0.067, 0.135, 0.02)
        box(foot, m.brass, 0, 0.18, side * 0.019, 0.067, 0.007, 0.021)
        cyl(foot, steel, 0, 0.151, side * 0.031, 0.01, 0.006, 0.01, 8).rotation.x = pi / 2
        cyl(foot, steel, side * 0.049, 0.021, 0, 0.009, 0.006, 0.009, 6)
      }
    }
  }
}
export function rail(g: CostaObject3D) {
  guard(group(g, 'LaminatedPanels'), 2)
}
export function stair(g: CostaObject3D) {
  // 18 × 180 mm rises / 300 mm goings. Ascend from +Z towards -Z.
  const tread = group(g, 'OakTreads'),
    stringer = group(g, 'FoldedSteel', 0, 0, 0, pi / 2)
  for (const s of [-1, 1]) {
    guard(group(g, s < 0 ? 'LeftGuard' : 'RightGuard', s * 0.602, 1.62, 0, pi / 2), 6, 0.18)
    profile(
      stringer,
      m.frame,
      [
        [-2.503, 0.004],
        [-2.217, 0.004],
        [2.683, 2.944],
        [2.683, 3.116],
      ],
      s * 0.369,
      0.104,
    )
    // Brass stripe follows each folded beam. Bottom plate and head fixing
    // are flush with the 5.4 m footprint.
    profile(
      stringer,
      m.brass,
      [
        [-2.35, 0.01],
        [-2.317, 0.01],
        [2.683, 3.01],
        [2.683, 3.03],
      ],
      s * 0.422,
      0.004,
    )
    box(stringer, m.frame, -2.369, 0.013, s * 0.369, 0.591, 0.026, 0.226, 0.004)
    box(stringer, m.frame, 2.689, 3.036, s * 0.369, 0.022, 0.264, 0.213)
    for (const d of [-1, 1]) {
      for (const x of [-2.588, -2.185])
        cyl(stringer, steel, x, 0.032, s * 0.369 + d * 0.085, 0.012, 0.012, 0.012, 6)
      for (const y of [2.952, 3.115])
        cyl(stringer, steel, 2.67, y, s * 0.369 + d * 0.083, 0.012, 0.018, 0.012, 6).rotation.z = pi / 2
    }
  }
  for (let i = 0; i < 18; i++) {
    const y = (i + 1) * 0.18,
      z = 2.55 - 0.3 * i
    box(tread, m.timber, 0, y - 0.038, z, 1.35, 0.076, 0.2996, 0.007)
    box(tread, m.walnut, 0, y - 0.081, z, 1.33, 0.013, 0.281)
    for (const offset of [0.098, 0.115])
      box(tread, m.brass, 0, y - 0.001, z + offset, 1.081, 0.004, 0.007)
    box(tread, m.oak, 0, y - 0.055, z + 0.1485, 1.318, 0.008, 0.003)
    // Concealed nosing light and steel tread saddles.
    box(tread, m.frame, 0, y - 0.089, z + 0.108, 1.059, 0.011, 0.031)
    box(tread, m.lamp, 0, y - 0.096, z + 0.108, 1.021, 0.005, 0.017)
    for (const s of [-1, 1]) {
      const x = s * 0.369
      box(stringer, m.frame, -z, y - (i ? 0.151 : 0.124), x, 0.075, i ? 0.132 : 0.071, 0.087)
      box(stringer, m.frame, -z, y - 0.095, x, 0.245, 0.016, 0.198)
      for (const d of [-1, 1]) cyl(stringer, steel, -z + d * 0.086, y - 0.107, x, 0.013, 0.009, 0.013, 6)
    }
  }
}
