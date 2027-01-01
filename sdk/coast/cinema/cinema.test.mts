// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict'
import test from 'node:test'
import { createBeach } from './index.mjs'
import { location, locations, shots, framing } from './location.mjs'
import { patterns } from '../../shared/water-patterns.mjs'

test('coastal environments retain source seeds, scale and camera headings', () => {
  assert.equal(locations.length, 3)
  assert.throws(() => location('unknown', 'hero'))
  assert.throws(() => location('cape', 'custom'))
  for (const { id } of locations) {
    const high = location(id, 'hero')
    const low = location(id, 'light')
    assert.equal(high.seed, high.source.recipe.seed)
    assert.ok(Math.abs(high.sun.length() - 1) < 0.00001)
    for (let x = -30; x <= 50; x += 0.5) {
      const z = high.shore(x)
      assert.ok(Math.abs(high.bed(x, z)) < 0.1)
      assert.ok(high.bed(x, z - 4) > 0.16 && high.bed(x, z + 4) < -0.08)
      assert.equal(high.bed(x, z + 2), low.bed(x, z + 2))
    }
    for (const shot of shots)
      for (const t of [0, 1.3, 60, 1.3]) {
        assert.deepEqual(framing(high, shot, t), framing(low, shot, t))
        const [[x, y, z]] = framing(high, shot, t)
        assert.ok(y > Math.max(0, high.bed(x, z)))
      }
  }
})

test('packed ocean textures reproduce and use a bounded resolution', () => {
  for (const light of [true, false]) {
    const a = patterns(light),
      b = patterns(light)
    assert.ok(a.image.data)
    assert.equal(a.image.data.byteLength, (light ? 256 : 512) ** 2 * 4)
    assert.deepEqual(a.image.data, b.image.data)
    a.dispose()
    b.dispose()
  }
})
for (const { id } of locations)
  for (const quality of ['light', 'hero']) {
    test(id + ' ' + quality + ' geometry budgets', () => {
      // Allocate geometry and textures in Node. Actual shaders run in browser-test.
      const renderer = { shadowMap: {}, extensions: { has: () => true } }
      const scene = createBeach(renderer, id, quality)
      const { triangles, meshes, shadowSize } = scene.stats
      assert.ok(triangles > 90000 && triangles < (quality === 'hero' ? 630000 : 225000))
      assert.ok(meshes <= 9)
      assert.equal(shadowSize, quality === 'hero' ? 2048 : 1024)
      assert.throws(() => scene.draw('shore', NaN))
      scene.dispose()
    })
  }
