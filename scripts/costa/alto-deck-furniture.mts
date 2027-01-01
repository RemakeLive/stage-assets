import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup, Material as CostaMaterial } from 'three'
// Grill station and recliners for Alto, in the villa coordinate system.
import * as T from 'three'
import { group, mesh, beam, curve, lathe, box, cyl, books, soft, m, pi } from './villa-kit.mjs'
import { finish } from './street-kit.mjs'

const steel = finish('Brushed cooker steel', 0xbbbbb3, 0.31, 0.61)
const graphite = finish('Vitreous graphite', 0x263132, 0.28, 0.33)
const teak = finish('Thermally treated teak', 0xb87945, 0.47, 0, 'oak')
const ash = finish('Pale ash', 0xdeae75, 0.57, 0, 'oak')
const pearl = finish('Pearl quartzite', 0xf3e5ca, 0.45, 0, 'onyx')
const dark = finish('Anthracite quartzite', 0x444541, 0.57, 0, 'stone')
const enamel = finish('Reef blue', 0x0e575e, 0.32, 0.16, 'fired')
const grape = finish('Emerald glass', 0x204941, 0.16, 0.07)
const stripe = finish('Gold ochre', 0xf8b354, 0.69, 0, 'linen')
const glass = finish('Beverage cooler door', 0x78bdcc, 0.12, 0.19, null, {
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
})
const rum = finish('Clouded glass', 0xdfdcc8, 0.15, 0.11, null, {
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
  side: T.DoubleSide,
})
const charcoal = finish('Blackened iron', 0x1e2424, 0.6, 0.26)

function burner(parent: CostaObject3D, lite?: CostaDetail) {
  const g = group(parent, 'Searing grill', -0.58, 0, 0)
  box(g, graphite, 0, 0.881, 0, 1.15, 0.194, 0.72)
  box(g, steel, 0, 0.908, 0.374, 1.152, 0.151, 0.056, lite ? 0 : 0.012)
  box(g, graphite, 0, 0.926, 0.404, 1.1, 0.084, 0.012)
  box(g, m.clay, 0, 0.983, -0.019, 1.03, 0.023, 0.593)
  for (const s of [-1, 1]) {
    box(g, steel, s * 0.534, 0.99, 0, 0.069, 0.044, 0.716)
    box(g, steel, 0, 0.99, 0.323 * s, 1.025, 0.044, 0.066)
  }
  // Two removable grate panels and their separate lifting slots.
  const n = lite ? 9 : 20
  for (const sign of [-1, 1])
    for (let j = 0; j < n; j++) {
      const x = sign * (0.015 + j * (0.47 / (n - 1)))
      box(g, charcoal, x, 1.005, 0, 0.012, 0.018, 0.58)
    }
  if (!lite) for (const z of [-0.23, 0.23]) box(g, graphite, 0, 0.998, z, 1, 0.023, 0.014)
  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.208
    cyl(g, steel, x, 0.924, 0.422, 0.045, 0.033, 0.045, lite ? 8 : 20).rotation.x = pi / 2
    cyl(g, graphite, x, 0.924, 0.449, 0.034, 0.036, 0.032, lite ? 8 : 16).rotation.x = pi / 2
    box(g, m.brass, x, 0.944, 0.468, 0.004, 0.016, 0.003)
    if (!lite)
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.48
        box(
          g,
          m.bone,
          x + 0.056 * Math.sin(a),
          0.924 + 0.056 * Math.cos(a),
          0.405,
          0.003,
          0.012,
          0.004,
        ).rotation.z = -a
      }
  }
  // Hinged hood. Curved double wall closed by rolled seams and end cheeks.
  const h = group(parent, 'Grill_lid', -0.58, 1.02, -0.274)
  h.rotation.x = -1.22
  function profile(hollow: boolean) {
    const shape = new T.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(0.112, 0)
    shape.bezierCurveTo(0.34, 0.046, 0.305, 0.429, 0.234, 0.529)
    shape.quadraticCurveTo(0.198, 0.603, 0.069, 0.603)
    shape.lineTo(0, 0.603)
    if (hollow) {
      shape.lineTo(0, 0.583)
      shape.lineTo(0.066, 0.583)
      shape.quadraticCurveTo(0.194, 0.583, 0.216, 0.514)
      shape.bezierCurveTo(0.282, 0.429, 0.314, 0.066, 0.112, 0.021)
      shape.lineTo(0, 0.021)
    }
    shape.closePath()
    return shape
  }
  const section = (hollow: boolean, width: number, x: number, mat: CostaMaterial) => {
    const geo = new T.ExtrudeGeometry(profile(hollow), {
      depth: width,
      bevelEnabled: false,
      curveSegments: lite ? 3 : 9,
    })
    // Profile coordinates follow +Y, then +Z. Extrusion runs along +X.
    mesh(h, mat, geo, x, 0, 0).quaternion.set(0.5, 0.5, 0.5, 0.5)
  }
  section(true, 1.042, -0.521, graphite)
  for (const s of [-1, 1]) {
    section(false, 0.033, s * 0.538 - 0.0165, steel)
    box(h, steel, s * 0.536, 0.023, 0.285, 0.054, 0.046, 0.63)
    cyl(h, graphite, s * 0.531, 0, 0, 0.049, 0.108, 0.049, 12).rotation.z = pi / 2
    box(h, steel, s * 0.407, 0.091, 0.639, 0.042, 0.044, 0.104, lite ? 0 : 0.01)
  }
  cyl(h, steel, 0, 0.091, 0.697, 0.024, 0.941, 0.024, lite ? 8 : 20).rotation.z = pi / 2
  cyl(h, graphite, 0, 0.091, 0.697, 0.027, 0.738, 0.027, lite ? 8 : 18).rotation.z = pi / 2
  if (!lite) {
    for (let i = 0; i < 9; i++) box(h, steel, 0, 0.01, 0.048 + i * 0.019, 0.998, 0.01, 0.009)
    for (const x of [-0.478, 0.478]) box(h, steel, x, 0.01, 0.125, 0.009, 0.012, 0.184)
  }
}

