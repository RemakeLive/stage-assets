import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D, Group as CostaGroup } from 'three'
import {
  T,
  group,
  mesh,
  box,
  cyl,
  beam,
  pi,
  m,
  pale,
  sand,
  red,
  buff,
  oxide,
  ink,
  amber,
  opal,
  metal,
  cream,
  paper,
  brass,
  sun,
  ribbon,
  signFace,
  forma,
  disc,
  stroke,
} from './patio-east-kit.mjs'
import { books, vase } from './villa-kit.mjs'

// A drafting-room drawing, laid out in millimetre grid proportions. Used
// on the backlit print, the CAD screens and the pinned drafting papers.
function plan(g: CostaObject3D, side: boolean, lite: CostaDetail = false) {
  const inkLine = side ? paper : oxide
  const high = side ? sun : red
  const line = (a: number, b: number, c: number, d: number, mat = inkLine, w = 0.012) =>
    stroke(g, mat, a, b, c, d, 0.006, w, 0.003)
  for (const s of [-1, 1]) {
    line(-0.744, 0.376 * s, 0.717, 0.376 * s)
    line(s * 0.731, -0.377, s * 0.731, 0.381)
  }
  line(-0.35, 0.37, -0.35, -0.112)
  line(0.18, -0.041, 0.18, -0.38)
  line(0.18, 0.379, 0.18, 0.125)
  line(-0.727, -0.086, -0.47, -0.086)
  line(-0.144, 0.118, 0.59, 0.118)
  line(0.544, 0.118, 0.544, -0.374)
  line(-0.228, -0.244, 0.031, -0.244, high, 0.036)
  if (lite) return
  for (let i = 0; i < 7; i++) line(0.573, -0.028 - i * 0.048, 0.713, -0.028 - i * 0.048)
  for (let i = 0; i < 4; i++) line(-0.67 + i * 0.071, -0.215, -0.67 + i * 0.071, -0.321)
  for (const x of [-0.728, -0.352, 0.18, 0.73]) line(x, 0.413, x, 0.459, high)
  line(-0.73, 0.436, 0.73, 0.436, high)
  for (const s of [-1, 1]) {
    line(-0.23, 0.246 + s * 0.037, 0.063, 0.246 + s * 0.037)
    line(-0.089 + s * 0.142, 0.208, -0.089 + s * 0.142, 0.288)
  }
  for (const x of [0.292, 0.435]) disc(g, high, x, 0.232, 0.006, 0.046, 0.004, 8)
}

function receptionCounter(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Fluted counter', 2.071, 0, -0.426)
  box(g, ink, -0.408, 0.067, 0, 2.387, 0.134, 0.753)
  box(g, amber, -0.411, 0.595, -0.071, 2.489, 0.938, 0.579)
  box(g, oxide, -0.406, 0.606, 0.236, 2.508, 0.943, 0.192)
  box(g, pale, -0.413, 1.108, 0, 2.553, 0.083, 0.854, lite ? 0 : 0.019)
  box(g, opal, -0.412, 1.064, 0.377, 2.405, 0.014, 0.018)
  const n = lite ? 8 : 31
  for (let i = 0; i < n; i++)
    box(g, ribbon, -0.406 + ((i + 0.5) / n - 0.5) * 2.466, 0.605, 0.337, 2.466 / n - 0.019, 0.867, 0.077)
  box(g, ink, -0.411, 0.701, 0.408, 1.272, 0.374, 0.062, lite ? 0 : 0.015)
  forma(g, -0.411, 0.705, 0.447, 0.197, true)
  box(g, pale, 1.341, 0.749, 0, 1.064, 0.075, 0.814, lite ? 0 : 0.014)
  box(g, pale, 1.806, 0.362, 0, 0.119, 0.724, 0.801, lite ? 0 : 0.014)
  box(g, m.walnut, -0.4, 0.771, -0.576, 2.442, 0.066, 0.458)
  if (lite) {
    box(g, ink, -0.571, 1.152, -0.559, 0.61, 0.388, 0.047)
    return
  }
  const pc = group(g, 'Workstation', -0.571, 0.805, -0.559)
  box(pc, metal, 0, 0.015, 0, 0.241, 0.03, 0.173)
  box(pc, metal, 0, 0.182, 0, 0.061, 0.338, 0.021)
  box(pc, ink, 0, 0.347, 0, 0.61, 0.388, 0.047, 0.016).rotation.x = -0.106
  box(pc, brass, 0, 0.324, 0.035, 0.074, 0.041, 0.012)
  box(pc, ink, 0, 0.01, -0.164, 0.457, 0.02, 0.11)
  books(g, 0.462, 1.151, 0.047, 2, 0.073)
  const terminal = group(g, 'Visitor tablet', 1.287, 0.793, -0.005)
  box(terminal, oxide, 0, 0.011, 0, 0.229, 0.025, 0.161)
  box(terminal, metal, 0, 0.066, 0, 0.133, 0.126, 0.021).rotation.x = -0.2
  const panel = group(terminal, 'Tablet', 0, 0.141, 0)
  panel.rotation.x = -0.964
  box(panel, ink, 0, 0, 0, 0.282, 0.192, 0.023, 0.009)
  box(panel, signFace, 0, 0, 0.014, 0.254, 0.162, 0.009)
  for (let i = 0; i < 4; i++)
    box(panel, i === 3 ? sun : opal, -0.048, 0.042 - i * 0.028, 0.019, 0.121, 0.009, 0.003)
  vase(g, -1.302, 1.151, -0.002, m.bone, 0.732, 3)
}

