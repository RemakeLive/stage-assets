// Costa vehicles. Dimensions and stations in metres. Front is +Z, driver's left is +X.
import * as T from 'three'

const { sin, cos, PI } = Math
const sides = [-1, 1]
const seq = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)
const mix = (a, b, t) => a + (b - a) * t
const sat = x => Math.max(0, Math.min(1, x))
const ease = x => sat(x) ** 2 * (3 - 2 * sat(x))
const mirror = xs => [...xs.slice(1).reverse().map(x => -x), ...xs]
const V = p => new T.Vector3(...p)

function finish(name, color, roughness, metalness = 0, surface, options) {
  const m = new T.MeshStandardMaterial({ name, color, roughness, metalness, ...options })
  if (surface) m.userData.surface = surface
  return m
}

function palette(tall) {
  return {
    paint: finish(tall ? 'Burnished saffron' : 'Deep pacific', tall ? 0xd56728 : 0x117b87, .23, .42),
    gloss: finish('Obsidian lacquer', 0x111a21, .19, .32),
    black: finish('Graphite polymer', 0x212427, .78, 0, 'rubber'),
    alloy: finish('Machined aluminium', 0xcad3db, .24, .61),
    smoke: finish('Titanium graphite', 0x4b535b, .34, .51),
    leather: finish(tall ? 'Almond hide' : 'Saddle hide', tall ? 0xe1c8a1 : 0xb5774e, .54, 0, 'leather'),
    glass: finish('Solar control glass', 0x1c3542, .14, .12, null, {
      transparent: true, opacity: .591, side: T.DoubleSide, depthWrite: false,
    }),
    red: finish('Ruby lens', 0x970d19, .19, .17),
    tail: finish('Ruby light guide', 0xff322c, .21, .17, null, { emissive: 0xf61008 }),
    led: finish('Ice light guide', 0xc5eeff, .19, .12, null, { emissive: 0xb1e6ff }),
    wood: finish('Walnut dash', 0x98654e, .42, 0, 'walnut'),
  }
}

function mesh(group, m, geometry, p = [0, 0, 0], rot = [0, 0, 0]) {
  const obj = new T.Mesh(geometry, m)
  obj.position.set(...p)
  obj.rotation.set(...rot)
  group.add(obj)
  return obj
}

