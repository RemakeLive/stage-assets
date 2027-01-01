import { model, unit } from './glb.mjs'
import { cue, frameAt, secondsAt, times, ramp } from './score.mjs'
import { V, throughInk, throughLight, rad, scale, rot, spline, mix } from './motion.mjs'
import { px } from './sheet.mjs'
const { PI, sin, cos } = Math
const lin = (v) => ((v / 255 + 0.055) / 1.055) ** 2.4
const tint = (v, k = 1) => [lin(v + 3 * k), lin(v + k), lin(v - 5 * k)]
function surface(nx, ny, point) {
  const index = [],
    p = [],
    color = []
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const [x, y, z, hue] = point(i / nx, j / ny)
      p.push(...unit([x, y, z]))
      color.push(...hue)
      if (i === nx || j === ny) continue
      const a = j * (nx + 1) + i,
        b = a + nx + 1
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  return { index, p, color }
}
// Each strip is a tapered quill stroke. Draw the curved line
// by growing its arc length. Its point of departure becomes the paper pin.
function flourish(g, stage, stock) {
  const start = throughInk - 36,
    end = cue.bloom.peak
  for (let i = 0; i < 3; i++) {
    const id = g.node('Filament' + i, stage)
    const samples = []
    const N = 53
    let index
    for (let j = 0; j <= 12; j++) {
      const u = j / 12
      const result = surface(N, 1, (s, v) => {
        const f = s * u
        const a = -2.87 + 4.79 * f + 0.057 * i
        const radius = 1050 * (1 - f) ** 1.28 + 33 * (2 - i) * (1 - f) + 8.4 * (v - 0.5) * (1 + 0.45 * i)
        const x = radius * cos(a) - 16 - 440 * (1 - f) ** 5
        const y = radius * sin(a) * 0.49 + 46 * (1 - f) + 49 * (1 - f) * sin(5 * f + i * 0.14)
        return [x, y, -90 + 18 * i, tint([224, 178, 130][i])]
      })
      index = result.index
      samples.push(result)
    }
    g.mesh(id, stock, index, samples)
    const frames = times.filter((_, f) => !f || f === 900 || f === 1320 || (f >= start - 2 && f <= end))
    g.animate(id, frames, (t) => {
      const f = frameAt(t)
      const fraction = 0.113 + 0.887 * ramp(f, start + 3 * i, cue.unspool.peak + 18 + 5 * i)
      const erase = ramp(f, 486, 534 + i * 4)
      const x = 12 * fraction
      const weights = Array.from(
        { length: 12 },
        (_, k) => Math.max(0, 1 - Math.abs(x - k - 1)) * (1 - ramp(f, 550, 619)),
      )
      return {
        weights,
        translation: unit([-22 + 22 * erase, 19, 0]),
        rotation: rot(1, 0, -117 + 108 * fraction + 95 * erase).toArray(),
        scale: scale(Math.max(0.00001, 1 - erase)),
      }
    })
  }
}
const mark = (x, y) => [(x - y * Math.tan(15 * rad) - px) * 3.9, (180 - y) * 3.9]
const A = mark(60, 0),
  B = mark(160, 40),
  C = mark(200, 0),
  D = mark(210, 60)
