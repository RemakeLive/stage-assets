// SPDX-License-Identifier: MIT
import type { GLBDocument, Clip, Motion } from './types.mjs'
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { validateBytes } from 'gltf-validator'
import { AnimationMixer, Box3, LoopOnce, LoopRepeat, Texture, Vector3, Mesh, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { renderAsset, specimens } from '../../scripts/fauna-detail/index.mjs'
import { generateVariant, presets } from '../fauna/index.mjs'
import { createMotion } from './index.mjs'

const assets = new URL('../../public/assets/', import.meta.url)
const { assets: catalog }: { assets: { model: string; species: string }[] } = JSON.parse(
  await readFile(new URL('catalog.json', assets), 'utf8'),
)

// Node has no browser image decoder. Keep the encoded bytes on each texture
// while using GLTFLoader's regular scene, mesh, material and animation readers.
const loader = new GLTFLoader().register((parser) => ({
  name: 'NodeEmbeddedImages',
  async loadTexture(index) {
    const resources: { images: { bufferView: number }[]; textures: { source: number }[] } = parser.json
    const image = resources.images[resources.textures[index].source]
    return new Texture(await parser.getDependency('bufferView', image.bufferView))
  },
}))

function unpack(bytes: Uint8Array) {
  const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const end = 20 + data.readUInt32LE(12)
  const json: GLBDocument = JSON.parse(data.subarray(20, end).toString('utf8'))
  return { json, bin: data.subarray(end + 8) }
}

function checkPreservation(source: Uint8Array, result: Uint8Array, clips: Clip[]) {
  const before = unpack(source),
    after = unpack(result)
  for (const field of ['meshes', 'materials', 'samplers', 'images', 'textures', 'extras'] as const)
    assert.deepEqual(after.json[field], before.json[field], field)
  for (const field of ['accessors', 'bufferViews', 'animations'] as const) {
    const original = before.json[field] ?? []
    assert.deepEqual(after.json[field]?.slice(0, original.length), original, field)
  }
  assert.ok(before.bin.equals(after.bin.subarray(0, before.bin.length)), 'geometry and image bytes')
  assert.ok(after.json.animations)
  const appended = after.json.animations.slice(before.json.animations?.length ?? 0)
  assert.deepEqual(
    appended.map((c) => [c.name, c.extras?.loop]),
    clips.map((c) => [c.id, c.loop]),
  )
}

// Reading mesh vertices includes morph displacements and inherited transforms.
function vertices(scene: Object3D) {
  scene.updateMatrixWorld(true)
  const points: number[] = [],
    p = new Vector3()
  scene.traverse((mesh) => {
    if (!(mesh instanceof Mesh)) return
    const count = mesh.geometry.attributes.position.count
    for (let i = 0; i < count; i += Math.ceil(count / 16)) {
      mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
      points.push(p.x, p.y, p.z)
    }
  })
  assert.ok(points.length > 0 && points.every(Number.isFinite))
  return points
}

const close = (a: number[], b: number[]) =>
  a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-5)

