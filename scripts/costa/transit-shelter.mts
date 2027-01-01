import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
import { group, box, cyl, beam } from './street-kit.mjs'
import { sides, series, mat as m, tube, sheet, PI, sin, cos } from './transit-kit.mjs'

// The same stations define the arc of the ribs, the glazing and both edge rails.
function canopy(parent: CostaObject3D) {
  const g = group(parent, 'Cantilever canopy')
  const elbow = series(10, 0, PI / 2).map((a) => [
    2.191 + 0.307 * sin(a),
    -0.252 - 0.307 * cos(a),
    sin(a),
    -cos(a),
  ])
  const crown = series(12, -0.252, 0.853)
    .slice(1)
    .map((z) => {
      const t = (z + 0.252) / 1.105
      return [2.498 + 0.114 * sin(2.502 * t), z, 1, -0.258 * cos(2.502 * t)]
    })
  const path = [[0.166, -0.559, 0, -1], ...elbow, ...crown]
  const ribs = [-1.824, -0.711, 0.411, 1.524]
  for (const x of ribs) {
    const at = ([y, z, ny, nz]: number[], [u, v]: number[]) => [x + u, y + v * ny, z + v * nz]
    const w = 0.034,
      h = 0.047
    for (const s of sides) {
      sheet(
        g,
        m.dark,
        path,
        [
          [-w, s * h],
          [w, s * h],
        ],
        at,
        s < 0,
      )
      sheet(
        g,
        m.dark,
        path,
        [
          [s * w, -h],
          [s * w, h],
        ],
        at,
        s > 0,
      )
      sheet(
        g,
        m.steel,
        path,
        [
          [s * (w + 0.001), -0.027],
          [s * (w + 0.001), -0.016],
        ],
        at,
        s > 0,
      )
    }
    box(g, m.dark, x, 0.125, -0.559, 0.089, 0.204, 0.121, 0.008)
    box(g, m.iron, x, 0.019, -0.559, 0.196, 0.038, 0.233, 0.009)
    for (const dx of [-0.068, 0.068])
      for (const dz of [-0.081, 0.081])
        cyl(g, m.steel, x + dx, 0.047, -0.559 + dz, 0.013, 0.019, 0.013, 6)
    const root = x > 1 ? [x, 2.216, -0.25] : [x, 1.921, -0.529]
    beam(g, m.dark, root, [x, 2.553, 0.23], 0.023, 0.023, 10)
    for (const [y, z] of [
      [1.945, -0.505],
      [2.525, 0.203],
    ] as const)
      cyl(g, m.steel, x, y, z, 0.025, 0.084, 0.025, 10).rotation.z = PI / 2
  }
  for (let i = 1; i < ribs.length; i++) {
    const left = ribs[i - 1] + 0.018,
      right = ribs[i] - 0.018
    sheet(g, m.glass, path, [left, right], ([y, z, ny, nz], x) => [x, y + 0.023 * ny, z + 0.023 * nz])
    // Visibility bands sit on the glass with discrete breaks at each rib.
    for (const y of [0.949, 0.994, 1.438]) {
      box(
        g,
        y === 0.949 ? m.ocean : m.paper,
        (left + right) / 2,
        y,
        -0.535,
        right - left,
        y === 0.949 ? 0.039 : 0.014,
        0.005,
      )
    }
    for (let k = 0; k < 10; k++)
      cyl(g, m.paper, left + 0.062 + k * 0.105, 1.385, -0.528, 0.013, 0.006, 0.013, 8).rotation.x =
        PI / 2
  }
  for (const [y, z] of [
    [0.184, -0.559],
    [2.18, -0.559],
    [2.578, 0.536],
  ] as const)
    box(g, m.dark, -0.15, y, z, 3.418, 0.034, 0.047)
  // Opal downlights below individual hardwood sun baffles.
  for (let i = 0; i < 9; i++) {
    const [y, z, , slope] = crown[i]
    box(g, i % 3 === 1 ? m.end : m.wood, -0.15, y - 0.075, z, 3.477, 0.078, 0.038, 0.005).rotation.x =
      Math.atan(slope)
    if (i === 2 || i === 7) box(g, m.diffuser, -0.15, y - 0.116, z, 3.241, 0.009, 0.02)
  }
  box(g, m.ocean, -0.15, 2.515, 0.852, 3.62, 0.195, 0.094, 0.018)
  box(g, m.steel, -0.15, 2.61, 0.855, 3.636, 0.017, 0.101, 0.005)
  box(g, m.diffuser, -0.15, 2.416, 0.878, 3.42, 0.007, 0.017)
  // Small line symbol, shown on the fascia rather than sticker textures.
  box(g, m.orange, -1.42, 2.516, 0.901, 0.445, 0.029, 0.008)
  for (const x of [-1.632, -1.418, -1.204])
    cyl(g, m.paper, x, 2.516, 0.907, 0.039, 0.007, 0.039, 14).rotation.x = PI / 2

  const bus = group(g, 'Transit insignia', 1.473, 2.516, 0.902)
  box(bus, m.paper, 0, 0, 0, 0.133, 0.119, 0.008, 0.003)
  box(bus, m.ocean, 0, 0.009, 0.006, 0.109, 0.058, 0.006)
  box(bus, m.orange, 0, 0.048, 0.006, 0.063, 0.009, 0.006)
  for (const s of sides) {
    box(bus, m.paper, s * 0.043, -0.067, 0.001, 0.02, 0.021, 0.009)
    cyl(bus, m.ocean, s * 0.041, -0.04, 0.007, 0.009, 0.007, 0.009, 10).rotation.x = PI / 2
  }
  // Wind screen on the upwind end, leaving the passenger approach open.
  const x = -1.824
  sheet(g, m.glass, [-0.554, 0.333], [0.239, 2.164], (z, y) => [x, y, z])
  box(g, m.dark, x, 1.203, 0.34, 0.045, 1.963, 0.032)
  for (const y of [0.239, 2.164]) box(g, m.dark, x, y, -0.104, 0.044, 0.033, 0.912)
  for (const y of [0.949, 0.994, 1.438])
    box(g, y === 0.949 ? m.ocean : m.paper, x, y, -0.091, 0.006, y === 0.949 ? 0.039 : 0.014, 0.859)
}

