import type { Detail as CostaDetail, Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
// Alto • finished floor y = 0. North is -Z. Heights are in metres.
// The grid breaks inside the two uphill wing walls and the downhill
// retaining wall. The pool bed is supported independently of the deck.
import * as T from 'three'
import { box, cyl, finish, group, m, mesh, seed } from './street-kit.mjs'
import { grove } from './alto-land-grove.mjs'

const { sin, cos, PI, abs, max, min } = Math
const meadow = finish('Hill pasture', 0x788b51, 0.92, 0, 'grass')
const scree = finish('Schist dust', 0x67564a, 0.88, 0, 'asphalt')
const rock = [0x74665b, 0x9a8d78, 0x645f57, 0x857668].map((c, i) =>
  finish('Foliated schist ' + i, c, 0.89, 0, 'stone'),
)
const granite = finish('Riven granite', 0x615b51, 0.84, 0, 'stone')
const pile = finish('Board formed piers', 0xb2aa98, 0.79, 0, 'concrete')
const cap = finish('Precast sill', 0xd3c7ae, 0.64, 0, 'concrete')
const cut = -6.45
const ease = (t: number) => max(0, min(1, t)) ** 2 * (3 - 2 * max(0, min(1, t)))
function elevation(x: number, z: number) {
  const flank = ease((abs(x) - 9) / 9)
  const ridge = ease((abs(x + 3) - 2.4) / 0.2) * ease((-z - 7.4) / 1.25)
  const outcrop = sin(0.5 * x + 0.1 * z) * 0.23 + cos(0.7 * z) * 0.17 + sin(x * 1.15 + z * 0.8) * 0.09
  const rear = ease((-z - 6) / 9) * ease((abs(x + 3) - 3) / 8)
  const width = 0.18 + 5.63 * ease((abs(x) - 10.9) / 6)
  const slope =
    -0.104 -
    0.79 * ease((z + 4) / 1.65) -
    1.47 * ease((z + 2.5) / 7.95) -
    0.43 * ease((z - 5) / 6) -
    1.48 * ease(0.5 + (z - 11.25) / width) -
    1.17 * ease((z - 11.6) / 6.8)
  return slope + ridge * (1.06 + rear * (1.68 + outcrop)) + flank * (outcrop + 0.47 * sin(0.33 * z))
}
const refine = (a: number[]) =>
  a.flatMap((v, i) => (a[i + 1] - v >= 1.4 ? [v, (v + a[i + 1]) / 2] : [v]))
export const edgeX = refine([
  -19, -17, -15, -13, -11, -9, -7, -5.6, -5.4, -4, -3, -2, -0.6, -0.4, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19,
])
export const edgeZ = refine([
  -17, -15, -13, -11, -9, -8, -7, -6, -4, -3, -2, 0, 2, 4, 5.5, 7, 9, 10, 11.16, 11.34, 12, 13, 15, 17,
])
const points = edgeZ.map((z) => edgeX.map((x) => [x, elevation(x, z), z]))
// Root the plantings on the actual triangular surface.
export function ground(u: number, v: number) {
  const x = edgeX,
    z = edgeZ
  const i = max(0, x.findIndex((n) => n >= u) - 1),
    j = max(0, z.findIndex((n) => n >= v) - 1)
  const a = (u - x[i]) / (x[i + 1] - x[i]),
    b = (v - z[j]) / (z[j + 1] - z[j])
  const h = (i: number, j: number) => points[j][i][1]
  return a > b
    ? (1 - a) * h(i, j) + (a - b) * h(i + 1, j) + b * h(i + 1, j + 1)
    : (1 - b) * h(i, j) + (b - a) * h(i, j + 1) + a * h(i + 1, j + 1)
}
function patch(g: CostaObject3D, mat: CostaMaterial, verts: number[][], faces: number[]) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts.flat(), 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  mesh(g, mat, geo)
}
function terrain(root: CostaGroup, lite: CostaDetail = false) {
  const p = points,
    width = p[0].length
  const surface = group(root, 'Hillside and geological section')
  // The vertical returns at the walls must not pull the grass
  // normals (and the projected UVs) off the horizontal plane.
  function grade(rows: number[][][]) {
    const faces: number[] = [],
      width = rows[0].length
    for (let j = 1; j < rows.length; j++)
      for (let i = 1; i < width; i++) {
        const k = i + j * width
        faces.push(k - width - 1, k - 1, k, k, k - width, k - width - 1)
      }
    patch(surface, meadow, rows.flat(), faces)
  }
  const split = edgeZ.indexOf(11.16)
  const seams = [0, ...[-5.6, -5.4, -0.6, -0.4].map((x) => edgeX.indexOf(x)), width - 1]
  for (let k = 1; k < seams.length; k++) {
    grade(p.slice(0, split + 1).map((row) => row.slice(seams[k - 1], seams[k] + 1)))
  }
  grade(p.slice(split, split + 2))
  grade(p.slice(split + 1))
  const outline = [
    [...p[0]].reverse(),
    p.map((row) => row[0]),
    p.at(-1)!,
    p.map((row) => row.at(-1)!).reverse(),
  ]
  for (const edge of outline) {
    const strips = [
      edge,
      edge.map(([x, y, z]) => [x, y - 0.22 + 0.062 * sin(x + z), z]),
      edge.map(([x, , z]) => [x, cut, z]),
    ]
    const f = []
    for (let i = 1; i < edge.length; i++) {
      const k = i + edge.length
      f.push(i - 1, k - 1, k, i - 1, k, i)
    }
    patch(surface, scree, [...strips[0], ...strips[1]], f)
    patch(surface, rock[2], [...strips[1], ...strips[2]], f)
  }
  patch(
    surface,
    rock[2],
    [
      [-19, cut, -17],
      [19, cut, -17],
      [19, cut, 17],
      [-19, cut, 17],
    ],
    [0, 1, 2, 0, 2, 3],
  )
  const g = group(root, 'Weathered outcrops')
  const fields = [
    [-14.7, -10, 2.4],
    [11, -13, 2.15],
    [15, -3, 2.5],
    [-14, 2, 1.92],
    [13, 8, 2.25],
    [-14.61, 11, 1.85],
    [-9, 13.9, 1.34],
    [7, 13.7, 0.96],
    [1.1, 14.85, 1.48],
    [5, -8.4, 1.03],
    [-8.28, -8.1, 1.05],
  ]
  for (const [x, z, r] of fields) {
    const rng = seed(8037 + Math.round(x * 52))
    for (let k = 0; k < (lite ? 4 : 9); k++) {
      const a = k * 2.4 + rng(),
        d = r * (k ? 1.08 + 0.24 * rng() : 0),
        u = x + d * cos(a),
        v = z + d * sin(a)
      const s = r * (k ? 0.23 + 0.48 * rng() : 1),
        geom = new T.IcosahedronGeometry(1, !lite && k < 3 ? 1 : 0)
      const pos = geom.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const X = pos.getX(i),
          Y = pos.getY(i),
          Z = pos.getZ(i)
        const q = 0.94 + 0.12 * cos(X * 4 + Y * 7 + Z * 3)
        pos.setXYZ(i, q * X, min(0.75, Y * q) + 0.17 * X, q * Z + 0.19 * Y)
      }
      geom.computeVertexNormals()
      const o = mesh(g, rock[Math.floor(rng() * 4)], geom, u, ground(u, v) - 0.1 * s, v)
      o.scale.set(s, s * (0.46 + 0.58 * rng()), s * 0.8)
      o.rotation.y = a
    }
  }
}

