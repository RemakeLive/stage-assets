// SPDX-License-Identifier: MIT
import { pilot, outfits } from './cast.mjs'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Box3, Vector3 } from 'three'
import { aircraft, liveries } from './aircraft.mjs'
import { canopy } from './canopy.mjs'
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
const out = process.argv[2] || 'test-results/night'
await mkdir(out, { recursive: true })
const assets = []
for (const [type, make, ids] of [
  ['pilot', pilot, Object.keys(outfits)],
  ['aircraft', aircraft, Object.keys(liveries)],
  ['parachute', canopy, ['lantern', 'tide']],
]) {
  for (const id of ids) {
    const root = make(id)
    root.updateMatrixWorld(true)
    const box = new Box3().setFromObject(root, true)
    const bytes = Buffer.from(
      await new GLTFExporter().parseAsync(root, { binary: true, animations: root.animations })
    )
    const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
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
  JSON.stringify({ license: 'CC0-1.0', up: '+Y', forward: '+Z', assets }, null, 2) + '\n'
)