// A V-fold has a bright face, a valley and a narrow return edge.
// Adjacent folds open about the registered point of the original SVG.
function leaf(g, parent, stock, i, count) {
  const n = g.node('Pleat' + i, parent)
  const u = i / (count - 1)
  const length = 576 - 91 * Math.cos(u * PI * 2)
  const samples = []
  let index
  for (const depth of [0, 1]) {
    const res = surface(6, 6, (l, r) => {
      const a = (l - 0.5) * 0.38
      const z = (1 - 2 * Math.abs(l - 0.5)) * r * (0.23 + 0.77 * depth) * 72
      const radius = r * (length - 76 * l)
      const light =
        [138, 180, 224, 246, 134, 106, 62][Math.round(l * 6)] *
        (0.68 + 0.32 * r) *
        (0.76 + 0.24 * sin(0.6 + u * 2.6))
      return [radius * sin(a), radius * cos(a), z - 104 * r + 20 * depth * r * r, tint(light)]
    })
    index = res.index
    samples.push(res)
  }
  g.mesh(n, stock, index, samples)
  const { peak, start } = cue.bloom
  const spread = (u - 0.5) * 291
  const a = start + (i % 2 ? 1 : 0) * 2 + Math.abs(u - 0.5) * 23
  g.animate(
    n,
    times.filter((_, f) => f === 0 || f === 900 || f === 1320 || (f >= 481 && f <= 629 && f % 2 === 0)),
    (t) => {
      const f = frameAt(t)
      const open = ramp(f, a, peak + (u - 0.5) * 8)
      const close = ramp(f, cue.gather.start - 12 + 13 * u, cue.gather.peak - 2 + 7 * u)
      const arc = open * (1 - close)
      const lengthScale = ramp(f, a, a + 29) * (1 - ramp(f, 573 + 14 * u, 605 + 10 * u))
      const alpha = -29 + spread * arc + 35 * (open - close) - 13 * sin(arc * PI)
      return {
        rotation: rot((u - 0.5) * 6 * arc, 9 * arc, alpha).toArray(),
        translation: unit([0, 0, -3 - i * 1.4]),
        scale: [Math.max(0.00001, arc * 1.14), Math.max(0.00001, lengthScale), 1],
        weights: [arc],
      }
    },
  )
}
function emblem(g, pin, stock) {
  for (const [i, a, b] of [
    [0, B, A],
    [1, D, C],
  ]) {
    const n = g.node('Counterform' + i, pin)
    const p = [0, 0, 0, ...unit([...a, 0]), ...unit([...b, 0])]
    const ridge = unit([(a[0] + b[0]) * 0.45, (a[1] + b[1]) * 0.45, 0])
    const color = [...tint(235), ...tint(i ? 225 : 246), ...tint(i ? 250 : 241), ...tint(248)]
    g.mesh(
      n,
      stock,
      [0, 1, 3, 3, 1, 2, 0, 3, 2],
      [{ p: [...p, ...ridge], color }, { p: [...p, ridge[0], ridge[1], 0.88] }],
    )
    g.animate(n, times, (t) => {
      const f = frameAt(t)
      const awake = ramp(f, 455 + i * 11, 510 + i * 8),
        spread = ramp(f, 497, 553) * (1 - ramp(f, 554, 612))
      return {
        scale: scale(Math.max(0.00001, awake * (1 - 0.29 * spread))),
        rotation: rot(
          -31 * (1 - awake),
          (78 * (1 - awake) + 41 * spread) * (i ? 1 : -1),
          (i ? 1 : -1) * (9 * (1 - awake) + 33 * spread),
        ).toArray(),
        weights: [spread],
      }
    })
  }
  for (const [i, [x, y, w, h]] of [
    [0, 0, 150, 4],
    [20, 25, 100, 3],
    [10, -25, 80, 2],
  ].entries()) {
    const id = g.node('Rule' + i, pin)
    const { index, p, color } = surface(1, 1, (s, v) => [
      s * w * 3.9 - v * h * 1.42,
      -v * h * 3.9,
      -1,
      tint(242),
    ])
    g.mesh(id, stock, index, [{ p, color }])
    const origin = unit([(180 + x - px - Math.tan(20 * rad) * y) * 3.9, (100 - y) * 3.9, 0])
    g.animate(id, times, (t) => {
      const f = frameAt(t),
        a = ramp(f, 590 + i * 3, 622 + i * 4) * (1 - ramp(f, 658, 680))
      return { translation: origin, scale: [Math.max(0.00001, a), Math.max(0.00001, Math.min(a * 3, 1)), 1] }
    })
  }
}
export function negative(notice) {
  const g = model('Counterprint', notice, 15)
  const stage = g.node('Set', null, { scale: scale(0.5) })
  const show = secondsAt(throughInk),
    hide = secondsAt(throughLight)
  const off = [0, 0, -90]
  g.track(stage, 'translation', [0, show, hide, 22], [off, [0, 0, 11.75], off, off], 'STEP')
  const stock = g.material('Folded porcelain', { both: true })
  flourish(g, stage, stock)
  const pin = g.node('Pin', stage)
  const move = spline(
    [
      [0, -22, 19, 0, 0.1, 0, 0, -40],
      [455, -22, 19, 0, 0.1, 0, 0, -40],
      [494, -117, -133, 0, 0.55, -10, 11, -8],
      [cue.bloom.peak, -8, -48, 0, 0.69, 27, 7, 44],
      [577, 32, -73, 0, 0.74, 11, -9, 32],
      [cue.gather.peak, -382, -273, 0, 0.78, 0, 0, 0],
      [629, -407, -273, 0, 0.78, 0, 0, 0],
      [653, -424, -345, 0, 1.06, -9, -8, -3],
      [674, -325, -759, 0, 2.15, 7, 5, -4],
      [689, -522, -1711, 0, 4.58, 0, 0, 0],
      [cue.light.peak, -808, -3822, 0, 9.89, 0, 0, 0],
      [throughLight, -960, -4870, 0, 12.3, 0, 0, 0],
      [775, -960, -4870, 0, 12.3, 0, 0, 0],
    ].map(([f, ...v]) => [secondsAt(f), ...v]),
  )
  g.animate(pin, times, move)
  for (let i = 0; i < 15; i++) leaf(g, pin, stock, i, 15)
  emblem(g, pin, stock)
  return g.finish()
}
