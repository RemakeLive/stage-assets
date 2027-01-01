// Loader for modular building compositions (see docs/modular-buildings.md).
//
// A composition (.stage-composition.json, version 3) is a placement list over
// shared atomic modules. Module geometry lives in sharded binary packs
// (modules/pack-NN.bin); each record is:
//   u32 verts, u32 tris, u8 flags, positions f32*3v, normals f32*3v,
//   uv f32*2v (flag 1), colour f32*3v|4v (flags 2/4), indices u32*3t
// Materials are shared in modules/materials.json with external textures under
// modules/textures/. Identical modules are stored once and instanced by
// reference: every placement is its own editable mesh, never merged geometry.
import * as T from 'three'
import { required } from './catalog.js'

export type ModuleRow = [id: string, shard: number, offset: number, verts: number, tris: number, material: number, flags: number]
export type PlacementRow = [module: number, x: number, y: number, z: number, yawDegrees: number, assembly: number]

export interface CompositionV3 {
  version: 3
  name: string
  source: string
  sourceSha256: string
  assemblies: string[]
  modules: ModuleRow[]
  objects: PlacementRow[]
}

function isRow(row: unknown, lengths: number[]): row is number[] {
  return Array.isArray(row) && lengths.includes(row.length) && row.every(n => typeof n === 'number' && Number.isFinite(n))
}

export function parseComposition(doc: unknown): CompositionV3 {
  if (!doc || typeof doc !== 'object') throw Error('Invalid composition')
  const d = doc as Record<string, unknown>
  if (d.version !== 3 || typeof d.name !== 'string' || typeof d.source !== 'string') throw Error('Unsupported composition version')
  if (!Array.isArray(d.assemblies) || !d.assemblies.every(a => typeof a === 'string')) throw Error('Invalid composition assemblies')
  if (!Array.isArray(d.modules) || d.modules.length === 0) throw Error('Invalid composition modules')
  for (const m of d.modules) {
    if (!Array.isArray(m) || m.length !== 7 || typeof m[0] !== 'string' || !m.slice(1).every(n => typeof n === 'number' && Number.isFinite(n)))
      throw Error('Invalid module row')
  }
  if (!Array.isArray(d.objects) || d.objects.length === 0) throw Error('Invalid composition objects')
  for (const o of d.objects) {
    if (!isRow(o, [6])) throw Error('Invalid placement row')
    const [mi, , , , yaw, ai] = o as PlacementRow
    if (!Number.isInteger(mi) || mi < 0 || mi >= (d.modules as unknown[]).length) throw Error('Placement module out of range')
    if (!Number.isInteger(ai) || ai < 0 || ai >= (d.assemblies as unknown[]).length) throw Error('Placement assembly out of range')
    if (yaw % 90 !== 0) throw Error('Placement yaw must be a multiple of 90 degrees')
  }
  return d as unknown as CompositionV3
}

export interface ModuleGeometryData {
  positions: Float32Array
  normals: Float32Array
  uv?: Float32Array
  color?: Float32Array
  colorComponents: number
  indices: Uint32Array
  triangles: number
}

// Pure record reader (no DOM): copies out of the pack buffer because records
// are not 4-byte aligned inside a shard.
export function readModuleRecord(buffer: ArrayBuffer, offset: number): ModuleGeometryData {
  const view = new DataView(buffer)
  const verts = view.getUint32(offset, true)
  const tris = view.getUint32(offset + 4, true)
  const flags = view.getUint8(offset + 8)
  let o = offset + 9
  const take = (components: number, count: number) => {
    const out = new Float32Array(components * count)
    for (let i = 0; i < out.length; i++) { out[i] = view.getFloat32(o, true); o += 4 }
    return out
  }
  const positions = take(3, verts)
  const normals = take(3, verts)
  const uv = flags & 1 ? take(2, verts) : undefined
  const colorComponents = flags & 4 ? 4 : flags & 2 ? 3 : 0
  const color = colorComponents ? take(colorComponents, verts) : undefined
  const indices = new Uint32Array(3 * tris)
  for (let i = 0; i < indices.length; i++) { indices[i] = view.getUint32(o, true); o += 4 }
  return { positions, normals, uv, color, colorComponents, indices, triangles: tris }
}