function basin(g: CostaObject3D, lite?: CostaDetail) {
  const sink = group(g, 'Honed sink and swan neck mixer', 0.958, 0, -0.015)
  // The work surface wraps a real aperture with the basin recessed beneath.
  box(sink, steel, 0, 0.768, 0, 0.53, 0.023, 0.41)
  for (const s of [-1, 1]) {
    box(sink, steel, 0.267 * s, 0.85, 0, 0.012, 0.178, 0.43)
    box(sink, steel, 0, 0.85, 0.208 * s, 0.53, 0.178, 0.013)
    box(sink, steel, 0.269 * s, 0.94, 0, 0.026, 0.008, 0.45)
    box(sink, steel, 0, 0.94, 0.212 * s, 0.514, 0.008, 0.026)
  }
  cyl(sink, graphite, 0, 0.785, 0, 0.058, 0.012, 0.058, 12)
  cyl(sink, steel, 0, 0.792, 0, 0.039, 0.006, 0.039, 12)
  cyl(sink, m.brass, 0, 0.965, -0.307, 0.031, 0.055, 0.025, 12)
  curve(
    sink,
    m.brass,
    [
      [0, 0.97, -0.307],
      [0, 1.217, -0.307],
      [0, 1.316, -0.267],
      [0, 1.341, -0.171],
      [0, 1.298, -0.078],
      [0, 1.204, -0.064],
    ],
    0.014,
    lite ? 10 : 20,
  )
  cyl(sink, graphite, 0, 1.203, -0.064, 0.019, 0.042, 0.019, 12)
  cyl(sink, m.brass, 0.092, 0.957, -0.307, 0.019, 0.039, 0.017, 10)
  beam(sink, m.brass, [0.092, 0.97, -0.307], [0.176, 0.991, -0.307], 0.009)
}

