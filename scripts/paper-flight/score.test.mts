import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cueSheet, layerMarkers } from './cue-sheet.mjs'
import { events, fps, sampleRate } from './score.mjs'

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

test('the optional Foley stems reconstruct the unclipped 22 s stereo master', async () => {
  const { foley } = await import('./foley.mjs')
  const { paper, wings, resonance, mix } = foley()
  for (const wav of [paper, wings, resonance, mix]) {
    assert.equal(wav.length, 44 + 22000 * 48 * 2 * 3)
    assert.equal(wav.readUInt16LE(22), 2)
    assert.equal(wav.readUInt32LE(24), 48000)
    assert.equal(wav.readUInt16LE(34), 24)
  }
  let peak = 0
  for (let i = 44; i < mix.length; i += 3) {
    const sample = mix.readIntLE(i, 3)
    assert.equal(paper.readIntLE(i, 3) + wings.readIntLE(i, 3) + resonance.readIntLE(i, 3), sample)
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
  assert.equal(events.length, 18)
  for (const [i, { start, peak, end, name }] of events.entries()) {
    assert(start < peak && peak < end && end <= totalFrames)
    const left = Math.max(start, Math.ceil(((events[i - 1]?.peak ?? 0) + peak) / 2))
    const right = Math.min(end, Math.ceil(((events[i + 1]?.peak ?? totalFrames * 2) + peak) / 2))
    assert.equal(energy[peak], Math.max(...energy.slice(left, right)), name)
  }
})
