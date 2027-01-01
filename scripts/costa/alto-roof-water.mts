import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
// Alto · each trough has two low points and four planes falling at 1:200.
// Cast catch pits discharge at the deck edge or into the rear gravel bed.
import * as T from 'three'
import { box, cyl, group, mesh, m, pi } from './villa-kit.mjs'
import { finish } from './street-kit.mjs'

const zinc = finish('Mottled zinc', 0x535555, 0.46, 0.54, 'concrete')
const dark = finish('Oil rubbed bronze', 0x483b31, 0.42, 0.55)
const copper = finish('Weathered copper', 0xad7048, 0.43, 0.62)
const outlet = 8.35,
  wall = 7.13
const fall = (z: number) => Math.abs(Math.abs(z) - 3.9) * 0.005

function trough(g: CostaObject3D, y: number, side: number, lite?: CostaDetail) {
  // Form the sides and hem independently of the base, keeping both
  // 132 mm scuppers open all the way down to their collection hoppers.
  function fold(x: number, dy: number, w: number, h: number, a: number, b: number, mat = zinc) {
    const rise = fall(b) - fall(a)
    box(
      g,
      mat,
      side * x,
      y + dy + (fall(a) + fall(b)) / 2,
      (a + b) / 2,
      w,
      h,
      Math.hypot(b - a, rise),
    ).rotation.x = -Math.atan2(rise, b - a)
  }
  for (const [a, b] of [
    [-5.35, -3.9],
    [-3.9, 0],
    [0, 3.9],
    [3.9, 5.7],
  ] as const) {
    const cutA = Math.abs(a) === 3.9,
      cutB = Math.abs(b) === 3.9
    fold(outlet, 0.006, 0.204, 0.012, a + (cutA ? 0.066 : 0), b - (cutB ? 0.066 : 0), dark)
    for (const s of [-1, 1]) {
      fold(outlet + 0.097 * s, 0.09, 0.012, 0.161, a, b)
      if (!lite)
        fold(outlet + 0.084 * s, 0.006, 0.036, 0.012, cutA ? a : b - 0.066, cutA ? a + 0.066 : b, dark)
    }
    fold(outlet + 0.092, 0.176, 0.035, 0.021, a, b, dark)
  }
  for (const z of [-5.35, 5.7]) box(g, zinc, side * outlet, y + 0.091 + fall(z), z, 0.208, 0.184, 0.016)
  if (lite) return
  for (let i = 0; i < 16; i++) {
    const z = -5.14 + i * 0.702,
      base = y + fall(z)
    if (Math.abs(Math.abs(z) - 3.9) < 0.15) continue
    box(g, dark, side * 8.315, base - 0.006, z, 0.304, 0.016, 0.041)
    box(g, dark, side * 8.17, base + 0.039, z, 0.014, 0.087, 0.041)
    box(g, dark, side * 8.46, base + 0.077, z, 0.015, 0.174, 0.041)
    cyl(g, copper, side * 8.469, base + 0.136, z, 0.011, 0.009, 0.011, 6).rotation.z = pi / 2
  }
}

// Two swept bends carry water across the eave to the upright pipe.
// The centre line drops 76 mm between the bends.
function offset(g: CostaObject3D, y: number, z: number, side: number, lite?: CostaDetail) {
  const p = (x: number, dy: number) => new T.Vector3(side * x, y - dy, z)
  const line = new T.CurvePath<T.Vector3>()
  line.add(new T.CubicBezierCurve3(p(outlet, 0.086), p(outlet, 0.169), p(8.283, 0.228), p(8.204, 0.234)))
  line.add(new T.LineCurve3(p(8.204, 0.234), p(7.276, 0.31)))
  line.add(new T.CubicBezierCurve3(p(7.276, 0.31), p(7.197, 0.316), p(wall, 0.375), p(wall, 0.46)))
  mesh(g, zinc, new T.TubeGeometry(line, lite ? 10 : 30, 0.055, lite ? 6 : 12), 0, 0, 0)
}

function drain(g: CostaObject3D, y: number, side: number, z: number, lite?: CostaDetail) {
  const bottom = 0,
    top = y - 0.46,
    x = side * wall,
    n = lite ? 7 : 16
  cyl(g, dark, side * outlet, y - 0.048, z, 0.062, 0.098, 0.095, n)
  // Removable leaf grate over the rain head.
  if (!lite)
    for (let i = -2; i <= 2; i++)
      box(g, dark, side * outlet, y + 0.014, z + i * 0.025, 0.146, 0.008, 0.008)
  offset(g, y, z, side, lite)
  cyl(g, zinc, x, (top + bottom) / 2, z, 0.055, top - bottom, 0.055, n)
  cyl(g, dark, x, bottom + 0.123, z, 0.071, 0.246, 0.068, n)
  const pit = side * 7.142
  box(g, dark, pit, -0.16, z, 0.268, 0.28, 0.244)
  box(g, zinc, pit, -0.013, z, 0.278, 0.014, 0.254)
  if (lite) box(g, dark, pit, -0.003, z, 0.268, 0.006, 0.245)
  else for (let i = -6; i <= 6; i++) box(g, dark, pit, -0.003, z + i * 0.018, 0.267, 0.006, 0.012)
  for (const h of [0.56, 1.81]) {
    cyl(g, copper, x, h, z, 0.061, 0.039, 0.061, n)
    box(g, dark, side * 7.058, h, z, 0.12, 0.044, 0.035)
    if (lite) continue
    box(g, dark, side * 7.011, h, z, 0.026, 0.149, 0.061)
    for (const sign of [-1, 1]) {
      cyl(g, m.brass, side * 7.03, h + sign * 0.056, z, 0.009, 0.012, 0.009, 6).rotation.z = pi / 2
    }
  }
  if (lite) return
  // Union collar and capped side cleanout above the buried shoe.
  for (const h of [top, bottom + 0.25]) cyl(g, dark, x, h, z, 0.065, 0.061, 0.065, n)
  cyl(g, copper, side * outlet, y - 0.086, z, 0.068, 0.026, 0.068, n)
  cyl(g, copper, x, top - 0.037, z, 0.061, 0.02, 0.061, n)
  cyl(g, dark, x + side * 0.04, 0.357, z, 0.042, 0.091, 0.042, n).rotation.z = pi / 2
  cyl(g, copper, x + side * 0.09, 0.357, z, 0.047, 0.017, 0.047, 8).rotation.z = pi / 2
  cyl(g, dark, x + side * 0.104, 0.357, z, 0.02, 0.012, 0.02, 6).rotation.z = pi / 2
}
export function drainage(
  root: CostaGroup,
  lite: CostaDetail | undefined,
  soffit: (x: number) => number,
) {
  for (const side of [-1, 1]) {
    const g = group(root, side < 0 ? 'West rainwater run' : 'East rainwater run')
    const y = soffit(side * 8.25) + 0.01
    trough(g, y, side, lite)
    for (const z of [-3.9, 3.9]) drain(g, y, side, z, lite)
  }
}
