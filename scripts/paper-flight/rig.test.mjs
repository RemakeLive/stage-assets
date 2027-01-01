import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Quaternion } from 'three'
import { pose, weight, halfWidth } from './sheet.mjs'
import { bank, flight, frames, rad } from './motion.mjs'
import { makeFlight } from './project.mjs'
import { cueSheet, layerMarkers } from './cue-sheet.mjs'
import { events, fps, sampleRate } from './score.mjs'

const near = (a, b, eps = 1e-5) => assert(Math.abs(a - b) < eps, a + ' differs from ' + b)

test('local export markers and CSV preserve every frame and sample in the score', () => {
  const markers = layerMarkers()
  const [header, ...rows] = cueSheet().trimEnd().split('\n')
  assert.equal(header, 'name,kind,start_frame,peak_frame,end_frame,start_seconds,peak_seconds,end_seconds,start_sample,peak_sample,end_sample')
  assert.equal(rows.length, events.length)
  assert.deepEqual(Object.keys(markers), events.map(e => e.name))
  for (const [i, { name, kind, start, peak, end }] of events.entries()) {
    const [label, action, ...fields] = rows[i].split(',')
    const frames = [start, peak, end]
    assert.deepEqual([label, action], [name, kind])
    assert.deepEqual(fields.map(Number), [
      ...frames,
      ...frames.map(f => f / fps),
      ...frames.map(f => (f * sampleRate) / fps),
    ])
    assert.equal(markers[name], (peak * 1000) / fps)
  }
})

test('each crease follows the same diagonal, with at most 2.08 px of pin clearance', () => {
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 100; i++) {
      const f = i / 100
      const core = pose(s, false, f, 0.4),
        leaf = pose(s, true, f, 0.4)
      for (let j = 0; j <= 9; j++) {
        const a = core(j / 9, 0),
          b = leaf(j / 9, 0)
        near(a.x, b.x)
        near(a.y, b.y)
        assert(b.z - a.z >= -1e-6 && b.z - a.z <= 2.08001)
      }
      const w = weight(f, 26)
      near(w.reduce((sum, x) => sum + x, 0) + Math.max(0, 1 - f * 26), 1)
    }
  }
})
test('open stock and closed corners register to the original sheared SVG', () => {
  for (const side of [-1, 1]) {
    const start = pose(side, true, 0)
    near(start(0, 1).x, side * halfWidth)
    near(start(0, 1).y, -425)
    const A = side === -1 ? [60, 0] : [210, 60],
      B = side === -1 ? [160, 40] : [200, 0]
    for (const leaf of [false, true]) {
      const closed = pose(side, leaf, 1)
      for (const [point, [x, y]] of [
        [closed(0, 0), [120, 180]],
        [closed(1, 0), A],
        [closed(0, 1), B],
      ]) {
        near(point.x, (x - 120 + Math.tan(15 * rad) * (180 - y) - 65) * 3.9)
        near(point.y, (90 - y) * 3.9)
      }
    }
  }
})
test('flight uses unit quaternions and follows the short arc at all 1,320 steps', () => {
  for (const sample of [flight, (t) => bank(t, -1), (t) => bank(t, 1)]) {
    let previous
    for (const t of frames()) {
      const q = new Quaternion().fromArray(sample(t).rotation)
      near(q.length(), 1)
      if (previous) assert(previous.angleTo(q) < 12 * rad, 'rotation jump at ' + t)
      previous = q
    }
  }
})
test('all binary tracks use ordered times and return to their starting values', () => {
  const project = JSON.parse(makeFlight()),
    scene = project.scenes[0],
    props = scene.layers[0].props
  assert(!('markers' in scene.layers[0]), 'Local markers must stay out of the catalog source')
  const [first, last] = [props.shots[0], props.shots.at(-1)]
  assert.deepEqual({ ...first, at: 22000 }, last)
  for (const obj of props.objects.filter((o) => o.animation)) {
    const glb = Buffer.from(obj.glb, 'base64')
    const end = 20 + glb.readUInt32LE(12)
    const g = JSON.parse(glb.subarray(20, end))
    const data = (id) => {
      const a = g.accessors[id],
        v = g.bufferViews[a.bufferView]
      assert.equal(a.componentType, 5126)
      return new Float32Array(glb.buffer, glb.byteOffset + end + 8 + v.byteOffset, v.byteLength / 4)
    }
    for (const sampler of g.animations[0].samplers) {
      const t = data(sampler.input),
        values = data(sampler.output)
      const n = values.length / t.length
      assert.equal(t[0], 0)
      assert.equal(t.at(-1), 22)
      assert(Number.isInteger(n) && n > 0)
      assert(t.every((x, i) => !i || x > t[i - 1]))
      assert(values.every(Number.isFinite))
      for (let i = 0; i < n; i++) near(values[i], values[values.length - n + i])
    }
  }
})

test('the optional Foley stems reconstruct the unclipped 22 s stereo master', async () => {
  const { foley } = await import('./foley.mjs')
  const { paper, wings, resonance: keys, mix } = foley()
  for (const wav of [paper, wings, keys, mix]) {
    assert.equal(wav.length, 44 + 22000 * 48 * 2 * 3)
    assert.equal(wav.readUInt16LE(22), 2)
    assert.equal(wav.readUInt32LE(24), 48000)
    assert.equal(wav.readUInt16LE(34), 24)
  }
  let peak = 0
  for (let i = 44; i < mix.length; i += 3) {
    const sample = mix.readIntLE(i, 3)
    assert.equal(paper.readIntLE(i, 3) + wings.readIntLE(i, 3) + keys.readIntLE(i, 3), sample)
    peak = Math.max(peak, Math.abs(sample))
  }
  assert(peak > 0 && peak < 2 ** 23 - 1)
})

test('every visual accent has a matching sound peak at the same video frame', async () => {
  const { foley } = await import('./foley.mjs')
  const { events, fps, sampleRate, sampleAt, totalFrames } = await import('./score.mjs')
  const width = sampleRate / fps
  assert.equal(width, 800)
  const { mix } = foley()
  const energy = Array.from({ length: totalFrames }, (_, f) => {
    let sum = 0
    for (let s = sampleAt(f) - width / 2; s < sampleAt(f) + width / 2; s++) {
      if (s < 0) continue
      const index = 44 + 6 * s
      sum += mix.readIntLE(index, 3) ** 2 + mix.readIntLE(index + 3, 3) ** 2
    }
    return sum
  })
  assert.equal(events.length, 22)
  for (const [i, { start, peak, end, name }] of events.entries()) {
    assert(start < peak && peak < end && end <= totalFrames)
    const left = Math.max(start, Math.ceil(((events[i - 1]?.peak ?? 0) + peak) / 2))
    const right = Math.min(end, Math.ceil(((events[i + 1]?.peak ?? totalFrames * 2) + peak) / 2))
    assert.equal(energy[peak], Math.max(...energy.slice(left, right)), name)
  }
})
