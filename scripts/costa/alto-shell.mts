import type { Detail as CostaDetail, Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
// East is +X, downslope is +Z. The terrace surface is the finish datum.
import * as T from 'three'
import { m, group, box, mesh, cyl } from './villa-kit.mjs'
import { finish } from './street-kit.mjs'
const ember = finish('Sawn cedar', 0xb67441, 0.55, 0, 'oak')
const russet = finish('Tea stain', 0x895134, 0.49, 0, 'walnut')
const oak = finish('Fumed chestnut', 0xd6a272, 0.49, 0, 'oak')
const shale = [0x827365, 0x736961, 0x8d7e6e, 0x615954, 0x948671].map((c, i) =>
  finish('Split gneiss ' + i, c, 0.87, 0, 'gneiss'),
)
const plaster = finish('Kaolin render', 0xefdcc4, 0.83, 0, 'concrete')
const green = finish('Serpentine', 0x3c6962, 0.31, 0, 'gneiss')
const top = (x: number) => 5.5 - (2.26 * Math.abs(x - 1.5)) / (x < 1.5 ? 8.4 : 5.4)

function floor(root: CostaGroup, lite?: CostaDetail) {
  const base = group(root, 'Suspended foundation slab')
  box(base, m.shell, 0, -0.15, 0, 14, 0.2, 8)
  box(base, m.basalt, 0, -0.035, 0, 14, 0.03, 8)
  for (const x of [-6.977, 6.977]) box(base, m.frame, x, -0.02, 0, 0.046, 0.04, 8)
  const g = group(root, 'Staggered wide planks')
  const boards = [
    oak,
    ...[0xc99566, 0xdeb083, 0xd7a778].map((c, i) => finish('Planed ash ' + i, c, 0.49, 0, 'oak')),
  ]
  const rows = lite ? 20 : 40
  for (let r = 0; r < rows; r++) {
    const depth = 8 / rows,
      z = (r + 0.5) * depth - 4
    const end = z < -0.4 ? 1.5 : 6.954
    for (let a = -6.954, j = 0; a < end; j++) {
      const b = Math.min(end, a + (lite ? 14 : j === 0 ? 1.1 + ((r * 7) % 5) * 0.53 : 3.25))
      box(
        g,
        boards[(r + 3 * j + Math.floor(r / 5)) % 4],
        (a + b) / 2,
        -0.01,
        z,
        b - a - 0.002,
        0.02,
        depth - 0.002,
      )
      a = b
    }
    if (z < -0.4) box(g, m.stone, 4.227, -0.01, z, 5.454, 0.02, depth - 0.002)
  }
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 6; j++)
      box(g, m.travertine, 1.8 + i * 0.6, 0.003, -3.7 + j * 0.6, 0.597, 0.006, 0.597)
  box(g, m.brass, 1.498, 0.003, -2.2, 0.012, 0.006, 3.6)
}

function splitStone(
  g: CostaObject3D,
  lite: CostaDetail | undefined,
  a: number,
  b: number,
  z: number,
  h = 3,
) {
  const count = lite ? 5 : 16
  for (let row = 0; row < count; row++) {
    for (let x = a, j = 0; x < b; j++) {
      const n = 13 * row + 7 * j + Math.floor(a * 500)
      const next = Math.min(b, x + (lite ? 4 : 0.36 + 0.59 * (0.5 + 0.5 * Math.sin(n * 21))))
      const end = b - next < 0.15 ? b : next
      box(
        g,
        shale[Math.abs(n) % 5],
        (x + end) / 2,
        ((row + 0.5) * h) / count,
        z + 0.009 * Math.sin(n),
        end - x - 0.009,
        h / count - 0.009,
        0.068,
      )
      x = end
    }
  }
}
function planks(
  g: CostaObject3D,
  lite: CostaDetail | undefined,
  a: number,
  b: number,
  z: number,
  y = 0,
  h = 3,
) {
  const n = Math.ceil((b - a) / (lite ? 0.53 : 0.139)),
    w = (b - a) / n
  for (let i = 0; i < n; i++)
    box(g, i % 7 === 0 ? russet : ember, a + (i + 0.5) * w, y + h / 2, z, w - 0.007, h, 0.036)
}

