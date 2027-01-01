import type { Detail as CostaDetail } from '../../sdk/shared/types.mjs'
import type { Object3D as CostaObject3D } from 'three'
// Each cassette occupies a 4 m bay and one 3.2 m rise. The local origin is
// the front edge of the interior slab at floor level. The apron is below it.
import { box, post, group, sweep, offset, cap, halfPi } from './urban-kit.mjs'
import {
  stone,
  ivory,
  clay,
  terracotta,
  teal,
  brass,
  dusk,
  cool,
  blind,
  sage,
  sky,
  glass,
  jade,
  lamp,
  pane,
  drape,
  trough,
  cascade,
} from './patio-upper-kit.mjs'

function casement(g: CostaObject3D, type: string, lite?: CostaDetail) {
  const warm = type === 'veil' || type === 'winter'
  const niche = type === 'niche'
  const sill = niche ? 0.67 : 0
  const lintel = niche ? 2.49 : 2.61
  const width = niche ? 2.88 : 3.48
  const y = (sill + lintel) / 2,
    h = lintel - sill
  const edge = width / 2
  const paint = niche ? terracotta : ivory
  if (lite === 'distant') {
    box(g, paint, 0, 1.495, -0.11, 4, 2.99, 0.18)
    box(g, warm ? dusk : sky, 0, y, -0.01, width, h, 0.04)
    box(g, teal, 0, y, 0.012, 0.072, h, 0.03)
    return
  }
  for (const s of [-1, 1]) {
    box(g, paint, (s * (2 + edge)) / 2, 1.495, -0.1, 2 - edge, 2.99, 0.2)
    if (!lite) box(g, stone, s * 1.978, 1.495, 0.015, 0.042, 2.99, 0.03)
  }
  box(g, paint, 0, (2.99 + lintel) / 2, -0.1, width, 2.99 - lintel, 0.2)
  if (niche) box(g, paint, 0, sill / 2, -0.1, width, sill, 0.2)
  // A shallow shadow box behind the glass keeps the apartment private
  // without revealing a hollow shell through the opposite facade.
  box(g, warm ? dusk : cool, 0, y, -0.853, width + 0.02, h, 0.046)
  if (!lite) {
    for (const s of [-1, 1]) {
      box(g, warm ? dusk : cool, s * (edge + 0.015), y, -0.504, 0.032, h, 0.671)
      box(g, teal, s * (edge - 0.029), y, -0.083, 0.058, h, 0.115)
    }
    const w = niche ? 0.89 : warm ? 0.56 : 0.73
    drape(g, -edge + w / 2 + 0.048, sill + 0.056, -0.29, w, h - 0.128, 13, niche ? sage : blind)
    drape(g, edge - w * 0.346 - 0.073, sill + 0.057, -0.294, w * 0.72, h - 0.13, 11)
    if (warm) {
      post(g, teal, -0.308, 2.367, -0.47, 0.011, 0.521, 5)
      post(g, lamp, -0.308, 2.078, -0.47, 0.188, 0.156, 10, 0.267)
    } else {
      box(g, blind, 0, lintel - 0.183, -0.211, width - 0.095, 0.356, 0.022)
      box(g, brass, 0, lintel - 0.364, -0.21, width - 0.087, 0.021, 0.032)
    }
  } else {
    box(g, blind, warm ? -1.01 : 0.81, y, -0.271, 0.683, h - 0.14, 0.018)
  }
  if (!lite) {
    // A low relief print behind the curtains gives parallax to the bay.
    if (type !== 'veil') {
      const x = type === 'niche' ? -0.345 : 0.534
      box(g, teal, x, 1.478, -0.804, 0.841, 0.923, 0.063)
      box(g, blind, x, 1.478, -0.768, 0.799, 0.883, 0.013)
      post(
        g,
        warm ? terracotta : clay,
        x + (warm ? 0.164 : -0.128),
        1.628,
        -0.756,
        0.173,
        0.011,
        14,
      ).rotation.x = halfPi
      box(g, niche ? terracotta : sage, x, 1.237, -0.751, 0.753, 0.278, 0.019)
      for (let i = 0; i < 4; i++)
        box(g, teal, x + (warm ? -0.286 : 0.025) + 0.076 * i, 1.41, -0.721, 0.031, 0.611, 0.013)
    }
    if (type === 'arc' || niche) {
      box(g, teal, 0, lintel + 0.103, 0.011, width + 0.073, 0.038, 0.067)
      box(g, brass, 0, lintel + 0.091, 0.051, width + 0.077, 0.013, 0.015)
    }
  }
  if (type === 'winter') return
  pane(g, glass, 0, y, -0.082, width - 0.04, h - 0.075)
  for (const py of [sill + 0.031, lintel - 0.031]) box(g, teal, 0, py, -0.081, width, 0.062, 0.134)
  for (const x of [-width / 6, width / 6]) {
    box(g, teal, x, y, -0.074, 0.049, h, 0.107)
    if (!niche && !lite) box(g, brass, x, 1.091, 0.01, 0.026, 0.361, 0.063)
  }
}

