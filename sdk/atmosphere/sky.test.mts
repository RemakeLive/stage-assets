// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {
  applyLighting, createProbe, createSky, direction, evaluate, presets, qualityFor, recipe,
  sampleReflection, sampleSky, toStage, toStageTrack,
} from './index.mjs'

function close(actual: number[], expected: number[], tolerance = 1e-10) {
  assert.equal(actual.length, expected.length)
  expected.forEach((x, i) => assert.ok(Math.abs(actual[i] - x) < tolerance,
    'Component ' + i + ' differs: ' + actual[i] + ' vs ' + x))
}

function radiance(rgb: number[]) {
  assert.equal(rgb.length, 3)
  assert.ok(rgb.every(x => Number.isFinite(x) && x >= 0))
}

test('equatorial solar time and manual azimuth use east +X, up +Y, north -Z', () => {
  const at = (hour: number) => evaluate({ latitude: 0, declination: 0, hour }).sun
  close(at(6), [1, 0, 0])
  close(at(12), [0, 1, 0])
  close(at(18), [-1, 0, 0])
  close(at(0), [0, -1, 0])
  close(at(24), at(0))
  close(direction(0, 0), [0, 0, -1])
  close(direction(90, 0), [1, 0, 0])
  close(evaluate({ azimuth: 180, elevation: 30, hour: 0 }).sun, [0, 0.5, Math.sqrt(0.75)])
})

test('preset frames are reproducible, finite and convertible to Stage data', () => {
  for (const config of Object.values(presets)) {
    const f = evaluate(config, 9.25)
    assert.ok(Object.isFrozen(f.settings))
    assert.deepEqual(evaluate(JSON.parse(JSON.stringify(config)), 9.25), f)
    for (const v of [f.sun, f.moon, f.lightDirection]) close([Math.hypot(...v)], [1])
    for (const v of [f.sunColor, f.lightColor, f.zenith, f.horizon, f.fog, f.ambient,
      f.cloudBase, f.cloudTop, f.cloudSun]) radiance(v)
    for (const v of [f.sunPower, f.lightPower]) assert.ok(Number.isFinite(v) && v >= 0)
    for (const ray of [f.sun, f.moon, [0, 1, 0], [0, -1, 0], [0, 0, -1]])
      radiance(sampleSky(f, ray))
    assert.equal(toStage(f).lighting.exposure, f.exposure)
  }
  const frame = evaluate(presets.day)
  const track = toStageTrack([{ at: 0, frame }, { at: 22000, frame }])
  assert.deepEqual(track.atmosphereKeys[1], { at: 22000, ...toStage(frame).atmosphere })
})

test('CPU reflection uses the reflected incident direction and forwards disk options', () => {
  const f = evaluate({ azimuth: 90, elevation: 35, coverage: 0, cirrus: 0 })
  const incident = [f.sun[0], -f.sun[1], f.sun[2]].map(x => 3 * x)
  for (const disk of [true, false]) {
    close(sampleReflection(f, incident, [0, 7, 0], { disk }), sampleSky(f, f.sun, { disk }))
  }
  assert.notDeepEqual(sampleSky(f, f.sun), sampleSky(f, f.sun, { disk: false }))
  close(sampleReflection(f, [0, -1, 0], [1, 1, 0]), sampleSky(f, [1, 0, 0]))
  close(sampleSky(f, new Int32Array([0, 1, 1])), sampleSky(f, [0, 1, 1]))
  close(sampleSky(f, [Number.MIN_VALUE, 0, 0]), sampleSky(f, [1, 0, 0]))
})

test('signed seeks wrap over the explicit loop or remain absolute when disabled', () => {
  const c = recipe({ loop: 22, wind: 1 })
  for (const seconds of [-44, -22, 0, 22, 44]) assert.deepEqual(evaluate(c, seconds), evaluate(c, 0))
  assert.deepEqual(evaluate(c, -2.25), evaluate(c, 19.75))
  assert.notDeepEqual(evaluate(c, 0).drift, evaluate(c, 11).drift)
  for (const seconds of [-100000, -22, 22, 100000]) {
    const f = evaluate({ loop: 0 }, seconds)
    assert.equal(f.seconds, seconds)
    assert.ok(f.drift.every(Number.isFinite))
  }
})

test('invalid recipes, times, directions and quality requests are rejected', () => {
  for (const input of [null, [], { customShader: 'unsupported' }]) assert.throws(() => recipe(input), TypeError)
  for (const input of [{ seed: -1 }, { seed: 2 ** 32 }, { seed: 0.5 }, { loop: 0.25 },
    { azimuth: 1 }, { elevation: 20 }, { exposure: Infinity }, { hour: 25 },
    { turbidity: '3' }, { coverage: NaN }, { anisotropy: 1 }]) assert.throws(() => recipe(input), RangeError)
  for (const t of [-100001, 100001, NaN, Infinity, '1']) assert.throws(() => evaluate({}, t), RangeError)
  assert.throws(() => direction(NaN, 0), RangeError)
  assert.throws(() => direction(90, Infinity), RangeError)
  const frame = evaluate()
  for (const ray of [[0, 0, 0], [1, 2], [NaN, 1, 0], [0, 0, Infinity]]) {
    assert.throws(() => sampleSky(frame, ray), RangeError)
    assert.throws(() => sampleReflection(frame, [0, -1, 0], ray), RangeError)
  }
  for (const args of [[0, 1], [1, NaN], [1, 1, -1]]) assert.throws(() => qualityFor(args[0], args[1], args[2]), RangeError)
  assert.throws(() => qualityFor(1, 1, 1, 'unknown'), TypeError)
  assert.throws(() => createSky('unknown'), TypeError)
})