export function moduleGeometry(data: ModuleGeometryData): T.BufferGeometry {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(data.positions, 3))
  geometry.setAttribute('normal', new T.BufferAttribute(data.normals, 3))
  if (data.uv) geometry.setAttribute('uv', new T.BufferAttribute(data.uv, 2))
  if (data.color) geometry.setAttribute('color', new T.BufferAttribute(data.color, data.colorComponents))
  geometry.setIndex(new T.BufferAttribute(data.indices, 1))
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

interface PoolTexture { source: string; texCoord?: number; strength?: number; wrapS?: number; wrapT?: number; minFilter?: number; magFilter?: number }
interface PoolMaterial {
  name?: string
  pbrMetallicRoughness?: {
    baseColorFactor?: number[]; metallicFactor?: number; roughnessFactor?: number
    baseColorTexture?: PoolTexture; metallicRoughnessTexture?: PoolTexture
  }
  normalTexture?: PoolTexture; occlusionTexture?: PoolTexture; emissiveTexture?: PoolTexture
  emissiveFactor?: number[]; doubleSided?: boolean; alphaMode?: string; alphaCutoff?: number
}

const wrapMode = (value: number | undefined) =>
  value === 33648 ? T.MirroredRepeatWrapping : value === 10497 ? T.RepeatWrapping : T.ClampToEdgeWrapping
const filterMode = (value: number | undefined) =>
  value === 9729 || value === 9987 ? T.LinearFilter : value === 9728 || value === 9984 ? T.NearestFilter : undefined

const packCache = new Map<string, Promise<ArrayBuffer>>()
const materialCache = new Map<string, Promise<T.MeshStandardMaterial[]>>()
const geometryCache = new Map<string, T.BufferGeometry>()

function fetchPack(url: string, signal?: AbortSignal): Promise<ArrayBuffer> {
  let pending = packCache.get(url)
  if (!pending) {
    pending = fetch(url, { signal }).then(r => { if (!r.ok) throw Error('Missing module pack ' + url); return r.arrayBuffer() })
    packCache.set(url, pending)
  }
  return pending
}

function loadPool(url: string): Promise<T.MeshStandardMaterial[]> {
  let pending = materialCache.get(url)
  if (!pending) {
    pending = (async () => {
      const response = await fetch(url)
      if (!response.ok) throw Error('Missing materials pool')
      const pool = await response.json() as PoolMaterial[]
      const loader = new T.TextureLoader()
      const texture = (tex: PoolTexture | undefined, srgb: boolean) => {
        if (!tex) return undefined
        const loaded = loader.load(new URL(tex.source, url).href)
        loaded.wrapS = wrapMode(tex.wrapS); loaded.wrapT = wrapMode(tex.wrapT)
        const mag = filterMode(tex.magFilter); if (mag !== undefined) loaded.magFilter = mag
        const min = filterMode(tex.minFilter); if (min !== undefined) loaded.minFilter = min
        if (srgb) loaded.colorSpace = T.SRGBColorSpace
        return loaded
      }
      return pool.map(m => {
        const pbr = m.pbrMetallicRoughness ?? {}
        return new T.MeshStandardMaterial({
          name: m.name,
          color: pbr.baseColorFactor ? new T.Color(pbr.baseColorFactor[0], pbr.baseColorFactor[1], pbr.baseColorFactor[2]) : undefined,
          opacity: pbr.baseColorFactor?.[3] !== undefined && pbr.baseColorFactor[3] < 1 ? pbr.baseColorFactor[3] : undefined,
          transparent: m.alphaMode === 'BLEND',
          alphaTest: m.alphaMode === 'MASK' ? (m.alphaCutoff ?? 0.5) : 0,
          metalness: pbr.metallicFactor ?? 0,
          roughness: pbr.roughnessFactor ?? 1,
          map: texture(pbr.baseColorTexture, true),
          metalnessMap: texture(pbr.metallicRoughnessTexture, false),
          roughnessMap: texture(pbr.metallicRoughnessTexture, false),
          normalMap: texture(m.normalTexture, false),
          aoMap: texture(m.occlusionTexture, false),
          emissive: m.emissiveFactor ? new T.Color(m.emissiveFactor[0], m.emissiveFactor[1], m.emissiveFactor[2]) : undefined,
          emissiveMap: texture(m.emissiveTexture, true),
          side: m.doubleSided ? T.DoubleSide : T.FrontSide,
        })
      })
    })()
    materialCache.set(url, pending)
  }
  return pending
}

