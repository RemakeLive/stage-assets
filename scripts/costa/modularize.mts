// Modularize building GLBs into atomic, deduplicated modules + compositions.
//
// Source GLBs (catalog ``Buildings``/``Architecture``) ship each building as
// one baked file: geometry welded per assembly and material, with the same
// elements copied into every variant (shell / furnished / medium / distant).
// This tool cuts every building into its smallest connected elements
// (triangles joined by shared edges -- never joined elements or large
// groups), stores each unique element once in sharded binary module packs
// with shared external textures, and rewrites each building as a composition
// JSON: placements (module index, position, yaw, assembly) that assemble the
// building in the original frame.
//
// Module ids are ``m-<sha256[:20]>`` of the canonical element (relative
// positions rounded to 0.1 mm, normals, UVs, colour, topology, material key),
// canonicalised over the four Y yaws so rotated copies share one module.
// Recomposing a composition reproduces the source triangles within 0.25 mm.
//
// Storage format (see docs/modular-buildings.md):
//   public/assets/modules/pack-NN.bin     binary records (pos/normal/uv/colour/indices)
//   public/assets/modules/materials.json  shared glTF materials (external textures)
//   public/assets/modules/textures/       deduplicated texture images by hash
//   public/assets/modules.json            global index: id -> shard, offset, sizes, uses
//   public/assets/compositions/<id>.stage-composition.json  per-building placements
//
// Usage (from the repository root):
//   bun scripts/costa/modularize.mts            # build packs + compositions
//   bun scripts/costa/modularize.mts --verify   # recompose and compare
//   bun scripts/costa/modularize.mts --only costa-villa,cottage
//   bun scripts/costa/modularize.mts --extract m-xxxx out.glb   # one piece as GLB
// Deterministic output (sorted ids, no timestamps). Bun only, no dependencies.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const ASSETS = join(ROOT, 'public', 'assets')
const MODULES_DIR = join(ASSETS, 'modules')
const COMP_DIR = join(ASSETS, 'compositions')
const SHARDS = 16
const FT: Record<number, string> = { 5126: 'f', 5123: 'H', 5125: 'I', 5121: 'B', 5120: 'b', 5122: 'h' }
const NC: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
const EXT: Record<string, string> = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp' }
type V3 = [number, number, number]
type Tup = number[]

interface TexRef {
  index?: number; source?: string; texCoord?: number; strength?: number
  wrapS?: number; wrapT?: number; minFilter?: number; magFilter?: number
}
interface PoolTexRef {
  index?: string; source?: string; texCoord?: number; strength?: number
  wrapS?: number; wrapT?: number; minFilter?: number; magFilter?: number
}
interface GlbMaterialPbr {
  baseColorFactor?: number[]; metallicFactor?: number; roughnessFactor?: number
  baseColorTexture?: TexRef; metallicRoughnessTexture?: TexRef
}
interface GlbMaterial {
  name?: string; pbrMetallicRoughness?: GlbMaterialPbr
  normalTexture?: TexRef; occlusionTexture?: TexRef; emissiveTexture?: TexRef
  emissiveFactor?: number[]; doubleSided?: boolean; alphaMode?: string; alphaCutoff?: number
  [key: string]: unknown
}
interface PoolMaterialPbr {
  baseColorFactor?: number[]; metallicFactor?: number; roughnessFactor?: number
  baseColorTexture?: PoolTexRef; metallicRoughnessTexture?: PoolTexRef
}
interface PoolMaterial {
  name?: string; pbrMetallicRoughness?: PoolMaterialPbr
  normalTexture?: PoolTexRef; occlusionTexture?: PoolTexRef; emissiveTexture?: PoolTexRef
  emissiveFactor?: number[]; doubleSided?: boolean; alphaMode?: string; alphaCutoff?: number
  [key: string]: unknown
}
interface GlbJson {
  accessors: { bufferView: number; componentType: number; type: string; count: number; byteOffset?: number }[]
  bufferViews: { buffer?: number; byteOffset?: number; byteLength: number; byteStride?: number }[]
  meshes: { primitives: { mode?: number; indices?: number; material?: number; attributes: Record<string, number> }[] }[]
  nodes: { name?: string; mesh?: number; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] }[]
  scenes: { nodes?: number[] }[]
  scene?: number
  materials: GlbMaterial[]
  textures: { source: number; wrapS?: number; wrapT?: number; minFilter?: number; magFilter?: number }[]
  images: { bufferView?: number; mimeType?: string }[]
}
interface CatalogRow {
  id: string; name: string; category: string; model: string; modular?: string
  [key: string]: unknown
}
interface CatalogFile {
  version: number; assets: CatalogRow[]; scenes?: unknown[]; projects?: unknown[]; modules?: unknown
  [key: string]: unknown
}
interface ModulesIndex {
  version: number; shards: number; packs: Record<string, number>; textures: number; materials: string
  ids: string[]; shard: number[]; offset: number[]; verts: number[]; tris: number[]; material: number[]; flags: number[]; uses: number[]
}
interface OutView { buffer: number; byteOffset: number; byteLength: number }
interface OutAccessor { bufferView: number; componentType: number; type: string; count: number; min?: number[]; max?: number[] }
interface OutImage { bufferView: number; mimeType: string; name: string }
interface OutTexRef { index: number; texCoord?: number; strength?: number }

