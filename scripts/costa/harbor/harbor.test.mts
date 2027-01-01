// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { sha256 as hash, type SceneDocument, type Payload } from '../../catalog-contract.mjs'
import type { Listing } from '../../example-api.mjs'
import { gunzipSync } from 'node:zlib'
import { framing, duration, views, streetY, offsetZ } from './camera.mjs'
import { DirectionalLight, Vector3 } from 'three'
import { applyLighting, createSky } from '../../../sdk/atmosphere/index.mjs'
import { sunrise } from './sunrise.mjs'
import { morning } from './setting.mjs'
import { harborProject } from './project.mjs'

const dir = new URL('../../../dist/assets/', import.meta.url)
const read = (file: string) => readFile(new URL(file, dir))
const props = (bytes: Buffer) => {
  const document: SceneDocument = JSON.parse(bytes.toString())
  return document.scenes[0].layers[0].props
}
interface EmbeddedModel {
  buffers: { uri?: string; byteLength: number }[]
  images?: { uri?: string }[]
  bufferViews: { byteOffset: number; byteLength: number }[]
  materials: {
    name?: string
    normalTexture?: { index: number }
    extensions?: { KHR_materials_unlit?: object }
  }[]
}

test('Costa keeps its source tour, set transforms, cameras and adapter', async () => {
  const source = await read('costa-tour.stage.json')
  assert.equal(hash(source), '59f755957397d5980fd992f896d69a9557cbb4a356baa07d0ead0a5d07812c19')
  const updated = await read('costa-harbor.stage.json')
  const sky = await readFile(new URL('morning.jpg', import.meta.url))
  assert.equal(hash(harborProject(source, sky)), hash(updated))
  const before = props(source),
    after = props(updated)
  assert.deepEqual(JSON.parse(source.toString()).components, JSON.parse(updated.toString()).components)
  assert.deepEqual(before.shots, after.shots)
  assert.deepEqual(Object.keys(after).sort(), ['actors', 'atmosphere', 'lighting', 'objects', 'shots'])
  assert.equal(after.objects.length, before.objects.length + 2)
  for (const old of before.objects) {
    const next = after.objects.find((o) => o.id === old.id)
    assert(next?.glb && old.glb, 'Missing embedded model ' + old.id)
    if (old.id === 'costa-bay') {
      assert.notEqual(hash(old.glb), hash(next.glb))
      old.glb = next.glb
    }
    assert.deepEqual(next, old)
    const b = Buffer.from(next.glb, 'base64')
    assert(b.length <= 8 * 1024 ** 2)
    assert.equal(b.readUInt32LE(8), b.length)
    const doc: EmbeddedModel = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString())
    assert(![...doc.buffers, ...(doc.images ?? [])].some((row) => row.uri))
    if (old.id === 'costa-bay') {
      assert(doc.materials.find((m) => m.name === 'Turquoise bay')?.normalTexture)
      assert(doc.materials.find((m) => m.name === 'Harbor sky')?.extensions?.KHR_materials_unlit)
      for (const view of doc.bufferViews) {
        assert.equal(view.byteOffset % 4, 0)
        assert(view.byteOffset + view.byteLength <= doc.buffers[0].byteLength)
      }
    }
  }
  for (const quay of after.objects.slice(-2)) {
    assert.equal(quay.kind, 'box')
    assert(quay.keys, 'Missing keyframes on ' + quay.id)
    assert.deepEqual(
      quay.keys.map((k) => [k.at, k.interpolation]),
      [
        [0, 'hold'],
        [4000, 'hold'],
      ],
    )
    assert(quay.keys[1].position[1] < -200)
  }
  assert(updated.length <= 64 * 1024 ** 2)
})

test('Costa live tour reproduces Stage camera keys and validates absolute time', async () => {
  const { shots } = props(await read('costa-tour.stage.json'))
  for (const shot of shots) {
    const { from, to, fov } = framing('tour', shot.at)
    const y = shot.at < 12000 ? streetY : streetY + 6.75
    for (const [point, original] of [
      [from, shot.from],
      [to, shot.to],
    ] as const) {
      const restored = [point[0], point[1] - y, point[2] - offsetZ]
      assert(restored.every((n, j) => Math.abs(n - original[j]) < 1e-8))
    }
    assert.equal(fov, shot.fov)
  }
  for (const view of views) {
    for (const ms of [0, 3999, 4000, 12982, duration]) {
      const a = framing(view, ms)
      framing(view, 8129)
      assert.deepEqual(framing(view, ms), a)
      assert([...a.from, ...a.to, a.fov].every(Number.isFinite))
    }
    for (const t of [-1, NaN, Infinity, duration + 1]) assert.throws(() => framing(view, t), RangeError)
  }
  assert.throws(() => framing('unknown', 0), RangeError)
  for (const light of [true, false]) {
    const sea = morning(light)
    for (let x = -30; x <= 30; x++) {
      for (let z = -38; z <= -8; z++) assert(sea.bed(x, z) < streetY)
      assert(sea.bed(x, sea.shore(x) + 1) < 0)
      assert(sea.bed(x, sea.shore(x) - 1) > 0)
    }
  }
})

test('Costa data-only entry is derived from the downloadable project', async () => {
  const index: { projects: Listing[] } = JSON.parse((await read('../api/v1/projects.json')).toString())
  const row = index.projects.find((r) => r.id === 'costa')
  assert(row, 'Costa is missing from the project index')
  const data: Payload = JSON.parse(gunzipSync(await read('../api/v1/' + row.file)).toString())
  assert.equal(data.duration, duration)
  assert.equal(
    hash(JSON.stringify(data.props)),
    hash(JSON.stringify(props(await read('costa-harbor.stage.json')))),
  )
  assert(row.bytes <= 12 * 1024 ** 2 && row.jsonBytes <= 32 * 1024 ** 2)
})

test('Costa lighting and water share a visible sun in both tiers', () => {
  for (const tier of ['hero', 'light']) {
    const sky = createSky(tier)
    try {
      const frame = sky.seek(sunrise)
      const key = new DirectionalLight()
      key.target.position.set(0, 4, offsetZ)
      applyLighting(frame, { key, distance: 80 })
      const direction = key.position.clone().sub(key.target.position).normalize()
      assert(direction.distanceTo(new Vector3(...frame.sun)) < 1e-8)
      assert(frame.visibility > 0.9 && key.intensity > 0)
      assert.deepEqual(frame.sun, sky.mesh.material.uniforms.sun.value)
      assert.deepEqual(frame.sun, sky.seek(sunrise, 20).sun)
    } finally {
      sky.dispose()
    }
  }
})
