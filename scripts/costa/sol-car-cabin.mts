import type {CarPalette} from "./cars-kit.mjs"
import type {Bodywork} from "./sol-cars.mjs"
type Cabin=Bodywork & {zones:number[]}
import * as T from 'three'
import { sides, seq, mix, sheet, box, cushion, pipe, mesh, cabin } from './cars-kit.mjs'

const { PI, sin, cos } = Math

function roadster(g:T.Group, m:CarPalette, { front, rear, cross, zones, lite, edge, shoulder, deck }:Cabin) {
  // The top rail wraps back towards the seats and tapers with the windshield.
  const wind = (v:number, x:number, d = 0) => {
    const [px, py, pz] = deck(front, x)
    const arch = 1 - x * x
    return [
      mix(px, 0.669 * x, v),
      mix(py, 1.249 + 0.037 * arch, v) + d,
      mix(pz, 0.112 + 0.088 * arch, v) + 0.039 * sin(PI * v),
    ]
  }
  sheet(g, m.glass, lite ? [1, 0] : [1, 0.82, 0.62, 0.42, 0.21, 0], cross, wind)
  const frame = lite ? m.gloss : m.alloy
  for (const t of [0, 1]) {
    if (lite) sheet(g, frame, [t + 0.04, t - 0.04], cross, (t, x) => wind(t, x, 0.006))
    else {
      pipe(
        g,
        frame,
        cross.map(x => wind(t, x)),
        t ? 0.025 : 0.016,
        cross.length - 1,
        8,
      )
      pipe(
        g,
        m.gloss,
        cross.map(x => wind(t, x, -0.012)),
        0.019,
        cross.length - 1,
        6,
      )
    }
  }
  for (const s of sides) {
    if (lite) sheet(g, frame, [1, 0], [0.94, 1], (v, x) => wind(v, x * s, 0.006), s < 0)
    else {
      pipe(
        g,
        m.gloss,
        seq(7).map(v => wind(v, s)),
        0.029,
        8,
        8,
      )
      pipe(
        g,
        frame,
        seq(7).map(v => wind(v, s, 0.019)),
        0.016,
        8,
        8,
      )
      mesh(g, frame, new T.SphereGeometry(0.027, 10, 6), wind(1, s))
      pipe(
        g,
        m.gloss,
        seq(7, -0.432, 0.408).map(x => wind(0.051, s * 0.46 + x, 0.014)),
        0.011,
      )
      pipe(g, m.gloss, [wind(0.012, 0.71 * s, 0.008), wind(0.053, s * 0.366, 0.013)], 0.009)
    }
    const sill = (z:number, [w, h]:number[]) => [s * mix(edge(z), 0.681, w), shoulder(z) - h, z]
    sheet(
      g,
      m.black,
      zones,
      [
        [0, 0],
        [1, 0.044],
        [1, 0.487],
      ],
      sill,
      s > 0,
    )
    if (!lite) {
      sheet(
        g,
        m.alloy,
        zones,
        [
          [0, -0.002],
          [0.124, 0.002],
        ],
        sill,
        s > 0,
      )
      sheet(
        g,
        m.leather,
        zones,
        [
          [1, 0.157],
          [1, 0.213],
        ],
        (z, [w, h]) => {
          const [x, y, q] = sill(z, [w, h])
          return [x - 0.018 * s, y, q]
        },
        s > 0,
      )
    }
  }
  for (const at of [front, rear]) {
    sheet(
      g,
      m.black,
      cross,
      [0, 0.49],
      (x, d) => {
        const [px, py, pz] = deck(at, x)
        return [px, py - d, pz]
      },
      at < 0,
    )
  }
  box(g, m.black, [0, 0.325, -0.179], [1.46, 0.11, 1.71])
  box(g, m.black, [0, 0.591, -0.812], [1.495, 0.473, 0.369])
  // Soft upper dash breaks around a recessed pair of instrument binnacles.
  box(g, m.black, [0, 0.567, 0.493], [1.439, 0.426, 0.463])
  if (lite) {
    for (const s of sides) {
      box(g, m.leather, [s * 0.363, 0.724, -0.441], [0.428, 0.588, 0.142], [-0.17, 0, 0])
      box(g, m.leather, [s * 0.363, 1.073, -0.499], [0.268, 0.149, 0.118])
      const hoop = [
        [0.217, 0.799],
        [0.217, 1.079],
        [0.287, 1.143],
        [0.457, 1.143],
        [0.521, 1.079],
        [0.521, 0.799],
      ]
      sheet(g, m.alloy, hoop, [0.703, 1], ([x, y], t) => [s * mix(0.369, x, t), mix(0.955, y, t), -0.686], s > 0)
      sheet(g, m.alloy, hoop, [0.703, 1], ([x, y], t) => [s * mix(0.369, x, t), mix(0.955, y, t), -0.686], s < 0)
      box(g, m.smoke, [s * 0.363, 0.882, -0.709], [0.399, 0.171, 0.13])
      sheet(
        g,
        m.paint,
        [
          [-1.751, 0.02, 0.058],
          [-1.218, 0.135, 0.197],
          [-0.779, 0.184, 0.235],
        ],
        [0, 0.87, 1.57, 2.271, PI],
        ([z, h, r], t) => [s * (0.373 - r * cos(t)), shoulder(z) - 0.049 + h * sin(t), z],
        s < 0,
      )
    }
    return
  }
  const cockpit = new T.Group()
  g.add(cockpit)
  cockpit.scale.set(0.906, 0.924, 0.689)
  cockpit.position.set(0, -0.019, -0.269)
  cabin(cockpit, m, false, 0.909, true)
  const dash = (x:number, [z, h]:number[]) => [
    x * 0.703,
    h + 0.041 * Math.exp(-(((x - 0.509) / 0.281) ** 2)) - 0.021 * x * x,
    z - 0.021 * x * x,
  ]
  const cloth = [
    [0.231, 0.747],
    [0.235, 0.788],
    [0.263, 0.821],
    [0.312, 0.829],
    [0.503, 0.84],
    [0.631, 0.829],
    [0.653, 0.777],
  ]
  sheet(g, m.black, seq(30, -1, 1), cloth, dash, true)
  pipe(
    g,
    m.leather,
    seq(18, -0.965, 0.965).map(x => dash(x, [0.233, 0.794])),
    0.003,
    18,
    5,
  )
  for (const s of sides) {
    sheet(
      g,
      m.black,
      cloth,
      [0, 1],
      (row, t) => {
        const [x, y, z] = dash(s, row)
        return [x, mix(0.729, y, t), z]
      },
      s < 0,
    )
    for (const off of [0.437, 0.547, 0.657]) {
      const x = -s * off
      box(g, m.gloss, [x, 0.736, 0.187], [0.081, 0.052, 0.031])
      for (const y of [0.721, 0.735, 0.749]) box(g, m.smoke, [x, y, 0.17], [0.071, 0.004, 0.016])
      box(g, m.alloy, [x, 0.735, 0.161], [0.011, 0.013, 0.009])
    }
    pipe(
      g,
      m.black,
      seq(5).map(t => [s * 0.693, 0.671 - 0.163 * t, -0.64 + 0.583 * t]),
      0.014,
    )
  }
  // Roll hoops and body-colour flying buttresses, each flowing back to the deck.
  for (const s of sides) {
    const loop = [
      [0.213, 0.758],
      [0.21, 0.944],
      ...seq(10, 0, PI).map(t => [0.366 - 0.156 * cos(t), 0.992 + 0.151 * sin(t)]),
      [0.529, 0.934],
      [0.53, 0.762],
    ]
    pipe(
      g,
      m.alloy,
      loop.map(([x, y]) => [s * x, y, -0.689]),
      0.032,
      19,
      9,
    )
    pipe(
      g,
      m.black,
      loop.map(([x, y]) => [s * x, y, -0.72]),
      0.032,
      19,
      8,
    )
    const taper = [
      [-1.823, 0.018, 0.034],
      [-1.702, 0.041, 0.107],
      [-1.492, 0.075, 0.163],
      [-1.207, 0.128, 0.206],
      [-0.951, 0.178, 0.231],
      [-0.827, 0.196, 0.238],
      [-0.778, 0.186, 0.236],
      [-0.753, 0.135, 0.211],
    ]
    const arch = seq(16, 0, PI)
    const hood = ([z, h, r]:number[], t:number) => [s * (0.373 - r * cos(t)), shoulder(z) - 0.048 + h * sin(t) ** 0.79, z]
    sheet(g, m.paint, taper, arch, hood, s < 0)
    sheet(
      g,
      m.black,
      arch,
      [0, 1],
      (a, t) => {
        const [x, y, z] = hood(taper[taper.length-1], a)
        return [x, mix(0.777, y, t), z + 0.003]
      },
      s < 0,
    )
    box(g, m.black, [s * 0.373, 0.835, -0.718], [0.417, 0.137, 0.117])
    box(g, m.alloy, [s * 0.588, 0.782, -0.805], [0.113, 0.028, 0.089])
    if (s < 0)
      for (const x of [0.249, 0.327]) {
        mesh(g, m.alloy, new T.TorusGeometry(0.028, 0.003, 5, 16), [-x, 0.719, 0.169])
        mesh(g, m.gloss, new T.CylinderGeometry(0.027, 0.027, 0.015, 16), [-x, 0.719, 0.173], [PI / 2, 0, 0])
        for (const y of [0.705, 0.719, 0.733]) box(g, m.smoke, [-x, y, 0.164], [0.04, 0.003, 0.004])
      }
    cushion(g, m.leather, [s * 0.627, 0.606, -0.207], [0.048, 0.033, 0.265], 0, 10)
  }
  // Centre console selector and metallic knurled climate dials.
  for (const x of [-0.077, 0, 0.077]) {
    mesh(g, m.alloy, new T.CylinderGeometry(0.019, 0.019, 0.031, 12), [x, 0.661, 0.018], [PI / 2, 0, 0])
    mesh(g, m.gloss, new T.CylinderGeometry(0.016, 0.016, 0.012, 12), [x, 0.661, 0.001], [PI / 2, 0, 0])
    box(g, m.led, [x, 0.672, -0.006], [0.002, 0.006, 0.003])
  }
  for (const s of sides) {
    mesh(g, m.black, new T.CylinderGeometry(0.036, 0.03, 0.028, 16), [s * 0.057, 0.689, -0.265])
    mesh(g, m.alloy, new T.TorusGeometry(0.036, 0.002, 5, 16), [s * 0.057, 0.704, -0.265], [PI / 2, 0, 0])
  }
  // Slim frameless rear-view mirror with overhead support.
  pipe(g, m.black, [wind(1, 0), [0, 1.201, 0.146]], 0.012, 2, 6)
  box(g, m.gloss, [0, 1.185, 0.139], [0.207, 0.056, 0.028])
  box(g, m.alloy, [0, 1.185, 0.124], [0.192, 0.044, 0.006])
}