const sha256 = (data: Uint8Array | string) => createHash('sha256').update(data).digest('hex')
const round = (x: number, nd: number) => { const f = 10 ** nd; return Math.round(x * f) / f }
const rnd = (t: ArrayLike<number>, nd = 6): number[] => Array.from(t, n => round(n, nd))

// ---------- GLB reading ----------
function loadGlb(path: string): { json: GlbJson; buf: Buffer } {
  const d = readFileSync(path)
  if (d.toString('ascii', 0, 4) !== 'glTF') throw Error(path + ': not a GLB')
  const ln = d.readUInt32LE(12)
  const json = JSON.parse(d.toString('utf8', 20, 20 + ln))
  const off = 20 + ln
  const bln = d.readUInt32LE(off)
  return { json, buf: d.subarray(off + 8, off + 8 + bln) }
}

function accTuples(json: GlbJson, buf: Buffer, i: number): Tup[] {
  const a = json.accessors[i]
  const bv = json.bufferViews[a.bufferView]
  const base = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0)
  const fc = FT[a.componentType]
  const n = NC[a.type]
  const cnt = a.count
  const stride = bv.byteStride ?? strideOf(fc, n)
  const out: Tup[] = new Array(cnt)
  for (let k = 0; k < cnt; k++) {
    const o = base + k * stride
    const t: Tup = new Array(n)
    for (let c = 0; c < n; c++) t[c] = readComponent(buf, o + c * sizeOf(fc), fc)
    out[k] = t
  }
  return out
}
const sizeOf = (fc: string) => ({ f: 4, H: 2, I: 4, B: 1, b: 1, h: 2 })[fc]!
const strideOf = (fc: string, n: number) => sizeOf(fc) * n
function readComponent(buf: Buffer, o: number, fc: string): number {
  switch (fc) {
    case 'f': return buf.readFloatLE(o)
    case 'H': return buf.readUInt16LE(o)
    case 'I': return buf.readUInt32LE(o)
    case 'B': return buf.readUInt8(o)
    case 'b': return buf.readInt8(o)
    case 'h': return buf.readInt16LE(o)
    default: throw Error('componentType ' + fc)
  }
}

function imageBytes(json: GlbJson, buf: Buffer, idx: number): { bytes: Buffer; mime: string } {
  const img = json.images[idx]
  if (img.bufferView === undefined) throw Error('external source images unsupported')
  const bv = json.bufferViews[img.bufferView]
  const o = bv.byteOffset ?? 0
  return { bytes: buf.subarray(o, o + bv.byteLength), mime: img.mimeType ?? 'image/png' }
}

interface TexInfo { bytes: Buffer; mime: string }
type TexPool = Map<string, TexInfo>

function materialDef(json: GlbJson, buf: Buffer, mi: number | undefined, texPool: TexPool): { key: string; def: GlbMaterial } {
  if (mi === undefined) return { key: 'none', def: { name: 'Default' } }
  const m = JSON.parse(JSON.stringify(json.materials[mi]))
  const fix = (tex: TexRef) => {
    const t = json.textures[tex.index!]
    const { bytes, mime } = imageBytes(json, buf, t.source)
    const h = sha256(bytes)
    texPool.set(h, { bytes: Buffer.from(bytes), mime })
    const out: TexRef = { source: 'tex:' + h }
    if (t.wrapS !== undefined) out.wrapS = t.wrapS
    if (t.wrapT !== undefined) out.wrapT = t.wrapT
    if (t.minFilter !== undefined) out.minFilter = t.minFilter
    if (t.magFilter !== undefined) out.magFilter = t.magFilter
    if (tex.texCoord !== undefined) out.texCoord = tex.texCoord
    if (tex.strength !== undefined) out.strength = tex.strength
    return out
  }
  const pbr = m.pbrMetallicRoughness
  if (pbr) {
    if (pbr.baseColorTexture) pbr.baseColorTexture = fix(pbr.baseColorTexture)
    if (pbr.metallicRoughnessTexture) pbr.metallicRoughnessTexture = fix(pbr.metallicRoughnessTexture)
  }
  if (m.normalTexture) m.normalTexture = fix(m.normalTexture)
  if (m.occlusionTexture) m.occlusionTexture = fix(m.occlusionTexture)
  if (m.emissiveTexture) m.emissiveTexture = fix(m.emissiveTexture)
  return { key: stableStringify(m), def: m }
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']'
  if (value && typeof value === 'object') {
    const rec = value as Record<string, unknown>
    return '{' + Object.keys(rec).sort().map(k => JSON.stringify(k) + ':' + stableStringify(rec[k])).join(',') + '}'
  }
  return JSON.stringify(value)
}

function materialForPool(mdef: GlbMaterial): PoolMaterial {
  const m = JSON.parse(JSON.stringify(mdef))
  const conv = (tex: TexRef | undefined) => {
    if (!tex) return null
    const out: PoolTexRef = { index: tex.source }
    if (tex.texCoord !== undefined) out.texCoord = tex.texCoord
    if (tex.strength !== undefined) out.strength = tex.strength
    if (tex.wrapS !== undefined) out.wrapS = tex.wrapS
    if (tex.wrapT !== undefined) out.wrapT = tex.wrapT
    if (tex.minFilter !== undefined) out.minFilter = tex.minFilter
    if (tex.magFilter !== undefined) out.magFilter = tex.magFilter
    return out
  }
  const pbr = m.pbrMetallicRoughness
  if (pbr) {
    if (pbr.baseColorTexture) pbr.baseColorTexture = conv(pbr.baseColorTexture)
    if (pbr.metallicRoughnessTexture) pbr.metallicRoughnessTexture = conv(pbr.metallicRoughnessTexture)
  }
  if (m.normalTexture) m.normalTexture = conv(m.normalTexture)
  if (m.occlusionTexture) m.occlusionTexture = conv(m.occlusionTexture)
  if (m.emissiveTexture) m.emissiveTexture = conv(m.emissiveTexture)
  return m
}

