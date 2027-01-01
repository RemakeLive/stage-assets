import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Object3D as CostaObject3D,Group as CostaGroup,Material as CostaMaterial} from 'three'
import {
  T,
  group,
  box,
  cyl,
  beam,
  curve,
  mesh,
  lathe,
  vase,
  disc,
  ring,
  vessel,
  bottle,
  m,
  sides,
  seq,
  sin,
  cos,
  PI,
  sheet,
} from './nido-bath-kit.mjs'

// The cabinet back, brass reveal, diffuser, face and mirror use concentric
// arches. Their sill rises by the inset distance while the spring stays fixed.
export function mirror(root:CostaGroup, compact:CostaDetail=false) {
  const width = 0.732,
    r = width / 2,
    spring = 0.623
  const casing = group(root, 'Arched medicine cabinet', 0, 1.19, 0)
  const hinge = group(root, 'Mirror door', -r, 1.19, 0.114)
  const face = group(hinge, 'Rebated front', r)
  function arch(parent:CostaObject3D, mat:CostaMaterial, inset:number, z:number, d:number) {
    const w = r - inset
    const path = new T.Shape()
    path.moveTo(-w, inset)
    path.lineTo(w, inset)
    path.lineTo(w, spring)
    path.absarc(0, spring, w, 0, PI, false)
    path.closePath()
    mesh(
      parent,
      mat,
      new T.ExtrudeGeometry(path, { depth: d, bevelEnabled: false, curveSegments: compact ? 6 : 16 }),
      0,
      0,
      z,
    )
  }
  if (compact) arch(casing, m.wood, 0, 0, 0.114)
  else {
    arch(casing, m.wood, 0, 0, 0.013)
    for (const s of sides) box(casing, m.wood, 0.357 * s, 0.319, 0.061, 0.018, 0.609, 0.098)
    box(casing, m.wood, 0, 0.009, 0.061, 0.732, 0.018, 0.098)
    for (const y of [0.226, 0.446, 0.623]) {
      box(casing, m.wood, 0, y, 0.056, 0.697, 0.014, 0.086)
      box(casing, m.brass, 0, y, 0.102, 0.694, 0.014, 0.006)
    }
    const profile = [
      [r, 0],
      [r, 0.11],
      [r - 0.018, 0.11],
      [r - 0.018, 0],
      [r, 0],
    ]
    for (let i = 0; i < 4; i++)
      sheet(casing, m.wood, seq(28, 0, PI), profile.slice(i, i + 2), (a, [rr, z]) => [
        rr * cos(a),
        spring + rr * sin(a),
        z,
      ])
    for (const y of [0.103, 0.561]) cyl(casing, m.brass, -0.363, y, 0.111, 0.008, 0.064, 0.008, 10)
    bottle(casing, -0.222, 0.233, 0.057, 0.82, m.petrol, false)
    bottle(casing, -0.134, 0.233, 0.057, 0.92, m.pearl, false)
    box(casing, m.glacier, 0.189, 0.274, 0.061, 0.113, 0.081, 0.043, 0.009)
    for (const y of [0.438, 0.615]) box(casing, m.light, 0, y, 0.074, 0.631, 0.004, 0.021)
    for (const s of sides) {
      box(casing, m.pearl, -0.023 + s * 0.073, 0.038, 0.064, 0.127, 0.04, 0.062, 0.006)
      box(casing, m.accent, -0.023 + s * 0.073, 0.066, 0.064, 0.127, 0.016, 0.062, 0.006)
    }
  }
  arch(face, m.brass, 0, 0, 0.021)
  arch(face, m.light, 0.009, 0.021, 0.004)
  arch(face, m.mirror, 0.023, 0.025, 0.004)
  if (!compact) {
    box(face, m.trim, 0.236, 0.015, 0.022, 0.102, 0.028, 0.018, 0.004)
    box(face, m.brass, 0.236, 0.016, 0.037, 0.113, 0.036, 0.012, 0.005)
    ring(face, m.light, 0, 0.083, 0.03, 0.011, 0.0013, 14)
    box(face, m.light, 0, 0.092, 0.031, 0.002, 0.011, 0.001)
  }
}

