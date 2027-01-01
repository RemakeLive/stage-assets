import type { Object3D as CostaObject3D, Material as CostaMaterial } from 'three'
// Four small artisan windows. Original cut brass lettering, no fonts,
// commercial graphics or external textures. Coordinates are in each shop.
import { box, post, group, walnut, timber, halfPi } from './urban-kit.mjs'
import { lathe } from './villa-kit.mjs'
import {
  teal,
  stone,
  brass,
  ivory,
  clay,
  sage,
  terracotta,
  lamp,
  pane,
  trough,
  glass,
} from './patio-upper-kit.mjs'

const strokes: Record<string, string> = {
  A: '00 24 40|11 31',
  B: '00 04 34 43 32 02|32 41 30 00',
  R: '00 04 34 43 32 02|22 40',
  O: '10 01 03 14 34 43 41 30 10',
  F: '00 04 44|02 32',
  L: '04 00 40',
  I: '20 24|10 30|14 34',
  N: '00 04 40 44',
  U: '04 01 10 30 41 44',
  Z: '04 44 00 40',
}

function sign(g: CostaObject3D, label: string) {
  for (const [i, key] of [...label].entries()) {
    const x = (i - (label.length - 1) / 2) * 0.396
    for (const run of strokes[key].split('|')) {
      const points = run
        .split(' ')
        .map(([a, b]) => [x + 0.059 * (Number(a) - 2), 3.422 + 0.074 * (Number(b) - 2)])
      for (let j = 1; j < points.length; j++) {
        const [u, v] = points[j - 1],
          [p, q] = points[j]
        box(
          g,
          brass,
          (u + p) / 2,
          (v + q) / 2,
          0.122,
          Math.hypot(p - u, q - v) + 0.029,
          0.036,
          0.029,
        ).rotation.z = Math.atan2(q - v, p - u)
      }
    }
  }
}

function pottery(g: CostaObject3D, x: number, y: number, z: number, m: CostaMaterial, s: number) {
  const pot = group(g, 'Thrown vessels', x, y, z)
  pot.scale.setScalar(s)
  lathe(
    pot,
    m,
    0,
    0,
    0,
    [
      [0.113, 0],
      [0.186, 0.217],
      [0.179, 0.316],
      [0.082, 0.398],
      [0.076, 0.504],
      [0.059, 0.504],
      [0.058, 0.378],
    ],
    10,
  )
}

export function display(g: CostaObject3D, i: number) {
  sign(g, ['BARRO', 'FLOR', 'LINO', 'LUZ'][i])
  for (const h of [0.794, 1.494]) {
    box(g, timber, -0.527, h, -0.667, 2.174, 0.056, 0.393)
    const y = h + 0.028
    if (i === 0) {
      for (let j = 0; j < 4; j++) {
        const s = 0.77 + 0.251 * Math.cos(j + 2 * h)
        pottery(g, -1.274 + 0.492 * j, y, -0.663, [clay, ivory, teal, stone][j], s)
      }
    } else if (i === 1) {
      for (const x of [-1.105, -0.06]) trough(g, x, y, -0.67, 0.83, 0.163, 16)
    } else if (i === 2) {
      for (let k = 0; k < 3; k++)
        for (let j = 0; j <= k + 1; j++) {
          box(
            g,
            [terracotta, stone, sage, ivory, clay][(k + j) % 5],
            -1.219 + k * 0.704,
            y + 0.064 + j * 0.131,
            -0.661,
            0.564,
            0.125,
            0.359,
          )
        }
    } else {
      for (const x of [-1.245, -0.567, 0.143]) {
        post(g, brass, x, y + 0.018, -0.639, 0.148, 0.034, 10)
        post(g, teal, x, y + 0.184, -0.639, 0.023, 0.346, 8)
        post(g, x < -0.8 ? terracotta : lamp, x, y + 0.423, -0.639, 0.13, 0.189, 12, 0.249)
      }
    }
  }
  for (const x of [-1.522, 0.457]) box(g, teal, x, 1.267, -0.879, 0.039, 2.064, 0.062)
  box(g, lamp, -0.547, 2.347, -0.623, 1.978, 0.051, 0.057)
}

export function sideEntry(g: CostaObject3D, sign: number) {
  const p = group(g, 'Arcade service entrance', 8 * sign, 0, -5, sign * halfPi)
  box(p, stone, 0, 0.2, 0.001, 9.823, 0.398, 0.041)
  box(p, teal, -2.741, 1.197, 0.047, 1.428, 2.394, 0.104)
  box(p, brass, -2.227, 1.147, 0.113, 0.029, 0.521, 0.05)
  for (let i = 0; i < 8; i++)
    box(p, teal, -2.726, 1.772 + i * 0.068, 0.134, 1.267, 0.044, 0.109).rotation.x = 0.301
  box(p, stone, -2.699, 2.473, 0.329, 2.217, 0.139, 0.66)
  box(p, lamp, -2.726, 2.387, 0.323, 0.853, 0.036, 0.078)
  for (const x of [0.151, 3.127]) {
    box(p, teal, x, 1.677, 0.028, 2.187, 2.484, 0.061)
    box(p, ivory, x, 1.679, 0.067, 1.948, 2.262, 0.026)
    post(p, clay, x - 0.15, 1.867, 0.095, 0.632, 0.024, 24).rotation.x = halfPi
    box(p, sage, x, 1.172, 0.116, 1.748, 0.487, 0.041)
    for (let i = 0; i < 8; i++) box(p, teal, x + 0.084 * i, 1.611, 0.154, 0.036, 1.688, 0.042)
    pane(p, glass, x, 1.677, 0.214, 2.187, 2.484)
    for (const side of [-1, 1]) {
      box(p, walnut, x + side * 1.104, 1.677, 0.105, 0.076, 2.491, 0.262)
      box(p, stone, x, 1.677 + side * 1.249, 0.106, 2.274, 0.08, 0.278)
    }
  }
}
