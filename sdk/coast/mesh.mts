// SPDX-License-Identifier: MIT
import * as T from 'three'
import { finish, seed } from '../shared/geometry.mjs'
import { smooth, type Field, type Sample } from './field.mjs'

// Cone tips can have unused vertices. Keep every GLB normal unit length.
function normals(g: T.BufferGeometry) {
  g.computeVertexNormals()
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) if (!n.getX(i) && !n.getY(i) && !n.getZ(i)) n.setY(i, 1)
}

export function geometry(positions: number[], colors: number[] | Float32Array, indices: number[], size = 3) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, size))
  g.setIndex(indices)
  normals(g)
  return g
}

type Grid = ReturnType<typeof grid>
export function grid(field: Field) {
  const { recipe: r, bed } = field
  const unit = { 'low-poly': 3, voxel: 2, detailed: 5 }[r.style]
  const w = 24 * unit,
    h = 20 * unit
  const index = (x: number, z: number) => z * (w + 1) + x
  const points = [],
    faces = [],
    rim = []
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const x = i / unit - 12,
        z = j / unit - 10
      const p = points.length
      points.push([x, bed(x, z), z])
      if (i < w && j < h) faces.push(p, p + w + 1, p + 1, p + 1, p + w + 1, p + w + 2)
    }
  for (let i = 0; i < w; i++) rim.push(index(i, h))
  for (let j = h; j > 0; j--) rim.push(index(w, j))
  for (let i = w; i > 0; i--) rim.push(index(i, 0))
  for (let j = 0; j < h; j++) rim.push(index(0, j))
  return { points, faces, rim, w, h }
}

export function terrain(field: Field, { points, faces, rim, w, h }: Grid) {
  const { ground, recipe: r, datum, bed } = field
  const dry = new T.Color(ground.dry),
    wet = new T.Color(ground.wet)
  const rock = new T.Color(ground.rock),
    green = new T.Color(ground.green)
  const voxel = r.style === 'voxel',
    rand = seed(r.seed + 4)
  const pos: number[] = [],
    col: number[] = [],
    idx: number[] = []
  const base = -2.65
  function paint([x, y, z]: number[]) {
    const high = y - datum(z) - r.level
    const shade = rand() - 0.5
    const c = wet.clone().lerp(dry, smooth(0.03, 0.41, high))
    if (r.beach === 'cliffs') c.lerp(rock, smooth(0.23, 0.93, high))
    if (r.beach !== 'volcanic' && r.fluid !== 'lava') {
      const levels: Record<string, number> = { cliffs: 3.7, dunes: 2.95, marsh: 0.19 }
      const threshold = levels[r.beach] ?? 1.16
      c.lerp(
        green,
        smooth(threshold - 0.46, threshold + 0.12, high + 0.28 * shade + 0.16 * Math.sin(x * 1.7 + z))
      )
    }
    return c.multiplyScalar(Math.min(1, 0.94 + shade * (voxel ? 0.25 : 0.12)))
  }
  function quad(a: number[], b: number[], c: number[], d: number[], top: T.Color, bottom: T.Color) {
    const n = pos.length / 3
    pos.push(...a, ...b, ...c, ...d)
    col.push(...top, ...bottom, ...top, ...bottom)
    idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
  }
  function wall(a: number[], b: number[], y1: number, y2: number, color: T.Color) {
    quad(a, [a[0], y1, a[2]], b, [b[0], y2, b[2]], color, rock.clone().multiplyScalar(0.53))
  }
  if (voxel) {
    const height = (x: number, z: number) => (Math.abs(x) > 12 || Math.abs(z) > 10 ? base : bed(x, z))
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = (i + 0.5) / 2 - 12,
          z = (j + 0.5) / 2 - 10,
          y = bed(x, z)
        const c = paint([x, y, z])
        const corners = [
          [-1, 1],
          [1, 1],
          [1, -1],
          [-1, -1],
        ].map(([a, b]) => [x + a * 0.25, y, z + b * 0.25])
        quad(corners[0], corners[1], corners[3], corners[2], c, c)
        for (let k = 0; k < 4; k++) {
          const a = corners[k],
            b = corners[(k + 1) % 4]
          const low = height(a[0] + b[0] - x, a[2] + b[2] - z)
          if (low < y) wall(a, b, low, low, c.clone().multiplyScalar(0.79))
        }
      }
  } else {
    for (const p of points) {
      pos.push(...p)
      col.push(...paint(p))
    }
    idx.push(...faces)
    rim.forEach((id, i) => wall(points[id], points[rim[(i + 1) % rim.length]], base, base, wet))
  }
  quad([-12, base, -10], [12, base, -10], [-12, base, 10], [12, base, 10], rock, rock)
  let g = geometry(pos, col, idx)
  if (r.style === 'low-poly') {
    g = g.toNonIndexed()
    normals(g)
  }
  const land = new T.Mesh(g, finish('Shore', 0xffffff, 0.95, 0, null, { vertexColors: true }))
  land.name = 'Terrain'
  land.castShadow = land.receiveShadow = true
  return land
}

