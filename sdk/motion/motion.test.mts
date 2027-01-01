// SPDX-License-Identifier: MIT
import type { NamedTrack, MotionProfile, Clip, MotionData, SampleOptions } from './types.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bindMotion, createMotion, createSampler, listMotions, resolveRig } from './index.mjs'

const dir = new URL('../../public/assets/', import.meta.url)
const { assets }: { assets: { model: string; species: string; id: string }[] } = JSON.parse(
  readFileSync(new URL('catalog.json', dir), 'utf8'),
)
const animals = assets.filter((row) => row.species)
const dog = readFileSync(new URL('animal-dog.glb', dir))
const tilt: NamedTrack = { pivot: 'Head', path: 'rotation', times: [0, 1], values: [0, 0, 0, 0, 0.6, 0] }
const bow: Clip<NamedTrack> = { id: 'bow', duration: 1, loop: false, tracks: [tilt] }
const sway: Clip<NamedTrack> = {
  id: 'sway',
  duration: 2,
  loop: true,
  tracks: [
    { pivot: 'Tail', path: 'translation', times: [0, 0.5, 2], values: [0, 0, 0, 0.05, 0, 0, 0, 0, 0] },
  ],
}
const profile: MotionProfile = { version: 1, species: 'dog', clips: [bow, sway] }

test('data-only bindings support signed absolute time, held endings and clean transitions', () => {
  const bytes = Uint8Array.from(dog)
  const motion = bindMotion(bytes, profile)
  const { sample, data } = motion
  const reopened: MotionData = JSON.parse(JSON.stringify(data))
  const replay = createSampler(reopened)
  const held = sample('bow', 1)
  assert.deepEqual(held, sample('bow', 8000))
  assert.notDeepEqual(sample('bow', 0), held)
  assert.deepEqual(sample('bow', 0), sample('bow', -2))
  assert.deepEqual(sample('bow', 1, { loop: true }), sample('bow', 0))
  assert.deepEqual(sample('sway', 1.5), sample('sway', -0.5))
  assert.deepEqual(sample('bow', 0.75), sample('bow', 0.125, { speed: -2, offset: 1 }))
  assert.deepEqual(sample('bow', 0.5), sample('bow', 1, { strength: 0.5 }))
  assert.deepEqual(sample('sway', 0.5), sample('sway', 1000, { speed: 0, offset: 0.5 }))
  const start = sample('sway', 0)
  assert.deepEqual(sample('sway', 2), start)
  assert.deepEqual(sample('bow', 1, { strength: 0 }), start)
  const head = held.find((t) => t.name === 'Head')
  assert.ok(head)
  assert.deepEqual(start.find((t) => t.name === 'Head')?.value, [0, 0, 0, 1])
  assert.ok(Math.abs(head.value[1] - Math.sin(0.3)) < 1e-12)
  head.value[1] = 100
  reopened.clips[0].tracks[0].values.fill(0)
  assert.deepEqual(sample('bow', 1), replay('bow', 1))
  const original = motion.exportGLB()
  bytes.fill(0)
  assert.deepEqual(original, motion.exportGLB())
})

test('repeating a one-shot wraps at decimal cycle boundaries in either direction', () => {
  const shot = { ...bow, duration: 1.6, tracks: [{ ...tilt, times: [0, 1.6] }] }
  const { sample } = bindMotion(dog, { ...profile, clips: [shot] })
  const start = sample('bow', 0)
  for (const t of [8, -8, 80, -80]) {
    assert.deepEqual(sample('bow', t, { loop: true }), start)
    assert.notDeepEqual(sample('bow', t - 1e-7, { loop: true }), start)
  }
  assert.deepEqual(sample('bow', 0.04, { speed: -2, offset: 0.08, loop: true }), start)
  assert.notDeepEqual(sample('bow', 8), start)
})

