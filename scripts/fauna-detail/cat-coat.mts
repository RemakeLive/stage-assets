// SPDX-License-Identifier: MIT
// Original CC0 mackerel coat. Chart coordinates are in pixels of the hero atlas.
// First/last columns of a wrapped chart meet on the underside or back.
import * as T from 'three'

const charts: Record<string, number[]> = {
  face: [0, 0, 1024, 296],
  body: [0, 296, 512, 480],
  tail: [512, 296, 152, 480],
  fore: [664, 296, 160, 480],
  hind: [824, 296, 200, 480],
  ear: [0, 776, 272, 248],
  eye: [272, 776, 248, 248],
  toe: [520, 776, 504, 248],
}
const gap = 8
export function chartUV(name: string, u: number, v: number): [number, number] {
  const [x, y, w, h] = charts[name]
  return [(x + gap + (w - gap * 2) * u) / 1024, (y + gap + (h - gap * 2) * v) / 1024]
}
const { abs, sin, cos, sqrt, floor, PI, max, min, exp } = Math
const clamp = (a: number) => max(0, min(1, a))
const lerp = (a: number, b: number, n: number) => a + (b - a) * n
const mix = (a: number[], b: number[], n: number) => [
  lerp(a[0], b[0], n),
  lerp(a[1], b[1], n),
  lerp(a[2], b[2], n),
]
const scale = (a: number[], n: number) => [a[0] * n, a[1] * n, a[2] * n]
function ease(a: number, b: number, t: number) {
  const s = clamp((t - a) / (b - a))
  return s * s * (3 - 2 * s)
}
const line = (d: number, w: number) => ease(w * 1.58, w * 0.46, abs(d))
const gaussian = (x: number) => exp(-x * x)

function grain(seed: number) {
  function hash(x: number, y: number) {
    let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x1b873593) ^ seed
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1
  }
  return (x: number, y: number) => {
    const i = floor(x),
      j = floor(y),
      u = x - i,
      v = y - j
    return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v)
  }
}

