// Costa vehicles. Dimensions and stations in metres. Front is +Z, driver's left is +X.
export type CarPalette = ReturnType<typeof palette>
import * as T from 'three'

const { sin, cos, PI } = Math
const sides = [-1, 1]
const seq = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const sat = (x: number) => Math.max(0, Math.min(1, x))
const ease = (x: number) => sat(x) ** 2 * (3 - 2 * sat(x))
const mirror = (xs: number[]) => [
  ...xs
    .slice(1)
    .reverse()
    .map((x) => -x),
  ...xs,
]
const V = (p: number[]) => new T.Vector3(...p)

function finish(
  name: string,
  color: T.ColorRepresentation,
  roughness: number,
  metalness = 0,
  surface?: string | null,
  options?: T.MeshStandardMaterialParameters,
) {
  const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...options })
  if (surface) m.userData.surface = surface
  return m
}

function palette(tall: boolean) {
  return {
    paint: finish(tall ? 'Burnished saffron' : 'Deep pacific', tall ? 0xd56728 : 0x117b87, 0.23, 0.42),
    gloss: finish('Obsidian lacquer', 0x111a21, 0.19, 0.32),
    black: finish('Graphite polymer', 0x212427, 0.78, 0, 'rubber'),
    alloy: finish('Machined aluminium', 0xcad3db, 0.24, 0.61),
    smoke: finish('Titanium graphite', 0x4b535b, 0.34, 0.51),
    leather: finish(tall ? 'Almond hide' : 'Saddle hide', tall ? 0xe1c8a1 : 0xb5774e, 0.54, 0, 'leather'),
    glass: finish('Solar control glass', 0x1c3542, 0.14, 0.12, null, {
      transparent: true,
      opacity: 0.591,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    red: finish('Ruby lens', 0x970d19, 0.19, 0.17),
    tail: finish('Ruby light guide', 0xff322c, 0.21, 0.17, null, { emissive: 0xf61008 }),
    led: finish('Ice light guide', 0xc5eeff, 0.19, 0.12, null, { emissive: 0xb1e6ff }),
    wood: finish('Walnut dash', 0x98654e, 0.42, 0, 'walnut'),
  }
}

function mesh(group: T.Object3D, m: T.Material, geometry: T.BufferGeometry, p = [0, 0, 0], rot = [0, 0, 0]) {
  const obj = new T.Mesh(geometry, m)
  obj.position.fromArray(p)
  obj.rotation.set(rot[0], rot[1], rot[2])
  group.add(obj)
  return obj
}

// Indexed rows keep reflections continuous across a panel, but break them at shut lines.
function sheet<U, V>(
  g: T.Object3D,
  m: T.Material,
  us: U[],
  vs: V[],
  at: (u: U, v: V) => number[],
  reverse = false,
) {
  const geo = new T.BufferGeometry(),
    xyz: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const n = us.length,
    grid: number[] = []
  const tri = (a: number, b: number, c: number) => {
    if (a !== b && b !== c && c !== a) indices.push(a, b, c)
  }
  for (const [j, v] of vs.entries())
    for (const [i, u] of us.entries()) {
      const p = at(u, v)
      // A roof chart collapses to one vertex at the base of each A/D pillar.
      const k = j * n + i
      const previous = grid[k - n]
      if (j && p.every((x, axis) => x === xyz[3 * previous + axis])) grid.push(previous)
      else if (i && p.every((x, axis) => x === xyz[3 * grid[k - 1] + axis])) grid.push(grid[k - 1])
      else {
        grid.push(xyz.length / 3)
        xyz.push(...p)
        uv.push(i / (n - 1), j / (vs.length - 1))
      }
      if (i && j) {
        const [a, b, c, d] = [grid[k - n - 1], grid[k - n], grid[k - 1], grid[k]]
        if (reverse) {
          tri(a, c, b)
          tri(b, c, d)
        } else {
          tri(a, b, c)
          tri(b, d, c)
        }
      }
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g, m, geo)
}

function box(g: T.Group, m: T.Material, p: number[], size: number[], rot?: number[]) {
  return mesh(g, m, new T.BoxGeometry(...size), p, rot)
}

function pod(g: T.Group, m: T.Material, p: number[], size: number[], rot?: number[], n = 12) {
  return mesh(g, m, new T.SphereGeometry(1, n, 8).scale(size[0], size[1], size[2]), p, rot)
}

// Soft, flat-faced cushions with inset headrest posts.
function cushion(g: T.Group, m: T.Material, center: number[], size: number[], angle = 0, n = 16) {
  const round = (x: number) => Math.sign(x) * Math.abs(x) ** 0.52
  const piece = sheet(
    g,
    m,
    seq(n, 0, PI * 2),
    seq(8, -PI / 2, PI / 2),
    (u, v) =>
      Math.abs(v) === PI / 2
        ? [0, Math.sign(v) * size[1], 0]
        : [size[0] * round(cos(v) * cos(u)), size[1] * round(sin(v)), size[2] * round(cos(v) * sin(u))],
    true,
  )
  piece.position.fromArray(center)
  piece.rotation.x = angle
}

function pipe(
  g: T.Group,
  m: T.Material,
  path: number[][],
  radius: number,
  steps = path.length - 1,
  facets = 5,
) {
  const curve = new T.CatmullRomCurve3(path.map(V))
  return mesh(g, m, new T.TubeGeometry(curve, steps, radius, facets))
}

function wheel(group: T.Group, m: CarPalette, tall: boolean, s: number, radius: number, utility = false) {
  const hoop = (finish: T.Material, profile: number[][], steps = 32) =>
    sheet(group, finish, seq(steps, 0, 2 * PI), profile, (a, [x, r]) => [x * s, r * cos(a), r * sin(a)], s < 0)
  const rim = utility ? 0.21 : tall ? 0.229 : 0.242
  // Shoulder rolls into the sidewall, with two recessed water channels and a bead.
  hoop(m.black, [
    [-0.1, 0.07],
    [-0.105, rim],
    [-0.119, radius - 0.046],
    [-0.109, radius - 0.01],
    [-0.088, radius],
    [-0.04, radius],
    [-0.036, radius - 0.009],
    [-0.03, radius - 0.009],
    [-0.028, radius],
    [0.028, radius],
    [0.03, radius - 0.009],
    [0.036, radius - 0.009],
    [0.04, radius],
    [0.088, radius],
    [0.109, radius - 0.01],
    [0.12, radius - 0.046],
    [0.116, rim + 0.016],
    [0.12, rim + 0.01],
    [0.114, rim],
  ])
  hoop(m.alloy, [
    [0.11, rim],
    [0.119, rim],
    [0.122, rim - 0.01],
    [0.11, rim - 0.016],
  ])
  if (utility) {
    // Stamped wheel with ten scalloped ventilation slots and a six-lug centre.
    hoop(m.black, [
      [0.108, rim - 0.014],
      [0.082, 0.182],
      [0.085, 0.11],
    ])
    hoop(m.alloy, [
      [0.091, 0.183],
      [0.098, 0.169],
      [0.104, 0.156],
    ])
    hoop(m.alloy, [
      [0.111, 0.116],
      [0.121, 0.104],
      [0.125, 0.077],
      [0.115, 0.062],
    ])
    hoop(
      m.black,
      [
        [0.115, 0.064],
        [0.128, 0.061],
        [0.133, 0.045],
        [0.133, 0.003],
      ],
      18,
    )
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5
      sheet(
        group,
        m.alloy,
        seq(4, -0.17, 0.17),
        [
          [0.104, 0.156, 1.23],
          [0.109, 0.141, 1],
          [0.111, 0.116, 0.914],
        ],
        (da, [x, r, spread]) => [x * s, r * cos(a + da * spread), r * sin(a + da * spread)],
        s < 0,
      )
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      mesh(
        group,
        m.black,
        new T.CylinderGeometry(0.011, 0.011, 0.014, 6),
        [0.126 * s, 0.085 * cos(a), 0.085 * sin(a)],
        [0, 0, PI / 2],
      )
    }
    return
  }
  hoop(m.smoke, [
    [0.106, rim - 0.014],
    [0.065, rim - 0.015],
    [0.063, 0.178],
  ])
  hoop(m.alloy, [
    [0.064, 0.182],
    [0.066, 0.175],
    [0.066, 0.092],
  ])
  hoop(
    m.smoke,
    [
      [0.066, 0.093],
      [0.08, 0.08],
      [0.107, 0.064],
      [0.118, 0.061],
      [0.118, 0.027],
    ],
    18,
  )
  hoop(
    m.alloy,
    [
      [0.118, 0.029],
      [0.124, 0.026],
      [0.124, 0.001],
    ],
    12,
  )
  // A bent spoke with a diamond-cut leading edge. The outer section twists into the barrel.
  const count = tall ? 6 : 5
  for (let i = 0; i < count; i++) {
    const a = (2 * PI * i) / count
    const spoke = (angle: number, width: number, lift: number) => {
      const section = [
        [0.05, 0.113, 0],
        [0.14, 0.098, 0.052],
        [rim - 0.012, 0.115, angle],
      ]
      const at = (f: number, [r, x, twist]: number[]) => {
        const t = a + twist
        return [(x + lift) * s, r * cos(t) - width * f * sin(t), r * sin(t) + width * f * cos(t)]
      }
      sheet(group, m.smoke, [-1, 1], section, at, s > 0)
      sheet(
        group,
        m.alloy,
        [-1, -0.48],
        section,
        (...p) => {
          const [x, y, z] = at(...p)
          return [x + 0.0018 * s, y, z]
        },
        s > 0,
      )
      for (const k of sides)
        sheet(
          group,
          m.smoke,
          [0, 0.019],
          section,
          (v, row) => {
            const [x, y, z] = at(k, row)
            return [x - v * s, y, z]
          },
          k * s > 0,
        )
    }
    spoke(tall ? 0.16 : 0.215, tall ? 0.034 : 0.018, 0)
    if (!tall) spoke(-0.087, 0.012, -0.002)
    const t = a + PI / count
    mesh(
      group,
      m.alloy,
      new T.CylinderGeometry(0.007, 0.007, 0.012, 6),
      [0.118 * s, 0.044 * cos(t), 0.044 * sin(t)],
      [0, 0, PI / 2],
    )
  }

  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8
    box(group, m.smoke, [0.067 * s, 0.155 * cos(a), 0.155 * sin(a)], [0.002, 0.025, 0.004], [a + 0.24, 0, 0])
  }
}

