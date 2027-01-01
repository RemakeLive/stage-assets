// SPDX-License-Identifier: MIT
import { validateBytes, version } from 'gltf-validator'
import { NodeIO, getBounds } from '@gltf-transform/core'
import assert from 'node:assert/strict'
import { generateVariant, presets, sha256 } from '../fauna/index.mjs'

const io = new NodeIO()
let count = 0,
  maxBytes = 0,
  maxTriangles = 0
console.log('Khronos glTF Validator', version(), '+ independent glTF Transform import')
for (const p of presets)
  for (const style of ['lowpoly', 'voxel'] as const)
    for (const resolution of [256, 512, 1024] as const) {
      const { glb, entry, recipe, texture } = generateVariant({ ...p, style, resolution })
      const { issues } = await validateBytes(glb, { uri: entry.model })
      assert.deepEqual(issues.messages, [], JSON.stringify({ entry, issues }))
      assert.ok(glb.length < 240000)
      const root = (await io.readBinary(glb)).getRoot()
      assert.deepEqual(root.getExtras(), { recipe, version: 1 })
      assert.equal(root.listMaterials().length, 1)
      const [material] = root.listMaterials()
      assert.equal(material.getName(), entry.materialId)
      const image = material.getBaseColorTexture()
      assert.ok(image)
      assert.deepEqual(image.getSize(), [resolution, resolution])
      const pixels = image.getImage()
      assert.ok(pixels)
      assert.ok(Buffer.from(pixels).equals(texture))
      const { min, max } = getBounds(root.listScenes()[0])
      assert.ok(Math.abs(min[1]) < 1e-5)
      for (let i = 0; i < 3; i++) assert.ok(Math.abs(max[i] - min[i] - entry.size[i]) < 0.00006)
      assert.equal(root.listMeshes().length, entry.draws)
      let triangles = 0
      for (const mesh of root.listMeshes())
        for (const part of mesh.listPrimitives()) {
          assert.equal(part.getMaterial(), material)
          const uv = part.getAttribute('TEXCOORD_0')
          const positions = part.getAttribute('POSITION'),
            indices = part.getIndices()
          assert.ok(uv && positions && indices)
          assert.equal(uv.getCount(), positions.getCount())
          const coords = uv.getArray()
          assert.ok(coords)
          assert.ok(Array.from(coords).every((v) => v > 0 && v < 1))
          triangles += indices.getCount() / 3
        }
      assert.equal(triangles, entry.triangles)
      count++
      maxBytes = Math.max(maxBytes, glb.length)
      maxTriangles = Math.max(maxTriangles, entry.triangles)
      console.log(entry.id, resolution, glb.length, entry.triangles, await sha256(glb))
    }
console.log({ count, maxBytes, maxTriangles, messages: 0 })
