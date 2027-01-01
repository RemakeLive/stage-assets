import type { Cue } from './score.mjs'
type Stereo = [Float64Array, Float64Array]
// Dry paper, moving air, and a very short diffuse return from the sheet.
// Every texture comes from a fresh distribution of small, irregular slips.
// The only clock is the frame score. No recordings, oscillators or backing bed.
import { events, totalFrames, sampleRate as rate, sampleAt } from './score.mjs'
const { abs, sqrt, exp, max, min, round, floor } = Math
const samples = sampleAt(totalFrames),
  frame = sampleAt(1),
  full = 8388607
const vector = (n: number) => new Float64Array(n)
const stereo = (n: number): Stereo => [vector(n), vector(n)]
const clamp = (x: number) => min(1, max(0, x))
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const bell = (x: number) => exp(-x * x)
function stream(key: string) {
  let s = 4711
  for (const char of key) s = Math.imul(16777619, s ^ char.charCodeAt(0))
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let x = Math.imul(s ^ (s >>> 15), s | 1)
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}
// A grain is the pressure gradient of a rounded displacement. Its two
// halves cancel at DC. Different widths give a broad, non-ringing texture.
const grains = Array.from({ length: 100 }, (_, j) => {
  const w = (rate / (2 * Math.PI * 5600)) * 2 ** (j / 16),
    r = Math.ceil(4 * w)
  return Float64Array.from({ length: 2 * r + 1 }, (_, k) => {
    const x = (k - r) / w
    return x * exp(-0.5 * x * x)
  })
})
function surface(n: number, rng: () => number, low: number, high: number, overlap: number) {
  const a = vector(n)
  const count = round((n * overlap * Math.sqrt(low * high) * 2 * Math.PI) / rate)
  let power = 0
  for (let j = 0; j < count; j++) {
    const bin = round(16 * Math.log2(5600 / (low * (high / low) ** rng())))
    const stamp = grains[bin],
      start = floor(rng() * n) - (stamp.length >> 1)
    const force = (rng() - 0.5) * (0.5 + rng())
    for (let k = max(0, -start); k < min(stamp.length, n - start); k++) a[start + k] += stamp[k] * force
  }
  for (const x of a) power += x * x
  const gain = sqrt(n / power)
  for (let i = 0; i < n; i++) a[i] *= gain
  return a
}
// Neighbouring fibres yield in groups. Large slips are rarer and longer
// than the soft friction that keeps the quieter parts of a fold connected.
function grainLoad(n: number, rng: () => number) {
  const a = vector(n)
  for (let i = 0; i < n; i += round(rate * (0.001 + 0.024 * rng() ** 2))) {
    const size = rng() ** 3,
      w = rate * (0.0013 + 0.009 * size + 0.006 * rng())
    for (let k = max(0, i - round(3 * w)); k < min(n, i + 3 * w); k++)
      a[k] += (0.14 + size) * bell((k - i) / w)
  }
  return a
}
// Relative paper skin, air, body scatter, perspective and close-mic RMS.
const material = {
  lift: [0.92, 0.32, 0.36, 0.23, 0.208],
  crease: [1, 0.085, 0.33, 0.12, 0.258],
  spread: [0.94, 0.32, 0.43, 0.24, 0.212],
  flight: [0.19, 1, 0.28, 0.56, 0.148],
  land: [0.91, 0.34, 0.47, 0.23, 0.218],
  release: [0.98, 0.26, 0.34, 0.2, 0.237],
  settle: [0.91, 0.24, 0.36, 0.14, 0.188],
}
function textures(event: Cue, n: number) {
  const { kind, name } = event,
    rng = stream(name)
  const pitch = 0.9 + 0.21 * rng()
  const field = (lo: number, hi: number, d: number) => surface(n, rng, lo * pitch, hi * pitch, d)
  return {
    fibre: field(950, 2420, 1.55),
    dust: field(2120, 4720, 0.83),
    sheet: field(330, 880, 2.46),
    air: field(142, 620, 3.55),
    edge: field(490, 1190, 2.57),
    body: field(94, 328, 3.52),
    cross: field(305, kind === 'flight' ? 805 : 1930, 2.22),
    grip: grainLoad(n, rng),
    haze: grainLoad(n, rng),
    flex: 0.76 + 0.53 * rng(),
    shear: 0.74 + 0.48 * rng(),
    depth: 0.87 + 0.21 * rng(),
  }
}
function imprint(event: Cue, field: ReturnType<typeof textures>, offset: number) {
  const { start, end, peak, pan, name, kind } = event
  const [skin, wind, scatter, width] = material[kind]
  const { fibre, dust, sheet, air, edge, body, cross, grip, haze, flex, shear, depth } = field
  const length = sampleAt(end - start),
    at = sampleAt(peak - start)
  const fold = kind === 'crease',
    opening = kind === 'release',
    fly = kind === 'flight'
  const sliding = kind === 'land' || kind === 'settle',
    pass = name === 'pass'
  const near = round(rate * 0.0063 * depth),
    far = round(rate * 0.0148 * depth)
  const paper = stereo(length),
    wings = stereo(length),
    resonance = stereo(length)
  const reflected = vector(length)
  const direction = pan < 0 ? -1 : 1
  let soft = 0
  for (let i = 0; i < length; i++) {
    const j = i + offset,
      t = (i - at) / rate,
      u = (i - at) / (i < at ? at : length - at),
      distance = abs(u)
    const v = ease(1 - distance)
    const hold = bell(t / (flex * (t < 0 ? 0.019 : 0.032)))
    const glide = bell(t / (shear * (t < 0 ? 0.107 : 0.148)))
    const slip = Math.min(1.5, grip[j]),
      flow = Math.min(1.5, haze[j])
    // The corner is drawn forward, then pinched. Opening releases the
    // stress first and carries more of the rub on the way back.
    const travel = fold
      ? 0.67 - 0.56 * ease(0.5 + t * 15)
      : opening
        ? 0.22 + 0.53 * ease(0.5 + t * 9)
        : 0.73
    const roll = fold ? 0.27 * glide + 0.51 * hold : opening ? 0.34 * glide + 0.28 * hold : 0.32 * glide
    const moving = v ** 1.53
    const load = (moving * travel + roll) * (0.7 + 0.47 * slip)
    const contact = (0.57 + 0.12 * flow) * sheet[j] + (0.4 + 0.26 * slip) * fibre[j]
    const flecks = dust[j] * (0.068 + 0.24 * slip) * (sliding ? 0.67 : 1)
    const surface = skin * load * (contact + flecks)
    const speed = pass ? v ** 2.4 : moving
    const stream = wind * (0.65 * speed + 0.37 * glide) * (0.82 + 0.2 * flow)
    const breeze = stream * (0.84 * air[j] + (0.26 - 0.12 * u) * edge[j])
    // A short diffuse return carries the low part of the same gesture.
    // The motion never excites a pitched or sustained resonator.
    const echo = scatter * (0.52 * moving + 0.37 * glide + 0.12 * hold) * body[j]
    soft += 0.094 * (surface + 0.37 * breeze - soft)
    reflected[i] = soft
    const panDrift = direction * (fly ? 0.57 : 0.16) * u
    const p = max(-0.95, min(0.95, pan + panDrift))
    const left = sqrt(1 - p),
      right = sqrt(1 + p)
    const spread = width * cross[j]
    const gate = ease(i / (rate * 0.03)) * ease((length - 1 - i) / (rate * 0.04))
    paper[0][i] = gate * left * (surface + spread * skin * load)
    paper[1][i] = gate * right * (surface - spread * skin * load)
    wings[0][i] = gate * left * (breeze + spread * stream)
    wings[1][i] = gate * right * (breeze - spread * stream)
    resonance[0][i] =
      gate * (echo + 0.26 * (reflected[i - near] ?? 0) - 0.145 * (reflected[i - 2 * far] ?? 0))
    resonance[1][i] =
      gate * (echo + 0.24 * (reflected[i - far] ?? 0) - 0.135 * (reflected[i - 3 * near] ?? 0))
  }
  return [paper, wings, resonance]
}
// Slide the natural slip pattern underneath a fixed gesture until a strong
// patch coincides with the designed pressure maximum. Avoid adding a hit.
function place(event: Cue, targets: Stereo[]) {
  const { start, peak, end, kind, gain } = event
  if (!(start >= 0 && start < peak && peak < end && end <= totalFrames && material[kind] && gain >= 0))
    throw Error('Check the sound cue ' + event.name)
  const length = sampleAt(end - start),
    center = sampleAt(peak - start)
  const parts = 48,
    span = sampleAt(2),
    field = textures(event, length + parts * span)
  let best: { tracks: Stereo[]; score: number; rms: number } | undefined
  for (let offset = 0; offset < parts * span; offset += span) {
    const tracks = imprint(event, field, offset)
    let here = 0,
      elsewhere = 0,
      high = 0
    for (let m = -center; m < length - center; m += frame) {
      let sum = 0
      for (let i = max(0, center + m - frame / 2); i < min(length, center + m + frame / 2); i++) {
        for (let c = 0; c < 2; c++) {
          const a = tracks[0][c][i] + tracks[1][c][i] + tracks[2][c][i]
          sum += a * a
          high = max(high, abs(a))
        }
      }
      if (m === 0) here = sum
      else elsewhere = max(elsewhere, sum)
    }
    const score = here / elsewhere,
      rms = sqrt(here / (2 * frame))
    if (!best || score > best.score) best = { tracks, score, rms }
    if (score > 1.23 && high / rms < 4.05) break
  }
  if (!best) throw Error('No texture candidates')
  const level = (material[kind][4] * gain) / best.rms
  for (let k = 0; k < targets.length; k++)
    for (let ch = 0; ch < 2; ch++) {
      const dest = targets[k][ch],
        source = best.tracks[k][ch]
      for (let i = 0; i < length; i++) dest[sampleAt(start) + i] += source[i] * level
    }
}
function wave(stereo: Stereo) {
  const size = samples * 6,
    b = Buffer.alloc(44 + size)
  b.write('RIFF')
  b.writeUInt32LE(36 + size, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(2, 22)
  b.writeUInt32LE(rate, 24)
  b.writeUInt32LE(rate * 6, 28)
  b.writeUInt16LE(6, 32)
  b.writeUInt16LE(24, 34)
  b.write('data', 36)
  b.writeUInt32LE(size, 40)
  for (let i = 0; i < samples; i++)
    for (let ch = 0; ch < 2; ch++) b.writeIntLE(stereo[ch][i], 44 + i * 6 + ch * 3, 3)
  return b
}
export function foley() {
  const buses = [stereo(samples), stereo(samples), stereo(samples)]
  for (const e of events) place(e, buses)
  const mix = stereo(samples)
  let peak = 0
  for (let ch = 0; ch < 2; ch++)
    for (let i = 0; i < samples; i++) {
      const a = buses[0][ch][i],
        b = buses[1][ch][i],
        c = buses[2][ch][i]
      peak = max(peak, abs(a), abs(b), abs(c), abs(a + b + c))
    }
  const master = full * min(1, 0.686 / peak)
  for (let ch = 0; ch < 2; ch++)
    for (let i = 0; i < samples; i++)
      for (const bus of buses) {
        const q = round(master * bus[ch][i])
        mix[ch][i] += q
        bus[ch][i] = q
      }
  return { paper: wave(buses[0]), wings: wave(buses[1]), resonance: wave(buses[2]), mix: wave(mix) }
}