// Inset seat pads sit between separate bolsters, with exposed headrest posts.
function cabin(g: T.Group, m: CarPalette, tall: boolean, top: number, cabOnly = false) {
  const lift = tall ? 0.116 : 0
  const p = (x: number, y: number, z: number) => [x, y + lift, z]
  if (!cabOnly) {
    box(g, m.black, p(0, 0.292, -0.17), [1.52, 0.12, 2.65])
    box(g, m.black, p(0, 0.583, -1.515), [1.39, 0.526, 0.376])
    box(g, m.black, [0, top - 0.055, -1.662], [1.592, 0.104, 0.716])
    box(g, m.black, [0, top - 0.159, -1.942], [1.611, 0.245, 0.198])
  }
  for (const s of sides) {
    box(g, m.black, p(s * 0.786, 0.575, -0.245), [0.087, 0.663, 2.52])
    box(g, m.black, [s * 0.785, top - 0.083, -0.235], [0.082, 0.125, 2.61])
    for (const z of [-0.733, 0.188]) {
      box(g, m.gloss, p(s * 0.708, 0.779, z), [0.048, 0.06, 0.191])
      box(g, m.alloy, p(s * 0.687, 0.791, z), [0.017, 0.024, 0.154])
    }
    box(g, m.leather, p(s * 0.728, 0.739, -0.265), [0.066, 0.081, 2.082])
    box(g, m.wood, p(s * 0.724, 0.832, -0.265), [0.039, 0.057, 2.069])
    for (const z of cabOnly ? [-0.048] : [-1.033, -0.048]) {
      const x = s * 0.397,
        back = z < -0.5
      box(g, m.black, p(x, 0.424, z), [0.527, 0.178, 0.474])
      cushion(g, m.leather, p(x, 0.525, z), [0.272, 0.078, 0.293], -0.041, 12)
      const backHeight = back ? 0.723 : 0.751
      const post = back ? 0.988 : 1.038
      cushion(g, m.leather, p(x, backHeight, z - 0.241), [0.219, 0.273, 0.077], -0.211)
      cushion(g, m.black, p(x, backHeight, z - 0.285), [0.223, 0.263, 0.046], -0.211, 12)
      for (const k of sides) {
        pod(
          g,
          m.leather,
          p(x + k * 0.208, backHeight, z - 0.163),
          [0.06, 0.262, 0.091],
          [-0.242, 0, k * 0.069],
          10,
        )
        box(g, m.alloy, p(x + k * 0.081, post, z - 0.292), [0.014, 0.091, 0.014])
        pipe(
          g,
          m.wood,
          [
            p(x + k * 0.149, 0.607, z - 0.127),
            p(x + k * 0.143, 0.751, z - 0.158),
            p(x + k * 0.152, 0.93, z - 0.194),
          ],
          0.0041,
          5,
        )
      }
      cushion(g, m.leather, p(x, post + 0.102, z - 0.282), [0.135, back ? 0.068 : 0.084, 0.076], -0.14, 12)
      if (!back) {
        for (const y of [0.683, 0.738, 0.793, 0.848, 0.903])
          box(g, m.wood, p(x, y, z - 0.161 - 0.217 * (y - 0.75)), [0.266, 0.004, 0.004], [-0.211, 0, 0])
        box(g, m.red, p(x - s * 0.264, 0.621, z - 0.072), [0.037, 0.039, 0.061])
      }
    }
  }
  box(g, m.black, p(0, 0.568, 0.028), [0.228, 0.373, 1.21])
  cushion(g, m.leather, p(0, 0.794, -0.175), [0.119, 0.044, 0.203], 0, 12)
  box(g, m.gloss, p(0, 0.76, 0.239), [0.179, 0.048, 0.321], [-0.057, 0, 0])
  box(g, m.alloy, p(0, 0.812, 0.216), [0.072, 0.045, 0.083])
  box(g, m.black, p(0, 0.73, 0.766), [1.497, 0.318, 0.497])
  box(g, m.black, p(0.394, 0.884, 0.598), [0.319, 0.123, 0.199])
  box(g, m.gloss, p(0.394, 0.889, 0.499), [0.292, 0.093, 0.023])
  for (const x of [0.325, 0.458]) {
    mesh(g, m.smoke, new T.TorusGeometry(0.034, 0.003, 4, 18), p(x, 0.888, 0.486))
    box(g, m.tail, p(x - 0.007, 0.892, 0.482), [0.021, 0.002, 0.003], [0, 0, -0.714])
  }
  box(g, m.wood, p(0, 0.797, 0.514), [1.48, 0.074, 0.03])
  box(g, m.alloy, p(0, 0.831, 0.492), [1.47, 0.009, 0.017])
  box(g, m.gloss, p(0, 0.887, 0.454), [0.331, 0.207, 0.032], [-0.199, 0, 0])
  for (let i = 0; i < 4; i++) {
    box(g, m.smoke, p(-0.115 + 0.077 * i, 0.917, 0.429), [0.053, 0.054, 0.006], [-0.199, 0, 0])
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.115 + i * 0.074
    box(g, m.smoke, p(x, 0.851, 0.427), [0.062, 0.006, 0.024])
    box(g, m.alloy, p(x - 0.009, 0.852, 0.415), [0.031, 0.004, 0.004])
  }
  const steering = new T.Group()
  steering.position.fromArray(p(0.393, 0.878, 0.324))
  steering.rotation.x = 0.34
  g.add(steering)
  mesh(steering, m.black, new T.TorusGeometry(0.167, 0.019, 8, 28))
  box(steering, m.black, [0, 0, 0.005], [0.31, 0.039, 0.031])
  box(steering, m.smoke, [0, -0.099, 0.001], [0.039, 0.133, 0.032])
  pod(steering, m.black, [0, 0, 0.002], [0.076, 0.067, 0.053])
  if (cabOnly) return
  box(g, m.black, [0, top + 0.278, 0.565], [0.223, 0.072, 0.032])
  box(g, m.alloy, [0, top + 0.278, 0.545], [0.207, 0.055, 0.008])
  pipe(
    g,
    m.black,
    [
      [0, top + 0.289, 0.571],
      [0, top + 0.315, 0.556],
      [0, top + 0.365, 0.338],
    ],
    0.011,
    5,
  )
}

export {
  sides,
  seq,
  mix,
  sat,
  ease,
  mirror,
  finish,
  palette,
  mesh,
  sheet,
  box,
  pod,
  cushion,
  pipe,
  wheel,
  cabin,
}
