// SPDX-License-Identifier: MIT
import type { ModelEntry } from '../../../sdk/shared/types.mjs'
import type { GLBDocument } from '../../../sdk/motion/types.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { sha256 } from '../../../sdk/shared/export.mjs'
import { wildlifePack } from './index.mjs'
import { wildlifeAsset } from './generate.mjs'

const definitions = wildlifePack()
const directory = process.env.WILDLIFE_DIR
const manifest: { version: number; assets: ModelEntry[] } | null = directory
  ? JSON.parse(await readFile(join(directory, 'wildlife.json'), 'utf8'))
  : null
const heights: Record<string, [number, number]> = {
  deer: [1.6, 2],
  fox: [0.5, 0.7],
  wolf: [0.9, 1.2],
  bear: [1.2, 1.6],
  squirrel: [0.24, 0.36],
  raccoon: [0.35, 0.5],
  hedgehog: [0.11, 0.2],
  elephant: [2.8, 3.4],
  giraffe: [4.8, 5.6],
  zebra: [1.85, 2.3],
  lion: [1.2, 1.6],
}
test('pair each species in the two gallery styles with unique IDs', () => {
  const ids = definitions.map((d) => d[0])
  assert.deepEqual(
    ids,
    Object.keys(heights).flatMap((id) => [id, 'voxel-' + id]),
  )
  if (manifest) {
    assert.ok(directory)
    assert.equal(manifest.version, 1)
    assert.deepEqual(
      manifest.assets.map((a) => a.id),
      ids,
    )
  }
})
for (const definition of definitions)
  test(definition[0] + ' round trips with stable metrics and pivots', async () => {
    const { entry, glb } = await wildlifeAsset(definition)
    const { id } = entry
    const voxel = id.startsWith('voxel-'),
      species = id.replace(/^voxel-/, '')
    assert.equal(entry.style, voxel ? 'Voxel / Block world' : 'Village / Low poly')
    assert.equal(entry.category, 'Animals')
    assert.equal(entry.license, 'CC0-1.0')
    assert.equal(entry.unit, 'meter')
    assert.equal(entry.metersPerUnit, 1)
    assert.equal(entry.sha256, sha256(glb))
    assert.equal(entry.bytes, glb.length)
    assert.ok(entry.bytes < 160000)
    assert.ok(entry.triangles < (voxel ? 1200 : 1800))
    assert.ok(entry.draws <= 10)
    assert.deepEqual((await wildlifeAsset(definition)).entry, entry)
    assert.equal(glb.readUInt32LE(0), 0x46546c67)
    assert.equal(glb.readUInt32LE(4), 2)
    assert.equal(glb.readUInt32LE(8), glb.length)
    const json: GLBDocument = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'))
    assert.equal(json.buffers.length, 1)
    assert.equal(json.buffers[0].uri, undefined)
    assert.equal(json.images, undefined)
    assert.equal(json.extensionsRequired, undefined)
    assert.equal(json.materials?.length, 1)
    const { scene } = await new GLTFLoader().parseAsync(
      glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength),
      '',
    )
    const bounds = new T.Box3().setFromObject(scene, true)
    const center = bounds.getCenter(new T.Vector3())
    assert.ok(Math.max(Math.abs(center.x), Math.abs(center.z), Math.abs(bounds.min.y)) < 1e-6)
    const size = bounds
      .getSize(new T.Vector3())
      .toArray()
      .map((n) => +n.toFixed(3))
    assert.deepEqual(size, entry.size)
    const [low, high] = heights[species]
    assert.ok(size[1] >= low && size[1] <= high)
    const parts = scene.children[0].children
    assert.equal(new Set(parts.map((p) => p.name)).size, entry.draws)
    const expected = ['Head', 'Body', 'ForelegLeft', 'ForelegRight', 'HindlegLeft', 'HindlegRight']
    if (species !== 'hedgehog') expected.push('Tail')
    if (species === 'elephant') expected.push('EarLeft', 'EarRight', 'Trunk')
    for (const name of expected) {
      const part = parts.find((p) => p.name === name)
      assert.ok(part && part.position.y > 0, name)
      if (name.startsWith('Hindleg') || (name.startsWith('Foreleg') && species !== 'squirrel')) {
        assert.ok(Math.abs(new T.Box3().setFromObject(part, true).min.y) < 1e-6, name)
      }
    }
    let triangles = 0
    for (const part of parts) {
      assert.equal(part.children.length, 1)
      assert.ok(part.children[0] instanceof T.Mesh)
      const geo: T.BufferGeometry = part.children[0].geometry
      assert.ok(geo.index)
      const { position, normal, color } = geo.attributes
      assert.equal(position.count, color.count)
      assert.ok(position.array.every(Number.isFinite))
      assert.ok(normal.array.every(Number.isFinite))
      if (voxel) for (const n of normal.array) assert.ok(Math.abs(n) < 1e-5 || Math.abs(n) > 0.99999)
      const tri = new T.Triangle()
      for (let i = 0; i < geo.index.count; i += 3) {
        tri.setFromAttributeAndIndices(
          position,
          geo.index.getX(i),
          geo.index.getX(i + 1),
          geo.index.getX(i + 2),
        )
        assert.ok(tri.getArea() > 1e-12, 'degenerate triangle in ' + part.name)
        triangles++
      }
    }
    assert.equal(triangles, entry.triangles)
    if (manifest) {
      assert.ok(directory)
      assert.deepEqual(
        manifest.assets.find((e) => e.id === id),
        entry,
      )
      assert.ok(glb.equals(await readFile(join(directory, entry.model))))
      const image = await readFile(join(directory, entry.preview))
      assert.equal(image.toString('ascii', 0, 4), 'RIFF')
      assert.equal(image.toString('ascii', 8, 12), 'WEBP')
    }
  })
