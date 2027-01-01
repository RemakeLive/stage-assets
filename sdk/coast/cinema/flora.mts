// SPDX-License-Identifier: MIT
import type { Environment } from './location.mjs'
import * as T from 'three'
import { seed as random } from '../../shared/geometry.mjs'

const { sin, cos, pow, PI } = Math
const tau = 2 * PI
const golden = 2.399963
const vector = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const radial = (a: number, r: number, y: number) => vector(cos(a) * r, y, sin(a) * r)
const offset = (origin: T.Vector3, a: number, r: number, y: number) => radial(a, r, y).add(origin)

// All plants are generated in place. Share one draw per surface type, including
// the distant thickets, without allocating an Object3D per blade or leaflet.
type Batch = ReturnType<typeof batch>
function batch(root: T.Group, name: string, roughness: number, map?: T.Texture) {
  const points: number[] = [],
    colours: number[] = [],
    indices: number[] = []
  function vertex(p: T.Vector3, c: T.Color, value = 1) {
    points.push(p.x, p.y, p.z)
    colours.push(c.r * value, c.g * value, c.b * value)
    return points.length / 3 - 1
  }
  function quad(a: number, b: number, c: number, d: number) {
    indices.push(a, b, c, c, b, d)
  }
  function triangle(a: number, b: number, c: number) {
    indices.push(a, b, c)
  }
  function finish() {
    if (!indices.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness, side: T.DoubleSide })
    if (map) {
      const uv = []
      for (let i = 0; i < points.length / 3; i += 4) uv.push(0, 0, 1, 0, 0, 1, 1, 1)
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      mat.map = map
      mat.alphaTest = 0.4
    }
    const m = new T.Mesh(g, mat)
    m.name = name
    m.castShadow = m.receiveShadow = true
    root.add(m)
  }
  return { vertex, triangle, quad, finish }
}

// Palm fronds bend progressively under their own weight. Each leaflet follows
// the local tangent for a short distance before sagging under gravity.
function frond(batch: Batch, origin: T.Vector3, angle: number, length: number, tilt: number, bend: number, lod: number, tint: T.Color, rand: () => number) {
  const { vertex, quad, triangle } = batch
  const count = [7, 15, 31][lod]
  const width = [0.45, 0.25, 0.128][lod]
  const twist = rand() - 0.5
  const axis = radial(angle, 1, 0)
  const side = radial(angle + PI / 2, 1, 0)
  function midrib(t: number) {
    const phi = tilt - t * bend
    const span = (length * (sin(tilt) - sin(phi))) / bend
    const y = (length * (cos(phi) - cos(tilt))) / bend
    return origin
      .clone()
      .addScaledVector(axis, span)
      .addScaledVector(side, t * t * twist)
      .add(vector(0, y, 0))
  }
  let a = 0, b = 0
  for (let j = 0; j <= count; j++) {
    const t = j / count
    const p = midrib(t)
    const w = (1 - 0.82 * t) * 0.046
    const c = vertex(p.clone().addScaledVector(side, w), tint, 0.65 + t)
    const d = vertex(p.clone().addScaledVector(side, -w), tint, 0.65 + t)
    if (j) quad(a, b, c, d)
    a = c
    b = d
    if (j === count) break
    for (const sign of [-1, 1]) {
      const u = (j + 0.24 * rand()) / count
      const angleAt = tilt - u * bend
      const tangent = axis.clone().multiplyScalar(cos(angleAt))
      tangent.y = sin(angleAt)
      const root = midrib(u)
      const len = length * (0.15 + 0.12 * rand()) * pow(sin(PI * (0.075 + 0.915 * u)), 0.52)
      const wind = 0.45 + 0.4 * u + 0.19 * rand()
      const curl = side.clone().multiplyScalar(sign * len * (0.58 + 0.32 * rand()))
      curl.addScaledVector(tangent, len * wind)
      curl.y -= len * (0.12 + 0.23 * rand() + twist * sign * 0.45)
      const tip = root.clone().add(curl)
      tip.y -= len * (0.39 + 0.51 * rand())
      const half = root.clone().addScaledVector(curl, 0.55)
      half.y -= 0.09 * len
      const breadth = width * (0.46 + rand() * 0.45)
      const light = (0.61 + 0.54 * rand()) * (0.82 + 0.27 * u)
      const l = vertex(root, tint, light * 0.62)
      const r = vertex(root.clone().addScaledVector(tangent, breadth), tint, light * 0.8)
      const end = vertex(tip, tint, light * 1.04)
      if (!lod) {
        triangle(l, r, end)
        continue
      }
      const m = vertex(half, tint, light * 1.17)
      const n = vertex(half.clone().addScaledVector(tangent, breadth * 0.86), tint, light * 0.87)
      quad(l, r, m, n)
      triangle(m, n, end)
    }
  }
}