function samples(root: CostaGroup, lite?: CostaDetail) {
  const g = group(root, 'Materials wall', 2.307, 0, -4.721)
  // Full-height fir doors to the left. Three pivoting display boards
  // alternate mineral, stain and ceramic samples over the cabinet.
  box(g, oxide, 0, 1.573, 0.097, 5.756, 3.146, 0.194)
  box(g, ink, 0, 0.084, 0.314, 5.521, 0.168, 0.593)
  box(g, m.walnut, 0, 0.514, 0.385, 5.68, 0.736, 0.516)
  box(g, pale, 0, 0.914, 0.361, 5.775, 0.064, 0.739)
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.699
    box(g, amber, x, 0.51, 0.672, 0.687, 0.698, 0.056)
    if (!lite) box(g, brass, x, 0.766, 0.721, 0.22, 0.017, 0.067)
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.774
    const board = group(g, 'Sample panel', x, 1.956, 0.331, (i - 1) * 0.074)
    box(board, ink, 0, 0, 0, 1.652, 1.776, 0.116)
    box(board, cream, 0, 0, 0.067, 1.583, 1.691, 0.032)
    const chips = [
      [m.stone, pale, m.basalt, sand, m.travertine, red, buff, m.stone, m.tile],
      [m.oak, m.timber, amber, m.walnut, amber, m.oak, amber, m.timber, m.walnut],
      [ribbon, oxide, cream, sun, m.clay, red, m.art, m.olive, m.bone],
    ][i]
    for (let j = 0; j < 9; j++) {
      const u = ((j % 3) - 1) * 0.489,
        y = (1 - Math.floor(j / 3)) * 0.493
      box(board, chips[j], u, y, 0.102, i === 1 ? 0.339 : 0.411, 0.37, 0.052)
      if (!lite) {
        box(board, ink, u - 0.104, y - 0.224, 0.088, 0.112, 0.015, 0.006)
        box(board, red, u + 0.118, y - 0.224, 0.088, 0.061, 0.015, 0.006)
      }
    }
    if (!lite) {
      box(g, amber, x, 2.921, 0.341, 1.723, 0.07, 0.418)
      box(g, opal, x, 2.881, 0.529, 1.671, 0.023, 0.033)
    }
  }
  if (!lite) {
    const piece = group(g, 'Print', 3.955, 1.877, 0.079)
    box(piece, amber, 0, 0, 0, 1.855, 1.269, 0.074)
    box(piece, paper, 0, 0, 0.046, 1.746, 1.169, 0.032)
    plan(group(piece, 'Plan', 0, 0, 0.067), false)
    box(g, red, 3.951, 0.892, 0.261, 1.903, 0.066, 0.48)
    books(g, 3.822, 0.928, 0.276, 3, 0.17)
  }
}

export function reception(root: CostaGroup, lite: CostaDetail = false) {
  if (lite === 'distant') {
    box(root, oxide, 2, 0.565, -0.426, 3.45, 1.13, 0.844)
    box(root, amber, 2.307, 1.571, -4.403, 5.756, 3.142, 0.626)
    return
  }
  receptionCounter(root, lite)
  samples(root, lite)
}

