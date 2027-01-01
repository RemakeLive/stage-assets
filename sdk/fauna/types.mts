// SPDX-License-Identifier: MIT
import type { Object3D, Mesh } from 'three'

export type Style = 'lowpoly' | 'voxel'
export type Resolution = 256 | 512 | 1024
export type Palette = string[]
export type Masks = Record<string, number>
export type Patterns = Record<string, Palette>
export interface Shape {
  species: string
  shape: string
  style: Style
  size: number
  resolution: Resolution
  ears?: string
  muzzle?: string
  tail?: string
  build?: string
  fur?: string
  [control: string]: unknown
}
export interface Recipe extends Shape {
  palette: Palette
  seed: number
  pattern: string
}
export type RecipeInput = Partial<Recipe>
export type Repaint = Partial<Pick<Recipe, 'palette' | 'seed' | 'pattern'>>
export type Preset = { species: string; pattern: string; shape: string; seed: number }
export type Painter = (mask: string, x: number, y: number, z: number) => number
export interface Profile {
  species: string
  category: string
  material: string
  surface: string
  masks: Masks
  patterns: Patterns
  channels: string[]
  options: Record<string, string[]>
  shapes: Record<string, string[]>
  presets: Preset[]
  fixedSeed: string[]
  inactive: Record<string, number[]>
  patternLabels: Record<string, string>
  meters: (shape: Shape) => number
  build: (shape: Shape) => Object3D
  paint: (recipe: Recipe) => Painter
}
type Defaults = 'options' | 'shapes' | 'presets' | 'fixedSeed' | 'inactive' | 'patternLabels'
export type ProfileInput = Omit<Profile, Defaults> & Partial<Pick<Profile, Defaults>>
export type Part = (name: string, pivot: number[], draw: (tools: Sculptor) => void) => void
type Solid = (color: number, x: number, y: number, z: number, w: number, h: number, d: number) => void
export interface Sculptor {
  oval: Solid
  slab: Solid
  loft: (color: number, ...sections: number[][]) => void
  voxel: boolean
  child: Part
}
export type Draw = (part: Part) => void
export type Domestic = [species: string, meters: number, draw: Draw]
export interface Chart {
  mesh: Mesh
  ids: number[]
  mask: string
  n: number[]
  d: number
  u: number
  v: number
  points: number[][]
  uv: Float32Array
  x: number
  y: number
  X: number
  Y: number
  w: number
  h: number
  a: number
  b: number
  left: number
  top: number
}
export interface Atlas {
  charts: Chart[]
  size: number
  density: number
  voxel: boolean
  dimensions: number[]
}
export interface CatalogEntry {
  id: string
  name: string
  category: string
  species: string
  style: string
  surface: string
  materialId: string
  size: number[]
  bytes: number
  triangles: number
  draws: number
  unit: 'meter'
  metersPerUnit: 1
  voxelSize?: number
  license: 'CC0-1.0'
  model: string
}
export interface Variant {
  glb: Uint8Array<ArrayBuffer>
  texture: Uint8Array<ArrayBuffer>
  entry: CatalogEntry
  recipe: Recipe
}
export interface Geometry {
  render: (coat?: Repaint) => Variant
  regionMap: () => Uint8Array<ArrayBuffer>
  materialId: string
}

export interface ModelNode {
  name: string
  translation?: number[]
  children?: number[]
  mesh?: number
}
export interface ModelDocument {
  asset: { version: string; generator: string; copyright: string }
  scene: number
  scenes: { nodes: number[] }[]
  nodes: ModelNode[]
  meshes: {
    name: string
    primitives: { attributes: Record<string, number>; indices: number; material: number }[]
  }[]
  accessors: {
    bufferView: number
    type: string
    componentType: number
    count: number
    min?: number[]
    max?: number[]
  }[]
  bufferViews: { buffer: number; byteOffset: number; byteLength: number; target?: number }[]
  materials: {
    name: string
    pbrMetallicRoughness: {
      baseColorTexture: { index: number }
      metallicFactor: number
      roughnessFactor: number
    }
  }[]
  samplers: { magFilter: number; minFilter: number; wrapS: number; wrapT: number }[]
  textures: { sampler: number; source: number }[]
  extras: { recipe: Recipe; version: number }
  images?: { name: string; mimeType: string; bufferView: number; uri?: string }[]
  buffers?: { byteLength: number; uri?: string }[]
}
