import { Euler, Quaternion } from 'three'
import { rad } from './folds.mjs'
import { frameAt, ramp, smooth } from './score.mjs'
const PI = Math.PI
export const blend = (f, keys) => {
  let j = 0
  while (j < keys.length - 2 && f >= keys[j + 1][0]) j++
  const [a, x] = keys[j],
    [b, y] = keys[j + 1]
  return x + (y - x) * smooth(Math.max(0, Math.min(1, (f - a) / (b - a))))
}
// Integral of cubic smoothstep. Smooth run-up, constant glide, then friction.
const integral = (f, a, b) => {
  const u = Math.min(1, Math.max(0, (f - a) / (b - a)))
  return (b - a) * u * u * u * (1 - u / 2) + Math.max(0, f - b)
}
// Closed ellipse in world coordinates. Arc speed eases into the throw and out of the landing.
const rx = 13,
  rz = 10
export const lakeStart = 6400,
  lakeEnd = 16633
export function arc(f) {
  return (2 * PI * (integral(f, 384, 436) - integral(f, 940, 994))) / ((940 + 994 - 384 - 436) / 2)
}
export function travel(t) {
  const f = frameAt(t),
    a = arc(f)
  const bank = blend(f, [
    [0, 0],
    [390, 0],
    [472, 18],
    [574, 12],
    [687, 31],
    [810, 15],
    [903, 28],
    [990, 0],
    [1320, 0],
  ])
  const pitch = blend(f, [
    [0, 0],
    [384, 0],
    [428, 12],
    [503, 4],
    [574, -5],
    [658, 3],
    [765, -4],
    [875, 4],
    [925, -6],
    [988, 0],
    [1320, 0],
  ])
  const yaw = blend(f, [
    [0, 0],
    [111, -6],
    [218, 7],
    [344, 0],
    [1035, 0],
    [1166, -7],
    [1249, 0],
    [1320, 0],
  ])
  // Heading is tangent to the ellipse. Keep the quaternion on a continuous branch.
  const heading = Math.atan2(rx * Math.sin(a), rz * Math.cos(a)) + (a > PI ? 2 * PI : 0)
  const lift = blend(f, [
    [0, 0],
    [384, 0],
    [425, 1.31],
    [505, 2.14],
    [597, 2.4],
    [697, 4.6],
    [825, 2.2],
    [901, 2.15],
    [994, 0],
    [1320, 0],
  ])
  return {
    rotation: new Quaternion()
      .setFromEuler(new Euler(pitch * rad, heading + yaw * rad, bank * rad, 'YXZ'))
      .toArray(),
    translation: [rx * (Math.cos(a) - 1), lift, f <= 384 || f >= 994 ? 0 : -rz * Math.sin(a)],
  }
}
export function receiver(t) {
  const f = frameAt(t)
  return { translation: [0, -0.018 - 0.145 * ramp(f, 28, 92) * (1 - ramp(f, 1222, 1256)), 0] }
}
export const waterLevel = -0.163
// A wide, locked camera takes in the entire return, including the reflected path.
const wide = [24, 5.15, 0, -9, 0.28, 0, 31.8]
const keys = [
  [0, 0, 17, 0.02, 0, 0, -3.42, 13.65],
  [24, 0, 17, 0.02, 0, 0, -3.42, 13.65],
  [101, 1.2, 21, 7, 0, 0.12, 0.73, 37.4],
  [172, 7, 15, 12, 0, 0.35, 1.47, 37.5],
  [252, 11, 15, 7, 0, 0.22, 1.78, 36],
  [314, 14, 7, 11, 0, 0.95, 1.1, 30],
  [383, 11, 9, 11, 0, 0.6, 1.24, 29],
  [384, ...wide],
  [998, -12, 5.6, 10, 0, 0.55, 1.05, 30],
  [1094, -10, 11, 12, 0, 0.9, 2.18, 36.5],
  [1170, -5, 16, 11, 0, 0.8, 1.61, 38],
  [1246, 1, 21, 6, 0, 0.3, 0.56, 37],
  [1314, 0, 17, 0.02, 0, 0, -3.42, 13.65],
  [1320, 0, 17, 0.02, 0, 0, -3.42, 13.65],
]
export const shots = keys.map(([frame, x, y, z, u, v, w, fov]) => ({
  ...([384, 998].includes(frame) ? { cut: true } : {}),
  at: Math.round((frame * 1000) / 60),
  from: [x, y, z],
  to: [u, v, w],
  fov,
}))
