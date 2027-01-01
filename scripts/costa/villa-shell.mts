import type { Object3D as CostaObject3D } from 'three'
import * as T from 'three'
import { m, pi, group, mesh, box, cyl, beam, artwork, globe, vase } from './villa-kit.mjs'

// Glass stops at each stile; the openings are voids in the shell.
function windowBay(
  g: CostaObject3D,
  x: number,
  z: number,
  span: number,
  y0: number,
  y1: number,
  count: number,
  yaw = 0,
  sliding = false,
) {
  const bay = group(g, 'Glazing', x, y0, z, yaw)
  const h = y1 - y0,
    pitch = span / count
  for (let i = 0; i <= count; i++) box(bay, m.frame, i * pitch - span / 2, h / 2, 0, 0.047, h, 0.082)
  for (const y of [0.031, h - 0.031]) box(bay, m.frame, 0, y, 0, span, 0.062, 0.09)
  for (let i = 0; i < count; i++) {
    const cx = (i + 0.5) * pitch - span / 2
    box(bay, m.glass, cx, h / 2, 0, pitch - 0.046, h - 0.12, 0.012)
    if (sliding) {
      for (const d of [-1, 1])
        box(bay, m.frame, cx + d * (pitch / 2 - 0.038), h / 2, 0.024, 0.025, h - 0.127, 0.052)
      const xp = cx + pitch / 2 - 0.085
      for (const y of [0.86, 1.13]) box(bay, m.brass, xp, y, 0.064, 0.022, 0.022, 0.065)
      box(bay, m.brass, xp, 0.995, 0.099, 0.024, 0.3, 0.027)
    }
  }
}
function plinth(g: CostaObject3D) {
  // Undercut foundation, exposed limestone arris and two 165 mm risers.
  box(g, m.basalt, 0, 0.085, -0.28, 14.7, 0.17, 10.24)
  box(g, m.shell, 0, 0.215, -0.192, 15.34, 0.112, 10.704, 0.016)
  box(g, m.travertine, 0, 0.296, -0.192, 15.3, 0.05, 10.664)
  for (let i = 0; i < 12; i++) {
    box(g, m.stone, (i - 5.5) * 1.274, 0.326, 4.76, 1.269, 0.008, 0.708)
    box(g, m.stone, (i - 5.5) * 1.274, 0.326, -5.243, 1.269, 0.008, 0.554)
  }
  box(g, m.basalt, 0.66, 0.042, 5.43, 3.06, 0.084, 0.55)
  box(g, m.stone, 0.66, 0.122, 5.48, 3.32, 0.086, 0.84, 0.012)
  box(g, m.basalt, 0.66, 0.214, 5.228, 2.983, 0.098, 0.126)
  box(g, m.stone, 0.66, 0.297, 5.25, 3.16, 0.066, 0.42, 0.009)
  box(g, m.lamp, 0.66, 0.259, 5.294, 2.952, 0.012, 0.022)
  box(g, m.lamp, 0.66, 0.078, 5.714, 3.011, 0.011, 0.022)
  box(g, m.basalt, 0.31, 0.058, -5.535, 2.442, 0.116, 0.339)
  box(g, m.stone, 0.31, 0.132, -5.634, 2.739, 0.065, 0.529, 0.009)
}
function floor(g: CostaObject3D) {
  // Bake a soft falloff near fixed walls into vertex colour. Freestanding
  // furnishings can move without leaving a dark silhouette on the floor.
  const walls: number[][] = []
  g.parent!.updateMatrixWorld(true)
  g.parent!.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material.transparent) return
    const b = new T.Box3().setFromObject(o, true)
    if (b.min.y < 0.43 && b.max.y > 1.3) walls.push([b.min.x, b.min.z, b.max.x, b.max.z])
  })
  const mat = m.tile.clone()
  mat.vertexColors = true
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 8; j++) {
      const cx = (i - 5.5) * 1.274,
        cz = -4.374 + j * 1.17
      const geo = new T.PlaneGeometry(1.27, 1.166, 7, 6).rotateX(-pi / 2)
      const p = geo.attributes.position,
        color = []
      for (let k = 0; k < p.count; k++) {
        const x = cx + p.getX(k),
          z = cz + p.getZ(k)
        let distance = 1
        for (const [x0, z0, x1, z1] of walls)
          distance = Math.min(distance, Math.max(x0 - x, x - x1, z0 - z, z - z1, 0))
        const tone = 0.99 - 0.45 * Math.exp(-distance * 6)
        color.push(tone, tone, tone)
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
      mesh(g, mat, geo, cx, 0.33, cz)
    }
}

