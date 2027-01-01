// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict'
import test from 'node:test'
import { toStage, toStageTrack, type StageFrame } from './stage.mjs'

const day = Object.freeze({
  zenith: [0, 0.5, 1],
  horizon: [1, 0.25, 0.18],
  fog: new Float32Array([0.001, 0.002, 0.003]),
  sunColor: [1, 1, 1],
  sunPower: 2.27,
  exposure: 1.04,
  sunDirection: [0, 1, 0],
  shaderPack: { name: 'excluded' },
})
const night = { ...day, zenith: [0, 0, 0], sunPower: 0, exposure: 1.5 }
const sample = (at: number, frame: StageFrame = day) => ({ at, frame })

test('restricts output to Stage v1 fields and encodes linear colors as sRGB', () => {
  assert.deepEqual(toStage(day), {
    atmosphere: {
      sky: '#00bcff', horizon: '#ff8976', fogColor: '#03070a', sunColor: '#ffffff',
      fogNear: 14, fogFar: 150, sunPower: 2.27, floor: false,
    },
    lighting: { exposure: 1.04 },
  })
})

test('clips finite values to the scene reader bounds', () => {
  const { atmosphere, lighting } = toStage(
    { ...day, zenith: [-1, 2, 12], sunPower: 30, exposure: 7 },
    { floor: true, fogNear: -5, fogFar: 400 },
  )
  assert.equal(atmosphere.sky, '#00ffff')
  assert.equal(atmosphere.fogNear, 0)
  assert.equal(atmosphere.fogFar, 200)
  assert.equal(atmosphere.floor, true)
  assert.equal(atmosphere.sunPower, 20)
  assert.equal(lighting.exposure, 2)
  const dark = toStage({ ...night, sunPower: -1, exposure: 0 })
  assert.equal(dark.lighting.exposure, 0.3)
  assert.equal(dark.atmosphere.sunPower, 0)
})

test('writes full atmosphere keys and holds first exposure, preserving endpoints', () => {
  const samples = [sample(0), sample(11000, night), sample(22000)]
  const options = { fogNear: 11, fogFar: 53 }
  const props = toStageTrack(samples, options)
  assert.deepEqual(props, {
    ...toStage(day, options),
    atmosphereKeys: samples.map(({ at, frame }) => ({ at, ...toStage(frame, options).atmosphere })),
  })
  assert.notEqual(props.atmosphereKeys[0].sky, props.atmosphereKeys[1].sky)
  assert.deepEqual(JSON.parse(JSON.stringify(props)), props)
})

test('rejects malformed colors, nonfinite inputs, invalid floors and collapsed fog', () => {
  for (const zenith of [null, '#ff2233', [1, 1], [1, 1, 1, 1], [1, , 1], [1, Infinity, 0]]) {
    assert.throws(() => toStage({ ...day, zenith }), TypeError)
  }
  for (const options of [null, { floor: 1 }, { fogNear: NaN }, { fogFar: '80' }]) {
    assert.throws(() => toStage(day, options), TypeError)
  }
  assert.throws(() => toStage(day, { fogNear: 210, fogFar: 250 }), RangeError)
  assert.throws(() => toStage(day, { fogNear: 20, fogFar: 10 }), RangeError)
  assert.throws(() => toStage({ ...day, sunPower: NaN }), TypeError)
  assert.throws(() => toStageTrack([sample(0), sample(16, { ...night, exposure: Infinity })]), TypeError)
})

test('requires bounded, strictly ordered millisecond samples including time zero', () => {
  for (const times of [[], [0], [1, 16], [-1, 16], [0, 15], [0, 16, 16], [0, 23, 16],
    [0, 23.5], [0, Infinity], [0, 3600001], Array.from({ length: 1025 }, (_, i) => i)]) {
    assert.throws(() => toStageTrack(times.map(at => sample(at))), RangeError)
  }
  assert.equal(toStageTrack([sample(0), sample(16)]).atmosphereKeys.length, 2)
  const full = Array.from({ length: 1024 }, (_, i) => sample(Math.round(i * 3600000 / 1023)))
  assert.equal(toStageTrack(full).atmosphereKeys.length, 1024)
})
