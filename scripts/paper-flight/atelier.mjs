// A paper cyclorama with two banks of overlapping, rolled sheets.
// Construction coordinates are measured on the camera's z=0 reference plane.
import { model } from './glb.mjs'
import { MathUtils } from 'three'
import { cue, envelope, frameAt, ramp, times } from './score.mjs'

const { sin, cos, exp } = Math
const bell = (u) => exp(-u * u)
const q = (x) => Math.round(x * 1024) / 1024
const linear = (x) => q(Math.min(1, ((x / 255 + 0.055) / 1.055) ** 2.4))
function project(x, y, z) {
  const depth = 1 - z / 23.5
  return [q(x * depth), q(y * depth), q(z)]
}

function stock(light) {
  return [linear(light + 3), linear(light), linear(light - 8 - (240 - light) * 0.1)]
}

function grid(cols, rows) {
  const triangles = []
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const a = i * (rows + 1) + j
      const b = a + rows + 1
      triangles.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  return triangles
}

function cove(g, material) {
  const p = [],
    color = []
  for (const x of [-16, 16]) {
    for (const y of [-10, 10]) {
      p.push(...project(x, y, -10.95))
      color.push(...stock(244))
    }
  }
  g.mesh(g.node('Cove'), material, grid(1, 1), [{ p, color }])
}

// Transverse cross-section. A bright rolled lip, a broad convex face, and a
// narrow penumbra on the receiving surface immediately beneath the next lip.
const section = [
  [0, 0.28, 229],
  [0.018, 0.39, 255],
  [0.12, 0.42, 251],
  [0.34, 0.34, 244],
  [0.6, 0.19, 237],
  [0.81, 0.1, 228],
  [0.96, 0.06, 215],
  [1.24, 0.02, 206],
]
const contact = [
  [-1.57, -0.25, 244],
  [-0.93, -0.23, 243],
  [-0.52, -0.22, 240],
  [-0.23, -0.2, 231],
  [-0.09, -0.16, 222],
  [0.16, -0.15, 209],
]

// Carry the glider's four accents across the two banks. Blending two
// overlapping deformations sends the crest from one end of a sheet to the
// other without interpolating the folds through one another.
function swell(frame, side) {
  const { climb, glide, arc, brake, rise, takeoff, ink, open, settle } = cue
  const gate = ramp(frame, climb.start, climb.end) * (1 - ramp(frame, brake.peak, brake.end))
  const accent =
    0.14 * envelope(frame, climb) +
    0.17 * envelope(frame, glide) +
    0.28 * envelope(frame, arc) +
    0.19 * envelope(frame, brake)
  const push = gate * (0.72 + accent)
  const phase = frame + side * 7
  const travel =
    ramp(phase, climb.peak, glide.peak) -
    ramp(phase, glide.peak, arc.peak) +
    ramp(phase, arc.peak, brake.peak)
  const reach = side > 0 ? 1 - travel : travel
  const breath =
    0.12 * ramp(frame, rise.start, takeoff.peak) * (1 - ramp(frame, takeoff.peak, ink.peak)) +
    0.075 * ramp(frame, cue.e.end, open.peak) * (1 - ramp(frame, open.peak, settle.end))
  return [push * reach + breath * 0.4, push * (1 - reach) + breath * 0.6]
}

function bank(g, material, side) {
  const front = side > 0
  const angle = front ? 0.61 : 0.42
  const ca = cos(angle) * side,
    sa = sin(angle) * side
  const samples = [{ p: [], color: [] }, { p: [] }, { p: [] }]
  const indices = []
  const segments = 56
  function ribbon(k, profile) {
    const index = samples[0].p.length / 3
    for (const i of grid(segments, profile.length - 1)) indices.push(i + index)
    for (let i = 0; i <= segments; i++) {
      const s = 30 * (i / segments - 0.5)
      const arch = front
        ? 6.68 - 3.9 * (1 - bell((s - 0.4) / 9.6)) + 0.37 * sin(0.36 * s + 0.7)
        : 6.45 - 4.35 * (1 - bell((s - 1) / 10.7)) - 0.29 * sin(0.42 * s - 0.3)
      const spacing = 1.36 + 0.46 * sin(0.31 * s + side)
      for (const [u, height, light] of profile) {
        const l = k + u
        const h = arch + spacing * l
        const z = -10.3 + 0.75 * k + height + 0.13 * sin(0.4 * s - 0.2 * l)
        const falloff = 0.72 + 0.25 * sin(0.31 * s - 0.38 * l + side)
        const tone = 241 + (light - 241) * falloff + 4 * sin(0.48 * s - 0.47 * l) - k * 0.55
        // Fade the foot of the penumbra into the same stock as the cove.
        const shade = MathUtils.smootherstep(u, -1.57, -0.1)
        samples[0].color.push(...stock(244 + (tone - 244) * shade))
        const [x, y, depth] = project(ca * s - sa * h, sa * s + ca * h, z)
        for (const [j, sample] of samples.entries()) {
          const sweep = j ? bell((s - (j === 1 ? -5 : 2.8) + 0.14 * k) / 6.2) : 0
          const r = (j === 1 ? 3.5 : 4.1) * sweep
          sample.p.push(x + q(sa * r), y - q(ca * r), depth + q(0.32 * sweep))
        }
      }
    }
  }
  ribbon(0, contact)
  for (let k = 0; k < 5; k++) ribbon(k, section)
  ribbon(5, [...section.slice(0, 5), [1.5, 0.03, 234], [4, 0, 227], [14, 0, 225]])
  const node = g.node(front ? 'Upper leaves' : 'Lower leaves')
  g.mesh(node, material, indices, samples)
  g.animate(node, times, (t) => {
    const f = frameAt(t)
    const open = 10 * ramp(f, 404, 580) * (1 - ramp(f, 682, 762))
    return { weights: swell(f, side), translation: [-sa * open, ca * open, 0] }
  })
}

export function atelier() {
  const g = model('Atelier')
  const material = g.material('Warm cotton', { both: true })
  cove(g, material)
  bank(g, material, 1)
  bank(g, material, -1)
  return g.finish()
}