function exterior(g: CostaObject3D) {
  // The projecting front screen folds around the southwest corner. Slats
  // stand off the glass, leaving the upper lights clear.
  for (const y of [0.411, 3.507]) {
    box(g, m.frame, -6.591, y, 4.345, 1.942, 0.076, 0.163)
    box(g, m.frame, -7.479, y, 3.449, 0.162, 0.076, 1.659)
    for (const x of [-7.48, -5.685]) box(g, m.frame, x, y, 4.078, 0.063, 0.066, 0.482)
    box(g, m.frame, -7.332, y, 2.679, 0.307, 0.065, 0.069)
  }
  for (let i = 0; i < 10; i++) {
    const slat = box(
      g,
      i % 3 ? m.oak : m.timber,
      -7.425 + 0.188 * i,
      1.957,
      4.348,
      0.054,
      3.03,
      0.177,
      0.006,
    )
    slat.rotation.y = 0.61
  }
  for (let i = 0; i < 8; i++) {
    const slat = box(
      g,
      i % 3 ? m.oak : m.timber,
      -7.48,
      1.957,
      2.756 + 0.189 * i,
      0.175,
      3.03,
      0.054,
      0.006,
    )
    slat.rotation.y = -0.42
  }
  // Jointed stone rainscreen and a recessed band of ribbed timber.
  const side = group(g, 'East stone rainscreen', 7.281, 0.33, -0.448, pi / 2)
  box(side, m.basalt, 0, 1.61, 0.017, 5.279, 3.217, 0.033)
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      if (i === 3) continue
      box(
        side,
        (3 * i + j) % 5 ? m.stone : m.travertine,
        (i - 2) * 1.056,
        0.322 + j * 0.644,
        0.046,
        1.046,
        0.635,
        0.045,
      )
    }
  for (let i = 0; i < 11; i++)
    box(side, m.oak, 1.056 + 0.095 * (i - 5), 1.609, 0.078, 0.052, 3.21, 0.094)
  for (const x of [-1.59, 1.59]) {
    box(side, m.frame, x, 1.605, 0.112, 0.127, 0.396, 0.109, 0.011)
    for (const y of [1.403, 1.807]) box(side, m.lamp, x, y, 0.114, 0.113, 0.018, 0.084)
  }
  // Ceramic breeze blocks at the clerestory shield the shower from view.
  const privacy = group(g, 'Garden privacy grille', 3.19, 2.592, -5.067, pi)
  box(privacy, m.frame, 0, -0.034, 0, 2.876, 0.067, 0.297)
  for (const y of [0.003, 0.415, 0.827]) box(privacy, m.shell, 0, y, 0, 2.82, 0.015, 0.175)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 2; j++) {
      const cell = group(privacy, 'Fretwork', (i - 3.5) * 0.353, 0.207 + j * 0.416, 0)
      for (const s of [-1, 1]) {
        box(cell, m.travertine, s * 0.152, 0, 0, 0.041, 0.315, 0.19)
        box(cell, m.travertine, 0, s * 0.179, 0, 0.346, 0.046, 0.19)
      }
      box(cell, m.travertine, 0, 0, 0, 0.036, 0.402, 0.187).rotation.z = (i + j) % 2 ? 0.69 : -0.69
    }
  // Drip sill and recessed shadow line at the kitchen ribbon window.
  box(g, m.stone, -3.4, 1.277, -5.021, 4.933, 0.073, 0.242, 0.007)
  box(g, m.frame, -3.4, 2.044, -5.039, 4.943, 0.044, 0.274)
}
function entry(g: CostaObject3D) {
  const portal = group(g, 'Pivot entrance', 0.7, 0.33, 3.82)
  for (const s of [-1, 1]) {
    box(portal, m.travertine, s * 0.888, 1.61, 0, 0.324, 3.22, 0.35)
    box(portal, m.frame, s * 0.7, 1.33, 0, 0.06, 2.66, 0.18)
  }
  windowBay(portal, 0, 0, 1.4, 2.64, 3.22, 1)
  const leaf = group(portal, 'Oak leaf', 0.635, 0, 0, -pi / 2)
  box(leaf, m.walnut, -0.615, 1.324, 0, 1.34, 2.632, 0.083, 0.009)
  for (let j = 0; j < 10; j++)
    for (const s of [-1, 1])
      box(leaf, j % 4 ? m.oak : m.timber, -1.218 + j * 0.134, 1.324, s * 0.046, 0.128, 2.615, 0.014)
  for (const s of [-1, 1]) {
    for (const y of [0.64, 1.58]) box(leaf, m.brass, -1.15, y, s * 0.096, 0.028, 0.032, 0.09)
    box(leaf, m.brass, -1.15, 1.11, s * 0.145, 0.036, 1.08, 0.04, 0.006)
  }
  for (const x of [-0.89, 0.89]) {
    box(portal, m.frame, x, 1.57, 0.201, 0.135, 0.43, 0.075, 0.008)
    box(portal, m.lamp, x, 1.57, 0.247, 0.065, 0.335, 0.026)
  }
  vase(portal, -1.52, 0, 0.57, m.clay, 1.84, 6)
  vase(portal, -1.13, 0, 0.8, m.basalt, 1.18)
}
function greatRoom(g: CostaObject3D) {
  windowBay(g, -3.8, 3.82, 6.9, 0.33, 3.55, 4, 0, true)
  windowBay(g, -7.18, 3.035, 1.57, 0.33, 3.55, 1, -pi / 2)
  windowBay(g, -7.18, -2.275, 2.85, 0.33, 3.55, 2, -pi / 2)
  box(g, m.wall, -7.18, 1.94, -4.28, 0.18, 3.22, 1.16)
  // A floating hearth inset in an exterior stone chimney.
  const chimney = group(g, 'Chimney', -7.19, 0, 0.7, pi / 2)
  box(chimney, m.basalt, 0, 2.67, -0.12, 3.1, 4.7, 0.36)
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 4; i++)
      box(
        chimney,
        (i + j) % 3 ? m.travertine : m.stone,
        (i - 1.5) * 0.775,
        0.626 + j * 0.585,
        -0.328,
        0.768,
        0.578,
        0.064,
      )
  box(chimney, m.basalt, 0, 5.05, -0.048, 3.18, 0.08, 0.69, 0.014)
  box(chimney, m.travertine, 0, 2.76, 0.145, 3.09, 3.46, 0.22)
  box(chimney, m.stone, 0, 0.557, 0.266, 3.1, 0.125, 0.54, 0.018)
  for (const x of [-1.31, 1.31]) box(chimney, m.travertine, x, 0.826, 0.14, 0.478, 0.412, 0.22)
  box(chimney, m.dark, 0, 0.824, 0.069, 2.15, 0.413, 0.046)
  box(chimney, m.frame, 0, 0.63, 0.19, 2.1, 0.024, 0.29)
  for (let i = 0; i < 7; i++)
    beam(
      chimney,
      i % 2 ? m.walnut : m.oak,
      [-1 + i * 0.266, 0.679, 0.147],
      [-0.71 + i * 0.266, 0.697, 0.264],
      0.043,
      0.057,
    )
  artwork(chimney, 0, 2.393, 0.28, 1.45, 1.88, 1)

  // Rear splashback, ribbon window and exit to the garden.
  box(g, m.wall, -4.095, 0.815, -4.865, 6.19, 0.97, 0.17)
  box(g, m.wall, -4.095, 2.775, -4.865, 6.19, 1.55, 0.17)
  box(g, m.wall, -6.495, 1.65, -4.865, 1.39, 0.7, 0.17)
  windowBay(g, -3.4, -4.86, 4.8, 1.3, 2, 4, pi)
  windowBay(g, 0.31, -4.86, 2.62, 0.33, 3.55, 2, pi, true)
  for (const x of [-7.18, -0.35]) box(g, m.frame, x, 1.94, 3.82, 0.126, 3.22, 0.126)
}
// Surface-mounted sliding doors open clear of the fitted furniture.
function slidingDoor(g: CostaObject3D, x: number, z: number, yaw: number, park: number, face: number) {
  const wall = group(g, 'Sliding door', x, 0.33, z, yaw)
  for (const s of [-1, 1]) box(wall, m.oak, s * 0.55, 1.18, 0, 0.055, 2.36, 0.194)
  box(wall, m.wall, 0, 2.79, 0, 1.15, 0.86, 0.16)
  box(wall, m.oak, 0, 2.345, 0, 1.16, 0.067, 0.19)
  box(wall, m.walnut, park * 0.48, 2.29, face * 0.125, 2.11, 0.033, 0.041)
  box(wall, m.timber, park * 0.965, 1.144, face * 0.121, 1.11, 2.26, 0.045, 0.008)
  for (const s of [-1, 1]) {
    box(wall, m.brass, park * 0.48, 1, face * 0.121 + s * 0.025, 0.055, 0.218, 0.009)
    box(wall, m.frame, park * 0.48, 1, face * 0.121 + s * 0.031, 0.034, 0.195, 0.009)
  }
}
// Ribbed curtains with continuous folds, tucked clear of the glazed opening.
function curtain(g: CostaObject3D, x: number, z: number) {
  const linen = m.linen.clone()
  linen.name = 'Sheer drapery'
  linen.side = T.DoubleSide
  const folds = new T.PlaneGeometry(0.608, 3.052, 56, 6)
  const p = folds.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = (p.getX(i) * pi * 16) / 0.608,
      f = 0.5 - p.getY(i) / 3.052
    p.setXYZ(
      i,
      p.getX(i) * (1 + 0.16 * f),
      p.getY(i) - 0.014 * f * Math.cos(a),
      (0.042 + 0.024 * f) * Math.sin(a + 0.08 * f),
    )
  }
  folds.computeVertexNormals()
  mesh(g, linen, folds, x, 1.581, z)
  beam(g, m.brass, [x - 0.344, 3.127, z], [x + 0.344, 3.127, z], 0.013)
}

