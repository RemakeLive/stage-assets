// Stage 3644e84 exposes these component APIs in the browser. Remove this
// augmentation once the pinned release includes the matching declarations.
import type { Ref } from 'vue'
import '@remakelive/stage-engine/component'
declare module '@remakelive/stage-engine/component' {
  interface LayerContext {
    sample(channel: string, property: string, index?: number, time?: number): number | string | undefined
  }
  interface StageObject {
    id: string
    name?: string
    parent?: string
    bounds?: { x: number; y: number; width: number; height: number }
  }
  interface ObjectPicker {
    objects(): readonly StageObject[]
    pick(x: number, y: number): string | readonly string[] | null
  }
  function useObjectPicker(canvas: Readonly<Ref<HTMLCanvasElement | null>>, picker: ObjectPicker): void
}