export function placementMatrix([, x, y, z, yaw]: PlacementRow): T.Matrix4 {
  const quaternion = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), T.MathUtils.degToRad(yaw))
  return new T.Matrix4().compose(new T.Vector3(x, y, z), quaternion, new T.Vector3(1, 1, 1))
}

async function moduleGeometryFor(base: string, id: string, shard: number, offset: number, signal?: AbortSignal): Promise<T.BufferGeometry> {
  const key = base + id
  let geometry = geometryCache.get(key)
  if (!geometry) {
    const pack = await fetchPack(new URL(`pack-${String(shard).padStart(2, '0')}.bin`, base).href, signal)
    geometry = moduleGeometry(readModuleRecord(pack, offset))
    geometryCache.set(key, geometry)
  }
  return geometry
}

// Assemble a composition into a flat group: one mesh per placement, sharing
// geometry and materials by module id. `base` is the assets directory URL
// (the folder containing modules/ and compositions/).
export async function loadComposition(url: string, signal?: AbortSignal): Promise<T.Group> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error('Missing composition')
  const composition = parseComposition(await response.json())
  const base = new URL('./', url)
  const modulesBase = new URL('../modules/', base)
  const materials = await loadPool(new URL('materials.json', modulesBase).href)
  const group = new T.Group()
  group.name = composition.name
  for (const [index, row] of composition.objects.entries()) {
    const [mi, x, y, z, yaw, ai] = row
    const [id, shard, offset, , , materialIndex] = required(composition.modules[mi], 'module row')
    const geometry = await moduleGeometryFor(modulesBase.href, id, shard, offset, signal)
    const mesh = new T.Mesh(geometry, required(materials[materialIndex], 'material'))
    mesh.position.set(x, y, z)
    mesh.rotation.y = T.MathUtils.degToRad(yaw)
    mesh.name = `${required(composition.assemblies[ai], 'assembly')} · ${id}`
    mesh.userData.moduleId = id
    mesh.userData.placement = index
    group.add(mesh)
  }
  return group
}

// Assemble a composition as one InstancedMesh per module (placements become
// instances). Draw calls drop from placements to distinct modules, which
// makes nested copies of the same composition practical: clone the group and
// scale it about the composition origin to nest it inside itself.
export async function loadCompositionInstanced(url: string, signal?: AbortSignal, options: { hideAssemblies?: string[] } = {}): Promise<T.Group> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error('Missing composition')
  const composition = parseComposition(await response.json())
  const base = new URL('./', url)
  const modulesBase = new URL('../modules/', base)
  const materials = await loadPool(new URL('materials.json', modulesBase).href)
  const hidden = new Set(options.hideAssemblies ?? [])
  const byModule = new Map<number, T.Matrix4[]>()
  for (const row of composition.objects) {
    if (hidden.has(required(composition.assemblies[row[5]], 'assembly'))) continue
    const list = byModule.get(row[0]) ?? []
    list.push(placementMatrix(row))
    byModule.set(row[0], list)
  }
  const group = new T.Group()
  group.name = composition.name
  group.userData.composition = composition
  for (const [mi, matrices] of byModule) {
    const [id, shard, offset, , , materialIndex] = required(composition.modules[mi], 'module row')
    const geometry = await moduleGeometryFor(modulesBase.href, id, shard, offset, signal)
    const instanced = new T.InstancedMesh(geometry, required(materials[materialIndex], 'material'), matrices.length)
    matrices.forEach((matrix, i) => instanced.setMatrixAt(i, matrix))
    instanced.instanceMatrix.needsUpdate = true
    instanced.name = id
    instanced.userData.moduleId = id
    instanced.castShadow = true
    instanced.receiveShadow = true
    group.add(instanced)
  }
  return group
}
