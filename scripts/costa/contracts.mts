import type { Asset, Prefab } from '../../src/catalog.js'
import type { ModelEntry, Placement, Builder, Definition } from '../../sdk/shared/types.mjs'
import type { Tour, SceneProps, Placement as Object3D } from '../catalog-contract.mjs'
export type CostaDefinition = [string, string, string, Builder, (Definition[4] | string)?]
export type CostaRow = Asset & ModelEntry & { sha256: string }
export type CostaScene = {
  id: string
  name: string
  bytes: number
  sha256: string
  placementBytes: number
  prefab: string
  parts: number
  triangles: number
}
export type Library = { assets: CostaRow[]; scenes: CostaScene[]; projects: Tour[] }
export type Layout = Omit<Prefab, 'objects'> & {
  version: number
  objects: (Placement & { id: string; name: string })[]
}
export type Animated = Required<
  Pick<Object3D, 'id' | 'name' | 'kind' | 'position' | 'rotation' | 'scale' | 'glb' | 'keys'>
> &
  Object3D
export type Props = Omit<SceneProps, 'objects'> & { objects: Animated[] }
export type Document3D = {
  components: Record<string, { source: string }>
  scenes: { name: string; duration: number; layers: { props: Props }[] }[]
}
