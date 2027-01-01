import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
// First residential landing. The central cutout remains open to the two
// flights below and the corridor runs from one daylight opening to the other.
import { box, post, group, timber, walnut, verticalGarden, halfPi } from './urban-kit.mjs'
import { teal, stone, ivory, terracotta, brass, velvet, sage, lamp } from './patio-upper-kit.mjs'

function numeral(g: CostaObject3D, n: number, x: number, y: number, z: number, scale: number) {
  const bars = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg']
  for (const key of bars[n]) {
    const [u, v, r] = {
      a: [0, 1, 0],
      b: [0.5, 0.5, 1],
      c: [0.5, -0.5, 1],
      d: [0, -1, 0],
      e: [-0.5, -0.5, 1],
      f: [-0.5, 0.5, 1],
      g: [0, 0, 0],
    }[key]!
    box(
      g,
      brass,
      x + u * scale,
      y + v * scale,
      z,
      (r ? 0.15 : 0.87) * scale,
      (r ? 0.94 : 0.15) * scale,
      0.009,
    )
  }
}

function entrance(g: CostaObject3D, x: number, number: number, lite?: CostaDetail) {
  box(g, walnut, x, 1.138, 0, 1.124, 2.276, 0.084)
  for (const s of [-1, 1]) box(g, teal, x + s * 0.574, 1.169, 0, 0.052, 2.338, 0.182)
  box(g, teal, x, 2.313, 0, 1.101, 0.05, 0.182)
  box(g, ivory, x, 2.664, 0, 1.2, 0.652, 0.16)
  if (lite) return
  box(g, brass, x, 0.007, 0.09, 1.099, 0.014, 0.097)
  for (let i = 0; i < 8; i++) box(g, timber, x - 0.468 + i * 0.1337, 1.154, 0.049, 0.132, 2.199, 0.017)
  for (const y of [0.364, 1.882]) box(g, brass, x, y, 0.062, 1.068, 0.012, 0.012)
  box(g, teal, x + 0.425, 1.061, 0.075, 0.094, 0.265, 0.034)
  box(g, brass, x + 0.422, 1.066, 0.113, 0.034, 0.042, 0.049)
  box(g, brass, x + 0.355, 1.066, 0.142, 0.165, 0.031, 0.027)
  post(g, brass, x, 1.512, 0.071, 0.025, 0.022, 10).rotation.x = halfPi
  post(g, teal, x, 1.512, 0.086, 0.016, 0.013, 10).rotation.x = halfPi
  box(g, teal, x + 0.851, 1.535, 0.099, 0.341, 0.191, 0.047)
  const digits = [1, 0, number]
  for (let i = 0; i < 3; i++) numeral(g, digits[i], x + 0.769 + 0.081 * i, 1.535, 0.126, 0.049)
  box(g, teal, x + 0.816, 1.104, 0.103, 0.112, 0.194, 0.05)
  box(g, lamp, x + 0.816, 1.139, 0.133, 0.079, 0.06, 0.024)
  post(g, brass, x + 0.816, 1.062, 0.139, 0.025, 0.026, 10).rotation.x = halfPi
  box(g, brass, x - 0.834, 1.81, 0.118, 0.087, 0.564, 0.102)
  box(g, lamp, x - 0.834, 1.81, 0.183, 0.047, 0.497, 0.033)
  box(g, sage, x, 0.009, 0.446, 0.978, 0.018, 0.52)
  for (const s of [-1, 1]) box(g, stone, x, 0.019, 0.446 + s * 0.201, 0.972, 0.003, 0.018)
}

