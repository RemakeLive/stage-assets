// SPDX-License-Identifier: MIT
import type { Action } from './types.mjs'
import type { Object3D } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Vector3, Quaternion } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import validator from 'gltf-validator'
import { createRig, actions } from './index.mjs'
import { createMotion } from '../index.mjs'
import { parseGLB, readRows } from './glb.mjs'

const inputs = new URL('../../../public/assets/', import.meta.url)
const featured = ['cat', 'dog', 'horse', 'deer']
const models = [
  ...featured,
  ...featured.map((name) => 'voxel-' + name),
  'bear',
  'cow',
  'donkey',
  'fox',
  'goat',
]
for (const species of models) {
  const file = 'animal-' + species + '.glb'
  test(species + ' • native animation, key boundaries and stance interpolation', async (t) => {
    const source = await readFile(new URL(file, inputs))
    const rig = createRig(source, { species })
    const make = () => createMotion(source, species.replace(/^voxel-/, ''), { articulate: true })
    const motion = make()
    const bytes = motion.exportGLB()
    const { issues } = await validator.validateBytes(bytes)
    assert.equal(issues.numErrors + issues.numWarnings, 0, JSON.stringify(issues))
    if (featured.includes(species)) assert.deepEqual(make().exportGLB(), bytes, 'byte-exact rebuild')
    const data = parseGLB(bytes)
    assert.deepEqual(
      motion.clips.map(({ id, duration, distance, angle }) => ({ id, duration, distance, angle })),
      actions.map((id) => {
        const { duration, distance, angle } = rig.clip(id)
        return { id, duration, distance, angle }
      }),
    )
    assert.ok(data.json.animations)
    for (const [i, animation] of data.json.animations.entries()) {
      const times = readRows(data, animation.samplers[0].input).flat()
      for (const event of rig.events(actions[i])) assert.ok(times.includes(Math.fround(event)))
      for (const track of animation.samplers) {
        const values = readRows(data, track.output)
        assert.deepEqual(values.at(-1), values[0], 'last key must equal first')
      }
    }
    const { scene, animations, parser } = await new GLTFLoader().parseAsync(bytes.buffer, '')
    assert.deepEqual(
      animations.map((c) => c.name),
      actions,
    )
    const nodes: Object3D[] = []
    scene.traverse((o) => {
      const i = parser.associations.get(o)?.nodes
      if (i !== undefined) nodes[i] = o
    })
    const mixer = new AnimationMixer(scene)
    let maxError = 0
    for (const [i, animation] of animations.entries()) {
      const action = actions[i],
        clip = rig.clip(action)
      const playback = mixer.clipAction(animation).play()
      // Seek the native player backward, including between keys.
      for (let j = 120; j >= 0; j--) {
        const f = j / 120
        mixer.setTime(f * animation.duration)
        scene.position.z = clip.distance * f
        scene.rotation.y = clip.angle * f
        scene.updateMatrixWorld(true)
        const { contacts } = rig.sample(action, f * clip.duration, { travel: true })
        for (const leg of rig.legs) {
          const { planted, point } = contacts[leg.name]
          if (!planted) continue
          const foot = nodes[leg.foot]
          const marker = foot.localToWorld(new Vector3(0, -leg.sole, 0))
          maxError = Math.max(maxError, marker.distanceTo(new Vector3(...point)))
          const orientation = foot.getWorldQuaternion(new Quaternion())
          assert.ok(Math.hypot(orientation.x, orientation.z) < 1e-5, 'planted foot tilts')
        }
      }
      playback.stop()
    }
    t.diagnostic('Max. native planted sole marker error ' + (maxError * 1000).toFixed(5) + ' mm')
    assert.ok(maxError < 0.0001, 'native stance interpolation exceeded 0.1 mm')
  })
}

test('reject unusable rig, timing and bake settings', async () => {
  const source = await readFile(new URL('animal-dog.glb', inputs))
  const rig = createRig(source)
  assert.throws(() => createRig(source, { turnAngle: 4 }))
  assert.throws(() => createRig(source.subarray(0, 100)))
  assert.throws(() => createRig(createMotion(source, 'dog').exportGLB()))
  assert.throws(() => rig.sample('walk', NaN))
  const malformed: { action: Action; articulate: boolean } = { action: 'walk', articulate: false }
  Object.assign(malformed, { action: 'jump', articulate: 0 })
  assert.throws(() => rig.sample(malformed.action, 0))
  assert.throws(() => createMotion(source, 'dog', { articulate: malformed.articulate }))
  assert.throws(() => createMotion(source, 'duck', { articulate: true }))
})
