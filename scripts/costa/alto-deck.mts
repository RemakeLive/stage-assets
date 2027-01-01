import type { Detail as CostaDetail, Definition as CostaDefinition } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
// Alto's terrace fits the 18 × 6 m structural bay. All modules share the
// villa datum (finished deck Y = 0), with the view downhill along +Z.
import * as T from 'three'
import { group, mesh, box, cyl, curve, m, pi } from './villa-kit.mjs'
import { finish, seed } from './street-kit.mjs'
import { chaises, grill } from './alto-deck-furniture.mjs'

const stone = finish('Sandblasted shell limestone', 0xe2cfae, 0.73, 0, 'stone')
const wood = finish('Waxed cumaru', 0xb5784e, 0.56, 0, 'oak')
const foil = finish('Shadow channel', 0x262d30, 0.45, 0.49)
const steel = finish('Marine grade satin', 0xbfc6c1, 0.29, 0.66)
const edge = finish('Float glass edge', 0x78a8a0, 0.22, 0.34)
const panes = finish('Laminated low iron', 0x91c5bb, 0.12, 0.12, null, {
  transparent: true,
  side: T.DoubleSide,
  opacity: 0.115,
  depthWrite: false,
})

function terrace(root: CostaGroup, lite: CostaDetail = false) {
  const g = group(root, 'Slab, drainage and finishes')
  const rng = seed(20261231)
  // Split the shell around the pool vault. The timber field is recessed
  // into the stone on battens, with a 6 mm expansion joint on every side.
  function field(x: number, z: number, w: number, d: number, n: number, h: number, boards = false) {
    const materials = boards ? [wood, m.timber, wood, m.oak] : [stone, m.stone, stone, stone]
    // Set the fascia into a rebate, under the 30 mm projecting nosing.
    const trim = Math.abs(x) + w / 2 > 8.99 ? 0.057 : 0
    const front = z + d / 2 > 9.99 ? 0.057 : 0
    const X = x - (Math.sign(x) * trim) / 2,
      Z = z - front / 2
    box(g, m.shell, X, -0.154, Z, w - trim, 0.192, d - front)
    box(g, m.basalt, X, -0.044, Z, w - trim - 0.004, 0.028, d - front - 0.004)
    const nx = lite ? 1 : n,
      nz = lite ? (boards ? 4 : 1) : h
    for (let j = 0; j < nz; j++) {
      let a = x - w / 2
      for (let i = 0; i < nx; i++) {
        const b = i === nx - 1 ? x + w / 2 : a + (boards && nx > 1 ? 1.56 + 1.8 * rng() : w / nx)
        const t = materials[lite ? 0 : Math.floor(rng() * materials.length)]
        box(
          g,
          t,
          (a + b) / 2,
          -0.015,
          z + d * ((j + 0.5) / nz - 0.5),
          b - a - 0.006,
          0.03,
          d / nz - 0.006,
        )
        a = b
      }
    }
  }
  field(-6.6, 7, 4.8, 6, 4, 8)
  field(-1.75, 7, 4.9, 6, 2, 40, true)
  for (const z of [4.75, 9.25]) field(4.2, z, 7, 1.5, 6, 2)
  field(8.35, 7, 1.3, 6, 1, 8)
  // Continuous bronze shoe holds individually replaceable glass panes.
  const guards = group(root, 'Cantilever glass and barrier lighting')
  function rail(x: number, z: number, yaw: number, l: number, n: number) {
    const f = group(guards, 'Edge', x, 0, z, yaw)
    if (yaw !== pi) {
      const length = l + (yaw === 0 ? 0.156 : 0.078)
      box(f, foil, 0, -0.234, 0.069, length, 0.028, 0.018)
      box(f, foil, 0, -0.14, 0.041, length, 0.219, 0.044)
      box(f, wood, 0, -0.143, 0.065, length, 0.15, 0.016)
      box(f, m.lamp, 0, -0.046, 0.066, l - 0.1, 0.009, 0.01)
    }
    box(f, m.frame, 0, 0.037, 0, l, 0.074, 0.066)
    box(f, foil, 0, 0.078, 0, l, 0.008, 0.032)
    box(f, m.frame, 0, 1.048, 0, l, 0.024, 0.038)
    if (lite) n = 1
    const pitch = l / n
    for (let j = 0; j < n; j++) {
      const u = (j - (n - 1) / 2) * pitch
      mesh(f, panes, new T.PlaneGeometry(pitch - 0.016, 0.956), u, 0.56, 0)
      if (lite) continue
      for (const s of [-1, 1]) {
        box(f, edge, u + s * (pitch / 2 - 0.01), 0.56, 0, 0.004, 0.956, 0.016)
        const t = u + s * (pitch / 2 - 0.14)
        box(f, m.frame, t, 0.135, -0.018, 0.08, 0.116, 0.026, 0.006)
        cyl(f, steel, t, 0.153, -0.033, 0.013, 0.009, 0.013, 10).rotation.x = pi / 2
      }
    }
  }
  rail(0, 9.922, 0, 17.844, 12)
  for (const s of [-1, 1]) {
    rail(s * 8.922, 7, (s * pi) / 2, 5.844, 4)
    rail(s * 7.97, 4.078, pi, 1.904, 2)
  }
}