// Paired reinforced concrete beams support the slab. Shorter cross
// members under the basin stop at the flanking beams 1.55 m below.
function piers(root: CostaGroup, lite: CostaDetail = false) {
  const supports = group(root, 'Spread footings and columns')
  const heads = group(root, 'Ring beams and deck stringers')
  const cradle = group(root, 'Lower pool grillage')
  const spans = (g: CostaObject3D, x: number, y: number, z: number, w: number, d: number, h = 0.33) =>
    box(g, pile, x, y - h / 2, z, w, h, d)
  function pier(x: number, z: number, top: number) {
    const base = min(top - 0.74, ground(x, z) - 0.26)
    box(supports, pile, x, base - 0.184, z, 1.07, 0.368, 1.07)
    box(supports, pile, x, (base + top) / 2, z, 0.411, top - base, 0.411)
    if (!lite) {
      box(supports, cap, x, base + 0.231, z, 0.522, 0.462, 0.522)
      box(supports, m.dark, x, top - 0.022, z, 0.419, 0.044, 0.419)
      box(supports, pile, x, top - 0.124, z, 0.591, 0.16, 0.591)
    }
  }
  for (const z of [-3.72, -0.07, 3.75]) {
    spans(heads, 0, -0.25, z, 13.84, 0.401)
    for (const x of [-6.67, -3.34, 0, 3.34, 6.67]) {
      pier(x, z, -0.58)
      if (z < 3) spans(heads, x, -0.25, z === -3.72 ? -1.895 : 1.84, 0.352, z === -3.72 ? 3.249 : 3.419)
    }
  }
  for (const z of [4.43, 9.57]) {
    spans(heads, 0, -0.25, z, 17.62, 0.442, 0.46)
    for (const x of [-8.53, -4.17, 0.16, 4.18, 8.23]) pier(x, z, -0.71)
  }
  for (const x of [-8.53, -6.35, -4.17, -2, 0.16, 8.23]) spans(heads, x, -0.25, 7, 0.38, 4.698, 0.445)
  for (const z of [5.92, 8.08]) {
    for (const x of [0.16, 8.23]) {
      pier(x, z, -0.695)
      box(cradle, cap, x, -2.226, z, 0.713, 0.192, 0.713)
    }
    spans(cradle, 4.195, -1.8, z, 7.659, 0.364)
  }
  for (const x of [1.46, 4.195, 6.93]) spans(cradle, x, -1.8, 7, 0.312, 1.796)
}