// Cull cells above the largest possible crest. This also prevents a thin
// line of submerged surface showing through the vertical cutaway at grazing angles.
export function surface(field: Field, { points, faces, w, h }: Grid) {
  const { liquid, recipe: r, sample, datum, bed } = field
  const shallow = new T.Color(liquid.shallow),
    deep = new T.Color(liquid.deep),
    foam = new T.Color(liquid.foam)
  const voxel = r.style === 'voxel'
  const p: number[] = [],
    idx: number[] = [],
    samples: [number, number, number, number[] | null][] = [],
    walls: number[][] = [],
    shared = new Map<number, number>()
  const maximum = r.level + liquid.amplitude * 1.14
  function vertex(id: number, tile: number[] | null) {
    const existing = shared.get(id)
    if (!voxel && existing !== undefined) return existing
    const i = samples.length
    const [x, y, z] = points[id]
    p.push(x, y, z)
    samples.push([x, y, z, tile])
    if (!voxel) shared.set(id, i)
    return i
  }
  // Side faces use a separate tint so a whitecap never runs down to the seabed.
  function edge(a: number, b: number) {
    const i = p.length / 3
    for (const id of [a, b]) {
      const [x, y, z] = points[id]
      p.push(x, y, z, x * 0.998, -2.65, z * 0.998)
      walls.push([x, y, z])
    }
    idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
  }
  const edges = []
  for (let offset = 0; offset < faces.length; offset += 6) {
    const a = faces[offset],
      b = a + 1,
      c = a + w + 1,
      d = c + 1
    const [x, , z] = points[a],
      cx = (x + points[d][0]) / 2,
      cz = (z + points[d][2]) / 2
    const tile = voxel ? [cx, bed(cx, cz), cz] : null
    if (
      tile
        ? tile[1] - datum(cz) > maximum
        : [a, b, c, d].every((id) => points[id][1] - datum(points[id][2]) > maximum)
    )
      continue
    const va = vertex(a, tile),
      vb = vertex(b, tile),
      vc = vertex(c, tile),
      vd = vertex(d, tile)
    idx.push(va, vc, vb, vb, vc, vd)
    if (a < w) edges.push([b, a])
    if (d >= h * (w + 1)) edges.push([c, d])
    if (a % (w + 1) === 0) edges.push([a, c])
    if (b % (w + 1) === w) edges.push([d, b])
  }
  if (!idx.length) return null
  for (const [a, b] of edges) edge(a, b)
  const g = geometry(p, new Float32Array((p.length / 3) * 4), idx, 4)
  const { position, color } = g.attributes
  const lava = r.fluid === 'lava'
  const mat = finish(r.fluid, 0xffffff, 0.24 + liquid.viscosity * 0.67, 0, null, {
    transparent: !lava,
    depthWrite: lava,
    vertexColors: true,
    flatShading: r.style !== 'detailed',
    emissive: lava ? 0x601000 : 0,
  })
  const mesh = new T.Mesh(g, mat)
  mesh.name = 'Surface'
  mesh.receiveShadow = true
  const s: Sample = { y: 0, depth: 0, tint: 0, light: 0, alpha: 0 },
    c = new T.Color()
  function seek(t: number) {
    for (let i = 0; i < samples.length; i++) {
      const [x, y, z, tile] = samples[i]
      sample(x, z, y, t, s)
      position.setY(i, s.y)
      if (tile) {
        sample(tile[0], tile[2], tile[1], t, s)
        s.tint = Math.round(s.tint * 7) / 7
        s.light = Math.round(s.light * 4) / 4
      }
      c.copy(shallow).lerp(deep, s.tint).lerp(foam, s.light)
      color.setXYZW(i, c.r, c.g, c.b, s.alpha)
    }
    for (let k = 0; k < walls.length; k++) {
      const [x, y, z] = walls[k],
        i = samples.length + k * 2
      sample(x, z, y, t, s)
      position.setY(i, s.y)
      c.copy(shallow).lerp(deep, 0.35 + 0.65 * s.tint)
      color.setXYZW(i, c.r, c.g, c.b, 0.95)
      color.setXYZW(i + 1, deep.r * 0.42, deep.g * 0.56, deep.b * 0.73, 1)
    }
    position.needsUpdate = color.needsUpdate = true
    normals(g)
    g.boundingBox = g.boundingSphere = null
  }
  return { mesh, seek }
}