function curve(w: number, d: number, r: number, n: number) {
  const edge = w / 2
  const path = [[-edge, 0, -1, 0]]
  for (const s of [-1, 1])
    for (let i = 0; i <= n; i++) {
      const angle = (s < 0 ? i / n - 1 : i / n) * halfPi
      const x = Math.sin(angle),
        z = Math.cos(angle)
      path.push([s * (edge - r) + r * x, d - r + r * z, x, z])
    }
  path.push([edge, 0, 1, 0])
  return path
}

// Carry a rolled drip edge, laminated balustrade and brass handrail around
// matching radii. Avoid coincident back caps against the building slab.
function round(g: CostaObject3D, winter: boolean, lite?: CostaDetail) {
  const d = winter ? 0.91 : 1.39
  const w = winter ? 3.45 : 3.914
  if (lite === 'distant') {
    box(g, stone, 0, -0.102, d / 2, w, 0.204, d)
    box(
      g,
      winter ? dusk : sky,
      0,
      winter ? 1.31 : 0.54,
      d * 0.51,
      w - 0.11,
      winter ? 2.62 : 1.08,
      d * 0.94,
    )
    if (winter) box(g, terracotta, 0, 2.766, d / 2, w, 0.296, d)
    else box(g, jade, 0.88, 1.037, d - 0.312, 1.29, 0.365, 0.357)
    for (const x of [-0.533, 0.533])
      box(g, teal, x, winter ? 1.31 : 0.54, d * 0.981, 0.043, winter ? 2.62 : 1.08, 0.039)
    box(g, brass, 0, winter ? 2.583 : 1.086, d * 0.973, w - 0.052, 0.064, 0.084)
    return
  }
  const path = curve(w, d, winter ? 0.55 : 0.459, lite ? 2 : 5)
  sweep(g, stone, path, [
    [-0.026, -0.208],
    [0, -0.172],
    [0, -0.014],
    [-0.014, 0],
  ])
  cap(g, stone, offset(path, -0.014), 0, true)
  cap(g, stone, offset(path, -0.026), -0.208, false)
  const p = offset(path, -0.078)
  const top = winter ? 2.57 : 1.094
  sweep(g, glass, p, [
    [0, 0.054],
    [0, top],
  ])
  sweep(g, teal, p, [
    [-0.046, 0.001],
    [0.046, 0.001],
    [0.046, 0.094],
    [-0.046, 0.094],
    [-0.046, 0.001],
  ])
  sweep(g, winter ? teal : brass, p, [
    [-0.027, top - 0.047],
    [0.027, top - 0.047],
    [0.027, top],
    [-0.027, top],
    [-0.027, top - 0.047],
  ])
  if (winter) {
    sweep(g, terracotta, path, [
      [0, 2.57],
      [0, 2.955],
    ])
    cap(g, terracotta, path, 2.57, false)
    cap(g, terracotta, path, 2.955, true)
    if (!lite)
      sweep(g, brass, path, [
        [0.002, 2.627],
        [0.002, 2.655],
      ])
  }
  const straight = w / 2 - (winter ? 0.55 : 0.459)
  for (const x of lite ? [0] : [-straight, 0, straight]) {
    box(g, teal, x, top / 2, d - 0.076, winter ? 0.048 : 0.027, top, 0.061)
  }
  if (!lite) {
    for (const s of [-1, 1]) box(g, teal, s * (w / 2 - 0.078), top / 2, 0.044, 0.069, top, 0.084)
    sweep(g, brass, path, [
      [0.001, -0.163],
      [0.001, -0.146],
    ])
  }
  if (!winter) {
    if (lite) {
      box(g, stone, 0.801, 0.267, d - 0.378, 1.521, 0.534, 0.386)
      box(g, jade, 0.8, 0.692, d - 0.373, 1.336, 0.36, 0.426)
      box(g, sage, -0.914, 0.224, 0.49, 0.87, 0.448, 0.593)
    } else {
      trough(g, 0.706, 0, d - 0.394, 1.55, 0.535, 24)
      cascade(g, 0.699, 0.505, d - 0.189, 1.133, 0.322)
      for (let i = 0; i < 7; i++) box(g, clay, -1.357 + i * 0.118, 0.191, 0.759, 0.102, 0.337, 0.035)
      box(g, stone, -0.988, 0.197, 0.466, 0.88, 0.394, 0.563)
      box(g, sage, -0.988, 0.423, 0.466, 0.91, 0.072, 0.582)
      box(g, blind, -1.291, 0.571, 0.33, 0.24, 0.302, 0.16).rotation.x = -0.21
    }
  } else if (lite) {
    box(g, clay, 0.19, 0.226, 0.347, 1.704, 0.452, 0.567)
  } else {
    box(g, clay, 0.19, 0.226, 0.347, 1.704, 0.452, 0.567)
    box(g, sage, 0.19, 0.534, 0.172, 1.696, 0.398, 0.194)
    box(g, blind, -0.37, 0.61, 0.292, 0.316, 0.315, 0.179).rotation.z = 0.25
    trough(g, -1.251, 0, 0.186, 0.528, 0.583, 14)
    box(g, terracotta, 0.716, 0.676, 0.305, 0.359, 0.37, 0.182).rotation.z = -0.18
    box(g, brass, 0.19, 0.145, 0.634, 1.728, 0.027, 0.017)
    for (const s of [-1, 1]) box(g, teal, s * 1.552, 1.32, 0.388, 0.039, 2.482, 0.069)
    for (let i = 0; i < 11; i++) box(g, clay, -0.905 + i * 0.181, 2.763, d + 0.006, 0.126, 0.141, 0.019)
  }
}

