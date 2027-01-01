import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
// Patio Sur • seats and shade. Heights at the paver datum.
// Jacaranda crowns use paired leaflets and lavender racemes on a forked
// scaffold. The compact levels preserve the spread and the first forks.
import * as T from 'three'
import { group, box, mesh, finish, m, seed } from './street-kit.mjs'
import { lathe } from './villa-kit.mjs'

const { sin, cos, PI } = Math
const tau = 2 * PI
const bark = finish('Gnarled wood', 0x735341, 0.83, 0, 'walnut')
const iron = finish('Enamelled cast frame', 0x285051, 0.41, 0.42)
const clay = finish('Sunset oxide concrete', 0xb36243, 0.72, 0, 'concrete')
const teak = finish('Quartered teak', 0xb97644, 0.52, 0, 'oak')
const limestone = finish('Honey coping', 0xdbc7a5, 0.83, 0, 'stone')
const green = [0x274e38, 0x366a41, 0x4a7c44, 0x739452, 0x96a948, 0x9eaf5c].map((c, i) =>
  finish('Fern leaf ' + i, c, 0.76, 0, null, { side: T.DoubleSide }),
)
const blooms = [0x8058ab, 0x9969ca, 0xd7aaf3].map((c, i) =>
  finish('Jacaranda trumpets ' + i, c, 0.71, 0, null, { side: T.DoubleSide }),
)
const soil = finish('Black mulch', 0x45372c, 0.97)
const point = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const polar = (a: number, r: number, h = 0) => point(r * cos(a), h, r * sin(a))

// Local indexed grids keep adjacent leaf lobes and branch rings smooth.
function flora(parent: CostaObject3D) {
  const sheets = new Map()
  function sheet(mat: CostaMaterial, verts: import('three').Vector3[], faces: number[]) {
    if (!sheets.has(mat)) sheets.set(mat, { p: [], f: [] })
    const { p, f } = sheets.get(mat),
      start = p.length / 3
    for (const v of verts) p.push(v.x, v.y, v.z)
    for (const i of faces) f.push(i + start)
  }
  function branch(points: import('three').Vector3[], radii: number[], n: number) {
    const p: T.Vector3[] = [],
      f: number[] = []
    let side = point(0, 0, 1)
    points.forEach((v, k) => {
      const delta = points[Math.min(k + 1, points.length - 1)]
        .clone()
        .sub(points[Math.max(0, k - 1)])
        .normalize()
      const a = side.clone().cross(delta).normalize()
      side = delta.clone().cross(a).normalize()
      for (let i = 0; i < n; i++) {
        const u = (i * tau) / n,
          r = radii[k]
        p.push(
          v
            .clone()
            .addScaledVector(a, r * cos(u))
            .addScaledVector(side, r * sin(u)),
        )
        if (k) {
          const x = n * k + i,
            y = n * k + ((i + 1) % n)
          f.push(x - n, y - n, y, x - n, y, x)
        }
      }
    })
    sheet(bark, p, f)
  }
  function flush() {
    for (const [mat, { p, f }] of sheets) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      geo.setIndex(f)
      geo.computeVertexNormals()
      mesh(parent, mat, geo)
    }
  }
  return { sheet, branch, flush }
}

function flower(
  sheet: ReturnType<typeof flora>['sheet'],
  tip: import('three').Vector3,
  angle: number,
  h: number,
) {
  const verts = [tip],
    faces: number[] = []
  for (let j = 0; j < 5; j++) {
    const a = angle + j * 2.4
    const at = tip.clone().add(polar(a, (0.085 + 0.052 * sin(j + angle)) * h, (0.083 + 0.052 * j) * h))
    const l = at.clone().add(polar(a - 0.48, 0.095 * h, 0.075 * h))
    const r = at.clone().add(polar(a + 0.48, 0.095 * h, 0.075 * h))
    const top = at.clone().add(polar(a, 0.047 * h, 0.146 * h))
    const i = verts.length
    verts.push(l, r, top)
    faces.push(0, i, i + 2, 0, i + 2, i + 1, i, i + 1, i + 2)
  }
  sheet(blooms[Math.floor(angle * 9) % 3], verts, faces)
}

