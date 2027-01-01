import { Euler, Quaternion, Vector3 } from 'three'
import { unit } from './glb.mjs'
export const rad = Math.PI / 180
export const V = (...a) => new Vector3(...a)
export const mix = (a, b, u) => a + (b - a) * u
export const clamp = (u) => Math.max(0, Math.min(1, u))
export const ease = (t, a, b) => {
  const x = clamp((t - a) / (b - a))
  return x ** 3 * (10 + x * (6 * x - 15))
}
export const windowed = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d))
export const frames = (fps = 60) => Array.from({ length: 22 * fps + 1 }, (_, i) => i / fps)
export const rot = (x, y, z) => new Quaternion().setFromEuler(new Euler(x * rad, y * rad, z * rad, 'ZXY'))
export const scale = (s) => [s, s, s]

// Unequally spaced keyframes. Harmonic slopes avoid overshoot at a stop;
// the quaternion tangents use angular velocities in the key's local frame.
export function spline(keys) {
  const qs = keys.map((k) => rot(...k.slice(5, 8)))
  for (let i = 1; i < qs.length; i++)
    if (qs[i].dot(qs[i - 1]) < 0) qs[i].fromArray(qs[i].toArray().map((x) => -x))
  const velocity = (i, j) => {
    const delta = qs[i].clone().invert().multiply(qs[j])
    const v = V(delta.x, delta.y, delta.z)
    return v.setLength(Math.atan2(v.length(), delta.w) / (keys[j][0] - keys[i][0]))
  }
  const controls = qs.map((q, i) => {
    if (!i || i === keys.length - 1) return V()
    const a = velocity(i, i - 1),
      b = velocity(i, i + 1)
    return a.lengthSq() < 1e-12 || b.lengthSq() < 1e-12 ? V() : a.add(b).multiplyScalar(0.5)
  })
  const handle = (i, dt) => {
    const v = controls[i].clone().multiplyScalar(dt / 3)
    return qs[i].clone().multiply(new Quaternion().setFromAxisAngle(v.clone().normalize(), 2 * v.length()))
  }
  function slope(i, j) {
    if (!i || i === keys.length - 1) return 0
    const speed = (n) => (keys[n][j] - keys[i][j]) / (keys[n][0] - keys[i][0])
    const a = speed(i - 1),
      b = speed(i + 1)
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  return (t) => {
    const i = Math.max(
      0,
      Math.min(
        keys.length - 2,
        keys.findLastIndex((k) => k[0] <= t),
      ),
    )
    const a = keys[i],
      b = keys[i + 1],
      dt = b[0] - a[0],
      u = clamp((t - a[0]) / dt),
      v = 1 - u
    const val = (j) =>
      mix(a[j], b[j], u * u * (3 - 2 * u)) + dt * u * v * (v * slope(i, j) - u * slope(i + 1, j))
    const A = qs[i].clone(),
      B = handle(i, dt),
      C = handle(i + 1, -dt),
      D = qs[i + 1]
    A.slerp(B, u)
    B.slerp(C, u)
    C.slerp(D, u)
    A.slerp(B, u)
    B.slerp(C, u)
    A.slerp(B, u)
    return { translation: unit([val(1), val(2), val(3)]), scale: scale(val(4)), rotation: A.toArray() }
  }
}
import { cue, frameAt, secondsAt, ramp, progress, smooth, times } from './score.mjs'

// The large dark and light planes below are both actual wing faces. Stage
// changes the set while the current wing covers the whole aperture.
export const throughInk = cue.ink.peak + 6
export const throughLight = cue.light.peak + 5
const points = [
  [0, 1140, -709, 0, 3.36, -4, -3, 2.5],
  [26, 1116, -681, 0, 3.29, -5, -4, 3],
  [cue.rise.peak, 604, -345, 29, 2.09, -14, -11, 7],
  [98, -20, 13, 20, 0.96, -12, -15, 4],
  [128, -87, 4, 0, 0.855, 16, 17, -10],
  [cue.nearFold.peak, -36, -21, 19, 0.888, 28, 26, -12],
  [cue.farFold.peak, -95, -3, 12, 0.91, 8, -9, 5],
  [cue.draw.peak + 10, -220, 2, 0, 0.838, 0, 0, 0],
  [226, -220, 2, 0, 0.838, 0, 0, 0],
  [cue.takeoff.peak, -306, 73, 65, 0.8, -20, -24, -10],
  [276, -460, 108, 118, 0.63, -38, -8, -22],
  [cue.bank.peak, -483, -68, 177, 0.74, -14, 8, -11],
  [334, -168, -104, 194, 1.065, 23, 14, 15],
  [356, 85, 47, 189, 1.62, 15, -3, 19],
  [368, 384, 21, 166, 2.97, 3, -2, 14],
  [cue.ink.peak, 1107, -151, 166, 6.92, 0, 0, 10],
  [throughInk, 1880, -503, 166, 10.91, 0, 0, 6],
  [414, 2375, -782, 136, 12.36, 0, 0, 0],
  [501, 2236, -784, 115, 12.3, 0, 0, 0],
  [614, 2304, -840, 80, 12.47, 0, 0, 0],
  [cue.light.peak - 1, 2296, -766, 12, 12.46, 0, 0, 0],
  [throughLight, 1258, 76, 0, 0.89, 33, -14, 6],
  [723, 768, 86, 84, 0.84, 18, -28, 2],
  [cue.climb.peak, 162, 88, 184, 1.01, -19, -26, -23],
  [805, -186, -12, 153, 0.87, -32, -12, -33],
  [cue.glide.peak, -412, -107, 97, 0.68, -12, 11, -34],
  [871, -497, 44, 68, 0.6, 10, 33, -22],
  [cue.arc.peak, -334, 116, 175, 0.7, 36, 54, 7],
  [929, -25, -32, 250, 1.08, 21, 23, 23],
  [cue.brake.peak, -43, -10, 105, 0.98, -25, -17, 8],
  [1004, -434, 38, 57, 0.56, -12, -11, -3],
  [cue.touch.peak, -439, 3, 0, 0.472, 0, 0, 0],
  [1033, -439, 9, 0, 0.478, 0, 0, 0],
  [1043, -439, 6, 0, 0.475, 0, 0, 0],
  [1165, -439, 6, 0, 0.475, 0, 0, 0],
  [1198, -189, 31, 99, 0.704, 28, -16, 16],
  [cue.open.peak, 8, 15, 59, 0.818, 18, 20, 11],
  [1238, 46, -28, 7, 0.88, -14, 21, -8],
  [1260, 177, -80, 0, 1.26, -12, -9, -2],
  [cue.settle.peak, 899, -544, 0, 2.91, -8, -8, 3],
  [1320, 1140, -709, 0, 3.36, -4, -3, 2.5],
]
export const flight = spline(points.map(([f, ...v]) => [secondsAt(f), ...v]))
export const shots = [
  [0, 0, 0, 23.5],
  [71, 0.8, 0.49, 23.32],
  [134, 1.5, -0.76, 23.1],
  [216, 0, 0, 23.5],
  [283, -1.32, 0.86, 23.5],
  [365, 0, 0, 23.5],
  [423, 0, 0, 23.5],
  [539, -1.02, -0.36, 23.36],
  [616, 0, 0, 23.5],
  [723, 0, 0, 23.5],
  [809, -1.3, 0.83, 23.7],
  [919, 1.41, -0.97, 23.1],
  [1024, 0, 0, 23.5],
  [1165, 0, 0, 23.5],
  [1225, 1.1, 0.48, 23.6],
  [1290, 0, 0, 23.5],
  [1320, 0, 0, 23.5],
].map(([f, x, y, z]) => ({
  at: Math.round((f * 1000) / 60),
  from: [x, y, z],
  to: [0, 0, 0],
  fov: (2 * Math.atan(5.4 / 23.5)) / rad,
}))
export function folding(t, side) {
  const f = frameAt(t)
  return (
    smooth(progress(f, cue.nearFold.start, cue.farFold.peak)) *
    (1 - smooth(progress(f, cue.open.start, 1254)))
  )
}
// A stroke is an updraft, a fast crossing (the acoustic accent), then
// elastic recovery. Interrupted gestures settle to exactly zero.
export const strokes = ['takeoff', 'bank', 'climb', 'glide', 'arc', 'brake']
export function flap(t, side) {
  const f = frameAt(t) - (side > 0 ? 1.3 : 0)
  let angle = 0
  for (const [i, k] of strokes.entries()) {
    const { start, peak, end } = cue[k]
    const u = f < peak ? (f - peak) / (peak - start) : (f - peak) / (end - peak)
    if (Math.abs(u) >= 1) continue
    const strength = [44, 36, 40, 30, 49, 34][i]
    angle += strength * (0.26 - Math.sin(Math.PI * u)) * (1 - u * u) ** 2
  }
  return angle
}
export function bank(t, side) {
  const q = new Quaternion().setFromAxisAngle(V(0.53, 0.848, 0).normalize(), -side * flap(t, side) * rad)
  const origin = V(-65, -90, 0).multiplyScalar(0.039)
  return {
    rotation: q.toArray(),
    translation: origin.clone().sub(origin.clone().applyQuaternion(q)).toArray(),
  }
}
