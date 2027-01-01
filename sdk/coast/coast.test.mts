// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh, type BufferGeometry } from 'three'
import { serialize } from '../shared/export.mjs'
import { catalog, fluids, beaches, styles, shapes, recipe, createField, createCoast } from './index.mjs'

test('presets cover every selector and stay bounded as data', () => {
  assert.equal(new Set(catalog.map((x) => x.id)).size, catalog.length)
  for (const [key, values] of Object.entries({
    fluid: Object.keys(fluids),
    beach: Object.keys(beaches),
    style: styles,
    shape: shapes,
  })) {
    assert(key === 'fluid' || key === 'beach' || key === 'style' || key === 'shape')
    assert.deepEqual(new Set(catalog.map((x) => x.recipe[key])), new Set<string>(values))
  }
  for (const row of catalog) {
    assert.match(row.id, /^[a-z]+$/)
    assert.deepEqual(recipe(JSON.parse(JSON.stringify(row.recipe))), row.recipe)
    assert.ok(JSON.stringify(row.recipe).length < 8192)
  }
  for (const bad of [
    null,
    [],
    { seed: -1 },
    { seed: 2 ** 32 },
    { version: 2 },
    { level: Infinity },
    { fluid: 'constructor' },
    { beach: '__proto__' },
    { style: 'rich' },
    { shape: 'unknown' },
    { properties: { amplitude: NaN } },
    { properties: { current: -5 } },
    { properties: { viscosity: '1' } },
    { properties: { deep: 'url()' } },
    { properties: { shader: 'x' } },
    { script: 'x' },
    { shore: [10, 0] },
    { shore: Array(65).fill(0) },
    { outline: [[0, 0]] },
    {
      outline: [
        [0, 0],
        [0, 100],
        [1, 1],
      ],
    },
    JSON.parse('{"__proto__":{}}'),
  ])
    assert.throws(() => recipe(bad))
})

test('independent tide, open profile, polygon, cascades and fluid controls', () => {
  const shore = [-4, 2, -4]
  const low = createField({ shore, level: -0.5 }),
    high = createField({ shore, level: 0.5 })
  shore[1] = -8
  assert.ok(low.bed(0, 0) > 0 && low.bed(11, 0) < 0)
  assert.equal(low.bed(0, 0), high.bed(0, 0))
  assert.ok(Math.abs(high.sample(2, 3, 0, 1, {}).y - low.sample(2, 3, 0, 1, {}).y - 1) < 1e-9)
  const island = createField({
    outline: [
      [-3, -3],
      [3, -3],
      [3, 3],
      [-3, 3],
    ],
  })
  assert.ok(island.bed(0, 0) > 0 && island.bed(4, 0) < 0)
  const falls = createField({ fluid: 'waterfall', shape: 'channel' })
  assert.equal(falls.datum(-3) - falls.datum(2), 3.85)
  const clear = createField({ properties: { turbidity: 0, amplitude: 0 } })
  const murky = createField({ properties: { turbidity: 1, amplitude: 0 } })
  assert.equal(clear.sample(0, 0, -2, 1, {}).y, 0)
  assert.ok(clear.sample(0, 0, -2, 1, {}).alpha < murky.sample(0, 0, -2, 1, {}).alpha)
  const dry = createCoast({ level: -0.75, shore: [9, 9] })
  assert.equal(dry.model.getObjectByName('Surface'), undefined)
  dry.dispose()
})

for (const row of catalog)
  test(row.id + ' · reproducible frame, portable GLB and scene budget', async () => {
    const coast = createCoast(row.recipe, 2.5)
    const { model, seek } = coast
    assert.throws(() => seek(NaN))
    assert.ok(model.children.length <= 3)
    const bounds = new Box3().setFromObject(model, true)
    assert.ok(bounds.min.y >= -2.66 && bounds.max.y < 18)
    assert.ok(bounds.min.x >= -13 && bounds.max.x <= 13 && bounds.min.z >= -11 && bounds.max.z <= 11)
    const water = model.getObjectByName('Surface')
    assert(water instanceof Mesh)
    assert.equal(water.material.depthWrite, row.recipe.fluid === 'lava')
    let triangles = 0
    for (const m of model.children) {
      assert(m instanceof Mesh)
      const g: BufferGeometry = m.geometry
      triangles += (g.index ?? g.attributes.position).count / 3
      assert.ok(g.attributes.color.array.every((c) => c >= 0 && c <= 1))
      assert.ok(g.attributes.position.array.every(Number.isFinite))
      const n = g.attributes.normal
      for (let i = 0; i < n.count; i++)
        assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 0.0001)
    }
    assert.ok(triangles < { detailed: 80000, 'low-poly': 40000, voxel: 40000 }[row.recipe.style])
    const initial = water.geometry.attributes.position.array.slice()
    const bytes = await serialize(model)
    assert.ok(bytes.length < 4 * 1024 * 1024)
    assert.equal(bytes.readUInt32LE(0), 0x46546c67)
    assert.equal(bytes.readUInt32LE(4), 2)
    assert.equal(bytes.readUInt32LE(8), bytes.length)
    const json: {
      buffers: { uri?: string }[]
      animations?: unknown[]
      images?: unknown[]
      nodes: { name: string; extras: { seconds: number } }[]
    } = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
    assert.ok(json.buffers.every((b) => !b.uri) && !json.animations && !json.images)
    assert.equal(json.nodes.find((n) => n.name === 'Coast')?.extras.seconds, 2.5)
    seek(18.75)
    assert.notDeepEqual(water.geometry.attributes.position.array, initial)
    seek(-1)
    seek(2.5)
    assert.deepEqual(await serialize(model), bytes)
    const copy = createCoast(row.recipe, 2.5)
    assert.deepEqual(await serialize(copy.model), bytes)
    copy.dispose()
    coast.dispose()
  })
