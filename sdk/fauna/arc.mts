// SPDX-License-Identifier: MIT
// Nearest point on an authored, unposed centreline. Useful for socks, bands
// and tips where a world-axis threshold would miss a bent limb or tail.
export function arcSampler(points: number[][]) {
  if (
    !Array.isArray(points) ||
    points.length < 2 ||
    !points.every((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite))
  )
    throw Error('Invalid centreline')
  let length = 0
  const segments = points.slice(1).map((p, i) => {
    const start = points[i].slice()
    const delta = p.map((x, j) => x - start[j])
    const len = Math.hypot(...delta)
    if (!(len > 0)) throw Error('Repeated centreline point')
    const offset = length
    length += len
    return { start, delta, len, offset }
  })
  return (x: number, y: number, z: number) => {
    let distance = Infinity,
      along = 0
    for (const { start, delta, len, offset } of segments) {
      const u = x - start[0],
        v = y - start[1],
        w = z - start[2]
      const dot = u * delta[0] + v * delta[1] + w * delta[2]
      const t = Math.max(0, Math.min(1, dot / (len * len)))
      const d = (u - t * delta[0]) ** 2 + (v - t * delta[1]) ** 2 + (w - t * delta[2]) ** 2
      if (d < distance) {
        distance = d
        along = offset + t * len
      }
    }
    return along / length
  }
}