test('unavailable rigs report missing joints and cannot export partial motion', () => {
  const other: MotionProfile = {
    version: 1,
    species: 'other',
    clips: [{ ...bow, tracks: [{ ...tilt, pivot: 'Fin_L' }] }],
  }
  assert.deepEqual(resolveRig(dog, other).missing, ['Fin_L'])
  const incomplete = bindMotion(dog, other)
  assert.equal(incomplete.rig.ready, false)
  assert.throws(() => incomplete.sample('bow', 0), /Fin_L/)
  assert.throws(() => incomplete.exportGLB(), /Fin_L/)
  assert.equal(createMotion(dog, 'other').rig.ready, false)
  const duplicate = Buffer.from(dog)
  duplicate.write('Head', duplicate.indexOf('"Tail"') + 1)
  assert.deepEqual(resolveRig(duplicate, profile).missing, ['Head (ambiguous)', 'Tail'])
  const mismatch: MotionProfile = {
    version: 1,
    species: 'other',
    clips: [{ ...bow, tracks: [{ ...tilt, path: 'weights' }] }],
  }
  assert.deepEqual(resolveRig(dog, mismatch).missing, ['Head (morph targets)'])
})

test('reject non-finite, ambiguous, oversized and unsupported inputs', () => {
  const { sample, data } = bindMotion(dog, profile)
  // Corrupt valid fixtures at runtime to exercise untyped JSON and JS callers.
  const inputs: { time: number; options: SampleOptions } = { time: 0, options: {} }
  for (const t of [NaN, Infinity, -Infinity, 1e11, {}, '1']) {
    Object.assign(inputs, { time: t })
    assert.throws(() => sample('bow', inputs.time))
  }
  for (const options of [
    { speed: -9 },
    { speed: '1' },
    { speed: NaN },
    { strength: 2 },
    { strength: null },
    { loop: 1 },
    { offset: Infinity },
    { offset: 86401 },
    { arbitrary: 'payload' },
    null,
  ]) {
    Object.assign(inputs, { options })
    assert.throws(() => sample('bow', 0, inputs.options))
  }
  assert.throws(() => sample('unregistered', 0), /unknown clip/)
  const mutations: ((d: MotionData) => void)[] = [
    (d) => Object.assign(d, { version: 2 }),
    (d) => (d.rig.ready = false),
    (d) => d.clips.push(d.clips[0]),
    (d) => (d.clips[0].duration = Infinity),
    (d) => (d.clips[0].loop = true),
    (d) => (d.clips[0].tracks[0].node = 9000),
    (d) => Object.assign(d.clips[0].tracks[0], { path: 'matrix' }),
    (d) => (d.clips[0].tracks[0].values[0] = NaN),
    (d) => (d.clips[0].tracks[0].values[0] = 1),
    (d) => (d.clips[0].tracks[0].times[1] = 0),
    (d) => (d.clips[0].tracks[0].times = Array<number>(4097).fill(0)),
    (d) => d.clips[0].tracks.push(d.clips[0].tracks[0]),
  ]
  for (const mutate of mutations) {
    const copy = structuredClone(data)
    mutate(copy)
    assert.throws(() => createSampler(copy))
  }
  for (const invalid of [
    { version: 2 },
    { species: 'Invalid' },
    { clips: [] },
    { clips: [{ ...bow, loop: true }] },
    { clips: [{ ...bow, tracks: [{ ...tilt, values: [0, 0, NaN, 0, 0, 0] }] }] },
  ]) {
    const malformed = structuredClone(profile)
    Object.assign(malformed, invalid)
    assert.throws(() => bindMotion(dog, malformed))
  }
})

test('the registry covers each original species, both styles, and all motion classes', () => {
  const species = [...new Set(animals.map((row) => row.species))].sort()
  assert.deepEqual(
    listMotions()
      .map((s) => s.species)
      .sort(),
    species,
  )
  const actions = new Set<string>()
  for (const row of animals) {
    const bytes = readFileSync(new URL(row.model, dir))
    const motion = createMotion(bytes, row.species)
    assert.equal(motion.rig.ready, true, row.id)
    const replay = createSampler(JSON.parse(JSON.stringify(motion.data)))
    const ids = motion.clips.map((c) => c.id)
    assert.ok(ids.includes('idle') && ids.includes('rest'), row.id)
    for (const { id, duration, loop } of motion.clips) {
      actions.add(id)
      const t = 0.37 * duration
      const frame = motion.sample(id, t)
      assert.deepEqual(frame, replay(id, t))
      assert.deepEqual(frame, motion.sample(id, -t, { speed: -1 }))
      assert.deepEqual(motion.sample(id, duration), motion.sample(id, loop ? 0 : duration * 2))
      assert.ok(frame.every((t) => t.value.every(Number.isFinite)))
    }
  }
  for (const id of ['idle', 'rest', 'walk', 'run', 'swim', 'fly']) assert.ok(actions.has(id), id)
})