export function landing(root: CostaGroup, lite: CostaDetail = false) {
  if (lite === 'distant') {
    // The shortened background model still leaves the stair opening clear.
    box(root, ivory, 0, 5.495, -5.539, 23.6, 2.99, 0.16)
    return
  }
  const north = group(root, 'Hill flats', 0, 4, -7.88)
  const south = group(root, 'Court flats', 0, 4, -5.539, Math.PI)
  function walls(g: CostaObject3D, min: number, max: number, doors: number[][]) {
    let start = min
    function run(end: number) {
      box(g, ivory, (start + end) / 2, 1.495, 0, end - start, 2.99, 0.16)
      if (!lite) box(g, teal, (start + end) / 2, 0.057, 0.089, end - start, 0.114, 0.021)
    }
    for (const [x, id] of doors) {
      run(x - 0.6)
      entrance(g, x, id, lite)
      start = x + 0.6
    }
    run(max)
  }
  walls(north, -11.8, -3.8, [[-6.57, 1]])
  walls(north, -0.75, 0.463, [])
  walls(north, 3.433, 11.8, [[4.91, 2]])
  liftLanding(root, lite)
  walls(south, -11.8, 11.8, [
    [-7.58, 3],
    [2.14, 4],
    [8.01, 5],
  ])
  const stair = group(root, 'Stair enclosure')
  for (const x of [-3.88, -0.67]) box(stair, ivory, x, 5.495, -10.88, 0.16, 2.99, 5.84)
  if (lite) return
  const hall = group(root, 'Landing lights and inlay')
  for (const s of [-1, 1]) {
    box(hall, brass, 0, 4.002, -6.708 + s * 0.855, 23.6, 0.004, 0.032)
    box(hall, teal, 0, 6.953, -6.708 + s * 0.658, 23.6, 0.074, 0.079)
    box(hall, lamp, 0, 6.911, -6.708 + s * 0.658, 23.6, 0.011, 0.041)
  }
  for (let i = 0; i <= 18; i++) box(hall, stone, (i - 9) * 1.238, 4.001, -6.708, 0.009, 0.002, 2.174)
  for (const x of [-3.83, -0.72]) {
    box(hall, teal, x, 5.474, -7.761, 0.075, 2.948, 0.077)
    box(hall, brass, x, 5.474, -7.715, 0.027, 2.948, 0.025)
  }
  box(hall, teal, -2.275, 6.884, -7.803, 3.206, 0.211, 0.155)
  box(hall, lamp, -2.275, 6.773, -7.794, 3.097, 0.017, 0.092)
  for (let i = 0; i < 10; i++) {
    const x = -0.609 + i * 0.101
    box(hall, i % 2 ? timber : walnut, x, 5.489, -7.769, 0.091, 2.974, 0.069)
  }
  box(hall, teal, -0.139, 5.726, -7.709, 1.071, 0.888, 0.068)
  numeral(hall, 0, -0.363, 5.726, -7.671, 0.283)
  numeral(hall, 1, 0.066, 5.726, -7.671, 0.283)
  gallery(hall, -5.187, -5.65, Math.PI)
  gallery(hall, 2.661, -5.65, Math.PI)
  gallery(hall, 9.573, -7.767, 0)
  for (let j = 0; j < 2; j++) {
    const z = j ? -7.785 : -5.632
    const runs = j
      ? [
          [-11.8, -7.67],
          [-5.46, -3.89],
          [6.051, 8.321],
        ]
      : [
          [-11.8, -9.104],
          [-6.942, -3.302],
          [-1.04, 6.48],
          [8.66, 11.8],
        ]
    for (const [a, b] of runs) {
      box(hall, stone, (a + b) / 2, 4.456, z, b - a, 0.677, 0.03)
      box(hall, brass, (a + b) / 2, 4.805, z, b - a, 0.028, 0.042)
    }
  }
  // A wall-mounted seat leaves 1.63 m of the 2.18 m corridor unobstructed.
  for (const x of [8.63, 10.51]) box(hall, teal, x, 4.212, -7.521, 0.081, 0.424, 0.434)
  for (let i = 0; i < 6; i++) box(hall, timber, 9.57, 4.451, -7.756 + 0.086 * i, 2.189, 0.067, 0.077)
  box(hall, sage, 9.57, 4.526, -7.516, 2.128, 0.096, 0.428, 0.027)
  for (let i = 0; i < 22; i++)
    box(hall, i % 3 ? terracotta : timber, 8.536 + 0.099 * i, 4.847, -7.757, 0.079, 0.593, 0.067)
  for (const [x, z, phase] of [
    [7.282, -7.509, 0.54],
    [-10.174, -5.913, 0.13],
  ] as const) {
    const pot = group(hall, 'Window planter', x, 4, z)
    pot.scale.setScalar(0.62)
    verticalGarden(pot, 0, 0, 0, phase)
  }
}

// Align the upper landing doors to the lift centre in the podium at
// X 1.71, Z -10.14. The two-metre recess is clear of apartment doors.
function liftLanding(g: CostaObject3D, lite?: CostaDetail) {
  const p = group(g, 'Lift recess', 1.71, 4, -10.14)
  box(p, stone, 0, 1.495, -1.365, 3.682, 2.99, 2.73)
  for (const x of [-1.167, 1.643]) box(p, stone, x, 1.495, 1.17, 0.16, 2.99, 2.34)
  box(p, teal, 0, 1.26, 0.044, 1.994, 2.52, 0.096)
  for (const s of [-1, 1]) {
    box(p, velvet, s * 0.378, 1.16, 0.099, 0.75, 2.32, 0.024)
    box(p, brass, s * 0.85, 1.19, 0.14, 0.085, 2.38, 0.181)
  }
  box(p, brass, 0, 2.433, 0.14, 1.789, 0.122, 0.181)
  if (lite) return
  box(p, teal, 0, 2.76, 0.036, 0.47, 0.21, 0.078)
  numeral(p, 1, -0.019, 2.76, 0.079, 0.069)
  box(p, teal, 1.167, 1.12, 0.052, 0.157, 0.361, 0.112)
  for (const y of [1.053, 1.184]) post(p, brass, 1.167, y, 0.118, 0.035, 0.024, 10).rotation.x = halfPi
  box(p, teal, 0.144, 2.928, 1.021, 1.942, 0.124, 0.159)
  box(p, lamp, 0.144, 2.853, 1.021, 1.819, 0.027, 0.114)
  for (let i = 0; i < 4; i++) box(p, brass, 0, 0.003, 0.163 + i * 0.028, 1.529, 0.006, 0.014)
  for (let i = 0; i < 6; i++) box(p, timber, 1.56, 1.495, 1.423 + i * 0.134, 0.07, 2.99, 0.081)
}

function gallery(g: CostaObject3D, x: number, z: number, yaw: number) {
  const p = group(g, 'Ceramic relief', x, 5.657, z, yaw)
  box(p, teal, 0, 0, 0, 1.902, 1.162, 0.071)
  box(p, stone, 0, 0, 0.039, 1.847, 1.087, 0.031)
  post(p, terracotta, -0.397, 0.069, 0.074, 0.353, 0.031, 28).rotation.x = halfPi
  for (let i = 0; i < 12; i++) {
    const y = 0.45 - 0.281 * Math.cos(i * 0.41 + z)
    box(p, i % 3 ? teal : sage, -0.811 + 0.145 * i, y * 0.5 - 0.496, 0.104, 0.126, y, 0.037)
  }
  box(p, teal, 0, 0.718, 0.061, 1.18, 0.061, 0.131)
  box(p, lamp, 0, 0.679, 0.067, 1.123, 0.021, 0.092)
}
