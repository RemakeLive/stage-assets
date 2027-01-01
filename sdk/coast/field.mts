// SPDX-License-Identifier: MIT
import { type CoastRecipe, recipe, fluids, beaches } from './catalog.mjs'

export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const { sin, cos, hypot, abs, max, min } = Math
const poolCenters = [
  [-7, -3, 2.3],
  [-2, 0, 2],
  [3, -3, 2.8],
  [8, 0.6, 2],
  [-1, -6, 1.7],
]
// Even-odd polygon fill, positive inside. An outline can have overhangs
// in plan view that a single-valued shore profile cannot describe.
function polygon(points: [number, number][], x: number, z: number) {
  let inside = false,
    nearest = Infinity
  let [a, b] = points[points.length - 1]
  for (const [c, d] of points) {
    const dx = c - a,
      dz = d - b
    const t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))
    nearest = min(nearest, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2)
    if (b > z !== d > z && x < a + (dx * (z - b)) / dz) inside = !inside
    a = c
    b = d
  }
  return (inside ? 1 : -1) * Math.sqrt(nearest)
}

function distance({ shape, shore, outline, fluid }: CoastRecipe, x: number, z: number, phase: number) {
  if (outline) return polygon(outline, x, z)
  if (shore) {
    const u = clamp((x + 12) / 24) * (shore.length - 1),
      i = min(shore.length - 2, Math.floor(u))
    return shore[i] + (shore[i + 1] - shore[i]) * (u - i) - z
  }
  const ripple = 0.44 * sin(1.2 * x + 0.7 * z + phase) + 0.29 * cos(2 * z - 0.9 * x)
  switch (shape) {
    case 'straight':
      return -z
    case 'crescent':
      return 0.061 * x * x - 3 - z + 0.18 * ripple
    case 'rugged':
      return 1 + 2 * sin(0.55 * x + phase) + 1.6 * cos(0.94 * x + 0.31 * z) + 1.7 * ripple - z
    case 'island':
      return 5.3 - hypot(0.8 * x, z) + ripple
    case 'cove':
      return min(hypot(0.83 * x, z - 1) - 7, abs(x) - 2.65 + max(0, 2 - z)) + ripple
    case 'lagoon':
      return min(hypot(0.85 * x, z + 2) - 4.6, 5 + sin(0.53 * x) - z, max(abs(x + 0.6 * z) - 1.2, -z)) + ripple
    case 'pools':
      return (
        min(3 + 0.8 * sin(0.5 * x) - z, ...poolCenters.map(([a, b, r]) => hypot(x - a, z - b) - r)) +
        0.6 * ripple
      )
    case 'basin':
      return hypot(x * (fluid === 'lake' ? 0.73 : 0.88), z) - (fluid === 'lake' ? 7 : 5) + ripple
    case 'channel': {
      const width = fluid === 'stream' ? 1.45 : 3.3
      return abs(x - 2.45 * sin(0.36 * z + 0.2 * phase)) - width - 0.55 * cos(z * 0.63) + ripple * 0.55
    }
  }
}

export interface Sample { y: number; depth: number; tint: number; light: number; alpha: number }
export type Field = ReturnType<typeof createField>
export function createField(input?: Partial<CoastRecipe>) {
  const r = recipe(input),
    ground = beaches[r.beach],
    liquid = { ...fluids[r.fluid], ...r.properties }
  const phase = (r.seed % 7919) * 0.217
  const cascade = r.fluid === 'waterfall'
  // Water and bed share a datum. The tide only affects the free surface.
  function datum(z: number) {
    return cascade ? 3.85 * (1 - smooth(-2.1, -0.95, z)) : 0
  }
  function bed(x: number, z: number) {
    const d = distance(r, x, z, phase)
    const grain =
      sin(1.65 * x + 0.84 * z + phase) * cos(1.5 * z - x) + 0.5 * sin(4 * x + 2 * z + phase) * cos(z * 4)
    const height = 0.52 + 0.26 * sin(0.7 * x + 0.34 * z + phase) + 0.22 * cos(0.84 * z - 0.3 * x)
    let y = d * ground.slope + 0.064 * grain
    if (r.beach === 'cliffs' || r.beach === 'volcanic')
      y += smooth(1, 2.7, d) * (0.72 + 3.3 * height + 0.3 * grain)
    else if (r.beach === 'dunes') y += smooth(0.4, 4, d) * (height + 1.4 * (0.5 + 0.5 * cos(x + 0.56 * z)))
    else y += smooth(1, 5, d) * height
    y = max(-2.25, y)
    if (r.style === 'voxel') y = 0.25 * Math.floor(y * 4) + 0.125
    return y + datum(z)
  }

  // Write into caller-owned storage to avoid allocations on each frame.
  function sample(x: number, z: number, bedHeight: number, t: number, out: Partial<Sample>): Sample
  function sample(x: number, z: number, bedHeight: number, t: number, out: Partial<Sample>) {
    const { amplitude, wavelength, speed, current, viscosity, turbidity } = liquid
    const flow = z - current * t,
      k = (2 * Math.PI) / wavelength
    const a = k * (flow + speed * t + 0.22 * x) + phase
    const b = k * (x * 0.86 + flow * 0.44 - speed * t * 0.65) - phase
    const ring = hypot(x + 2, z - 1)
    const ripple = sin(7 * ring - t * speed * 4) / (1 + 0.37 * ring)
    const crest = 0.59 * sin(a) + 0.27 * cos(b) + 0.14 * ripple
    const detail = sin(2.4 * b + sin(3 * a)) * 0.5 + 0.5
    const splash = cascade ? smooth(-2.2, -1.3, z) * (1 - smooth(-0.9, 0.5, z)) : 0
    const y = datum(z) + r.level + amplitude * (1 - 0.75 * viscosity) * (crest + 0.13 * detail)
    const depth = y - bedHeight
    const edge = 1 - smooth(0.023, 0.18 + 0.1 * detail, depth)
    const breakers = smooth(0.41, 0.79, crest) * (1 - smooth(0.3, 1.2, depth))
    const glint = smooth(0.87, 1, detail) * smooth(0.12, 0.74, crest)
    out.y = y
    out.depth = depth
    out.tint = clamp(smooth(0, 1.95 - 0.94 * turbidity, depth) * 0.84 + 0.1 * crest + 0.09 * detail)
    out.light =
      r.fluid === 'lava'
        ? smooth(0.59, 0.96, detail) * 0.84
        : clamp(
            (edge * 0.86 + breakers * 0.78 + glint * 0.64 + 0.16 * max(0, ripple)) * (1 - 0.85 * viscosity) +
              splash * (0.57 + 0.43 * detail)
          )
    out.alpha = clamp(0.45 + 0.55 * turbidity + 0.33 * out.tint + 0.46 * out.light)
    return out
  }
  return { recipe: r, ground, liquid, bed, sample, datum }
}
