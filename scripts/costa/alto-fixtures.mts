import type { Detail as CostaDetail, Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Group as CostaGroup } from 'three'
import * as T from 'three'
import { box, cyl, group, mesh, m, artwork, globe, beam } from './villa-kit.mjs'
import { soffit } from './alto-roof.mjs'
import { finish } from './street-kit.mjs'

const slate = finish('Split graphite', 0x534b46, 0.7, 0, 'gneiss')
const basalt = finish('Split andesite', 0x69625a, 0.73, 0, 'gneiss')
const fire = finish('Amber glass', 0xc45221, 0.36, 0, null, {
  emissive: 0xff731e,
  emissiveIntensity: 1.25,
})

// Ventless electric cassette with a split stone chase and a log niche.
function hearth(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Andesite chimney breast')
  box(g, m.dark, 0, 1.49, 0.18, 2.91, 2.98, 0.36)
  box(g, m.basalt, 0, 0.138, 0.29, 3.15, 0.276, 0.58, lite ? 0 : 0.015)
  box(g, m.travertine, 0, 0.295, 0.34, 3.23, 0.04, 0.68, lite ? 0 : 0.012)
  for (const [x, w] of [
    [-1.19, 0.53],
    [0.873, 0.198],
    [1.41, 0.092],
  ] as const)
    box(g, basalt, x, 0.613, 0.443, w, 0.608, 0.17)
  for (let i = 0; i < (lite ? 4 : 13); i++) {
    const h = 2.07 / (lite ? 4 : 13),
      split = 0.33 * Math.sin(4.83 * i)
    for (const [l, r] of [
      [-1.455, split - 0.5],
      [split - 0.5, split + 0.62],
      [split + 0.62, 1.455],
    ] as const)
      box(
        g,
        (i + l * 8) % 3 > 1 ? basalt : slate,
        (l + r) / 2,
        0.925 + (i + 0.5) * h,
        0.435,
        r - l - 0.006,
        h - 0.009,
        0.151 + 0.026 * Math.sin(i * 0.3 + l),
      )
  }
  box(g, m.oak, 0, 0.946, 0.31, 3.13, 0.09, 0.62, lite ? 0 : 0.013)
  artwork(g, 0, 1.967, 0.565, 1.76, 1.31, 1)
  const insert = group(root, 'Hearth cassette')
  box(insert, m.frame, -0.075, 0.6, 0.419, 1.69, 0.558, 0.112)
  box(insert, m.dark, -0.075, 0.605, 0.479, 1.638, 0.443, 0.017)
  for (let k = 0; k < 17; k++) {
    const x = -0.837 + 0.095 * k,
      h = 0.049 + 0.12 * (0.5 + 0.5 * Math.sin(k * 7.8))
    if (!lite)
      cyl(insert, fire, x, 0.41 + h / 2, 0.505, 0.04, h, 0.003, 6).rotation.z = 0.23 * Math.cos(k * 2)
    box(insert, fire, x, 0.428, 0.495, 0.094, 0.054, 0.019)
  }
  box(insert, m.glass, -0.075, 0.607, 0.529, 1.635, 0.438, 0.01)
  if (!lite) {
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 3; i++) {
        const x = 1.047 + i * 0.108 + 0.019 * (j % 2),
          y = 0.384 + j * 0.11
        cyl(insert, m.walnut, x, y, 0.449, 0.056, 0.154, 0.055, 9).rotation.x = Math.PI / 2
        cyl(insert, m.timber, x, y, 0.529, 0.047, 0.009, 0.046, 9).rotation.x = Math.PI / 2
      }
  }
}

// Adjustable downrods attach to the pitched timber ceiling.
function luminaires(root: CostaGroup, lite?: CostaDetail) {
  const p = group(root, 'Woven pendants')
  for (const [x, z, y, r] of [
    [-4.37, -1.47, 2.094, 0.385],
    [-1.53, 1.515, 3.025, 0.434],
    [-0.77, 1.679, 2.844, 0.265],
    [-1.36, 2.242, 2.64, 0.253],
  ] as const) {
    const h = soffit(x) - y + 0.024
    cyl(p, m.frame, x, y + h / 2, z, 0.012, h, 0.012, 8)
    cyl(p, m.frame, x, y + h - 0.02, z, 0.086, 0.042, 0.086, 12).rotation.z = Math.atan(2.26 / 8.4)
    cyl(p, m.brass, x, y + 0.196, z, 0.055, 0.131, 0.055, 10)
    globe(p, x, y, z, r * 0.39)
    for (const [dy, s] of [
      [-0.107, 1],
      [0.09, 0.836],
      [0.21, 0.164],
    ] as const)
      mesh(p, m.oak, new T.TorusGeometry(r * s, 0.011, 4, lite ? 10 : 28), x, y + dy, z).rotation.x =
        Math.PI / 2
    if (!lite)
      for (let i = 0; i < 26; i++) {
        const a = (i * Math.PI) / 13,
          pt = (s: number, y0: number, t: number) => [
            x + r * s * Math.cos(a + t),
            y + y0,
            z + r * s * Math.sin(a + t),
          ]
        beam(p, m.timber, pt(0.164, 0.21, 0), pt(0.836, 0.09, 0.12), 0.008, 0.011, 5)
        beam(p, m.timber, pt(0.836, 0.09, 0.12), pt(1, -0.107, 0.26), 0.011, 0.007, 5)
      }
  }
  const lights = group(root, 'Bed and bath rails')
  for (const [x, z] of [
    [6.32, 3.05],
    [6.32, 0.35],
  ] as const)
    cyl(lights, m.frame, x, 2.837, z, 0.09, 0.082, 0.09, 12)
  box(lights, m.walnut, 4.2, 2.835, 3.707, 3.66, 0.087, 0.164)
  for (const z of [-2.01, 1.712]) {
    box(lights, m.frame, 4.2, 2.85, z, 3.6, 0.056, 0.084)
    for (const x of [2.66, 3.755, 5.73]) {
      cyl(lights, m.frame, x, 2.761, z, 0.062, 0.133, 0.062, 12)
      cyl(lights, m.lamp, x, 2.69, z, 0.05, 0.009, 0.05, 12)
    }
  }
  for (const x of [1.985, 6.415]) {
    box(lights, m.frame, x, 1.663, 4.112, 0.122, 0.47, 0.119)
    cyl(lights, m.lamp, x, 1.68, 4.182, 0.046, 0.406, 0.046, 10)
  }
}
export const altoFixtures: CostaDefinition[] = [
  ['costa-alto-hearth', 'Alto · electric stone hearth', 'Furniture', hearth, { height: 0 }],
  ['costa-alto-pendants', 'Alto · woven pendant lighting', 'Furniture', luminaires, { height: 0 }],
]
