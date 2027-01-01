import { Quaternion } from 'three'
import { unit, model } from './glb.mjs'
import { bank, flight, flap, folding, rot, scale, V } from './motion.mjs'
import { times, frameAt, cue, ramp, progress } from './score.mjs'
import { pose } from './sheet.mjs'

// A softly bent print strip per glyph. Its leading edge touches down on
// the same integer video frame that drives the corresponding sound.
export function title(texture) {
  const g = model('Signature', undefined, 21),
    material = g.material('Letterpress', { texture, transparent: true })
  const dividers = [0, 312, 389, 580, 820]
  for (const [i, letter] of [...'Vize'].entries()) {
    const n = g.node('Glyph' + letter),
      a = dividers[i],
      b = dividers[i + 1]
    const uv = [],
      index = [],
      N = 16
    const samples = [0, 1].map((curl) => {
      const p = []
      for (let j = 0; j <= N; j++) {
        const v = j / N
        for (const x of [a, b]) {
          const y = (v - 0.5) * 420
          p.push(...unit([x - (a + b) / 2, y + curl * 24 * Math.sin(v * Math.PI), curl * 119 * (1 - v) ** 2]))
          if (!curl) uv.push((x + 24 + i * 48) / 1012, 1 - v)
        }
        const k = j * 2
        if (!curl && j < N) index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
      }
      return { p }
    })
    g.mesh(n, material, index, samples, uv)
    const beat = cue[letter]
    g.animate(n, times, (t) => {
      const f = frameAt(t),
        u = ramp(f, beat.peak - 21, beat.peak),
        v = ramp(f, 1150 - i * 3, 1187 - i * 3)
      const bend = 1 - u + v
      const s = 0.79
      return {
        translation: unit([
          259 + s * ((a + b) / 2 - 410) + 26 * (1 - u) + 57 * v,
          -6 - 116 * (1 - u) + 114 * v,
          64 * bend,
        ]),
        rotation: rot(27 * (1 - u) - 36 * v, -26 * bend, -8 * bend).toArray(),
        scale: scale(Math.max(0.000001, s * u * (1 - v))),
        weights: [bend],
      }
    })
  }
  return g.finish()
}

// Project all four moving triangles onto a common receiver. The material
// is a filtered triangular footprint. Four basis deltas carry the columns
// of the time-varying 2D projection, including shear and foreshortening.
function cast(p, root, hinge, depth) {
  p.multiplyScalar(0.01)
    .applyQuaternion(new Quaternion(...hinge.rotation))
    .add(V(...hinge.translation))
  p.multiplyScalar(root.scale[0])
    .applyQuaternion(new Quaternion(...root.rotation))
    .add(V(...root.translation))
  const d = (23.5 - depth) / (23.5 - p.z)
  return V((p.x + 0.13 + 0.21 * p.z) * d, (p.y - 0.23 - 0.32 * p.z) * d, depth)
}
export function shade(texture) {
  const g = model('Penumbra')
  const m = g.material('Soft umber', { texture, opacity: 0.24, transparent: true, both: true })
  const corners = [
    [-0.5, -0.5],
    [1.5, -0.5],
    [1.5, 1.5],
    [-0.5, 1.5],
  ]
  const samples = [-1, 0, 1, 2, 3].map((k) => ({
    p: corners.flatMap(([x, y]) => [k === 0 ? x : k === 2 ? y : 0, k === 1 ? x : k === 3 ? y : 0, 0]),
  }))
  let i = 0
  for (const side of [-1, 1])
    for (const leaf of [false, true]) {
      const n = g.node('Projection' + i),
        depth = -4.91 + 0.036 * i++
      g.mesh(n, m, [0, 1, 2, 0, 2, 3], samples, [0, 0, 1, 0, 1, 1, 0, 1])
      g.animate(n, times, (t) => {
        const root = flight(t),
          hinge = bank(t, side)
        const point = pose(side, leaf, folding(t, side), (flap(t - 0.077, side) - 0.64 * flap(t, side)) / 33)
        const p = cast(point(0, 0), root, hinge, depth)
        const a = cast(point(1, 0), root, hinge, depth).sub(p)
        const b = cast(point(0, 1), root, hinge, depth).sub(p)
        return { translation: p.toArray(), weights: [a.x, a.y, b.x, b.y] }
      })
    }
  return g.finish()
}