function walls(root: CostaGroup, lite: CostaDetail = false) {
  const stonework = group(root, 'Uphill cuts and downhill retaining terrace')
  const rng = seed(9402)
  function wall(x: number, z: number, y: number, yaw: number, length: number, n: number) {
    const local = group(stonework, 'Wing', x, y, z, yaw)
    const height = 0.225 * n
    box(local, granite, 0, height / 2 - 0.065, 0, length, height + 0.13, 0.324)
    box(local, pile, 0, -0.149, 0, length + 0.19, 0.218, 0.749)
    box(local, cap, 0, height + 0.049, 0, length + 0.091, 0.098, 0.505)
    const bays = Math.ceil(length / 1.124)
    for (let j = 0; j < n; j++) {
      const count = lite ? Math.ceil(bays / 4) : bays
      const stones = count + (j % 2)
      let x = -length / 2
      for (let i = 0; i < stones; i++) {
        const right =
          i === stones - 1
            ? length / 2
            : ((i + 1 - (j % 2) * 0.5 + 0.29 * (rng() - 0.5)) / count - 0.5) * length
        const d = 0.055 + 0.028 * rng()
        box(
          local,
          rock[Math.floor(rng() * 4)],
          (right + x) / 2,
          j * 0.225 + 0.112,
          0.148 + d / 2,
          right - x - 0.012,
          0.212,
          d,
        )
        x = right
      }
    }
    const drains = Math.ceil(length / 2.8)
    if (!lite)
      for (let i = 0; i < drains; i++) {
        const x = ((i + 0.5) / drains - 0.5) * length
        cyl(local, m.dark, x, 0.332, 0.228, 0.044, 0.054, 0.044, 10).rotation.x = PI / 2
        cyl(local, m.iron, x, 0.332, 0.229, 0.059, 0.048, 0.059, 12).rotation.x = PI / 2
      }
  }
  for (const side of [-1, 1]) wall(-3 + side * 2.5, -12.25, -0.22, (-side * PI) / 2, 9.23, 6)
  wall(0, 11.25, -4.5, 0, 22.72, 8)
  const path = group(root, 'Jointed approach and slot drains')
  box(path, m.grout, -3, -0.114, -10.5, 2.08, 0.098, 13)
  for (let i = 0; i < 20; i++) {
    const z = -4.325 - i * 0.65
    box(path, i % 3 === 0 ? m.sand : m.edge, -3, -0.0425, z, 2, 0.045, 0.642, lite ? 0 : 0.004)
  }
  for (const side of [-1, 1]) {
    const x = -3 + side * 1.021
    box(path, m.dark, x, -0.043, -10.5, 0.037, 0.044, 13)
    if (!lite)
      for (let i = 0; i < 105; i++) box(path, m.iron, x, -0.027, -4.06 - i * 0.1238, 0.037, 0.012, 0.018)
    for (let i = 0; i < 4; i++) {
      const z = -5.51 - i * 3.32,
        u = x + side * 0.35
      box(path, pile, u, -0.119, z, 0.38, 0.188, 0.38)
      box(path, m.dark, u, 0.188, z, 0.108, 0.429, 0.133)
      box(path, m.wood, u + side * 0.019, 0.452, z, 0.069, 0.109, 0.133)
      box(path, m.diffuser, u - side * 0.03, 0.455, z, 0.026, 0.106, 0.109)
      box(path, m.dark, u, 0.542, z, 0.148, 0.071, 0.166)
    }
  }
}

export const altoLand: CostaDefinition[] = [
  ['costa-alto-site', 'Alto · hillside and outcrops', 'Landscape', terrain, { height: 0 }],
  ['costa-alto-retaining', 'Alto · retaining walls and path', 'Landscape', walls, { height: 0 }],
  ['costa-alto-piers', 'Alto · pier grid and pool cradle', 'Buildings', piers, { height: 0 }],
  [
    'costa-alto-grove',
    'Alto · palm and heliconia garden',
    'Landscape',
    (root, lite = false) => grove(root, lite, ground),
    { height: 0 },
  ],
]
