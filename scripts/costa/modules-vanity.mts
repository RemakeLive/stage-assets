import type { Object3D as CostaObject3D } from 'three'
import { m, pi, group, box, cyl, lathe, beam, curve, vase } from './villa-kit.mjs'
import { steel } from './modules-kit.mjs'

function faucet(g: CostaObject3D, x: number) {
  const tap = group(g, 'Mixer', x, 0.773, -0.164)
  lathe(
    tap,
    m.brass,
    0,
    0,
    0,
    [
      [0, 0],
      [0.031, 0],
      [0.031, 0.011],
      [0.018, 0.016],
      [0.018, 0.126],
      [0.013, 0.13],
    ],
    20,
  )
  curve(
    tap,
    m.brass,
    [
      [0, 0.119, 0],
      [0, 0.252, 0],
      [0, 0.297, 0.022],
      [0, 0.319, 0.071],
      [0, 0.318, 0.133],
      [0, 0.289, 0.178],
      [0, 0.247, 0.186],
    ],
    0.014,
    24,
  )
  cyl(tap, m.brass, 0, 0.237, 0.186, 0.018, 0.037)
  cyl(tap, steel, 0, 0.218, 0.186, 0.014, 0.008)
  for (const side of [-1, 1]) {
    const xx = 0.128 * side
    cyl(tap, m.brass, xx, 0.008, 0, 0.032, 0.016)
    cyl(tap, m.brass, xx, 0.042, 0, 0.018, 0.066)
    box(tap, m.brass, xx + 0.019 * side, 0.079, 0, 0.088, 0.014, 0.021, 0.006)
    cyl(tap, side < 0 ? m.clay : m.art, xx, 0.086, 0, 0.006, 0.003, 0.006, 8)
  }
}

