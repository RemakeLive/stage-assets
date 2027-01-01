import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import type { Catalog } from '../catalog-contract.mjs'
import { AnimationMixer, Mesh, Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { sha256 } from '../../sdk/shared/export.mjs'
import { species, assets, encode } from './generate.mjs'

// Run the motion checks with the existing CI animal suite.
import '../../sdk/motion/motion.test.mjs'
import '../../sdk/motion/glb.test.mjs'
import '../../sdk/motion/playback.test.mjs'
import '../../sdk/motion/wetlands.test.mjs'
import '../../sdk/motion/quadrupeds/contact.test.mjs'
import '../../sdk/motion/quadrupeds/bake.test.mjs'
import '../../sdk/motion/quadrupeds/stage.test.mjs'

test('each animal ships in two deterministic, grounded, standalone styles', async () => {
  const catalog: Catalog = JSON.parse(await readFile(new URL('catalog.json', assets), 'utf8'))
  const rows = catalog.assets.filter((a) => a.id.startsWith('animal-'))
  assert.equal(rows.length, species.length * 2)
  const manager = new GLTFLoader()
  const files = new Set<string>(),
    thumbs = new Set<string>()
  for (const animal of species)
    for (const voxel of [false, true]) {
      const { entry, glb } = await encode(animal, voxel)
      const id = entry.id
      assert.deepEqual(
        entry,
        rows.find((a) => a.id === id),
        id,
      )
      assert.equal(entry.sha256, sha256(await readFile(new URL(entry.model, assets))))
      const preview = await readFile(new URL(entry.preview, assets))
      assert.ok(preview.length > 1500 && preview.length < 150000, id)
      thumbs.add(sha256(preview))
      files.add(entry.sha256)
      assert.ok(entry.bytes < 1048576 && entry.draws <= 64 && entry.triangles <= 10000, id)
      const loaded = await manager.parseAsync(
        glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length),
        '',
      )
      const box = new Box3().setFromObject(loaded.scene, true)
      assert.ok(
        Math.abs(box.min.y) < 1e-5 && Math.hypot(box.min.x + box.max.x, box.min.z + box.max.z) < 1e-5,
        id,
      )
      assert.ok(
        box
          .getSize(new Vector3())
          .toArray()
          .every((n, i) => Math.abs(n - entry.size[i]) < 0.00051),
        id,
      )
      assert.ok(
        entry.size.every((n) => n > 0 && n < 10),
        id,
      )
      let tris = 0
      loaded.scene.traverse((m) => {
        if (!(m instanceof Mesh)) return
        const g = m.geometry
        tris += (g.index ?? g.attributes.position).count / 3
        for (const a of [g.attributes.position, g.attributes.normal])
          assert.ok(a.array.every(Number.isFinite), id)
      })
      assert.equal(tris, entry.triangles)
      if (entry.animation) {
        const mixer = new AnimationMixer(loaded.scene)
        const clip = loaded.animations[0]
        assert.equal(clip.name, 'Swim')
        mixer.clipAction(clip).play()
        const mesh = loaded.scene.getObjectByName('Swimmer')
        assert.ok(mesh instanceof Mesh)
        const pose = (t: number) => {
          mixer.setTime(t)
          assert.ok(mesh.morphTargetInfluences)
          return mesh.morphTargetInfluences.map((x) => +x.toFixed(5))
        }
        const start = pose(0),
          bend = pose(0.25)
        assert.notDeepEqual(start, bend)
        assert.deepEqual(start, pose(1))
        assert.deepEqual(bend, pose(0.25))
      }
    }
  assert.equal(files.size, rows.length)
  assert.equal(thumbs.size, rows.length)
})
