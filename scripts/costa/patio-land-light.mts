import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
// Patio Sur • pressed metal lanterns and a two-level recirculating fountain.
import * as T from 'three'
import { group, mesh, cyl, box, beam, m, finish } from './street-kit.mjs'
import { lathe } from './villa-kit.mjs'

const { PI, sin, cos } = Math
const tau = PI * 2
const shell = finish('Bronze enamel', 0x164e52, 0.38, 0.47)
const brushed = finish('Brushed warm brass', 0xd7aa65, 0.34, 0.72)
const stone = finish('San Cristóbal limestone', 0xe1c9a6, 0.69, 0, 'stone')
const glaze = finish('Sea blue tile', 0x29646e, 0.31, 0.06, 'fired')
const shading = finish('Reed shadow', 0x175460, 0.33, 0.1, 'fired')
const water = finish('Sky reflections', 0x56b6bb, 0.22, 0.16, 'water')
const foam = finish('Whitewater', 0xc4f1ef, 0.19, 0.07, 'water')
const sheet = finish('Cascade', 0x96ded9, 0.23, 0.04, 'water', {
  side: T.DoubleSide,
  opacity: 0.69,
  transparent: true,
  depthWrite: false,
})

export function rill(root: CostaGroup, lite: CostaDetail = false) {
  const far = lite === 'distant',
    n = far ? 12 : lite ? 24 : 52
  const bowl = group(root, 'Reeded basin')
  if (far) cyl(bowl, stone, 0, 0.194, 0, 1.614, 0.388, 1.614, n)
  else {
    lathe(
      bowl,
      glaze,
      0,
      0,
      0,
      [
        [1.477, 0],
        [1.477, 0.082],
        [1.587, 0.122],
        [1.59, 0.358],
        [1.482, 0.358],
        [1.482, 0.194],
        [0, 0.194],
      ],
      n,
    )
    lathe(
      bowl,
      stone,
      0,
      0,
      0,
      [
        [1.637, 0.333],
        [1.637, 0.391],
        [1.617, 0.407],
        [1.379, 0.407],
        [1.359, 0.387],
        [1.359, 0.309],
      ],
      n,
    )
    lathe(
      bowl,
      brushed,
      0,
      0,
      0,
      [
        [1.604, 0.307],
        [1.604, 0.334],
      ],
      n,
    )
  }
  if (!lite) {
    for (let j = 0; j < 104; j++) {
      const p = group(bowl, 'Ceramic rib', 0, 0, 0, (tau * j) / 104)
      box(p, j % 3 === 0 ? shading : glaze, 0, 0.215, 1.587, 0.079, 0.181, 0.043)
      if (j % 4 === 0) box(p, m.grout, 0, 0.407, 1.492, 0.009, 0.002, 0.232)
    }
  }
  const pool = group(root, 'Pool and aerators')
  if (far) cyl(pool, water, 0, 0.386, 0, 1.371, 0.012, 1.371, n)
  else {
    const stations = lite ? 4 : 11
    const profile = []
    for (let i = 0; i <= stations; i++) {
      profile.push([1.404 * (1 - i / stations), 0.334 + 0.0035 * sin(i * 4.55)])
    }
    lathe(pool, water, 0, 0, 0, profile, n)
  }
  const cap = group(root, 'Spun bronze trumpet')
  lathe(
    cap,
    shell,
    0,
    0,
    0,
    far
      ? [
          [0.238, 0.277],
          [0.115, 0.81],
          [0.576, 1.19],
        ]
      : [
          [0.265, 0.277],
          [0.265, 0.367],
          [0.211, 0.407],
          [0.134, 0.472],
          [0.123, 0.81],
          [0.159, 0.935],
          [0.272, 1.048],
          [0.463, 1.124],
          [0.577, 1.182],
          [0.593, 1.212],
        ],
    n,
  )
  lathe(
    cap,
    brushed,
    0,
    0,
    0,
    [
      [0.597, 1.199],
      [0.597, 1.227],
      [0.532, 1.227],
    ],
    n,
  )
  lathe(
    cap,
    water,
    0,
    0,
    0,
    [
      [0.567, 1.222],
      [0, 1.232],
    ],
    n,
  )
  if (far) return
  cyl(cap, brushed, 0, 0.729, 0, 0.155, 0.053, 0.155, n)
  cyl(cap, brushed, 0, 0.457, 0, 0.19, 0.022, 0.19, n)
  // Eight divided overspill sheets leave the curved core visible.
  const fans = 8
  for (let j = 0; j < fans; j++) {
    const a = (tau * j) / fans,
      width = 0.441
    const geometry = new T.BufferGeometry(),
      p = [],
      f = []
    const steps = lite ? 2 : 9
    for (let k = 0; k <= steps; k++) {
      const t = k / steps,
        r = 0.569 + 0.352 * t,
        h = 1.23 - 0.91 * t * t
      const spread = width * (1 - 0.53 * t) * (1 + 0.056 * sin(t * 15 + 0.78 * j))
      for (const b of [a - spread * 0.5, a + spread * 0.5]) p.push(r * cos(b), h, r * sin(b))
      const q = k * 2
      if (k) f.push(q - 2, q, q + 1, q - 2, q + 1, q - 1)
    }
    geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geometry.setIndex(f)
    geometry.computeVertexNormals()
    mesh(pool, sheet, geometry)
    const u = 0.916 * cos(a),
      v = 0.916 * sin(a)
    if (!lite)
      for (const radius of [0.103, 0.159]) {
        lathe(
          pool,
          foam,
          u,
          0.341,
          v,
          [
            [radius + 0.008, 0],
            [radius, 0.008],
            [radius - 0.012, 0],
          ],
          14,
        )
      }
    if (!lite) {
      for (let k = 0; k < 6; k++) {
        const size = 0.009 + 0.007 * (1 + sin(j * 4 + k * 2.14))
        const b = a + k * 2.3999,
          s = 0.056 + (0.064 * k) / 6
        const spray = mesh(
          pool,
          foam,
          new T.IcosahedronGeometry(size),
          u + s * cos(b),
          0.347 + 0.024 * (1 + sin(b)),
          v + s * sin(b),
        )
        spray.scale.y = 1.36
      }
      const b = a + PI / 8
      const curve = new T.QuadraticBezierCurve3(
        new T.Vector3(0.045 * cos(b), 1.215, 0.045 * sin(b)),
        new T.Vector3(0.193 * cos(b), 1.945, 0.193 * sin(b)),
        new T.Vector3(0.42 * cos(b), 1.216, 0.42 * sin(b)),
      )
      mesh(pool, foam, new T.TubeGeometry(curve, 11, 0.011, 5, false))
    }
  }
  cyl(cap, shell, 0, 1.25, 0, 0.073, 0.072, 0.062, lite ? 6 : 16)
  cyl(cap, brushed, 0, 1.28, 0, 0.066, 0.017, 0.066, lite ? 6 : 16)
}

