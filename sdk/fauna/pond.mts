// SPDX-License-Identifier: MIT
import type { Part, Painter, Recipe, Masks } from './types.mjs'
// Original CC0 rigid pond profiles. Nose and tail tips span forty design
// cells in both styles. The catalog keeps its separate animated meshes.
import { profile } from './rigid.mjs'
import { noise } from './noise.mjs'

const masks = {
  body: 0xff0000,
  fin: 0x00ff00,
  tail: 0x0000ff,
  eye: 0,
  glint: 0xffffff,
  iris: 0xffff00,
  mouth: 0x808080,
}
const fixed: Masks = { eye: 0x191726, glint: 0xffffff, iris: 0xfac558, mouth: 0x993e31 }
const sides = [
  [-1, 'R'],
  [1, 'L'],
] as const

function fish(part: Part, gold: boolean) {
  const m = masks,
    h = gold ? 10 : 6
  part('Body', [0, h, 0], ({ oval, loft }) => {
    if (gold) {
      oval(m.body, 0, 10, 5, 12, 15, 22)
      oval(m.body, 0, 10, -4, 6, 7, 10)
      loft(m.fin, [15, 0, 1, 2, 13], [19, 0, 0, 2, 10], [21, 0, -3, 1, 3])
    } else {
      oval(m.body, 0, 6, 2, 7, 9, 26)
      oval(m.body, 0, 6, -9, 4, 5, 9)
      loft(m.fin, [9, 0, 1, 2, 15], [12, 0, 0, 2, 12], [14, 0, -4, 1, 3])
    }
  })
  part('Head', [0, h, 12], ({ oval, loft, voxel }) => {
    oval(m.body, 0, h, 14, gold ? 9 : 6, gold ? 10 : 6, 11)
    oval(m.mouth, 0, h - 1, 19, 3, 1.7, 2)
    for (const [s] of sides) {
      const x = (gold ? 4 : 2.6) * s,
        w = gold ? 3.8 : 2.6
      oval(m.iris, x, h + 1, 16, w, w, w)
      oval(m.eye, x + 0.6 * s, h + 1, 16.7, w * 0.76, w * 0.76, w * 0.76)
      if (!voxel) oval(m.glint, x + s * 1.1, h + 1.4, gold ? 17.95 : 17.4, 0.65, 0.65, 0.65)
      if (!gold) loft(m.fin, [h - 3, 2.6 * s, 18, 0.75, 1], [h - 1, 1.1 * s, 19, 1, 1.4])
    }
  })
  for (const [s, id] of sides) {
    const x = gold ? 5 : 3
    part('Fin' + id, [x * s, h - 2, 8], ({ loft }) => {
      loft(m.fin, [h - 5, (x + 4) * s, 2, 2, 5], [h - 3, (x + 2) * s, 5, 5, 8], [h - 1, x * s, 8, 2, 5])
      loft(m.fin, [h - 5, (x + 1) * s, -4, 2, 4], [h - 2, (x - 1) * s, -1, 3, 6])
    })
  }
  part('Tail', [0, h, gold ? -7 : -12], ({ loft, child }) => {
    if (!gold) {
      loft(
        m.tail,
        [0, 0, -18, 1.5, 4],
        [1, 0, -18, 1.5, 4],
        [4, 0, -15, 2, 8],
        [6, 0, -13, 2, 6],
        [8, 0, -15, 2, 8],
        [11, 0, -18, 1.5, 4],
        [12, 0, -18, 1.5, 4],
      )
      return
    }
    loft(m.tail, [7, 0, -8, 4, 6], [13, 0, -8, 4, 6])
    // Paired, laterally splayed fans with separate upper and lower points.
    for (const [s, id] of sides)
      child('Fan' + id, [s, 10, -9], ({ loft }) => {
        loft(
          m.tail,
          [0, 6 * s, -18, 2, 4],
          [1, 6 * s, -18, 2, 4],
          [6, 4 * s, -14, 3, 11],
          [10, 2 * s, -11, 3, 9],
          [14, 4 * s, -14, 3, 11],
          [19, 6 * s, -18, 2, 4],
          [20, 6 * s, -18, 2, 4],
        )
      })
  })
}

function paint(r: Recipe): Painter {
  const [base, mark, rim, fin] = r.palette.map((c) => parseInt(c.slice(1), 16))
  const gold = r.species === 'goldfish',
    mid = gold ? 10 : 6
  return (mask, x, y, z) => {
    if (Object.hasOwn(fixed, mask)) return fixed[mask]
    if (mask !== 'body') {
      const ray = mask === 'tail' ? Math.atan2(y - mid, -z - (gold ? 7 : 12)) * 17 : x * 3 + z
      return Math.cos(ray) > 0.8 ? mark : fin
    }
    const field = noise(x / 5, y / 5, z / 5, r.seed)
    const patch = r.pattern === 'sarasa' || r.pattern === 'mirror' ? field > 0.52 : y > mid + 3 - 4 * field
    if (y < mid - (gold ? 4 : 2.5)) return rim
    // Staggered scale arcs break into larger scales on the mirror carp.
    const step = r.pattern === 'mirror' ? 3.6 : 2.25
    const row = Math.floor(y / step),
      t = z / step + 0.5 * row,
      u = t - Math.round(t)
    const edge = y / step - row + 0.85 * u * u
    if (z < 12 && edge > 0.79 && edge < 0.95) return rim
    return patch ? mark : base
  }
}

const channels = ['Base', 'Markings', 'Scale rim', 'Fins']
export const pond = [
  profile(
    'carp',
    'Fish',
    'scales',
    masks,
    (part) => fish(part, false),
    0.52 / 40,
    channels,
    {
      bronze: ['#b37a38', '#65432f', '#f1c883', '#ab5431'],
      mirror: ['#768c76', '#355849', '#dddbb1', '#617874'],
    },
    paint,
  ),
  profile(
    'goldfish',
    'Fish',
    'scales',
    masks,
    (part) => fish(part, true),
    0.295 / 40,
    channels,
    {
      tangerine: ['#ff9014', '#e23d0d', '#fff0b6', '#ffb840'],
      sarasa: ['#ffedcf', '#d92e22', '#ffc77b', '#fff5db'],
    },
    paint,
  ),
]
