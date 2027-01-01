// SPDX-License-Identifier: MIT
import type { BakedTrack, Clip } from './types.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { nodeTRS, readDocument, writeAnimations } from './glb.mjs'

const asset = (id: string) =>
  readFileSync(new URL('../../public/assets/animal-' + id + '.glb', import.meta.url))
const dog = asset('dog')
const joint = readDocument(dog).nodes.findIndex((n) => n.name === 'ForeR')
const move: BakedTrack = {
  node: joint,
  path: 'rotation',
  times: [0, 1],
  values: [0, 0, 0, 1, 0.6, 0, 0, 0.8],
}
const clip: Clip = { id: 'flex', duration: 1, loop: false, tracks: [move] }

test('GLB writer handles sliced buffers, aligned output, shared times and untouched siblings', () => {
  const slice = Buffer.concat([Buffer.alloc(3), dog, Buffer.alloc(2)]).subarray(3, -2)
  const scale: BakedTrack = { node: joint, path: 'scale', times: [0, 1], values: [1, 1, 1, 1.1, 1, 1] }
  const tracks = [move, scale]
  const result = writeAnimations(slice, [{ ...clip, tracks }])
  assert.deepEqual(slice, dog)
  assert.deepEqual(result, writeAnimations(dog, [{ ...clip, tracks }]))
  const before = readDocument(dog),
    after = readDocument(result)
  assert.ok(after.animations)
  const [animation] = after.animations
  assert.equal(animation.samplers[0].input, animation.samplers[1].input)
  assert.deepEqual(animation.extras, { loop: false })
  assert.ok(after.bufferViews.every((v) => (v.byteOffset ?? 0) % 4 === 0))
  assert.ok(before.nodes[joint].matrix)
  assert.equal(after.nodes[joint].matrix, undefined)
  for (const [i, node] of before.nodes.entries()) {
    if (i === joint) assert.deepEqual(nodeTRS(node), nodeTRS(after.nodes[i]))
    else assert.deepEqual(node, after.nodes[i])
  }
})

test('existing morph animation stays intact and names are case-sensitive', () => {
  const koi = asset('koi')
  const source = readDocument(koi)
  const node = source.nodes.findIndex((n) => n.name === 'Swimmer')
  const tracks: BakedTrack[] = [{ node, path: 'weights', times: [0, 0.5, 1], values: [0, 1, 0, -1, 0, 1] }]
  const swim = { ...clip, id: 'swim', loop: true, tracks }
  const result = writeAnimations(koi, [swim])
  const doc = readDocument(result)
  assert.ok(doc.animations && source.animations)
  assert.deepEqual(doc.animations[0], source.animations[0])
  assert.deepEqual(
    doc.animations.map((a) => a.name),
    ['Swim', 'swim'],
  )
  const output = doc.accessors[doc.animations[1].samplers[0].output]
  assert.equal(output.type, 'SCALAR')
  assert.equal(output.count, 6)
  assert.throws(() => writeAnimations(result, [swim]), /duplicate clip/)
})

test('decomposes reflected rotation and rejects lossy or malformed bind transforms', () => {
  const m = new Matrix4().compose(new Vector3(1, 2, 3), new Quaternion(0, 0.6, 0, 0.8), new Vector3(-2, 3, 4))
  const trs = nodeTRS({ matrix: m.toArray() })
  assert.deepEqual(trs.translation, [1, 2, 3])
  assert.ok(trs.rotation.every((v, i) => Math.abs(v - [0, 0.6, 0, 0.8][i]) < 1e-10))
  assert.ok(trs.scale.every((v, i) => Math.abs(v - [-2, 3, 4][i]) < 1e-10))
  assert.throws(() => nodeTRS({ matrix: m.toArray(), translation: [0, 0, 0] }), /matrix with TRS/)
  m.elements[4] = 0.3
  assert.throws(() => nodeTRS({ matrix: m.toArray() }), /not decomposable/)
  assert.throws(() => nodeTRS({ translation: [Infinity, 0, 0] }), /non-finite/)
  assert.throws(() => nodeTRS({ rotation: [0, 0, 0, 0] }), /unit quaternion/)
})

test('rejects malformed containers, broken channels and non-portable keyframes', () => {
  for (const offset of [0, 4, 8, 12, 16, 20 + dog.readUInt32LE(12), 24 + dog.readUInt32LE(12)]) {
    const broken = Buffer.from(dog)
    broken.writeUInt32LE(0xffffffff, offset)
    assert.throws(() => readDocument(broken), /Motion GLB/)
  }
  assert.throws(() => writeAnimations(dog, Array<Clip>(33).fill(clip)), /1–32/)
  for (const changes of [
    { id: '' },
    { id: 'Bad Name' },
    { id: 'a'.repeat(65) },
    { duration: NaN },
    { duration: 121 },
    { loop: 'true' },
    { tracks: [] },
    { tracks: Array<BakedTrack>(257).fill(move) },
    { tracks: [move, move] },
  ]) {
    const invalid = structuredClone(clip)
    Object.assign(invalid, changes)
    assert.throws(() => writeAnimations(dog, [invalid]), /Motion GLB/)
  }
  for (const changes of [
    { node: -1 },
    { node: 1.2 },
    { path: 'weights' },
    { path: 'color' },
    { times: [0, 0.999999999, 1] },
    { times: [0, '1'] },
    { times: [0, 2] },
    { times: Array<number>(4097).fill(0) },
    { values: [1] },
    { values: Array<number>(8).fill(0) },
    { path: 'translation', values: [0, 0, 0, 0, 0, Number.MAX_VALUE] },
  ]) {
    const invalid = structuredClone(move)
    Object.assign(invalid, changes)
    const tracks = [invalid]
    assert.throws(() => writeAnimations(dog, [{ ...clip, tracks }]), /Motion GLB/)
  }
  // A malformed time array can stringify identically to a previously cached input.
  const tracks = [move, { ...move, node: 0 }]
  Object.assign(tracks[1], { times: [0, '1'] })
  assert.throws(() => writeAnimations(dog, [{ ...clip, tracks }]), /times must increase/)
})