function vessel(g: CostaObject3D, x: number) {
  const bowl = lathe(
    g,
    m.bone,
    x,
    0.773,
    0.062,
    [
      [0, 0],
      [0.093, 0],
      [0.112, 0.008],
      [0.159, 0.051],
      [0.179, 0.094],
      [0.183, 0.132],
      [0.18, 0.138],
      [0.169, 0.138],
      [0.165, 0.131],
      [0.163, 0.096],
      [0.145, 0.061],
      [0.11, 0.029],
      [0.05, 0.017],
      [0, 0.017],
    ],
    32,
  )
  bowl.scale.x = 1.47
  cyl(g, steel, x, 0.794, 0.062, 0.029, 0.009, 0.029, 24)
  cyl(g, m.dark, x, 0.8, 0.062, 0.024, 0.006, 0.024, 24)
  cyl(g, m.brass, x, 0.806, 0.062, 0.027, 0.007, 0.026, 24)
  faucet(g, x)
}
function lights(g: CostaObject3D, x: number) {
  for (const [mat, r, z] of [
    [m.walnut, 0.319, -0.232],
    [m.brass, 0.316, -0.214],
    [m.mirror, 0.299, -0.196],
  ] as const) {
    const disc = cyl(g, mat, x, 1.544, z, r, 0.021, r, 48)
    disc.rotation.x = pi / 2
    disc.scale.z = 1.374
  }
  const lamp = group(g, 'Picture light', x, 2.067, -0.241)
  box(lamp, m.brass, 0, 0, 0.019, 0.18, 0.081, 0.047, 0.012)
  for (const s of [-1, 1]) {
    beam(lamp, m.brass, [s * 0.068, 0, 0.016], [s * 0.068, 0, 0.123], 0.009)
    beam(lamp, m.brass, [s * 0.229, 0, 0.126], [s * 0.274, 0, 0.126], 0.027, 0.027, 16)
    beam(lamp, m.frame, [s * 0.235, 0, 0.126], [s * 0.241, 0, 0.126], 0.029, 0.029, 16)
  }
  beam(lamp, m.lamp, [-0.235, 0, 0.126], [0.235, 0, 0.126], 0.024, 0.024, 16)
}
function front(g: CostaObject3D, x: number, y: number) {
  box(g, m.walnut, x, y, 0.241, 0.866, 0.289, 0.027, 0.007)
  for (let i = 0; i < 28; i++) {
    const xx = x + (i - 13.5) * 0.03
    box(g, m.oak, xx, y, 0.26, 0.018, 0.268, 0.018)
  }
  for (const s of [-1, 1]) box(g, m.brass, x + s * 0.104, y + 0.065, 0.274, 0.015, 0.016, 0.032)
  box(g, m.brass, x, y + 0.065, 0.291, 0.249, 0.02, 0.016, 0.006)
}
// Bottom drawers pull towards +Z by up to 360 mm.
function drawer(g: CostaObject3D, s: number) {
  const x = 0.438 * s
  const slide = group(g, s < 0 ? 'VanityDrawerL' : 'VanityDrawerR', x, 0.287, 0)
  front(slide, 0, 0)
  box(slide, m.timber, 0, -0.118, -0.002, 0.815, 0.023, 0.459)
  box(slide, m.oak, 0, -0.016, -0.22, 0.815, 0.217, 0.022)
  for (const side of [-1, 1]) {
    box(slide, m.oak, side * 0.397, -0.016, 0, 0.021, 0.217, 0.442)
    box(slide, steel, side * 0.412, -0.043, 0, 0.009, 0.026, 0.412)
    box(slide, m.linen, side * 0.195, -0.064, -0.016, 0.341, 0.083, 0.328, 0.032)
    box(slide, s > 0 ? m.moss : m.canvas, side * 0.195, 0.029, -0.016, 0.338, 0.099, 0.312, 0.032)
  }
}
function tray(g: CostaObject3D) {
  box(g, m.tile, 0, 0.789, 0.043, 0.221, 0.033, 0.342, 0.015)
  for (const s of [-1, 1]) {
    const x = 0.049 * s
    cyl(g, s > 0 ? m.art : m.olive, x, 0.893, 0.001, 0.042, 0.175, 0.042, 20)
    cyl(g, m.brass, x, 0.997, 0.001, 0.021, 0.034)
    box(g, m.brass, x, 1.023, 0.018, 0.017, 0.016, 0.059, 0.004)
    cyl(g, m.linen, x, 0.876, 0.001, 0.043, 0.05, 0.043, 20)
  }
  box(g, m.bone, 0, 0.827, 0.125, 0.115, 0.043, 0.079, 0.018)
  vase(g, -0.783, 0.773, 0.016, m.clay, 0.566, 3)
  for (let j = 0; j < 2; j++)
    box(g, j ? m.linen : m.moss, 0.782, 0.806 + 0.063 * j, 0.056, 0.181, 0.064, 0.297, 0.026)
}
export function vanity(g: CostaObject3D) {
  const cabinet = group(g, 'FlutedCabinet')
  box(cabinet, m.frame, 0, 0.055, -0.031, 1.673, 0.11, 0.441)
  box(cabinet, m.walnut, 0, 0.123, -0.011, 1.784, 0.03, 0.513)
  box(cabinet, m.walnut, 0, 0.592, -0.009, 1.783, 0.306, 0.47)
  for (const x of [-0.88, 0, 0.88]) box(cabinet, m.walnut, x, 0.289, -0.01, 0.021, 0.308, 0.466)
  for (const s of [-1, 1]) {
    front(cabinet, s * 0.438, 0.587)
    drawer(g, s)
  }
  box(cabinet, m.stone, 0, 0.755, 0.029, 1.8, 0.036, 0.542, 0.009)
  box(cabinet, m.stone, 0, 0.825, -0.234, 1.8, 0.161, 0.043, 0.005)
  const splash = group(g, 'TravertineWall')
  box(splash, m.basalt, 0, 1.1, -0.282, 1.798, 2.2, 0.036)
  for (let i = 0; i < 12; i++)
    box(
      splash,
      i % 3 ? m.travertine : m.stone,
      (i - 5.5) * 0.15,
      1.479,
      -0.254,
      0.147,
      1.439,
      0.023,
      0.002,
    )
  const dressing = group(g, 'Washstands')
  for (const s of [-1, 1]) {
    vessel(dressing, s * 0.438)
    lights(dressing, s * 0.438)
  }
  tray(dressing)
}
