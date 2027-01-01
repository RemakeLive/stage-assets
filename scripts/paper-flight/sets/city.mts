import type { Vec3 } from '../schema.mjs'
import type { Scenery, SetPath } from './types.mjs'
import { scene, pi, random } from './kit.mjs'
import { pencil, tree } from './props.mjs'
const page = 'fff6df/paper',
  height = (x: number) => 0.25 - 0.41 * Math.exp(-Math.abs(x) * 1.56) - 0.02 * Math.abs(x / 9)
export function city(): Scenery {
  const s = scene('folio', 'The paper city', {
    sky: '#5c5046',
    horizon: '#9f8d76',
    sunColor: '#fff0d4',
    sunPower: 1.82,
    fill: 0.87,
  })
  const { add, view } = s
  const rng = random(122)
  add('worktop', 'Oak drawing board', [0, -0.9, 0], ({ box }) => {
    for (let z = -8; z <= 8; z++)
      box([0, -1.14, z * 1.8], [36, 0.35, 1.798], z % 2 ? '997352/oak' : 'a48060/oak')
  })
  add('binding', 'Cloth binding', [0, -0.85, 0], ({ box, rod }) => {
    for (const q of [-1, 1]) box([4.69 * q, -0.836, 0], [9.27, 0.21, 11.68], '704632/linen')
    rod([0, -0.77, -5.84], [0, -0.77, 5.84], 0.197, '553b2c/linen')
  })
  for (const q of [-1, 1]) {
    const key = q > 0 ? 'east' : 'west'
    add(key + '-pages', q > 0 ? 'Receiving page' : 'Drawing page', [4.6 * q, 0, 0], ({ grid, box }) => {
      for (let j = 0; j < 14; j++) {
        const t = j / 14,
          w = 9.18 - 0.17 * t,
          h = -0.719 + 0.85 * t
        const color = ['eee0c9', 'e5d0b3', 'fff3d9'][j % 3]
        const top = (x: number) => -0.718 + (height(x) + 0.718) * t
        for (const z of [-1, 1])
          grid(40, 1, (u, v) => [q * u * w, top(u * w) + v * 0.025, z * (5.61 + 0.004 * rng())], color)
        grid(1, 1, (u, v) => [q * w, top(w) + v * 0.026, (u - 0.5) * 11.24], color)
        grid(40, 1, (u, v) => [q * u * w, top(u * w) + 0.02, (v - 0.5) * 11.25], color)
      }
      grid(92, 61, (u, v) => [q * u * 9.03, height(u * 9.03), 11.24 * (v - 0.5)], page)
      grid(1, 2, (u, v) => [q * 9.03, height(9.03) - v * 0.028, (u - 0.5) * 11.24], page)
    })
    add(key + '-stairs', 'Folded terraces · ' + key, [q * 2, 0, 0], ({ box }) => {
      for (const z of [-1, 1])
        for (let i = 0; i < 14; i++) {
          const x = q * (0.48 + i * 0.273),
            h = 0.64 - 0.038 * i
          box([x, height(x) + h / 2 - 0.02, z * (1.32 + 0.11 * i)], [0.275, h + 0.03, 1.38], 'fff5de')
        }
    })
    for (const z of [-1, 1]) {
      add(
        key + (z < 0 ? '-skyline' : '-foreground'),
        'Paper façades · ' + key + (z < 0 ? ' north' : ' south'),
        [q * 3, 0, z * 3],
        ({ box, rod, grid }) => {
          const rows = z < 0 ? 3 : 1
          for (let row = 0; row < rows; row++)
            for (let i = 0; i < (z < 0 ? 10 : 6); i++) {
              const x = q * (0.51 + i * 0.785),
                zz = z * (2.35 + row * 1.05 + i * 0.11 + rng() * 0.18 + (z > 0 ? 0.56 : 0))
              const h = (0.73 + rng() * 1.87 + row * 0.58) * (1 - i * 0.046) * (z > 0 ? 0.35 : 1),
                w = 0.42 + rng() * 0.31,
                d = 0.42 + rng() * 0.29
              const y = height(x),
                c = ['fff4dc', 'fff9ea', 'f6e6c9'][i % 3]
              box([x, y + h / 2 - 0.05, zz], [w, h + 0.1, d], c)
              if ((i + row) % 3 === 0) {
                box([x, y + h + 0.085, zz], [w * 0.66, 0.18, d * 0.7], c)
                rod([x, y + h + 0.17, zz], [x, y + h + 0.51, zz], 0.012, c)
              }
              for (let k = 0; k < 5; k++) {
                const u = (k - 2) * w * 0.218
                box([x + u, y + h * 0.52, zz + d / 2 + 0.042], [0.031, h * 0.96, 0.132], c)
              }
              if (i % 2)
                for (let j = 0; j < 4; j++)
                  box([x, y + h * (0.32 + j * 0.19), zz], [w + 0.12, 0.035, d + 0.11], c)
              else {
                grid(1, 1, (u, v) => [x + w * (u - 0.5), y + h + v * 0.4, zz - d * 0.5 + d * v], page)
                box([x, y + 0.12, zz], [w + 0.13, 0.24, d + 0.13], c)
              }
            }
        },
      )
    }
  }
  add('ring', 'Die-cut paper portal', [0, 1.55, 0], ({ grid }) => {
    for (let j = 0; j < 11; j++) {
      const x = (j - 5) * 0.077,
        R = 1.57 - 0.013 * Math.abs(j - 5)
      const p = (u: number, v: number, r: number): Vec3 => [x + u, 1.55 + r * Math.cos(2 * pi * v), r * Math.sin(2 * pi * v)]
      for (const k of [-1, 1]) grid(1, 92, (u, v) => p(k * 0.033, v, R + 0.072 * u), page)
      for (const r of [R, R + 0.072]) grid(1, 92, (u, v) => p(0.066 * (u - 0.5), v, r), page)
    }
  })
  add('sketch', 'Graphite construction lines', [-6, 0.24, 0], ({ grid }) => {
    const line = (x: number, z: number, w: number, d: number) =>
      grid(16, 1, (u, v) => [x + w * u, height(x + w * u) + 0.004, z + d * v], 'a89c88')
    for (let i = 0; i < 20; i++) {
      const x = -8.34 + rng() * 3.8,
        z = rng() * 5.8 - 2.95,
        w = 0.27 + rng() * 0.98,
        d = 0.22 + rng() * 1.04
      for (let k = 0; k < 2; k++) {
        line(x, z + k * d, w, 0.011)
        line(x + k * w, z, 0.009, d)
      }
    }
    for (let i = 0; i < 25; i++) line(-8.6 + i * 0.204, -3.53, 0.004, 7)
    for (let i = 0; i < 8; i++) line(-8.6, -3.53 + i, 5, 0.004)
  })
  add('seal', 'Vermilion landing mark', [7.44, height(7.31), 0], ({ rod }) =>
    rod([7.44, 0.226, 0], [7.44, 0.243, 0], 0.194, 'd33418', 0.194, 48),
  )
  pencil(s, 'lead', [-6.7, 0.356, 2.4], -0.31, 1.2)
  for (const [i, x, z] of [
    [0, 4.45, -2.14],
    [1, -3.28, 3.49],
    [2, 6.75, -2.74],
  ])
    tree(s, 'paper-tree-' + i, [x, height(x), z], 0.74, 142 + i, true)
  const start: Vec3 = [-6.74, height(-6.74) + 0.035, 0]
  const end: Vec3 = [6.23, height(6.23) + 0.035, 0]
  const path: SetPath['path'] = [
    [0, ...start, 0, 0],
    [0.13, -5.25, 0.51, 0, 9, 1],
    [0.32, -2.73, 1.19, 0.06, 8, 9],
    [0.5, 0, 1.44, 0, 0, 1],
    [0.71, 3.35, 1.14, -0.04, -7, -12],
    [0.87, 5.45, 0.48, 0, -4, 1],
    [1, ...end, 0, 0],
  ]
  view(0, [-9.58, 2.02, 3.86], [-5.57, 0.57, -0.34], 34)
  view(2100, [-10.2, 9.85, 13.2], [0, 0.72, 0], 38)
  view(4180, [5.24, 2.36, 4.56], [0.5, 1.31, 0], 33)
  view(5670, [7.26, 3.1, 7.21], [3.72, 1, -0.34], 33)
  view(7950, [7.3, 1.42, 4.9], [6.45, 0.53, 0.03], 28)
  return Object.assign(s, { start, end, path })
}
