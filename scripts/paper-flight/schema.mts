// Data shared by the printable fold, the three sets and the offline authoring UI.
export type Vec3 = [number, number, number]
export type Key = { at: number; position: Vec3; rotation: Vec3; scale: Vec3 }
export type Shot = { at: number; from: Vec3; to: Vec3; fov: number; cut?: boolean }
export interface Adapter {
  source: string
  url: string
  license: string
}
interface Placement {
  id: string
  name: string
  position: Vec3
  rotation: Vec3
  scale: Vec3
}
export interface Model extends Placement {
  kind: 'model'
  glb: string
  keys?: Key[]
  animation?: { enabled: boolean; clip: number; rate: number; phaseMs: number; loop: boolean }
}
export interface Light extends Placement {
  kind: 'light'
  color: string
  intensity: number
}
export type Part = Pick<Model, 'id' | 'name' | 'glb'>
export interface Props<ObjectType = Model | Light> {
  actors: never[]
  objects: ObjectType[]
  shots: Shot[]
  lighting: { exposure: number; fill: number }
  atmosphere: {
    floor: boolean
    sky: string
    horizon: string
    fogColor: string
    fogNear: number
    fogFar: number
    sunPower: number
    sunColor: string
  }
  background?: string
}
export interface Project<ObjectType = Model | Light> {
  version: 1
  name: string
  width: number
  height: number
  background: string
  components: { Characters: { source: string } }
  credits: { characters: Pick<Adapter, 'url' | 'license'> }
  scenes: [{
    id: string
    duration: number
    start: 'load'
    loop: boolean
    layers: [{
      id: string
      name: string
      component: 'Characters'
      props: Props<ObjectType>
      markers?: Record<string, number>
    }]
    audio?: { id: string; src: string; volume: number; loop: boolean }[]
  }]
}