function privateWing(g: CostaObject3D) {
  const fitted = group(g, 'Fixed finishes', 0, 0.33, 0)
  for (const x of [2.766, 6.724]) curtain(fitted, x, 4.146)
  const wall = group(fitted, 'Prints', 4.79, 0, -1.872, pi / 2)
  for (const s of [-1, 1]) artwork(wall, 0.502 * s, 1.612, 0, 0.814, 1.117, s > 0 ? 1 : 0)

  // Openings in the hall lead to bath and bedroom, joined in turn to the study.
  for (const [z0, z1] of [
    [-4.95, -1.895],
    [-0.745, 0.405],
    [1.555, 4.85],
  ] as const)
    box(g, m.wall, 1.7, 1.94, (z1 + z0) / 2, 0.16, 3.22, z1 - z0)
  slidingDoor(g, 1.7, -1.32, pi / 2, 1, -1)
  slidingDoor(g, 1.7, 0.98, -pi / 2, 1, 1)
  box(g, m.wall, 3.8025, 1.94, 0, 4.045, 3.22, 0.16)
  slidingDoor(g, 6.4, 0, 0, -1, -1)
  box(g, m.wall, 7.095, 1.94, 0, 0.24, 3.22, 0.16)
  box(g, m.wall, 4.68, 1.94, -2.515, 0.16, 3.22, 4.87)
  box(g, m.wall, 3.19, 1.47, -4.865, 2.82, 2.28, 0.17)
  windowBay(g, 3.19, -4.865, 2.82, 2.61, 3.55, 3, pi)
  windowBay(g, 5.96, -4.865, 2.44, 0.33, 3.55, 2, pi)
  windowBay(g, 7.18, -3.98, 1.77, 0.33, 3.55, 1, pi / 2)
  box(g, m.wall, 7.19, 1.94, -0.448, 0.18, 3.22, 5.294)
  windowBay(g, 7.18, 3.295, 2.19, 0.33, 3.55, 2, pi / 2)
  windowBay(g, 4.48, 4.39, 5.4, 0.33, 3.55, 4, 0, true)
  for (const x of [1.797, 7.19]) box(g, m.shell, x, 1.94, 4.605, 0.204, 3.22, 1.03)
  // Louver screens slide on bronze tracks beside the bedroom terrace.
  for (const y of [0.385, 3.495]) box(g, m.frame, 4.49, y, 4.83, 5.21, 0.078, 0.212)
  for (const [x, n] of [
    [1.995, 11],
    [5.7, 9],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const fin = box(g, i % 4 ? m.oak : m.timber, x + 0.16 * i, 1.94, 4.83, 0.071, 3.04, 0.207, 0.005)
      fin.rotation.y = -0.44
    }
  }
}
function roofs(g: CostaObject3D) {
  windowBay(g, -3.765, 3.82, 6.83, 3.55, 4.45, 5)
  windowBay(g, -3.765, -4.86, 6.83, 3.55, 4.45, 5, pi)
  windowBay(g, -7.18, 3.035, 1.57, 3.55, 4.45, 1, -pi / 2)
  windowBay(g, -7.18, -2.855, 4.01, 3.55, 4.45, 3, -pi / 2)
  windowBay(g, -0.35, -0.52, 8.68, 3.55, 4.45, 6, pi / 2)
  // Warm soffits below two thin floating concrete roof planes.
  for (const [x, y, z, w, d] of [
    [-4, 4.45, -0.47, 7.8, 10.86],
    [3.775, 3.55, -0.18, 8.25, 10.84],
  ] as const) {
    box(g, m.shell, x, y + 0.166, z, w, 0.252, d, 0.022)
    box(g, m.basalt, x, y + 0.305, z, w - 0.096, 0.027, d - 0.096, 0.01)
    box(g, m.walnut, x, y + 0.022, z, w - 0.073, 0.037, d - 0.073)
    box(g, m.wall, x, y + 0.009, z, w - 0.21, 0.018, d - 0.21)
    for (const s of [-1, 1]) {
      box(g, m.stone, x, y + 0.37, z + s * (d / 2 - 0.112), w - 0.144, 0.128, 0.091)
      box(g, m.stone, x + s * (w / 2 - 0.118), y + 0.37, z, 0.091, 0.128, d - 0.3)
      box(g, m.frame, x, y + 0.332, z + s * (d / 2 - 0.25), w - 0.45, 0.032, 0.048)
    }
    for (let i = 0; i < 42; i++) {
      const px = x + ((i - 20.5) * (w - 0.24)) / 42
      for (const s of [-1, 1])
        box(g, m.oak, px, y - 0.009, z + s * (d / 2 - 0.599), (w - 0.24) / 42 - 0.006, 0.028, 0.947)
    }
  }
  for (let i = 0; i < 7; i++) box(g, m.timber, -6.83 + i * 1.021, 4.39, -0.52, 0.091, 0.12, 8.62, 0.005)
  for (const [x, top] of [
    [-7.35, 4.45],
    [7.37, 3.55],
  ] as const) {
    cyl(g, m.frame, x, (top + 0.33) / 2, -4.82, 0.044, top - 0.33)
    for (const y of [0.49, 1.91, 3.34]) box(g, m.frame, x, y, -4.82, 0.344, 0.044, 0.102)
    cyl(g, m.frame, x, top - 0.051, -4.82, 0.054, 0.102, 0.11)
  }
  // Recessed downlights, plus a pair of brass and opal pendant fixtures.
  for (const x of [0.76, 2.68, 4.91, 6.51])
    for (const z of [-3.71, -1.37, 1.81, 3.39, 4.68]) {
      cyl(g, m.frame, x, 3.524, z, 0.081, 0.023)
      cyl(g, m.lamp, x, 3.51, z, 0.064, 0.012)
    }
  for (const x of [-5.67, -3.82]) {
    cyl(g, m.frame, x, 4.416, -2.59, 0.062, 0.072)
    cyl(g, m.frame, x, 3.385, -2.59, 0.008, 2, 0.008, 6)
  }
  box(g, m.brass, -4.745, 2.428, -2.59, 2.442, 0.113, 0.095, 0.012)
  box(g, m.lamp, -4.745, 2.367, -2.59, 2.41, 0.018, 0.077)
  for (let i = 0; i < 3; i++) {
    const x = -0.4 + 0.205 * Math.cos((2 * pi * i) / 3),
      z = -2.55 + 0.205 * Math.sin((2 * pi * i) / 3)
    const y = 2.305 + i * 0.215,
      top = x < -0.35 ? 4.45 : 3.55
    cyl(g, m.frame, x, top - 0.048, z, 0.057, 0.096)
    cyl(g, m.frame, x, (top + y) / 2, z, 0.006, top - y, 0.006, 6)
    cyl(g, m.brass, x, y + 0.156, z, 0.038, 0.105)
    globe(g, x, y, z, 0.145)
  }
}
export function shell(g: CostaObject3D) {
  const foundation = group(g, 'Terraces and tile')
  plinth(foundation)
  greatRoom(group(g, 'Salon and stone hearth'))
  privateWing(group(g, 'Bedroom and study wing'))
  exterior(group(g, 'Solar screens and stonework'))
  entry(group(g, 'Entry and pivot door'))
  roofs(group(g, 'Roof and lighting'))
  floor(foundation)
}
