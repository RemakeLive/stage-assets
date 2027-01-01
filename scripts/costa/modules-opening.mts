import type { Object3D as CostaObject3D } from 'three'
import { m, pi, group, box, cyl, beam, curve } from './villa-kit.mjs'
import { pane, screw, steel, profile } from './modules-kit.mjs'

// The outer returns define a 320 mm wall reveal. Inserts share the same
// 110 mm jambs, 110 mm head and 30 mm threshold (all within the envelope).
function surround(g: CostaObject3D, w: number, h: number) {
  const side = w / 2
  for (const s of [-1, 1]) {
    box(g, m.stone, s * (side - 0.035), (h - 0.073) / 2, 0, 0.07, h - 0.073, 0.32, 0.004)
    box(g, m.frame, s * (side - 0.09), (h - 0.07) / 2, 0, 0.04, h - 0.07, 0.19, 0.003)
    for (const z of [-0.102, 0.102])
      box(g, m.brass, s * (side - 0.083), (h - 0.073) / 2, z, 0.026, h - 0.073, 0.014)
    for (const y of [0.148, h - 0.211]) screw(g, s * (side - 0.088), y, 0.109)
  }
  box(g, m.stone, 0, h - 0.035, 0, w, 0.07, 0.32, 0.004)
  box(g, m.frame, 0, h - 0.09, 0, w - 0.14, 0.04, 0.19, 0.003)
  for (const z of [-0.102, 0.102]) box(g, m.brass, 0, h - 0.083, z, w - 0.14, 0.026, 0.014)
  box(g, m.basalt, 0, 0.012, 0, w - 0.218, 0.024, 0.303, 0.005)
  box(g, m.frame, 0, 0.027, 0, w - 0.219, 0.006, 0.215)
}

export function pivotDoor(g: CostaObject3D) {
  const frame = group(g, 'Portal')
  surround(frame, 2.4, 3)
  // 1.38 m leaf in a 1.405 m clear bay. Both bearings share the leaf axis.
  box(frame, m.frame, 0.345, 1.318, 0, 0.06, 2.576, 0.132, 0.003)
  box(frame, m.frame, 0, 2.616, 0, 2.18, 0.052, 0.139, 0.003)
  pane(frame, 0, 2.766, 0, 2.18, 0.249)
  pane(frame, 0.7325, 1.31, 0, 0.713, 2.56)
  for (const y of [0.034, 2.586]) {
    cyl(frame, steel, -0.938, y, 0, 0.047, 0.014, 0.047, 20)
    cyl(frame, m.brass, -0.938, y, 0, 0.026, 0.025, 0.026, 16)
  }
  // A screen shields the fixed sidelight on the exterior face.
  for (const y of [0.046, 2.57]) box(frame, m.frame, 0.732, y, 0.068, 0.72, 0.032, 0.083)
  for (let i = 0; i < 7; i++)
    box(
      frame,
      i % 3 ? m.oak : m.timber,
      0.436 + 0.099 * i,
      1.31,
      0.069,
      0.032,
      2.503,
      0.069,
      0.004,
    ).rotation.y = 0.45
  box(frame, m.frame, 0.342, 1.211, 0.078, 0.072, 0.291, 0.03, 0.011)
  cyl(frame, m.brass, 0.342, 1.164, 0.098, 0.023, 0.018).rotation.x = pi / 2
  box(frame, m.lamp, 0.342, 1.299, 0.098, 0.044, 0.009, 0.009)
  for (let i = 0; i < 4; i++) box(frame, m.dark, 0.342, 1.225 + 0.011 * i, 0.096, 0.046, 0.004, 0.008)

  // Rotate PivotLeaf around local Y from 0 to +90 degrees. It opens into -Z.
  const leaf = group(g, 'PivotLeaf', -0.938, 0, 0)
  box(leaf, m.walnut, 0.55, 1.312, 0, 1.38, 2.53, 0.068, 0.008)
  for (const s of [-1, 1]) {
    const face = group(leaf, 'Face', 0, 0, s * 0.035)
    // Matched oak chevrons clipped to the inset, with an unbroken brass stile.
    for (let i = 0; i < 11; i++) {
      const y = 0.106 + 0.207 * i
      for (const d of [-1, 1]) {
        const x = 0.392 + 0.458 * d
        profile(
          face,
          i % 3 ? m.oak : m.timber,
          [
            [x, y],
            [x, y + 0.201],
            [0.392 + d * 0.003, y + 0.327],
            [0.392 + d * 0.003, y + 0.126],
          ],
          s * 0.006,
          0.012,
        )
      }
    }
    box(face, m.brass, 0.392, 1.309, s * 0.007, 0.005, 2.482, 0.014)
    box(face, m.oak, 1.051, 1.312, s * 0.006, 0.341, 2.465, 0.012)
    for (const x of [-0.092, 0.868]) box(face, m.brass, x, 1.312, s * 0.008, 0.009, 2.473, 0.014)
    for (const y of [0.073, 2.547]) box(face, m.frame, 0.55, y, s * 0.006, 1.375, 0.028, 0.013)
    const x = 1.037
    for (const y of [0.619, 1.767]) {
      cyl(face, m.brass, x, y, s * 0.022, 0.034, 0.023).rotation.x = pi / 2
      beam(face, m.brass, [x, y, s * 0.031], [x, y, s * 0.096], 0.016)
      cyl(face, m.brass, x, y, s * 0.094, 0.023, 0.084)
    }
    cyl(face, m.walnut, x, 1.193, s * 0.094, 0.021, 1.07, 0.021, 20)
    cyl(face, m.brass, 1.166, 1.015, s * 0.019, 0.033, 0.019).rotation.x = pi / 2
    cyl(face, steel, 1.166, 1.015, s * 0.028, 0.019, 0.01).rotation.x = pi / 2
    box(face, m.dark, 1.166, 1.015, s * 0.034, 0.005, 0.023, 0.004)
  }
}