function shell(root: CostaGroup, lite?: CostaDetail) {
  const rear = group(root, 'Arrival facade')
  for (const [a, b] of [
    [-6.799, -4.101],
    [-3.899, -3.8],
    [-2.2, 1.399],
    [1.601, 6.799],
  ] as const) {
    box(rear, plaster, (a + b) / 2, 1.5, -3.9, b - a, 3, 0.2)
    if (b < 0) planks(rear, lite, a, b, -4.019)
    else splitStone(rear, lite, a, b, -4.031)
  }
  box(rear, m.walnut, -3, 2.91, -3.9, 1.6, 0.18, 0.2)
  // Interior partition and transoms. Sliders are existing Nido components.
  const core = group(root, 'Service spine')
  let last = -3.8
  for (const z of [-1.8, 1.65]) {
    const a = z - 0.57
    box(core, plaster, 1.5, 1.5, (a + last) / 2, 0.16, 3, a - last)
    box(core, plaster, 1.5, 2.655, z, 0.16, 0.69, 1.14)
    last = z + 0.57
  }
  box(core, plaster, 1.5, 1.5, (last + 3.8) / 2, 0.16, 3, 3.8 - last)
  box(core, plaster, 4.19, 1.5, -0.4, 5.22, 3, 0.16)
  box(core, m.walnut, 4.19, 2.95, 0, 5.22, 0.1, 7.598)
  box(core, m.wall, 4.19, 2.889, 0, 5.218, 0.022, 7.594)
  for (const y of [3.04, 5.403]) box(core, m.walnut, 1.5, y, 0, 0.15, 0.08, 7.6)
  for (let j = 0; j < 8; j++) {
    box(core, m.glass, 1.5, 4.222, -3.325 + j * 0.95, 0.018, 2.282, 0.92)
    box(core, m.frame, 1.5, 4.222, -3.795 + j * 0.95, 0.086, 2.282, 0.034)
  }
  for (let i = 0; i < 5; i++)
    box(core, ember, 1.395, 3.215 + 0.231 * i, 0, 0.17, 0.041, 7.6).rotation.z = 0.22
  const east = group(root, 'Bedroom and spa', 6.9, 0, 0, -Math.PI / 2)
  for (const [a, b] of [
    [-3.799, -2.9],
    [-1.1, 3.799],
  ] as const) {
    box(east, plaster, (a + b) / 2, 1.5, 0, b - a, 3, 0.2)
    planks(east, lite, a, b, -0.12)
  }
  box(east, plaster, -2, 0.575, 0, 1.8, 1.15, 0.2)
  box(east, plaster, -2, 2.73, 0, 1.8, 0.54, 0.2)
  for (let i = 0; i < 18; i++)
    box(east, m.oak, -2.85 + i * 0.1, 1.83, -0.274, 0.029, 1.78, 0.15).rotation.y = 0.51
  for (const y of [0.94, 2.725]) box(east, m.frame, -2, y, -0.218, 1.85, 0.042, 0.245)
  for (let i = 0; i < (lite ? 12 : 36); i++)
    box(
      east,
      i % 3 === 0 ? oak : ember,
      0.165 + ((i + 0.5) * 3.06) / (lite ? 12 : 36),
      1.43,
      0.14,
      3.06 / (lite ? 12 : 36) - 0.012,
      2.86,
      0.07,
    )
  const n = lite ? 5 : 21
  for (let i = 0; i < n; i++)
    for (let j = 0; j < (lite ? 1 : 7); j++)
      box(
        core,
        green,
        1.58 + ((i + 0.5) * 5.22) / n,
        ((j + 0.5) * 2.876) / (lite ? 1 : 7),
        -3.785,
        5.22 / n - 0.004,
        2.876 / (lite ? 1 : 7) - 0.005,
        0.029,
      )
  const west = group(root, 'Kitchen and window seat', -6.9, 0, 0, Math.PI / 2)
  box(west, plaster, 1.45, 1.5, 0, 4.7, 3, 0.2)
  splitStone(west, lite, -0.9, 3.8, -0.143)
  for (const [y, h] of [
    [0.55, 1.1],
    [2.85, 0.3],
  ] as const)
    box(west, plaster, -2.35, y, 0, 2.9, h, 0.2)
  for (let j = 0; j <= 4; j++) box(west, ember, -3.77 + j * 0.71, 1.9, 0, 0.06, 1.6, 0.188)
  for (const y of [1.13, 2.67]) box(west, m.oak, -2.35, y, 0, 2.9, 0.06, 0.235)
  box(west, m.glass, -2.35, 1.9, 0, 2.8, 1.5, 0.018)
  for (let i = 0; i < 8; i++)
    box(west, ember, -2.35, 1.205 + i * 0.201, -0.216, 2.89, 0.028, 0.227).rotation.x = -0.48
  for (const x of [-3.74, -0.96]) box(west, m.frame, x, 1.9, -0.21, 0.048, 1.64, 0.239)
  const front = group(root, 'Terrace openings')
  for (const [a, b, c] of [
    [-6.799, -3.101, -4.95],
    [-2.899, 1.399, -0.8],
    [1.601, 6.799, 4.2],
  ] as const) {
    for (const [p, q] of [
      [a, c - 1.8],
      [c + 1.8, b],
    ] as const) {
      box(front, plaster, (p + q) / 2, 1.5, 3.9, q - p, 3, 0.2)
      if (q - p > 0.72) splitStone(front, lite, p, q, 4.032)
      else planks(front, lite, p, q, 4.02)
    }
    box(front, m.walnut, c, 2.865, 3.9, 3.6, 0.27, 0.197)
    for (let j = 0; j < 4; j++) box(front, ember, c, 2.77 + 0.061 * j, 4.02, 3.588, 0.033, 0.089)
    box(front, m.lamp, c, 2.733, 3.86, 3.46, 0.009, 0.024)
  }
}
function triangles(root: CostaGroup, lite?: CostaDetail) {
  for (const k of [-1, 1]) {
    const g = group(root, k > 0 ? 'Valley lights' : 'Hill lights', 0, 0, k * 3.9)
    for (const [a, b, n] of [
      [-6.9, 1.42, 8],
      [1.58, 6.9, 5],
    ] as const) {
      const slope = (top(b) - top(a)) / (b - a)
      box(
        g,
        m.walnut,
        (a + b) / 2,
        (top(a) + top(b)) / 2 - 0.033,
        0,
        Math.hypot(b - a, top(b) - top(a)),
        0.06,
        0.134,
      ).rotation.z = Math.atan(slope)
      for (let i = 0; i < n; i++) {
        const x = a + ((b - a) * i) / n,
          u = a + ((b - a) * (i + 1)) / n
        const h = top(x) - 3.24
        if (i) box(g, m.frame, x, 3.24 + h / 2, 0, 0.045, h, 0.116)
        const shape = new T.Shape()
        shape.moveTo(x, 3.24)
        shape.lineTo(u, 3.24)
        if (top(u) > 3.241) shape.lineTo(u, top(u))
        if (h > 0.001) shape.lineTo(x, top(x))
        shape.closePath()
        mesh(
          g,
          m.glass,
          new T.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: false }),
          0,
          0,
          -0.008,
        )
      }
      box(g, m.frame, (a + b) / 2, 3.261, 0, b - a, 0.042, 0.119)
      if (!lite)
        for (let x = a + 0.11; x < b; x += 0.26) {
          const h = top(x) - 3.24
          box(g, ember, x, 3.24 + h / 2, k * 0.145, 0.036, h, 0.125).rotation.y = 0.43
        }
    }
  }
}
// 1.60 m entrance frame. Pivot axis remains in the hinge stile.
function door(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Pivot frame')
  for (const x of [-0.77, 0.77]) box(g, m.walnut, x, 1.41, 0, 0.06, 2.82, 0.223)
  box(g, m.walnut, 0, 2.79, 0, 1.48, 0.06, 0.223)
  box(g, m.frame, 0, 0.007, 0, 1.48, 0.014, 0.188)
  const leaf = group(root, 'Alto_pivot', -0.66, 0, 0, -Math.PI / 2)
  box(leaf, russet, 0.66, 1.382, 0, 1.462, 2.71, 0.067)
  for (const s of [-1, 1]) {
    planks(leaf, lite, -0.07, 1.39, s * 0.052, 0.033, 2.7)
    for (const y of [0.765, 1.589]) box(leaf, m.brass, 1.22, y, s * 0.097, 0.038, 0.038, 0.069)
    cyl(leaf, m.brass, 1.22, 1.177, s * 0.142, 0.019, 0.945, 0.019, 12)
    box(leaf, m.frame, 1.337, 1.08, s * 0.076, 0.057, 0.167, 0.018)
    cyl(leaf, m.brass, 1.337, 1.079, s * 0.087, 0.015, 0.013, 0.015, 12).rotation.x = Math.PI / 2
  }
  for (const y of [0.018, 2.745]) cyl(g, m.brass, -0.66, y, 0, 0.032, 0.029)
}
export const altoShell: CostaDefinition[] = [
  ['costa-alto-floor', 'Alto · slab and ash floor', 'Buildings', floor, { height: 0 }],
  ['costa-alto-walls', 'Alto · stone and cedar enclosure', 'Buildings', shell, { height: 0 }],
  ['costa-alto-lights', 'Alto · screened clerestories', 'Buildings', triangles, { height: 0 }],
  ['costa-alto-pivot', 'Alto · cedar pivot entry', 'Buildings', door, { height: 0 }],
]