// ---------- transforms ----------
function matMul(A: number[], B: number[]): number[] {
  const out = new Array(16).fill(0)
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    let s = 0
    for (let k = 0; k < 4; k++) s += A[r * 4 + k] * B[k * 4 + c]
    out[r * 4 + c] = s
  }
  return out
}
function trsMatrix(n: GlbJson["nodes"][number]): number[] {
  if (n.matrix) return [...n.matrix]
  const t = n.translation ?? [0, 0, 0]
  const q = n.rotation ?? [0, 0, 0, 1]
  const s = n.scale ?? [1, 1, 1]
  const [x, y, z, w] = q
  const R = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 0,
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 0,
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), 0, 0, 0, 0, 1]
  const S = [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, 0, 0, 0, 1]
  const M = matMul(R, S)
  M[12] = t[0]; M[13] = t[1]; M[14] = t[2]
  return M
}
const xform = (M: number[], v: Tup): V3 => [
  M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12],
  M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13],
  M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14],
]
function normalMatrix(M: number[]): number[] {
  const [a, b, c] = [M[0], M[4], M[8]]
  const [d, e, f] = [M[1], M[5], M[9]]
  const [g, h, i] = [M[2], M[6], M[10]]
  const cof = [e * i - f * h, f * g - d * i, d * h - e * g, c * h - b * i, a * i - c * g, b * d - a * h, b * f - c * e, c * d - a * f, a * e - b * d]
  const det = a * cof[0] + b * cof[1] + c * cof[2]
  if (Math.abs(det) < 1e-12) return [1, 0, 0, 0, 1, 0, 0, 0, 1]
  return cof.map(v => v / det)
}
function xnormal(NM: number[], v: Tup): V3 {
  const r: V3 = [NM[0] * v[0] + NM[1] * v[1] + NM[2] * v[2], NM[3] * v[0] + NM[4] * v[1] + NM[5] * v[2], NM[6] * v[0] + NM[7] * v[1] + NM[8] * v[2]]
  const l = Math.hypot(r[0], r[1], r[2]) || 1
  return [r[0] / l, r[1] / l, r[2] / l]
}

// ---------- component extraction ----------
interface Component {
  P: V3[]; N: V3[]; U: Tup[] | null; C: Tup[] | null
  tris: [number, number, number][]; matkey: string; matdef: GlbMaterial; assembly: string
}

function iterComponents(path: string, texPool: TexPool): { components: Component[]; skipped: number[] } {
  const { json, buf } = loadGlb(path)
  const out: Component[] = []
  const skipped: number[] = []
  const walk = (idx: number, M: number[], parts: string[]) => {
    const n = json.nodes[idx]
    const M2 = matMul(M, trsMatrix(n))
    const NM = normalMatrix(M2)
    const name = n.name ?? ''
    if (n.mesh !== undefined) {
      for (const prim of json.meshes[n.mesh].primitives) {
        const mode = prim.mode ?? 4
        if (mode !== 4) { skipped.push(mode); continue }
        const at = prim.attributes
        const P = accTuples(json, buf, at.POSITION).map(v => xform(M2, v))
        const N = at.NORMAL ? accTuples(json, buf, at.NORMAL).map(v => xnormal(NM, v)) : P.map(() => [0, 0, 0] as V3)
        const U = at.TEXCOORD_0 ? accTuples(json, buf, at.TEXCOORD_0) : null
        let C = at.COLOR_0 ? accTuples(json, buf, at.COLOR_0) : null
        if (C) {
          const ca = json.accessors[at.COLOR_0]
          if (ca.componentType !== 5126) {
            const mx = ({ 5123: 65535, 5121: 255, 5122: 32767 } as Record<number, number>)[ca.componentType]!
            C = C.map(t => t.map(v => v / mx))
          }
        }
        const I = prim.indices !== undefined ? accTuples(json, buf, prim.indices).map(t => t[0]) : P.map((_, i) => i)
        const tris: [number, number, number][] = []
        for (let t = 0; t + 2 < I.length; t += 3) tris.push([I[t], I[t + 1], I[t + 2]])
        // Weld vertices by exact rounded tuple so non-indexed primitives connect too.
        const wid = new Map<string, number>()
        const wlist: [Tup, Tup, Tup | null, Tup | null][] = []
        const keys = P.map((_, k) => [rnd(P[k]), rnd(N[k]), U ? rnd(U[k]) : null, C ? rnd(C[k]) : null] as const)
        for (const key of keys) {
          const ks = JSON.stringify(key)
          if (!wid.has(ks)) { wid.set(ks, wlist.length); wlist.push([key[0], key[1], key[2], key[3]]) }
        }
        const wtris = tris.map(([a, b, c]) => [wid.get(JSON.stringify(keys[a]))!, wid.get(JSON.stringify(keys[b]))!, wid.get(JSON.stringify(keys[c]))!] as [number, number, number])
        const parent = wtris.map((_, i) => i)
        const find = (x: number): number => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        const owner = new Map<string, number>()
        wtris.forEach((t, ti) => {
          for (const [a, b] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) {
            const k = a < b ? a + '_' + b : b + '_' + a
            const o = owner.get(k)
            if (o === undefined) owner.set(k, ti)
            else { const ra = find(ti), rb = find(o); if (ra !== rb) parent[ra] = rb }
          }
        })
        const groups = new Map<number, [number, number, number][]>()
        wtris.forEach((t, ti) => {
          const r = find(ti)
          const g = groups.get(r) ?? []
          g.push(t); groups.set(r, g)
        })
        const { key: matkey, def: matdef } = materialDef(json, buf, prim.material, texPool)
        const WP = wlist.map(w => w[0] as V3); const WN = wlist.map(w => w[1] as V3)
        const WU = U ? wlist.map(w => w[2]!) : null
        const WC = C ? wlist.map(w => w[3]!) : null
        for (const tc of groups.values()) {
          out.push({ P: WP, N: WN, U: WU, C: WC, tris: tc, matkey, matdef, assembly: parts.length ? parts[parts.length - 1] : name })
        }
      }
    }
    for (const c of n.children ?? []) walk(c, M2, [...parts, name])
  }
  const I4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  for (const r of json.scenes[json.scene ?? 0].nodes ?? []) walk(r, I4, [])
  return { components: out, skipped }
}

