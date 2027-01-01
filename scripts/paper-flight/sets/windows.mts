import type { Vec3 } from '../schema.mjs'
import type { Scenery, SetPath, SetLayout } from './types.mjs'
import { scene, pi, random } from './kit.mjs'
import { tree, pencil } from './props.mjs'
export function lamp(s: SetLayout, id: string, p: Vec3, style: 'red' | 'black') {
  const [x, y, z] = p,
    coral = style === 'red',
    c = coral ? 'b73e23' : '312d29',
    brass = 'c18d53'
  s.add(id, coral ? 'Terracotta dome lamp' : 'Articulated task lamp', p, ({ lathe, rod, orb }) => {
    lathe(
      p,
      [
        [0.01, 0],
        [0.3, 0],
        [0.32, 0.02],
        [0.32, 0.067],
        [0.28, 0.083],
        [0.06, 0.117],
        [0.01, 0.117],
      ],
      c,
    )
    let a = x,
      h = y + 1.32
    if (coral) {
      rod([x, y + 0.08, z], [x, h, z], 0.033, c)
      rod([x, y + 0.13, z], [x, y + 0.27, z], 0.036, brass)
    } else {
      const joint = [x - 0.42, y + 0.96, z]
      a = x + 0.34
      h = y + 1.57
      for (const dz of [-0.06, 0.06]) {
        rod([x, y + 0.1, z + dz], [joint[0], joint[1], z + dz], 0.026, c)
        rod([joint[0], joint[1], z + dz], [a, h + 0.32, z + dz], 0.026, c)
      }
      for (const [xx, yy] of [[x, y + 0.12], joint, [a, h + 0.32]])
        rod([xx, yy, z - 0.115], [xx, yy, z + 0.115], 0.064, brass)
    }
    const edge = coral ? 0.48 : 0.32
    lathe(
      [a, h, z],
      coral
        ? [
            [0.46, 0],
            [0.48, 0],
            [0.48, 0.034],
            [0.45, 0.133],
            [0.392, 0.22],
            [0.284, 0.31],
            [0.17, 0.36],
            [0.06, 0.38],
            [0.001, 0.38],
          ]
        : [
            [0.32, 0],
            [0.32, 0.02],
            [0.135, 0.24],
            [0.12, 0.42],
            [0.04, 0.435],
            [0, 0.435],
          ],
      c,
    )
    rod([a, h - 0.008, z], [a, h + 0.005, z], edge - 0.009, 'ffda91/glow', edge - 0.009, 40)
    orb([a, h - 0.013, z], [0.087, 0.07, 0.087], 'fff1c6/glow')
  })
  s.point(
    id + '-bulb',
    'Warm bulb',
    [x + (coral ? 0 : 0.34), y + (coral ? 1.15 : 1.41), z],
    '#ffb65f',
    coral ? 5.8 : 2.1,
  )
}
export function desk(s: SetLayout, id: string, x: number, y: number, c = 'bc8651/oak') {
  s.add(id, 'Work table · ' + id, [x, y, 0], ({ box }) => {
    box([x, y - 0.091, 0], [4.86, 0.182, 4.95], c)
    for (const q of [-1, 1]) {
      box([x, y - 1.51, 2.04 * q], [4.14, 2.88, 0.135], c)
      box([x, y - 0.24, 2.04 * q], [4.55, 0.18, 0.17], '544232')
    }
  })
}
export function books(s: SetLayout, id: string, p: Vec3) {
  const [x, y, z] = p
  s.add(id, 'Bound volumes', p, ({ box }) => {
    for (let j = 0; j < 5; j++) {
      const h = 0.66 + ((j * 19) % 8) * 0.056,
        u = x + (j - 2) * 0.181
      box(
        [u, y + h / 2, z],
        [0.165, h, 0.64],
        ['a74e30', 'd8c19b', '475a57', '66523b', 'eee3cc'][j] + '/linen',
      )
      box([u, y + h - 0.015, z], [0.143, 0.027, 0.569], 'e5d8bd')
      for (let k = 0; k < 3; k++)
        box([u, y + 0.11 + 0.062 * k, z + 0.323], [0.142, 0.015, 0.01], 'edbe76')
    }
  })
}
export function tools(s: SetLayout, id: string, p: Vec3) {
  const [x, y, z] = p,
    rand = random(616)
  s.add(id, 'Pencil cup', p, ({ lathe, rod }) => {
    lathe(
      p,
      [
        [0.01, 0],
        [0.17, 0],
        [0.17, 0.464],
        [0.15, 0.464],
        [0.15, 0.02],
        [0.01, 0.02],
      ],
      'a87948',
    )
    for (let i = 0; i < 14; i++) {
      const dx = 0.57 * (rand() - 0.5),
        dz = 0.57 * (rand() - 0.5),
        h = 0.73 + rand() * 0.42
      rod([x, y + 0.06, z], [x + dx, y + h, z + dz], 0.023, i % 2 ? '382820' : 'd69944', 0.023, 6)
      rod(
        [x + dx, y + h, z + dz],
        [x + dx * 1.03, y + h + 0.102, z + dz * 1.03],
        0.023,
        'e7c695',
        0.002,
        6,
      )
    }
  })
}
export function windows(): Scenery {
  const s = scene('windows', 'Between two windows', {
    sky: '#a6c8df',
    horizon: '#ffe6bf',
    sunColor: '#ffdfa8',
    sunPower: 3.1,
    fill: 0.65,
  })
  const { add, view } = s
  for (const q of [-1, 1]) {
    const y = q < 0 ? 1.5 : 0,
      x = 5.02 * q,
      key = q < 0 ? 'draft' : 'reader'
    add(key + '-room', 'Studio · ' + key, [x, y, 0], ({ box }) => {
      box([x + q * 3.14, y - 3.08, 0], [6.55, 0.26, 8.6], 'c8976a/oak')
      box([x + q * 3.14, y + 3.86, 0], [6.55, 0.25, 8.6], 'e6d7bb')
      box([x + q * 6.25, y + 0.42, 0], [0.23, 6.92, 8.6], q < 0 ? 'b48968/oak' : 'd6bf9b/stone')
      box([x + q * 3.14, y + 0.42, -4.22], [6.52, 6.92, 0.18], 'c8ab86/stone')
      for (let j = 0; j < 3; j++) {
        const xx = x + q * (2.81 + 1.09 * j)
        box([xx, y + 1.53, -4.05], [1, 1.51, 0.08], '493b2f')
        box([xx, y + 1.53, -3.993], [0.923, 1.433, 0.056], 'efdfc3/paper')
        box([xx, y + 1.55, -3.956], [0.6, 0.84, 0.024], ['83785d', 'b85e35', '32393a'][j])
      }
    })
    add(key + '-facade', 'Open window · ' + key, [x, y, 0], ({ box }) => {
      const paint = q < 0 ? 'd9c19f/stone' : '876042/oak'
      for (const z of [-3.3, 3.3]) box([x, y + 0.24, z], [0.25, 7.24, 2.12], paint)
      box([x, y - 1.85, 0], [0.25, 3.08, 4.61], paint)
      box([x, y + 3.52, 0], [0.25, 0.88, 4.61], paint)
      if (q > 0)
        for (let k = -33; k <= 33; k++) {
          const z = k * 0.13
          if (Math.abs(z) < 2.3) {
            box([x - 0.143, y - 1.84, z], [0.062, 3.05, 0.055], '6c4328')
            box([x - 0.143, y + 3.51, z], [0.062, 0.84, 0.055], '6c4328')
          } else box([x - 0.143, y + 0.24, z], [0.062, 7.24, 0.055], '6c4328')
        }
      for (const z of [-2.22, 2.22]) box([x, y + 1.4, z], [0.43, 3.51, 0.12], '2c2824')
      for (const h of [-0.33, 3.09]) box([x, y + h, 0], [0.49, 0.14, 4.65], '2c2824')
      box([x, y - 0.204, 0], [0.68, 0.116, 4.75], 'ab7147/oak')
    })
    add(key + '-casement', 'Brass hinge and sash · ' + key, [x, y, -2.2], ({ box, rod }) => {
      for (const a of [0, 1.94]) box([x - q * a, y + 1.39, -2.18], [0.081, 3.36, 0.1], '312b27')
      for (const h of [-0.22, 3]) box([x - 0.97 * q, y + h, -2.18], [1.94, 0.095, 0.103], '312b27')
      for (const h of [0.31, 2.54]) rod([x, y + h, -2.12], [x, y + h + 0.21, -2.12], 0.043, 'be925a')
    })
  }
  add('curtain', 'Linen in the breeze', [-5.04, 3.9, -1.83], ({ grid }) => {
    grid(
      78,
      26,
      (u, v) => [
        -5.22 + (0.19 + 0.16 * v) * Math.cos(30 * u) + 1.24 * v * v,
        4.63 - v * (2.89 - 0.29 * Math.sin(u * pi)),
        -2.44 + 1.44 * u + 0.28 * v * Math.sin(pi * u),
      ],
      'f5e4c1/linen',
    )
  })
  desk(s, 'start', -7.61, 1.5)
  desk(s, 'end', 7.61, 0, 'e0c9a6/oak')
  lamp(s, 'black', [-7.98, 1.5, -1.34], 'black')
  lamp(s, 'red', [8.26, 0, -0.97], 'red')
  books(s, 'shelf', [9.17, 0, -1.49])
  tools(s, 'pens', [-8.84, 1.5, -1.53])
  pencil(s, 'graphite', [-7.85, 1.563, 1.37], 0.095, 0.72)
  add('blueprint', 'Plan and trace', [-7.9, 1.5, 1.43], ({ box }) => {
    box([-7.9, 1.51, 1.43], [3, 0.015, 1.5], 'ebdec2/paper')
    for (let j = 0; j <= 6; j++) {
      box([-7.9, 1.52, 1.02 + j * 0.15], [2.3, 0.003, 0.009], '786b57')
      box([-8.9 + j * 0.32, 1.52, 1.43], [0.01, 0.003, 1.17], '786b57')
    }
  })
  add('yard', 'Garden wall and paving', [0, -3, -4.5], ({ box }) => {
    box([0, -4.8, 0], [16, 0.29, 13], '725c46/stone')
    for (let i = -4; i <= 4; i++)
      for (let j = 0; j < 8; j++)
        box(
          [1.92 * i, j * 2.19 - 3.58, -5.27],
          [1.912, 2.18, 0.27],
          (j % 2 ? '988d7f' : 'a79c8a') + '/stone',
        )
  })
  tree(s, 'olive', [0.62, -4.78, -1.6], 1.91, 41)
  tree(s, 'olive-west', [-3.84, -4.78, -3.45], 1.8, 246)
  tree(s, 'olive-east', [3.36, -4.78, -3.67], 1.59, 66)
  const start: Vec3 = [-6.93, 1.532, 0]
  const end: Vec3 = [7.22, 0.032, 0]
  const path: SetPath['path'] = [
    [0, ...start, 0, 0],
    [0.13, -5.11, 1.93, 0.08, 10, 3],
    [0.39, -1.74, 2.21, 0.26, 0, -12],
    [0.65, 2.14, 1.41, 0.26, -12, 13],
    [0.86, 5.27, 0.58, 0, -10, 1],
    [1, ...end, 0, 0],
  ]
  view(0, [-9.54, 2.95, 2.39], [-6.45, 2.03, -0.4], 42)
  view(2100, [0.1, 3.45, 14.7], [0, 1.47, 0], 39)
  view(4400, [1.46, 2.46, 8.85], [0.6, 1.62, 0], 33)
  view(6330, [0.83, 1.83, 2.85], [5.11, 0.74, -0.21], 38)
  view(8000, [5.16, 1.36, 3.78], [7.36, 0.56, -0.18], 36)
  return Object.assign(s, { start, end, path })
}