function draftingTable(g: CostaObject3D, lite?: CostaDetail) {
  for (const x of [-1.78, 1.78]) {
    for (const s of [-1, 1]) box(g, ink, x, 0.355, s * 0.613, 0.076, 0.71, 0.069)
    box(g, ink, x, 0.053, 0, 0.084, 0.053, 1.279)
    if (!lite) beam(g, m.brass, [x, 0.057, -0.606], [x, 0.709, 0.6], 0.018)
  }
  box(g, m.walnut, 0, 0.698, 0, 3.721, 0.072, 1.235)
  box(g, amber, 0, 0.754, 0, 4.067, 0.057, 1.688, lite ? 0 : 0.016)
  box(g, ink, 0, 0.788, 0, 3.851, 0.015, 0.101)
  for (const s of [-1, 1]) {
    const station = group(g, 'Design station', -s * 0.92, 0.785, 0, s === 1 ? 0 : pi)
    box(station, oxide, 0, 0.009, 0.48, 1.255, 0.014, 0.657)
    box(station, metal, 0, 0.027, 0.251, 0.317, 0.043, 0.197)
    box(station, metal, 0, 0.196, 0.254, 0.083, 0.373, 0.044)
    const panel = group(station, 'CAD drawing', 0, 0.363, 0.253)
    panel.rotation.x = -0.094
    box(panel, ink, 0, 0, 0, 0.897, 0.514, 0.059, lite ? 0 : 0.013)
    box(panel, signFace, 0, 0, 0.034, 0.864, 0.468, 0.012)
    const p = group(panel, 'Draft', 0, 0, 0.041)
    p.scale.setScalar(0.428)
    plan(p, true, lite)
    box(station, metal, -0.022, 0.032, 0.638, 0.47, 0.028, 0.152)
    if (lite) {
      box(station, cream, 0.819, 0.013, 0.489, 0.381, 0.012, 0.508)
      continue
    }
    for (let i = 0; i < 4; i++) box(station, ink, -0.017, 0.047, 0.593 + i * 0.029, 0.433, 0.005, 0.021)
    box(station, m.bone, 0.367, 0.048, 0.636, 0.061, 0.055, 0.119, 0.027)
    const board = group(station, 'Plans', 0.789, 0.017, 0.462, -0.118)
    box(board, paper, 0, 0, 0, 0.457, 0.012, 0.548)
    const work = group(board, 'Detail', 0, 0.011, 0)
    work.rotation.x = -pi / 2
    work.rotation.z = pi / 2
    work.scale.setScalar(0.289)
    plan(work, false)
    box(board, sun, -0.173, 0.017, 0.041, 0.015, 0.016, 0.285).rotation.y = 0.214
    const light = group(station, 'Adjustable lamp', -0.754, 0, 0.329)
    cyl(light, ink, 0, 0.025, 0, 0.11, 0.049, 0.102, 12)
    const A = [0, 0.05, 0],
      B = [-0.174, 0.412, 0],
      C = [0.095, 0.703, 0.011]
    beam(light, brass, A, B, 0.014)
    beam(light, brass, B, C, 0.014)
    for (const point of [A, B, C]) disc(light, ink, point[0], point[1], point[2], 0.039, 0.051, 10)
    cyl(light, oxide, 0.099, 0.653, 0.011, 0.118, 0.149, 0.056, 14).rotation.z = 0.334
    cyl(light, opal, 0.123, 0.585, 0.011, 0.101, 0.022, 0.093, 14).rotation.z = 0.334
    for (const [x, z] of [
      [0.679, 0.14],
      [0.936, 0.178],
    ] as const) {
      cyl(station, cream, x, 0.101, z, 0.041, 0.202, 0.041, 10)
      for (let j = 0; j < 4; j++)
        beam(
          station,
          [red, m.walnut, ink, sun][j],
          [x, 0.163, z],
          [x + (j - 1.5) * 0.043, 0.304 + j * 0.017, z + 0.025 * Math.sin(j)],
          0.007,
        )
    }
  }
}

