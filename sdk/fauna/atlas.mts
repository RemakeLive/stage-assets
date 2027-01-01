// SPDX-License-Identifier: MIT
import type { Masks, Chart, Atlas, Shape, ProfileInput, Painter } from './types.mjs'
import {
  BufferAttribute,
  Mesh,
  InstancedMesh,
  SkinnedMesh,
  type Object3D,
  type InterleavedBufferAttribute,
} from 'three'
import { Box3, Color, Vector3 } from 'three'
// ID colors are intermediate labels in the sculptor's normalized Uint8 buffer.
// Compare after conversion, because distinct sRGB values can quantize together.
export function maskLabels(masks: Masks) {
  const labels = new Map<string, string>()
  for (const [name, c] of Object.entries(masks)) {
    if (!Number.isInteger(c) || c < 0 || c > 0xffffff || c === 0x010101)
      throw Error('Invalid mask ID ' + name)
    const key = new Color(c)
      .toArray()
      .map((v) => Math.round(v * 255))
      .join()
    if (labels.has(key)) throw Error('Ambiguous mask ID ' + name)
    labels.set(key, name)
  }
  if (!labels.size) throw Error('Expected at least one region')
  return labels
}
const round = (n: number) => Math.round(n * 1e5) / 1e5

// Welded index components have a single normal and a single semantic label.
// Project each component onto the plane that discards its largest normal axis.
function chartsFor(mesh: Mesh, offset: Vector3, unit: number, labels: Map<string, string>): Chart[] {
  const g = mesh.geometry,
    { position, normal, color } = g.attributes
  const triple = (
    a: BufferAttribute | InterleavedBufferAttribute,
    type: Float32ArrayConstructor | Uint8ArrayConstructor,
  ) =>
    a instanceof BufferAttribute && a.itemSize === 3 && a.array instanceof type && a.count === position.count
  if (
    !triple(position, Float32Array) ||
    !triple(normal, Float32Array) ||
    !position.array.every(Number.isFinite) ||
    !normal.array.every(Number.isFinite) ||
    !triple(color, Uint8Array) ||
    !color.normalized ||
    !(g.index?.array instanceof Uint16Array) ||
    g.index.itemSize !== 1 ||
    g.index.count % 3 ||
    g.index.array.some((i) => i >= position.count)
  )
    throw Error('Expected indexed flat geometry with normalized RGB8 masks')
  const parent = Array.from({ length: position.count }, (_, i) => i)
  function root(i: number) {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  const index = g.index.array
  for (let i = 0; i < index.length; i += 3) {
    const p = root(index[i])
    parent[root(index[i + 1])] = p
    parent[root(index[i + 2])] = p
  }
  const groups = new Map<number, number[]>()
  for (let i = 0; i < position.count; i++) {
    const k = root(i)
    const group = groups.get(k) ?? []
    group.push(i)
    groups.set(k, group)
  }
  const uv = new Float32Array(position.count * 2)
  return [...groups.values()].map((ids) => {
    const i = ids[0]
    const key = color.array.slice(3 * i, 3 * i + 3)
    const mask = labels.get(key.join())
    if (!mask) throw Error('Missing semantic mask')
    const n = new Vector3().fromBufferAttribute(normal, i).toArray()
    if (
      Math.abs(Math.hypot(...n) - 1) > 0.0001 ||
      ids.some((j) =>
        key.some(
          (value, k) =>
            color.array[3 * j + k] !== value || Math.abs(normal.array[3 * j + k] - n[k]) > 0.00001,
        ),
      )
    )
      throw Error('A UV island requires one mask and one flat normal')
    const major = n.map(Math.abs)
    const d = major.indexOf(Math.max(...major)),
      u = (d + 1) % 3,
      v = (d + 2) % 3
    const points = ids.map((j) =>
      new Vector3()
        .fromBufferAttribute(position, j)
        .applyMatrix4(mesh.matrixWorld)
        .add(offset)
        .divideScalar(unit)
        .toArray()
        .map(round),
    )
    const extent = (axis: number) => [
      Math.min(...points.map((p) => p[axis])),
      Math.max(...points.map((p) => p[axis])),
    ]
    const [x, X] = extent(u),
      [y, Y] = extent(v)
    if (X <= x || Y <= y) throw Error('Degenerate UV island')
    return { mesh, ids, mask, n, d, u, v, points, uv, x, y, X, Y, w: 0, h: 0, a: 0, b: 0, left: 0, top: 0 }
  })
}

function pack(charts: Chart[], size: number, voxel: boolean) {
  // Sorted rows, integer origins and two replicated texels on every edge.
  for (let density = voxel ? size / 128 : size / 64; density >= 1; density -= voxel ? 1 : 0.25) {
    for (const c of charts) {
      c.w = Math.max(1, Math.ceil(round((c.X - c.x) * density)))
      c.h = Math.max(1, Math.ceil(round((c.Y - c.y) * density)))
      c.a = voxel ? density : c.w / (c.X - c.x)
      c.b = voxel ? density : c.h / (c.Y - c.y)
    }
    let x = 0,
      y = 0,
      row = 0
    for (const c of [...charts].sort((a, b) => b.h - a.h || b.w - a.w)) {
      if (x + c.w + 4 > size) {
        x = 0
        y += row
        row = 0
      }
      c.left = x + 2
      c.top = y + 2
      x += c.w + 4
      row = Math.max(row, c.h + 4)
    }
    if (y + row <= size && charts.every((c) => c.left + c.w + 2 <= size)) return density
  }
  throw Error('Atlas too small for this anatomy')
}

export function unwrap(model: Object3D, r: Shape, profile: ProfileInput): Atlas {
  const unit = profile.meters(r)
  if (!Number.isFinite(unit) || unit <= 0) throw Error('Invalid design cell size')
  const labels = maskLabels(profile.masks)
  // Body is the design origin in XZ. The sculptor grounds feet on Y=0.
  model.updateMatrixWorld(true)
  const body = model.getObjectByName('Body')?.getWorldPosition(new Vector3())
  if (!body) throw Error('Missing Body pivot')
  const offset = new Vector3(-body.x, 0, -body.z)
  const charts: Chart[] = []
  model.traverse((o) => {
    // The writer serializes translations only. Reject lossy adapters early.
    if (
      o instanceof SkinnedMesh ||
      o instanceof InstancedMesh ||
      o.animations.length ||
      (o instanceof Mesh && Object.keys(o.geometry.morphAttributes).length)
    )
      throw Error('Only static rigid parts are supported')
    if (
      o.quaternion.x ||
      o.quaternion.y ||
      o.quaternion.z ||
      o.scale.x !== 1 ||
      o.scale.y !== 1 ||
      o.scale.z !== 1 ||
      (!(o instanceof Mesh) && o.position.lengthSq() !== 0)
    )
      throw Error('Only translated rigid parts are supported')
    if (o instanceof Mesh) charts.push(...chartsFor(o, offset, unit, labels))
  })
  if (!charts.length) throw Error('Model has no paintable surfaces')
  const size = r.resolution,
    voxel = r.style === 'voxel'
  const density = pack(charts, size, voxel)
  for (const c of charts) {
    c.points.forEach((p, i) => {
      c.uv[c.ids[i] * 2] = (c.left + (p[c.u] - c.x) * c.a) / size
      c.uv[c.ids[i] * 2 + 1] = (c.top + (p[c.v] - c.y) * c.b) / size
    })
  }
  return {
    charts,
    size,
    density,
    voxel,
    dimensions: new Box3().setFromObject(model, true).getSize(new Vector3()).toArray(),
  }
}

// Inverse plane projection. Voxel samples lie at the center of the enclosed cell
// so adjacent exposed faces of that cell have identical color, even at a corner.
export function samplePoint(c: Chart, i: number, j: number, voxel: boolean): [number, number, number] {
  const p: [number, number, number] = [0, 0, 0],
    o = c.points[0],
    { u, v, d, n } = c
  p[u] = c.x + (i + 0.5) / c.a
  p[v] = c.y + (j + 0.5) / c.b
  p[d] = o[d] - ((p[u] - o[u]) * n[u] + (p[v] - o[v]) * n[v]) / n[d]
  if (voxel) {
    p[u] = Math.floor(p[u]) + 0.5
    p[v] = Math.floor(p[v]) + 0.5
    p[d] = Math.round(p[d]) - 0.5 * Math.sign(n[d])
  }
  return p
}

export function paint({ charts, size, voxel }: Atlas, color: Painter, backgroundByte = 0) {
  const pixels = new Uint8Array(size * size * 3).fill(backgroundByte)
  for (const c of charts) {
    for (let j = -2; j < c.h + 2; j++)
      for (let i = -2; i < c.w + 2; i++) {
        const k = 3 * ((c.top + j) * size + c.left + i)
        // Continue the analytic coat into the gutter for bilinear filtering.
        // Voxel faces use nearest filtering with replicated boundary cells.
        const point = samplePoint(
          c,
          voxel ? Math.min(c.w - 1, Math.max(i, 0)) : i,
          voxel ? Math.min(c.h - 1, Math.max(j, 0)) : j,
          voxel,
        )
        const rgb = color(c.mask, ...point)
        if (!Number.isInteger(rgb) || rgb < 0 || rgb > 0xffffff) throw Error('Missing paint for ' + c.mask)
        pixels[k] = rgb >>> 16
        pixels[k + 1] = rgb >>> 8
        pixels[k + 2] = rgb
      }
  }
  return pixels
}
