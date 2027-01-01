// SPDX-License-Identifier: MIT
import type { Catalog } from './generate.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { AnimationMixer, Vector3, Mesh, Bone, SkinnedMesh, MeshStandardMaterial, type Object3D, type AnimationClip, type BufferGeometry } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { pilot, outfits } from './cast.mjs'

function topology(scene: Object3D) {
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  let count = 0
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return
    const {
      attributes: { position, normal, skinIndex, skinWeight },
      index,
    }: BufferGeometry = node.geometry
    assert(index && index.count % 3 === 0)
    count += index.count / 3
    for (let i = 0; i < index.count; i += 3) {
      for (const [k, v] of [a, b, c].entries()) v.fromBufferAttribute(position, index.getX(i + k))
      assert(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-19, node.name + ' has a collapsed triangle')
    }
    for (let i = 0; i < position.count; i++) {
      assert(Math.abs(a.fromBufferAttribute(normal, i).length() - 1) < 1e-4)
      if (!(node instanceof SkinnedMesh)) continue
      let sum = 0
      for (let k = 0; k < 4; k++) {
        const j = skinIndex.getComponent(i, k),
          w = skinWeight.getComponent(i, k)
        assert(j < node.skeleton.bones.length && w >= 0 && w <= 1)
        assert(w > 0 || j === 0)
        sum += w
      }
      assert(Math.abs(sum - 1) < 1e-6)
    }
  })
  return count
}
function checkMotion(scene: Object3D, clip: AnimationClip) {
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(clip).play()
  const sample = (t: number) => {
    mixer.setTime(t)
    scene.updateMatrixWorld(true)
    const result: number[] = []
    scene.traverse((o) => {
      if (o instanceof Bone || o.name.startsWith('Rotor_') || ['Signal', 'Silk'].includes(o.name))
        result.push(...o.matrixWorld.elements)
    })
    assert(result.length > 0 && result.every(Number.isFinite))
    return result
  }
  const start = sample(0)
  const moved = sample(clip.duration * 0.23)
  assert.notDeepEqual(moved, start, clip.name)
  sample(clip.duration * 0.8)
  assert.deepEqual(sample(clip.duration * 0.23), moved)
  assert.deepEqual(sample(clip.duration), start)
  action.stop()
}
test('Round-trip the eight portable scenes and exercise every motion', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'nocturne-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const generate = () =>
    execFileSync(process.execPath, [fileURLToPath(new URL('./generate.mjs', import.meta.url)), dir])
  generate()
  const catalog = (): Catalog => JSON.parse(readFileSync(join(dir, 'catalog.json'), 'utf8'))
  const { assets } = catalog()
  assert.equal(new Set(assets.map((a) => a.id)).size, 8)
  assert(assets.reduce((n, a) => n + a.bytes, 0) < 1500000)
  generate()
  assert.deepEqual(catalog().assets, assets)
  for (const asset of assets) {
    const bytes = readFileSync(join(dir, asset.file))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256)
    const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
    assert.equal(topology(scene), asset.triangles)
    assert.deepEqual(
      animations.map((c) => c.name),
      asset.clips
    )
    animations.forEach((clip) => checkMotion(scene, clip))
    if (asset.type === 'pilot') {
      const joints: string[] = []
      scene.traverse((o) => {
        if (o instanceof Bone) joints.push(o.name)
      })
      assert.equal(new Set(joints).size, 17)
      assert.equal(scene.getObjectByName('LeftHand')?.parent?.name, 'LeftForearm')
      assert.equal(scene.getObjectByName('RightFoot')?.parent?.name, 'RightShin')
      assert.deepEqual(asset.clips, ['Look', 'Stride', 'Seat', 'Float'])
      const arm = scene.getObjectByName('LeftArm')
      const mesh = scene.getObjectByName('Uniform')?.children.find((x) =>
        x instanceof SkinnedMesh && x.material instanceof MeshStandardMaterial && x.material.name === 'Jacket'
      )
      assert(arm && mesh instanceof SkinnedMesh)
      const geometry: BufferGeometry = mesh.geometry
      const { position, skinWeight } = geometry.attributes
      let blended = false,
        moved = false
      scene.updateMatrixWorld(true)
      const before = Array.from({ length: position.count }, (_, i) => mesh.getVertexPosition(i, new Vector3()))
      arm.rotation.z = 0.51
      scene.updateMatrixWorld(true)
      for (let i = 0; i < position.count; i++) {
        if (skinWeight.getY(i) > 0 && skinWeight.getY(i) < 1) blended = true
        if (mesh.getVertexPosition(i, new Vector3()).distanceTo(before[i]) > 0.05) moved = true
      }
      assert(blended && moved)
    }
  }
})
function uniformOf(scene: Object3D) {
  const mesh = scene.getObjectByName('Uniform')
  assert(mesh instanceof SkinnedMesh)
  const material: unknown = mesh.material
  assert(Array.isArray(material) && material.every((m): m is MeshStandardMaterial => m instanceof MeshStandardMaterial))
  const color = (name: string) => {
    const swatch = material.find((m) => m.name === name)
    assert(swatch)
    return swatch.color
  }
  const geometry: BufferGeometry = mesh.geometry
  return { geometry, skeleton: mesh.skeleton, color }
}
test('All pilot palettes can be applied without changing a joint or face', () => {
  for (const key of Object.keys(outfits)) {
    const normal = uniformOf(pilot(key))
    for (const uniform of Object.keys(outfits)) {
      const next = uniformOf(pilot(key, uniform))
      assert.equal(normal.geometry.attributes.position.count, next.geometry.attributes.position.count)
      assert.deepEqual(
        normal.skeleton.bones.map((b) => b.name),
        next.skeleton.bones.map((b) => b.name)
      )
      for (const [name, color] of Object.entries(outfits[uniform]))
        assert.equal('#' + next.color(name).getHexString(), color)
      assert.equal(
        normal.color('Skin').getHex(),
        next.color('Skin').getHex()
      )
    }
  }
})