function palm(wood: Batch, leaves: Batch, base: T.Vector3, height: number, dx: number, dz: number, lod: number, rand: () => number) {
  const bark = new T.Color('#85715a')
  const crown = base.clone().add(vector(dx, height, dz))
  const segments = [8, 16, 42][lod]
  const sides = [5, 7, 10][lod]
  const radius = 0.133 + height * 0.004
  let last: number[] = []
  const swing = rand() - 0.5
  function ring(t: number, r: number, light: number) {
    const p = base.clone().lerp(crown, t)
    const s = sin(t * PI)
    p.x += s * (dx * 0.18 + swing)
    p.z += s * dz * 0.32
    const row = []
    for (let i = 0; i < sides; i++) {
      const a = (i * tau) / sides
      row.push(
        wood.vertex(
          offset(p, a, r * (0.98 + 0.05 * rand()), 0.014 * sin(3 * a + t * 23)),
          bark,
          light * (0.69 + 0.47 * rand())
        )
      )
    }
    if (last.length)
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        wood.quad(last[i], row[i], last[j], row[j])
      }
    last = row
  }
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const r = radius * (1 - 0.22 * t + 0.6 * pow(1 - t, 10) + 0.56 * pow(t, 12))
    const tint = 0.72 + 0.36 * rand()
    ring(t, r, tint)
    if (lod === 2 && i !== segments) {
      ring(t + 0.72 / segments, r * 1.045, tint * 1.19)
      ring(t + 0.85 / segments, r * 0.956, tint * 0.46)
    }
  }
  const start = tau * rand(),
    count = [10, 14, 19][lod]
  for (let k = 0; k < count; k++) {
    const u = k / count
    const angle = start + k * golden + rand() * 0.31
    const tilt = -0.36 + u * 1.84 + 0.25 * rand()
    const len = (2.95 + 1.36 * rand()) * (0.73 + height * 0.029) * (0.79 + 0.25 * sin(PI * u))
    const colour = new T.Color(k < 2 ? '#977038' : '#355622')
    if (k >= 2) colour.lerp(new T.Color('#8fad39'), 0.58 * u * u + 0.19 * rand())
    frond(
      leaves,
      offset(crown, angle, 0.025, 0.67 * u - 0.23),
      angle,
      len,
      tilt,
      0.76 + rand() * 0.75,
      lod,
      colour,
      rand
    )
  }
}

