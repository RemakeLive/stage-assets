import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
// A street fig with a raised crown. Every blade meets one of the seeded shoots.
import * as T from 'three'
import { group, mesh, box, cyl, finish, seed } from './street-kit.mjs'
import { mat as m, series, sheet, PI, cos, sin } from './transit-kit.mjs'

const wood = finish('Fig bark', 0x76624a, 0.82, 0, 'walnut')
const bark = finish('Young bark', 0x89775c, 0.86, 0, 'oak')
const greens = [0x344f30, 0x516935, 0x758537, 0x8f9d50, 0xa8ae61].map((color, i) =>
  finish('Broadleaf ' + i, color, 0.76, 0, null, { side: T.DoubleSide }),
)
const point = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const polar = (angle: number, radius: number, y = 0) =>
  point(radius * cos(angle), y, radius * sin(angle))

function grate(root: CostaGroup) {
  const g = group(root, 'Cast radial grate')
  cyl(g, m.earth, 0, 0.009, 0, 0.516, 0.018, 0.516, 36)
  cyl(g, m.dark, 0, 0.018, 0, 0.531, 0.011, 0.531, 36)
  cyl(g, m.earth, 0, 0.024, 0, 0.243, 0.012, 0.243, 28)
  for (const r of [0.237, 0.382, 0.516]) {
    sheet(
      g,
      m.iron,
      series(36, 0, 2 * PI),
      [
        [r + 0.017, 0.019],
        [r + 0.017, 0.036],
        [r + 0.012, 0.04],
        [r - 0.011, 0.04],
        [r - 0.011, 0.019],
      ],
      (a, [radius, h]) => [cos(a) * radius, h, sin(a) * radius],
      true,
    )
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16
    box(
      g,
      m.iron,
      0.377 * cos(a),
      0.03,
      0.377 * sin(a),
      0.265,
      0.016,
      i % 4 ? 0.018 : 0.032,
    ).rotation.y = -a
    if (i % 4 === 0) cyl(g, m.steel, 0.457 * cos(a), 0.04, 0.457 * sin(a), 0.009, 0.006, 0.009, 6)
  }
}

// Parallel sections along a polyline. The trunk has lobes at ground level
// that fade into the straighter upper limbs.
function branch(
  g: CostaObject3D,
  mat: CostaMaterial,
  points: import('three').Vector3[],
  radii: number[],
  n: number,
  flute = 0,
) {
  let axis = point(0, 0, 1)
  const rows = points.map((p, i) => {
    const tangent = points[Math.min(points.length - 1, i + 1)]
      .clone()
      .sub(points[Math.max(0, i - 1)])
      .normalize()
    if (flute && i === 0) tangent.set(0, 1, 0)
    const u = axis.clone().cross(tangent).normalize()
    axis = tangent.clone().cross(u).normalize()
    return { p, u, v: axis, r: radii[i], f: flute / (1 + i * 0.6) }
  })
  sheet(g, mat, series(n, 0, PI * 2), rows, (a, { p, u, v, r, f }) => {
    const radius = r * (1 + f * sin(5 * a))
    return p
      .clone()
      .addScaledVector(u, cos(a) * radius)
      .addScaledVector(v, sin(a) * radius)
      .toArray()
  })
}