// Indexed rows keep reflections continuous across a panel, but break them at shut lines.
function sheet(g, m, us, vs, at, reverse = false) {
  const geo = new T.BufferGeometry(), xyz = [], uv = [], indices = []
  const n = us.length, grid = []
  const tri = (a, b, c) => {
    if (a !== b && b !== c && c !== a) indices.push(a, b, c)
  }
  for (const [j, v] of vs.entries()) for (const [i, u] of us.entries()) {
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
      if (reverse) { tri(a, c, b); tri(b, c, d) }
      else { tri(a, b, c); tri(b, d, c) }
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(g, m, geo)
}

function box(g, m, p, size, rot) {
  return mesh(g, m, new T.BoxGeometry(...size), p, rot)
}

function pod(g, m, p, size, rot, n = 12) {
  return mesh(g, m, new T.SphereGeometry(1, n, 8).scale(...size), p, rot)
}

// Soft, flat-faced cushions with inset headrest posts.
function cushion(g, m, center, size, angle = 0, n = 16) {
  const round = x => Math.sign(x) * Math.abs(x) ** .52
  const piece = sheet(g, m, seq(n, 0, PI * 2), seq(8, -PI / 2, PI / 2), (u, v) => Math.abs(v) === PI / 2 ? [0, Math.sign(v) * size[1], 0] : [
    size[0] * round(cos(v) * cos(u)), size[1] * round(sin(v)), size[2] * round(cos(v) * sin(u)),
  ], true)
  piece.position.set(...center)
  piece.rotation.x = angle
}

function pipe(g, m, path, radius, steps = path.length - 1, facets = 5) {
  const curve = new T.CatmullRomCurve3(path.map(V))
  return mesh(g, m, new T.TubeGeometry(curve, steps, radius, facets))
}

function wheel(group, m, tall, s, radius, utility = false) {
  const hoop = (finish, profile, steps = 32) =>
    sheet(group, finish, seq(steps, 0, 2 * PI), profile, (a, [x, r]) =>
      [x * s, r * cos(a), r * sin(a)], s < 0)
  const rim = utility ? .21 : tall ? .229 : .242
  // Shoulder rolls into the sidewall, with two recessed water channels and a bead.
  hoop(m.black, [
    [-.1, .07], [-.105, rim], [-.119, radius - .046], [-.109, radius - .01], [-.088, radius],
    [-.04, radius], [-.036, radius - .009], [-.03, radius - .009], [-.028, radius],
    [.028, radius], [.03, radius - .009], [.036, radius - .009], [.04, radius],
    [.088, radius], [.109, radius - .01], [.12, radius - .046],
    [.116, rim + .016], [.12, rim + .01], [.114, rim],
  ])
  hoop(m.alloy, [[.11, rim], [.119, rim], [.122, rim - .01], [.11, rim - .016]])
  if (utility) {
    // Stamped wheel with ten scalloped ventilation slots and a six-lug centre.
    hoop(m.black, [[.108, rim - .014], [.082, .182], [.085, .11]])
    hoop(m.alloy, [[.091, .183], [.098, .169], [.104, .156]])
    hoop(m.alloy, [[.111, .116], [.121, .104], [.125, .077], [.115, .062]])
    hoop(m.black, [[.115, .064], [.128, .061], [.133, .045], [.133, .003]], 18)
    for (let i = 0; i < 10; i++) {
      const a = i * PI / 5
      sheet(group, m.alloy, seq(4, -.17, .17), [[.104, .156, 1.23], [.109, .141, 1], [.111, .116, .914]],
        (da, [x, r, spread]) => [x * s, r * cos(a + da * spread), r * sin(a + da * spread)], s < 0)
    }
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3
      mesh(group, m.black, new T.CylinderGeometry(.011, .011, .014, 6), [.126 * s, .085 * cos(a), .085 * sin(a)], [0, 0, PI / 2])
    }
    return
  }
  hoop(m.smoke, [[.106, rim - .014], [.065, rim - .015], [.063, .178]])
  hoop(m.alloy, [[.064, .182], [.066, .175], [.066, .092]])
  hoop(m.smoke, [[.066, .093], [.08, .08], [.107, .064], [.118, .061], [.118, .027]], 18)
  hoop(m.alloy, [[.118, .029], [.124, .026], [.124, .001]], 12)
  // A bent spoke with a diamond-cut leading edge. The outer section twists into the barrel.
  const count = tall ? 6 : 5
  for (let i = 0; i < count; i++) {
    const a = 2 * PI * i / count
    const spoke = (angle, width, lift) => {
      const section = [[.05, .113, 0], [.14, .098, .052], [rim - .012, .115, angle]]
      const at = (f, [r, x, twist]) => {
        const t = a + twist
        return [(x + lift) * s, r * cos(t) - width * f * sin(t), r * sin(t) + width * f * cos(t)]
      }
      sheet(group, m.smoke, [-1, 1], section, at, s > 0)
      sheet(group, m.alloy, [-1, -.48], section, (...p) => {
        const [x, y, z] = at(...p)
        return [x + .0018 * s, y, z]
      }, s > 0)
      for (const k of sides) sheet(group, m.smoke, [0, .019], section, (v, row) => {
        const [x, y, z] = at(k, row)
        return [x - v * s, y, z]
      }, k * s > 0)
    }
    spoke(tall ? .16 : .215, tall ? .034 : .018, 0)
    if (!tall) spoke(-.087, .012, -.002)
    const t = a + PI / count
    mesh(group, m.alloy, new T.CylinderGeometry(.007, .007, .012, 6), [.118 * s, .044 * cos(t), .044 * sin(t)], [0, 0, PI / 2])
  }

  for (let i = 0; i < 16; i++) {
    const a = PI * i / 8
    box(group, m.smoke, [.067 * s, .155 * cos(a), .155 * sin(a)], [.002, .025, .004], [a + .24, 0, 0])
  }
}