function coating(g: CostaObject3D, lite?: CostaDetail) {
  box(g, dark, 0, 0.04, 0, 3.082, 0.08, 0.613)
  box(g, graphite, 0, 0.405, -0.146, 3.15, 0.65, 0.397)
  for (const s of [-1, 1]) box(g, dark, 1.56 * s, 0.484, 0, 0.071, 0.808, 0.734)
  // Two drawers under the burners, a vented gas cabinet and wash cupboard.
  for (const [x, w, h, y] of [
    [-1.34, 0.348, 0.748, 0.465],
    [-0.58, 1.141, 0.311, 0.616],
    [-0.58, 1.141, 0.358, 0.27],
    [0.25, 0.5, 0.748, 0.465],
    [0.77, 0.511, 0.748, 0.465],
    [1.279, 0.49, 0.748, 0.465],
  ] as const) {
    const panel = x === -0.58 ? steel : teak
    box(g, panel, x, y, 0.331, w, h, 0.044, lite ? 0 : 0.007)
    const dy = y + h / 2 - 0.058
    box(g, graphite, x, dy, 0.36, w * 0.57, 0.023, 0.024)
    box(g, m.brass, x, dy, 0.378, w * 0.61, 0.029, 0.013)
    if (!lite && x !== -0.58)
      for (let j = -2; j <= 2; j++)
        box(g, m.walnut, x + (j * w) / 5, y - 0.043, 0.354, 0.004, h - 0.11, 0.004)
    if (!lite && x === -1.34)
      for (let j = 0; j < 5; j++) box(g, graphite, x, y - 0.292 + j * 0.031, 0.355, 0.277, 0.016, 0.006)
  }
  box(g, dark, 0, 0.461, -0.354, 3.064, 0.766, 0.029)
  for (const [x, w, z, d] of [
    [-1.378, 0.446, 0, 0.78],
    [0.34, 0.686, 0, 0.78],
    [1.417, 0.368, 0, 0.78],
    [0.958, 0.55, -0.31, 0.16],
    [0.958, 0.55, 0.295, 0.19],
  ] as const) {
    box(g, pearl, x, 0.889, z, w, 0.094, d, lite ? 0 : 0.006)
  }
  box(g, teak, 0.3, 0.951, 0.057, 0.4, 0.03, 0.324, lite ? 0 : 0.016)
  if (!lite) {
    const gourd = group(g, 'Citrus', 0.266, 0.966, 0.069)
    for (const [x, z, r] of [
      [0, 0.04, 0.046],
      [0.086, 0.002, 0.054],
      [-0.066, -0.047, 0.051],
    ] as const) {
      mesh(gourd, x > 0 ? m.olive : m.umber, new T.SphereGeometry(r, 12, 8), x, r, z)
      beam(gourd, m.sage, [x, r * 2, z], [x + 0.038, r * 2 + 0.01, z], 0.009, 0.002, 5)
    }
  }
}

