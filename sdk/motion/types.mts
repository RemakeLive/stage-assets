// SPDX-License-Identifier: MIT
// Versioned JSON contracts. Arrays remain flat for direct glTF access.
export type Path = 'translation' | 'rotation' | 'scale' | 'weights'
export interface Transform {
  translation: number[]
  rotation: number[]
  scale: number[]
  weights?: number[]
}
export interface Track {
  path: Path
  times: number[]
  values: number[]
}
export interface NamedTrack extends Track {
  pivot: string
  /** Rotation deltas default to Euler XYZ in radians. */
  format?: 'xyzw'
}
export interface BakedTrack extends Track {
  node: number
}
export interface Clip<T = BakedTrack> {
  id: string
  duration: number
  loop: boolean
  tracks: T[]
  distance?: number
  angle?: number
}
export interface MotionProfile {
  version: 1
  species: string
  clips: Clip<NamedTrack>[]
}
export interface Pivot {
  node: number
  name: string
  rest: Transform
}
export interface Rig {
  ready: boolean
  missing: string[]
  pivots: Pivot[]
  articulated?: boolean
}
export interface MotionData {
  version: 1
  species: string
  rig: Rig
  clips: Clip[]
}
export interface SampleOptions {
  speed?: number
  offset?: number
  strength?: number
  loop?: boolean
}
export interface Channel {
  node: number
  name: string
  path: Path
  value: number[]
}
export type Sampler = (id: string, seconds: number, options?: SampleOptions) => Channel[]
export interface Motion {
  data: MotionData
  rig: Rig
  clips: Clip[]
  sample: Sampler
  exportGLB: () => Uint8Array<ArrayBuffer>
}
export type SceneNames = Map<string, number | null>
export interface ClipContext {
  species: string
  length: number
  body: number[]
  painted?: boolean
}
export type Pose = Record<string, Partial<Transform>>
export interface AuthoredClip {
  name: string
  duration: number
  loop: boolean
  sample: (phase: number) => Pose
  distance?: number
  angle?: number
  events?: number[]
}
export interface MotionListItem {
  species: string
  clips: { id: string; loop: boolean; duration?: number }[]
}

// glTF fields consumed by the SDK. Other fields are copied without interpretation.
export interface Node extends Partial<Transform> {
  name?: string
  children?: number[]
  matrix?: number[]
  mesh?: number
  skin?: number
}
export interface Primitive {
  attributes: Record<string, number>
  indices?: number
  mode?: number
  targets?: Record<string, number>[]
  extensions?: unknown
  material?: number
}
export interface Accessor {
  type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4'
  componentType: 5121 | 5123 | 5125 | 5126
  count: number
  bufferView: number
  byteOffset?: number
  normalized?: boolean
  sparse?: unknown
  min?: number[]
  max?: number[]
}
export interface BufferView {
  buffer: number
  byteOffset?: number
  byteLength: number
  byteStride?: number
  target?: number
  extensions?: unknown
}
export interface GLBAnimation {
  name?: string
  samplers: { input: number; output: number; interpolation?: string }[]
  channels: { sampler: number; target: { node: number; path: Path } }[]
  extras?: { loop?: boolean; distance?: number; angle?: number }
}
export interface GLBDocument {
  asset: { version: string }
  scene?: number
  scenes: { nodes: number[] }[]
  nodes: Node[]
  meshes: { name?: string; primitives: Primitive[]; weights?: number[] }[]
  accessors: Accessor[]
  bufferViews: BufferView[]
  buffers: { uri?: string; byteLength: number }[]
  images?: { uri?: string; bufferView: number }[]
  animations?: GLBAnimation[]
  skins?: unknown[]
  materials?: unknown[]
  textures?: unknown[]
  samplers?: unknown[]
  extensionsUsed?: string[]
  extensionsRequired?: string[]
  extras?: { recipe?: { species?: string; lod?: string; size?: number } }
}
export interface ParsedGLB {
  json: GLBDocument
  binary: Uint8Array
}