function seating(parent: CostaObject3D) {
  const g = group(parent, 'Iroko perch', -0.597, 0, -0.189)
  for (const x of [-0.906, 0.906]) {
    box(g, m.dark, x, 0.215, 0, 0.073, 0.388, 0.143, 0.01)
    box(g, m.dark, x, 0.398, 0, 0.076, 0.064, 0.512, 0.008)
    box(g, m.iron, x, 0.014, 0, 0.179, 0.028, 0.348, 0.008)
    for (const z of [-0.134, 0.134]) cyl(g, m.steel, x, 0.036, z, 0.012, 0.016, 0.012, 6)
  }
  for (let i = 0; i < 6; i++) {
    const z = -0.195 + i * 0.078
    box(g, i % 3 ? m.wood : m.end, 0, 0.449, z, 2.153, 0.046, 0.067, 0.006)
    for (const x of [-0.906, 0.906]) cyl(g, m.steel, x, 0.472, z, 0.005, 0.003, 0.005, 6)
  }
  for (const x of [-1.045, -0.352, 0.352, 1.045]) {
    tube(
      g,
      m.dark,
      [
        [x, 0.408, -0.255],
        [x, 0.621, -0.252],
        [x, 0.665, -0.212],
        [x, 0.649, 0.122],
        [x, 0.618, 0.171],
        [x, 0.419, 0.171],
      ],
      0.018,
      14,
    )
    box(g, m.wood, x, 0.679, -0.013, 0.052, 0.026, 0.266, 0.008).rotation.x = 0.052
  }
}

function stopSign(parent: CostaObject3D) {
  const g = group(parent, 'Route totem', 1.424, 0, -0.215)
  box(g, m.iron, 0, 0.027, 0, 0.59, 0.054, 0.315, 0.012)
  box(g, m.ocean, 0, 1.132, 0, 0.471, 2.228, 0.183, 0.028)
  box(g, m.orange, 0.238, 1.118, 0, 0.044, 2.198, 0.187, 0.012)
  for (const x of [-0.246, 0.246])
    for (const z of [-0.126, 0.126]) cyl(g, m.steel, x, 0.061, z, 0.014, 0.016, 0.014, 6)
  box(g, m.paper, -0.012, 1.356, 0.095, 0.384, 0.838, 0.012, 0.004)
  // Schematic two-line network and transfer stops.
  const stop = (x: number, y: number, r: number, color: import('three').Material) =>
    (cyl(g, color, x, y, 0.113, r, 0.005, r, 12).rotation.x = PI / 2)
  for (const [x, c] of [
    [-0.126, m.ocean],
    [0.014, m.orange],
  ] as const) {
    box(g, c, x, 1.343, 0.104, 0.014, 0.532, 0.005)
    for (let i = 0; i < 6; i++) {
      const y = 1.114 + i * 0.093
      stop(x, y, 0.021, c)
      box(g, m.dark, x + 0.055, y, 0.107, 0.057, 0.007, 0.004)
      box(g, m.steel, x + 0.049, y - 0.014, 0.107, 0.045, 0.004, 0.004)
    }
  }
  box(g, m.dark, -0.056, 1.392, 0.115, 0.139, 0.022, 0.007)
  for (const x of [-0.126, 0.014]) stop(x, 1.392, 0.015, m.paper)
  box(g, m.ocean, -0.012, 1.691, 0.106, 0.347, 0.072, 0.007)
  box(g, m.screen, -0.012, 0.765, 0.099, 0.182, 0.209, 0.026, 0.011)
  cyl(g, m.light, -0.012, 0.779, 0.116, 0.052, 0.012, 0.052, 20).rotation.x = PI / 2
  cyl(g, m.dark, -0.012, 0.779, 0.125, 0.034, 0.012, 0.034, 20).rotation.x = PI / 2
  // Raised route number 07.
  for (const [x, segments] of [
    [-0.099, 'abcdef'],
    [0.072, 'abc'],
  ] as const) {
    const bars: Record<string, number[]> = {
      a: [0, 0.113],
      b: [0.055, 0.057],
      c: [0.055, -0.057],
      d: [0, -0.113],
      e: [-0.055, -0.057],
      f: [-0.055, 0.057],
    }
    for (const s of segments) {
      const [u, v] = bars[s]
      box(g, m.diffuser, x + u, 2.008 + v, 0.097, u ? 0.024 : 0.11, u ? 0.111 : 0.024, 0.011)
    }
  }
}

export function shelter(root: CostaGroup) {
  canopy(root)
  seating(root)
  stopSign(root)
}