function bar(g: CostaObject3D, lite?: CostaDetail) {
  const unit = group(g, 'Bar and chilled drinks', 0, 0, 2.12)
  serving(unit, lite)
  box(unit, dark, 0, 0.049, -0.087, 2.11, 0.098, 0.503)
  box(unit, graphite, 0, 0.51, 0.098, 2.257, 0.84, 0.28)
  box(unit, m.walnut, 0, 0.508, 0.247, 2.26, 0.828, 0.036)
  const n = lite ? 15 : 39
  for (let i = 0; i < n; i++)
    box(unit, teak, ((i + 0.5) / n - 0.5) * 2.246, 0.502, 0.274, 2.246 / n - 0.01, 0.811, 0.022)
  box(unit, pearl, 0, 0.958, 0, 2.396, 0.081, 0.922, lite ? 0 : 0.014)
  for (const s of [-1, 1]) {
    box(unit, pearl, s * 1.153, 0.459, 0, 0.082, 0.918, 0.922, lite ? 0 : 0.008)
    box(unit, teak, s * 0.739, 0.505, -0.242, 0.725, 0.808, 0.366)
    box(unit, m.brass, s * 0.739, 0.814, -0.442, 0.377, 0.028, 0.052)
  }
  box(unit, graphite, 0, 0.121, -0.239, 0.74, 0.058, 0.381)
  box(unit, graphite, 0, 0.874, -0.239, 0.74, 0.073, 0.381)
  for (const y of [0.181, 0.484]) {
    box(unit, steel, 0, y, -0.239, 0.737, 0.022, 0.381)
    if (!lite)
      for (let j = -2; j <= 2; j++) {
        const keg = group(unit, 'Sparkling water', j * 0.122, y + 0.011, -0.32)
        lathe(
          keg,
          j % 2 === 0 ? grape : m.clay,
          0,
          0,
          0,
          [
            [0, 0],
            [0.044, 0],
            [0.044, 0.137],
            [0.019, 0.174],
            [0.017, 0.228],
            [0, 0.228],
          ],
          10,
        )
        cyl(keg, m.linen, 0, 0.08, 0, 0.045, 0.078, 0.045, 10)
        cyl(keg, m.brass, 0, 0.227, 0, 0.021, 0.017, 0.021, 10)
      }
  }
  box(unit, glass, 0, 0.501, -0.436, 0.732, 0.668, 0.013)
  box(unit, steel, -0.306, 0.562, -0.458, 0.016, 0.355, 0.037)
  for (const side of [-1, 1]) {
    const seat = group(g, 'Rattan stool', side * 0.54, 0, 2.874)
    const n = lite ? 10 : 24
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const leg = [sx * 0.201, 0.014, sz * 0.201]
        beam(seat, teak, leg, [sx * 0.128, 0.637, sz * 0.128], 0.017, 0.026, lite ? 6 : 10)
        cyl(seat, graphite, leg[0], 0.011, leg[2], 0.022, 0.022, 0.023, 8)
      }
    mesh(seat, m.brass, new T.TorusGeometry(0.254, 0.013, 6, n), 0, 0.224, 0).rotation.x = pi / 2
    cyl(seat, graphite, 0, 0.633, 0, 0.204, 0.064, 0.241, n)
    cyl(seat, ash, 0, 0.665, 0, 0.249, 0.019, 0.249, n)
    if (lite) cyl(seat, m.moss, 0, 0.706, 0, 0.224, 0.064, 0.224, n)
    else {
      lathe(
        seat,
        m.moss,
        0,
        0.675,
        0,
        [
          [0, 0],
          [0.208, 0],
          [0.234, 0.016],
          [0.236, 0.054],
          [0.216, 0.073],
          [0.159, 0.077],
          [0, 0.075],
        ],
        24,
      )
      mesh(seat, m.linen, new T.TorusGeometry(0.235, 0.004, 5, 24), 0, 0.701, 0).rotation.x = pi / 2
    }
  }
}

export function grill(root: CostaGroup, lite: CostaDetail = false) {
  const g = group(root, 'Island and preparation counter', -8.224, 0, 7, pi / 2)
  coating(g, lite)
  basin(g, lite)
  bar(g, lite)
  const stove = group(root, 'Grill', -8.224, 0, 7, pi / 2)
  burner(stove, lite)
}

const cotton = finish('Cream towelling', 0xf2ebe0, 0.86, 0, 'linen', { side: T.DoubleSide })
const hem = finish('Tangerine ticking', 0xba4f33, 0.88, 0, 'linen', { side: T.DoubleSide })

