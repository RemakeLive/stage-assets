import { model, unit } from './glb.mjs'
import { frames, scale, flight, rot, ease, windowed, mix, rad, folding } from './motion.mjs'
import { weight, px } from './sheet.mjs'

function plane(g, id, material, w, h) {
  g.mesh(
    id,
    material,
    [0, 1, 2, 0, 2, 3],
    [{ p: [-w, -h, w, -h, w, h, -w, h].flatMap((x, i) => (i % 2 ? [x / 200, 0] : [x / 200])) }],
    [0, 1, 1, 1, 1, 0, 0, 0],
  )
}
export function cyclorama(texture) {
  const g = model('Light table')
  plane(g, g.node('Ivory', null, { translation: [0, 0, -12] }), g.material('Ivory', { texture }), 3100, 1780)
  return g.finish()
}
export function shade(texture) {
  const g = model('Shadow'),
    m = g.material('Penumbra', { texture, transparent: true, opacity: 0.36 })
  const time = frames()
  for (let i = 0; i < 2; i++) {
    const n = g.node('Umbra' + i)
    plane(g, n, m, 1000, 1000)
    g.animate(n, time, (t) => {
      const {
        translation: [x, y, z],
        scale: [s],
      } = flight(t)
      const f = folding(t, 1)
      const on = 1 - ease(t, 5.55, 6.21) + windowed(t, 13.32, 14.1, 17.21, 17.93) + ease(t, 19.24, 19.9)
      const a = Math.max(0.0001, on) * s
      const w = mix(19, 9.4, f) * (1 + z * 0.032)
      return {
        translation: [
          1.35 * x + (i ? 1 : -1) * mix(4, 1.2, f) * s + 0.41,
          1.25 * y - s * mix(1.5, 1.07, f) - z * 0.24,
          -9 + i * 0.2,
        ],
        scale: [(w * a) / 10, (a * mix(16, 12, f)) / 10, 0.1],
        rotation: rot(0, 0, -8 + f * 27).toArray(),
      }
    })
  }
  return g.finish()
}
export function title(texture) {
  const g = model('Wordmark', undefined, 20),
    id = g.node('Logotype')
  plane(g, id, g.material('Ink', { texture, transparent: true }), 820, 420)
  g.animate(id, frames(), (t) => {
    const arrive = ease(t, 17.33, 18.1),
      depart = ease(t, 19.16, 19.74)
    return {
      translation: unit([258 + 230 * (1 - arrive) + 384 * depart, -5 - 110 * (1 - arrive) + 230 * depart, 0]),
      rotation: rot(75 * (1 - arrive) - 88 * depart, 14 * (1 - arrive), 0).toArray(),
      scale: scale(Math.max(0.00001, 0.785 * arrive * (1 - depart))),
    }
  })
  return g.finish()
}

