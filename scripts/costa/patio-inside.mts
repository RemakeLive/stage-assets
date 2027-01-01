import type { Detail as CostaDetail, Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
import { m, group, box, beam, cyl, pi, globe, books, vase, artwork, lathe } from './villa-kit.mjs'
import { stone, teal, terracotta } from './patio-upper-kit.mjs'

function lantern(g: CostaObject3D, x: number, z: number, h: number, r: number, lite?: CostaDetail) {
  cyl(g, m.frame, x, (3.79 + h) / 2, z, 0.008, 3.79 - h)
  cyl(g, m.brass, x, 3.762, z, 0.061, 0.056)
  cyl(g, m.brass, x, h + 0.051, z, r * 0.83, 0.026)
  if (lite) return cyl(g, m.lamp, x, h - 0.082, z, r, 0.24)
  lathe(
    g,
    m.lamp,
    x,
    h,
    z,
    [
      [0, 0.05],
      [r * 0.74, 0.05],
      [r, 0.014],
      [r, -0.14],
      [r * 0.74, -0.167],
      [0, -0.167],
    ],
    24,
  )
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    beam(
      g,
      m.oak,
      [x + 0.74 * r * Math.cos(a), h + 0.056, z + 0.74 * r * Math.sin(a)],
      [x + r * 1.04 * Math.cos(a), h - 0.14, z + r * 1.04 * Math.sin(a)],
      0.007,
    )
  }
}
// A key cabinet, bench and hanging opal cluster share the foyer centreline.
function concierge(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Foyer')
  const post = group(g, 'Mail room', -3.89, 0, -5.09, pi / 2)
  box(post, m.walnut, 0, 1.895, 0.054, 4.18, 3.79, 0.112)
  if (!lite)
    for (let i = 0; i < 48; i++) box(post, m.oak, -2.06 + i * 0.087, 1.895, 0.13, 0.038, 3.79, 0.056)
  box(post, teal, 0, 1.42, 0.217, 3.45, 1.29, 0.16)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.421,
        y = 0.98 + j * 0.298
      box(post, i % 3 === j % 4 ? m.timber : m.oak, x, y, 0.299, 0.412, 0.29, 0.04)
      box(post, m.dark, x, y + 0.051, 0.321, 0.326, 0.036, 0.008)
      if (lite) continue
      box(post, m.brass, x, y + 0.077, 0.336, 0.341, 0.008, 0.031)
      box(post, m.bone, x - 0.072, y - 0.058, 0.323, 0.14, 0.04, 0.006)
      cyl(post, m.brass, x + 0.123, y - 0.057, 0.331, 0.022, 0.026, 0.022, 10).rotation.x = pi / 2
    }
  box(post, m.lamp, 0, 2.051, 0.307, 3.402, 0.02, 0.02)
  box(post, stone, 0, 0.689, 0.313, 3.611, 0.078, 0.51)
  const seat = group(g, 'Waiting alcove', 3.894, 0, -4.35, -pi / 2)
  box(seat, m.art, 0, 1.895, 0.021, 3.648, 3.79, 0.041)
  for (const x of [-1.31, 1.31]) box(seat, m.walnut, x, 0.186, 0.354, 0.148, 0.372, 0.59)
  box(seat, m.timber, 0, 0.337, 0.327, 3.05, 0.071, 0.695)
  for (const x of [-0.997, 0, 0.997]) {
    box(seat, m.rust, x, 0.423, 0.378, 0.989, 0.144, 0.592, lite ? 0 : 0.065)
    box(seat, m.canvas, x, 0.701, 0.152, 0.981, 0.439, 0.147, lite ? 0 : 0.06).rotation.x = -0.12
    if (!lite) artwork(seat, x, 1.801, 0.065, 0.835, 1.289, Number(x !== 0))
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    lantern(g, 0.84 * Math.sin(a), -5.035 + 0.84 * Math.cos(a), 2.682 + i * 0.131, 0.189, lite)
  }
  if (!lite) {
    for (const z of [-2.83, -5.88]) {
      globe(g, 3.581, 2.57, z, 0.144)
      beam(g, m.brass, [3.89, 2.57, z], [3.581, 2.57, z], 0.024)
    }
    vase(g, 3.221, 0, -3.005, terracotta, 1.94, 7)
  }
}