function canopy(root: CostaGroup, lite?: CostaDetail) {
  const far = lite === 'distant'
  const { sheet, branch, flush } = flora(root)
  const spine = [
    point(0, 0.243, 0),
    point(-0.013, 0.61, 0.041),
    point(0.026, 1.49, 0.073),
    point(-0.052, 2.29, 0.131),
    point(0.136, 2.88, 0.079),
    point(0.078, 3.54, -0.083),
    point(0.012, 4.21, -0.017),
  ]
  branch(spine, [0.21, 0.149, 0.118, 0.101, 0.09, 0.061, 0.026], far ? 3 : lite ? 5 : 9)
  const rng = seed(90588)
  function leaflet(tip: import('three').Vector3, a: number, size: number, tone: number, lift: number) {
    const right = polar(a + PI / 2, size * 0.297, 0.024)
    const local = (r: number, h: number, s = 0) =>
      tip
        .clone()
        .add(polar(a, r * size, h * size + r * lift))
        .addScaledVector(right, s)
    const end = local(1, -0.11)
    if (lite) {
      sheet(
        green[tone],
        [tip, local(0.57, 0.164, -1.13), end, local(0.57, 0.164, 1.13)],
        [0, 1, 2, 0, 2, 3],
      )
      return
    }
    // Fronds fold over their midrib. Each side has three distinct lobes.
    const p = [tip, local(0.53, 0.181), end]
    for (const s of [-1, 1]) {
      p.push(
        local(0.31, 0.084, s * 0.94),
        local(0.39, 0.128, s * 0.34),
        local(0.57, 0.114, s * 1.08),
        local(0.64, 0.137, s * 0.37),
        local(0.82, 0.025, s * 0.89),
      )
    }
    sheet(
      green[tone],
      p,
      [
        0, 3, 1, 3, 4, 1, 4, 5, 1, 5, 6, 1, 6, 7, 1, 7, 2, 1, 0, 1, 8, 8, 1, 9, 9, 1, 10, 10, 1, 11, 11,
        1, 12, 12, 1, 2,
      ],
    )
  }
  for (let i = 0; i < 11; i++) {
    const a = 2.39996 * i + 0.49,
      t = i / 10,
      r = (1.31 + 0.24 * rng()) * (1 - 0.74 * t * t)
    const base = spine[2 + Math.floor(3.61 * t)]
    const shoulder = polar(a + 0.18, 0.39 * r, base.y + 0.538)
    const fork = polar(a, r * 0.76, 2.51 + 1.76 * t + 0.12 * rng())
    const tip = polar(a - 0.09, r, 2.81 + 1.84 * t + 0.28 * rng())
    if (!far) branch([base, shoulder, fork, tip], [0.076, 0.058, 0.037, 0.014], lite ? 3 : 5)
    else branch([base, fork, tip], [0.069, 0.039, 0.018], 3)
    for (let j = -1; j <= 1; j++) {
      const pivot = j === 0 ? tip : fork.clone().add(polar(a + 1.29 * j, 0.602, 0.416 + 0.21 * rng()))
      const phase = a + 0.77 * j + 0.13
      const scale = 0.77 + rng() * 0.23
      if (j !== 0 && !far) branch([fork, pivot], [0.031, 0.01], lite ? 3 : 4)
      if (far && j !== 0) continue
      const total = far ? 7 : lite ? 6 : 7
      for (let k = 0; k < total; k++) {
        const len = (0.744 + 0.176 * sin(k * 1.81 + i)) * scale
        const tone = Math.min(5, Math.floor(1.85 * t) + ((i + 2 * j + 7 + k) % 5))
        const angle = phase + (k * tau) / total
        const rise = 0.046 + 0.28 * cos(k * 1.79 + i)
        leaflet(pivot, angle, len, tone, rise)
        // Racemes emerge from the outermost leaf axils, extending just
        // beyond the spread of the green crown.
        if (k === 0 && !far) {
          const axis = pivot.clone().add(polar(angle, len, rise - 0.11 * len))
          if (!lite) flower(sheet, axis, angle + tau, scale * 0.884)
          else
            sheet(
              blooms[(i + j + 3) % 3],
              [
                axis,
                axis.clone().add(polar(angle + 0.7, 0.24, 0.195)),
                axis.clone().add(polar(angle - 0.71, 0.24, 0.206)),
                axis.clone().add(polar(angle + 0.2, 0.076, 0.32)),
              ],
              [0, 1, 2, 0, 2, 3],
            )
        }
      }
      if (!lite && (i + j) % 3 !== 0) flower(sheet, pivot, phase + tau, scale * 1.77)
      if (lite && j === 0) {
        sheet(
          blooms[i % 3],
          [
            pivot,
            pivot.clone().add(polar(a, 0.35, 0.31)),
            pivot.clone().add(polar(a + 1.82, 0.306, 0.22)),
            pivot.clone().add(polar(a + 3.84, 0.34, 0.34)),
          ],
          [0, 1, 2, 0, 2, 3, 0, 3, 1],
        )
      }
    }
  }
  flush()
}

