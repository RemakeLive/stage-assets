// SPDX-License-Identifier: MIT
import type { GLBDocument } from '../../../sdk/motion/types.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { domesticPack, generateDomestic } from './generate.mjs'

const pack = domesticPack()
const species = ['cat', 'dog', 'cow', 'horse', 'sheep', 'pig', 'goat', 'donkey', 'rabbit', 'chicken']
test('both styles cover the domestic set once', () => {
  assert.equal(pack.length, 20)
  assert.equal(new Set(pack.map((a) => a.id)).size, 20)
  for (const name of species) {
    const pair = pack.filter((a) => a.species === name)
    assert.deepEqual(
      pair.map((a) => a.style),
      ['Village / Low poly', 'Voxel / Block world'],
    )
  }
})

for (const definition of pack)
  test(definition.id, async () => {
    const { glb, entry } = await generateDomestic(definition)
    const again = await generateDomestic(definition)
    assert.deepEqual(glb, again.glb)
    assert.equal(entry.license, 'CC0-1.0')
    assert.equal(entry.unit, 'meter')
    assert.equal(entry.metersPerUnit, 1)
    assert.ok(entry.bytes <= 130000)
    assert.ok(entry.triangles <= 2000)
    assert.ok(entry.draws <= 9)

    assert.equal(glb.toString('ascii', 0, 4), 'glTF')
    assert.equal(glb.readUInt32LE(4), 2)
    assert.equal(glb.readUInt32LE(8), glb.length)
    const json: GLBDocument = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'))
    assert.equal(json.buffers.length, 1)
    assert.equal(json.buffers[0].uri, undefined)
    assert.equal(json.images, undefined)
    assert.equal(json.materials?.length, 1)
    assert.equal(json.extensionsRequired, undefined)
    const { scene } = await new GLTFLoader().parseAsync(
      glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length),
      '',
    )
    const root = scene.children[0]
    assert.equal(root.name, entry.id)
    assert.ok(root.position.length() < 1e-6)
    const bounds = new Box3().setFromObject(root, true)
    const center = bounds.getCenter(new Vector3())
    assert.ok(Math.max(Math.abs(center.x), Math.abs(bounds.min.y), Math.abs(center.z)) < 1e-6)
    assert.deepEqual(
      bounds
        .getSize(new Vector3())
        .toArray()
        .map((n) => +n.toFixed(3)),
      entry.size,
    )
    const legs = entry.species === 'chicken' ? ['LegL', 'LegR'] : ['ForeL', 'ForeR', 'HindL', 'HindR']
    for (const name of ['Body', 'Head', 'Tail', ...legs]) assert.ok(root.getObjectByName(name), name)
    for (const name of legs) {
      const leg = root.getObjectByName(name)
      assert.ok(leg, name)
      assert.ok(Math.abs(new Box3().setFromObject(leg, true).min.y) < 1e-6, name)
      assert.ok(leg.position.y > entry.size[1] * 0.15)
    }
    if (entry.species === 'chicken')
      for (const name of ['WingL', 'WingR']) assert.ok(root.getObjectByName(name))
    const names = new Set<string>()
    let triangles = 0
    const p = new Vector3(),
      a = new Vector3(),
      b = new Vector3(),
      c = new Vector3()
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return
      assert.ok(o.name && !names.has(o.name))
      names.add(o.name)
      const {
        index,
        attributes: { position, normal, color },
      } = o.geometry
      assert.ok(index)
      assert.ok(color.normalized && o.material.vertexColors)
      assert.equal(position.count, color.count)
      assert.equal(position.count, normal.count)
      triangles += index.count / 3
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
        assert.ok(p.toArray().every(Number.isFinite))
        if (entry.voxelSize) {
          p.sub(bounds.min).divideScalar(entry.voxelSize)
          assert.ok(p.toArray().every((n) => Math.abs(n - Math.round(n)) < 1e-4))
          assert.equal(normal.getX(i) ** 2 + normal.getY(i) ** 2 + normal.getZ(i) ** 2, 1)
          assert.equal(Math.abs(normal.getX(i)) + Math.abs(normal.getY(i)) + Math.abs(normal.getZ(i)), 1)
        }
      }
      for (let i = 0; i < index.count; i += 3) {
        a.fromBufferAttribute(position, index.getX(i))
        b.fromBufferAttribute(position, index.getX(i + 1))
        c.fromBufferAttribute(position, index.getX(i + 2))
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-16)
      }
    })
    assert.equal(triangles, entry.triangles)
    assert.equal(names.size, entry.draws)
  })