// Build a small cutout cluster directly in linear colour. Individual leaves
// have a fold, a midrib and darkened undersides. Mips keep distant gaps stable.
function spray() {
  const n = 256
  const pixels = new Uint8Array(n * n * 4)
  const rand = random(813)
  for (let i = 0; i < 115; i++) {
    const angle = i * golden
    const r = rand() ** 0.61 * 96
    const x0 = n / 2 + r * cos(angle)
    const y0 = n / 2 + r * sin(angle)
    const turn = angle + rand() * 1.6 - 0.8
    const u = cos(turn),
      v = sin(turn)
    const len = 10 + rand() * 19
    const broad = 0.26 + rand() * 0.26
    const tone = (0.41 + 0.57 * rand()) * (1 - 0.38 * (1 - i / 115))
    for (let y = Math.floor(y0 - len); y <= y0 + len; y++)
      for (let x = Math.floor(x0 - len); x <= x0 + len; x++) {
        const a = ((x - x0) * u + (y - y0) * v) / len
        const b = ((x - x0) * v - (y - y0) * u) / (len * broad)
        if (a * a + Math.abs(b) ** 1.4 > 1) continue
        const value = tone * (0.65 + 0.18 * a + 0.19 * b + (Math.abs(b) < 0.065 ? 0.16 : 0))
        const j = 4 * (y * n + x)
        pixels[j] = pixels[j + 1] = value * 240
        pixels[j + 2] = value * 202
        pixels[j + 3] = 255
      }
  }
  const texture = new T.DataTexture(pixels, n, n)
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

// A shaded core behind the outer leaves keeps the canopy closed from above.
// Larger crowns occupy the back of the beach, smaller ones break its edge.
function thicket(leaves: Batch, sprays: Batch, p: T.Vector3, size: number, rand: () => number, light: boolean) {
  const { vertex, triangle, quad } = leaves
  const green = new T.Color('#284c1f').lerp(new T.Color('#7e9231'), rand() * 0.77)
  const radius = size * (0.63 + 0.43 * rand())
  const phase = rand() * tau
  const n = light ? 6 : 9
  const rows = []
  for (let j = 0; j < 3; j++) {
    const row = []
    for (let i = 0; i < n; i++) {
      const y = [-0.19, 0.61, 0.98][j] + 0.1 * rand()
      row.push(
        vertex(
          offset(p, (i * tau) / n, radius * ([0.58, 0.74, 0.37][j] + 0.14 * rand()), y * size),
          green,
          0.14 + 0.106 * j + 0.12 * rand()
        )
      )
    }
    if (j) for (let i = 0; i < n; i++) quad(rows[j - 1][i], row[i], rows[j - 1][(i + 1) % n], row[(i + 1) % n])
    rows.push(row)
  }
  const top = vertex(offset(p, 0, 0, size * 1.13), green, 0.45)
  for (let i = 0; i < n; i++) triangle(rows[2][(i + 1) % n], rows[2][i], top)
  const count = light ? 28 : 79
  for (let i = 0; i < count; i++) {
    const a = i * golden
    const t = (i + rand()) / count
    const azimuth = a + (rand() - 0.5) * 1.14
    const angle = t * 1.55 + (rand() - 0.5) * 0.71
    const uneven = 0.12 * cos(3 * a + phase) + 0.11 * sin(7 * a + phase)
    const centre = offset(
      p,
      a,
      radius * (0.94 - 0.66 * t * t) * (0.84 + 0.35 * rand() + uneven),
      size * (0.19 + t + 0.43 * uneven)
    )
    const halfSpan = radius * (light ? 0.61 : 0.38) * (0.85 + 0.34 * rand())
    const h = radial(azimuth + PI / 2, halfSpan, 0)
    const v = radial(azimuth, -halfSpan * sin(angle), halfSpan * cos(angle))
    const tone = (0.86 + 1.5 * t) * (0.69 + 0.71 * rand())
    const card = (x: number, y: number) =>
      sprays.vertex(centre.clone().addScaledVector(h, x).addScaledVector(v, y), green, tone * (1 + 0.27 * y))
    sprays.quad(card(-1, -1), card(1, -1), card(-1, 1), card(1, 1))
  }
}

function tuft(herbs: Batch, p: T.Vector3, h: number, c: T.Color, rand: () => number, light: boolean) {
  const { vertex, quad, triangle } = herbs
  for (let i = 0; i < (light ? 9 : 19); i++) {
    const a = i * golden,
      x = rand(),
      size = h * (0.4 + 0.7 * rand())
    const base = offset(p, a, 0.22 * h * x, -0.045)
    const extent = 0.2 + x * 0.59
    const mid = offset(base, a, size * extent * 0.44, size * (0.61 - 0.17 * x))
    const end = offset(base, a, size * extent, size * (1 - 0.59 * x))
    mid.x += 0.12 * h
    end.x += 0.35 * h
    const w = size * (light ? 0.091 : 0.048)
    const tint = 0.61 + rand() * 0.59
    const a0 = vertex(base, c, 0.21 * tint)
    const a1 = vertex(offset(base, a + PI / 2, w, 0), c, tint * 0.28)
    const a2 = vertex(mid, c, tint)
    const a3 = vertex(offset(mid, a + PI / 2, w * 0.74, 0), c, tint * 0.95)
    quad(a0, a1, a2, a3)
    triangle(a2, a3, vertex(end, c, tint * 1.44))
  }
}

export function flora({ id, light, seed, bed, shore }: Environment) {
  const root = new T.Group()
  root.name = 'Coastal vegetation'
  const wood = batch(root, 'Coconut trunks', 0.96)
  const leaves = batch(root, 'Broadleaf canopy', 0.76)
  const herbs = batch(root, 'Beach grass', 0.91)
  const place = (x: number, d: number) => {
    const z = shore(x) - d
    return vector(x, bed(x, z), z)
  }
  const tropical = id === 'cove'
  const sparse = id === 'basalt'
  if (tropical) {
    const sprays = batch(root, 'Rainforest sprays', 0.83, spray())
    // Same clearings, trunk positions and crown heights in both tiers.
    const palms = [
      [-5, 7.6, 7.25, 2.5, 3.4],
      [-2.4, 9.3, 10.2, 0.9, 1.9],
      [2.5, 6.8, 5.7, 1.6, 3.9],
      [7.2, 10.8, 9.9, -1.3, 0.7],
      [9.3, 8.7, 10.4, 0.3, 3.1],
      [14.2, 7.4, 6.1, 2.4, 2.9],
      [15.5, 10.2, 10.7, -1.5, 2.2],
      [18.3, 12, 7.5, 0.8, 1.9],
      [23, 9, 9.1, 1.3, 3.5],
    ]
    const positions = random(seed + 2519)
    for (let i = 0; i < 42; i++) {
      const x = positions() * 107 - 38
      palms.push([x, 12 + positions() * 18, 6 + 5 * positions(), positions() * 4 - 2, 1 + positions() * 2])
    }
    palms.forEach(([x, d, h, dx, dz], i) => {
      const lod = i < 6 ? (light ? 1 : 2) : i < 9 || (Math.abs(x) < 20 && !light && i < 31) ? 1 : 0
      const base = place(x, d)
      base.y -= 0.3
      palm(wood, leaves, base, h, dx, dz, lod, random(seed + 1747 * i))
    })
    const cover = random(seed + 253)
    for (let i = 0; i < (light ? 194 : 367); i++) {
      const x = cover() * 123 - 47
      const d = 10 + pow(cover(), 1.2) * 35 + 2 * sin(x * 0.54)
      thicket(
        leaves,
        sprays,
        place(x, d),
        (0.78 + cover() * 0.75) * Math.min(5.2, 0.152 * d) * (light ? 1.19 : 1),
        random(seed + 9121 * i),
        light
      )
    }
    sprays.finish()
  }
  const scatter = random(seed + 837)
  const groups = sparse ? 85 : tropical ? 123 : 350
  const tint = new T.Color(sparse ? '#796438' : tropical ? '#54702b' : '#717338')
  const straw = new T.Color(sparse ? '#ba944d' : '#caa560')
  for (let i = 0; i < groups; i++) {
    const x = scatter() * 86 - 33
    const d = 7 + pow(scatter(), 1.5) * (tropical ? 7 : 18) + 1.8 * sin(x * 0.5)
    const h = 0.26 + 0.6 * scatter()
    const colour = tint.clone().lerp(straw, scatter() ** 2)
    const rand = random(seed + 971 * i)
    for (let j = 0; j < (light ? 4 : tropical ? 6 : 9); j++)
      tuft(herbs, place(x + rand() * 2, d + rand() * 1.4), h * rand() + 0.13, colour, rand, light)
  }
  for (const b of [wood, leaves, herbs]) b.finish()
  return root
}