function sink(g:CostaObject3D, compact:CostaDetail) {
  const n = compact ? 20 : 44
  // The pedestal is narrower at knee height. A ribbed vertical glaze
  // continues around the back to leave the side elevations usable.
  const post = group(g, 'Fluted pier', 0, 0, 0.332)
  const profile = compact
    ? [
        [0, 0.005],
        [0.219, 0.005],
        [0.186, 0.363],
        [0.235, 0.697],
        [0, 0.697],
      ]
    : [
        [0, 0.005],
        [0.213, 0.005],
        [0.224, 0.011],
        [0.226, 0.028],
        [0.211, 0.091],
        [0.188, 0.238],
        [0.182, 0.371],
        [0.186, 0.481],
        [0.202, 0.579],
        [0.235, 0.668],
        [0.241, 0.698],
        [0, 0.698],
      ]
  sheet(post, m.stone, seq(compact ? 20 : 96, 0, PI * 2), profile, (a, [r, h]) => {
    const f = compact || !r ? 0 : 0.0037 * cos(a * 32)
    return [sin(a) * (r + f), h, cos(a) * (0.843 * r + f)]
  })
  cyl(post, m.trim, 0, 0.018, 0, 0.231, 0.036, 0.231, n).scale.z = 0.848
  if (!compact) cyl(post, m.brass, 0, 0.035, 0, 0.232, 0.005, 0.232, n).scale.z = 0.849
  box(g, m.stone, 0, 0.719, 0.319, 1.2, 0.055, 0.638, compact ? 0 : 0.018)
  box(g, m.brass, 0, 0.689, 0.319, 1.177, 0.006, 0.614)
  box(g, m.stone, 0, 0.946, 0.019, 1.185, 0.401, 0.038, compact ? 0 : 0.009)
  box(g, m.brass, 0, 1.149, 0.017, 1.168, 0.006, 0.031)
  for (const s of sides) {
    const side = group(g, 'Smoked oak storage', 0.419 * s, 0.576, 0.291)
    box(side, m.wood, 0, 0, 0, 0.306, 0.219, 0.581, compact ? 0 : 0.012)
    box(side, m.dark, 0, 0.003, 0.291, 0.297, 0.196, 0.011)
    box(side, m.wood, 0, 0, 0.302, 0.294, 0.213, 0.021, compact ? 0 : 0.006)
    if (!compact) {
      for (let k = -6; k <= 6; k++) box(side, m.wood, k * 0.021, 0, 0.313, 0.016, 0.202, 0.004)
    }
    box(side, m.brass, 0, 0.065, 0.327, 0.129, 0.009, 0.013)
    for (const k of sides) box(side, m.trim, k * 0.051, 0.065, 0.317, 0.009, 0.011, 0.018)
  }
  const rows = compact
    ? [
        [0, 0.746, 0],
        [0.201, 0.746, 0.129],
        [0.329, 0.877, 0.217],
        [0.316, 0.887, 0.205],
        [0.252, 0.792, 0.159],
        [0, 0.771, 0],
      ]
    : [
        [0, 0.746, 0],
        [0.172, 0.746, 0.091],
        [0.216, 0.755, 0.129],
        [0.266, 0.777, 0.164],
        [0.308, 0.823, 0.198],
        [0.329, 0.875, 0.217],
        [0.328, 0.885, 0.216],
        [0.322, 0.89, 0.211],
        [0.314, 0.886, 0.202],
        [0.308, 0.873, 0.198],
        [0.282, 0.823, 0.177],
        [0.248, 0.797, 0.156],
        [0.181, 0.778, 0.113],
        [0.074, 0.768, 0.051],
        [0, 0.765, 0],
      ]
  vessel(
    g,
    m.pearl,
    rows.map(([w, h, d]) => [w, h, d, 0.391]),
    n,
    0.836,
  )
  cyl(g, m.dark, 0, 0.769, 0.391, 0.034, 0.007, 0.034, compact ? 10 : 20)
  cyl(g, m.brass, 0, 0.775, 0.391, 0.03, 0.008, 0.029, compact ? 10 : 24)
  if (!compact) {
    cyl(g, m.trim, 0, 0.749, 0.391, 0.185, 0.006, 0.185, 28).scale.z = 0.585
    disc(g, m.trim, 0, 0.858, 0.207, 0.009, 0.008, 10)
  }
}

