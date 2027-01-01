import type { BufferGeometry, Quaternion } from 'three'
import type { Key, Light, Shot, Vec3 } from '../schema.mjs'

export interface Batch {
  p: number[]
  n: number[]
  color: number[]
  uv: number[]
  idx: number[]
}
export interface Asset {
  id: string
  name: string
  origin: Vec3
  batches: Map<string, Batch>
}
type Rotation = Vec3 | Quaternion
type Solid = (center: Vec3, size: Vec3, paint: string, rotation?: Rotation) => void
export interface Builder {
  shape: (geometry: BufferGeometry, ...args: Parameters<Solid>) => void
  box: Solid
  orb: Solid
  rod: (from: Vec3, to: Vec3, radius: number, paint: string, endRadius?: number, sides?: number) => void
  grid: (nx: number, ny: number, point: (u: number, v: number) => Vec3, paint: string, rotation?: Rotation, center?: Vec3) => void
  lathe: (center: Vec3, profile: [number, number][], paint: string, rotation?: Rotation) => void
  torus: (center: Vec3, radius: number, tube: number, paint: string, rotation?: Rotation) => void
}
export type Build = (kit: Builder) => void
export type Place = (id: string, name: string, position: Vec3, bytes: Buffer, triangles: number, keys?: Key[], scale?: Vec3) => void
export type Daylight = { sky: string; horizon: string; sunColor: string; sunPower: number; fill: number }
export interface SetLayout {
  id: string
  title: string
  light: Daylight
  objects: Light[]
  assets: Asset[]
  shots: Shot[]
  add: (id: string, name: string, origin: Vec3, build: Build) => void
  point: (id: string, name: string, position: Vec3, color: string, intensity: number) => void
  view: (at: number, from: Vec3, to: Vec3, fov: number) => void
}
export interface SetPath {
  start: Vec3
  end: Vec3
  path: [progress: number, x: number, y: number, z: number, bank: number, pitch: number][]
  mirror?: (put: Place, keys: Key[]) => void
}
export type Scenery = SetLayout & SetPath
export type FileEntry = {
  id: string
  name: string
  file: string
  position: Vec3
  triangles: number
  bytes: number
  sha256: string
}
