import type { Shot, Vec3 } from './schema.mjs'
import { Euler, Quaternion } from 'three'
import { rad } from './folds.mjs'
import { frameAt, ramp, smooth } from './score.mjs'
const PI = Math.PI
export const blend = (f: number, keys: [number, number][]) => {
  let j = 0
  while (j < keys.length - 2 && f >= keys[j + 1][0]) j++
  const [a, x] = keys[j],
    [b, y] = keys[j + 1]
  return x + (y - x) * smooth(Math.max(0, Math.min(1, (f - a) / (b - a))))
}
// Integral of cubic smoothstep. Smooth run-up, constant glide, then friction.
const integral = (f: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (f - a) / (b - a)))
  return (b - a) * u * u * u * (1 - u / 2) + Math.max(0, f - b)
}
export function arc(f: number) {
  return (2 * PI * (integral(f, 385, 466) - integral(f, 951, 1035))) / ((951 + 1035 - 385 - 466) / 2)
}
export function travel(t: number): { rotation: [number, number, number, number]; translation: Vec3 } {
  const f = frameAt(t),
    a = arc(f)
  const bank = blend(f, [
    [0, 0],
    [370, 0],
    [423, 7],
    [508, 19],
    [600, 12],
    [721, 24],
    [811, 9],
    [874, 14],
    [958, 2],
    [994, 0],
    [1320, 0],
  ])
  const pitch = blend(f, [
    [0, 0],
    [376, 0],
    [431, 10],
    [510, 4],
    [627, -5],
    [714, 1],
    [798, 3],
    [927, -6],
    [983, 2],
    [994, 0],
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
  const drift = blend(f, [
    [0, 0],
    [370, 0],
    [485, 0.62],
    [608, -0.77],
    [702, 0.32],
    [861, -0.51],
    [968, 0.28],
    [1028, 0],
    [1320, 0],
  ])
  return {
    rotation: new Quaternion()
      .setFromEuler(new Euler(pitch * rad, a + yaw * rad, bank * rad, 'YXZ'))
      .toArray(),
    translation: [drift, 0, 0],
  }
}
// The scene follows the plane's centre of mass. Translate the receiver
// by the negative circular path. Its derivative is the nose direction.
export function receiver(t: number): { translation: Vec3 } {
  const f = frameAt(t),
    a = arc(f),
    r = 23
  const gap = 0.018 + 0.145 * ramp(f, 28, 92) * (1 - ramp(f, 1222, 1256))
  const h = blend(f, [
    [0, 0],
    [382, 0],
    [423, 1.8],
    [551, 7.8],
    [656, 5.6],
    [807, 8.3],
    [922, 3.6],
    [983, 0.32],
    [994, 0],
    [1320, 0],
  ])
  return { translation: [r * (1 - Math.cos(a)), -gap - h, r * Math.sin(a)] }
}
// Independent dolly, chase and reverse views. All positions are in the
// travelling coordinate system, leaving the folded model easy to orbit.
const keys = [
  [0, 0, 17, 0.02, 0, 0, -3.42, 13.65],
  [24, 0, 17, 0.02, 0, 0, -3.42, 13.65],
  [101, 1.2, 21, 7, 0, 0.12, 0.73, 37.4],
  [172, 7, 15, 12, 0, 0.35, 1.47, 37.5],
  [252, 11, 15, 7, 0, 0.22, 1.78, 36],
  [314, 14, 7, 11, 0, 0.95, 1.1, 30],
  [383, 11, 9, 11, 0, 0.6, 1.24, 29],
  [466, 6, 5, 17, 0, 0.04, 0.42, 30],
  [539, -4, 4.8, 19, 0.87, 1, 0.48, 25.5],
  [606, 5, 6, 14, 0.64, 1.44, 1, 31],
  [655, 9, 3, 12, 0.5, 0.92, -0.23, 31],
  [726, 6, -5, 13, 0.44, 0.82, 0.22, 26],
  [816, -3, 6, 16, -1.12, 0.68, 0.68, 29],
  [911, -11, 9, 13, -0.74, 0.34, 0.74, 28],
  [998, -12, 5.6, 10, 0, 0.55, 1.05, 30],
  [1094, -10, 11, 12, 0, 0.9, 2.18, 36.5],
  [1170, -5, 16, 11, 0, 0.8, 1.61, 38],
  [1246, 1, 21, 6, 0, 0.3, 0.56, 37],
  [1314, 0, 17, 0.02, 0, 0, -3.42, 13.65],
  [1320, 0, 17, 0.02, 0, 0, -3.42, 13.65],
]
export const shots: Shot[] = keys.map(([frame, x, y, z, u, v, w, fov]) => ({
  at: Math.round((frame * 1000) / 60),
  from: [x, y, z],
  to: [u, v, w],
  fov,
}))