const jade = finish('Glazed jade mosaic', 0x0c7282, 0.32, 0, 'fired')
const shallows = finish('Sea glass', 0x54bbbe, 0.33, 0, 'water')
const aqua = finish('Caustics on the pool bed', 0x2d99a2, 0.38, 0, 'water')
const water = finish('Rippled surface', 0x48c8da, 0.115, 0.16, 'water', {
  transparent: true,
  opacity: 0.59,
  depthWrite: false,
  side: T.DoubleSide,
})

// Indexed water surface. Non-aligned short crests pick up different slices
// of the sky. Underlying steps and the depth stripe remain visible.
function ripple(g: CostaObject3D, lite?: CostaDetail) {
  const geo = new T.PlaneGeometry(6.68, 2.674, lite ? 19 : 65, lite ? 8 : 27)
  geo.rotateX(-pi / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i)
    const k = Math.cos(12 * x + 17 * z) + Math.sin(6 * z + 4 * x + 2 * Math.sin(9 * x - 2 * z))
    const fade = Math.max(0, Math.min(1, (1.337 - Math.abs(z)) * 6, (3.34 - Math.abs(x)) * 6))
    pos.setY(i, 0.008 * k * fade)
  }
  geo.computeVertexNormals()
  mesh(g, water, geo, 0, -0.04, 0)
}

