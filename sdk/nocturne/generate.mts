// SPDX-License-Identifier: MIT
import { pilot, outfits } from './cast.mjs'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Box3, Vector3, type Scene } from 'three'
import { aircraft, liveries } from './aircraft.mjs'
import { canopy } from './canopy.mjs'
export interface Asset {
  id: string
  file: string
  type: 'pilot' | 'aircraft' | 'parachute'
  bytes: number
  sha256: string
  triangles: number
  size: number[]
  materials: string[]
  clips: string[]
}
export interface Catalog {
  license: 'CC0-1.0'
  up: '+Y'
  forward: '+Z'
  assets: Asset[]
}
interface GlbMetadata {
  meshes: { primitives: { indices?: number; attributes: { POSITION: number } }[] }[]
  accessors: { count: number }[]
  materials: { name: string }[]
  animations: { name: string }[]
}
// GLTFExporter uses only the binary reader when exporting these untextured meshes.
if (!globalThis.FileReader) {
  class FileReader {
    result?: ArrayBuffer
    onloadend?: () => void
    async readAsArrayBuffer(blob: Blob) {
      this.result = await blob.arrayBuffer()
      this.onloadend?.()
    }
  }
  Object.assign(globalThis, { FileReader })
}
const out = process.argv[2] || 'test-results/night'
await mkdir(out, { recursive: true })
const assets: Asset[] = []
const families: [Asset['type'], (id: string) => Scene, string[]][] = [
  ['pilot', pilot, Object.keys(outfits)],
  ['aircraft', aircraft, Object.keys(liveries)],
  ['parachute', canopy, ['lantern', 'tide']],
]
for (const [type, make, ids] of families) {
  for (const id of ids) {
    const root = make(id)
    root.updateMatrixWorld(true)
    const box = new Box3().setFromObject(root, true)
    const glb = await new GLTFExporter().parseAsync(root, { binary: true, animations: root.animations })
    if (!(glb instanceof ArrayBuffer)) throw Error('Expected a binary model')
    const bytes = Buffer.from(glb)
    const doc: GlbMetadata = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
    const file = 'nocturne-' + id + '.glb'
    const triangles = doc.meshes
      .flatMap((m) => m.primitives)
      .reduce((n, m) => n + doc.accessors[m.indices ?? m.attributes.POSITION].count / 3, 0)
    assets.push({
      id: 'nocturne-' + id,
      file,
      type,
      bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      triangles,
      size: box
        .getSize(new Vector3())
        .toArray()
        .map((x) => +x.toFixed(3)),
      materials: doc.materials.map((m) => m.name),
      clips: doc.animations.map((c) => c.name),
    })
    console.log(file, bytes.length, triangles)
    await writeFile(join(out, file), bytes)
  }
}
await writeFile(
  join(out, 'catalog.json'),
  JSON.stringify({ license: 'CC0-1.0', up: '+Y', forward: '+Z', assets } satisfies Catalog, null, 2) + '\n'
)