function lantern(g: CostaObject3D, lite?: CostaDetail) {
  const far = lite === 'distant'
  if (far) {
    cyl(g, shell, 0, 1.765, 0, 0.094, 3.53, 0.064, 5)
    cyl(g, m.diffuser, 0, 3.517, 0, 0.298, 0.107, 0.432, 7)
    cyl(g, shell, 0, 3.64, 0, 0.446, 0.155, 0.154, 7)
    return
  }
  const n = lite ? 7 : 12
  cyl(g, shell, 0, 1.71, 0, 0.078, 3.41, 0.051, n)
  cyl(g, shell, 0, 0.112, 0, 0.149, 0.224, 0.12, n)
  cyl(g, brushed, 0, 0.242, 0, 0.116, 0.039, 0.116, n)
  lathe(
    g,
    m.diffuser,
    0,
    0,
    0,
    [
      [0.067, 3.36],
      [0.341, 3.494],
      [0.398, 3.568],
    ],
    n,
  )
  lathe(
    g,
    shell,
    0,
    0,
    0,
    [
      [0.43, 3.549],
      [0.43, 3.604],
      [0.164, 3.729],
      [0, 3.729],
    ],
    n,
  )
  if (lite) return
  cyl(g, m.iron, 0, 0.013, 0, 0.202, 0.026, 0.202, 16)
  for (let i = 0; i < 4; i++) {
    const a = (PI * i) / 2
    cyl(g, m.steel, 0.172 * cos(a), 0.04, 0.172 * sin(a), 0.015, 0.027, 0.015, 6)
  }
  for (const y of [0.739, 0.764, 3.006, 3.037])
    cyl(g, brushed, 0, y, 0, y < 1 ? 0.078 : 0.066, 0.013, y < 1 ? 0.078 : 0.066, 10)
  cyl(g, shell, 0, 3.346, 0, 0.077, 0.063, 0.097, 12)
  lathe(
    g,
    brushed,
    0,
    0,
    0,
    [
      [0.431, 3.543],
      [0.431, 3.563],
    ],
    20,
  )
  for (let j = 0; j < 6; j++) {
    const a = (j * PI) / 3
    beam(
      g,
      shell,
      [0.061 * cos(a), 3.123, 0.061 * sin(a)],
      [0.397 * cos(a), 3.546, 0.397 * sin(a)],
      0.019,
      0.013,
      5,
    )
  }
  box(g, m.dark, 0, 0.489, 0.079, 0.054, 0.248, 0.018)
  for (const y of [0.392, 0.587])
    cyl(g, m.steel, 0, y, 0.092, 0.006, 0.013, 0.006, 6).rotation.x = PI / 2
}

