import { Color } from 'three'
import { times } from './score.mjs'
import { travel, waterLevel, lakeStart, lakeEnd } from './flight.mjs'
import { stock } from './dart.mjs'
import { point, state } from './folds.mjs'

export function switchSet(g, node, inside) {
  const a = [0, 0, 0],
    b = [0, -260, 0]
  g.track(
    node,
    'translation',
    [0, (lakeStart - 0.5) / 1000, (lakeEnd - 0.5) / 1000, 22],
    inside ? [b, a, b, b] : [a, b, a, a],
    'STEP',
  )
}
const rgb = (hex) => new Color(hex).toArray()
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, k)))
function surface(g, parent, label, alpha = 1) {
  const root = g.node(label, parent),
    mat = g.material(label, { both: true, opacity: alpha })
  const p = [],
    color = [],
    idx = []
  const add = ([x, y, z, c]) => {
    p.push(x, y, z)
    color.push(...c)
    return p.length / 3 - 1
  }
  const face = (...ps) => {
    const ids = ps.map(add)
    for (let i = 1; i < ids.length - 1; i++) idx.push(ids[0], ids[i], ids[i + 1])
  }
  return {
    face,
    done() {
      g.mesh(root, mat, idx, [{ p, color }])
    },
  }
}
export function lagoon(g) {
  const scene = g.node('Evening lake')
  switchSet(g, scene, true)
  const y = waterLevel,
    mirror = g.node('Mirror', scene, { scale: [1, -1, 1], translation: [0, 2 * y, 0] })
  const ink = surface(g, scene, 'Dusk')
  const sx = -55,
    sz = 13,
    sy = 6.65,
    sr = 5.98
  for (const sign of [1, -1]) {
    const sample = (h, z) => {
      const distance = Math.hypot(h - sy, z - sz)
      const top = mix(rgb(0xffc382), rgb(0x645570), h / 21)
      const c = mix(top, rgb(0xffebaf), Math.exp((-distance * distance) / 192))
      return [sx - 1, y + sign * h, z, sign === 1 ? c : mix(c, rgb(0x665161), 0.32)]
    }
    for (let j = 0; j < 40; j++)
      for (let k = -43; k < 43; k += 2)
        ink.face(sample(j, k), sample(j, k + 2), sample(j + 1, k + 2), sample(j + 1, k))
    const circle = (t) => [
      sx,
      y + sign * (sy + sr * Math.sin(t)),
      sz + sr * Math.cos(t),
      rgb(sign === 1 ? 0xfffbe1 : 0xffda91),
    ]
    for (let i = 0; i < 96; i++)
      ink.face(
        [sx, y + sign * sy, sz, rgb(0xffffed)],
        circle((i * Math.PI) / 48),
        circle(((i + 1) * Math.PI) / 48),
      )
  }
  let seed = 819
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  // Receding ridges, cut from alternating front and side facets. Reflect each
  // ridge at the exact water plane, with a cooler wash below the horizon.
  const mountains = [
    [-48, 0xcf9984, 0xffdab0, [9, 11, 8, 9, 7, 6, 8, 4, 5, 2, 4, 3, 2, 2, 5, 7, 6, 9, 8]],
    [-40, 0xa27369, 0xf2b688, [10, 7, 8, 4, 8, 5, 6, 4, 3, 1, 0.8, 0.5, 2, 3, 2, 6, 8, 6, 9]],
    [-33, 0x694c54, 0xbd8473, [8, 9, 4, 6, 4, 3, 1, 1, 0.2, 0.3, 0, 0, 0.6, 1, 4, 4, 6, 4, 6]],
    [-30, 0x443643, 0x805255, [8, 4, 3, 2, 0.3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 6, 4]],
  ]
  for (const [x, dark, light, profile] of mountains) {
    const line = profile.map((h, j) => [
      x - rand() * 2,
      h,
      (j - 9) * (25 - x) * 0.063 + (rand() - 0.5) * 1.15,
    ])
    for (let i = 1; i < line.length; i++) {
      const [x1, h1, z1] = line[i - 1],
        [x2, h2, z2] = line[i]
      if (!h1 && !h2) continue
      const dx = rand() * 3
      for (const sign of [1, -1]) {
        const v = (x, h, z, k) => [
          x,
          y + sign * h,
          z,
          mix(mix(rgb(dark), rgb(light), k), rgb(0x372a40), sign === 1 ? 0 : 0.31),
        ]
        const shade = (h1 < h2 ? 0.23 : 0.65) + dx * 0.06
        const a = v(x1, h1, z1, shade),
          b = v(x2, h2, z2, shade),
          c = v(x2 + 1, 0, z2, 0.06),
          d = v(x1 + 1, 0, z1, 0.06)
        const peak = v(x1 + 1 + dx, 0, (z1 + z2) * 0.5, 0.07)
        ink.face(a, b, peak)
        ink.face(v(x1, h1, z1, 0.12), peak, d)
        ink.face(v(x2, h2, z2, 0.28), c, peak)
      }
    }
  }
  ink.done()
  // A family of thin warm and cool ripples crosses the reflected shapes.
  for (let j = 0; j < 4; j++) {
    const flow = g.node('Wave ' + j, scene)
    const streaks = surface(g, flow, 'Ripple ' + j, j % 2 ? 0.23 : 0.32)
    for (let i = 0; i < 196; i++) {
      const x = -35 + rand() * 49,
        dist = 24 - x,
        z = dist * (rand() - 0.5) * 1.06
      const c = rgb(j % 2 ? 0x433340 : 0xffdbad)
      const width = dist * (0.001 + rand() ** 3 * 0.025)
      const h = dist ** 2 * 0.000083 * (0.11 + rand())
      const at = (a, b) => [x + a, y + 0.054 + 0.004 * j, z + b, c]
      streaks.face(at(-h, 0), at(0, width), at(h, 0), at(0, -width))
    }
    streaks.done()
    const sample = times.filter((_, f) => f % 6 === 0)
    g.animate(flow, sample, (t) => ({
      translation: [
        0.4 * Math.sin((t * 2 * Math.PI * (4 + j)) / 22),
        0,
        0.63 * Math.sin((t * 2 * Math.PI * (3 + j)) / 22),
      ],
    }))
  }
  const film = surface(g, scene, 'Silvered water', 0.52)
  const water = (x, z) => [
    x,
    y,
    z,
    mix(
      rgb(0x473148),
      rgb(0xffcf94),
      Math.exp(-(((z - (25 - x) * 0.161) / ((25 - x) * 0.105)) ** 2)) * 0.81,
    ),
  ]
  for (let z = -45; z < 45; z++)
    for (const [x, w] of [
      [-58, 38],
      [-20, 20],
      [0, 10],
      [10, 14],
    ])
      film.face(water(x, z), water(x, z + 1), water(x + w, z + 1), water(x + w, z))
  film.done()
  // A highlight is a small three-dimensional sliver, never a screen overlay.
  for (let layer = 0; layer < 3; layer++) {
    const flow = g.node('Light current ' + layer, scene)
    const sparks = surface(g, flow, 'Glints ' + layer)
    for (let i = 0; i < 225; i++) {
      const x = -41 + rand() * 54,
        dist = 25 - x
      const across = rand() + rand() + rand() - 1.5
      const z = dist * (0.161 + across * (0.022 + 0.095 * layer))
      const c = mix(rgb(0xffc384), rgb(0xfffee1), rand() * 0.93)
      const w = dist * (0.00065 + rand() ** 3 * 0.021),
        h = dist * dist * 0.000085 * (0.18 + rand())
      const at = (a, b) => [x + a, y + 0.022, z + b, c]
      sparks.face(at(-h, 0), at(0, w), at(h, 0), at(0, -w))
    }
    sparks.done()
    const t = times.filter((_, f) => f % 6 === 0)
    g.animate(flow, t, (s) => ({
      translation: [
        0.53 * Math.sin((s * Math.PI * 2 * (4 + layer)) / 22),
        0.017 * Math.sin((s * Math.PI * 2 * (6 + layer)) / 22),
        0.33 * Math.cos((s * Math.PI * 2 * (6 + layer)) / 22),
      ],
    }))
  }
  const reflected = g.node('Paper reflection', mirror)
  const mat = g.material('Silver silhouette', { both: true })
  const { v, index } = stock()[0]
  const p = v.flatMap(({ panel, q, face }) => point(panel, q, face, state(540, panel.side)).toArray())
  const color = v.flatMap(({ panel }) => rgb(panel.mask[3] ? 0xbeb2aa : 0x827376))
  g.mesh(reflected, mat, index, [{ p, color }])
  g.animate(reflected, times, travel)
}
