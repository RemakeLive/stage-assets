import type { Vec3, Light, Shot } from '../schema.mjs'
import type { Asset, Batch, Build, Builder, Daylight, SetLayout } from './types.mjs'
// A placement keeps its own local pivot. Geometry, normals and materials are
// packed by finish so a detailed prop still takes only a few draw calls.
import * as T from 'three'
import { model } from '../glb.mjs'
import { deflateSync, crc32 } from 'node:zlib'
export const pi = Math.PI,
  tau = 2 * pi,
  V = (...p: [] | Vec3) => new T.Vector3(...p)
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const u32 = (n: number) => {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(name: string, data: Buffer) {
  const b = Buffer.concat([Buffer.from(name), data])
  return Buffer.concat([u32(data.length), b, u32(crc32(b))])
}
const patterns = new Map<string, Buffer>()
function texture(name: string) {
  const cached = patterns.get(name)
  if (cached) return cached
  const rand = random(771),
    N = 256,
    data = Buffer.alloc((N + 1) * N)
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const a = (x * tau) / N,
        b = (y * tau) / N,
        h = b * 19 + 2 * Math.sin(a + b * 2) + 0.9 * Math.sin(3 * a + b * 3)
      const v =
        name === 'oak'
          ? 224 + 7 * Math.sin(h) + 4 * Math.sin(h * 4) + 17 * rand() + 4 * Math.cos(5 * b)
          : name === 'linen'
            ? 216 + 13 * Math.sin(64 * a) + 12 * Math.cos(64 * b) + 14 * rand()
            : name === 'stone'
              ? 235 + 2 * Math.sin(8 * b + Math.sin(2 * a)) + 17 * rand() - (rand() > 0.987 ? 28 : 0)
              : 244 + 11 * rand()
      data[y * (N + 1) + 1 + x] = Math.min(v, 255)
    }
  }
  const b = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(N), u32(N), Buffer.from([8, 0, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0)),
  ])
  patterns.set(name, b)
  return b
}
const unit: Vec3 = [1, 1, 1],
  zero: Vec3 = [0, 0, 0]
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 14, 10)
export function kit(id: string, name: string, origin: Vec3, build: Build): Asset {
  const batches = new Map<string, Batch>()
  const shape: Builder['shape'] = (geom, center, scale, paint, rot = zero) => {
    const [hex, style = 'matte'] = paint.split('/')
    const tint = new T.Color('#' + hex)
    const dest: Batch = batches.get(style) ?? { p: [], n: [], color: [], uv: [], idx: [] }
    batches.set(style, dest)
    const q = Array.isArray(rot) ? new T.Quaternion().setFromEuler(new T.Euler(...rot)) : rot
    const sv = V(...scale),
      p = V(),
      n = V(),
      offset = V(...center).sub(V(...origin))
    const count = geom.attributes.position.count,
      start = dest.p.length / 3
    for (let j = 0; j < count; j++) {
      p.fromBufferAttribute(geom.attributes.position, j).multiply(sv).applyQuaternion(q).add(offset)
      n.fromBufferAttribute(geom.attributes.normal, j).divide(sv).normalize().applyQuaternion(q)
      dest.p.push(p.x, p.y, p.z)
      dest.n.push(n.x, n.y, n.z)
      dest.color.push(tint.r, tint.g, tint.b)
      if (['oak', 'stone', 'linen', 'paper'].includes(style))
        dest.uv.push(geom.attributes.uv.getX(j), 1 - geom.attributes.uv.getY(j))
    }
    if (geom.index) for (const v of geom.index.array) dest.idx.push(v + start)
    else for (let j = 0; j < count; j++) dest.idx.push(j + start)
  }
  const box: Builder['box'] = (p, d, c, r) =>
    shape(
      Math.max(...d) > 2.8
        ? new T.BoxGeometry(1, 1, 1, ...d.map((x) => Math.min(17, Math.ceil(x * 2.1))))
        : cube,
      p,
      d,
      c,
      r,
    )
  const orb: Builder['orb'] = (p, d, c, r) => shape(ball, p, d, c, r)
  const rod: Builder['rod'] = (a, b, r, c, r2 = r, k = 12) => {
    const dir = V(...b).sub(V(...a)),
      mid = V(...a).lerp(V(...b), 0.5)
    shape(
      new T.CylinderGeometry(r2, r, dir.length(), k),
      mid.toArray(),
      unit,
      c,
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()),
    )
  }
  const grid: Builder['grid'] = (nx, ny, fn, c, rot = zero, p = zero) => {
    const vs = [],
      uv = [],
      ix = []
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const u = i / nx,
          v = j / ny,
          s = vs.length / 3
        vs.push(...fn(u, v))
        uv.push(u, v)
        if (i < nx && j < ny) ix.push(s, s + 1, s + nx + 2, s, s + nx + 2, s + nx + 1)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vs, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(ix)
    g.computeVertexNormals()
    shape(g, p, unit, c, rot)
  }
  const lathe: Builder['lathe'] = (p, profile, c, r) =>
    shape(
      new T.LatheGeometry(
        profile.map((v) => new T.Vector2(...v)),
        40,
      ),
      p,
      unit,
      c,
      r,
    )
  const torus: Builder['torus'] = (p, r, w, c, rot) => shape(new T.TorusGeometry(r, w, 10, 56), p, unit, c, rot)
  build({ shape, box, orb, rod, grid, lathe, torus })
  return { id, name, origin, batches }
}
export function encode(asset: Asset) {
  const g = model(asset.name, 'MIT • Stage Assets'),
    root = g.node(asset.name)
  let tris = 0
  for (const [style, b] of asset.batches) {
    if (!b.p.length || b.p.length / 3 > 65534 || b.n.some((x) => !Number.isFinite(x)))
      throw Error('Bad geometry ' + asset.id)
    const id = g.node(style, root)
    const mat = g.material(style, {
      lit: !['glow', 'mirror', 'water', 'light', 'ink'].includes(style),
      both: true,
      texture: b.uv.length ? texture(style) : undefined,
      opacity: style === 'water' ? 0.52 : 1,
    })
    g.mesh(id, mat, b.idx, [b], b.uv.length ? b.uv : null)
    tris += b.idx.length / 3
  }
  return { bytes: g.finish(), tris }
}
export function scene(id: string, title: string, light: Daylight): SetLayout {
  const objects: Light[] = [],
    assets: Asset[] = [],
    shots: Shot[] = []
  function add(...args: Parameters<typeof kit>) {
    assets.push(kit(...args))
  }
  const point: SetLayout['point'] = (id, name, position, color, intensity) => {
    objects.push({ kind: 'light', id, name, position, color, intensity, rotation: zero, scale: unit })
  }
  const view: SetLayout['view'] = (at, from, to, fov) => {
    shots.push({ at, from, to, fov, ...(at ? { cut: true } : {}) })
  }
  return { id, title, light, objects, assets, shots, add, point, view }
}