function sash(g: CostaObject3D) {
  for (const s of [-1, 1]) {
    box(g, m.frame, s * 0.827, 1.16, 0, 0.056, 2.226, 0.052, 0.004)
    box(g, m.frame, 0, 1.16 + s * 1.08, 0, 1.599, 0.066, 0.052, 0.004)
    for (const d of [-1, 1]) {
      box(g, m.dark, s * 0.797, 1.16, d * 0.012, 0.007, 2.089, 0.012)
      box(g, m.dark, 0, 1.16 + s * 1.045, d * 0.012, 1.597, 0.009, 0.012)
    }
    box(g, m.brass, s * 0.84, 1.16, 0.026, 0.005, 2.211, 0.004)
    for (const y of [0.089, 2.233]) screw(g, s * 0.826, y, 0.026, 0.007)
  }
  pane(g, 0, 1.16, 0, 1.598, 2.095)
}
export function window(g: CostaObject3D) {
  const frame = group(g, 'TwinTrack')
  surround(frame, 3.6, 2.4)
  for (const z of [-0.042, 0.042]) {
    box(frame, steel, 0, 0.035, z, 3.379, 0.012, 0.016, 0.003)
    box(frame, m.frame, 0, 2.281, z, 3.379, 0.017, 0.014)
  }
  // Pressure cap, two drainage slots per half and an exterior drip.
  box(frame, m.frame, 0, 0.043, 0.098, 3.38, 0.028, 0.016)
  box(frame, m.oak, 0, 0.033, 0.133, 3.375, 0.019, 0.051, 0.004)
  for (const x of [-1.468, -0.296, 0.296, 1.468])
    box(frame, m.dark, x, 0.049, 0.107, 0.091, 0.009, 0.004)
  sash(group(g, 'FixedLight', -0.834, 0, -0.042))
  // Slide from +0.834 to -0.834 m on the local X axis.
  const slider = group(g, 'SlidingLight', 0.834, 0, 0.042)
  sash(slider)
  for (const x of [-0.629, 0.629]) {
    cyl(slider, steel, x, 0.059, 0, 0.021, 0.026).rotation.x = pi / 2
    box(slider, steel, x, 0.083, 0.029, 0.151, 0.041, 0.006, 0.003)
    for (const d of [-1, 1]) screw(slider, x + d * 0.054, 0.083, 0.032, 0.005)
  }
  box(slider, m.walnut, 0.827, 1.063, 0.033, 0.049, 0.412, 0.016, 0.006)
  for (const y of [0.892, 1.232]) {
    box(slider, m.brass, 0.827, y, 0.047, 0.044, 0.045, 0.023, 0.004)
    screw(slider, 0.827, y, 0.06, 0.006)
  }
  curve(
    slider,
    m.brass,
    [
      [0.827, 0.943, 0.033],
      [0.827, 0.943, 0.091],
      [0.827, 0.962, 0.102],
      [0.827, 1.166, 0.102],
      [0.827, 1.186, 0.091],
      [0.827, 1.186, 0.033],
    ],
    0.011,
    20,
  )
  box(slider, m.dark, 0.827, 1.067, -0.029, 0.036, 0.195, 0.009, 0.004)
  box(slider, m.brass, 0.827, 1.067, -0.034, 0.023, 0.154, 0.004, 0.002)
}