function chair(g: CostaObject3D, lite?: CostaDetail) {
  cyl(g, ink, 0, 0.272, 0, 0.061, 0.39, 0.04, lite ? 6 : 12)
  box(g, m.rust, 0, 0.491, 0, 0.562, 0.117, 0.521, lite ? 0 : 0.054)
  box(g, m.rust, 0, 0.734, 0.247, 0.562, 0.433, 0.079, lite ? 0 : 0.039).rotation.x = 0.129
  if (lite) {
    box(g, ink, 0, 0.039, 0, 0.493, 0.078, 0.416)
    return
  }
  for (const s of [-1, 1]) {
    box(g, ink, s * 0.221, 0.581, 0.258, 0.039, 0.36, 0.032)
    box(g, ink, s * 0.221, 0.427, 0.116, 0.036, 0.046, 0.301)
    box(g, brass, s * 0.274, 0.557, 0, 0.025, 0.253, 0.033)
    box(g, amber, s * 0.274, 0.677, 0, 0.058, 0.03, 0.302, 0.014)
  }
  for (let j = 0; j < 5; j++) {
    const leg = group(g, 'Caster', 0, 0, 0, (2 * pi * j) / 5)
    beam(leg, ink, [0, 0.121, 0], [0.294, 0.067, 0], 0.032, 0.021)
    disc(leg, ink, 0.297, 0.042, 0, 0.042, 0.059, 10)
    disc(leg, metal, 0.297, 0.042, 0, 0.017, 0.064, 8)
  }
}

export function desks(root: CostaGroup, lite: CostaDetail = false) {
  if (lite === 'distant') {
    box(root, amber, -4.383, 0.378, 0.011, 4.067, 0.756, 1.689)
    return
  }
  const g = group(root, 'Shared drawing bench', -4.383, 0, 0.011)
  draftingTable(g, lite)
  for (const s of [-1, 1])
    chair(
      group(root, 'Chair', -4.383 - s * 0.92, 0, 0.011 + 1.241 * s, s === 1 ? 0.188 : pi + 0.228),
      lite,
    )
  // Flat file drawers and a pinned development elevation on the end wall.
  const file = group(root, 'Project archive', -7.715, 0, 0.371, pi / 2)
  box(file, m.walnut, 0, 0.519, 0.338, 4.84, 1.038, 0.682)
  box(file, pale, 0, 1.069, 0.354, 4.952, 0.062, 0.762)
  for (const x of [-1.56, 0, 1.56]) {
    const n = lite ? 1 : 6
    for (let i = 0; i < n; i++) {
      const h = 0.868 / n,
        y = 0.106 + (i + 0.5) * h
      box(file, amber, x, y, 0.691, 1.511, h - 0.012, 0.043)
      if (!lite) for (const s of [-1, 1]) box(file, brass, x + s * 0.416, y, 0.729, 0.201, 0.022, 0.043)
    }
    const print = group(file, 'Pinned sheet', x, 2.077, 0.074)
    box(print, ink, 0, 0, 0, 1.475, 1.312, 0.067)
    box(print, x === 0 ? oxide : paper, 0, 0, 0.041, 1.408, 1.24, 0.024)
    const sheet = group(print, 'Drafting study', 0, 0, 0.056)
    sheet.scale.setScalar(0.821)
    if (x === 0 || lite) plan(sheet, x === 0, lite)
    else {
      const sloped = x > 0
      for (const y of [-0.382, -0.041, 0.287]) box(sheet, ink, 0, y, 0.004, 1.471, 0.013, 0.008)
      for (let j = 0; j < 6; j++) {
        const p = -0.681 + j * 0.274
        box(sheet, oxide, p, -0.045, 0.004, 0.012, 0.676, 0.008)
        if (j === 0) continue
        box(sheet, sloped ? red : oxide, p - 0.137, -0.182, 0.005, 0.186, 0.199, 0.01)
        box(sheet, ink, p - 0.137, 0.061, 0.005, 0.222, 0.159, 0.01)
        for (let k = 0; k < 3; k++)
          box(sheet, paper, p - 0.207 + k * 0.071, 0.062, 0.013, 0.008, 0.157, 0.007)
      }
      if (sloped) for (const s of [-1, 1]) stroke(sheet, red, 0.74 * s, 0.291, 0, 0.554, 0.004, 0.024)
      else box(sheet, red, 0, 0.317, 0.005, 1.526, 0.041, 0.012)
    }
  }
  const waiting = group(root, 'Visitor bench', -1.355, 0, 3.55)
  box(waiting, amber, 0, 0.349, 0, 1.936, 0.105, 0.578, lite ? 0 : 0.028)
  for (const s of [-1, 1]) {
    box(waiting, ink, s * 0.811, 0.164, 0, 0.092, 0.328, 0.504)
    box(waiting, m.moss, s * 0.48, 0.463, 0, 0.919, 0.139, 0.546, lite ? 0 : 0.054)
  }
  if (!lite) {
    books(waiting, -0.583, 0.535, 0.015, 2, -0.218)
    books(file, 1.561, 1.102, 0.37, 4, -0.048)
    for (let i = 0; i < 4; i++) {
      const u = -1.89 + i * 0.097
      cyl(file, paper, u, 1.419, 0.357, 0.044, 0.638, 0.044, 10)
      cyl(file, ink, u, 1.739, 0.357, 0.028, 0.006, 0.028, 10)
    }
  }
}

