import type { Vec3 } from '../schema.mjs'
import { court } from './court.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { assemble, recipes } from './export.mjs'
import { Vector3, PerspectiveCamera, Euler } from 'three'
import { stock } from '../dart.mjs'
import { point, state } from '../folds.mjs'
const ps = stock()[0].v.map(({ panel, q, face }) =>
  point(panel, q, face, state(540, panel.side)).applyAxisAngle(new Vector3(0, 1, 0), -Math.PI / 2),
)

for (const recipe of recipes)
  test(recipe.name + ' exports editable, framed A to B scenery', () => {
    const s = recipe(),
      { doc, files, manifest } = assemble(s)
    const { objects, shots } = doc.scenes[0].layers[0].props
    assert.equal(new Set(objects.map((o) => o.id)).size, objects.length)
    assert.ok(objects.filter((o) => o.kind === 'light').length <= 8)
    assert.equal(files.size, objects.filter((o) => o.kind === 'model').length)
    assert.ok(files.size >= 17)
    assert.equal(shots.length, 5)
    assert.ok(shots.slice(1).every((k, i) => k.at > shots[i].at && k.cut))
    for (const row of manifest.models) {
      const bytes = files.get(row.file)
      assert.ok(bytes)
      assert.ok(bytes.length < 8 * 1024 * 1024)
      assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
      assert.equal(bytes.readUInt32LE(8), bytes.length)
      assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256)
      const model = objects.find((o) => o.id === row.id)
      assert.ok(model?.kind === 'model')
      assert.ok(Buffer.from(model.glb, 'base64').equals(bytes))
    }
    const [plane] = objects
    assert.ok(plane.kind === 'model' && plane.keys)
    const keys = plane.keys
    assert.deepEqual(keys[0].position, s.start)
    const landing = keys.at(-1)
    assert.ok(landing)
    assert.ok(new Vector3(...landing.position).distanceTo(new Vector3(...s.end)) < 1e-8)
    assert.ok(keys.slice(1).every((k, i) => k.position[0] > keys[i].position[0] && k.at > keys[i].at))
    if (s.id === 'court') {
      const mirror = objects.find((o) => o.id === 'water-dart')
      assert.ok(mirror?.kind === 'model' && mirror.keys)
      for (const [i, k] of keys.entries()) {
        const reflected: Vec3 = mirror.keys[i].position
        assert.ok(Math.abs(reflected[1] + k.position[1] + 2.28) < 1e-6)
        assert.equal(reflected[0], k.position[0])
        assert.equal(reflected[2], k.position[2])
      }
    }
    for (const shot of shots) {
      let high = 0,
        low = 0,
        ms = 0
      const cam = new PerspectiveCamera(shot.fov, 16 / 9, 0.1, 200)
      cam.position.set(...shot.from)
      cam.lookAt(...shot.to)
      cam.updateMatrixWorld()
      for (let f = 0; f < 600; f++) {
        const t = (f * 1000) / 60
        if (shots.findLast((s) => s.at <= t) !== shot) continue
        const a = Math.min(79, Math.max(0, Math.floor((t - 1000) / 100))),
          k = keys[a],
          b = keys[a + 1],
          u = Math.min(1, Math.max(0, (t - k.at) / 100))
        const mix = (key: 'rotation' | 'position') => k[key].map((v, i) => v * (1 - u) + b[key][i] * u)
        const rot = new Euler(...mix('rotation').map((x) => (x * Math.PI) / 180)),
          pos = new Vector3(...mix('position'))
        for (const p of ps) {
          const w = p.clone().multiplyScalar(0.183).applyEuler(rot).add(pos)
          const v = w.clone().project(cam),
            d = Math.max(Math.abs(v.x), Math.abs(v.y))
          if (d > high) {
            high = d
            ms = Math.round(t)
          }
          if (s.id === 'court' && shot === shots[2]) {
            w.y = -2.28 - w.y
            w.project(cam)
            low = Math.max(low, Math.abs(w.y))
          }
        }
      }
      assert.ok(high < 0.95, 'airplane would clip at ' + ms)
      assert.ok(low < 0.95, 'reflection would clip in the low shot')
    }
  })

test('expanded courts keep every fixture as an addressable point light', () => {
  for (const count of [12, 80]) {
    const lamps = court(count).objects
    assert.equal(lamps.length, count)
    assert.equal(new Set(lamps.map((x) => x.id)).size, count)
    assert(lamps.every((x) => x.kind === 'light' && x.intensity > 0))
  }
})
