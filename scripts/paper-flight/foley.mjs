// Paper Flight · physical Foley. Every gesture is bounded by its picture cue.
// No sample bank, background loop, encoder or browser dependency.
import { events, sampleRate as rate, totalFrames, sampleAt, smooth } from './score.mjs'
const { PI, sin, cos, sqrt, exp, round, abs, max, min, tanh } = Math
const length = sampleAt(totalFrames),
  full = 2 ** 23 - 1
const array = (n) => new Float64Array(n)
const stereo = () => [array(length), array(length)]
const ease = (x) => smooth(max(0, min(1, x)))
const bell = (x) => exp(-x * x)
function generator(name) {
  let seed = 5381
  for (const c of name) seed = Math.imul(seed, 33) ^ c.charCodeAt(0)
  return () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
}
// Damped modes with matched bandwidth compensation. Centre frequencies move
// with the bend. Two poles after each mode keep fibre noise soft above 5 kHz.
function mode(hz, q) {
  let x = 0,
    y = 0,
    u = 0,
    v = 0,
    a,
    b,
    c,
    l = 0,
    r = 0
  const limit = 1 - exp((-2 * PI * min(5400, hz * 2.6)) / rate)
  return (drive, i, warp = 1) => {
    if (!(i & 31)) {
      const w = (hz * warp * 2 * PI) / rate,
        k = sin(w) / (2 * q)
      a = sqrt(k / (1 + k))
      b = (2 * cos(w)) / (1 + k)
      c = (k - 1) / (1 + k)
    }
    const next = a * (drive - y) + b * u + c * v
    y = x
    x = drive
    v = u
    u = next
    l += limit * (next - l)
    r += limit * (l - r)
    return r
  }
}
// A field of overlapping micro-bends. Each fibre lets go at a different
// load. Bell-shaped forces excite the surface without digital edges.
function fibres(n, random) {
  const a = array(n)
  for (let i = 0; i < n; i += round(rate * (0.002 + 0.023 * random() ** 2))) {
    const w = rate * (0.0018 + 0.0055 * random()),
      strength = 0.25 + random() ** 3
    for (let j = max(0, i - round(3 * w)); j < min(n, i + 3 * w); j++) a[j] += strength * bell((i - j) / w)
  }
  return a
}
// Relative materials, footprint of the pressure accent and stereo spread.
//             stock   air  body    attack    decay    width
const materials = {
  lift: [0.98, 0.32, 0.37, 0.065, 0.119, 0.23],
  crease: [0.98, 0.12, 0.53, 0.011, 0.04, 0.13],
  flight: [0.3, 0.96, 0.46, 0.081, 0.116, 0.47],
  pass: [0.15, 0.98, 0.67, 0.104, 0.155, 0.57],
  trace: [0.74, 0.23, 0.14, 0.042, 0.079, 0.3],
  land: [0.85, 0.14, 0.82, 0.016, 0.056, 0.16],
  letter: [0.52, 0.08, 0.43, 0.012, 0.029, 0.08],
  release: [0.92, 0.6, 0.37, 0.055, 0.109, 0.37],
}
function gesture({ name, kind, start, peak, end, pan, gain }, buses) {
  const [stock, wind, weight, rise, decay, width] = materials[kind]
  const random = generator(name)
  const base = sampleAt(start),
    n = sampleAt(end) - base,
    center = sampleAt(peak) - base
  const contact = ['crease', 'land', 'letter'].includes(kind)
  const rush = kind === 'pass',
    etch = kind === 'trace',
    fold = kind === 'crease'
  const bright = name === 'light',
    size = 0.88 + 0.24 * random() + (kind === 'letter' ? 0.29 : 0)
  const grain = fibres(n, random),
    bend = mode(368, 2.3),
    scuff = mode(960, 1.1),
    tip = mode(2740, 1.35)
  const tooth = mode(4320, 1.6)
  const lip = mode(1060, 1.05),
    air = mode(302, 0.92),
    buffet = mode(158, 1.27)
  const hollow = mode(87, 2.3),
    wood = mode(194, 3.2),
    speckle = mode(33, 0.9)
  const draft = mode(455, 0.85),
    over = mode(1690, 1.1)
  const wet = [array(n), array(n), array(n)]
  const left = round(rate * (0.008 + 0.005 * random())),
    right = round(rate * (0.014 + 0.005 * random()))
  const side = pan < 0 ? -1 : 1,
    rumble = [0, 0, 0]
  const scale = gain * (kind === 'letter' ? 0.89 : etch ? 0.78 : 1)
  for (let i = 0; i < n; i++) {
    const t = (i - center) / rate,
      u = (i - center) / (i < center ? center : n - center)
    const motion = (1 - u * u) ** 3
    const focus = bell(t / (t < 0 ? rise : decay))
    const force = bell(t / (t < 0 ? 0.008 : 0.016))
    const a = (random() - 0.5) * 3.464,
      b = (random() - 0.5) * 3.464
    const texture = tanh(0.62 * grain[i])
    const rough = tanh(speckle(a, i))
    const depth = rush ? (bright ? ease(0.55 + u * 1.6) : 1 - ease(0.6 + u * 1.8)) : 1
    const pitch = size * (1.04 - (rush ? 0.39 : 0.18) * u + 0.058 * rough)
    const rub =
      0.55 * bend(a, i, pitch) +
      0.58 * scuff(b, i, pitch) +
      (0.25 + 0.31 * texture) * tip(a, i, pitch) +
      (0.05 + 0.25 * texture + (etch ? 0.14 : 0)) * tooth(b, i, pitch)
    // The pen brushes the surface in three passes. The centre pass leads.
    const contactFriction = (0.36 - 0.25 * ease(0.5 + t * 24)) * motion
    const nib = etch ? 0.47 + 0.44 * bell((u + 0.49) / 0.16) + 0.32 * bell((u - 0.47) / 0.15) : 1
    const unfolding =
      kind === 'release' ? 0.75 + 0.35 * bell((u + 0.32) / 0.11) + 0.33 * bell((u - 0.25) / 0.09) : 1
    const tension =
      motion * unfolding * (contact ? contactFriction + (fold ? 0.39 : 0.17) * bell(t / 0.105) : 0.63 * nib)
    const paper =
      stock *
      rub *
      ((0.6 + 0.85 * texture) * tension +
        (0.5 + 0.42 * texture) * focus +
        (contact ? (0.5 + 0.2 * texture) * force : 0))
    const edge = lip(b, i, pitch) * (0.1 + 0.21 * depth)
    const trail = air(a, i, pitch) * (0.39 + 0.28 * depth) + 0.57 * buffet(b, i, pitch) + edge
    const pressure = motion * (0.53 + 0.07 * rough) + 0.47 * focus
    const wings = wind * trail * pressure * (rush ? 0.82 + 0.23 * depth : 1)
    // A low, irregular displacement of the sheet and soft table. The short
    // pressure wave decays faster than the body, without a sustained pitch.
    const load = 0.83 * hollow(b, i, pitch) + 0.43 * wood(a, i, pitch)
    const resonance =
      weight *
      (load * ((contact ? 0.12 : 0.47) * motion + 0.63 * focus) +
        (contact ? 0.84 : 0.21) *
          sin(2 * PI * size * (124 * t - 270 * t * t)) *
          bell(t / (t < 0 ? 0.006 : 0.018)))
    const diffuse =
      width *
      ((0.64 * draft(a, i, pitch) + 0.28 * over(b, i, pitch)) *
        (contact ? 0.12 * motion + 0.58 * focus : pressure))
    const p = max(-0.96, min(0.96, pan + 0.56 * side * width * u))
    const dry = [paper, wings, resonance]
    const meet = contact ? 1 : 0.94 + 0.49 * bell(t / 0.013)
    // Air builds more rapidly before the maximum wing velocity.
    const gust = kind === 'flight' ? 0.73 + 0.27 * ease((t + 0.024) / 0.02) + 0.085 * rough * ease(t * 12) : 1
    // Early lateral reflections follow the moving source. The centre stays
    // stable in mono. The envelope closes before the next breath.
    const gate = ease(i / (0.035 * rate)) * ease((n - 1 - i) / (0.056 * rate))
    for (let channel = 0; channel < 3; channel++) {
      const v = wet[channel],
        bus = buses[channel]
      rumble[channel] += 0.0041 * (dry[channel] - rumble[channel])
      const drySignal = dry[channel] - rumble[channel]
      v[i] = drySignal
      const near = channel === 2 ? 0.33 : 1
      const spread = diffuse * (channel === 0 ? stock : channel === 1 ? wind : 0.06 * weight)
      const amp = gate * scale * meet * gust
      const g = p * near
      bus[0][base + i] +=
        amp *
        (sqrt(1 - g) * (drySignal + spread) + 0.117 * (v[i - left] ?? 0) - 0.059 * (v[i - 2 * right] ?? 0))
      bus[1][base + i] +=
        amp *
        (sqrt(1 + g) * (drySignal - spread) + 0.129 * (v[i - right] ?? 0) - 0.055 * (v[i - 2 * left] ?? 0))
    }
  }
}
function wav([l, r]) {
  const bytes = length * 6,
    b = Buffer.alloc(bytes + 44)
  b.write('RIFF')
  b.writeUInt32LE(bytes + 36, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(2, 22)
  b.writeUInt32LE(rate, 24)
  b.writeUInt32LE(rate * 6, 28)
  b.writeUInt16LE(6, 32)
  b.writeUInt16LE(24, 34)
  b.write('data', 36)
  b.writeUInt32LE(bytes, 40)
  for (let i = 0; i < length; i++) {
    b.writeIntLE(l[i], 44 + 6 * i, 3)
    b.writeIntLE(r[i], 47 + 6 * i, 3)
  }
  return b
}
export function foley() {
  const paper = stereo(),
    wings = stereo(),
    resonance = stereo(),
    mix = stereo()
  const buses = [paper, wings, resonance]
  for (const event of events) gesture(event, buses)
  // The three integer stems reconstruct the master exactly. Stereo-linked
  // soft headroom preserves the pan of large pressure changes.
  const gain = 0.304
  for (let i = 0; i < length; i++) {
    const h =
      gain *
      max(abs(paper[0][i] + wings[0][i] + resonance[0][i]), abs(paper[1][i] + wings[1][i] + resonance[1][i]))
    const factor = gain * full * (h > 0.44 ? (0.44 + 0.247 * tanh((h - 0.44) / 0.247)) / h : 1)
    for (const bus of buses)
      for (let c = 0; c < 2; c++) {
        const v = round(bus[c][i] * factor)
        bus[c][i] = v
        mix[c][i] += v
      }
  }
  return { paper: wav(paper), wings: wav(wings), resonance: wav(resonance), mix: wav(mix) }
}