export function fig(root: CostaGroup) {
  grate(root)
  const rng = seed(1057),
    rnd = (a: number, b: number) => a + (b - a) * rng()
  const g = group(root, 'Wind-shaped trunk')
  const spine = (y: number) => point(0.112 * sin(y * 2.1) - 0.014 * y, y, 0.071 * sin(y * 2.72))
  branch(
    g,
    wood,
    [0.014, 0.108, 0.27, 0.58, 0.93, 1.38, 1.74, 2.14, 2.552, 2.87, 3.14, 3.5, 3.73].map(spine),
    [0.2, 0.183, 0.135, 0.114, 0.104, 0.108, 0.12, 0.093, 0.074, 0.071, 0.058, 0.043, 0.022],
    16,
    0.17,
  )
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3
    branch(
      g,
      wood,
      [polar(a, 0.227, 0.029), polar(a, 0.137, 0.123), spine(0.39)],
      [0.014, 0.056, 0.037],
      6,
    )
  }
  const foliage = group(root, 'Evergreen canopy')
  const leaves = greens.map(() => ({ vertices: [] as number[], indices: [] as number[] }))
  function leaf(base: import('three').Vector3, angle: number, dy: number, shade: number) {
    const length = rnd(0.192, 0.342),
      width = length * rnd(0.229, 0.377)
    const tangent = polar(angle, length, dy)
    const middle = base.clone().addScaledVector(tangent, 0.47)
    middle.y += length * rnd(0.065, 0.299)
    const side = polar(angle + PI / 2, width, rnd(-0.037, 0.037))
    const end = base.clone().add(tangent)
    const midrib = middle.clone().add(point(0, 0.026, 0))
    const { vertices, indices } = leaves[shade],
      j = vertices.length / 3
    const lower = middle.clone().addScaledVector(tangent, -0.17)
    const upper = middle.clone().addScaledVector(tangent, 0.218)
    upper.y -= 0.013
    vertices.push(
      ...base.toArray(),
      ...lower.clone().sub(side).toArray(),
      ...midrib.toArray(),
      ...lower.add(side).toArray(),
      ...end.toArray(),
      ...upper.clone().addScaledVector(side, -0.72).toArray(),
      ...upper.addScaledVector(side, 0.72).toArray(),
    )
    indices.push(
      j,
      j + 2,
      j + 1,
      j,
      j + 3,
      j + 2,
      j + 1,
      j + 2,
      j + 5,
      j + 2,
      j + 3,
      j + 6,
      j + 5,
      j + 2,
      j + 4,
      j + 2,
      j + 6,
      j + 4,
    )
  }
  function shoot(base: import('three').Vector3, a: number, up: number) {
    const tip = base.clone().add(polar(a, rnd(0.264, 0.417), up))
    const mid = base
      .clone()
      .lerp(tip, 0.46)
      .add(polar(a + 0.914, 0.034, 0.055))
    branch(g, bark, [base, mid, tip], [0.014, 0.008, 0.004], 3)
    const tone = Math.floor(rnd(0, 3))
    const n = up > 0 ? 8 : 7
    for (let j = 0; j < n; j++) {
      const f = (j + 1) / n
      const stem =
        f <= 0.46 ? base.clone().lerp(mid, f / 0.46) : mid.clone().lerp(tip, (f - 0.46) / 0.54)
      const angle = a + (j % 2 ? 1 : -1) * rnd(0.19, 2.24)
      leaf(stem, angle, rnd(-0.134, 0.203), tone + Math.floor(rnd(0, 3)))
    }
  }
  for (let i = 0; i < 15; i++) {
    const t = i / 14,
      a = i * 2.39996 + rnd(-0.223, 0.223),
      length = rnd(0.928, 1.206) * (1 - 0.73 * t ** 2)
    const base = spine(1.765 + t * 1.951)
    const shoulder = base.clone().add(polar(a + 0.087, length * 0.386, 0.536 - 0.34 * t))
    const elbow = base.clone().add(polar(a - 0.082, length * 0.727, 0.723 - 0.46 * t))
    const tip = base.clone().add(polar(a, length, 0.919 - 0.57 * t + rnd(-0.084, 0.134)))
    branch(
      g,
      wood,
      [base, shoulder, elbow, tip],
      [0.076 - 0.038 * t, 0.059 - 0.029 * t, 0.039 - 0.014 * t, 0.019],
      7,
    )
    for (let j = 0; j < 4; j++) {
      const start = j === 0 ? shoulder : j === 1 ? elbow : tip
      const angle = a + (j % 2 ? 1 : -1) * rnd(0.379, j < 2 ? 1.853 : 0.921)
      const joint = start.clone().add(polar(angle + 0.163, 0.189, rnd(0.071, 0.237)))
      const end = joint.clone().add(polar(angle, 0.209, rnd(-0.119, 0.16)))
      branch(g, bark, [start, joint, end], [0.026, 0.018, 0.011], 5)
      shoot(joint, angle - 1.103, rnd(0.116, 0.363))
      shoot(end, angle + 0.658, rnd(-0.122, 0.261))
      shoot(end, angle - 0.73, rnd(-0.11, 0.25))
    }
  }
  leaves.forEach(({ vertices, indices }, i) => {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    mesh(foliage, greens[i], geo)
  })
}