// Same base / marking / accent / bib order as the Pet Studio recipe.
export const tabby = ['#b38e69', '#302421', '#895a39', '#fff3d9']
export function coat(
  seed: number,
  compact: boolean,
  palette: string[],
  iris: string,
  tuxedo: boolean,
  legs: Record<string, (u: number, v: number) => number[]>,
) {
  const N = compact ? 512 : 1024,
    n = grain(seed)
  const [honey, ink, amber, ivory, green] = [...palette, iris].map((color) => {
    const hex = new T.Color(color).getHex()
    return [hex >>> 16, (hex >> 8) & 255, hex & 255]
  })
  const rgba = new Uint8Array(N * N * 4),
    rough = new Uint8Array(N * N * 4)
  function pigment(chart: string, u: number, v: number, w: number, h: number): [number[], number] {
    if (chart === 'body') u = 0.5 + abs(u - 0.5)
    const a = (u - 0.5) * 2 * PI,
      c = cos(a),
      s = sin(a),
      X = u * w,
      Y = v * h
    // Correlated guard hairs oriented along each chart's growth direction.
    let dx = 0,
      dy = 1
    if (chart === 'body') {
      dx = 0.64 * s
      dy = 0.86
    }
    if (chart === 'face') {
      dx = sin(a * 1.6)
      dy = (v - 0.4) * 1.6
    }
    const length = max(0.1, sqrt(dx * dx + dy * dy))
    dx /= length
    dy /= length
    const g =
      0.36 * n(0.85 * X, 0.85 * Y) +
      0.31 * n(0.85 * (X + dx), 0.85 * (Y + dy)) +
      0.25 * n(0.85 * (X + 2 * dx), 0.85 * (Y + 2 * dy)) +
      0.18 * n(0.85 * (X + 3 * dx), 0.85 * (Y + 3 * dy))
    const mottling = n(19 * c + 11 * s, 24 * v)
    const t = v + 0.012 * g + 0.007 * mottling
    const lint = 1 + 0.4 * g + 0.065 * mottling + 0.035 * n(X * 0.18, Y * 0.18)
    let color = honey
    if (chart === 'eye') {
      const x = (u - 0.5) * 2,
        y = (v - 0.5) * 2,
        r = sqrt(x * x + y * y),
        theta = Math.atan2(y, x)
      const stria = n(77 * theta, r * 9) * 0.19 + n(155 * theta, r * 3) * 0.13
      const pupil = abs(x) / 0.31 + (y / 0.92) ** 2
      color = mix([191, 132, 51], green, ease(0.15, 0.63, r))
      color = scale(color, 0.97 + stria - 0.48 * y - 0.28 * gaussian((r - 0.82) / 0.15))
      color = mix(color, [12, 18, 17], ease(0.87, 0.97, r))
      return [mix(color, [6, 9, 13], ease(1.035, 0.965, pupil)), 39]
    }
    if (tuxedo && chart !== 'ear') {
      const m = abs(a) * 55 + g * 2.4,
        y = 234 + 94 * t
      const base = mix(honey, ink, 0.28 + 0.13 * mottling + 0.31 * c)
      let bib = 0
      if (chart === 'face') bib = ease(4, -3, m - 4 - 0.0019 * (293 - y) ** 3) * ease(296, 285, y)
      if (chart === 'body')
        bib =
          ease(-0.43, -0.56, c + 0.075 * g + 0.085 * mottling + 0.12 * sin(t * 24)) * ease(0.67, 0.4, t)
      if (chart === 'fore' || chart === 'hind') bib = ease(0.32, 0.28, t - 0.05 * c - 0.03 * s)
      if (chart === 'toe') bib = 1
      color = mix(base, ivory, bib)
    } else if (chart === 'face') {
      // Distances around the skull are converted to approximate millimetres
      // for the M, pale eyeliner, cheek sweeps and bifurcating nose bridge.
      const m = abs(a) * 55 + g * 2.3,
        y = 234 + v * 94 + 1.9 * g + 0.85 * mottling
      const ex = m - 21,
        ey = y - 281 - 0.18 * ex
      const e = sqrt((ex / 11.4) ** 2 + (ey / 8.6) ** 2)
      color = mix(honey, amber, 0.74 * gaussian(m / 14) * gaussian((y - 273) / 20))
      const brow = line(m - 6 - 0.1 * (y - 307), 3.4) * ease(298, 311, y)
      const mLine = line(m - 17 + 0.68 * (y - 297), 2.1) * ease(295, 299, y) * ease(318, 308, y)
      const wing = line(m - 20 - (y - 302) * 0.38, 3.5) * ease(299, 306, y)
      const cap = line(m - 31 - (y - 304) * 0.65, 3.7) * ease(296, 314, y)
      const flick =
        line(ey + 2 + 0.08 * max(0, m - 36) + 2 * sin(0.11 * m), 1.94) *
        ease(28, 36, m) *
        ease(103, 68, m)
      const cheek =
        line(y - 257 - 0.21 * m - 3 * sin(0.055 * m + 1.7), 3.6) * ease(16, 32, m) * ease(114, 70, m)
      const jaw = line(y - 238 - 0.29 * m + 3 * sin(0.063 * m), 3.1) * ease(32, 44, m) * ease(115, 76, m)
      const blaze = line(m - 14 + 0.34 * (281 - y), 1.45) * ease(260, 276, y) * ease(282, 278, y)
      const stripes = max(
        brow,
        mLine,
        wing,
        cap,
        flick,
        cheek,
        jaw,
        blaze,
        0.8 * line(sin(m * 0.134 + 0.03 * y), 0.48) * ease(88, 98, m),
      )
      color = mix(color, ivory, 0.81 * line(e - 1.39, 0.41))
      color = mix(color, ivory, max(ease(261, 252, y), gaussian((y - 254) / 10) * ease(36, 19, m)))
      color = mix(color, ink, max((0.82 + 0.12 * mottling) * stripes, ease(1.23, 1, e)))
    } else if (chart === 'body') {
      const flank = (1 - c) / 2
      const bend =
        t +
        (0.039 - 0.16 * ease(0.71, 0.31, t)) * flank +
        0.009 * sin(t * 38 + 4 * flank) +
        0.013 * sin(t * 22 - 7 * flank)
      const bars =
        line(sin(PI * 15 * bend), 0.55 + 0.18 * sin(23 * bend + 0.8)) *
        ease(0.91, 0.58, flank + 0.11 * sin(t * 39))
      const broken = 0.4 + 0.56 * ease(-0.6, 0.36, n(bend * 30, flank * 13))
      color = mix(honey, amber, 0.68 * ease(0.59, 0.02, flank))
      color = mix(color, ink, max(bars * broken, 0.95 * ease(0.075, 0.009, flank)))
      color = mix(color, ivory, ease(0.59, 0.995, flank + 0.037 * mottling + 0.055 * g))
      const ruff = mix(honey, ink, 0.77 * line(sin((t + 0.04 * flank) * PI * 12), 0.55))
      color = mix(
        color,
        mix(ruff, ivory, ease(0.44, 0.82, flank + 0.025 * sin(t * 22) + 0.048 * g)),
        ease(0.32, 0.18, t),
      )
    } else if (chart === 'tail') {
      color = mix(honey, amber, 0.29 + 0.19 * c)
      color = mix(
        color,
        ink,
        max(line(sin(t * PI * 10 + 0.35 * s + 0.18 * sin(t * 22)), 0.65), ease(0.84, 0.89, t)),
      )
    } else if (chart === 'fore' || chart === 'hind') {
      const wave = t + 0.035 * s + 0.018 * sin(t * 18 + 2 * s)
      const bands = line(sin(wave * PI * 8), 0.61) * ease(0.13, 0.38, t) * ease(1, 0.73, t)
      color = mix(honey, ink, bands * (0.72 + 0.17 * mottling))
      color = mix(color, ivory, ease(0.23, 0.15, t - 0.03 * c))
    } else if (chart === 'ear') {
      const pink = mix([98, 47, 46], [238, 155, 149], ease(0.12, 0.8, t))
      color = mix(honey, ink, 0.64 * ease(0.16, 0.9, t))
      color = mix(color, ivory, 0.75 * ease(0.09, 0.49, c + 0.14 * g))
      color = mix(color, pink, ease(0.39, 0.72, c + 0.21 * g) * ease(0.97, 0.73, t))
    } else color = ivory
    const rgb = scale(color, lint),
      roughness = Math.round(210 + g * 38)
    if (legs[chart] && v > 0.51) {
      const [x, y, amount] = legs[chart](u, v)
      if (amount > 0) {
        const [torso, r] = pigment('body', x, y, charts.body[2], charts.body[3])
        return [mix(rgb, torso, amount), Math.round(lerp(roughness, r, amount))]
      }
    }
    return [rgb, roughness]
  }
  for (const [name, [x, y, w, h]] of Object.entries(charts)) {
    for (let j = (y * N) / 1024; j < ((y + h) * N) / 1024; j++)
      for (let i = (x * N) / 1024; i < ((x + w) * N) / 1024; i++) {
        let u = (((i + 0.5) * 1024) / N - x - gap) / (w - 2 * gap)
        const v = clamp((((j + 0.5) * 1024) / N - y - gap) / (h - 2 * gap))
        u = name === 'eye' ? clamp(u) : u - floor(u)
        const [rgb, r] = pigment(name, u, v, w, h),
          p = 4 * (j * N + i)
        for (let k = 0; k < 3; k++) rgba[p + k] = min(255, max(0, Math.round(rgb[k])))
        rgba[p + 3] = rough[p] = rough[p + 2] = rough[p + 3] = 255
        rough[p + 1] = r
      }
  }
  function tex(data: Uint8Array, label: string) {
    const t = new T.DataTexture(data, N, N)
    t.name = (tuxedo ? 'Tuxedo ' : 'Tabby ') + label
    t.minFilter = T.LinearMipMapLinearFilter
    t.magFilter = T.LinearFilter
    t.generateMipmaps = true
    t.needsUpdate = true
    return t
  }
  const map = tex(rgba, 'guard hairs and iris')
  map.colorSpace = T.SRGBColorSpace
  // Differentiate the directional guard-hair field on the padded charts.
  // Use a lower frequency for the normal map and keep the wet iris smooth.
  const width = N / 2,
    normal = new Uint8Array(width * width * 4)
  const height = (x: number, y: number) =>
    rough[4 * (min(N - 1, max(0, y)) * N + min(N - 1, max(0, x))) + 1]
  for (let y = 0; y < width; y++)
    for (let x = 0; x < width; x++) {
      const i = 4 * (y * width + x),
        u = x * 2,
        v = y * 2
      const strength = height(u, v) > 120 ? 0.66 : 0
      const dx = clamp(0.5 + ((height(u - 1, v) - height(u + 1, v)) * strength) / 256)
      const dy = clamp(0.5 + ((height(u, v - 1) - height(u, v + 1)) * strength) / 256)
      normal[i] = min(252, Math.round(dx * 64) * 4)
      normal[i + 1] = min(252, Math.round(dy * 64) * 4)
      normal[i + 2] = 255
      normal[i + 3] = 255
    }
  const normalMap = new T.DataTexture(normal, width, width)
  normalMap.needsUpdate = true
  return { map, normalMap, roughnessMap: tex(rough, 'micro roughness') }
}
