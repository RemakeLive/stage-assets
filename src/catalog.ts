// Coordinates are world-space metres unless a catalog entry supplies a different unit.
export type XYZ = [number, number, number]
export type Shot = [name: string, seconds: number, eye: XYZ, end: XYZ, target: XYZ, fov: number, focus?: XYZ]
export type CameraView = [label: string, eye: XYZ, target: XYZ, fov: number]
export type View = CameraView | [preset: string]
export type Action = [node: string, property: 'position' | 'rotation', axis: 'x' | 'y' | 'z', closed: number, open: number]

export interface Placement {
  name: string
  asset: string
  position: XYZ
  rotation: XYZ
  scale: XYZ
}
export interface Prefab {
  name: string
  assets: Record<string, string>
  objects: Placement[]
}
export interface Project {
  id: string
  file: string
  duration: number
  bytes: number
}
export interface Structure {
  id: string
  name: string
  prefab: string
  parts: number
  bytes: number
  triangles: number
}
export interface Model {
  model: string
  size: XYZ
  bytes: number
  triangles: number
}
export interface Item {
  id: string
  name: string
  category: string
  style: string
  bytes: number
  triangles: number
  prefab?: string
  model?: string
  size?: XYZ
  placement?: XYZ
  unit?: string
  composition?: string
  modular?: string
  blocks?: number
  species?: string
  animation?: string
  compact?: Model & {recipe?: {lod?: string}}
  direction?: XYZ
  closeup?: { target: XYZ; direction: XYZ; distance: number }
  lod?: { source: string; level: string; position: XYZ }
  recipe?: { lod?: string }
}
export interface Asset extends Item, Model {
  model: string
  size: XYZ
  preview: string
}
export interface Catalog {
  assets: Asset[]
  scenes?: Structure[]
  projects?: Project[]
}

export function required<T>(value: T | null | undefined, label: string): T {
  if (value == null) throw Error('Missing ' + label)
  return value
}
