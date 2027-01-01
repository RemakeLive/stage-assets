import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import {
  group,
  box,
  cyl,
  lathe,
  beam,
  curve,
  bottle,
  disc,
  ring,
  m,
  sides,
  seq,
  PI,
  cos,
  sin,
} from './nido-bath-kit.mjs'

function tray(g:CostaObject3D, compact:CostaDetail) {
  // The floor falls towards the recessed linear grate near the back.
  box(g, m.stone, 0, 0.017, 0.575, 1.4, 0.034, 1.15, compact ? 0 : 0.005)
  box(g, m.stone, 0, 0.042, 0.121, 1.386, 0.018, 0.242)
  const wedge = box(g, m.stone, 0, 0.042, 0.723, 1.386, 0.018, 0.83)
  const p = wedge.geometry.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + (0.018 * (p.getZ(i) + 0.415)) / 0.83)
  wedge.geometry.computeVertexNormals()
  for (const s of sides) {
    box(g, m.stone, 0.578 * s, 0.042, 0.275, 0.23, 0.018, 0.068)
    box(g, m.stone, 0.674 * s, 0.047, 0.573, 0.05, 0.031, 1.141)
  }
  box(g, m.dark, 0, 0.04, 0.275, 0.927, 0.014, 0.067)
  box(g, m.trim, 0, 0.048, 0.275, 0.906, 0.004, 0.044)
  if (!compact) {
    for (const z of [0.259, 0.275, 0.291])
      for (const x of seq(13, -0.413, 0.413)) box(g, m.dark, x, 0.0505, z, 0.047, 0.0015, 0.004)
    for (const s of sides) box(g, m.brass, 0, 0.049, 0.275 + s * 0.029, 0.926, 0.004, 0.003)
  }
  box(g, m.brass, 0, 0.051, 1.143, 1.387, 0.038, 0.012)
  box(g, m.trim, 0, 0.048, 1.149, 1.386, 0.026, 0.002)
}

function surround(g:CostaObject3D, compact:CostaDetail) {
  box(g, m.dark, 0, 1.192, 0.016, 1.397, 2.316, 0.032)
  const nx = compact ? 10 : 14,
    ny = compact ? 5 : 8,
    w = 1.396 / nx,
    h = 2.298 / ny
  const ink = [m.petrol, m.petrol, m.accent, m.petrol, m.deep, m.petrol, m.petrol, m.accent]
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const a = (i * 13 + j * 23 + i * j * 3 + i * i * 5 + j * j * 2) % ink.length
      const tile = box(
        g,
        ink[a],
        w * (i + 0.5) - 0.698,
        0.051 + h * (j + 0.5),
        0.038,
        w - 0.0035,
        h - 0.0035,
        0.013,
      )
      if (!compact) tile.rotation.y = (a - 3) * 0.0022
    }
  box(g, m.brass, 0, 2.345, 0.035, 1.4, 0.01, 0.042)
  // Independent fixed sidelights. Front opening is 773 mm wide on the right.
  for (const s of sides) {
    const x = s * 0.684
    box(g, m.screen, x, 1.154, 0.585, 0.011, 2.16, 1.068)
    box(g, m.brass, x, 0.071, 0.585, 0.032, 0.025, 1.077)
    box(g, m.brass, x, 1.154, 0.058, 0.032, 2.176, 0.025)
    box(g, m.edge, x, 1.154, 1.119, 0.012, 2.16, 0.004)
    box(g, m.edge, x, 2.233, 0.585, 0.012, 0.003, 1.068)
    for (const y of [0.222, 2.097]) {
      box(g, m.brass, x, y, 0.088, 0.03, 0.062, 0.081, compact ? 0 : 0.003)
      if (!compact) beam(g, m.trim, [x - 0.0155 * s, y, 0.1], [x + 0.0155 * s, y, 0.1], 0.006, 0.006, 8)
    }
    box(g, m.brass, x, 2.189, 0.934, 0.03, 0.071, 0.042)
    box(g, m.brass, x, 2.189, 0.069, 0.031, 0.078, 0.052)
    beam(g, m.brass, [x, 2.189, 0.069], [x, 2.189, 0.934], 0.01, 0.01, compact ? 6 : 12)
  }
  const a = -0.681,
    b = -0.112,
    x = (a + b) * 0.5
  box(g, m.screen, x, 1.154, 1.129, b - a, 2.16, 0.011)
  box(g, m.edge, x, 2.233, 1.129, b - a, 0.003, 0.013)
  box(g, m.brass, x, 0.076, 1.129, b - a + 0.02, 0.021, 0.03)
  box(g, m.brass, b, 1.154, 1.129, 0.011, 2.16, 0.016)
  for (const y of [0.205, 2.114]) {
    box(g, m.brass, a + 0.019, y, 1.128, 0.067, 0.052, 0.023)
    box(g, m.brass, a, y, 1.099, 0.023, 0.052, 0.076)
    if (!compact) disc(g, m.trim, a + 0.038, y, 1.141, 0.006, 0.004, 8)
  }
}