type SeqVert = [number[], number[], number[] | null, number[] | null]
function rotY(p: number[], s: number): number[] {
  let [x, y, z] = p
  for (let i = 0; i < s; i++) { const nx = z, nz = -x; x = nx; z = nz }
  return [x, y, z]
}
function cmpTup(a: number[] | null, b: number[] | null): number {
  if (a === null && b === null) return 0
  if (a === null) return -1
  if (b === null) return 1
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}
const cmpVert = (a: SeqVert, b: SeqVert) => cmpTup(a[0], b[0]) || cmpTup(a[1], b[1]) || cmpTup(a[2], b[2]) || cmpTup(a[3], b[3])
const cmpTri = (a: number[], b: number[]) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2])

function canonical(comp: Component): { hash: string; steps: number; seq: SeqVert[]; tri: [number, number, number][]; origin: V3 } {
  const { P, N, U, C, tris } = comp
  const verts = [...new Set(tris.flat())].sort((a, b) => a - b)
  const xs = verts.map(v => P[v][0]), ys = verts.map(v => P[v][1]), zs = verts.map(v => P[v][2])
  const origin: V3 = [(Math.min(...xs) + Math.max(...xs)) / 2, Math.min(...ys), (Math.min(...zs) + Math.max(...zs)) / 2]
  const mk = (nd: number) => new Map(verts.map(v => [v, [
    rnd([P[v][0] - origin[0], P[v][1] - origin[1], P[v][2] - origin[2]], nd),
    rnd(N[v], nd), U ? rnd(U[v]) : null, C ? rnd(C[v]) : null,
  ] as SeqVert]))
  const base4 = mk(4), base6 = mk(6)
  let best: { hash: string; steps: number; order: number[]; tri: [number, number, number][] } | null = null
  for (let s = 0; s < 4; s++) {
    const cand = new Map<number, SeqVert>()
    for (const v of verts) {
      const b = base4.get(v)!
      cand.set(v, s ? [rotY(b[0], s), rotY(b[1], s), b[2], b[3]] : b)
    }
    const order = [...verts].sort((a, b) => cmpVert(cand.get(a)!, cand.get(b)!))
    const rem = new Map(order.map((v, i) => [v, i]))
    const seq = order.map(v => cand.get(v)!)
    const tri = tris.map(t => t.map(v => rem.get(v)!) as [number, number, number]).sort(cmpTri)
    const hash = sha256(JSON.stringify([seq, tri, comp.matkey]))
    if (!best || hash < best.hash) best = { hash, steps: s, order, tri }
  }
  const seq6src = new Map<number, SeqVert>()
  for (const v of verts) {
    const b = base6.get(v)!
    seq6src.set(v, best!.steps ? [rotY(b[0], best!.steps), rotY(b[1], best!.steps), b[2], b[3]] : b)
  }
  return { hash: best!.hash, steps: best!.steps, seq: best!.order.map(v => seq6src.get(v)!), tri: best!.tri, origin }
}

function yawDegrees(steps: number): number {
  const d = ((-90 * steps) % 360 + 360) % 360
  return d > 180 ? d - 360 : d
}

// ---------- binary module records ----------
function writeRecord(seq: SeqVert[], tri: [number, number, number][]): { bytes: Buffer; flags: number; cn: number } {
  const verts = seq.length
  const hasUv = vertsHasUv(seq)
  const cn = vertsColorComponents(seq)
  const flags = (hasUv ? 1 : 0) | (cn === 3 ? 2 : cn === 4 ? 4 : 0)
  const floats = 3 * verts * 2 + (hasUv ? 2 * verts : 0) + (cn ? cn * verts : 0)
  const bytes = Buffer.alloc(9 + floats * 4 + tri.length * 12)
  bytes.writeUInt32LE(verts, 0); bytes.writeUInt32LE(tri.length, 4); bytes.writeUInt8(flags, 8)
  let o = 9
  const put = (vals: number[]) => { for (const v of vals) { bytes.writeFloatLE(v, o); o += 4 } }
  put(seq.flatMap(v => v[0])); put(seq.flatMap(v => v[1]))
  if (hasUv) put(seq.flatMap(v => v[2]!))
  if (cn) put(seq.flatMap(v => v[3]!))
  for (const t of tri) for (const i of t) { bytes.writeUInt32LE(i, o); o += 4 }
  return { bytes, flags, cn }
}
const vertsHasUv = (seq: SeqVert[]) => seq.length > 0 && seq[0][2] !== null
const vertsColorComponents = (seq: SeqVert[]) => (seq.length > 0 && seq[0][3] !== null ? seq[0][3]!.length : 0)