function estateCabin(g:T.Group, m:CarPalette, { lite, front, rear, deck, cross, edge, shoulder, zones }:Cabin) {
  // Stations define the shallow roof bow separately from the swept D pillar.
  const rows = [
    [rear, 0],
    [-2.212, 0.139],
    [-2.137, 0.321],
    [-2.013, 0.421],
    [-1.924, 0.447],
    [-1.837, 0.455],
    [-1.352, 0.466],
    [-1.292, 0.468],
    [-0.311, 0.485],
    [-0.221, 0.486],
    [0.095, 0.483],
    [0.292, 0.462],
    [0.392, 0.428],
    [0.663, 0.298],
    [0.903, 0.143],
    [1.008, 0.076],
    [front, 0],
  ]
  const at = ([z, h]:number[], x:number, d = 0) => {
    const p =
      z === rear || z === front
        ? deck(z, x)
        : [
            x * (edge(z) - h * 0.319),
            shoulder(z) + h + (0.031 + 0.042 * h) * (1 - x * x),
            z + (1 - x * x) * Math.min(0.102, Math.max(-0.091, z * 0.169)),
          ]
    p[1] += d
    return p
  }
  const roof = (i:number, j:number, material:T.Material) => {
    const rowsHere = rows.slice(i, j + 1)
    sheet(g, material, rowsHere, cross, at)
    if (!lite && material !== m.glass) sheet(g, m.black, rowsHere, cross, at, true)
  }
  roof(0, 3, m.glass)
  roof(3, 5, m.paint)
  roof(5, 11, m.gloss)
  roof(11, 12, m.paint)
  roof(12, 16, m.glass)
  const panel = (s:number, [z, h]:number[], t:number, d = 0) => [s * (edge(z) - t * h * 0.319 + d), shoulder(z) + h * t, z]
  for (const s of sides) {
    const band = (mat:T.Material, i:number, j:number, t:number[]) => {
      const rowsHere = rows.slice(i, j + 1)
      sheet(g, mat, rowsHere, t, (u, v) => panel(s, u, v), s > 0)
      if (!lite && mat !== m.glass) sheet(g, m.black, rowsHere, t, (u, v) => panel(s, u, v), s < 0)
    }
    band(m.paint, 0, 4, [0, 1])
    band(m.paint, 15, 16, [0, 1])
    if (lite) band(m.gloss, 4, 15, [0, 1])
    else {
      band(m.gloss, 4, 15, [0, 0.068])
      band(m.paint, 4, 15, [0.911, 1])
      for (const [a, b, mat] of [
        [4, 5, m.gloss],
        [5, 6, m.glass],
        [6, 7, m.gloss],
        [7, 8, m.glass],
        [8, 9, m.gloss],
        [9, 15, m.glass],
      ] as const)
        band(mat, a, b, [0.068, 0.911])
      for (const level of [0.024, 0.904])
        sheet(g, m.alloy, rows.slice(4, 16), [level, level + 0.031], (u, v) => panel(s, u, v, 0.003), s > 0)
      sheet(g, m.black, zones, [0, 1], (z, t) => [s * mix(edge(z), 0.772, t), shoulder(z) - 0.109 * t, z], s > 0)
      for (const [i, j] of [
        [0, 3],
        [12, 16],
      ])
        sheet(g, m.gloss, rows.slice(i, j + 1), [0.912, 1], (u, v) => at(u, v * s, 0.004), s < 0)
      sheet(g, m.paint, rows.slice(3, 13), [0.739, 0.851, 1], (u, v) => at(u, v * s, 0.004), s < 0)
      // Two extruded rails with end caps and independent elastomer mounts.
      const rail = rows.slice(4, 12).map((row, i) => at(row, s * 0.831, i === 0 || i === 7 ? 0.025 : 0.062))
      pipe(g, m.alloy, rail, 0.022, 19, 8)
      for (const i of [0, 3, 7]) {
        const [x, y, z] = rail[i]
        box(g, m.gloss, [x, y - 0.023, z], [0.052, 0.059, 0.165])
      }
      pipe(
        g,
        m.gloss,
        seq(9, -0.411, 0.387).map(x => at(rows[15], x + 0.461 * s, 0.011)),
        0.01,
      )
      pipe(g, m.gloss, [at(rows[16], 0.7 * s, 0.013), at(rows[15], 0.398 * s, 0.017)], 0.008)
    }
  }
  if (lite) {
    for (const s of sides) {
      const rail = rows.slice(4, 12)
      const foot = (row:number[], t:number) => at(row, s * 0.831, t)
      sheet(g, m.alloy, rail, [0.027, 0.066], (row, t) => foot(row, t), s > 0)
      sheet(g, m.alloy, rail, [0.027, 0.066], (row, t) => foot(row, t), s < 0)
      for (const row of [rail[0], rail[3], rail[rail.length-1]]) box(g, m.gloss, foot(row, 0.021), [0.047, 0.075, 0.116])
    }
    box(g, m.paint, [0, 1.472, -2.1], [1.332, 0.046, 0.277])
    return
  }
  // Shark-fin antenna sits entirely inside the painted rear header.
  sheet(
    g,
    m.paint,
    [
      [-1.969, 0.006, 0.018],
      [-1.947, 0.061, 0.023],
      [-1.905, 0.049, 0.031],
      [-1.819, 0.015, 0.026],
      [-1.781, 0.005, 0.018],
    ],
    seq(8, 0, PI),
    ([z, h, r], a) => [-r * cos(a), 1.496 + h * sin(a), z],
  )
  for (const [i, dir] of [
    [0, 1],
    [3, -1],
    [12, 1],
    [16, -1],
  ]) {
    sheet(
      g,
      m.gloss,
      [0, 0.224],
      cross,
      (t, x) => {
        const a = at(rows[i], x, 0.004),
          b = at(rows[i + dir], x, 0.004)
        return a.map((v, k) => mix(v, b[k], t))
      },
      dir < 0,
    )
  }
  const salon = new T.Group()
  salon.position.y = 0.026
  g.add(salon)
  cabin(salon, m, false, 0.931)
  box(g, m.black, [0, 0.801, -2.108], [1.461, 0.347, 0.236])
  pipe(
    g,
    m.gloss,
    seq(10, -0.636, 0.315).map(x => at(rows[1], x, 0.016)),
    0.013,
  )
  pipe(g, m.black, [at(rows[0], 0, 0.021), at(rows[1], -0.126, 0.026)], 0.017)
  const lip = (u:number, t:number) => [u * 0.693, 1.482 - 0.038 * u * u + 0.019 * t, -1.959 - 0.287 * t + 0.052 * u * u]
  sheet(g, m.paint, cross, [0, 0.38, 1], lip)
  sheet(
    g,
    m.black,
    cross,
    [0, 0.38, 1],
    (u, t) => {
      const [x, y, z] = lip(u, t)
      return [x, y - 0.036, z]
    },
    true,
  )
  for (const t of [0, 1])
    sheet(
      g,
      m.paint,
      cross,
      [0, 0.036],
      (u, d) => {
        const [x, y, z] = lip(u, t)
        return [x, y - d, z]
      },
      t === 0,
    )
  for (const s of sides)
    sheet(
      g,
      m.paint,
      [0, 0.38, 1],
      [0, 0.036],
      (t, d) => {
        const [x, y, z] = lip(s, t)
        return [x, y - d, z]
      },
      s > 0,
    )
  box(g, m.tail, [0, 1.479, -2.247], [0.467, 0.014, 0.012])
  for (const s of sides) {
    const hinge = rows.slice(0, 4).map(row => at(row, s * 0.928, 0.008))
    pipe(g, m.smoke, hinge, 0.005, 8)
  }
}

export function cabinAndGlass(g:T.Group, m:CarPalette, p:Bodywork, zones:number[]) {
  if (p.estate) estateCabin(g, m, { ...p, zones })
  else roadster(g, m, { ...p, zones })
}