function sprays(g:CostaObject3D, compact:CostaDetail) {
  const head = group(g, 'Rain plate', -0.178, 2.065, 0.594)
  disc(g, m.brass, -0.178, 2.192, 0.064, 0.051, 0.04, compact ? 10 : 20)
  curve(
    g,
    m.brass,
    [
      [-0.178, 2.192, 0.071],
      [-0.178, 2.192, 0.362],
      [-0.178, 2.192, 0.512],
      [-0.178, 2.179, 0.576],
      [-0.178, 2.145, 0.594],
      [-0.178, 2.065, 0.594],
    ],
    0.014,
    compact ? 8 : 17,
  )
  cyl(head, m.trim, 0, 0.031, 0, 0.021, 0.041, 0.02, compact ? 8 : 16)
  const plate = compact
    ? [
        [0, -0.014],
        [0.172, -0.014],
        [0.172, 0.004],
        [0.038, 0.026],
        [0, 0.026],
      ]
    : [
        [0, -0.014],
        [0.167, -0.014],
        [0.175, -0.008],
        [0.176, 0.003],
        [0.171, 0.01],
        [0.092, 0.014],
        [0.036, 0.028],
        [0, 0.028],
      ]
  lathe(head, m.brass, 0, 0, 0, plate, compact ? 14 : 32)
  cyl(head, m.trim, 0, -0.014, 0, 0.158, 0.004, 0.158, compact ? 12 : 28)
  if (compact) {
    for (const a of seq(12, 0, 2 * PI).slice(1))
      cyl(head, m.glacier, 0.118 * cos(a), -0.017, 0.118 * sin(a), 0.006, 0.005, 0.005, 4)
  } else {
    for (let i = 1; i <= 5; i++) {
      const count = 5 * i
      for (let j = 0; j < count; j++) {
        const a = (j * 2 * PI) / count + i * 0.35
        cyl(head, m.glacier, 0.029 * i * cos(a), -0.017, 0.029 * i * sin(a), 0.004, 0.005, 0.003, 5)
      }
    }
  }
  if (!compact) {
    ring(head, m.brass, 0, -0.015, 0, 0.077, 0.0021, 28).rotation.x = PI / 2
    ring(head, m.brass, 0, -0.015, 0, 0.132, 0.0021, 28).rotation.x = PI / 2
    cyl(head, m.brass, 0, -0.016, 0, 0.014, 0.004, 0.014, 16)
  }
  // Adjustable handset and flexible return loop with crimp collars.
  const slide = group(g, 'Slide rail', 0.204, 0, 0.126)
  for (const y of [0.912, 1.799]) {
    disc(slide, m.brass, 0, y, -0.044, 0.027, 0.074, compact ? 7 : 12)
    cyl(slide, m.trim, 0, y, 0, 0.016, 0.053, 0.016, compact ? 8 : 12)
  }
  cyl(slide, m.brass, 0, 1.356, 0, 0.011, 0.963, 0.011, compact ? 8 : 14)
  cyl(slide, m.trim, 0, 1.476, 0, 0.02, 0.081, 0.02, compact ? 7 : 14)
  beam(slide, m.brass, [0, 1.476, 0], [0.073, 1.476, 0.043], 0.016, 0.016, compact ? 6 : 12)
  const wand = group(slide, 'Hand shower', 0.073, 1.476, 0.043)
  wand.rotation.x = 0.264
  cyl(wand, m.brass, 0, 0.028, 0, 0.015, 0.218, 0.012, compact ? 8 : 14)
  disc(wand, m.brass, 0, 0.172, 0, 0.052, 0.029, compact ? 10 : 22)
  disc(wand, m.pearl, 0, 0.172, 0.015, 0.046, 0.004, compact ? 9 : 20)
  if (!compact) {
    ring(wand, m.trim, 0, 0.172, 0.017, 0.041, 0.002)
    for (let i = 0; i < 14; i++) {
      const t = (i * PI) / 7
      disc(wand, m.deep, 0.034 * sin(t), 0.172 + 0.034 * cos(t), 0.017, 0.0028, 0.0028, 6)
    }
  }
  cyl(wand, m.trim, 0, -0.086, 0, 0.012, 0.039, 0.012, compact ? 6 : 12)
  disc(slide, m.brass, -0.117, 0.958, -0.052, 0.027, 0.061, compact ? 8 : 16)
  cyl(slide, m.trim, -0.117, 0.93, -0.027, 0.012, 0.042, 0.012, compact ? 6 : 12)
  curve(
    slide,
    m.trim,
    [
      [0.073, 1.376, 0.016],
      [0.066, 1.26, 0.005],
      [0.077, 0.783, 0.058],
      [0.052, 0.51, 0.102],
      [-0.061, 0.429, 0.123],
      [-0.147, 0.519, 0.116],
      [-0.126, 0.819, 0.019],
      [-0.117, 0.913, -0.027],
    ],
    0.007,
    compact ? 12 : 37,
  )
}