function readRecord(buf: Buffer, off: number): { seq: SeqVert[]; tri: [number, number, number][] } {
  const verts = buf.readUInt32LE(off), tris = buf.readUInt32LE(off + 4), flags = buf.readUInt8(off + 8)
  let o = off + 9
  const take = (n: number) => { const out = new Array(n); for (let i = 0; i < n; i++) { out[i] = buf.readFloatLE(o); o += 4 } return out }
  const pos = take(3 * verts), nor = take(3 * verts)
  const uv = flags & 1 ? take(2 * verts) : null
  const cn = flags & 4 ? 4 : flags & 2 ? 3 : 0
  const col = cn ? take(cn * verts) : null
  const idx = new Array(3 * tris)
  for (let i = 0; i < idx.length; i++) { idx[i] = buf.readUInt32LE(o); o += 4 }
  const seq: SeqVert[] = []
  for (let k = 0; k < verts; k++) {
    seq.push([
      [pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]],
      [nor[3 * k], nor[3 * k + 1], nor[3 * k + 2]],
      uv ? [uv[2 * k], uv[2 * k + 1]] : null,
      col ? col.slice(cn * k, cn * k + cn) : null,
    ])
  }
  const tri: [number, number, number][] = []
  for (let t = 0; t < tris; t++) tri.push([idx[3 * t], idx[3 * t + 1], idx[3 * t + 2]])
  tri.sort(cmpTri)
  return { seq, tri }
}

// ---------- build ----------
function sourceFiles(only?: Set<string>): CatalogRow[] {
  const cat = JSON.parse(readFileSync(join(ASSETS, 'catalog.json'), 'utf8'))
  const rows = cat.assets.filter((a: CatalogRow) => a.category === 'Buildings' || a.category === 'Architecture')
  return only ? rows.filter((r: CatalogRow) => only.has(r.id) || only.has(r.model)) : rows
}

interface ModuleRec { seq: SeqVert[]; tri: [number, number, number][]; matkey: string; matdef: GlbMaterial; uses: number; tris: number }

