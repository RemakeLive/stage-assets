import type { Vec3 } from './schema.mjs'

// The writer only emits the attributes and channel paths used by the paper sets.
export type Channel = 'weights' | 'translation' | 'rotation'
export type Pose = Partial<Record<Channel, number[]>>
export interface Surface {
  p: number[]
  color?: number[]
  n?: number[]
}
export interface Paint {
  color?: number
  emissive?: Vec3
  texture?: Buffer
  opacity?: number
  lit?: boolean
  transparent?: boolean
  both?: boolean
}
export interface NodeTransform {
  rotation?: [number, number, number, number]
}
export interface Clip {
  name: string
  extras: { loop: boolean }
  channels: { sampler: number; target: { node: number; path: Channel } }[]
  samplers: { input: number; output: number; interpolation: string }[]
}
export interface Accessor {
  bufferView: number
  type: string
  componentType: number
  count: number
  min?: number[]
  max?: number[]
}
export interface Material {
  name: string
  doubleSided: boolean
  pbrMetallicRoughness: {
    baseColorFactor: number[]
    metallicFactor: number
    roughnessFactor: number
    baseColorTexture?: { index: number }
  }
  emissiveFactor?: Vec3
  extensions?: { KHR_materials_unlit: Record<string, never> }
  alphaMode?: 'BLEND'
}
export interface Target {
  POSITION: number
  NORMAL?: number
}
export interface Primitive {
  attributes: Target & { COLOR_0?: number; TEXCOORD_0?: number }
  indices: number
  material: number
  targets?: Target[]
}
export interface BinaryScene {
  asset: { version: string; generator: string; copyright?: string }
  scene: number
  scenes: { nodes: number[] }[]
  nodes: (NodeTransform & { name: string; mesh?: number; children?: number[] })[]
  meshes: { primitives: Primitive[] }[]
  materials: Material[]
  bufferViews: { buffer: number; byteOffset: number; byteLength: number }[]
  accessors: Accessor[]
  images?: { bufferView: number; mimeType: string }[]
  samplers?: { wrapS: number; wrapT: number; magFilter: number; minFilter: number }[]
  textures?: { sampler: number; source: number }[]
  extensionsUsed?: string[]
  animations?: Clip[]
  buffers?: { byteLength: number }[]
}
