import type { Detail as CostaDetail, Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Group as CostaGroup } from 'three'
import { m, group, box, cyl, pi, artwork } from './villa-kit.mjs'
import { finish } from './street-kit.mjs'
import { stone, teal } from './patio-upper-kit.mjs'

const pearl = finish('Pearl oak', 0xdda876, 0.58, 0, 'oak')
function shell(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Arcade podium')
  box(g, m.tile, 0, -0.1, -8, 24, 0.2, 12)
  box(g, stone, -11.9, 1.895, -8.02, 0.2, 3.79, 11.56)
  box(g, stone, -4, 1.895, -8.02, 0.2, 3.79, 11.56)
  box(g, stone, -1, 1.895, -13.9, 22, 3.79, 0.2)
  box(g, stone, 11, 1.895, -13.9, 2, 3.79, 0.2)
  for (const [z, d] of [
    [-13.54, 0.52],
    [-6.86, 9.24],
  ] as const)
    box(g, stone, 11.9, 1.895, z, 0.2, 3.79, d)
  box(g, stone, 11.9, 0.425, -12.38, 0.2, 0.85, 1.8)
  box(g, stone, 11.9, 2.975, -12.38, 0.2, 1.63, 1.8)
  if (lite === 'distant') return
  box(g, stone, 4, 1.895, -10.685, 0.18, 3.79, 6.23)
  box(g, stone, 4, 1.895, -4.335, 0.18, 3.79, 4.19)
  box(g, stone, 4, 3.05, -7, 0.18, 1.48, 1.14)
  for (const [x, w] of [
    [4.91, 1.64],
    [8.205, 2.67],
    [11.24, 1.12],
  ] as const)
    box(g, m.wall, x, 1.4, -8.87, w, 2.8, 0.18)
  for (const x of [6.3, 10.11]) box(g, m.wall, x, 2.555, -8.87, 1.14, 0.49, 0.18)
  box(g, m.wall, 8.1, 1.4, -11.38, 0.18, 2.8, 4.84)
  box(g, m.wall, 7.945, 3.295, -8.02, 7.71, 0.99, 11.56)
  box(g, pearl, 7.945, 0.002, -5.51, 7.71, 0.004, 6.54)
  box(g, pearl, 9.995, 0.002, -11.38, 3.61, 0.004, 4.84)
  box(g, m.tile, 6.05, lite ? 0.003 : 0.002, -11.38, 3.92, lite ? 0.006 : 0.004, 4.84)
  // Flush tile field and contrasting bands inlaid in the lobby terrazzo.
  for (const s of [-1, 1]) {
    box(g, m.basalt, s * 1.44, 0.001, -5, 0.113, 0.002, 5.52)
    box(g, m.brass, s * 1.538, 0.001, -5, 0.024, 0.002, 5.52)
    box(g, m.oak, 8.1 + s * 0.091, 0.043, -11.38, 0.02, 0.086, 4.84)
  }
  if (lite) return
  for (let i = 0; i < 26; i++) {
    box(g, m.travertine, 4.211 + i * 0.296, 0.004, -5.51, 0.004, 0.001, 6.54)
    for (let j = 0; j < 3; j++)
      box(
        g,
        m.travertine,
        4.36 + i * 0.296,
        0.004,
        -8.68 + 0.713 * (i % 3) + j * 2.17,
        0.292,
        0.001,
        0.005,
      )
  }
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 10; j++)
      box(
        g,
        (i + j) % 2 ? m.tile : m.stone,
        4.315 + i * 0.434,
        0.003,
        -13.556 + j * 0.483,
        0.431,
        0.006,
        0.48,
      )
  // Horizontal strips above the sleeping platform catch the cove light.
  for (let j = 0; j < 14; j++)
    box(g, j % 3 ? m.timber : pearl, 8.335 + j * 0.246, 1.968, -13.773, 0.239, 1.42, 0.047)
  box(g, m.lamp, 9.946, 2.687, -13.747, 3.45, 0.021, 0.015)
  const wall = group(g, 'Salon wall', 4.113, 0, -4.527, pi / 2)
  artwork(wall, 0, 1.666, 0, 1.35, 1.36, 1)
  for (const s of [-1, 1]) artwork(wall, s * 1.046, 1.666, 0, 0.63, 1.36)
  for (const x of [5.2, 7.93, 10.55])
    for (const z of [-3.64, -6.91, -10.45, -12.21]) {
      cyl(g, m.frame, x, 2.789, z, 0.085, 0.022)
      cyl(g, m.lamp, x, 2.776, z, 0.068, 0.01)
    }
}

