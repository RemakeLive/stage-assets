import type { Detail as CostaDetail, Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
import * as T from 'three'
import { box, group, mesh, beam, cyl, m, pi } from './villa-kit.mjs'
import { stone, teal, clay, terracotta } from './patio-upper-kit.mjs'

// The fanlight springs from the top of the clear opening. Drive the
// spandrel, intrados, glazing beads and radial joints from the same curve.
const r = 1.32,
  spring = 2.22
function point(angle: number, radius: number) {
  return [Math.cos(angle) * radius, spring + Math.sin(angle) * radius]
}
function extrude(
  parent: CostaObject3D,
  finish: import('three').Material,
  points: number[][],
  back: number,
  depth: number,
) {
  const s = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  mesh(parent, finish, new T.ExtrudeGeometry(s, { depth, bevelEnabled: false }), 0, 0, back)
}
function fan(g: CostaObject3D, lite: CostaDetail | undefined, open: boolean) {
  const n = lite ? 12 : 25
  const inner = Array.from({ length: n + 1 }, (_, i) => point((i * pi) / n, r))
  extrude(g, stone, [...inner, [-r, 3.79], [r, 3.79]], -0.12, 0.24)
  const glass = lite === 'distant' ? m.art : m.glass
  extrude(g, glass, inner, -0.012, 0.024)
  for (let i = 0; i < n; i++) {
    const a = (i * pi) / n,
      b = a + pi / n
    extrude(
      g,
      i % 3 === 1 ? clay : terracotta,
      [point(a, r), point(b, r), point(b, r + 0.16), point(a, r + 0.16)],
      0.12,
      0.087,
    )
    if (!lite) {
      beam(g, m.brass, [...point(a, r), 0.208], [...point(a, r + 0.16), 0.208], 0.005)
      beam(g, teal, [...point(a, 0.494), 0.036], [...point(b, 0.494), 0.036], 0.021)
    }
  }
  for (let i = 1; i < 10; i++)
    beam(g, teal, [0, spring, 0.036], [...point((i * pi) / 10, r), 0.036], 0.015)
  box(g, teal, 0, spring, 0, 2 * r, 0.068, 0.14)
  if (!open) box(g, glass, 0, spring / 2, 0, 2 * r, spring, 0.024)
  for (const s of [-1, 1]) {
    box(g, terracotta, s * (r + 0.08), spring / 2, 0.169, 0.16, spring, 0.092)
    box(g, teal, s * r, spring / 2, 0.026, 0.065, spring, 0.112)
    box(g, m.brass, s * (r + 0.08), spring - 0.03, 0.174, 0.21, 0.059, 0.147)
    if (!open) box(g, teal, s * 0.44, spring / 2, 0.026, 0.042, spring, 0.112)
    if (!lite) {
      for (let i = 1; i < 9; i++) box(g, m.walnut, s * (r + 0.08), i * 0.243, 0.215, 0.16, 0.009, 0.003)
      if (open) {
        const leaf = group(g, 'Open leaf', s * (r - 0.06), 0, 0, (s * pi) / 2)
        box(leaf, m.glass, -s * 0.633, spring / 2, 0, 1.263, 2.155, 0.018)
        for (const y of [0.05, 2.131]) box(leaf, teal, -s * 0.633, y, 0, 1.265, 0.096, 0.062)
        for (const x of [0.032, 1.232]) box(leaf, teal, -s * x, 1.09, 0, 0.064, 2.149, 0.062)
        for (const z of [-0.08, 0.08]) {
          cyl(leaf, m.brass, -s * 1.232, 1.075, z, 0.018, 0.89)
          for (const y of [0.71, 1.44])
            beam(leaf, m.brass, [-s * 1.232, y, 0], [-s * 1.232, y, z], 0.012)
        }
      }
    }
  }
}
// Eight-metre storefront. Closed version is a matched glazed bay.
export function arcade(root: CostaGroup, lite: CostaDetail = false, open = true) {
  const g = group(root, 'Colonnade')
  fan(g, lite, open)
  for (const s of [-1, 1]) {
    box(g, stone, s * 1.6, 1.895, 0, 0.56, 3.79, 0.24)
    box(g, stone, s * 3.79, 1.895, 0, 0.42, 3.79, 0.24)
    box(g, stone, s * 2.73, 3.535, 0, 1.7, 0.51, 0.24)
    box(g, teal, s * 2.73, 0.086, 0, 1.7, 0.172, 0.18)
    box(g, lite === 'distant' ? m.art : m.glass, s * 2.73, 1.725, 0, 1.7, 3.11, 0.024)
    for (const x of [1.91, 2.73, 3.55]) box(g, teal, s * x, 1.73, 0, 0.056, 3.12, 0.133)
    box(g, teal, s * 2.73, 2.22, 0, 1.7, 0.053, 0.145)
    box(g, m.brass, s * 2.73, 2.298, 0.249, 1.85, 0.041, 0.512)
    box(g, terracotta, s * 2.73, 2.232, 0.25, 1.85, 0.101, 0.51)
    if (!lite) {
      for (let j = 0; j < 5; j++)
        box(g, m.travertine, s * (3.62 + 0.073 * j), 1.868, 0.143, 0.038, 3.73, 0.075)
      for (let j = 0; j < 10; j++)
        box(g, m.oak, s * (1.944 + 0.175 * j), 2.806, 0.151, 0.055, 0.926, 0.174)
      box(g, m.basalt, s * 3.79, 0.14, 0.141, 0.42, 0.28, 0.116)
    }
  }
}
export const arcadeParts: CostaDefinition[] = [
  ['costa-patio-portal', 'Patio Sur · radial fanlight entrance', 'Buildings', arcade, { height: 0 }],
  [
    'costa-patio-bay',
    'Patio Sur · glazed fanlight bay',
    'Buildings',
    (g, l) => arcade(g, l, false),
    { height: 0 },
  ],
]