function veil(g: CostaObject3D, lite?: CostaDetail) {
  box(g, stone, 0, -0.104, 0.66, 3.89, 0.208, 1.32)
  if (lite === 'distant') {
    box(g, terracotta, -1.192, 1.495, 1.219, 1.425, 2.99, 0.157)
    box(g, teal, 0.69, 0.541, 1.241, 2.418, 1.082, 0.057)
    box(g, brass, 0.69, 1.086, 1.248, 2.418, 0.059, 0.078)
    for (let i = 0; i < 4; i++) box(g, clay, -1.697 + i * 0.33, 1.495, 1.317, 0.083, 2.99, 0.071)
    return
  }
  // Pivoting sun fins in top and bottom tracks.
  const n = lite ? 5 : 10
  for (let i = 0; i < n; i++)
    box(
      g,
      i % 3 ? terracotta : clay,
      -1.887 + ((i + 0.5) * 1.388) / n,
      1.485,
      1.18,
      lite ? 0.144 : 0.065,
      2.96,
      0.2,
    ).rotation.y = -0.491
  for (const y of [0.036, 2.962]) box(g, teal, -1.208, y, 1.182, 1.473, 0.059, 0.159)
  box(g, brass, 0.731, 1.067, 1.237, 2.358, 0.054, 0.059)
  for (const s of [-1, 1]) {
    box(g, teal, s * 1.864, 0.551, 0.591, 0.047, 1.102, 0.055)
    pane(g, glass, s * 1.864, 0.541, 0.603, 1.206, 1.05, s * halfPi)
    box(g, brass, s * 1.864, 1.068, 0.607, 0.059, 0.054, 1.214)
  }
  if (lite) {
    pane(g, glass, 0.689, 0.536, 1.233, 2.32, 1.058)
    box(g, teal, 0.715, 0.074, 1.237, 2.338, 0.065, 0.061)
    box(g, stone, 0.969, 0.731, 0.446, 1.181, 0.049, 0.455)
    return
  }
  box(g, teal, 0.715, 0.074, 1.237, 2.338, 0.065, 0.061)
  for (let i = 0; i <= 21; i++) box(g, teal, -0.433 + i * 0.1095, 0.561, 1.238, 0.025, 0.974, 0.048)
  // A short outdoor writing table and slung chair.
  box(g, stone, 0.969, 0.731, 0.446, 1.181, 0.049, 0.455)
  for (const s of [-1, 1]) {
    box(g, teal, 0.969 + s * 0.512, 0.359, 0.446, 0.034, 0.719, 0.394)
    box(g, teal, 0.971 + s * 0.194, 0.234, 0.878, 0.032, 0.468, 0.324)
  }
  box(g, clay, 0.973, 0.447, 0.878, 0.458, 0.062, 0.405)
  box(g, terracotta, 0.973, 0.653, 1.066, 0.452, 0.402, 0.048).rotation.x = 0.11
  trough(g, 0.614, 0.756, 0.469, 0.432, 0.171, 8)
  box(g, brass, 1.174, 0.781, 0.44, 0.363, 0.041, 0.257)
  box(g, ivory, 1.166, 0.797, 0.438, 0.363, 0.021, 0.254)
  post(g, teal, 1.395, 0.832, 0.493, 0.059, 0.148, 8)
  box(g, brass, -1.197, 0.084, 1.274, 1.434, 0.031, 0.027)
  box(g, brass, -1.197, 2.914, 1.274, 1.434, 0.031, 0.027)
}