function build(only?: Set<string>) {
  const texPool: TexPool = new Map()
  const modules = new Map<string, ModuleRec>()
  const compositions: { row: CatalogRow; objects: { hash: string; origin: V3; yaw: number; assembly: string }[]; sha: string }[] = []
  for (const row of sourceFiles(only)) {
    const path = join(ASSETS, row.model)
    const { components, skipped } = iterComponents(path, texPool)
    if (skipped.length) {
      const counts = new Map<number, number>()
      for (const s of skipped) counts.set(s, (counts.get(s) ?? 0) + 1)
      console.error(`WARN ${row.model}: skipped primitive modes ${JSON.stringify(Object.fromEntries(counts))}`)
    }
    const objects = []
    for (const c of components) {
      const { hash, steps, seq, tri, origin } = canonical(c)
      let mod = modules.get(hash)
      if (!mod) { mod = { seq, tri, matkey: c.matkey, matdef: c.matdef, uses: 0, tris: tri.length }; modules.set(hash, mod) }
      mod.uses++
      objects.push({ hash, origin, yaw: yawDegrees(steps), assembly: c.assembly })
    }
    compositions.push({ row, objects, sha: sha256(readFileSync(path)) })
    console.log(row.model, objects.length, 'placements')
  }
  // Shared textures + materials pool.
  const texdir = join(MODULES_DIR, 'textures')
  mkdirSync(texdir, { recursive: true })
  for (const h of [...texPool.keys()].sort()) {
    const { bytes, mime } = texPool.get(h)!
    writeFileSync(join(texdir, h.slice(0, 16) + (EXT[mime] ?? '.png')), bytes)
  }
  const matkeys = [...new Set([...modules.values()].map(m => m.matkey))].sort()
  const matIndex = new Map(matkeys.map((k, i) => [k, i]))
  const matdefByKey = new Map<string, GlbMaterial>()
  for (const m of modules.values()) if (!matdefByKey.has(m.matkey)) matdefByKey.set(m.matkey, m.matdef)
  const pool = matkeys.map(k => {
    const md = materialForPool(matdefByKey.get(k)!)
    const uri = (tex: PoolTexRef): PoolTexRef => {
      const h = tex.index!.split('tex:')[1]
      const out: PoolTexRef = { source: 'textures/' + h.slice(0, 16) + (EXT[texPool.get(h)!.mime] ?? '.png') }
      if (tex.texCoord !== undefined) out.texCoord = tex.texCoord
      if (tex.strength !== undefined) out.strength = tex.strength
      if (tex.wrapS !== undefined) out.wrapS = tex.wrapS
      if (tex.wrapT !== undefined) out.wrapT = tex.wrapT
      if (tex.minFilter !== undefined) out.minFilter = tex.minFilter
      if (tex.magFilter !== undefined) out.magFilter = tex.magFilter
      return out
    }
    const pbr = md.pbrMetallicRoughness
    if (pbr) {
    if (pbr.baseColorTexture) pbr.baseColorTexture = uri(pbr.baseColorTexture)
    if (pbr.metallicRoughnessTexture) pbr.metallicRoughnessTexture = uri(pbr.metallicRoughnessTexture)
  }
    if (md.normalTexture) md.normalTexture = uri(md.normalTexture)
  if (md.occlusionTexture) md.occlusionTexture = uri(md.occlusionTexture)
  if (md.emissiveTexture) md.emissiveTexture = uri(md.emissiveTexture)
    return md
  })
  mkdirSync(MODULES_DIR, { recursive: true })
  writeFileSync(join(MODULES_DIR, 'materials.json'), JSON.stringify(pool) + '\n')
  // Shard records.
  const shards = new Map<number, Buffer[]>()
  const records = new Map<string, { shard: number; offset: number; flags: number }>()
  const shardLen = new Map<number, number>()
  for (const h of [...modules.keys()].sort()) {
    const mod = modules.get(h)!
    const shard = parseInt(h.slice(0, 2), 16) % SHARDS
    const { bytes, flags } = writeRecord(mod.seq, mod.tri)
    const offset = shardLen.get(shard) ?? 0
    records.set(h, { shard, offset, flags })
    const list = shards.get(shard) ?? []
    list.push(bytes); shards.set(shard, list)
    shardLen.set(shard, offset + bytes.length)
  }
  const packBytes: Record<string, number> = {}
  for (const shard of [...shards.keys()].sort((a, b) => a - b)) {
    const data = Buffer.concat(shards.get(shard)!)
    writeFileSync(join(MODULES_DIR, `pack-${String(shard).padStart(2, '0')}.bin`), data)
    packBytes[`pack-${String(shard).padStart(2, '0')}.bin`] = data.length
  }
  const ids = [...modules.keys()].sort()
  const index = {
    version: 3, shards: SHARDS, packs: packBytes, textures: texPool.size,
    materials: 'modules/materials.json',
    ids: ids.map(h => 'm-' + h.slice(0, 20)),
    shard: ids.map(h => records.get(h)!.shard),
    offset: ids.map(h => records.get(h)!.offset),
    verts: ids.map(h => modules.get(h)!.seq.length),
    tris: ids.map(h => modules.get(h)!.tris),
    material: ids.map(h => matIndex.get(modules.get(h)!.matkey)!),
    flags: ids.map(h => records.get(h)!.flags),
    uses: ids.map(h => modules.get(h)!.uses),
  }
  writeFileSync(join(ASSETS, 'modules.json'), JSON.stringify(index) + '\n')
  // Compositions (v3).
  mkdirSync(COMP_DIR, { recursive: true })
  const compIndex = []
  for (const { row, objects, sha } of compositions) {
    const tableHashes = [...new Set(objects.map(o => o.hash))].sort()
    const tidx = new Map(tableHashes.map((h, i) => [h, i]))
    const assemblies = [...new Set(objects.map(o => o.assembly))].sort()
    const aidx = new Map(assemblies.map((a, i) => [a, i]))
    const table = tableHashes.map(h => {
      const rec = records.get(h)!
      const mod = modules.get(h)!
      return ['m-' + h.slice(0, 20), rec.shard, rec.offset, mod.seq.length, mod.tris, matIndex.get(mod.matkey)!, rec.flags]
    })
    const rows = objects.map(o => [tidx.get(o.hash)!, round(o.origin[0], 6), round(o.origin[1], 6), round(o.origin[2], 6), o.yaw, aidx.get(o.assembly)!])
    const doc = { version: 3, name: row.name, source: row.model, sourceSha256: sha, units: 'meter', assemblies, modules: table, objects: rows }
    const fn = row.id + '.stage-composition.json'
    const data = JSON.stringify(doc) + '\n'
    writeFileSync(join(COMP_DIR, fn), data)
    compIndex.push({
      id: row.id, name: row.name, source: row.model, composition: 'compositions/' + fn,
      objects: rows.length, uniqueModules: table.length,
      triangles: tableHashes.reduce((s, h) => s + modules.get(h)!.tris, 0),
      assemblies: assemblies.length, bytes: Buffer.byteLength(data),
    })
  }
  writeFileSync(join(ASSETS, 'compositions.json'), JSON.stringify({ version: 3, compositions: compIndex }) + '\n')
  // Reflect the modular layer in catalog.json.
  const catPath = join(ASSETS, 'catalog.json')
  const catalog: CatalogFile = JSON.parse(readFileSync(catPath, 'utf8'))
  const byId = new Map<string, CatalogRow>(catalog.assets.map((a: CatalogRow) => [a.id, a]))
  for (const entry of compIndex) {
    const row = byId.get(entry.id)
    if (row) row.modular = entry.composition
  }
  if (!only) {
    catalog.modules = {
      index: 'modules.json', compositions: 'compositions.json', materials: 'modules/materials.json',
      shards: SHARDS, packs: packBytes, moduleCount: modules.size,
      placementCount: compIndex.reduce((s, e) => s + e.objects, 0),
      uniqueTriangles: [...modules.values()].reduce((s, m) => s + m.tris, 0),
      textures: texPool.size,
    }
  }
  writeFileSync(catPath, JSON.stringify(catalog, null, 2) + '\n')
  console.log(`modules=${modules.size} placements=${compositions.reduce((s, c) => s + c.objects.length, 0)} uniqueTris=${[...modules.values()].reduce((s, m) => s + m.tris, 0)} textures=${texPool.size} materials=${pool.length} packBytes=${Object.values(packBytes).reduce((s, n) => s + n, 0)}`)
}