function stair(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Return stair')
  box(g, m.stone, -2.275, 1.9, -12.615, 2.96, 0.2, 2.37)
  for (const side of [-1, 1]) {
    const x = -2.275 + side * 0.765
    for (let i = 0; i < 11; i++) {
      const z = -7.965 - i * 0.33,
        y = (side < 0 ? i + 1 : 23 - i) / 6
      const rise = side < 0 && !i ? 0.109 : 0.254
      box(g, stone, x, y - 0.057 - rise / 2, z, 1.43, rise, 0.33)
      box(g, m.tile, x, y - 0.028, z, 1.43, 0.058, 0.33)
      if (!lite) box(g, m.brass, x, y, z + side * -0.122, 1.37, 0.006, 0.024)
      if (i % 2 === 0 || !lite)
        for (const k of [-1, 1]) {
          box(g, teal, x + k * 0.65, y + 0.449, z, 0.022, 0.913, 0.022)
        }
    }
    for (const k of [-1, 1]) {
      const rail = box(g, m.oak, x + k * 0.65, (side < 0 ? 1 : 3) + 0.91, -9.615, 0.06, 0.057, 4.061)
      rail.rotation.x = -side * Math.atan(1 / (6 * 0.33))
    }
  }
  // Guard the open edge above the lower run, leaving the return unobstructed.
  for (let i = 0; i <= 10; i++) box(g, teal, -3.765 + i * 0.149, 4.52, -7.775, 0.024, 1.062, 0.033)
  box(g, m.oak, -3.02, 5.064, -7.775, 1.566, 0.058, 0.064)
}
function lift(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Ground floor lift')
  box(g, stone, 1.71, 1.895, -11.97, 4.4, 3.79, 3.66)
  box(g, teal, 1.71, 1.26, -10.096, 1.994, 2.52, 0.096)
  for (const s of [-1, 1]) {
    box(g, m.frame, 1.71 + s * 0.378, 1.16, -10.041, 0.75, 2.32, 0.024)
    box(g, m.brass, 1.71 + s * 0.85, 1.19, -10, 0.085, 2.38, 0.181)
    if (!lite)
      for (let i = 0; i < 9; i++)
        box(g, m.oak, 1.71 + s * (1.29 + i * 0.1), 1.895, -10.074, 0.07, 3.79, 0.142)
  }
  box(g, m.brass, 1.71, 2.433, -10, 1.789, 0.122, 0.181)
  box(g, m.dark, 1.71, 2.76, -10.104, 0.47, 0.21, 0.078)
  box(g, m.lamp, 1.71, 2.76, -10.061, 0.052, 0.119, 0.013)
  box(g, teal, 2.794, 1.12, -10.092, 0.157, 0.361, 0.112)
  for (const y of [1.053, 1.184]) cyl(g, m.brass, 2.794, y, -10.028, 0.035, 0.024).rotation.x = pi / 2
}
export const patioGround: CostaDefinition[] = [
  ['costa-patio-podium', 'Patio Sur · lobby and garden flat', 'Buildings', shell, { height: 0 }],
  ['costa-patio-stair', 'Patio Sur · brass return stair', 'Buildings', stair, { height: 0 }],
  ['costa-patio-lift', 'Patio Sur · lift lobby', 'Buildings', lift, { height: 0 }],
]
