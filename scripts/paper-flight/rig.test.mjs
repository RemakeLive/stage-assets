import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { stock, vertexId, basis } from './dart.mjs'
import { length, width, panels, point, state, weights, V } from './folds.mjs'
import { shots, travel, receiver, waterLevel, lakeStart, lakeEnd } from './flight.mjs'
import { events, times, cue, durationMs, totalFrames, sampleAt } from './score.mjs'
import { layerMarkers } from './cue-sheet.mjs'

test('two skins, cut edges and closed creases cover one rectangular sheet', () => {
  const cells = [...panels(-1), ...panels(1)]
  assert.equal(cells.length, 16)
  let area = 0
  for (const { points, side } of cells) {
    for (const [i, [x, z]] of points.entries()) {
      const [u, v] = points[(i + 1) % points.length]
      area += (side * (z * u - x * v)) / 2
    }
  }
  assert.ok(Math.abs(area - width * length) < 1e-10)
  const edges = new Map(),
    vertices = new Set()
  let triangles = 0
  for (const { index, v } of stock()) {
    triangles += index.length / 3
    for (let j = 0; j < index.length; j++) {
      const a = vertexId(v[index[j]])
      const b = vertexId(v[index[j % 3 === 2 ? j - 2 : j + 1]])
      vertices.add(a)
      const id = [a, b].sort().join('/')
      assert.notEqual(a, b)
      edges.set(id, (edges.get(id) ?? 0) + 1)
    }
  }
  assert.ok([...edges.values()].every((count) => count === 2))
  assert.equal(vertices.size - edges.size + triangles, 2)
})

test('morph basis reconstructs rigid hinge positions and normals throughout the loop', () => {
  const vertices = stock()
    .slice(0, 2)
    .flatMap((group) => group.v)
  const prepared = vertices.flatMap((vertex) =>
    [false, true].map((normal) => {
      const [base, ...poses] = basis(vertex, normal)
      return { ...vertex, normal, base, delta: poses.map((p) => p.sub(base)) }
    }),
  )
  let error = 0
  for (const [frame, time] of times.entries()) {
    const w = weights(time)
    for (const { panel, q, face, normal, base, delta } of prepared) {
      const actual = base.clone()
      for (let j = 0; j < w.length; j++) actual.addScaledVector(delta[j], w[j])
      const expected = point(panel, q, face, state(frame, panel.side), normal)
      error = Math.max(error, actual.distanceTo(expected))
    }
  }
  assert.ok(error < 1e-10, 'max hinge error ' + error)
})

test('the same dart holds its shape and has span, keel depth and a pointed nose', () => {
  const pose = weights(times[cue.spread.peak])
  for (let f = cue.spread.peak; f <= cue.close.start; f++) assert.deepEqual(weights(times[f]), pose)
  const points = stock()[0].v.map(({ panel, q, face }) => point(panel, q, face, state(600, panel.side)))
  const size = (key) => Math.max(...points.map((p) => p[key])) - Math.min(...points.map((p) => p[key]))
  assert.ok(size('x') > 5.5 && size('y') > 1.3 && size('z') > 10.8)
  assert.ok(points.filter((p) => p.z < -5.3).every((p) => Math.abs(p.x) < 0.1))
})

// Stage interpolates camera fields with cubic smoothstep between shots.
function cameraAt(t) {
  const i = shots.findLastIndex((s) => s.at <= 1000 * t)
  const a = shots[i],
    b = shots[i + 1] ?? a
  const u = b === a || b.cut ? 0 : (1000 * t - a.at) / (b.at - a.at)
  const p = u * u * (3 - 2 * u)
  const lerp = (k) => V(...a[k]).lerp(V(...b[k]), p)
  const camera = new PerspectiveCamera(a.fov + (b.fov - a.fov) * p, 16 / 9, 0.1, 200)
  camera.position.copy(lerp('from'))
  camera.lookAt(lerp('to'))
  camera.updateMatrixWorld()
  return camera
}

test('the paper stays clear of the floor and the entire aircraft fits the camera', () => {
  const { v } = stock()[0]
  for (const [f, t] of times.entries()) {
    const camera = cameraAt(t)
    const { translation, rotation } = travel(t)
    const rot = new Quaternion(...rotation)
    const floor = receiver(t).translation[1]
    for (const { panel, q, face } of v) {
      const p = point(panel, q, face, state(f, panel.side))
        .applyQuaternion(rot)
        .add(new Vector3(...translation))
      assert.ok(p.y > floor, 'ground intersection at ' + f)
      if (f < cue.cornerL.start || f > 1237) continue // intentional macro views of the page
      p.project(camera)
      assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.96, 'frame edge at ' + f)
      assert.ok(p.z > -1 && p.z < 1)
    }
  }
})

test('camera, stock, travel and receiver are cyclic and the score is sample-aligned', () => {
  const end = durationMs / 1000
  assert.deepEqual(weights(0), weights(end))
  assert.deepEqual(travel(0).translation, travel(end).translation)
  assert.ok(
    new Quaternion(...travel(0).rotation).angleTo(new Quaternion(...travel(end).rotation)) < 1e-7,
  )
  assert.ok(V(...receiver(0).translation).distanceTo(V(...receiver(end).translation)) < 1e-10)
  assert.deepEqual({ ...shots.at(-1), at: 0 }, shots[0])
  assert.equal(times.length, totalFrames + 1)
  const markers = layerMarkers()
  assert.equal(Object.keys(markers).length, 18)
  for (const { name, peak } of events) {
    assert.equal(Math.round(markers[name] * 48), sampleAt(peak))
    assert.equal(sampleAt(peak), 800 * peak)
  }
})