// ---------- verify ----------
function verify(only?: Set<string>): number {
  const index: ModulesIndex = JSON.parse(readFileSync(join(ASSETS, 'modules.json'), 'utf8'))
  const idmap = new Map<string, number>(index.ids.map((id: string, i: number) => [id, i]))
  const packBufs = new Map<number, Buffer>()
  const moduleSeq = (mid: string) => {
    const i: number = idmap.get(mid)!
    const shard = index.shard[i]
    let buf = packBufs.get(shard)
    if (!buf) { buf = readFileSync(join(MODULES_DIR, `pack-${String(shard).padStart(2, '0')}.bin`)); packBufs.set(shard, buf) }
    return readRecord(buf, index.offset[i])
  }
  let ok = true
  for (const row of sourceFiles(only)) {
    const comp = JSON.parse(readFileSync(join(COMP_DIR, row.id + '.stage-composition.json'), 'utf8'))
    const tex2: TexPool = new Map()
    const { components: comps, skipped } = iterComponents(join(ASSETS, row.model), tex2)
    if (skipped.length) { console.log(`FAIL ${row.id}: skipped primitives`); ok = false }
    if (comps.length !== comp.objects.length) {
      console.log(`FAIL ${row.id}: ${comps.length} source components vs ${comp.objects.length} placements`); ok = false; continue
    }
    let maxerr = 0, bad = 0
    comps.forEach((c, ci) => {
      const obj = comp.objects[ci]
      const [mi, x, y, z, yaw] = obj
      const mid = comp.modules[mi][0]
      const { hash, steps, seq: seq6, tri: tri6, origin } = canonical(c)
      if (mid !== 'm-' + hash.slice(0, 20) || yaw !== yawDegrees(steps) ||
        x !== round(origin[0], 6) || y !== round(origin[1], 6) || z !== round(origin[2], 6)) { bad++; return }
      const { seq: pseq, tri: ptri } = moduleSeq(mid)
      if (JSON.stringify(ptri) !== JSON.stringify(tri6) || pseq.length !== seq6.length) { bad++; return }
      pseq.forEach((a, k) => {
        const b = seq6[k]
        for (let i = 0; i < 3; i++) maxerr = Math.max(maxerr, Math.abs(a[0][i] - b[0][i]), Math.abs(a[1][i] - b[1][i]))
        for (const [sa, sb] of [[a[2], b[2]], [a[3], b[3]]] as const) {
          if ((sa === null) !== (sb === null)) { bad++; return }
          if (sa && sb && Math.max(...sa.map((v, i) => Math.abs(v - sb[i]))) > 1e-6) bad++
        }
      })
      const th = yaw * Math.PI / 180, cs = Math.round(Math.cos(th)), sn = Math.round(Math.sin(th))
      const srcverts = [...new Set(c.tris.flat())]
      const used = new Set<number>()
      for (const [p] of pseq) {
        const rp: V3 = [p[0] * cs + p[2] * sn + x, p[1] + y, -p[0] * sn + p[2] * cs + z]
        let bestd = Infinity, bestv = -1
        for (const v of srcverts) {
          if (used.has(v)) continue
          const d = Math.max(Math.abs(rp[0] - c.P[v][0]), Math.abs(rp[1] - c.P[v][1]), Math.abs(rp[2] - c.P[v][2]))
          if (d < bestd) { bestd = d; bestv = v }
        }
        if (bestv < 0 || bestd > 2.5e-4) { bad++; break }
        used.add(bestv)
      }
    })
    const tris = comps.reduce((s, c) => s + c.tris.length, 0)
    console.log(`${bad ? 'FAIL' : 'OK'} ${row.id}: ${tris} tris, ${comps.length} placements, packErr=${maxerr.toExponential(1)}m, bad=${bad}`)
    if (bad) ok = false
  }
  console.log('VERIFY', ok ? 'PASS' : 'FAIL')
  return ok ? 0 : 1
}