function plunge(root: CostaGroup, lite: CostaDetail = false) {
  const g = group(root, 'Reinforced pool and submerged steps', 4.2, 0, 7)
  box(g, m.basalt, 0, -1.71, 0, 7, 0.18, 3)
  box(g, aqua, 0, -1.59, 0, 6.68, 0.06, 2.68)
  for (const s of [-1, 1]) {
    box(g, m.shell, 3.42 * s, -0.82, 0, 0.16, 1.6, 2.68)
    box(g, jade, 3.334 * s, -0.815, 0, 0.012, 1.59, 2.68)
    // Formwork joints below the terrace. Reserve extra depth for the slot.
    const lip = s === 1 ? 0.067 : 0.02
    box(g, m.shell, 0, -(1.62 + lip) / 2, 1.41 * s, 7, 1.62 - lip, 0.14)
    const count = lite ? 1 : 7
    for (let j = 0; j < count; j++) {
      const cx = 7 * ((j + 0.5) / count - 0.5)
      box(g, m.travertine, cx, -(1.62 + lip) / 2, 1.4885 * s, 7 / count - 0.008, 1.62 - lip, 0.017)
      if (!lite)
        for (const u of [-0.312, 0.312])
          for (const y of [-0.46, -1.41])
            cyl(g, m.basalt, cx + u, y, 1.497 * s, 0.022, 0.006, 0.022, 8).rotation.x = pi / 2
    }
    box(g, aqua, 0, -0.83, 1.334 * s, 6.67, 1.56, 0.012)
    box(g, m.lamp, 0, -0.108, 1.322 * s, 6.58, 0.014, 0.014)
    if (!lite)
      for (let j = 0; j < 7; j++) {
        box(g, stone, 3.42 * s, -0.01, ((j - 3) * 2.68) / 7, 0.16, 0.02, 2.68 / 7 - 0.004)
      }
    else box(g, stone, 3.42 * s, -0.01, 0, 0.16, 0.02, 2.68)
  }
  // Deck-level overflow on the valley side. A glazed weir feeds a
  // continuous black slot and bronze grating below the coping.
  box(g, stone, 0, -0.01, -1.42, 7, 0.02, 0.16)
  box(g, jade, 0, -0.054, 1.35, 7, 0.028, 0.056)
  box(g, foil, 0, -0.054, 1.413, 7, 0.028, 0.07)
  box(g, stone, 0, -0.034, 1.474, 7, 0.068, 0.052)
  if (!lite)
    for (let i = 0; i < 140; i++) box(g, m.brass, (i - 69.5) * 0.05, -0.021, 1.403, 0.013, 0.042, 0.092)
  const n = lite ? 1 : 36
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * 6.64
    box(g, i % 3 ? shallows : jade, x, -0.037, -1.325, 6.64 / n - 0.004, 0.074, 0.022)
  }
  // Eight 195 mm risers and seven 300 mm treads along the east wall.
  for (let i = 0; i < 7; i++) {
    const top = -(i + 1) * 0.195 - 0.01,
      x = 3.178 - i * 0.3,
      h = top + 1.56
    box(g, aqua, x, h / 2 - 1.56, -0.713, 0.3, h, 1.23)
    box(g, shallows, x, top + 0.005, -0.713, 0.3, 0.01, 1.23)
    if (!lite) box(g, jade, x - 0.127, top + 0.011, -0.713, 0.026, 0.003, 1.23)
  }
  if (!lite) {
    for (let i = 0; i < 18; i++)
      box(g, jade, -3.32 + ((i + 0.5) * 6.64) / 18, -1.555, 0, 0.002, 0.012, 2.665)
    for (let i = 1; i < 8; i++) box(g, jade, 0, -1.555, -1.332 + (i * 2.664) / 8, 6.657, 0.012, 0.002)
    for (const x of [-2.3, -0.8, 0.7, 2.2]) {
      cyl(g, steel, x, -0.43, 1.323, 0.081, 0.018, 0.081, 20).rotation.x = pi / 2
      cyl(g, m.lamp, x, -0.43, 1.311, 0.059, 0.011, 0.059, 20).rotation.x = pi / 2
    }
  }
  const rail = group(root, 'Stair rail and ripples', 4.2, 0, 7)
  curve(
    rail,
    steel,
    [
      [3.415, 0, -0.162],
      [3.415, 0.57, -0.162],
      [3.34, 0.654, -0.162],
      [3.14, 0.654, -0.162],
      [2.91, 0.556, -0.162],
      [1.67, -0.245, -0.162],
      [1.578, -0.362, -0.162],
      [1.578, -1.171, -0.162],
    ],
    0.024,
    lite ? 11 : 32,
  )
  cyl(rail, steel, 3.415, 0.014, -0.162, 0.066, 0.028, 0.051, lite ? 8 : 20)
  ripple(rail, lite)
}

export const altoDeck: CostaDefinition[] = [
  ['costa-alto-deck', 'Alto · timber and stone terrace', 'Buildings', terrace, { height: 0 }],
  ['costa-alto-pool', 'Alto · overflow plunge pool', 'Buildings', plunge, { height: 0 }],
  ['costa-alto-grill', 'Alto · outdoor kitchen and bar', 'Furniture', grill, { height: 0 }],
  ['costa-alto-chaises', 'Alto · poolside loungers', 'Furniture', chaises, { height: 0 }],
]