function library(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Biblioteca')
  const shelf = (x: number, z: number, n: number, yaw: number) => {
    const s = group(g, 'Bookcase', x, 0, z, yaw)
    box(s, m.walnut, 0, 1.417, 0, n * 1.12, 2.834, 0.075)
    for (let i = 0; i <= n; i++) box(s, m.oak, (i - n / 2) * 1.12, 1.417, 0.174, 0.048, 2.834, 0.364)
    for (let j = 0; j <= 6; j++) {
      const y = 0.41 * j + 0.287
      box(s, m.timber, 0, y, 0.182, n * 1.12, 0.043, 0.391)
      if (j === 6) break
      for (let i = 0; i < n; i++) {
        const col = (i + 0.5 - n / 2) * 1.12
        const tones = [m.blue, terracotta, m.umber, m.linen, m.moss, teal, m.canvas]
        const phase = j * 71 + i * 19
        if (lite) {
          box(s, tones[phase % 7], col, y + 0.18, 0.178, 0.957, 0.32, 0.234)
          continue
        }
        if ((i + 5 * j) % 7 === 0) {
          books(s, col - 0.242, y + 0.022, 0.224, 4)
          vase(s, col + 0.216, y + 0.022, 0.232, m.bone, 0.848)
          continue
        }
        for (let k = 0; k < 12; k++) {
          const a = phase + 41 * k,
            h = 0.24 + 0.095 * Math.cos(a) ** 2
          const px = col + (k - 5.5) * 0.074,
            pz = 0.307 + 0.021 * Math.sin(a)
          box(s, tones[a % 7], px, y + 0.022 + h / 2, pz - 0.117, 0.071, h, 0.234)
          if (k % 3) box(s, m.brass, px, y + 0.085, pz + 0.002, 0.059, 0.009, 0.005)
        }
      }
    }
    box(s, m.lamp, 0, 2.805, 0.364, n * 1.12, 0.029, 0.028)
  }
  shelf(-11.746, -9.342, 7, pi / 2)
  shelf(-7.75, -13.723, 6, 0)
  const reading = group(g, 'Reading wall', -4.133, 0, -9.856, -pi / 2)
  box(reading, teal, 0, 1.4, 0.019, 6.408, 2.8, 0.034)
  for (let j = -1; j <= 1; j++) {
    if (!lite) artwork(reading, j * 1.605, 1.72, 0.047, 1.258, 1.47, Number(j === 0))
    box(reading, m.walnut, j * 1.605, 0.193, 0.428, 1.609, 0.386, 0.827)
    box(reading, m.canvas, j * 1.605, 0.433, 0.452, 1.583, 0.152, 0.769, lite ? 0 : 0.055)
    box(reading, m.moss, j * 1.605, 0.764, 0.172, 1.583, 0.689, 0.202, lite ? 0 : 0.093)
    const x = -5.69,
      z = -9.856 + 1.605 * j
    cyl(g, m.frame, x, 0.376, z, 0.037, 0.749)
    cyl(g, m.frame, x, 0.027, z, 0.231, 0.054)
    cyl(g, stone, x, 0.742, z, 0.419, 0.045, 0.419, 24)
    if (!lite) books(g, x, 0.764, z, 2, 0.2)
    lantern(g, x, z, 1.892, 0.232, lite)
  }
  const table = group(g, 'Display table', -8.706, 0, -7.894)
  box(table, m.walnut, 0, 0.358, 0, 0.851, 0.716, 2.767)
  box(table, stone, 0, 0.75, 0, 1.198, 0.068, 3.08, lite ? 0 : 0.025)
  for (const j of [-1, 0, 1]) {
    lantern(g, -8.706, -7.894 + j, 2.226, 0.246, lite)
    if (!lite) for (const s of [-1, 1]) books(table, s * 0.261, 0.784, j * 0.827, 3 + j, s * 0.209)
  }
}
export const patioInside: CostaDefinition[] = [
  ['costa-patio-post', 'Patio Sur · concierge and lanterns', 'Furniture', concierge, { height: 0 }],
  ['costa-patio-library', 'Patio Sur · reading salon', 'Furniture', library, { height: 0 }],
]