test('serialized animation tracks stay on the frame grid and loop through equivalent orientations', async () => {
  const { makeFlight } = await import('./project.mjs')
  const layer = JSON.parse(makeFlight()).scenes[0].layers[0]
  assert.ok(!('markers' in layer))
  for (const object of layer.props.objects) {
    const glb = Buffer.from(object.glb, 'base64')
    const end = 20 + glb.readUInt32LE(12)
    const {
      nodes,
      accessors,
      bufferViews,
      animations: [clip],
    } = JSON.parse(glb.subarray(20, end))
    const get = (id) => {
      const a = accessors[id],
        v = bufferViews[a.bufferView]
      assert.equal(a.componentType, 5126)
      return new Float32Array(glb.buffer, glb.byteOffset + end + 8 + v.byteOffset, v.byteLength / 4)
    }
    for (const {
      sampler,
      target: { path, node },
    } of clip.channels) {
      const track = clip.samplers[sampler]
      const keys = get(track.input),
        values = get(track.output)
      const stride = values.length / keys.length
      assert.equal(keys[0], 0)
      assert.equal(keys.at(-1), durationMs / 1000)
      assert.ok(keys.every((t, j) => !j || t > keys[j - 1]))
      assert.ok(values.every(Number.isFinite))
      assert.equal(stride, { weights: 16, rotation: 4, translation: 3 }[path])
      const name = nodes[node].name
      if (track.interpolation === 'STEP') {
        assert.ok(['Desk', 'Evening lake'].includes(name))
        assert.deepEqual(
          [...keys],
          [0, Math.fround((lakeStart - 0.5) / 1000), Math.fround((lakeEnd - 0.5) / 1000), 22],
        )
        const active = name === 'Desk' ? [0, -260, 0, 0] : [-260, 0, -260, -260]
        assert.deepEqual(
          [...values],
          active.flatMap((y) => [0, y, 0]),
        )
        continue
      }
      let previous
      for (const [j, t] of keys.entries()) {
        const f = Math.round(t * 60)
        assert.ok(Math.abs(t - times[f]) < 2e-6)
        const sample = values.subarray(j * stride, (j + 1) * stride)
        if (/^(Light current|Wave) /.test(name)) {
          assert.equal(path, 'translation')
          assert.ok(sample.every((value) => Math.abs(value) < 0.7))
          continue
        }
        assert.ok(object.id === 'dart' || ['Paper reflection', 'Daylight'].includes(name))
        const pose = name === 'Daylight' ? receiver(times[f]) : travel(times[f])
        const source = path === 'weights' ? weights(times[f]) : pose[path]
        assert.ok(sample.every((value, i) => value === Math.fround(source[i])))
        if (path === 'rotation') {
          const q = new Quaternion(...sample)
          assert.ok(Math.abs(q.length() - 1) < 1e-6)
          q.normalize()
          if (previous) assert.ok(previous.angleTo(q) < 0.018, 'rotation step at ' + t)
          previous = q
        }
      }
      if (path === 'rotation') {
        // A full turn ends at -q, which encodes the same orientation as q.
        assert.ok(previous.angleTo(new Quaternion(...values.slice(0, 4))) < 1e-6)
      } else {
        for (let j = 0; j < stride; j++)
          assert.ok(Math.abs(values[j] - values[values.length - stride + j]) < 1e-6)
      }
    }
  }
})

test('a single fixed lake view frames the entire return and the mirror image', () => {
  const launch = shots.find((s) => s.at === lakeStart)
  const landing = shots.find((s) => s.at === lakeEnd)
  assert.ok(launch.cut && landing.cut)
  assert.equal(shots.filter((s) => s.at >= lakeStart && s.at < lakeEnd).length, 1)
  const points = stock()[0].v.map(({ panel, q, face }) => point(panel, q, face, state(500, panel.side)))
  const first = travel(lakeStart / 1000)
  const last = travel(lakeEnd / 1000)
  assert.deepEqual(first.translation, [0, 0, 0])
  assert.deepEqual(last.translation, first.translation)
  assert.ok(new Quaternion(...first.rotation).angleTo(new Quaternion(...last.rotation)) < 1e-6)
  let reach = 0,
    left = 0,
    right = 0
  for (let f = 384; f < 998; f++) {
    const { translation, rotation } = travel(times[f])
    reach = Math.max(reach, -translation[0])
    left = Math.min(left, translation[2])
    right = Math.max(right, translation[2])
    const camera = cameraAt(times[f])
    assert.deepEqual(camera.position.toArray(), launch.from)
    for (const p of points) {
      const reflected = p
        .clone()
        .applyQuaternion(new Quaternion(...rotation))
        .add(V(...translation))
      reflected.y = 2 * waterLevel - reflected.y
      reflected.project(camera)
      assert.ok(Math.max(Math.abs(reflected.x), Math.abs(reflected.y)) < 0.96)
    }
  }
  assert.ok(reach > 25 && left < -9 && right > 9)
})
