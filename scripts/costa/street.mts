import type { Object3D as CostaObject3D } from 'three'
import { landscape } from './garden.mjs'
// 12 m repeat. X runs along the street. Vehicles sit on y=.10, pedestrians
// and buildings at .25. Each sidewalk includes the drainage channel.
import * as T from 'three'
import { m, group, mesh, box, cyl, beam } from './street-kit.mjs'

function drain(g: CostaObject3D, x: number, z: number) {
  box(g, m.iron, x, 0.105, z, 0.59, 0.01, 0.192, 0.004)
  box(g, m.dark, x, 0.111, z, 0.54, 0.004, 0.153)
  for (let i = -5; i <= 5; i++) box(g, m.iron, x + i * 0.048, 0.113, z, 0.018, 0.006, 0.16)
  for (const dx of [-0.28, 0.28]) cyl(g, m.steel, x + dx, 0.112, z, 0.009, 0.004, 0.009, 6)
}
function crossingRamp(g: CostaObject3D) {
  // Triangulate the dropped curb as four planes and a pair of side flares.
  const vertices: number[] = []
  const tri = (...pts: number[][]) => vertices.push(...pts.flat())
  const a = [-1.5, 0.112, 3.6],
    b = [1.5, 0.112, 3.6]
  const c = [1.5, 0.25, 5.2],
    d = [-1.5, 0.25, 5.2]
  tri(a, d, b)
  tri(d, c, b)
  for (const sign of [-1, 1]) {
    const corner = [2.1 * sign, 0.25, 3.6],
      back = [2.1 * sign, 0.25, 5.2]
    const low = sign < 0 ? a : b,
      high = sign < 0 ? d : c
    if (sign < 0) {
      tri(corner, back, high)
      tri(corner, high, low)
    } else {
      tri(corner, high, back)
      tri(corner, low, high)
    }
    const toe = [2.1 * sign, 0.1, 3.6]
    if (sign < 0) tri(toe, low, corner)
    else tri(toe, corner, low)
  }
  tri([-2.1, 0.1, 3.6], [2.1, 0.1, 3.6], a)
  tri(a, [2.1, 0.1, 3.6], b)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  mesh(g, m.stone, geo)
  const studs = group(g, 'Tactile warning', 0, 0.139, 3.91)
  studs.rotation.x = -Math.atan(0.138 / 1.6)
  for (let i = -2; i <= 2; i++) box(studs, m.yellow, i * 0.566, 0.003, 0, 0.559, 0.008, 0.436)
  for (let i = -19; i <= 19; i++)
    for (let j = -2; j <= 2; j++)
      cyl(studs, m.yellow, i * 0.071, 0.011, j * 0.081, 0.019, 0.01, 0.013, 6)
}
function streetTile(g: CostaObject3D, crossing = false) {
  const road = group(g, 'Carriageway')
  box(road, m.road, 0, 0.05, 0, 12, 0.1, 7.2)
  for (const sign of [-1, 1]) {
    const walk = group(g, sign < 0 ? 'North walk' : 'South walk', 0, 0, 0, sign < 0 ? Math.PI : 0)
    box(road, m.stripe, sign * (crossing ? 4.6 : 3), 0.101, 0, crossing ? 2.3 : 3, 0.002, 0.105)
    box(walk, m.stone, 0, 0.051, 3.475, 12, 0.102, 0.25)
    for (const x of [-4.5, 4.5]) drain(walk, x, 3.477)
    box(walk, m.grout, 0, 0.05, 4.8, 12, 0.1, 2.4)
    if (crossing) {
      crossingRamp(walk)
      box(walk, m.grout, 0, 0.17, 5.6, 4.2, 0.14, 0.8)
      for (let i = -2; i <= 2; i++) box(walk, m.edge, i * 0.84, 0.232, 5.6, 0.834, 0.036, 0.794)
    }
    for (const side of [-1, 1]) {
      const start = crossing ? 2.1 : 0,
        count = crossing ? 4 : 6,
        pitch = (6 - start) / count
      box(walk, m.grout, (side * (start + 6)) / 2, 0.165, 4.81, 6 - start, 0.13, 2.38)
      for (let i = 0; i < count; i++) {
        const x = side * (start + (i + 0.5) * pitch)
        box(walk, m.edge, x, 0.175, 3.69, pitch - 0.006, 0.15, 0.18, 0.009)
        for (let j = 0; j < 3; j++) {
          box(
            walk,
            (i + 2 * j) % 5 ? m.stone : m.edge,
            x,
            0.237,
            4.15 + 0.74 * j,
            pitch - 0.006,
            0.026,
            0.734,
          )
        }
      }
    }
  }
  if (crossing) {
    for (let i = -4; i <= 4; i++) box(road, m.stripe, 0, 0.1015, i * 0.75, 2.87, 0.003, 0.4)
    for (const s of [-1, 1]) box(road, m.stripe, 2.66 * s, 0.1015, -1.71 * s, 0.3, 0.003, 3.017)
  } else {
    const cover = group(g, 'Utility cover', 1.4, 0.102, -2.41)
    cyl(cover, m.iron, 0, 0, 0, 0.358, 0.004, 0.358, 32)
    cyl(cover, m.dark, 0, 0.001, 0, 0.335, 0.004, 0.335, 32)
    for (let i = -5; i <= 5; i++)
      box(cover, m.iron, 0.056 * i, 0.004, 0, 0.021, 0.003, 2 * Math.sqrt(0.32 ** 2 - (0.056 * i) ** 2))
    for (const x of [-0.2, 0.2]) box(cover, m.dark, x, 0.006, 0, 0.043, 0.004, 0.089)
  }
}
function bench(g: CostaObject3D) {
  const legs = group(g, 'Folded steel runners')
  for (const x of [-0.718, 0.718]) {
    for (const z of [-0.17, 0.17]) {
      box(legs, m.dark, x, 0.207, z, 0.072, 0.387, 0.049, 0.009)
      box(legs, m.iron, x, 0.012, z, 0.143, 0.024, 0.112, 0.007)
      for (const dx of [-0.053, 0.053]) cyl(legs, m.steel, x + dx, 0.026, z, 0.01, 0.01, 0.01, 6)
    }
    box(legs, m.dark, x, 0.39, 0, 0.072, 0.045, 0.51, 0.008)
    box(legs, m.dark, x, 0.619, -0.247, 0.066, 0.52, 0.04, 0.006).rotation.x = -0.167
    for (const z of [-0.117, 0.198]) box(legs, m.dark, x, 0.523, z, 0.038, 0.245, 0.035, 0.005)
    box(legs, m.dark, x, 0.643, 0.043, 0.045, 0.037, 0.352, 0.009)
    box(legs, m.wood, x, 0.667, 0.043, 0.053, 0.027, 0.357, 0.008)
  }
  const seat = group(g, 'Iroko seat')
  for (let i = -3; i <= 3; i++) {
    const z = i * 0.075
    box(seat, i % 3 ? m.wood : m.end, 0, 0.433, z, 1.966, 0.042, 0.064, 0.006)
    for (const x of [-0.718, 0.718]) cyl(seat, m.steel, x, 0.454, z, 0.005, 0.002, 0.005, 8)
  }
  const back = group(g, 'Reclined back', 0, 0.482, -0.197)
  back.rotation.x = -0.167
  for (let i = 0; i < 5; i++) {
    const y = 0.054 + i * 0.076
    box(back, i === 2 ? m.end : m.wood, 0, y, 0, 1.966, 0.065, 0.034, 0.006)
    for (const x of [-0.718, 0.718])
      cyl(back, m.steel, x, y, 0.018, 0.005, 0.002, 0.005, 8).rotation.x = Math.PI / 2
  }
}
function lamp(g: CostaObject3D) {
  const pole = group(g, 'Mast and foundation')
  cyl(pole, m.iron, 0, 0.022, 0, 0.199, 0.044, 0.186, 24)
  cyl(pole, m.dark, 0, 0.195, 0, 0.123, 0.363, 0.093, 24)
  cyl(pole, m.brass, 0, 0.378, 0, 0.094, 0.02, 0.094, 24)
  cyl(pole, m.dark, 0, 2.854, 0, 0.093, 4.944, 0.056, 24)
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3
    cyl(pole, m.steel, Math.sin(angle) * 0.153, 0.05, Math.cos(angle) * 0.153, 0.013, 0.016, 0.013, 6)
  }
  box(pole, m.iron, 0, 0.74, 0.088, 0.078, 0.324, 0.012, 0.005)
  for (const y of [0.602, 0.88])
    cyl(pole, m.steel, 0, y, 0.095, 0.006, 0.004, 0.006, 6).rotation.x = Math.PI / 2
  const head = group(g, 'Cantilever luminaire', 0, 5.25, 0)
  box(head, m.dark, 0, 0.026, 0.446, 0.121, 0.096, 1.044, 0.02)
  box(head, m.brass, 0, 0.092, 0, 0.104, 0.032, 0.115, 0.008)
  beam(head, m.dark, [0, -0.51, 0], [0, 0, 0.656], 0.029, 0.023)
  box(head, m.dark, 0, 0, 1.056, 0.34, 0.135, 0.747, 0.048)
  box(head, m.iron, 0, -0.066, 1.056, 0.293, 0.018, 0.652, 0.007)
  for (const x of [-0.07, 0.07]) {
    box(head, m.diffuser, x, -0.08, 1.056, 0.101, 0.014, 0.567, 0.006)
    for (let i = -5; i <= 5; i++) box(head, m.steel, x, -0.088, 1.056 + i * 0.05, 0.098, 0.008, 0.007)
  }
  for (let i = -4; i <= 4; i++) box(head, m.iron, i * 0.024, 0.071, 1.1, 0.012, 0.014, 0.541)
}
function bin(g: CostaObject3D) {
  const base = group(g, 'Waste liner')
  cyl(base, m.iron, 0, 0.033, 0, 0.199, 0.066, 0.199, 24)
  cyl(base, m.dark, 0, 0.389, 0, 0.202, 0.658, 0.203, 24)
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    box(
      base,
      i % 4 ? m.wood : m.end,
      0.207 * Math.sin(a),
      0.399,
      0.207 * Math.cos(a),
      0.046,
      0.61,
      0.022,
      0.004,
    ).rotation.y = a
  }
  const cap = group(g, 'Lid')
  cyl(cap, m.dark, 0, 0.706, 0, 0.228, 0.062, 0.228, 32)
  cyl(cap, m.iron, 0, 0.739, 0, 0.157, 0.008, 0.157, 32)
  for (const x of [-0.191, 0.191]) box(cap, m.dark, x, 0.792, 0, 0.032, 0.116, 0.076, 0.005)
  cyl(cap, m.dark, 0, 0.852, 0, 0.235, 0.04, 0.232, 32)
  cyl(cap, m.dark, 0, 0.887, 0, 0.232, 0.03, 0.122, 32)
}
export const street: import('../../sdk/shared/types.mjs').Definition[] = [
  ...landscape,
  ['costa-avenue', 'Avenue · 12 m', 'Streets', (g) => streetTile(g)],
  ['costa-crossing', 'Pedestrian crossing', 'Streets', (g) => streetTile(g, true)],
  ['costa-bench', 'Iroko bench', 'Streets', bench],
  ['costa-lamp', 'Avenue light', 'Streets', lamp],
  ['costa-bin', 'Slatted litter bin', 'Streets', bin],
]

// Fits either side of the Mirador lot. Recessed joint bed, staggered courses.
function plaza(g: CostaObject3D) {
  const base = group(g, 'Paved court')
  box(base, m.grout, 0, 0.116, 0, 20, 0.232, 18)
  for (let row = 0; row < 12; row++) {
    for (let i = 0; i < 10 + (row % 2); i++) {
      const x = 2 * i - 9 - (row % 2),
        half = Math.abs(x) === 10
      box(
        base,
        (i * 11 + row) % 5 ? m.sand : m.edge,
        half ? 0.95 * x : x,
        0.241,
        1.5 * row - 8.25,
        half ? 0.993 : 1.993,
        0.018,
        1.493,
      )
    }
  }
}
street.push(['costa-plaza', 'Plaza paving', 'Streets', plaza])
