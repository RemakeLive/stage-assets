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
// x, y, altitude, magnification and local orientation. The two sweeps
// approach the lens in world space, never interpolating Euler revolutions.
export const flight = spline([
  [0, 1081, -736, 0, 3.035, 0, 0, 0],
  [0.36, 927, -644, 0, 2.77, -1, 1, 1],
  [1.28, -8, 12, 0, 1.005, 6, -7, 3],
  [1.91, -39, 10, 0, 0.85, -24, 23, -12],
  [2.62, 40, 6, 35, 0.94, 19, 32, 9],
  [3.12, -89, 20, 30, 0.98, 12, -18, 6],
  [3.82, -222, 0, 0, 0.84, 0, 0, 0],
  [4.18, -222, 0, 0, 0.84, 0, 0, 0],
  [4.7, -442, 93, 70, 0.76, -23, -23, -18],
  [5.18, -515, -14, 175, 0.65, -42, -3, -21],
  [5.76, -174, -80, 243, 0.94, 24, 21, 14],
  [6.19, 50, 76, 370, 1.33, 12, -12, 19],
  [6.59, 362, 36, 546, 2.22, 5, -7, 13],
  [6.96, 1050, -86, 605, 4.65, 0, 0, 6],
  [7.17, 782, -49, 840, 4.1, 0, 0, 0],
  [10, 135, -31, -840, 1.07, 0, 0, -7],
  [10.9, 77, 22, 0, 0.91, -8, -13, 9],
  [11.54, 60, 0, 0, 0.82, 3, 7, -4],
  [12.68, -218, 0, 0, 0.82, 0, 0, 0],
  [13.27, -218, 0, 0, 0.82, 0, 0, 0],
  [13.85, 112, 17, 33, 0.87, -7, -16, 5],
  [14.38, -227, 90, 66, 0.91, -27, -34, -14],
  [14.97, -429, 28, 115, 0.73, -45, 11, -38],
  [15.44, -358, -127, 89, 0.75, -12, 42, -61],
  [15.91, -42, -51, 208, 1.03, 34, 57, -35],
  [16.39, 214, 97, 180, 0.92, 31, 29, 5],
  [16.83, 150, 117, 78, 0.77, -19, 5, 22],
  [17.28, -180, 47, 38, 0.61, -29, -24, 10],
  [17.92, -457, 9, 0, 0.49, 0, 0, 0],
  [19.26, -457, 9, 0, 0.49, 0, 0, 0],
  [19.87, -131, 31, 64, 0.76, 32, -23, 8],
  [20.52, 13, -7, 35, 0.82, -17, 20, -11],
  [21, 27, 15, 0, 1.06, 6, 7, 2],
  [21.7, 969, -656, 0, 2.82, 1, 1, 1],
  [22, 1081, -736, 0, 3.035, 0, 0, 0],
])
export function folding(t, side) {
  const lag = side > 0 ? 0.14 : 0
  return windowed(t, 1.16 + lag, 3.37 + lag, 19.27 - lag * 0.32, 20.97 - lag)
}
export const visibleWing = (t, side) =>
  1 - ease(t, 6.97, 7.12) + (side < 0 ? ease(t, 10.1, 10.78) : ease(t, 12.01, 12.37))
export function flap(t, side) {
  const lift = windowed(t, 4.07, 4.51, 6.25, 6.9)
  const coast = windowed(t, 13.24, 14.12, 16.95, 17.91)
  const offset = side > 0 ? 0.031 : 0
  return (
    lift * (9 + 32 * Math.cos(((t - 4.6 - offset) * Math.PI * 2) / 0.8)) +
    coast * (10 + 33 * Math.cos(((t - 14.08 - offset) * Math.PI * 2) / 0.947))
  )
}
export function bank(t, side) {
  const angle =
    flap(t, side) +
    (side > 0 ? 66 * windowed(t, 11.65, 12, 12.03, 12.44) : 52 * windowed(t, 10, 10.14, 10.24, 10.98))
  const q = new Quaternion().setFromAxisAngle(V(0.53, 0.848, 0).normalize(), -side * angle * rad)
  const v = visibleWing(t, side)
  const origin = V(-65, -90, 0).multiplyScalar(0.039)
  return {
    rotation: q.toArray(),
    translation: origin.clone().sub(origin.clone().applyQuaternion(q).multiplyScalar(v)).toArray(),
    scale: scale(Math.max(0.00001, v)),
  }
}
