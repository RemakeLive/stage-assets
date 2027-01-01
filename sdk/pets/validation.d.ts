// SPDX-License-Identifier: MIT
// Optional glTF Transform inspection surface used by validate.mts.
declare module '@gltf-transform/core' {
  interface Texture {
    getSize(): [number, number] | null
    getImage(): Uint8Array | null
  }
  interface Material {
    getName(): string
    getBaseColorTexture(): Texture | null
  }
  interface Accessor {
    getCount(): number
    getArray(): ArrayLike<number> | null
  }
  interface Primitive {
    getMaterial(): Material | null
    getAttribute(name: string): Accessor | null
    getIndices(): Accessor | null
  }
  interface Scene {
    getName(): string
  }
  interface Root {
    getExtras(): Record<string, unknown>
    listMaterials(): Material[]
    listMeshes(): { listPrimitives(): Primitive[] }[]
    listScenes(): Scene[]
  }
  export class NodeIO {
    readBinary(bytes: Uint8Array): Promise<{ getRoot(): Root }>
  }
  export function getBounds(scene: Scene): { min: number[]; max: number[] }
}