// Inset seat pads sit between separate bolsters, with exposed headrest posts.
function cabin(g, m, tall, top, cabOnly = false) {
  const lift = tall ? .116 : 0
  const p = (x, y, z) => [x, y + lift, z]
  if (!cabOnly) {
    box(g, m.black, p(0, .292, -.17), [1.52, .12, 2.65])
    box(g, m.black, p(0, .583, -1.515), [1.39, .526, .376])
    box(g, m.black, [0, top - .055, -1.662], [1.592, .104, .716])
    box(g, m.black, [0, top - .159, -1.942], [1.611, .245, .198])
  }
  for (const s of sides) {
    box(g, m.black, p(s * .786, .575, -.245), [.087, .663, 2.52])
    box(g, m.black, [s * .785, top - .083, -.235], [.082, .125, 2.61])
    for (const z of [-.733, .188]) {
      box(g, m.gloss, p(s * .708, .779, z), [.048, .060, .191])
      box(g, m.alloy, p(s * .687, .791, z), [.017, .024, .154])
    }
    box(g, m.leather, p(s * .728, .739, -.265), [.066, .081, 2.082])
    box(g, m.wood, p(s * .724, .832, -.265), [.039, .057, 2.069])
    for (const z of cabOnly ? [-.048] : [-1.033, -.048]) {
      const x = s * .397, back = z < -.5
      box(g, m.black, p(x, .424, z), [.527, .178, .474])
      cushion(g, m.leather, p(x, .525, z), [.272, .078, .293], -.041, 12)
      const backHeight = back ? .723 : .751
      const post = back ? .988 : 1.038
      cushion(g, m.leather, p(x, backHeight, z - .241), [.219, .273, .077], -.211)
      cushion(g, m.black, p(x, backHeight, z - .285), [.223, .263, .046], -.211, 12)
      for (const k of sides) {
        pod(g, m.leather, p(x + k * .208, backHeight, z - .163), [.060, .262, .091], [-.242, 0, k * .069], 10)
        box(g, m.alloy, p(x + k * .081, post, z - .292), [.014, .091, .014])
        pipe(g, m.wood, [p(x + k * .149, .607, z - .127), p(x + k * .143, .751, z - .158),
          p(x + k * .152, .93, z - .194)], .0041, 5)
      }
      cushion(g, m.leather, p(x, post + .102, z - .282), [.135, back ? .068 : .084, .076], -.14, 12)
      if (!back) {
        for (const y of [.683, .738, .793, .848, .903])
          box(g, m.wood, p(x, y, z - .161 - .217 * (y - .75)), [.266, .004, .004], [-.211, 0, 0])
        box(g, m.red, p(x - s * .264, .621, z - .072), [.037, .039, .061])
      }
    }
  }
  box(g, m.black, p(0, .568, .028), [.228, .373, 1.21])
  cushion(g, m.leather, p(0, .794, -.175), [.119, .044, .203], 0, 12)
  box(g, m.gloss, p(0, .76, .239), [.179, .048, .321], [-.057, 0, 0])
  box(g, m.alloy, p(0, .812, .216), [.072, .045, .083])
  box(g, m.black, p(0, .73, .766), [1.497, .318, .497])
  box(g, m.black, p(.394, .884, .598), [.319, .123, .199])
  box(g, m.gloss, p(.394, .889, .499), [.292, .093, .023])
  for (const x of [.325, .458]) {
    mesh(g, m.smoke, new T.TorusGeometry(.034, .003, 4, 18), p(x, .888, .486))
    box(g, m.tail, p(x - .007, .892, .482), [.021, .002, .003], [0, 0, -.714])
  }
  box(g, m.wood, p(0, .797, .514), [1.48, .074, .03])
  box(g, m.alloy, p(0, .831, .492), [1.47, .009, .017])
  box(g, m.gloss, p(0, .887, .454), [.331, .207, .032], [-.199, 0, 0])
  for (let i = 0; i < 4; i++) {
    box(g, m.smoke, p(-.115 + .077 * i, .917, .429), [.053, .054, .006], [-.199, 0, 0])
  }
  for (let i = 0; i < 3; i++) {
    const x = -.115 + i * .074
    box(g, m.smoke, p(x, .851, .427), [.062, .006, .024])
    box(g, m.alloy, p(x - .009, .852, .415), [.031, .004, .004])
  }
  const steering = new T.Group()
  steering.position.set(...p(.393, .878, .324))
  steering.rotation.x = .34
  g.add(steering)
  mesh(steering, m.black, new T.TorusGeometry(.167, .019, 8, 28))
  box(steering, m.black, [0, 0, .005], [.31, .039, .031])
  box(steering, m.smoke, [0, -.099, .001], [.039, .133, .032])
  pod(steering, m.black, [0, 0, .002], [.076, .067, .053])
  if (cabOnly) return
  box(g, m.black, [0, top + .278, .565], [.223, .072, .032])
  box(g, m.alloy, [0, top + .278, .545], [.207, .055, .008])
  pipe(g, m.black, [[0, top + .289, .571], [0, top + .315, .556], [0, top + .365, .338]], .011, 5)
}

export { sides, seq, mix, sat, ease, mirror, finish, palette, mesh, sheet, box, pod, cushion, pipe, wheel, cabin }
