import { must } from '../../sdk/shared/types.mjs'
import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
// Trained Acer palmatum. The bifurcations and the scaffold of the
// descending branch are shared across levels. Lengths are metres.
import * as T from 'three'
import { group, mesh, finish, seed } from './street-kit.mjs'

const { cos, sin, PI } = Math
const tau = PI * 2
const bark = finish('Maple bark', 0x584034, 0.87, 0, 'walnut')
const shoot = finish('First year shoots', 0x773a29, 0.73)
const maple = [0x731a27, 0x95202a, 0xb02928, 0xce3423, 0xe34222, 0xef6331, 0xf78b3e].map((color, i) =>
  finish('Acer palmatum ' + i, color, 0.72, 0, null, { side: T.DoubleSide }),
)
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const polar = (a: number, r: number, h = 0) => v(r * cos(a), h, r * sin(a))

// Compact arrays for the thousands of individual serrated leaves.
// A shared keel keeps each blade curved, distinct and double sided.
export function botany(g: CostaObject3D) {
  const batches = new Map<CostaMaterial, { p: number[]; f: number[] }>()
  function sheet(material: CostaMaterial, points: T.Vector3[], indices: number[]) {
    if (!batches.has(material)) batches.set(material, { p: [], f: [] })
    const { p, f } = must(batches.get(material), material.name),
      n = p.length / 3
    for (const q of points) p.push(q.x, q.y, q.z)
    for (const i of indices) f.push(i + n)
  }
  function flush() {
    for (const [mat, { p, f }] of batches) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      geo.setIndex(f)
      geo.computeVertexNormals()
      mesh(g, mat, geo)
    }
  }
  return { sheet, flush }
}

// Carry the ring frame along the spine and swell the exposed root flare.
export function stem(
  sheet: ReturnType<typeof botany>['sheet'],
  path: number[][],
  n: number,
  mat = bark,
  grooves = 0,
  smooth = false,
) {
  const p = [],
    f = []
  let up = v(0, 0, 1)
  let points = path.map(([x, y, z]) => v(x, y, z))
  if (smooth) points = new T.CatmullRomCurve3(points).getPoints(2 * (points.length - 1))
  for (const [i, at] of points.entries()) {
    const axis = points[Math.min(points.length - 1, i + 1)]
      .clone()
      .sub(points[Math.max(0, i - 1)])
      .normalize()
    if (Math.abs(axis.dot(up)) > 0.981) up = v(1, 0, 0)
    const u = axis.clone().cross(up).normalize()
    up = u.clone().cross(axis).normalize()
    const t = smooth ? i / 2 : i
    const radius = 0.5 * (path[Math.floor(t)][3] + path[Math.ceil(t)][3])
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n,
        r = radius * (1 + (grooves * cos(5 * a + 0.48 * t)) / (1 + 0.28 * t))
      p.push(
        at
          .clone()
          .addScaledVector(up, cos(a) * r)
          .addScaledVector(u, sin(a) * r),
      )
      if (!i) continue
      const x = i * n + j,
        y = i * n + ((j + 1) % n)
      f.push(x - n, y - n, y, x - n, y, x)
    }
  }
  sheet(mat, p, f)
}

export function blade(
  sheet: ReturnType<typeof botany>['sheet'],
  base: T.Vector3,
  a: number,
  length: number,
  pitch: number,
  roll: number,
  shade: number,
  lite: CostaDetail = false,
) {
  const offset = polar(a + PI / 2, length * 0.68, length * roll)
  const leaf = (u: number, w = 0, fold = 0) =>
    base
      .clone()
      .add(polar(a, u * length, length * (pitch * u + 0.084 * sin(PI * u) - fold)))
      .addScaledVector(offset, w)
  const color = maple[shade]
  if (lite) {
    sheet(color, [base, leaf(0.48, -0.91), leaf(1), leaf(0.48, 0.91)], [0, 2, 1, 0, 3, 2])
    return
  }
  // Five palmate lobes. Each tip folds slightly below its adjoining vein.
  const points = [base, leaf(0.338), leaf(1, 0, 0.022)]
  for (const s of [-1, 1])
    points.push(
      leaf(0.198, 0.84 * s, 0.041),
      leaf(0.342, 0.419 * s),
      leaf(0.747, 0.774 * s, 0.056),
      leaf(0.501, 0.223 * s),
    )
  sheet(
    color,
    points,
    [1, 3, 0, 1, 4, 3, 1, 5, 4, 1, 6, 5, 1, 2, 6, 1, 10, 2, 1, 9, 10, 1, 8, 9, 1, 7, 8, 1, 0, 7],
  )
}

