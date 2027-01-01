// Narrow contract for the two functions supplied by the Stage checkout through
// the `rig-runtime` alias in build.mts. They share one renderer and camera.
declare module 'rig-runtime' {
  interface World {
    resize(width: number, height: number, pixelRatio: number): void
  }
  export function createWorld(canvas: HTMLCanvasElement, background: string): World
  export function createShow(
    canvas: HTMLCanvasElement, props: import('../schema.mjs').Props, world: World,
  ): Promise<{ draw(timeMs: number): void }>
}
