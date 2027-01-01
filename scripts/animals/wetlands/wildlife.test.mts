// SPDX-License-Identifier: MIT
import type { GLBDocument } from '../../../sdk/motion/types.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { Mesh, type BufferGeometry, Box3, Group, Triangle, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { wildlife, species, styles } from './wildlife.mjs'
import { sculpt } from './shapes.mjs'

const ids = new Set<string>()
for (const spec of species) {
  const [key, size, , axis = 'z'] = spec
  const insect = axis === 'x'
  const bird = !insect && !['frog', 'turtle'].includes(key)
  for (const style of Object.keys(styles))
    test(key + ' ' + style, async () => {
      assert.ok(style === 'lowpoly' || style === 'voxel')
      const { entry, glb } = await wildlife(spec, style)
      assert.ok(!ids.has(entry.id))
      ids.add(entry.id)
      assert.deepEqual((await wildlife(spec, style)).glb, glb)
      assert.equal(glb.length, entry.bytes)
      assert.ok(entry.bytes <= 125000)
      assert.equal(entry.sha256, createHash('sha256').update(glb).digest('hex'))
      assert.equal(entry.license, 'CC0-1.0')
      assert.equal(entry.unit, 'meter')
      const json: GLBDocument = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'))
      assert.equal(json.materials?.length, 1)
      assert.equal(json.images, undefined)
      assert.equal(json.buffers[0].uri, undefined)
      const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(glb).buffer, '')
      const bounds = new Box3().setFromObject(scene, true)
      const center = bounds.getCenter(new Vector3())
      assert.ok(Math.abs(bounds.min.y) + Math.abs(center.x) + Math.abs(center.z) < 1e-6)
      const dims = bounds.getSize(new Vector3())
      assert.deepEqual(
        dims.toArray().map((n) => +n.toFixed(3)),
        entry.size,
      )
      assert.ok(Math.abs(dims[axis] - size) < 1e-6)
      const part = (name: string) => {
        const item = scene.getObjectByName(name)
        assert.ok(item, name)
        return item
      }
      assert.equal(part('Body').parent?.position.length(), 0)
      assert.equal(part('Head').parent?.name, bird ? 'Neck' : 'Body')
      if (key !== 'frog') assert.equal(part('Tail').parent?.name, 'Body')
      let triangles = 0,
        draws = 0
      const tri = new Triangle()
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return
        draws++
        const {
          index,
          attributes: { position, normal, color },
        }: BufferGeometry = o.geometry
        assert.ok(index)
        assert.ok(color.normalized)
        assert.ok(position.array.every(Number.isFinite))
        if (style === 'voxel') assert.ok(normal.array.every((v) => v === 0 || Math.abs(v) === 1))
        for (let i = 0; i < index.count; i += 3) {
          tri.setFromAttributeAndIndices(position, index.getX(i), index.getX(i + 1), index.getX(i + 2))
          assert.ok(tri.getArea() > 1e-12, o.name)
          triangles++
        }
      })
      assert.equal(triangles, entry.triangles)
      assert.equal(draws, entry.draws)
      assert.ok(triangles <= 1600 && draws <= 13)
      const wings = insect ? ['Wing_Front', 'Wing_Hind'] : bird ? ['Wing'] : []
      const legs = bird
        ? ['Leg']
        : insect
          ? ['Leg_Front', 'Leg_Middle', 'Leg_Hind']
          : ['Leg_Front', 'Leg_Hind']
      for (const prefix of [...wings, ...legs]) {
        const left = part(prefix + '_L'),
          right = part(prefix + '_R')
        assert.ok(left.position.x > 0 && right.position.x < 0)
        assert.equal(left.parent?.name, 'Body')
        const before = left.getWorldPosition(new Vector3())
        assert.ok(left.children[0] instanceof Mesh)
        const vertex = left.children[0].geometry.attributes.position
        const initial = left.localToWorld(new Vector3().fromBufferAttribute(vertex, 0))
        const ankle = prefix.startsWith('Leg') && !insect ? part(prefix.replace('Leg', 'Foot') + '_L') : null
        const rest = ankle?.getWorldPosition(new Vector3())
        left.rotation.x = 0.24
        assert.ok(before.distanceTo(left.getWorldPosition(new Vector3())) < 1e-8)
        assert.ok(initial.distanceTo(left.localToWorld(new Vector3().fromBufferAttribute(vertex, 0))) > 1e-7)
        if (rest) assert.ok(ankle && ankle.getWorldPosition(new Vector3()).distanceTo(rest) > 1e-6)
        left.rotation.x = 0
      }
    })
}

// Voxel volumes are axis-aligned cuboids. Verify all steps touch at rest
// and stay together when each rigid part is moved on its own.
test('connected voxel volumes and rigid parts', () => {
  function check(boxes: Box3[], label: string) {
    const reached = [boxes[0]],
      pending = new Set(boxes.slice(1))
    for (const box of reached) {
      for (const next of pending) {
        if (box.intersectsBox(next)) {
          pending.delete(next)
          reached.push(next)
        }
      }
    }
    assert.equal(pending.size, 0, label)
  }
  for (const [id, dim, draw, axis = 'z'] of species) {
    const root = new Group()
    draw(sculpt(root, true, axis, dim), id)
    root.updateMatrixWorld()
    const all = []
    for (const part of root.children) {
      const boxes = part.children.map((o) => new Box3().setFromObject(o, true).expandByScalar(0.00001))
      check(boxes, id + ' ' + part.name)
      all.push(...boxes)
    }
    check(all, id)
  }
})
