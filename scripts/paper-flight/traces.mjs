import { Quaternion } from 'three'
import { model, unit } from './glb.mjs'
import { frames, flight, windowed, ease, rad, bank, V } from './motion.mjs'
import { px } from './sheet.mjs'

// Three closed elliptical tubes with rounded tips. Two quadrature shapes
// carry a wave down the entire tube without swapping meshes or billboards.
export function wake(notice) {
  const g = model('Wake', notice),
    root = g.node('Travel')
  const material = g.material('Carbon', { color: 0x191917, both: true })
  const time = frames()
  g.animate(root, time, flight)
  for (const [i, [x, y, width, h]] of [
    [0, 0, 150, 4],
    [20, 25, 100, 3],
    [10, -25, 80, 2],
  ].entries()) {
    const id = g.node('Trace' + i, root)
    const skew = Math.tan(20 * rad),
      middle = y + h / 2
    const N = 50,
      K = 8,
      index = []
    const samples = Array.from({ length: 3 }, (_, basis) => {
      const p = []
      for (let j = 0; j <= N; j++) {
        const u = 0.5 - 0.5 * Math.cos((Math.PI * j) / N)
        const cap = Math.min(u, 1 - u) * width
        const r = (h / 2) * Math.sqrt(1 - Math.max(0, 1 - cap / (h / 2)) ** 2)
        const phase = -(x + u * width) * 0.036 + ((basis - 1) * Math.PI) / 2
        const bend = basis ? ((u * width) / 150) ** 0.75 : 0
        for (let k = 0; k < K; k++) {
          const a = (k * 2 * Math.PI) / K
          const v = Math.cos(a) * r
          p.push(
            ...unit([
              (width * u - skew * v) * 3.9,
              -v * 3.9 + bend * 61 * Math.sin(phase),
              Math.sin(a) * r * 3.9 + bend * 47 * Math.cos(phase),
            ]),
          )
          if (!basis && j < N) {
            const c = j * K + k,
              d = j * K + ((k + 1) % K)
            index.push(c, c + K, d, d, c + K, d + K)
          }
        }
      }
      return { p }
    })
    g.mesh(id, material, index, samples)
    g.animate(id, time, (t) => {
      const on =
        windowed(t, 3.04 + i * 0.094, 3.79 + i * 0.094, 6.19, 6.61) +
        windowed(t, 12.13 + i * 0.046, 12.65 + i * 0.046, 19.12 - i * 0.055, 19.75 - i * 0.055)
      const flex = windowed(t, 4.09, 4.91, 6.16, 6.83) + windowed(t, 13.37, 14.74, 17.02, 17.95)
      const reach = flex * (1.08 + 0.32 * Math.sin(4.17 * t))
      const phase = t * 6.8
      const width = Math.max(0.00001, ease(on, 0, 0.25))
      // Follow the lift of the tapered wing. The free ends relax downstream.
      const pin = V(-65 * 3.9, -90 * 3.9, 0)
      const source = V((180 + x - px - 65 - middle * skew) * 3.9, (10 - middle) * 3.9, -1)
      const rotation = new Quaternion().fromArray(bank(t, 1).rotation)
      const drag = source.clone().sub(pin).applyQuaternion(rotation).add(pin)
      source.lerp(drag, 0.72 * flex)
      return {
        translation: unit(source.toArray()),
        scale: [0.00001 + on * (1 + reach), width, width],
        weights: [flex * Math.cos(phase), flex * Math.sin(phase)],
      }
    })
  }
  return g.finish()
}