// ---------- extract one module as standalone GLB ----------
function extract(mid: string, outPath: string) {
  const index = JSON.parse(readFileSync(join(ASSETS, 'modules.json'), 'utf8'))
  const i = index.ids.indexOf(mid)
  if (i < 0) throw Error('Unknown module ' + mid)
  const shard = index.shard[i]
  const buf = readFileSync(join(MODULES_DIR, `pack-${String(shard).padStart(2, '0')}.bin`))
  const { seq, tri } = readRecord(buf, index.offset[i])
  const materials = JSON.parse(readFileSync(join(MODULES_DIR, 'materials.json'), 'utf8'))
  const mat = materials[index.material[i]]
  const texByStem = new Map<string, Buffer>()
  for (const f of readdirSync(join(MODULES_DIR, 'textures'))) texByStem.set(f.split('.')[0], readFileSync(join(MODULES_DIR, 'textures', f)))
  const binParts: Buffer[] = []
  let binLen = 0
  const views: OutView[] = [], accessors: OutAccessor[] = [], images: OutImage[] = [], textures: { source: number }[] = []
  const addView = (data: Buffer): number => {
    while (binLen % 4) { binParts.push(Buffer.from([0])); binLen++ }
    views.push({ buffer: 0, byteOffset: binLen, byteLength: data.length })
    binParts.push(Buffer.from(data)); binLen += data.length
    return views.length - 1
  }
  const addAcc = (data: Buffer, ct: number, atype: string, count: number, mn?: number[], mx?: number[]): number => {
    const vi = addView(data)
    const a: OutAccessor = { bufferView: vi, componentType: ct, type: atype, count }
    if (mn) { a.min = mn; a.max = mx }
    accessors.push(a)
    return accessors.length - 1
  }
  const f32 = (vals: number[]): Buffer => {
    const b = Buffer.alloc(vals.length * 4)
    vals.forEach((v, i) => b.writeFloatLE(v, i * 4))
    return b
  }
  const conv = (tex: PoolTexRef | undefined) => {
    if (!tex) return null
    const source: string = tex.source! 
    const stem = source.split('/').pop()!.split('.')[0]
    const data = texByStem.get(stem)!
    const vi = addView(data)
    images.push({ bufferView: vi, mimeType: source.endsWith('.png') ? 'image/png' : 'image/jpeg', name: stem })
    textures.push({ source: images.length - 1 })
    const out: OutTexRef = { index: textures.length - 1 }
    if (tex.texCoord !== undefined) out.texCoord = tex.texCoord
    if (tex.strength !== undefined) out.strength = tex.strength
    return out
  }
  const m = JSON.parse(JSON.stringify(mat))
  const pbr = m.pbrMetallicRoughness
  if (pbr) {
    if (pbr.baseColorTexture) pbr.baseColorTexture = conv(pbr.baseColorTexture)
    if (pbr.metallicRoughnessTexture) pbr.metallicRoughnessTexture = conv(pbr.metallicRoughnessTexture)
  }
  if (m.normalTexture) m.normalTexture = conv(m.normalTexture)
  if (m.occlusionTexture) m.occlusionTexture = conv(m.occlusionTexture)
  if (m.emissiveTexture) m.emissiveTexture = conv(m.emissiveTexture)
  const pos = seq.map(v => v[0])
  const pa = addAcc(f32(seq.flatMap(v => v[0])), 5126, 'VEC3', seq.length,
    [0, 1, 2].map(i => round(Math.min(...pos.map(p => p[i])), 6)), [0, 1, 2].map(i => round(Math.max(...pos.map(p => p[i])), 6)))
  const na = addAcc(f32(seq.flatMap(v => v[1])), 5126, 'VEC3', seq.length)
  const attrs: Record<string, number> = { POSITION: pa, NORMAL: na }
  if (seq[0][2] !== null) attrs.TEXCOORD_0 = addAcc(f32(seq.flatMap(v => v[2]!)), 5126, 'VEC2', seq.length)
  if (seq[0][3] !== null) {
    const cn = seq[0][3]!.length
    attrs.COLOR_0 = addAcc(f32(seq.flatMap(v => v[3]!)), 5126, { 2: 'VEC2', 3: 'VEC3', 4: 'VEC4' }[cn]!, seq.length)
  }
  const flat = tri.flat()
  const ib = Buffer.alloc(flat.length * 4)
  flat.forEach((v, i2) => ib.writeUInt32LE(v, i2 * 4))
  const ia = addAcc(ib, 5125, 'SCALAR', flat.length)
  const binbuf = Buffer.concat(binParts)
  const gltf: Record<string, unknown> = {
    asset: { version: '2.0', generator: 'stage-assets modularize.mts' },
    scene: 0, scenes: [{ name: mid, nodes: [0] }],
    nodes: [{ name: mid, mesh: 0 }],
    meshes: [{ name: mid, primitives: [{ attributes: attrs, indices: ia, material: 0 }] }],
    materials: [m], accessors, bufferViews: views, buffers: [{ byteLength: binbuf.length }],
  }
  if (images.length) { gltf.images = images; gltf.textures = textures }
  let jb = Buffer.from(JSON.stringify(gltf), 'utf8')
  while (jb.length % 4) jb = Buffer.concat([jb, Buffer.from(' ')])
  let binb = binbuf
  while (binb.length % 4) binb = Buffer.concat([binb, Buffer.from([0])])
  const total = 12 + 8 + jb.length + 8 + binb.length
  const head = Buffer.alloc(12)
  head.write('glTF', 0, 'ascii'); head.writeUInt32LE(2, 4); head.writeUInt32LE(total, 8)
  const jhead = Buffer.alloc(8); jhead.writeUInt32LE(jb.length, 0); jhead.write('JSON', 4, 'ascii')
  const bhead = Buffer.alloc(8); bhead.writeUInt32LE(binb.length, 0); bhead.write('BIN\0', 4, 'ascii')
  writeFileSync(outPath, Buffer.concat([head, jhead, jb, bhead, binb]))
  console.log(outPath, total, 'bytes')
}

const args = process.argv.slice(2)
let only: Set<string> | undefined
const onlyAt = args.indexOf('--only')
if (onlyAt >= 0) { only = new Set(args[onlyAt + 1].split(',')); args.splice(onlyAt, 2) }
if (args.includes('--verify')) process.exit(verify(only))
else if (args.includes('--extract')) {
  const at = args.indexOf('--extract')
  extract(args[at + 1], args[at + 2])
} else build(only)
