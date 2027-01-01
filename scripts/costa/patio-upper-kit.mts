import type { Object3D as CostaObject3D, Material as CostaMaterial } from 'three'
// Patio Sur · finishes shared by both elevations. One unit is one metre.
import * as T from 'three'
import { box, finish, geometry, group, mesh } from './urban-kit.mjs'

export const stone = finish('Sand travertine', 0xe4caae, 0.73, 0, 'stone')
export const ivory = finish('Clotted cream lime', 0xf7e9d6, 0.81)
export const terracotta = finish('Burnished terra cotta', 0xad5739, 0.71)
export const clay = finish('Sun bleached tile', 0xd78257, 0.65)
export const teal = finish('Petrol aluminium', 0x214542, 0.39, 0.51)
export const brass = finish('Pale brass', 0xd59a58, 0.38, 0.62)
export const velvet = finish('Aubergine shadow', 0x493b37, 0.71)
export const dusk = finish('Evening glow', 0xa37555, 0.76, 0, null, { emissive: 0x492812 })
export const cool = finish('Shaded reveal', 0x314947, 0.63)
export const blind = finish('Oyster weave', 0xf5dec1, 0.91, 0, null, { side: T.DoubleSide })
export const sage = finish('Olive cotton', 0x82926b, 0.82, 0, null, { side: T.DoubleSide })
export const sky = finish('Reflecting window', 0x416766, 0.25, 0.29)
export const glass = finish('Grey green float', 0x96bdba, 0.12, 0.19, null, {
  side: T.DoubleSide,
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
})
export const jade = finish('Dark frond', 0x386342, 0.83, 0, null, { side: T.DoubleSide })
export const lime = finish('Lime frond', 0x82933f, 0.79, 0, null, { side: T.DoubleSide })
export const lamp = finish('Warm alabaster', 0xffedc3, 0.32, 0, null, {
  emissive: 0xffcc92,
  emissiveIntensity: 0.76,
})

export function pane(
  g: CostaObject3D,
  m: CostaMaterial,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle = 0,
) {
  mesh(g, m, new T.PlaneGeometry(w, h), x, y, z).rotation.y = angle
}

// Draw a flat-fold drape with a wider hem and alternating light-catching ridges.
export function drape(
  g: CostaObject3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  n: number,
  mat = blind,
) {
  const pts = [],
    uv: number[] = [],
    idx: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      px = x + (t - 0.5) * w,
      pz = z + 0.037 * Math.cos(i * 2.63)
    pts.push(px, y, pz, x + (px - x) * 0.86, y + h, pz)
    uv.push(t, 0, t, 1)
    if (i) idx.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1)
  }
  geometry(g, mat, pts, uv, idx)
}

export function trough(g: CostaObject3D, x: number, y: number, z: number, w: number, h: number, n = 10) {
  const p = group(g, 'Agave', x, y, z)
  box(p, stone, 0, h / 2, 0, w, h, 0.35)
  box(p, velvet, 0, h, 0, w - 0.06, 0.012, 0.296)
  for (let j = 0; j < 2; j++) {
    const pts = [],
      uv: number[] = [],
      idx: number[] = []
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + j,
        tx = 0.24 * Math.cos(a),
        tz = 0.257 * Math.sin(a)
      const start = w * 0.392 * Math.sin(7 * a),
        top = 0.29 + 0.167 * Math.cos(9 * a)
      const k = pts.length / 3
      pts.push(
        start,
        h,
        0,
        start + 0.53 * tx - 0.23 * tz,
        h + 0.8 * top,
        0.53 * tz + 0.23 * tx,
        start + 0.53 * tx + 0.23 * tz,
        h + 0.8 * top,
        0.53 * tz - 0.23 * tx,
        start + tx,
        h + top,
        tz,
      )
      uv.push(0.5, 0, 0, 0.58, 1, 0.58, 0.5, 1)
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
    geometry(p, j ? lime : jade, pts, uv, idx)
  }
}

// Three cascading tendrils drape over a projecting sill or planter front.
export function cascade(g: CostaObject3D, x: number, y: number, z: number, width: number, drop: number) {
  for (let k = 0; k < 2; k++) {
    const points = [],
      uv: number[] = [],
      faces: number[] = []
    for (let i = 0; i < 3; i++) {
      const length = drop * (0.79 + 0.2 * Math.cos(i * 3.52))
      const u = x + width * (i - 1) * 0.397
      // A folded ribbon starts in the soil and loops over the planter lip.
      if (!k) {
        const start = points.length / 3
        for (let j = -2; j < 7; j++) {
          const a = u + 0.037 * Math.sin((Math.max(0, j) * 7) / 6 + i * 0.856)
          const b = y - (length * Math.max(0, j)) / 6 + (j < 0 ? 0.06 : 0)
          const c = j < 0 ? z + (j === -2 ? -0.167 : 0.012) : z + 0.036 * Math.cos((j * 11) / 6)
          points.push(a - 0.008, b, c, a + 0.008, b, c)
          uv.push(0, (j + 2) / 8, 1, (j + 2) / 8)
          const t = start + 2 * (j + 2)
          if (j > -2) faces.push(t - 2, t, t + 1, t - 2, t + 1, t - 1)
        }
      }
      for (let j = 0; j < 7; j++) {
        const t = j / 6,
          sign = k ? 1 : -1
        const a = u + 0.037 * Math.sin(t * 7 + i * 0.856)
        const b = y - length * t
        const c = z + 0.036 * Math.cos(t * 5 + j)
        const dx = (0.043 + 0.065 * (1 - t)) * sign
        const m = points.length / 3
        points.push(
          a,
          b,
          c,
          a + dx * 0.52,
          b - 0.077,
          c - 0.009,
          a + dx,
          b - 0.066,
          c + 0.05,
          a + dx * 0.51,
          b + 0.009,
          c + 0.026,
        )
        uv.push(0, 0, 1, 0, 1, 1, 0, 1)
        faces.push(m, m + 1, m + 2, m, m + 2, m + 3)
      }
    }
    geometry(g, k ? jade : lime, points, uv, faces)
  }
}