// Each timber slat follows the ring with a narrow drainage joint.
// The integrated seat wraps 230° around the trunk, facing +Z.
function ringSeat(g: CostaObject3D, lite?: CostaDetail) {
  const far = lite === 'distant'
  const n = far ? 10 : lite ? 14 : 24
  lathe(
    g,
    clay,
    0,
    0,
    0,
    far
      ? [
          [0.936, 0],
          [0.936, 0.416],
          [0, 0.416],
        ]
      : [
          [0.841, 0],
          [0.841, 0.057],
          [0.933, 0.086],
          [0.933, 0.426],
          [0.864, 0.416],
          [0.864, 0.321],
        ],
    n,
  )
  if (!far)
    lathe(
      g,
      soil,
      0,
      0,
      0,
      [
        [0.867, 0.335],
        [0, 0.335],
      ],
      n,
    )
  if (!lite) {
    lathe(
      g,
      iron,
      0,
      0,
      0,
      [
        [0.935, 0.104],
        [0.935, 0.136],
      ],
      n,
    )
    lathe(
      g,
      limestone,
      0,
      0,
      0,
      [
        [0.967, 0.389],
        [0.967, 0.434],
        [0.849, 0.434],
        [0.849, 0.389],
      ],
      n,
    )
  }
  const seats = far ? 6 : lite ? 9 : 21
  for (let i = 0; i < seats; i++) {
    const a = ((i + 0.5) / seats - 0.5) * 4.015
    const u = group(g, 'Seat', 0, 0, 0, a)
    const d = 4.015 / seats
    if (!far && i % 3 === 1) {
      box(u, iron, 0, 0.211, 1.263, 0.063, 0.4, 0.084)
      if (!lite) {
        box(u, iron, 0, 0.409, 1.124, 0.069, 0.049, 0.513)
        box(u, iron, 0, 0.015, 1.263, 0.132, 0.03, 0.162)
      }
    }
    // A pair of end sections makes a tapered solid with radial sides.
    const p: number[] = [],
      f: number[] = []
    for (const s of [-1, 1]) {
      for (const [r, y] of [
        [0.905, 0.412],
        [1.427, 0.423],
        [1.427, 0.472],
        [0.958, 0.472],
      ] as const) {
        p.push(r * sin((s * (d - 0.013)) / 2), y, r * cos(d / 2))
      }
    }
    f.push(0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      f.push(j, j + 4, k + 4, j, k + 4, k)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setIndex(f)
    const board = geo.toNonIndexed()
    board.computeVertexNormals()
    mesh(u, teak, board)
  }
  if (far) return
  const { sheet, flush } = flora(g)
  for (let j = 0; j < 19; j++) {
    const a = 2.4 * j,
      v = polar(a, 0.617, 0.332)
    for (let k = 0; k < (lite ? 1 : 6); k++) {
      const b = a + k * 2.4
      const arm = (r: number, h: number, s = 0) =>
        v
          .clone()
          .add(polar(b, r, h))
          .add(polar(b + PI / 2, s))
      sheet(
        green[((j + k) % 4) + 1],
        [v, arm(0.162, 0.257, -0.056), arm(0.32, 0.199 + 0.11 * cos(k * 3)), arm(0.162, 0.257, 0.056)],
        [0, 1, 2, 0, 2, 3],
      )
    }
  }
  flush()
}
export function jacaranda(root: CostaGroup, lite: CostaDetail = false) {
  canopy(group(root, 'Branch structure and bloom'), lite)
  ringSeat(group(root, 'Arc seat and tree pit'), lite)
}

// A low garden with clipped corners, a seated front and two bolt-on
// end returns. The centre of the seat is 455 mm over the paving.
function rim(g: CostaObject3D, lite?: CostaDetail) {
  const far = lite === 'distant'
  const plan = [
    [-1.55, -0.77],
    [-1.96, -0.36],
    [-1.96, 0.36],
    [-1.55, 0.77],
    [1.55, 0.77],
    [1.96, 0.36],
    [1.96, -0.36],
    [1.55, -0.77],
  ]
  function band(mat: CostaMaterial, u: number, y: number, v: number, h: number) {
    const verts: number[] = [],
      faces: number[] = []
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8,
        k = verts.length / 3
      for (const [t, f, b] of [
        [i, u, y],
        [j, u, y],
        [j, v, h],
        [i, v, h],
      ] as const)
        verts.push(plan[t][0] * f, b, plan[t][1] * f)
      faces.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    mesh(g, mat, geo)
  }
  if (!lite) {
    band(iron, 0.955, 0, 0.955, 0.093)
    band(iron, 0.955, 0.093, 1, 0.093)
    band(clay, 1, 0.093, 1, 0.603)
    band(limestone, 1, 0.603, 1.008, 0.638)
    band(limestone, 1.008, 0.638, 1.008, 0.688)
    band(limestone, 1.008, 0.688, 0.89, 0.688)
    band(iron, 0.89, 0.688, 0.89, 0.577)
    band(clay, 1, 0.142, 1.002, 0.154)
  } else {
    band(clay, 1, 0, 1, 0.62)
    band(limestone, 1, 0.62, 0.89, 0.676)
    band(limestone, 0.89, 0.676, 0.89, 0.58)
  }
  const top = new T.BufferGeometry()
  top.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      plan.flatMap(([x, z]) => [x * 0.899, 0.584, z * 0.899]),
      3,
    ),
  )
  top.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7])
  top.computeVertexNormals()
  mesh(g, soil, top)
  for (const x of [-1.194, 1.194]) {
    box(g, iron, x, 0.208, 1.079, 0.071, 0.416, 0.093)
    if (lite) continue
    box(g, iron, x, 0.021, 1.079, 0.144, 0.042, 0.211)
    box(g, iron, x, 0.392, 1.005, 0.081, 0.046, 0.485)
    box(g, iron, x, 0.558, 0.797, 0.065, 0.316, 0.053)
    box(g, iron, x, 0.656, 1.016, 0.065, 0.054, 0.492)
    box(g, teak, x, 0.693, 1.016, 0.073, 0.024, 0.476, 0.007)
    box(g, iron, x, 0.556, 1.218, 0.066, 0.182, 0.052)
  }
  if (far) box(g, teak, 0, 0.435, 1.019, 3, 0.066, 0.48)
  else
    for (let j = 0; j < (lite ? 3 : 7); j++) {
      const l = 0.47 / (lite ? 3 : 7)
      box(g, teak, 0, 0.438, 0.782 + l * (j + 0.5), 3.01, 0.055, l - 0.008)
    }
  if (!lite)
    for (let j = 0; j < 3; j++) {
      const y = 0.515 + j * 0.068
      box(g, teak, 0, y, 0.804 - 0.006 * j, 2.297, 0.058, 0.039).rotation.x = -0.095
    }
}