function play({ scene, animations }: GLTF, nodes: Object3D[], motion: Motion, { id, duration, loop }: Clip) {
  const clip = animations.find((c) => c.name === id)
  assert.ok(clip && Math.abs(clip.duration - duration) < 1e-5, id)
  const mixer = new AnimationMixer(scene)
  const action = mixer.clipAction(clip).setLoop(LoopOnce, 1).play()
  action.clampWhenFinished = true
  if (
    id === 'walk' &&
    scene.getObjectByName('LegL') &&
    ['chicken', 'duck', 'pigeon'].includes(motion.data.species)
  ) {
    // Check sole height at every key and halfway between keys. Stop before
    // the final key so the following playback checks still start unpaused.
    const bounds = new Box3()
    const steps = 2 * (clip.tracks[0].times.length - 1)
    for (let i = 0; i < steps; i++) {
      mixer.setTime((clip.duration * i) / steps)
      const y = bounds.setFromObject(scene, true).min.y
      assert.ok(y >= -0.0001 && y < 0.003, 'rigid bird foot contact ' + y)
    }
  }
  if (scene.getObjectByName('FinR') && ['koi', 'carp', 'goldfish'].includes(motion.data.species)) {
    // Painted fish use rigid fins and have taller dorsal profiles.
    const bounds = new Box3()
    for (let i = 0; i < duration * 60; i++) {
      mixer.setTime(i / 60)
      assert.ok(bounds.setFromObject(scene, true).max.y < 0, id + ' dorsal fin above water')
    }
  }
  function frame(phase: number) {
    mixer.setTime(phase * action.getClip().duration)
    for (const { node, path, value } of motion.sample(id, phase * duration)) {
      const object = nodes[node]
      const actual =
        path === 'weights'
          ? object instanceof Mesh
            ? object.morphTargetInfluences
            : undefined
          : object[
              ({ rotation: 'quaternion', translation: 'position', scale: 'scale' } as const)[path]
            ].toArray()
      assert.ok(actual)
      // Opposite quaternion signs describe the same orientation.
      assert.ok(
        close(actual, value) ||
          (path === 'rotation' &&
            close(
              actual,
              value.map((x) => -x),
            )),
        id + ' at ' + phase + ' · ' + object.name + ' ' + path,
      )
    }
    return vertices(scene)
  }
  const start = frame(0),
    early = frame(0.19),
    late = frame(0.67)
  assert.ok(!close(start, early) || !close(start, late), id + ' must move geometry')
  assert.ok(close(early, frame(0.19)), id + ' reverse seek')
  const end = frame(1)
  // Check the actual final key, before a repeating player wraps to zero.
  if (loop) {
    assert.ok(close(start, end), id + ' loop seam')
    action.reset().setLoop(LoopRepeat, Infinity).play()
    assert.ok(close(early, frame(1.19)), id + ' repeat')
    assert.ok(close(late, frame(-0.33)), id + ' reverse wrap')
  } else {
    mixer.update(0.2)
    assert.ok(close(end, vertices(scene)), id + ' held final pose')
  }
  mixer.stopAllAction()
}

async function check(bytes: Uint8Array, species: string) {
  const motion = createMotion(Uint8Array.from(bytes), species)
  assert.ok(motion.rig.ready, species + ' missing ' + motion.rig.missing.join(', '))
  const glb = motion.exportGLB()
  checkPreservation(bytes, glb, motion.clips)
  const { issues } = await validateBytes(glb, { maxIssues: 10000 })
  assert.equal(
    issues.numWarnings + issues.numErrors,
    0,
    JSON.stringify(issues.messages.filter((m) => m.severity < 2).slice(0, 4)),
  )
  const loaded = await loader.parseAsync(Uint8Array.from(glb).buffer, '')
  const nodes: Object3D[] = await loaded.parser.getDependencies('node')
  assert.ok(motion.clips.length)
  for (const clip of motion.clips) play(loaded, nodes, motion, clip)
}

for (const { model, species } of catalog.filter((row) => row.species))
  test('GLB playback · ' + model, async () => check(await readFile(new URL(model, assets)), species))

for (const specimen of specimens)
  for (const lod of ['hero', 'compact'] as const)
    test('GLB playback · detailed ' + specimen.key + ' ' + lod, async () => {
      const { glb } = await renderAsset(specimen, lod)
      await check(glb, specimen.species)
    })

// Exercise the complete painted fauna registry, including fish with rigid
// tails and fins in place of the original catalog's morph targets.
for (const preset of presets)
  for (const style of ['lowpoly', 'voxel'] as const)
    test('GLB playback · Pet Studio ' + preset.species + ' ' + preset.pattern + ' ' + style, async () => {
      const { glb } = generateVariant({ ...preset, style })
      await check(glb, preset.species)
    })