// Opposing traffic sees a diamond on the near kerb. The walking
// figure is geometry so the sign still reads in offline exports.
function warning(g: CostaObject3D, lite?: CostaDetail) {
  const plate = group(g, 'Crossing caution', 0, 2.508, 0.127)
  const dia = (mat: CostaMaterial, u: number, s: number, d: number) =>
    (box(plate, mat, 0, 0, u, s, s, d).rotation.z = PI / 4)
  dia(m.dark, 0, 0.798, 0.039)
  dia(m.yellow, 0.021, 0.762, 0.008)
  dia(m.dark, 0.027, 0.705, 0.007)
  dia(m.yellow, 0.032, 0.671, 0.006)
  if (lite === 'distant') return
  if (!lite) {
    for (const y of [-0.214, 0.214]) {
      cyl(plate, m.steel, 0, y, -0.123, 0.07, 0.029, 0.07, 8)
      box(plate, m.iron, 0, y, -0.042, 0.078, 0.035, 0.056)
    }
  }
  const path = (x: number, y: number, X: number, Y: number, w = 0.042) => {
    box(plate, m.dark, (x + X) / 2, (y + Y) / 2, 0.039, Math.hypot(X - x, Y - y), w, 0.007).rotation.z =
      Math.atan2(Y - y, X - x)
  }
  cyl(plate, m.dark, -0.052, 0.196, 0.04, 0.049, 0.009, 0.049, lite ? 6 : 12).rotation.x = PI / 2
  path(-0.042, 0.127, 0.029, -0.049, 0.079)
  path(-0.031, 0.117, -0.106, 0.037)
  path(-0.106, 0.037, -0.182, 0.014)
  path(-0.012, 0.107, 0.085, 0.16)
  path(0.077, 0.16, 0.12, 0.059)
  path(0.012, -0.04, -0.092, -0.178, 0.054)
  path(0.015, -0.038, 0.105, -0.086, 0.051)
  path(0.098, -0.08, 0.156, -0.166, 0.052)
  if (!lite)
    for (let j = -3; j <= 3; j++) path(0.062 * j - 0.011, -0.213, 0.062 * j + 0.011, -0.213, 0.024)
}
export function lamps(root: CostaGroup, lite: CostaDetail = false) {
  const walk = group(root, 'Storefront lights')
  const street = group(root, 'Street lights')
  for (const s of [-1, 1]) {
    for (const [x, z] of [
      [13.17, 4.27],
      [13.79, -8.85],
      [24.48, 10.8],
    ] as const)
      lantern(group(walk, 'Plaza lantern', s * x, 0, z), lite)
    warning(
      group(street, 'Crossing approach', s > 0 ? 4.62 : -5.63, 0, s > 0 ? 13.175 : 23.06, (s * PI) / 2),
      lite,
    )
    for (const [x, z] of [
      [4.62, 13.175],
      [5.63, 23.06],
      [20.31, 23.42],
    ] as const)
      lantern(group(street, 'Street lantern', s * x, 0, z), lite)
  }
}