export function bed(root: CostaGroup, lite: CostaDetail = false) {
  const far = lite === 'distant'
  rim(group(root, 'Clipped masonry and iroko'), lite)
  const { sheet, flush } = flora(group(root, 'Agave and torch lilies'))
  const rng = seed(190914)
  function plant(x: number, z: number, s: number, j: number) {
    const n = far ? 5 : lite ? 9 : 18
    for (let i = 0; i < n; i++) {
      const t = i / n,
        a = j + i * 2.4
      const v = point(x, 0.575, z),
        m = green[1 + Math.floor(4 * rng())]
      const at = (r: number, h: number, d = 0) =>
        v
          .clone()
          .add(polar(a, r * s, h * s))
          .add(polar(a + PI / 2, d * s))
      const t1 = 0.57 - 0.37 * t,
        h = 0.27 + 0.597 * t
      const l = at(t1 * 0.66, h * 0.66 + 0.101, -0.083),
        r = at(t1 * 0.66, h * 0.66 + 0.101, 0.083)
      const p = at(t1, h)
      if (lite) sheet(m, [v, l, p, r], [0, 1, 2, 0, 2, 3])
      else
        sheet(
          m,
          [
            v,
            at(t1 * 0.21, h * 0.39, -0.043),
            l,
            p,
            r,
            at(t1 * 0.21, h * 0.39, 0.043),
            at(t1 * 0.6, h * 0.69 + 0.112),
          ],
          [0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6],
        )
    }
  }
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1]) {
      const x = (i - 2.5) * 0.504,
        z = side * 0.259
      plant(x, z, 0.74 + 0.41 * sin(1.08 * i + side * 2.69) ** 2, i + side * 2)
      if (far || (i % 2 === 0 && side < 0)) continue
      const h = 0.711 + 0.32 * rng(),
        a = rng() * tau
      const b = point(x, 0.584, z),
        tip = b.clone().add(polar(a, 0.166, h))
      sheet(
        green[1],
        [b, tip, tip.clone().add(point(0.016, 0, 0)), b.clone().add(point(0.016, 0, 0))],
        [0, 1, 2, 0, 2, 3],
      )
      if (lite)
        sheet(
          clay,
          [
            tip,
            tip.clone().add(point(0.091, 0.163, 0.019)),
            tip.clone().add(point(-0.078, 0.191, 0.042)),
          ],
          [0, 1, 2],
        )
      else
        for (let k = 0; k < 7; k++) {
          const u = k * 2.4,
            a = tip.clone().add(point(0, 0.027 * k - 0.059, 0))
          const v = a.clone().add(polar(u, 0.071, 0.064))
          const left = v.clone().add(polar(u + 0.63, 0.052, 0.021)),
            right = v.clone().add(polar(u - 0.63, 0.052, 0.021))
          sheet(k < 5 ? clay : m.yellow, [a, left, right, v], [0, 1, 2, 0, 3, 1, 0, 2, 3])
        }
    }
  flush()
}