function hardware(g:CostaObject3D, compact:CostaDetail) {
  const tap = group(g, 'Thermostat', -0.17, 1.063, 0.044)
  box(tap, m.trim, 0, 0, 0.008, 0.331, 0.131, 0.016, compact ? 0 : 0.008)
  box(tap, m.brass, 0, 0, 0.017, 0.324, 0.123, 0.009, compact ? 0 : 0.004)
  for (const x of [-0.103, 0, 0.103]) {
    disc(tap, m.trim, x, 0, 0.026, 0.034, 0.016, compact ? 8 : 18)
    disc(tap, m.brass, x, 0, 0.06, 0.031, 0.058, compact ? 8 : 18)
    box(tap, m.dark, x, 0.022, 0.09, 0.003, 0.011, 0.003)
    if (!compact) {
      ring(tap, m.trim, x, 0, 0.082, 0.031, 0.0015, 18)
      for (let j = -2; j <= 2; j++) {
        const t = j * 0.479
        disc(tap, m.deep, x + 0.048 * sin(t), 0.048 * cos(t), 0.021, 0.002, 0.003, 6)
      }
    }
  }
  const niche = group(g, 'Shower shelf', 0.475, 1.237, 0.147)
  box(niche, m.stone, 0, 0, 0, 0.337, 0.027, 0.196, compact ? 0 : 0.006)
  for (const s of sides) {
    box(niche, m.brass, s * 0.13, -0.035, -0.092, 0.023, 0.113, 0.021)
    box(niche, m.brass, s * 0.13, -0.018, 0, 0.023, 0.014, 0.19)
    box(niche, m.brass, s * 0.13, 0.04, 0.094, 0.009, 0.073, 0.009)
  }
  box(niche, m.brass, 0, 0.076, 0.094, 0.324, 0.009, 0.009)
  bottle(niche, -0.093, 0.014, -0.018, 1.041, m.pearl, compact, true)
  bottle(niche, 0.005, 0.014, -0.017, 0.914, m.soap, compact)
  bottle(niche, 0.092, 0.014, -0.007, 0.802, m.glacier, compact)
}

export function shower(root:CostaGroup, compact:CostaDetail=false) {
  tray(group(root, 'Sloped tray and drain'), compact)
  surround(group(root, 'Glazed surround'), compact)
  const fittings = group(root, 'Shower column')
  sprays(fittings, compact)
  hardware(fittings, compact)
}
