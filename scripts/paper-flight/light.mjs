import { lagoon, switchSet } from './lake.mjs'
import { model } from './glb.mjs'
import { times } from './score.mjs'
import { receiver } from './flight.mjs'
export function floor() {
  const g = model('Seamless studio')
  const mat = g.material('Limestone', { lit: true })
  const desk = g.node('Desk')
  switchSet(g, desk, false)
  const node = g.node('Daylight', desk)
  const p = [],
    n = [],
    color = [],
    indices = []
  const s = 0.47,
    c = Math.sqrt(1 - s * s),
    M = 90
  const linear = (x) => Math.min(1, ((x / 255 + 0.055) / 1.055) ** 2.4)
  const window = (x, a, b, w) => (Math.tanh((x - a) / w) - Math.tanh((x - b) / w)) / 2
  const mesh = []
  for (let j = -210; j <= 150; j++) mesh.push(j * 0.32)
  const rows = 25
  for (let i = 0; i < mesh.length; i++)
    for (let j = 0; j < rows; j++) {
      const u = mesh[i],
        v = -M + (2 * M * j) / (rows - 1)
      const x = c * u - s * v,
        z = s * u + c * v
      p.push(x, 0, z)
      n.push(0, 1, 0)
      let lit = 0
      for (const [a, b] of [
        [-62, -44],
        [-43, -34],
        [-31, -24],
        [-23, -11],
        [-10, -6],
        [-5, 7],
        [9, 12],
        [14, 31],
      ])
        lit += window(u, a, b, 0.92)
      const light =
        165 +
        lit * 42 -
        23 * Math.min(1, Math.hypot(x + 6, z + 3) / 30) +
        4 * Math.cos(0.17 * v - 0.15 * u)
      color.push(linear(light + 5), linear(light), linear(light - 7))
      const k = rows * i + j
      if (j < rows - 1 && i < mesh.length - 1)
        indices.push(k, k + 1, k + rows, k + 1, k + rows + 1, k + rows)
    }
  g.mesh(node, mat, indices, [{ p, n, color }])
  g.animate(node, times, receiver)
  lagoon(g)
  return g.finish()
}