function niche(g: CostaObject3D, lite?: CostaDetail) {
  box(g, stone, 0, -0.105, 0.086, 4, 0.209, 0.172)
  box(g, stone, 0, 0.651, 0.297, 3.27, 0.124, 0.615)
  box(g, terracotta, 0, 2.558, 0.288, 3.289, 0.131, 0.607)
  for (const s of [-1, 1]) box(g, terracotta, s * 1.587, 1.601, 0.276, 0.126, 1.822, 0.541)
  if (lite === 'distant') {
    box(g, jade, -0.634, 0.918, 0.323, 1.356, 0.531, 0.348)
    box(g, clay, 1.192, 1.606, 0.458, 0.62, 1.773, 0.161)
    return
  }
  const n = lite ? 4 : 9
  for (let i = 0; i < n; i++)
    box(
      g,
      i % 3 ? clay : terracotta,
      0.721 + (0.789 * (i + 0.5)) / n,
      1.599,
      0.451,
      lite ? 0.12 : 0.045,
      1.779,
      0.168,
    ).rotation.y = 0.71
  if (lite) {
    box(g, jade, -0.607, 1.092, 0.349, 1.243, 0.323, 0.286)
    box(g, stone, -0.605, 0.824, 0.355, 1.36, 0.222, 0.317)
  } else {
    trough(g, -0.661, 0.713, 0.372, 1.358, 0.239, 23)
    cascade(g, -0.672, 0.936, 0.651, 0.97, 0.478)
    for (let i = 0; i < 8; i++) box(g, clay, -1.328 + 0.188 * i, 0.276, 0.009, 0.149, 0.439, 0.032)
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        box(g, i % 2 ? clay : terracotta, s * (1.692 + 0.061 * i), 1.495, 0.022, 0.032, 2.977, 0.048)
    for (const y of [0.727, 2.472]) box(g, brass, 0, y, 0.508, 3.096, 0.032, 0.089)
  }
}

export function panel(type: string) {
  return (root: import('three').Group, lite: import('../../sdk/shared/types.mjs').Detail = false) => {
    const g = group(root, 'Facade cassette')
    casement(g, type, lite)
    if (type === 'arc' || type === 'winter') round(g, type === 'winter', lite)
    else if (type === 'veil') veil(g, lite)
    else niche(g, lite)
  }
}