function faucet(g:CostaObject3D, compact:CostaDetail) {
  const y = 1.055
  for (const s of sides) {
    const x = s * 0.133
    disc(g, m.brass, x, y, 0.008, 0.039, 0.016, compact ? 8 : 22)
    disc(g, m.trim, x, y, 0.025, 0.024, 0.026, compact ? 8 : 16)
    disc(g, m.brass, x, y, 0.056, 0.029, 0.044, compact ? 9 : 20)
    box(g, m.brass, x + 0.028 * s, y + 0.016, 0.071, 0.08, 0.011, 0.013, compact ? 0 : 0.003).rotation.z = s * 0.436
    if (!compact) {
      ring(g, m.trim, x, y, 0.069, 0.029, 0.0019, 18)
      disc(g, s < 0 ? m.clay : m.petrol, x, y, 0.079, 0.004, 0.004, 8)
    }
  }
  disc(g, m.brass, 0, y, 0.008, 0.038, 0.016, compact ? 9 : 24)
  if (!compact) {
    for (const x of [-0.133, 0.133])
      for (const a of seq(15, 0, 2 * PI).slice(1))
        beam(
          g,
          m.trim,
          [x + 0.029 * cos(a), y + 0.029 * sin(a), 0.04],
          [x + 0.029 * cos(a), y + 0.029 * sin(a), 0.057],
          0.0012,
          0.0012,
          4,
        )
  }
  const path = [
    [0, y, 0.014],
    [0, y, 0.164],
    [0, y, 0.244],
    [0, y - 0.009, 0.274],
    [0, y - 0.029, 0.286],
    [0, 0.994, 0.286],
  ]
  curve(g, m.brass, path, 0.015, compact ? 8 : 21)
  cyl(g, m.trim, 0, 0.995, 0.286, 0.016, 0.017, 0.016, compact ? 8 : 16)
  if (!compact) {
    cyl(g, m.dark, 0, 0.987, 0.286, 0.012, 0.003, 0.012, 12)
    ring(g, m.trim, 0, y, 0.024, 0.017, 0.0023)
  }
}

export function basin(root:CostaGroup, compact:CostaDetail=false) {
  sink(group(root, 'Pedestal and washbowl'), compact)
  faucet(group(root, 'Wall mixer', 0, 0, 0.038), compact)
  const care = group(root, 'Toiletries', 0, 0.7465, 0)
  box(care, m.wood, -0.452, 0.011, 0.274, 0.217, 0.022, 0.328, compact ? 0 : 0.01)
  box(care, m.stone, -0.452, 0.024, 0.274, 0.194, 0.006, 0.303)
  bottle(care, -0.488, 0.027, 0.328, 1, m.soap, compact, true)
  bottle(care, -0.411, 0.027, 0.245, 0.829, m.petrol, compact)
  if (!compact) {
    const cup = group(care, 'Brush cup', -0.485, 0.027, 0.179)
    lathe(
      cup,
      m.pearl,
      0,
      0,
      0,
      [
        [0, 0],
        [0.031, 0],
        [0.038, 0.108],
        [0.033, 0.108],
        [0.027, 0.012],
        [0, 0.012],
      ],
      14,
    )
    for (const s of sides) {
      beam(cup, m.wood, [0, 0.023, 0], [0.036 * s, 0.19, 0], 0.005, 0.004, 6)
      box(cup, m.wood, 0.037 * s, 0.195, 0, 0.01, 0.029, 0.007).rotation.z = -0.178 * s
      box(cup, m.pearl, 0.037 * s, 0.196, 0.007, 0.009, 0.023, 0.009).rotation.z = -0.178 * s
    }
    vase(care, 0.434, 0, 0.186, m.petrol, 0.472, 4)
    const plate = lathe(
      care,
      m.glacier,
      0.45,
      0,
      0.424,
      [
        [0, 0],
        [0.055, 0],
        [0.079, 0.021],
        [0.076, 0.028],
        [0.06, 0.013],
        [0, 0.012],
      ],
      18,
    )
    plate.scale.x = 1.273
    box(care, m.clay, 0.45, 0.029, 0.425, 0.103, 0.032, 0.071, 0.015).rotation.y = -0.15
  } else {
    vase(care, 0.434, 0, 0.186, m.petrol, 0.472, 2)
    box(care, m.glacier, 0.45, 0.009, 0.424, 0.162, 0.018, 0.113)
    box(care, m.clay, 0.45, 0.031, 0.425, 0.103, 0.026, 0.071)
    cyl(care, m.glacier, -0.485, 0.081, 0.179, 0.029, 0.108, 0.033, 8)
    for (const s of sides)
      beam(care, m.wood, [-0.485, 0.089, 0.179], [-0.485 + 0.035 * s, 0.22, 0.179], 0.005, 0.005, 4)
  }
  mirror(root, compact)
}