const spine = [
  [0, -0.052, 0, 0.205],
  [0.023, 0.119, -0.009, 0.139],
  [0.107, 0.352, -0.026, 0.107],
  [0.229, 0.528, -0.089, 0.103],
  [0.249, 0.664, -0.097, 0.111],
  [0.169, 0.831, -0.06, 0.092],
  [0.018, 1.124, 0.047, 0.078],
  [-0.056, 1.274, 0.041, 0.083],
  [0.032, 1.534, 0.114, 0.069],
  [0.254, 1.796, 0.105, 0.056],
  [0.344, 2.019, 0.038, 0.053],
  [0.267, 2.324, -0.083, 0.049],
  [0.302, 2.612, -0.104, 0.046],
  [0.392, 2.859, -0.073, 0.039],
  [0.353, 3.135, 0.047, 0.028],
  [0.263, 3.431, 0.019, 0.021],
  [0.317, 3.799, -0.043, 0.013],
]
// Reference to a trunk station followed by the lateral, its elbow and
// finally the pivot of a fan. Leave windows onto the trunk from W and S.
const laterals: [station: number, branch: number[], elbow: number[], tip: number[]][] = [
  [4, [0.531, 1.022, -0.202, 0.076], [0.96, 1.284, -0.142, 0.059], [1.319, 1.534, 0.073, 0.027]],
  [4, [0.531, 1.022, -0.202, 0.072], [0.7, 1.43, -0.52, 0.041], [0.614, 1.753, -0.941, 0.022]],
  [6, [-0.292, 1.441, -0.041, 0.054], [-0.661, 1.566, -0.223, 0.039], [-1.093, 1.717, -0.355, 0.022]],
  [7, [-0.222, 1.571, 0.374, 0.051], [-0.362, 1.764, 0.636, 0.039], [-0.656, 1.942, 1.075, 0.018]],
  [8, [0.371, 1.766, 0.458, 0.053], [0.809, 1.856, 0.837, 0.034], [1.145, 2.03, 1.013, 0.013]],
  [9, [0.473, 2.119, -0.503, 0.046], [0.224, 2.347, -0.799, 0.031], [-0.218, 2.464, -0.937, 0.018]],
  [10, [0.682, 2.206, -0.09, 0.042], [1.154, 2.375, -0.292, 0.033], [1.377, 2.598, -0.521, 0.015]],
  [10, [0.098, 2.362, 0.465, 0.04], [-0.227, 2.489, 0.685, 0.03], [-0.372, 2.702, 0.758, 0.019]],
  [10, [-0.034, 2.294, -0.068, 0.051], [-0.618, 2.487, -0.178, 0.04], [-0.99, 2.641, 0.133, 0.022]],
  [11, [0.681, 2.523, 0.243, 0.044], [0.867, 2.714, 0.476, 0.029], [1.191, 2.937, 0.549, 0.019]],
  [12, [0.582, 2.896, -0.494, 0.036], [0.589, 3.127, -0.898, 0.026], [0.422, 3.349, -1.038, 0.018]],
  [12, [-0.077, 2.857, -0.179, 0.033], [-0.526, 3.161, -0.492, 0.027], [-0.758, 3.384, -0.625, 0.018]],
  [13, [0.492, 3.037, 0.412, 0.034], [0.503, 3.277, 0.855, 0.024], [0.287, 3.569, 1.006, 0.014]],
  [14, [0.856, 3.37, -0.042, 0.025], [1.133, 3.665, -0.137, 0.019], [1.237, 3.884, -0.303, 0.014]],
  [14, [-0.11, 3.404, 0.232, 0.028], [-0.526, 3.599, 0.349, 0.021], [-0.734, 3.798, 0.413, 0.016]],
]

