// Seeded, sample-free sound effects for the optional local export only.
import assert from 'node:assert/strict'
export function foley() {
  const output = {}
  const rate = 48000,
    duration = 22,
    N = rate * duration,
    full = 2 ** 23 - 1
  const { PI, sin, cos, sqrt, tanh, exp, round, abs, min, max } = Math
  const clamp = (x) => max(0, min(1, x))
  const interp = (a, b, t) => a + (b - a) * t
  const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
  const dB = (n) => 10 ** (n / 20)
  const track = () => [new Float64Array(N), new Float64Array(N)]
  const paper = track(),
    wings = track(),
    ui = track()
  let seed = 0x26fc6e2d
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const bipolar = () => 2 * random() - 1

  // Two bandpass cells per moving source. A constant-skirt biquad, normalized
  // by the event renderer, avoids unwanted DC when its center moves.
  function band() {
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0,
      b = 0,
      a1 = 0,
      a2 = 0
    return {
      tune(hz, q) {
        const w = (2 * PI * min(hz, 16500)) / rate
        const a = sin(w) / (2 * q)
        b = a / (1 + a)
        a1 = (2 * cos(w)) / (1 + a)
        a2 = (a - 1) / (a + 1)
      },
      run(x) {
        const y = b * (x - x2) + a1 * y1 + a2 * y2
        x2 = x1
        x1 = x
        y2 = y1
        y1 = y
        return y
      },
    }
  }

  // A single shaped pressure or surface event. dBu below is a relative
  // level. Width adds decorrelated air without cancelling the mono center.
  function sound(
    bus,
    time,
    length,
    dBu,
    f0,
    f1,
    q,
    p0,
    p1,
    peak = 0.5,
    width = 0.22,
    grain = 0.2,
    snap = false,
  ) {
    const size = round(length * rate),
      start = round(time * rate),
      mid = band(),
      side = band()
    let body = new Float64Array(size),
      sides = new Float64Array(size)
    let power = 0,
      jitter = 0,
      strength = 1,
      step = 0
    const attack = max(1, round(peak * size))
    for (let i = 0; i < size; i++) {
      const t = i / size
      if (i >= step) {
        strength = 1 + grain * bipolar()
        step = i + round((0.002 + random() * 0.013) * rate)
      }
      jitter += 0.015 * (strength - jitter)
      if (!(i & 15)) {
        const hz = f0 * (f1 / f0) ** smooth(t) * (0.925 + 0.075 * jitter)
        mid.tune(hz, q)
        side.tune(hz * 1.051, q * 0.92)
      }
      const envelope = snap
        ? min(i / attack, 1) *
          exp((-5.9 * max(i - attack, 0)) / size) *
          smooth((size - i) / min(60, 0.15 * size))
        : i < attack
          ? smooth(i / attack)
          : smooth((size - i) / (size - attack))
      const noise = bipolar() + (snap && i === 1 ? 5 : 0)
      const v = mid.run(noise) * jitter * envelope
      const h = side.run(bipolar()) * jitter * envelope
      body[i] = v
      sides[i] = h
      power += v * v
    }
    // Normalize bursts to a lower integrated level than air movements.
    const gain = (dB(dBu) * (snap ? 0.246 : 0.6)) / sqrt(max(1e-12, power / size))
    for (let i = 0; i < size; i++) {
      const pan = interp(p0, p1, smooth(i / size))
      const j = (start + i + N) % N
      bus[0][j] += (body[i] + sides[i] * width) * gain * sqrt(1 - pan)
      bus[1][j] += (body[i] - sides[i] * width) * gain * sqrt(1 + pan)
    }
  }

  function tick(bus, t, level, pan, hz = 1100, size = 0.042, q = 2.35) {
    sound(bus, t, size, level, hz, hz * 0.77, q, pan, pan, 0.034, 0.09, 0.17, true)
  }

  // Independent fibre pops cluster around the point of maximum tension.
  // Clusters diffuse irregularly across the sheet rather than firing in sync.
  function crinkles(center, length, level, pan, spread, count) {
    for (let i = 0; i < count; i++) {
      const u = (bipolar() + bipolar()) / 2
      const at = center + length * 0.5 * u
      const p = pan + spread * (0.57 * u + 0.43 * bipolar())
      const size = 0.007 + 0.016 * random()
      const h = 1250 + 5600 * random()
      const l = level - 6 * abs(u) - random() * 9
      tick(paper, at, l, p, h, size, 1 + 2.3 * random())
      if (random() < 0.45) tick(paper, at + 0.002 + random() * 0.006, l - 5, p, h * 0.79, size * 0.82, 1.7)
    }
  }
  function rub(center, length, level, p0, p1, recede = false) {
    const start = center - 0.53 * length
    sound(paper, start, length, level, 480, recede ? 270 : 1150, 1.07, p0, p1, 0.53, 0.22, 0.46)
    sound(
      paper,
      start + 0.02 * length,
      0.95 * length,
      level - 4,
      1660,
      recede ? 820 : 3250,
      0.79,
      p0,
      p1,
      0.52,
      0.32,
      0.61,
    )
    sound(paper, start + 0.04 * length, 0.87 * length, level - 12, 5000, 2900, 1.25, p0, p1, 0.53, 0.36, 0.67)
    crinkles(center, length, level + 1, (p0 + p1) / 2, 0.37, round(length * 84))
  }
  function fold(at, level, pan, open = false) {
    const dest = pan * 0.45
    rub(at - 0.077, 0.35, level - 8, pan, dest, open)
    crinkles(at - 0.016, 0.17, level - 2, dest, 0.21, 35)
    sound(paper, at - 0.076, 0.179, level - 2, 520, 185, 1.95, pan, dest, 0.41, 0.17, 0.3)
    tick(paper, at - 0.008, level + 2, pan, open ? 1200 : 1860, 0.049, 1.4)
    tick(paper, at + 0.007, level - 2, pan * 0.75, open ? 2800 : 3500, 0.032, 1.7)
    tick(paper, at + 0.005, level + 1, dest, 325, 0.081, 2.2)
    rub(at + 0.091, 0.208, level - 13, dest, pan * 0.73, true)
  }

  // Pressure under the fold, broadband wake and the short edge return.
  function pass(t, len, level, p0, p1, shape = 1) {
    sound(wings, t - 0.56 * len, len, level, 86 * shape, 156 * shape, 0.94, p0, p1, 0.57, 0.19, 0.17)
    sound(
      wings,
      t - 0.48 * len,
      0.85 * len,
      level - 2,
      550 * shape,
      165 * shape,
      1.46,
      p0,
      p1,
      0.53,
      0.36,
      0.26,
    )
    sound(
      wings,
      t - 0.42 * len,
      0.79 * len,
      level - 9,
      1640 * shape,
      620 * shape,
      0.85,
      p0,
      p1,
      0.51,
      0.39,
      0.34,
    )
  }
  function flap(t, level, pan, direction, stretch = 1) {
    const p0 = pan - direction * 0.22,
      p1 = pan + direction * 0.18
    pass(t, 0.51 * stretch, level, p0, p1, 1 + 0.07 * bipolar())
    sound(wings, t - 0.073 * stretch, 0.237 * stretch, level + 1, 405, 140, 1.7, p0, p1, 0.29, 0.19, 0.17)
    sound(wings, t - 0.18 * stretch, 0.314 * stretch, level - 5, 1400, 2420, 1.25, p0, pan, 0.55, 0.33, 0.42)
    sound(wings, t + 0.035 * stretch, 0.27 * stretch, level - 4, 560, 255, 1.45, pan, p1, 0.22, 0.28, 0.34)
    crinkles(t + 0.012, 0.15, level - 5, pan, 0.33, 16)
    tick(paper, t + 0.011, level - 1, pan, 992, 0.056, 1.42)
    rub(t + 0.087 * stretch, 0.17 * stretch, level - 11, p1, p0, true)
  }

  // Typing and confirmation sounds are noise-driven key and case resonances.
  function key(t, level, pan, hard = 1) {
    tick(ui, t, level - 1, pan, 2400 * hard, 0.024, 1.6)
    tick(ui, t + 0.002, level + 1, pan, 704 * hard, 0.045, 3.24)
    tick(ui, t + 0.003, level, pan, 230 * hard, 0.062, 2.8)
    tick(ui, t + 0.026, level - 7, pan, 1320 * hard, 0.021, 1.8)
  }

  // Circular room air crosses zero seconds with its envelope already open.
  for (let i = 0; i < 11; i++) {
    const pan = 0.18 * sin((2 * PI * i) / 11)
    sound(wings, 2 * i - 2, 4, -51, 190, 260, 0.7, pan, -pan, 0.5, 0.55, 0.24)
    sound(wings, 2 * i - 2, 4, -61, 1800, 1250, 0.88, -pan, pan, 0.48, 0.47, 0.18)
  }
  pass(0.51, 1.21, -30, 0.27, -0.08, 0.87)
  rub(0.61, 0.84, -32, 0.4, -0.14, true)
  rub(1.08, 0.4, -39, -0.15, 0.04)
  rub(1.74, 0.73, -33, -0.37, 0.02)
  fold(2.18, -25, -0.37)
  fold(2.463, -23, 0.27)
  rub(2.731, 0.48, -30, 0.29, -0.31)
  fold(3.054, -26, -0.12)
  rub(3.312, 0.39, -34, -0.19, -0.12, true)
  for (let i = 0; i < 3; i++) {
    const t = 3.386 + 0.076 * i
    sound(wings, t, 0.346, -35 - i, 1280 + 350 * i, 2880 + i * 450, 1.35, 0.02, 0.5, 0.44, 0.19, 0.17)
  }
  pass(3.695, 0.63, -31, -0.07, 0.47, 1.3)
  flap(4.6, -24, -0.34, -1, 0.98)
  flap(5.4, -23, -0.19, 1, 1.06)
  flap(6.21, -21, 0.08, 1, 0.94)
  pass(6.724, 0.93, -20, -0.18, 0.63, 0.69)
  sound(wings, 6.48, 0.49, -26, 2100, 395, 1.1, -0.26, 0.62, 0.53, 0.34, 0.19)
  tick(wings, 6.757, -21, 0.03, 105, 0.218, 2.1)

  for (const [i, t] of [7.087, 7.192, 7.253, 7.357, 7.491].entries())
    key(t, -27 + 2 * bipolar(), -0.2 + i * 0.087, 0.88 + 0.21 * random())
  sound(ui, 7.554, 0.25, -30, 1700, 890, 0.94, 0.29, 0.36, 0.62, 0.08, 0.52)
  tick(ui, 7.694, -23, 0.19, 370, 0.132, 3.9)
  tick(ui, 7.74, -27, 0.13, 223, 0.15, 3.24)
  for (const [i, pan] of [-0.24, 0.41].entries()) {
    sound(ui, 8.49 + i * 0.045, 0.34, -32, 690, 2780, 1.15, 0.28, pan, 0.47, 0.21, 0.29)
    tick(ui, 8.61 + i * 0.051, -30, pan, 1400, 0.039)
  }
  key(9.069, -23, 0.01, 1.25)
  tick(ui, 9.114, -30, 0.055, 3020, 0.043, 2.1)
  rub(9.948, 0.463, -31, 0.31, 0)
  pass(10.322, 1.025, -22, 0.46, -0.38, 0.9)
  rub(10.307, 0.531, -26, 0.41, -0.28, true)
  fold(10.646, -28, -0.33, true)
  rub(10.827, 0.245, -36, -0.22, 0.17)
  sound(ui, 10.76, 0.35, -39, 1720, 2090, 1.5, -0.44, -0.24, 0.36, 0.18, 0.21)
  key(12.05, -23, -0.22, 0.93)
  sound(ui, 12.038, 0.302, -31, 430, 2020, 1.15, -0.15, 0.42, 0.53, 0.3, 0.36)
  rub(12.265, 0.267, -33, 0.04, 0.43)
  tick(ui, 12.296, -28, 0.4, 1550, 0.037)
  pass(13.231, 0.736, -32, 0.032, -0.47, 1.39)
  rub(13.313, 0.492, -36, -0.05, -0.46, true)
  pass(13.82, 0.61, -32, 0.07, 0.27, 0.8)
  flap(14.12, -23, 0.03, -1, 0.88)
  flap(14.95, -25, -0.35, -1, 0.95)
  flap(15.94, -21, -0.07, 1, 1.27)
  flap(16.92, -22, 0.24, -1, 1.07)
  pass(16.293, 2.229, -29, -0.51, 0.53, 0.76)
  for (let i = 0; i < 10; i++) {
    const u = i / 9,
      t = 15.22 + i * 0.175 + random() * 0.036
    const p = 0.52 * sin(u * 2 * PI)
    sound(
      wings,
      t,
      0.18 + random() * 0.129,
      -36 + random() * 3,
      2110,
      741,
      1.35,
      p - 0.21,
      p + 0.16,
      0.57,
      0.39,
      0.45,
    )
    crinkles(t + 0.097, 0.143, -37, p, 0.2, 13)
  }
  pass(17.609, 0.642, -28, 0.032, -0.25, 1.14)
  rub(17.727, 0.341, -35, -0.2, 0.06)
  tick(paper, 17.88, -25, -0.08, 310, 0.121, 2.9)
  key(17.898, -27, 0.09, 0.87)
  flap(19.462, -27, -0.23, 1, 0.95)
  fold(19.814, -27, 0.21, true)
  rub(20.105, 0.47, -29, -0.29, 0.18)
  fold(20.382, -25, -0.17, true)
  rub(20.663, 0.39, -31, -0.19, 0.29, true)
  rub(21.185, 0.788, -34, 0.14, -0.11)
  pass(21.527, 1.37, -31, -0.25, 0.13, 0.78)
  rub(21.665, 0.703, -37, -0.06, 0.26, true)

  // First reflections. A circular send and short, dark, irregular stereo taps
  // give the three buses one shared space without clipping tails at the cut.
  function finish(bus) {
    const taps = [
      [0.0061, 0.102, 0.04],
      [0.0107, 0.07, 0.088],
      [0.0191, -0.046, 0.066],
      [0.0261, 0.06, -0.048],
      [0.0374, 0.042, 0.033],
      [0.0491, -0.033, -0.048],
      [0.072, 0.031, 0.025],
      [0.109, -0.017, 0.012],
      [0.148, 0.009, -0.012],
      [0.216, 0.008, 0.007],
    ]
    const room = new Float64Array(N)
    let lo = 0
    for (let i = -2048; i < N; i++) {
      const j = (i + N) % N
      lo += 0.23 * (0.5 * (bus[0][j] + bus[1][j]) - lo)
      room[j] = lo
    }
    for (const [delay, left, right] of taps) {
      const d = round(delay * rate)
      for (let j = 0; j < N; j++) {
        const v = room[(N + j - d) % N]
        bus[0][j] += left * v
        bus[1][j] += right * v
      }
    }
    for (const channel of bus) {
      let hp = 0,
        lp = 0
      for (let i = -8192; i < N; i++) {
        const j = (i + N) % N
        hp += 0.00514 * (channel[j] - hp)
        lp += 0.78 * (channel[j] - hp - lp)
        if (i >= 0) channel[i] = 0.236 * tanh(lp / 0.236)
      }
    }
  }
  const buses = { paper, wings, interface: ui }
  for (const [bus, level] of [
    [paper, 1.7],
    [wings, -1],
    [ui, 3.1],
  ]) {
    for (const channel of bus) for (let i = 0; i < N; i++) channel[i] *= dB(level)
    finish(bus)
  }
  let peak = 0
  for (let ch = 0; ch < 2; ch++)
    for (let j = 0; j < N; j++) peak = max(peak, abs(paper[ch][j] + wings[ch][j] + ui[ch][j]))
  const gain = dB(-3.2) / peak
  function wav(name, bus) {
    const bytes = N * 6
    const buf = Buffer.alloc(44 + bytes)
    buf.write('RIFF', 0)
    buf.writeUInt32LE(bytes + 36, 4)
    buf.write('WAVEfmt ', 8)
    buf.writeUInt32LE(16, 16)
    buf.writeUInt16LE(1, 20)
    buf.writeUInt16LE(2, 22)
    buf.writeUInt32LE(rate, 24)
    buf.writeUInt32LE(rate * 6, 28)
    buf.writeUInt16LE(6, 32)
    buf.writeUInt16LE(24, 34)
    buf.write('data', 36)
    buf.writeUInt32LE(bytes, 40)
    for (let i = 0; i < N; i++)
      for (let ch = 0; ch < 2; ch++) {
        const v = bus[ch][i]
        assert.ok(Number.isInteger(v) && abs(v) <= full)
        buf.writeIntLE(v, 44 + 6 * i + 3 * ch, 3)
      }
    output[name] = buf
  }
  const master = track()
  for (const [name, bus] of Object.entries(buses)) {
    for (let c = 0; c < 2; c++)
      for (let i = 0; i < N; i++) {
        bus[c][i] = round(bus[c][i] * gain * full)
        master[c][i] += bus[c][i]
      }
    wav(name, bus)
  }
  wav('mix', master)

  return output
}
