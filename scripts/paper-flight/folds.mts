import { Vector3 } from 'three'
import { cue, frameAt, ramp } from './score.mjs'
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const rad = Math.PI / 180
export const width = 8,
  length = 11,
  half = width / 2
export const nose = Math.tan(Math.PI / 8),
  root = 0.118
export const hinges = [1, nose, 0, root]
export const turns = [180, 180, 85, -78]
const caliper = [0.007, 0.024, 0.056, -0.006]
// Cut convex facets on the flat stock, testing each subsequent crease
// in the frame of the already folded layers. Store unmodified print UVs.
export type Point = [number, number]
export interface Panel { points: Point[]; mask: boolean[]; side: number }
export function panels(side: number): Panel[] {
  let parts: Pick<Panel, 'points' | 'mask'>[] = [
    {
      points: [
        [0, 0],
        [half, 0],
        [half, length],
        [0, length],
      ],
      mask: [],
    },
  ]
  for (const [stage, k] of hinges.entries()) {
    parts = parts.flatMap(({ points, mask }) => {
      if (stage === 2) return [{ points, mask: [...mask, true] }]
      function dist(q: Point) {
        let [x, z] = q
        if (mask[0]) [x, z] = [z, x]
        if (mask[1]) [x, z] = [(z - x) * Math.SQRT1_2, (x + z) * Math.SQRT1_2]
        return x - k * z
      }
      return [-1, 1].flatMap((s) => {
        const out: Point[] = []
        for (const [i, p] of points.entries()) {
          const b = points[(i + 1) % points.length],
            u = dist(p) * s,
            v = dist(b) * s
          if (u >= -1e-8) out.push(p)
          if (u * v < 0 && Math.min(Math.abs(u), Math.abs(v)) > 1e-8)
            out.push([p[0] + ((b[0] - p[0]) * u) / (u - v), p[1] + ((b[1] - p[1]) * u) / (u - v)])
        }
        return out.length < 3 ? [] : [{ points: out, mask: [...mask, s > 0] }]
      })
    })
  }
  return parts.map(({ points, mask }) => ({
    points: side < 0 ? points : [...points].reverse(),
    mask,
    side,
  }))
}
export function stages(f: number, side: number) {
  const suffix = side < 0 ? 'L' : 'R'
  const active = (a: number, b: number, c: number, d: number) => ramp(f, a, b) * (1 - ramp(f, c, d))
  return [
    active(
      cue['corner' + suffix].start,
      cue['corner' + suffix].peak,
      cue['page' + suffix].start,
      cue['page' + suffix].end,
    ),
    active(
      cue['nose' + suffix].start,
      cue['nose' + suffix].peak,
      cue['unroll' + suffix].start,
      cue['unroll' + suffix].end,
    ),
    active(cue.keel.start, cue.keel.peak, 1084, 1118),
    active(cue.keel.peak, cue.spread.peak, 1038, 1084),
  ]
}
export function state(f: number, s: number) {
  return stages(f, s).map((u, i) => u * turns[i] * rad)
}
export function point({ side, mask }: Panel, [x, z]: Point, face: number, angles: number[], normal = false) {
  const p = normal ? V(0, face, 0) : V(side * x, 0.0045 * face, z)
  for (const i of [0, 1, 3, 2])
    if (mask[i] && angles[i]) {
      const axis = V(side * hinges[i], 0, 1).normalize()
      const h = normal ? 0 : caliper[i]
      p.y -= h
      p.applyAxisAngle(axis, angles[i] * side)
      p.y += h
    }
  if (!normal) p.z -= length / 2
  return p
}
// Express each hinge motion with sin(theta) and (1-cos(theta))/2.
// Earlier creases are held at rest while the next one moves.
export function weights(t: number) {
  return [-1, 1].flatMap((s) =>
    state(frameAt(t), s).flatMap((a) => [Math.sin(a), (1 - Math.cos(a)) / 2]),
  )
}
