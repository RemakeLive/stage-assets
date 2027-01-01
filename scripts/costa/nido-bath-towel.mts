import type {Detail as CostaDetail} from "../../sdk/shared/types.mjs"
import type {Object3D as CostaObject3D,Group as CostaGroup} from 'three'
import { m, group, box, cyl, disc, beam, ring, sides, sheet, seq, sin, cos, PI } from './nido-bath-kit.mjs'

function linen(g:CostaObject3D, compact:CostaDetail) {
  const sections = compact ? 22 : 48
  const crown = seq(compact ? 4 : 9, 0, PI).map(t => [0.022 * sin(t), 0.122 - 0.022 * cos(t), 0])
  const ends = (long:number, side:number, n:number) => seq(n, 1 / n, 1).map(t => [-t * long, 0.122 + side * (0.022 + 0.013 * t), t])
  const rows = [...ends(0.571, -1, compact ? 2 : 8).reverse(), ...crown, ...ends(0.713, 1, compact ? 4 : 12)]
  const point = (u:number, [h, z, t]:number[], d = 0) => {
    const wave = sin(5.37 * PI * u + 0.812 * t) + 0.288 * cos(9.57 * PI * u - t * 0.71)
    const r = 0.014 * t + 0.002
    return [
      u * (0.214 - 0.011 * t) + 0.014 * t * t,
      h + t * (0.009 * wave + 0.012 * u * u - 0.016) + 0.018 * t * u,
      z + wave * r + d,
    ]
  }
  sheet(g, m.towel, seq(sections, -1, 1), rows, point)
  // Sewn selvedges follow the same deformed cloth cross sections.
  if (!compact)
    for (const s of sides) {
      sheet(g, m.stripe, [s * 0.977, s], rows, (u, row) => point(u, row, 0.0018))
    }
  for (const [a, b] of compact
    ? [[0.856, 0.925]]
    : [
        [0.818, 0.832],
        [0.866, 0.927],
        [0.958, 0.974],
      ]) {
    const stripe = [a, b].map(t => [-0.713 * t, 0.144 + 0.013 * t, t])
    sheet(g, m.stripe, seq(sections, -1, 1), stripe, (u, row) => point(u, row, 0.0021))
  }
  if (!compact)
    for (const u of seq(26, -0.967, 0.967)) {
      const [x, y, z] = point(u, rows[rows.length-1])
      beam(
        g,
        m.towel,
        [x, y + 0.006, z],
        [x + 0.002 * sin(31 * u), y - 0.018 + 0.004 * sin(19 * u), z + 0.002],
        0.0024,
        0.0013,
        4,
      )
    }
}

export function towel(root:CostaGroup, compact:CostaDetail=false) {
  const rack = group(root, 'Heated rails')
  // Low horizontal proportions fit a standard 1.19 m window sill.
  const n = compact ? 8 : 16
  for (const s of sides) {
    const x = 0.305 * s
    cyl(rack, m.brass, x, 0.674, 0.122, 0.017, 0.904, 0.017, n)
    for (const y of [0.237, 1.111]) cyl(rack, m.trim, x, y, 0.122, 0.02, 0.031, 0.02, n)
    for (const y of [0.303, 1.04]) {
      disc(rack, m.brass, x, y, 0.009, 0.02, 0.018, n)
      disc(rack, m.trim, x, y, 0.068, 0.013, 0.105, n)
    }
  }
  for (const y of [0.269, 0.339, 0.409, 0.479, 0.616, 0.686, 0.756, 0.893, 0.963, 1.033, 1.092])
    beam(rack, m.brass, [-0.305, y, 0.122], [0.305, y, 0.122], 0.013, 0.013, n)
  const control = group(root, 'Temperature dial', 0.305, 0.175, 0.122)
  cyl(control, m.trim, 0, 0.005, 0, 0.018, 0.095, 0.018, n)
  disc(control, m.dark, 0, 0, 0.012, 0.016, 0.025, n)
  disc(control, m.brass, 0, 0, 0.027, 0.013, 0.01, n)
  box(control, m.light, 0, 0.007, 0.033, 0.0018, 0.008, 0.003)
  if (!compact) ring(control, m.light, 0, 0, 0.025, 0.015, 0.0014, 16)
  disc(control, m.brass, 0, -0.012, -0.07, 0.011, 0.104, n)
  linen(group(root, 'Bath sheet', -0.019, 1.092, 0), compact)
}
