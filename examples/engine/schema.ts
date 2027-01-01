// Catalog extensions consumed by the current Stage editor, beyond SDK 0.1.1.
import type { StageDocument, Motion, Layer, ComponentSource, Scene } from '@remakelive/stage-engine'
type Control = { label: string; group: string; object?: string } & (
  | { type: 'number'; default: number; min: number; max: number; step: number; unit?: string }
  | { type: 'color'; default: string }
)
type AssemblyMotion = Motion & {
  channel: string
  name: string
  elements?: number
  members?: string[]
  marker?: string
}
type AssemblyLayer = Omit<Layer, 'motions'> & {
  layouts: Record<string, { y: number; height: number }>
  markers: Record<string, number | { after: string; offset: number }>
  motions: AssemblyMotion[]
}
export type AssemblyDocument = Omit<StageDocument, 'components' | 'scenes'> & {
  components: Record<string, ComponentSource & { controls: Record<string, Control> }>
  scenes: (Omit<Scene, 'layers'> & { layers: AssemblyLayer[] })[]
}
