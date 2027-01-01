import { V, rad, mix, ease, bank, flight, frames, folding, flap } from './motion.mjs'
import { model, unit } from './glb.mjs'

// A barycentric lattice. The same diagonal and UVs are shared by each
// crease pair. A separate outline loop lets us build actual cut edges.
function triangle(N, flip) {
  const points = [],
    index = [],
    rows = []
  for (let i = 0; i <= N; i++) {
    const row = []
    for (let j = 0; j <= N - i; j++) row.push(points.push([i / N, j / N]) - 1)
    rows.push(row)
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N - i; j++) {
      index.push(rows[i][j], rows[i + 1][j], rows[i][j + 1])
      if (j < N - i - 1) index.push(rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1])
    }
  const boundary = rows
    .slice(0, N)
    .map((r) => r[0])
    .concat(
      rows
        .slice(1)
        .reverse()
        .map((r) => r.at(-1)),
      rows[0].slice(1).reverse(),
    )
  if (flip) {
    index.reverse()
    boundary.reverse()
  }
  return { points, index, boundary }
}
export function normals(positions, indices) {
  const out = positions.map(() => V())
  for (let j = 0; j < indices.length; j += 3) {
    const [a, b, c] = indices.slice(j, j + 3)
    const n = positions[b].clone().sub(positions[a]).cross(positions[c].clone().sub(positions[a]))
    for (const i of [a, b, c]) out[i].add(n)
  }
  return out.map((n) => n.normalize())
}
export const halfWidth = (425 * 2912) / 1832
const skew = Math.tan(15 * rad)
export const px = 120 - 180 * skew
const mark = (x, y) => V(x - skew * y - px, 180 - y, 0).multiplyScalar(3.9)
export function pose(side, leaf, f, flex = 0) {
  const shape = ease(f, 0.18, 0.97),
    angle = Math.PI * (side < 0 ? ease(f, 0, 0.839) : ease(f, 0.254, 1))
  const pivot = V(-65 * 3.9 * shape, mix(-425, -90 * 3.9, shape), 0)
  const A = V(side * halfWidth, 850).lerp(side < 0 ? mark(60, 0) : mark(210, 60), shape)
  const B = V(0, 850).lerp(side < 0 ? mark(160, 40) : mark(200, 0), shape)
  const axis = A.clone().normalize()
  const foot = axis.clone().multiplyScalar(B.dot(axis))
  // Rotate from the real corner's rest radius to its reflected position.
  // The footprint contracts as the rectangular stock becomes the mark.
  const start = V(side * halfWidth, 0, 0)
  const foot0 = axis.clone().multiplyScalar(start.dot(axis))
  const d0 = start.clone().sub(foot0),
    d1 = B.clone().sub(foot)
  const corner = foot0.lerp(foot, shape).add(
    d0
      .normalize()
      .multiplyScalar(mix((halfWidth * 850) / Math.hypot(halfWidth, 850), d1.length(), shape))
      .applyAxisAngle(axis, -side * angle),
  )
  const direction = leaf ? corner : B
  return (a, b) => {
    const p = pivot.clone().addScaledVector(A, a).addScaledVector(direction, b)
    const camber = Math.sin(Math.PI * f) * (0.68 + 0.32 * Math.cos(Math.PI * f))
    const x = p.x / halfWidth,
      y = p.y / 850
    p.z +=
      camber * (92 * x * x + 42 * Math.sin(3 * y + 2 * x) + 19 * x) + (1 - shape) * (31 * x * x - 13 * x * y)
    // Keep the reverse face above the print after the fold closes.
    if (leaf) {
      // The pin sits on the printed face, not in the middle of the stock.
      // Closed leaves stack one caliper plus clearance apart.
      p.z += 1.04 * (1 - Math.cos(angle)) + b * (1.12 * shape + camber * 42 * Math.sin(Math.PI * (a + b)))
    }
    // The two faces use the same twist at the pin.
    p.z += flex * (a * a * 104 + 18 * a * b - 13 * b * b + 52 * Math.min(a, b))
    return p
  }
}
export function weight(f, count) {
  const span = f * count
  return Array.from({ length: count }, (_, i) => Math.max(0, 1 - Math.abs(i + 1 - span)))
}
export function wing(side, art, notice) {
  const g = model('Wing', notice),
    root = g.node('Travel'),
    pivot = g.node('Hinge', root)
  const front = g.material('Offset print', { texture: art, lit: true, color: 0xf8f5fa })
  const reverse = g.material('Graphite', { lit: true, color: 0x191918 })
  const rim = g.material('Cut edge', { color: 0x56554f, both: true })
  const time = frames(),
    steps = 26
  g.animate(root, time, flight)
  g.animate(pivot, time, (t) => bank(t, side))
  for (const leaf of [false, true]) {
    const { points, index, boundary } = triangle(9, side < 0 !== leaf)
    const base = pose(side, leaf, 0)
    const uv = points.flatMap(([a, b]) => {
      const p = base(a, b)
      return [0.5 + p.x / (2 * halfWidth), 0.5 - p.y / 850]
    })
    const edge = []
    for (let i = 0; i < boundary.length; i++) {
      if (points[boundary[i]][1] === 0 && points[boundary[(i + 1) % boundary.length]][1] === 0) continue
      const j = i * 2,
        k = (j + 2) % (boundary.length * 2)
      edge.push(j, j + 1, k, k, j + 1, k + 1)
    }
    const faces = [[], [], [], []],
      spine = []
    for (let i = 0; i < 9; i++) {
      const k = 2 * i
      spine.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    }
    for (let i = 0; i <= steps + 1; i++) {
      const calc = pose(side, leaf, Math.min(i, steps) / steps, i > steps ? 1 : 0)
      const pos = points.map((p) => calc(...p)),
        ns = normals(pos, index)
      const skin = (sign) =>
        pos.map((p, j) =>
          unit(
            p
              .clone()
              .addScaledVector(ns[j], sign * 0.98)
              .toArray(),
          ),
        )
      const top = skin(1),
        under = skin(-1)
      faces[0].push({ p: top.flat(), n: ns.flatMap((n) => n.toArray()) })
      faces[1].push({ p: under.flat(), n: ns.flatMap((n) => n.toArray().map((v) => -v)) })
      faces[2].push({ p: boundary.flatMap((j) => [...top[j], ...under[j]]) })
      if (leaf) {
        const fixed = pose(side, false, Math.min(i, steps) / steps, i > steps ? 1 : 0)
        const a = points.filter(([, b]) => b === 0)
        faces[3].push({
          p: a.flatMap(([u]) => [...unit(fixed(u, 0).toArray()), ...unit(calc(u, 0).toArray())]),
        })
      }
    }
    for (const [i, samples] of faces.entries()) {
      if (!samples.length) continue
      const id = g.node((leaf ? 'Corner' : 'Body') + ['Paper', 'Ink', 'Edge', 'Hinge'][i], pivot)
      g.mesh(
        id,
        [front, reverse, rim, rim][i],
        [index, [...index].reverse(), edge, spine][i],
        samples,
        i === 0 ? uv : undefined,
      )
      g.animate(id, time, (t) => {
        const w = weight(folding(t, side), steps),
          flex = (flap(t - 0.077, side) - flap(t, side) * 0.64) / 33
        w[steps - 1] -= flex
        return { weights: w.concat(flex) }
      })
    }
  }
  return g.finish()
}