function spray(
  sheet: ReturnType<typeof botany>['sheet'],
  lite: CostaDetail,
  position: number[],
  index: number,
) {
  const far = lite === 'distant',
    rng = seed(18794 + index * 688)
  const n = far ? 6 : 8,
    base = v(position[0], position[1], position[2]),
    phase = index * 2.3999
  for (let j = 0; j < n; j++) {
    const a = phase + (j * tau) / n + 0.173 * rng()
    const extension = 0.328 + 0.19 * rng(),
      rise = 0.106 + 0.203 * rng()
    const elbow = base.clone().add(polar(a + 0.16, extension * 0.57, rise * 0.84))
    const tip = base.clone().add(polar(a, extension, rise))
    const hue = Math.min(4, Math.floor(rng() * 3.7) + Math.floor(position[1] / 3))
    if (far) {
      const l = tip.clone().add(polar(a - 0.94, 0.32, -0.076))
      const r = tip.clone().add(polar(a + 1.03, 0.334, -0.072))
      sheet(
        maple[hue],
        [base, l, tip, r, tip.clone().add(polar(a, 0.316, -0.115))],
        [0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4],
      )
      continue
    }
    const petiole = lite ? [base, tip] : [base, elbow, tip]
    stem(
      sheet,
      petiole.map((p, i) => [...p.toArray(), i ? 0.0065 : 0.012]),
      lite ? 3 : 4,
      shoot,
    )
    for (let k = 0; k < (lite ? 2 : 3); k++) {
      const b = a + (k === 0 ? 0.109 : k === 1 ? -1.32 : 1.33),
        distance = 0.137 + 0.083 * rng(),
        tilt = 0.046 - 0.156 * rng()
      const start = k === 0 ? tip : lite ? base.clone().lerp(tip, 0.59) : elbow
      const end = start.clone().add(polar(b, distance, tilt))
      if (!lite)
        stem(
          sheet,
          [
            [...start.toArray(), 0.005],
            [...end.toArray(), 0.0024],
          ],
          3,
          shoot,
        )
      const count = lite ? 5 : 6
      for (let q = 0; q < count; q++) {
        const u = q / (count - 1)
        const origin = start.clone().lerp(end, lite ? 0 : 0.14 + 0.86 * u)
        const angle = b + (q % 2 ? 1 : -1) * (0.27 + 1.49 * (1 - u))
        const len = (lite ? 0.269 : 0.122) + rng() * (lite ? 0.157 : 0.092)
        const shade = Math.min(6, hue + Math.floor(rng() * 2.32))
        blade(sheet, origin, angle, len, -0.68 + 0.99 * rng(), 0.42 * (rng() - 0.5), shade, lite)
      }
    }
  }
}
export function acer(root: CostaGroup, lite: CostaDetail = false) {
  const far = lite === 'distant'
  const wood = group(root, 'Twisted trunk and root flare'),
    leaves = group(root, 'Scarlet crown')
  wood.scale.x = leaves.scale.x = 0.89
  const scaffold = botany(wood)
  stem(scaffold.sheet, spine, far ? 5 : lite ? 8 : 11, bark, 0.194, !lite)
  if (!far)
    for (let i = 0; i < (lite ? 5 : 9); i++) {
      const a = (tau * i) / (lite ? 5 : 9),
        r = 0.291 + 0.058 * cos(i * 2.31)
      stem(
        scaffold.sheet,
        [
          [0.028, 0.148, -0.012, 0.069],
          [...polar(a + 0.221, 0.161, 0.07).toArray(), 0.051],
          [...polar(a, r, 0.016).toArray(), 0.034],
          [...polar(a - 0.13, r + 0.127, -0.068).toArray(), 0.014],
        ],
        lite ? 4 : 8,
      )
    }
  scaffold.flush()
  const crown = botany(leaves)
  for (const [i, [k, p, q, t]] of laterals.entries()) {
    const start = [...spine[k].slice(0, 3), Math.min(spine[k][3] * 0.88, p[3] * 1.2)]
    // The two lower branches share their crotch.
    const line = i === 1 ? [p, q, t] : [start, p, q, t]
    stem(crown.sheet, line, far ? 3 : lite ? 4 : 6, bark, 0, !lite)
    spray(crown.sheet, lite, t, i)
  }
  spray(crown.sheet, lite, spine[spine.length - 1], 15)
  crown.flush()
}
