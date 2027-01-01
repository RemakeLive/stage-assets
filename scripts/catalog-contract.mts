import { createHash, type BinaryLike } from 'node:crypto'
import { readFile } from 'node:fs/promises'

export const sha256 = (data: BinaryLike) => createHash('sha256').update(data).digest('hex')
export const text = (s: unknown): s is string =>
  typeof s === 'string' && s.trim().length > 0 && s.length <= 160
export const projectId = /^[a-z][a-z0-9-]{0,47}$/
export const MiB = 1024 ** 2
export interface Labels {
  en: string
  es: string
}
export interface Tag extends Labels {
  id: string
}
export interface Dimensions {
  width: number
  height: number
}
export interface Metadata {
  dimensions?: Dimensions
  tags?: Tag[]
}
export interface FileInfo {
  file: string
  bytes: number
  sha256: string
}
export interface CatalogAsset {
  id: string
  model: string
  bytes: number
  sha256: string
  style: string
  preview: string
}
export interface Tour extends FileInfo {
  id: string
  name: string
  shots: number
  duration: number
}
export interface Catalog<T extends CatalogAsset = CatalogAsset> {
  assets: T[]
  projects: Tour[]
  scenes: { prefab: string; bytes: number; sha256: string }[]
}
export type ByHash = ReadonlyMap<string, CatalogAsset>
export interface Credits {
  characters: { license: string; url: string }
}
export interface Placement {
  id: string
  name?: string
  kind: string
  position: number[]
  rotation?: number[]
  scale?: number[]
  parent?: string
  visible?: boolean
  glb?: string
  modelIndex?: number
  color?: string
  animation?: { enabled?: boolean; clip: number }
  intensity?: number
  material?: Record<string, number | string>
  keys?: {
    at: number
    position: number[]
    rotation: number[]
    scale: number[]
    interpolation?: string
  }[]
  voxel?: unknown
}
export interface Shot {
  at: number
  from: number[]
  to: number[]
  fov?: number
  cut?: boolean
}
export interface SceneProps {
  actors: unknown[]
  objects: Placement[]
  shots: Shot[]
  atmosphere?: Record<string, unknown>
  atmosphereKeys?: { at: number }[]
  shaderPack?: { name: string }
  lighting?: Record<string, number>
  captions?: { at: number; text: string }[]
}
export interface SceneDocument extends Dimensions {
  version: number
  name: string
  background: string
  credits?: Credits
  scenes: {
    start: string
    loop: boolean
    duration: number
    layers: { component: string; name?: string; props: SceneProps }[]
  }[]
}
export interface Payload extends Dimensions {
  version: number
  name: string
  background: string
  duration: number
  props: SceneProps
  credits?: Credits
  grade?: { preset: string; name: string }
  models?: (string | FileInfo)[]
}
export interface Source extends LabelsByField {
  id: string
  data: Buffer
  expected: string
  tour?: Pick<Tour, 'name' | 'duration'>
  assets?: ByHash
}
interface LabelsByField {
  title: Labels
  description: Labels
}

// The trusted, tracked generator manifest is checked against the generated
// portable files in downloads and against their digests again before publish.
export async function readCatalog<T extends CatalogAsset = CatalogAsset>(): Promise<Catalog<T>> {
  return JSON.parse(await readFile(new URL('../public/assets/catalog.json', import.meta.url), 'utf8'))
}