// A negative working drawing on the recto. Rulers and paths are meshes
// parented to the same turn as the sheet, registered in local print space.
function drawing(g, root, time) {
  const ivory = g.material('Porcelain', { color: 0xf7f3ea }),
    pencil = g.material('Silverpoint', { color: 0x76746b })
  const p = (x, y) => [(x - Math.tan(15 * rad) * y - px - 65) * 3.56, (90 - y) * 3.56]
  const o = p(120, 180),
    a = p(60, 0),
    b = p(160, 40),
    c = p(200, 0),
    d = p(210, 60)
  let i = 0
  function line(P, Q, w, start, end, mat = ivory, off = 9.44) {
    const dx = Q[0] - P[0],
      dy = Q[1] - P[1],
      len = Math.hypot(dx, dy)
    const id = g.node('Rule' + i++, root, { rotation: rot(0, 0, Math.atan2(dy, dx) / rad).toArray() })
    plane(g, id, mat, len, w)
    g.animate(id, time, (t) => {
      const build = ease(t, start, end),
        erase = ease(t, off, off + 0.53)
      return {
        translation: unit([
          P[0] + (dx * (build + erase)) / 2,
          P[1] + (dy * (build + erase)) / 2,
          mat === ivory ? 4 : 2,
        ]),
        scale: [Math.max(0.00001, build - erase), Math.max(0.00001, 1 - erase), 1],
      }
    })
  }
  for (const [k, [x, y]] of [a, b, d, c, o].entries()) {
    line([-880, y], [880, y], 1.5, 6.91 + k * 0.07, 7.66 + k * 0.07, pencil, 8.34 + k * 0.095)
    line(
      [x - 135 - y * 0.268, -505],
      [x + 135 - y * 0.268, 505],
      1.6,
      7.03 + k * 0.075,
      7.76 + k * 0.075,
      pencil,
      8.57 + k * 0.075,
    )
  }
  for (const [j, [x, y]] of [a, b, o, c, d].entries()) {
    line([x - 14, y], [x + 14, y], 2.5, 7.18 + j * 0.09, 7.52 + j * 0.09, ivory, 8.54 + j * 0.07)
    line([x, y - 14], [x, y + 14], 2.5, 7.18 + j * 0.09, 7.52 + j * 0.09, ivory, 8.54 + j * 0.07)
  }
  for (const [k, [P, Q]] of [
    [o, a],
    [o, c],
    [a, b],
    [c, d],
    [b, o],
    [d, o],
  ].entries())
    line(P, Q, 4, 7.23 + k * 0.108, 7.88 + k * 0.127)
  for (const [j, [A, B]] of [
    [b, a],
    [d, c],
  ].entries()) {
    const id = g.node('Stencil' + j, root)
    const pts = [],
      indices = [],
      rows = []
    for (let r = 0; r <= 9; r++) {
      const row = []
      for (let c = 0; c <= 9 - r; c++)
        row.push(pts.push(o.map((v, k) => v + ((A[k] - v) * r) / 9 + ((B[k] - v) * c) / 9)) - 1)
      rows.push(row)
    }
    for (let i = 0; i < 9; i++)
      for (let k = 0; k < 9 - i; k++) {
        indices.push(rows[i][k], rows[i + 1][k], rows[i][k + 1])
        if (i + k < 8) indices.push(rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1])
      }
    g.mesh(
      id,
      ivory,
      indices,
      Array.from({ length: 11 }, (_, m) => {
        const k = (0.00086 * m) / 10
        return {
          p: pts.flatMap(([x, y]) =>
            unit([k ? Math.sin(x * k) / k : x, y, k ? (Math.cos(x * k) - 1) / k + 6 : 6]),
          ),
        }
      }),
    )
    g.animate(id, time, (t) => {
      const u = Math.max(0.00001, windowed(t, 8.38 + j * 0.18, 9.16 + j * 0.14, 10.56, 10.86))
      return {
        weights: weight(Math.sin(Math.PI * ease(t, 9.77, 10.91)), 10),
        scale: [u, u, 1],
        translation: unit([(1 - u) * o[0], (1 - u) * o[1], 0]),
      }
    })
  }
}

export function reverse(notice) {
  const g = model('Reverse', notice, 20),
    time = frames(),
    root = g.node('Page')
  const front = g.material('Soft black', { color: 0x181816 })
  const back = g.material('Blank stock', { color: 0xf5f2ea })
  // Curl a ruled strip on a circular arc. Both faces have a finite offset.
  const N = 44,
    M = 10,
    index = []
  for (let j = 0; j < N; j++) {
    const k = 2 * j
    index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
  }
  for (const side of [1, -1]) {
    const samples = []
    for (let m = 0; m <= M; m++) {
      const p = []
      for (let j = 0; j <= N; j++)
        for (const y of [-600, 600]) {
          const x = 2110 * (j / N - 0.5),
            k = (0.00086 * m) / M
          p.push(...unit([k ? Math.sin(x * k) / k : x, y, k ? (Math.cos(x * k) - 1) / k + side : side]))
        }
      samples.push({ p })
    }
    const id = g.node(side === 1 ? 'Obsidian' : 'Stock', root)
    g.mesh(id, side === 1 ? front : back, side === 1 ? index : [...index].reverse(), samples)
    g.animate(id, time, (t) => ({ weights: weight(Math.sin(Math.PI * ease(t, 9.77, 10.91)), M) }))
  }
  g.animate(root, time, (t) => {
    const turn = ease(t, 9.77, 10.91),
      arc = Math.sin(Math.PI * turn)
    const sweep = ease(t, 6.05, 6.99),
      slide = ease(t, 12.94, 13.97)
    const on = windowed(t, 5.65, 6.05, 13.98, 14.28)
    const z = 21.1 * (1 - ease(t, 7.2, 7.93)) - 5.4 - arc * 5
    const s = (23.5 - z) / 23.5
    return {
      translation: [(1 - sweep) * 26 * s - slide * 24, -slide * 1.4, z],
      scale: [1, 1 + 1.4 * (1 - ease(t, 6.91, 7.3)), 1].map(
        (x) => x * Math.max(0.00001, on * s * (1 - 0.21 * arc)),
      ),
      rotation: rot(0, 180 * turn, -22 * (1 - ease(t, 6.71, 7.04)) + arc * 12 + slide * 9).toArray(),
    }
  })
  drawing(g, root, time)
  return g.finish()
}