test('adaptive sizing respects CSS width, explicit overrides, DPR and pixel budgets', () => {
  const light = qualityFor(760, 480, 3)
  const hero = qualityFor(761, 480, 3)
  assert.equal(light.quality, 'light')
  assert.equal(hero.quality, 'hero')
  assert.deepEqual([light.width, light.height], [760, 480])
  assert.deepEqual([hero.width, hero.height], [1522, 960])
  assert.ok(light.reflectionScale < hero.reflectionScale)
  assert.ok(light.viewSteps < hero.viewSteps && light.shadowSteps < hero.shadowSteps)
  for (const [quality, budget] of [['light', 740000], ['hero', 3840000]] as const) {
    for (const [w, h] of [[360, 740], [1920, 1080], [7680, 4320], [1, 8000000]]) {
      const profile = qualityFor(w, h, 4, quality)
      assert.equal(profile.quality, quality)
      assert.ok([profile.width, profile.height].every(x => Number.isInteger(x) && x >= 1))
      assert.ok(profile.width * profile.height <= budget)
    }
  }
})

test('Three.js lighting follows the target and current frame without accumulating transforms', () => {
  const key = new T.DirectionalLight()
  key.target.position.set(2, 4, -6)
  const fill = new T.HemisphereLight()
  const fog = new T.Fog(0, 11, 53)
  const renderer = { toneMappingExposure: 1 }
  for (const config of [presets.day, presets.night, presets.day]) {
    const frame = evaluate(config)
    applyLighting(frame, { key, fill, fog, renderer, distance: 31 })
    close(key.position.clone().sub(key.target.position).toArray(), frame.lightDirection.map(x => x * 31))
    close(key.target.position.toArray(), [2, 4, -6])
    close(key.color.toArray(), frame.lightColor)
    assert.equal(key.intensity, frame.lightPower)
    close(fill.color.toArray(), frame.ambient)
    radiance(fill.groundColor.toArray())
    close(fog.color.toArray(), frame.fog)
    assert.deepEqual([fog.near, fog.far], [11, 53])
    assert.equal(renderer.toneMappingExposure, frame.exposure)
  }
})

test('active sky meshes share seeded content, update on seek and dispose exactly once', t => {
  const scene = new T.Scene()
  const hero = createSky('hero')
  const light = createSky('light')
  t.after(() => { hero.dispose(); light.dispose() })
  scene.add(hero.mesh, light.mesh)
  const config = recipe({ ...presets.day, seed: 0, loop: 22 })
  const frame = hero.seek(config, -2.25)
  assert.deepEqual(frame, light.seek(config, 19.75))
  const raw = evaluate(config, -2.25)
  assert.ok(frame.visibility >= 0 && frame.visibility <= 1)
  close([frame.lightPower, frame.sunPower], [raw.lightPower * frame.visibility, raw.sunPower * frame.visibility])
  assert.equal(light.seek({ ...config, coverage: 0 }).visibility, 1)
  const { material, geometry } = hero.mesh
  const u = material.uniforms
  const field = u.field.value
  const table = u.table.value
  assert.ok(field.isData3DTexture && table.isDataTexture)
  assert.ok(field.image.data.length > 0 && table.image.data.length > 0)
  const cloudBytes = field.image.data.slice()
  const skyBytes = table.image.data.slice()
  assert.deepEqual(light.mesh.material.uniforms.field.value.image.data, cloudBytes)
  const version = field.version
  hero.seek(config, 0)
  assert.equal(field.version, version)
  assert.notDeepEqual(u.drift.value, frame.drift)
  hero.seek({ ...presets.night, seed: 4294967295 }, 3)
  assert.ok(field.version > version)
  assert.notDeepEqual(field.image.data, cloudBytes)
  assert.notDeepEqual(table.image.data, skyBytes)
  assert.deepEqual(hero.seek(config, 19.75), frame)
  assert.deepEqual(field.image.data, cloudBytes)
  assert.deepEqual(table.image.data, skyBytes)
  close(u.sun.value, frame.sun)
  close(u.drift.value, frame.drift)
  hero.setDisk(false)
  assert.equal(u.disk.value, false)
  hero.setDisk(true)
  assert.equal(u.disk.value, true)
  assert.throws(() => hero.seek(config, NaN), RangeError)
  const disposals = [material, geometry, field, table].map(resource => {
    let count = 0
    resource.addEventListener('dispose', () => count++)
    return () => count
  })
  hero.dispose()
  hero.dispose()
  assert.deepEqual(disposals.map(count => count()), [1, 1, 1, 1])
  assert.equal(hero.mesh.parent, null)
  assert.equal(light.mesh.parent, scene)
  assert.throws(() => hero.seek(config), /disposed/i)
})

test('reflection probe checks dimensions, initialization and disposal before GPU use', t => {
  const sky = createSky()
  t.after(() => sky.dispose())
  const capabilities = { extensions: { has: () => false } }
  assert.throws(() => createProbe(capabilities, sky, 33), RangeError)
  const probe = createProbe(capabilities, sky, 32)
  assert.equal(probe.texture.type, T.UnsignedByteType)
  assert.throws(() => probe.update(), /seek/i)
  probe.dispose()
  probe.dispose()
  assert.throws(() => probe.update(), /disposed/i)
})