function towel(g: CostaObject3D) {
  // Roll over the cushion on one side, with the lower hem blowing outward.
  const cross = [
    [-0.27, 0.406],
    [0.1, 0.406],
    [0.32, 0.405],
    [0.36, 0.399],
    [0.39, 0.383],
    [0.417, 0.33],
    [0.443, 0.287],
    [0.47, 0.19],
    [0.48, 0.13],
    [0.509, 0.078],
  ]
  const widths = [
    0, 0.018, 0.028, 0.052, 0.069, 0.085, 0.134, 0.202, 0.277, 0.321, 0.338, 0.355, 0.379, 0.389, 0.407,
  ]
  const warp = (i: number, j: number) => {
    const [u, v] = cross[i],
      s = i / 9
    const w = widths[j],
      r = 0.007 * Math.sin(w * 52 + 3 * s) + 0.012 * Math.sin(w * 30 - 4 * s)
    return [u + s * s * r, v + 0.012 + Math.abs(r) - 0.006 * s, 0.47 + w + 0.03 * s]
  }
  for (let j = 0; j < widths.length - 1; j++) {
    const vertices: number[] = []
    for (let i = 0; i < cross.length - 1; i++) {
      vertices.push(
        ...warp(i, j),
        ...warp(i, j + 1),
        ...warp(i + 1, j + 1),
        ...warp(i, j),
        ...warp(i + 1, j + 1),
        ...warp(i + 1, j),
      )
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.computeVertexNormals()
    mesh(g, [1, 3, 10, 12].includes(j) ? hem : cotton, geo, 0, 0, 0)
  }
  for (let j = 0; j < widths.length; j++) {
    const [x, y, z] = warp(cross.length - 1, j)
    beam(g, cotton, [x, y, z], [x + 0.013, y - 0.045 + 0.01 * Math.sin(j), z], 0.004, 0.001, 5)
  }
}

function chaise(g: CostaObject3D, angle: number, lite?: CostaDetail) {
  const k = lite ? 8 : 18
  for (const s of [-1, 1]) {
    box(g, teak, s * 0.38, 0.231, 0, 0.077, 0.094, 2, lite ? 0 : 0.013)
    box(g, teak, s * 0.382, 0.107, 0.83, 0.069, 0.205, 0.093, lite ? 0 : 0.011)
    box(g, graphite, s * 0.382, 0.009, 0.83, 0.076, 0.018, 0.095)
    box(g, graphite, s * 0.38, 0.146, -0.792, 0.036, 0.139, 0.064)
    cyl(g, graphite, s * 0.402, 0.112, -0.792, 0.112, 0.05, 0.112, k).rotation.z = pi / 2
    cyl(g, teak, s * 0.402, 0.112, -0.792, 0.082, 0.06, 0.082, k).rotation.z = pi / 2
    cyl(g, m.brass, s * 0.402, 0.112, -0.792, 0.025, 0.071, 0.025, k).rotation.z = pi / 2
    if (!lite) {
      for (let j = 0; j < 5; j++)
        box(g, graphite, s * 0.329, 0.264, -0.94 + 0.066 * j, 0.023, 0.032, 0.038)
      cyl(g, m.brass, s * 0.407, 0.239, -0.22, 0.031, 0.042, 0.031, 16).rotation.z = pi / 2
      box(g, m.brass, s * 0.38, 0.231, 1.001, 0.054, 0.011, 0.009)
      box(g, ash, s * 0.382, 0.439, 0.119, 0.088, 0.038, 0.692, 0.013)
      for (const z of [-0.17, 0.41]) box(g, graphite, s * 0.382, 0.349, z, 0.04, 0.152, 0.042)
    }
  }
  box(g, teak, 0, 0.232, -0.946, 0.694, 0.079, 0.087)
  box(g, teak, 0, 0.232, 0.953, 0.694, 0.079, 0.087)
  const n = lite ? 1 : 12
  for (let j = 0; j < n; j++)
    box(g, ash, 0, 0.253, -0.202 + ((j + 0.5) * 1.128) / n, 0.701, 0.031, 1.128 / n - 0.022)
  const back = group(g, 'Inclined back', 0, 0.247, -0.202)
  back.rotation.x = angle
  for (const s of [-1, 1]) {
    box(back, teak, s * 0.318, 0, -0.37, 0.041, 0.058, 0.74)
    beam(
      g,
      graphite,
      [s * 0.314, 0.27, -0.841],
      [s * 0.314, 0.247 + 0.589 * Math.sin(angle), -0.202 - 0.589 * Math.cos(angle)],
      0.017,
      0.017,
      lite ? 6 : 10,
    )
  }
  for (let j = 0; j < (lite ? 1 : 7); j++)
    box(
      back,
      ash,
      0,
      0.006,
      (-(j + 0.5) * 0.74) / (lite ? 1 : 7),
      0.619,
      0.031,
      0.74 / (lite ? 1 : 7) - 0.012,
    )
  box(back, m.linen, 0, 0.102, -0.386, 0.721, 0.139, 0.691, lite ? 0 : 0.048)
  box(g, m.linen, 0, 0.34, 0.411, 0.724, 0.128, 1.114, lite ? 0 : 0.047)
  if (lite) box(back, stripe, 0, 0.209, -0.598, 0.52, 0.093, 0.202)
  else {
    soft(back, stripe, 0, 0.21, -0.589, 0.54, 0.125, 0.193, 0.47)
    for (const s of [-1, 1]) {
      box(back, m.rust, s * 0.189, 0.165, -0.589, 0.041, 0.026, 0.204)
      box(back, m.blue, s * 0.189, 0.078, -0.733, 0.041, 0.176, 0.014)
      box(g, m.canvas, s * 0.364, 0.34, 0.41, 0.005, 0.008, 1.045)
      box(back, m.canvas, s * 0.362, 0.094, -0.387, 0.005, 0.008, 0.624)
    }
  }
}

function sideTable(g: CostaObject3D, lite?: CostaDetail) {
  const n = lite ? 10 : 28
  // Paired enamelled cones taper to a bronze collar.
  cyl(g, enamel, 0, 0.122, 0, 0.246, 0.244, 0.089, n)
  cyl(g, m.brass, 0, 0.246, 0, 0.095, 0.044, 0.095, n)
  cyl(g, enamel, 0, 0.336, 0, 0.086, 0.144, 0.23, n)
  cyl(g, m.walnut, 0, 0.409, 0, 0.234, 0.022, 0.248, n)
  cyl(g, pearl, 0, 0.429, 0, 0.309, 0.032, 0.309, n)
  if (lite) return
  books(g, -0.094, 0.445, -0.013, 2, -0.28)
  for (const k of [-1, 1]) {
    const cup = group(g, 'Lime cordial', 0.148, 0.445, k * 0.102)
    cyl(cup, teak, 0, 0.006, 0, 0.075, 0.012, 0.075, 20)
    lathe(
      cup,
      rum,
      0,
      0.012,
      0,
      [
        [0, 0],
        [0.035, 0],
        [0.048, 0.161],
        [0.045, 0.161],
        [0.032, 0.016],
        [0, 0.016],
      ],
      16,
    )
    cyl(cup, m.umber, 0, 0.084, 0, 0.032, 0.113, 0.041, 16)
    cyl(cup, m.olive, -0.029, 0.17, 0, 0.028, 0.009, 0.028, 16).rotation.x = pi / 2
    beam(cup, graphite, [0, 0.115, 0], [0.039, 0.233, 0.022], 0.003)
  }
}

export function chaises(root: CostaGroup, lite: CostaDetail = false) {
  const left = group(root, 'Reading lounger', -3.178, 0, 7.384)
  const right = group(root, 'Sun lounger', -1.404, 0, 7.421, -0.084)
  chaise(left, 0.827, lite)
  chaise(right, 0.438, lite)
  if (!lite) towel(right)
  sideTable(group(root, 'Lacquered side table', -2.296, 0, 7.426), lite)
}

// The brass inset is part of the bowl. Each lime rests on the dish rather
// than intersecting a hemispherical solid.
function serving(unit: CostaObject3D, lite?: CostaDetail) {
  const top = 0.9985
  const bowl = group(unit, 'Stoneware fruit bowl', -0.673, top, 0.047)
  const count = lite ? 12 : 28
  lathe(
    bowl,
    enamel,
    0,
    0,
    0,
    [
      [0, 0],
      [0.106, 0],
      [0.109, 0.022],
      [0.191, 0.049],
      [0.23, 0.107],
      [0.219, 0.116],
      [0.183, 0.067],
      [0.105, 0.047],
      [0, 0.045],
    ],
    count,
  )
  mesh(bowl, m.brass, new T.TorusGeometry(0.224, 0.005, 5, count), 0, 0.111, 0).rotation.x = pi / 2
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 3,
      r = i < 6 ? 0.116 : 0
    const x = r * Math.sin(a),
      z = r * Math.cos(a),
      y = i < 7 ? 0.104 : 0.189
    const fruit = mesh(
      bowl,
      [m.clay, m.olive, m.umber, m.umber, m.olive, m.olive, m.umber, m.umber][i],
      new T.SphereGeometry(0.052, lite ? 6 : 12, lite ? 4 : 8),
      x,
      y,
      z,
    )
    fruit.scale.y = i === 7 ? 0.772 : 0.913
    if (!lite) {
      beam(bowl, m.walnut, [x, y + 0.043, z], [x + 0.007, y + 0.06, z], 0.003, 0.003, 5)
      const leaf = mesh(bowl, m.sage, new T.SphereGeometry(1, 8, 4), x + 0.021, y + 0.055, z)
      leaf.scale.set(0.029, 0.003, 0.013)
      leaf.rotation.set(0.26, 0.78 * i, 0.43)
    }
  }
  const tray = group(unit, 'Refreshments', 0.687, top, -0.057, 0.081)
  box(tray, teak, 0, 0.011, 0, 0.572, 0.022, 0.353, lite ? 0 : 0.008)
  for (const s of [-1, 1]) {
    box(tray, ash, s * 0.28, 0.031, 0, 0.016, 0.032, 0.354)
    box(tray, ash, 0, 0.031, s * 0.17, 0.542, 0.032, 0.015)
  }
  lathe(
    tray,
    grape,
    0.149,
    0.023,
    0.007,
    [
      [0, 0],
      [0.053, 0],
      [0.064, 0.01],
      [0.064, 0.168],
      [0.056, 0.193],
      [0.027, 0.223],
      [0.027, 0.306],
      [0.033, 0.309],
      [0.033, 0.321],
      [0, 0.321],
    ],
    count,
  )
  cyl(tray, ash, 0.149, 0.359, 0.007, 0.023, 0.029, 0.026, count)
  cyl(tray, m.linen, 0.149, 0.112, 0.007, 0.065, 0.077, 0.065, count)
  if (lite) return
  for (const s of [-1, 1]) {
    const glass = group(tray, 'Tumbler', -0.094, 0.022, 0.081 * s)
    lathe(
      glass,
      rum,
      0,
      0,
      0,
      [
        [0, 0],
        [0.046, 0],
        [0.05, 0.121],
        [0.046, 0.121],
        [0.042, 0.018],
        [0, 0.018],
      ],
      20,
    )
    mesh(glass, m.brass, new T.TorusGeometry(0.049, 0.002, 5, 20), 0, 0.117, 0).rotation.x = pi / 2
    cyl(glass, enamel, 0, 0.012, 0, 0.047, 0.008, 0.047, 16)
  }
}
