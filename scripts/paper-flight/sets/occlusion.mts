import type { Asset } from './types.mjs'
// Bake diffuse occlusion from orthographic samples of the assembled set.
// Colours travel with the prop. Rebuild after major changes to the layout.
import { V } from './kit.mjs'
export function shade(assets: Asset[]) {
  const meshes = assets
    .flatMap((a) => Array.from(a.batches, ([style, b]) => ({ style, b, origin: a.origin, first: 0 })))
    .filter((m) => !['mirror', 'water', 'glow', 'ink'].includes(m.style))
  let count = 0
  for (const m of meshes) {
    m.first = count
    count += m.b.p.length / 3
  }
  const sum = new Float32Array(count),
    weights = new Float32Array(count)
  const u = new Float32Array(count),
    v = u.slice(),
    z = u.slice()
  const n = 640,
    depth = new Float32Array(n * n)
  for (let k = 0; k < 24; k++) {
    const pitch = (k + 0.5) / 24,
      yaw = k * 2.399963
    const L = V(
      Math.cos(yaw) * Math.sqrt(1 - pitch * pitch),
      pitch,
      Math.sin(yaw) * Math.sqrt(1 - pitch * pitch),
    )
    const A = V(0, 1, 0).cross(L).normalize(),
      B = L.clone().cross(A)
    depth.fill(-100)
    for (const { b, origin, first } of meshes) {
      for (let i = 0, j = first; i < b.p.length; i += 3, j++) {
        const x = b.p[i] + origin[0],
          y = b.p[i + 1] + origin[1],
          w = b.p[i + 2] + origin[2]
        u[j] = n / 2 + 23 * (x * A.x + y * A.y + w * A.z)
        v[j] = n / 2 + 23 * (x * B.x + y * B.y + w * B.z)
        z[j] = x * L.x + y * L.y + w * L.z
      }
      for (let j = 0; j < b.idx.length; j += 3) {
        const a = first + b.idx[j],
          p = first + b.idx[j + 1],
          q = first + b.idx[j + 2]
        const l = Math.max(0, Math.ceil(Math.min(u[a], u[p], u[q]))),
          r = Math.min(n - 1, Math.floor(Math.max(u[a], u[p], u[q])))
        const t = Math.max(0, Math.ceil(Math.min(v[a], v[p], v[q]))),
          d = Math.min(n - 1, Math.floor(Math.max(v[a], v[p], v[q])))
        const dx = u[p] - u[a],
          dy = v[p] - v[a],
          ex = u[q] - u[a],
          ey = v[q] - v[a],
          det = dx * ey - dy * ex
        if (Math.abs(det) < 1e-5) continue
        for (let y = t; y <= d; y++)
          for (let x = l; x <= r; x++) {
            const f = ((x - u[a]) * ey - (y - v[a]) * ex) / det,
              g = ((y - v[a]) * dx - (x - u[a]) * dy) / det
            if (f < 0 || g < 0 || f + g > 1) continue
            const index = y * n + x
            depth[index] = Math.max(depth[index], z[a] + f * (z[p] - z[a]) + g * (z[q] - z[a]))
          }
      }
    }
    for (const { b, first } of meshes)
      for (let i = 0, j = first; i < b.n.length; i += 3, j++) {
        const nd = Math.abs(b.n[i] * L.x + b.n[i + 1] * L.y + b.n[i + 2] * L.z)
        const delta = depth[Math.round(v[j]) * n + Math.round(u[j])] - z[j]
        weights[j] += nd
        if (delta > 0.034 / Math.max(0.12, nd)) sum[j] += nd / (1 + delta * 0.94)
      }
  }
  for (const { b, first } of meshes)
    for (let i = 0, j = first; i < b.color.length; i += 3, j++) {
      const k = Math.max(0.27, 1 - (1.05 * sum[j]) / (weights[j] || 1))
      b.color[i] *= k
      b.color[i + 1] *= k
      b.color[i + 2] *= k + 0.02
    }
}