// Sectional model of a coastal institute. Every layer is a cut contour,
// with two stepped, cantilevered gallery volumes and a round reading hall.
export function maquette(root: CostaGroup, lite: CostaDetail = false) {
  const g = group(root, 'Plinth and cut contours')
  const sky = lite === 'distant'
  box(g, ink, 0, 0.071, 0, 2.102, 0.142, 1.407)
  box(g, amber, 0, 0.481, 0, 2.252, 0.696, 1.544, lite ? 0 : 0.018)
  box(g, brass, 0, 0.825, 0, 2.267, 0.017, 1.566)
  box(g, pale, 0, 0.862, 0, 2.352, 0.068, 1.624, lite ? 0 : 0.011)
  box(g, oxide, 0, 0.916, 0, 2.238, 0.041, 1.518)
  if (sky) {
    box(g, paper, -0.124, 1.121, -0.128, 1.47, 0.371, 0.573)
    return
  }
  const levels = lite ? 2 : 8
  for (let i = 0; i < levels; i++) {
    const t = (i + 1) / levels
    const shape = new T.Shape()
    const corners = lite ? 12 : 32
    for (let j = 0; j < corners; j++) {
      const a = (j * 2 * pi) / corners,
        s = 0.92 + 0.08 * Math.cos(4 * a + i * 0.212)
      const x = -0.13 * t + (1.022 - 0.262 * t) * s * Math.cos(a)
      const z = (0.697 - 0.252 * t) * s * Math.sin(a) + 0.068 * Math.sin(5 * a) - 0.079 * t
      if (j === 0) shape.moveTo(x, z)
      else shape.lineTo(x, z)
    }
    shape.closePath()
    const cut = new T.ExtrudeGeometry(shape, { depth: 0.143 / levels, bevelEnabled: false })
    mesh(g, i % 2 ? cream : paper, cut, 0, 0.936 + (i * 0.143) / levels, 0).rotation.x = -pi / 2
  }
  const art = group(root, 'Exhibition wings', 0, 1.078, 0)
  const n = lite ? 10 : 24
  cyl(art, paper, 0.54, 0.094, 0.004, 0.221, 0.194, 0.221, n)
  cyl(art, oxide, 0.54, 0.216, 0.004, 0.211, 0.056, 0.211, n)
  cyl(art, paper, 0.54, 0.254, 0.004, 0.24, 0.027, 0.24, n)
  cyl(art, brass, 0.54, 0.276, 0.004, 0.17, 0.018, 0.17, n)
  for (const level of [0, 1]) {
    const p = group(art, 'Reading hall', -0.213 + level * 0.231, level * 0.144, -0.089 + level * 0.107)
    box(p, paper, 0, 0.017, 0, 0.888, 0.034, 0.372)
    box(p, oxide, 0, 0.077, 0, 0.772, 0.098, 0.269)
    box(p, paper, 0, 0.135, 0, 0.946, 0.022, 0.409)
    if (!lite)
      for (const s of [-1, 1])
        for (let i = -4; i <= 4; i++) box(p, paper, i * 0.092, 0.082, 0.15 * s, 0.019, 0.109, 0.018)
  }
  box(art, paper, -0.32, 0.172, -0.229, 0.226, 0.352, 0.166)
  box(art, red, -0.32, 0.349, -0.229, 0.222, 0.012, 0.166)
  box(art, paper, 0, 0.12, 0.196, 0.257, 0.239, 0.14)
  box(art, red, 0, 0.195, 0.276, 0.084, 0.109, 0.025)
  if (!lite) {
    // Roof garden, light wells and sunshades on the model. Thin bronze
    // lines read as brass shim stock in the 1:40 sectional maquette.
    for (const s of [-1, 1]) {
      box(art, amber, 0.018, 0.297, 0.018 + s * 0.197, 0.948, 0.013, 0.013)
      box(art, amber, 0.018 + s * 0.467, 0.297, 0.018, 0.013, 0.013, 0.388)
      box(art, amber, -0.213, 0.138, -0.089 + s * 0.206, 0.946, 0.01, 0.009)
    }
    for (let j = 0; j < 4; j++) {
      const x = -0.321 + j * 0.171
      box(art, oxide, x, 0.298, -0.056, 0.117, 0.018, 0.136)
      box(art, ribbon, x, 0.314, -0.056, 0.093, 0.027, 0.112)
      for (const z of [-0.119, 0.005]) box(art, cream, x, 0.315, z, 0.116, 0.036, 0.013)
    }
    box(art, red, 0.024, 0.299, 0.119, 0.758, 0.014, 0.045)
    for (let j = 0; j < 8; j++) {
      const x = -0.316 + j * 0.096
      box(art, m.moss, x, 0.316, 0.119, 0.074, 0.023, 0.034)
    }
    for (let i = 0; i < 17; i++) {
      const u = (2 * pi * i) / 17
      box(
        art,
        paper,
        0.54 + 0.213 * Math.sin(u),
        0.216,
        0.004 + 0.213 * Math.cos(u),
        0.013,
        0.071,
        0.013,
      )
    }
    cyl(art, oxide, 0.54, 0.288, 0.004, 0.123, 0.012, 0.123, 24)
    cyl(art, ribbon, 0.54, 0.296, 0.004, 0.099, 0.006, 0.099, 24)
    box(art, brass, -0.317, 0.321, -0.143, 0.185, 0.012, 0.016)
    for (let i = 0; i < 6; i++) {
      const x = -0.387 + i * 0.028
      box(art, oxide, x, 0.296, -0.141, 0.015, 0.038, 0.012)
    }
    for (let j = 0; j < 4; j++) {
      const z = 0.318 + j * 0.077
      box(art, brass, -0.066, 0.208 - 0.058 * j, z, 0.006, 0.102, 0.006)
    }
    box(art, amber, -0.066, 0.175, 0.411, 0.009, 0.01, 0.347).rotation.x = 0.65
    for (let i = 0; i < 9; i++) {
      box(art, paper, 0, 0.139 - i * 0.029, 0.289 + i * 0.038, 0.136, 0.028, 0.04)
      box(art, paper, 0.065, 0.138 - i * 0.029, 0.289 + i * 0.038, 0.013, 0.058, 0.042)
    }
  }
  for (let i = 0; i < 21; i += lite ? 2 : 1) {
    const a = 0.288 + i * 0.293
    const x = 0.847 * Math.cos(a) - 0.06,
      z = 0.49 * Math.sin(a)
    if (Math.abs(x) < 0.133 || (x > 0.563 && Math.abs(z) < 0.199)) continue
    const h = 0.071 + 0.05 * (1 + Math.sin(8 * a))
    cyl(art, amber, x, h * 0.5 - 0.113, z, 0.006, h + 0.064, 0.006, 5)
    const tree = mesh(
      art,
      i % 3 === 1 ? ribbon : m.moss,
      new T.IcosahedronGeometry(0.054, 0),
      x,
      h - 0.069,
      z,
    )
    tree.scale.y = 1.65
  }
  if (lite) {
    box(art, red, 0.024, 0.299, 0.119, 0.758, 0.014, 0.045)
    box(art, ribbon, -0.053, 0.311, -0.056, 0.594, 0.023, 0.112)
    box(art, m.moss, 0.024, 0.316, 0.119, 0.734, 0.023, 0.034)
    return
  }
  for (const s of [-1, 1]) {
    const plate = group(g, 'Brass caption', 0, 0.67, 0.776 * s, s === 1 ? 0 : pi)
    box(plate, brass, 0, 0, 0, 0.768, 0.175, 0.021)
    forma(plate, -0.177, 0, 0.018, 0.067)
    for (let j = 0; j < 4; j++) box(plate, ink, 0.198, 0.041 - j * 0.03, 0.012, 0.271, 0.009, 0.004)
  }
  for (let i = 0; i < 32; i++) box(g, pale, (i - 15.5) * 0.067, 0.349, 0.779, 0.018, 0.391, 0.021)
}
