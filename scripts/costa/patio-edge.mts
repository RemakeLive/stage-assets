import type { Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Group as CostaGroup } from 'three'
import { group, box, pi, m } from './villa-kit.mjs'
import { stone, teal, clay, ivory, sky, dusk } from './patio-upper-kit.mjs'
import { finish } from './street-kit.mjs'

// Optional city surround. The 56 × 43 m void accepts the complete district.
// Low-cost fronts are only detailed where visible from the public square.
function surround(root: CostaGroup) {
  const lots = group(root, 'Perimeter paving')
  const street = finish('Asphalt surround', 0x484747, 0.94, 0, 'asphalt')
  for (const s of [-1, 1]) {
    box(lots, stone, s * 46, -0.15, -2, 36, 0.3, 32)
    box(lots, street, s * 46, -0.22, 18, 36, 0.16, 8)
    box(lots, stone, s * 46, -0.15, 23.5, 36, 0.3, 3)
    for (const z of [14.584, 21.416]) box(lots, ivory, s * 46, -0.138, z, 36, 0.004, 0.105)
    box(lots, m.umber, s * 46, -0.138, 18, 36, 0.004, 0.092)
    box(lots, stone, 0, -0.15, s < 0 ? -34 : 41, 128, 0.3, 32)
  }
  const blocks = group(root, 'Neighbouring frontages')
  const tones = [stone, clay, ivory, m.travertine]
  function block(x: number, z: number, a: number, n: number, i: number) {
    const g = group(blocks, 'Infill', x, 0, z, a)
    const h = n * 3.23 + 0.32,
      w = 12,
      wall = tones[i % 4]
    box(g, wall, 0, h / 2, 0, w, h, w)
    box(g, stone, 0, h + 0.09, 0, w + 0.362, 0.18, w + 0.362)
    box(g, ivory, 0.83, h + 0.93, 0.28, 5.363, 1.557, 5.65)
    box(g, teal, 0.83, h + 1.769, 0.28, 5.674, 0.125, 6.121)
    for (const r of [0, pi * 0.5, -pi * 0.5]) {
      const f = group(g, 'Bays', 0, 0, 0, r)
      for (let j = 0; j < n; j++) {
        const y = 3.23 * j
        box(f, (i + j) % 5 ? sky : dusk, 0, y + 1.56, 6.04, 11.46, 2.27, 0.11)
        box(f, stone, 0, y + 2.789, 6.266, w, 0.178, 0.838)
        if (r === 0 || i % 2 === 0)
          for (let k = 0; k < 4; k++)
            box(f, teal, (k - 1.5) * 2.86, y + 1.574, 6.111, 0.083, 2.26, 0.042)
        if (!j) box(f, tones[(i + 2) % 4], 0, 2.709, 6.672, w - 0.1, 0.229, 1.51)
      }
      for (let k = -1; k <= 1; k++) box(f, wall, k * 2.83, h / 2, 6.206, 0.23, h, 0.466)
    }
  }
  for (const s of [-1, 1]) {
    block(s * 39, 5, 0, 3, 1)
    block(s * 55, 5, 0, 5, 2)
    block(s * 39, -10, (-s * pi) / 2, 6, 0)
    for (let i = 0; i < 3; i++) {
      block(s * (8 + i * 15), -29, 0, [5, 6, 4][i], i)
      block(s * (8 + i * 15), 37, pi, [3, 4, 6][i], 3 - i)
    }
  }
}
export const patioEdge: CostaDefinition = [
  'costa-patio-edge',
  'Patio Sur · connecting streets',
  'Buildings',
  surround,
  { height: 0 },
]
