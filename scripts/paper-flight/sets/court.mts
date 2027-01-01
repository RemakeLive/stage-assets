import type { Vec3, Key } from '../schema.mjs'
import type { Scenery, SetPath, Batch } from './types.mjs'
import { scene, pi, random, encode, kit } from './kit.mjs'
import { lamp, tools, books } from './windows.mjs'
import { tree } from './props.mjs'
import { stock } from '../dart.mjs'
import { point, state } from '../folds.mjs'
const water = -1.14
export function court(count = 8): Scenery {
  const s = scene('court', 'Pool of light', {
    sky: '#0f1d4f',
    horizon: '#445985',
    sunColor: '#7da6fe',
    sunPower: 0.76,
    fill: 0.245,
  })
  const { add, point: light, view } = s
  if (![8, 12, 80].includes(count)) throw new RangeError('Expected 8, 12 or 80 light records')
  const stone = 'b5a388/stone',
    edge = 'e6cca2/stone',
    amber = 'ffcd78/glow'
  for (const q of [-1, 1]) {
    const id = q < 0 ? 'west' : 'east',
      y = q < 0 ? 0.44 : -0.91
    add(id + '-room', 'Vault · ' + id, [6.55 * q, y, 0], ({ box }) => {
      box([7 * q, (y - 1.18) / 2, 0], [4.94, y + 1.18, 8.6], stone)
      box([7 * q, y + 4.49, 0], [5.12, 0.32, 8.8], stone)
      box([7 * q, y + 4.28, 0], [5, 0.11, 8.55], '79634b')
      for (let z = -2; z <= 2; z++)
        for (let j = 0; j < 3; j++)
          box([9.31 * q, y + 0.71 + j * 1.447, z * 1.715], [0.3, 1.443, 1.708], stone)
      box([7 * q, y + 2.17, -4.22], [4.99, 4.36, 0.23], stone)
      for (const z of [-3.93, 3.93]) {
        box([4.755 * q, y + 2.18, z], [0.41, 4.46, 0.41], edge)
        box([4.755 * q, y + 0.09, z], [0.52, 0.18, 0.52], stone)
      }
      for (let j = 0; j < 5; j++) box([7 * q, y + 4.2, j * 1.21 - 2.43], [4.48, 0.018, 0.03], amber)
    })
    add(id + '-plinth', 'Travertine desk · ' + id, [q * 6.48, y + 1.12, 0], ({ box }) => {
      box([q * 6.48, y + 1.036, 0], [3.56, 0.168, 3.96], edge)
      box([q * 6.48, y + 0.57, 0], [3.14, 0.76, 3.57], stone)
      box([q * 6.48, y + 0.127, 0], [2.84, 0.254, 3.28], '624d37')
      box([q * 6.48, y + 0.926, 0], [3.24, 0.028, 3.68], amber)
    })
    for (const z of count > 8 ? [-2.8, 2.8] : [-2.8])
      light(id + (z < 0 ? '-rear' : '-front'), 'Recessed light', [5.59 * q, y + 0.36, z], '#ffad54', 2.7)
  }
  lamp(s, 'atelier', [-7.22, 1.56, -1.15], 'black')
  tools(s, 'brushes', [-7.85, 1.56, -1.19])
  books(s, 'volumes', [-6.06, 1.56, -1.65])
  add('sun', 'Alabaster wall lantern', [9, 1.54, -0.5], ({ rod, torus }) => {
    rod([9.02, 1.54, -0.5], [9.135, 1.54, -0.5], 1.19, 'ffe5aa/glow', 1.19, 96)
    torus([9.05, 1.54, -0.5], 1.209, 0.035, 'ba814c', [0, pi / 2, 0])
  })
  light('halo', 'Lantern halo', [8.72, 1.54, -0.5], '#ffad4d', 9)
  light('arrival', 'Gallery light', [6.61, 2.17, 0.11], '#ffbe68', 6)
  add('steps', 'West stair', [-3.52, -0.28, -2.1], ({ box }) => {
    for (let i = 0; i < 9; i++) {
      const h = 0.44 - (i + 1) * 0.15
      box([-4.4 + 0.27 * i, h - 0.21, -2.16], [0.29, 0.42, 3.36], stone)
      box([-4.257 + 0.27 * i, h - 0.034, -2.16], [0.014, 0.019, 3.32], amber)
    }
  })
  add('loggia', 'Colonnade', [0, -0.95, -4.47], ({ box }) => {
    box([0, -1.062, -4.79], [10, 0.22, 2.18], stone)
    box([0, 2.38, -4.79], [10, 0.32, 2.18], stone)
    box([0, 2.215, -4.04], [9.51, 0.035, 0.058], amber)
    for (let j = -4; j <= 4; j++) {
      box([j * 1.072, 0.65, -4.53], [0.218, 3.23, 0.264], stone)
      box([j * 1.072, -0.85, -4.21], [0.204, 0.075, 0.18], amber)
    }
  })
  for (let j = -4; j <= 4; j += count > 8 ? 2 : 4)
    light('uplight' + (j + 4), 'Column uplight', [j * 1.072, -0.61, -4.04], '#ffb854', 2.13)
  if (count === 80)
    for (let j = 0; j < 34; j++)
      for (const side of [-1, 1])
        light(
          'rim-' + j + (side < 0 ? '-north' : '-south'),
          'Recessed rim ' + (j + 1),
          [-4.95 + 0.3 * j, -0.83, side * 3.65],
          '#fcba68',
          0.075,
        )
  for (let i = 0; i < 5; i++)
    tree(s, 'cypress-' + i, [-6.84 + 3.44 * i, -1.41, -7.66], 1.65 + (i % 2), 353 + i)
  // Inverted silhouettes sit beneath a translucent tessellated water surface.
  // Keep lights, real architecture and reflected geometry separately editable.
  for (const [j, names] of [
    ['arcade', ['loggia', 'steps']],
    ['left', ['west-room', 'west-plinth']],
    ['right', ['east-room', 'east-plinth', 'sun']],
  ]) {
    const mirror = kit('reflection-' + j, 'Reflection · ' + j, [0, water, 0], () => {})
    const b: Batch = { p: [], n: [], idx: [], color: [], uv: [] }
    for (const asset of s.assets.filter((a) => names.includes(a.id)))
      for (const [style, src] of asset.batches) {
        const base = b.p.length / 3
        for (let i = 0; i < src.p.length; i += 3) {
          const x = src.p[i] + asset.origin[0],
            y = src.p[i + 1] + asset.origin[1],
            z = src.p[i + 2] + asset.origin[2]
          b.p.push(x, water - y, z)
          b.n.push(src.n[i], -src.n[i + 1], src.n[i + 2])
          const k = style === 'glow' ? 1.17 : 0.083
          b.color.push(
            Math.min(1, k * src.color[i]),
            Math.min(1, k * src.color[i + 1]),
            Math.min(1, k * src.color[i + 2] + 0.026),
          )
        }
        for (const v of src.idx) b.idx.push(base + v)
      }
    mirror.batches.set('mirror', b)
    s.assets.push(mirror)
  }
  add('water', 'Reflecting basin', [0, water, 0], ({ grid }) => {
    grid(
      88,
      74,
      (u, v) => [
        9.1 * (u - 0.5),
        water + 0.008 * Math.sin(92 * u + 17 * v) * Math.cos(112 * v),
        -3.84 + 12 * v,
      ],
      '133756/water',
    )
  })
  add('glints', 'Ripple highlights', [0, water, 0], ({ grid }) => {
    const rand = random(213)
    for (let i = 0; i < 970; i++) {
      const x = (rand() - 0.5) * 8.9,
        z = -3.66 + 10.82 * rand(),
        r = 0.017 + rand() ** 3 * 0.27
      const gold = (x > 2.56 || z < -2.6 || x < -3.56) && rand() > 0.38
      grid(
        1,
        1,
        (u, v) => [x + (u - 0.5) * r, water + 0.012, z + v * 0.012 + (u - 0.5) * 0.022],
        gold ? (i % 2 ? 'ca8741/glow' : 'f2c580/glow') : i % 2 ? '304775/glow' : '466494/glow',
      )
    }
  })
  const start: Vec3 = [-6.21, 1.59, 0]
  const end: Vec3 = [6.18, 0.24, 0]
  const path: SetPath['path'] = [
    [0, ...start, 0, 0],
    [0.16, -4.31, 1.93, 0.09, 7, 2],
    [0.34, -2.21, 1.38, 0.26, -7, -7],
    [0.57, 0.84, 0.56, 0.39, -9, -11],
    [0.79, 3.57, 0.56, 0.11, 3, 9],
    [1, ...end, 0, 0],
  ]
  const mirror: SetPath['mirror'] = (put, keys) => {
    const m = kit('water-dart', 'Reflected paper', [0, 0, 0], () => {})
    const { v, index } = stock()[0]
    const p = v.flatMap(({ panel, q, face }) => point(panel, q, face, state(540, panel.side)).toArray())
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i]
      p[i] = -p[i + 2]
      p[i + 1] *= -1
      p[i + 2] = x
    }
    m.batches.set('mirror', {
      p,
      idx: index,
      n: v.flatMap(() => [0, 1, 0]),
      uv: [],
      color: v.flatMap(() => [0.68, 0.675, 0.68]),
    })
    const ghost: Key[] = keys.map((k) => ({
      ...k,
      position: [k.position[0], 2 * water - k.position[1], k.position[2]],
      rotation: [-k.rotation[0], 0, -k.rotation[2]],
    }))
    const { bytes, tris } = encode(m)
    put(m.id, m.name, ghost[0].position, bytes, tris, ghost)
  }
  view(0, [-8.48, 2.75, 1.79], [-5.8, 2.02, 0.01], 46)
  view(1950, [0.2, 2.23, 15.6], [0, 0.62, -0.4], 45)
  view(3930, [-2.88, 0.34, 10.94], [0.5, -1.06, 0], 42)
  view(6230, [0.42, 1.16, 3.57], [4.51, 0.68, -0.27], 41)
  view(7870, [3.47, 1.19, 2.97], [6.52, 0.84, 0], 40)
  return Object.assign(s, { start, end, path, mirror })
}
