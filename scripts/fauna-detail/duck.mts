// Original CC0 Anas platyrhynchos in breeding plumage. Coordinates are mm
// until written to the mesh. No third-party mesh, image or image sampling.
// Field references for proportions, plumage landmarks and the speculum:
// https://www.allaboutbirds.org/guide/Mallard/id
// https://www.nzbirdsonline.org.nz/assets/95597/1691920395-029_mallard.pdf (bill, tarsus)
// https://commons.wikimedia.org/wiki/File:Male_Anas_platyrhynchos_breeding_plumage_side_portrait_retusche.jpg
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, abs, exp, PI, sqrt, floor, max, min } = Math
const TAU = 2 * PI
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const clamp = (x: number) => min(1, max(0, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const tint = (a: number[], b: number[], t: number) => a.map((x, i) => mix(x, b[i], clamp(t)))
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const bell = (x: number) => exp(-x * x)
const rgb = (color: T.ColorRepresentation) =>
  new T.Color(color)
    .convertLinearToSRGB()
    .toArray()
    .map((c) => c * 255)

// Interpolated section curves around the bend of the neck. A single continuous
// surface from vent through nape and forehead avoids intersecting head spheres.
// ventral Z, ventral Y, dorsal Z, dorsal Y, half breadth
const plumage = [
  [-188, 138, -188, 139, 1],
  [-183, 123, -181, 150, 23],
  [-168, 106, -163, 164, 40],
  [-144, 91, -139, 175, 52],
  [-106, 78, -105, 191, 64],
  [-62, 66, -67, 205, 73],
  [-13, 61, -25, 213, 78],
  [35, 65, 16, 217, 78],
  [82, 76, 50, 215, 73],
  [119, 94, 74, 212, 64],
  [143, 120, 84, 215, 54],
  [154, 153, 88, 224, 44],
  [151, 183, 90, 234, 36],
  [144, 205, 91, 244, 31],
  [141, 223, 92, 257, 30],
  [146, 234, 93, 274, 34],
  [160, 238, 101, 292, 39],
  [176, 241, 119, 304, 40],
  [183, 244, 142, 307, 36],
  [186, 248, 162, 302, 28],
  [188, 252, 179, 290, 18],
  [189, 255, 187, 277, 11],
  [189, 258, 191, 264, 0.6],
]
function curve(p: number[][], t: number) {
  const i = floor(t),
    s = t - i,
    last = p.length - 1
  const a = p[max(0, i - 1)],
    b = p[i],
    c = p[min(i + 1, last)],
    d = p[min(i + 2, last)]
  return b.map(
    (v, j) =>
      v +
      s *
        0.5 *
        (c[j] - a[j] + s * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + s * (-a[j] + 3 * v - 3 * c[j] + d[j]))),
  )
}
function body(u: number, t: number, width: number, lift = 0) {
  const [z, y, Z, Y, w] = curve(plumage, t),
    s = sin(u * TAU),
    c = cos(u * TAU)
  const l = Math.hypot(Y - y, Z - z),
    f = 0.5 - 0.5 * c
  const face = bell((t - 17) / 1.6) * bell((c - 0.32) / 0.46)
  const orbit = bell((t - 17.9) / 0.75) * bell((c + 0.025) / 0.24)
  return vec(
    s * (w * (1 + (width - 1) * smooth(14, 7, t)) + face * 2 - orbit * 2 + lift),
    mix(y, Y, f) - (c * lift * (Y - y)) / l,
    mix(z, Z, f) - (c * lift * (Z - z)) / l,
  )
}

// Generate albedo and an actual tangent-space gradient from the vane relief.
// Wrapped U samples bracket the ventral seam. Green and blue store roughness
// and the glTF dielectric metallic factor respectively in a shared texture.
function maps(
  label: string,
  w: number,
  h: number,
  paint: (x: number, y: number) => [number[], number, number, number?],
  pbr = false,
) {
  const pixels = new Uint8ClampedArray(w * h * 4)
  const relief = new Float32Array(w * h)
  const surface = pbr ? new Uint8ClampedArray((w * h) / 4) : null
  const normal = new Uint8ClampedArray(w * h * 4)
  const q = (x: number) => 2 * Math.round(x * 0.5)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const [c, brightness, height, rough = 208] = paint((x + 0.5) / w, (y + 0.5) / h)
      pixels.set([c[0] * brightness, c[1] * brightness, c[2] * brightness, 255], i * 4)
      // Gloss varies over much broader areas than color and relief.
      if (surface && !(x % 4) && !(y % 4)) surface.set([255, rough, 0, 255], (y * w) / 4 + x)
      relief[i] = height
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const a = relief[x ? i - 1 : i + w - 1] - relief[x === w - 1 ? i - w + 1 : i + 1]
      const b = relief[y ? i - w : i] - relief[y === h - 1 ? i : i + w]
      const m = 127 / Math.hypot(a, b, 1)
      normal.set([128 + q(a * m), 128 + q(b * m), 128 + q(m), 255], 4 * i)
    }
  function texture(bytes: Uint8ClampedArray, name: string, scale = 1) {
    const t = new T.DataTexture(new Uint8Array(bytes.buffer), w / scale, h / scale)
    t.name = label + ' ' + name
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.needsUpdate = true
    return t
  }
  const map = texture(pixels, 'albedo')
  map.colorSpace = T.SRGBColorSpace
  return {
    map,
    normalMap: texture(normal, 'normal'),
    ...(pbr ? { roughnessMap: texture(surface!, 'roughness', 4) } : {}),
  }
}
function plumageMaps(size: number, rnd: () => number, emerald: number[], bib: number[]) {
  return maps(
    'Mallard contour feathers',
    size,
    size,
    (u, v) => {
      const t = 22 * v,
        c = cos(u * TAU),
        noise = rnd() - 0.5
      const row = v * 55 + 0.18 * cos(u * TAU * 9) + 0.05 * cos(u * TAU * 18)
      const s = u * 36 + floor(row) * 0.5
      const edge = s - floor(s) - 0.5
      const curve = row - floor(row) + edge * edge * 1.3
      const barb = sin(TAU * (s * 7 + curve * 2 + noise * 0.4))
      const grain = barb * 0.35 + noise
      const lacing = bell((curve - 0.89) / 0.076)
      const ripples = sin(
        TAU * (t * 6.7 + 0.26 * sin(TAU * u * 17 + t * 1.2) + 0.15 * sin(u * TAU * 39) + 0.08 * grain),
      )
      const flank = smooth(0.95, 0.3, c) * smooth(-0.75, -0.39, c)
      const back = smooth(-0.26, -0.84, c)
      const front = smooth(8.3, 9.3, t + 0.67 * c + grain * 0.23 + 0.1 * cos(u * TAU * 14))
      const rump = smooth(4.0, 3.55, t - c * 1.4 + 0.14 * grain)
      const collar = t - 1.1 * c + 0.35 + 0.025 * cos(u * TAU * 12) + 0.065 * grain
      const head = smooth(12.82, 13.06, collar)
      const ring = smooth(12.7, 12.89, collar) * smooth(13.57, 13.34, collar) * smooth(-1, -0.8, c)
      const mask = bell((t - 17.88) / 1.28) * bell((c + 0.02) / 0.46)
      let col = tint([228, 219, 204], [188, 179, 166], flank)
      col = tint(col, [98, 79, 61], back)
      col = tint(col, [24, 25, 33], rump)
      col = tint(col, bib, front)
      const jade = tint(emerald, [16, 46, 64], 0.53 - 0.45 * cos(t * 1.9 + c * 3))
      col = tint(col, tint(jade, [18, 21, 28], max(mask, smooth(18.6, 20.7, t)) * 0.9), head)
      col = tint(col, [248, 243, 221], ring)
      const markings = flank * (1 - front) * (1 - rump)
      const shine = 0.04 * cos(41 * u * TAU + 2 * t) + 0.035 * sin(t * 39 + cos(23 * TAU * u))
      return [
        col,
        1 +
          0.16 * grain -
          0.115 * lacing * (1 - 0.77 * head) +
          0.065 * ripples * markings +
          shine * (0.3 + 0.2 * head + front * 0.3),
        0.115 * grain - 0.115 * lacing * (1 - 0.77 * head) + 0.042 * ripples * markings,
        211 - 92 * head + 18 * grain + 29 * ring,
      ]
    },
    true,
  )
}

function surface(
  cols: number,
  rows: number,
  point: (u: number, v: number) => T.Vector3,
  reverse = false,
  join = false,
) {
  const p = [],
    uv = [],
    idx = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const a = j * (cols + 1) + i,
        b = a + 1,
        c = a + cols + 1,
        d = c + 1
      const pos = point(i / cols, j / rows)
      p.push(pos.x * 0.001, pos.y * 0.001, pos.z * 0.001)
      uv.push(i / cols, j / rows)
      if (j < rows && i < cols) {
        if (reverse) idx.push(a, c, b, b, c, d)
        else idx.push(a, b, c, b, d, c)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  if (join) {
    const n = g.attributes.normal
    for (let i = 0; i <= rows * (cols + 1); i += cols + 1) {
      const v = vec()
        .fromBufferAttribute(n, i)
        .add(vec().fromBufferAttribute(n, i + cols))
        .normalize()
      n.setXYZ(i, v.x, v.y, v.z)
      n.setXYZ(i + cols, v.x, v.y, v.z)
    }
  }
  return g
}

export function build({
  seed = 17,
  lod = 'hero',
  girth = 1,
  headColor = '#08764b',
  breastColor = '#623521',
} = {}) {
  let state = seed >>> 0
  const rnd = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const detail = lod !== 'compact',
    n = (a: number, b: number) => (detail ? a : b)
  const width = Math.min(1.09, Math.max(0.91, girth))
  const mat = (name: string, color: T.ColorRepresentation, roughness = 0.65, extra = {}) =>
    new T.MeshStandardMaterial({ name, color, roughness, ...extra })
  const group = (base: T.Object3D | null, name: string, x = 0, y = 0, z = 0) => {
    const g = new T.Group()
    g.name = name
    g.position.set(x, y, z).multiplyScalar(0.001)
    if (base) base.add(g)
    return g
  }
  const add = (base: T.Object3D, name: string, m: T.Material, ...geos: T.BufferGeometry[]) => {
    const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos)
    const { x, y, z } = base.position
    geo.translate(-x, -y, -z)
    const mesh = new T.Mesh(geo, m)
    mesh.name = name
    base.add(mesh)
    return mesh
  }
  const ell = (p: T.Vector3, x: number, y: number, z: number, ax = 0, ay = 0, az = 0) => {
    const g = new T.SphereGeometry(0.001, n(20, 12), n(12, 7))
    // Three's polar seam has two unreferenced vertices with UV outside
    // [0,1]. Remove them before computing tangent frames for the GLB.
    const skip = n(20, 12),
      last = g.attributes.position.count - 1 - skip
    for (const [key, attribute] of Object.entries(g.attributes)) {
      const { array, itemSize: k } = attribute
      const clipped = new Float32Array(array.length - 2 * k)
      clipped.set(array.subarray(0, skip * k))
      clipped.set(array.subarray((skip + 1) * k, last * k), skip * k)
      clipped.set(array.subarray((last + 1) * k), (last - 1) * k)
      g.setAttribute(key, new T.BufferAttribute(clipped, k))
    }
    g.index!.array = g.index!.array.map((i) => i - Number(i > skip) - Number(i > last))
    return g
      .scale(x, y, z)
      .rotateX(ax)
      .rotateY(ay)
      .rotateZ(az)
      .translate(p.x * 0.001, p.y * 0.001, p.z * 0.001)
  }
  const tube = (
    path: T.Vector3[],
    radius: number | ((v: number) => number),
    rings = n(14, 8),
    sides = n(8, 5),
  ) => {
    const line = new T.CatmullRomCurve3(path)
    const frames = line.computeFrenetFrames(rings, false)
    return surface(
      sides,
      rings,
      (u, v) => {
        const i = Math.round(v * rings),
          r = typeof radius === 'number' ? radius : radius(v)
        return line
          .getPointAt(v)
          .addScaledVector(frames.normals[i], r * cos(u * TAU))
          .addScaledVector(frames.binormals[i], r * sin(u * TAU))
      },
      false,
      true,
    )
  }
  const root = group(null, 'Mallard · breeding drake')
  const coat = mat(
    'Contour plumage · jade and chestnut',
    0xffffff,
    1,
    plumageMaps(n(1024, 512), rnd, rgb(headColor), rgb(breastColor)),
  )
  add(
    root,
    'Nape, breast and vermiculated flanks',
    coat,
    surface(n(80, 42), n(110, 57), (u, v) => body(u, 22 * v, width), false, true),
  )

  const bill = group(root, 'Bill', 0, 253, 185)
  const horn = mat(
    'Keratin · ochre',
    0xffffff,
    0.41,
    maps('Bill', 128, 128, (u, v) => {
      const h = cos(u * TAU),
        noise = rnd() - 0.5
      const yellows = tint(
        [240, 178, 29],
        [239, 204, 82],
        smooth(0.26, 0.72, v) * smooth(-0.22, -0.94, h),
      )
      const col = tint(yellows, [168, 94, 24], smooth(0.28, 0.95, h))
      const tip = smooth(0.8, 0.99, v) * smooth(0.26, -0.1, h)
      return [
        tint(col, [101, 85, 51], tip),
        1 + noise * 0.096 - 0.19 * bell((abs(u - 0.5) - 0.084) / 0.034) * bell((v - 0.305) / 0.051),
        0.07 * noise,
      ]
    }),
  )
  const keratin = maps('Keratin', 64, 64, (u, v) => {
    const grain = 0.065 * cos(TAU * u * 13 + 0.4 * sin(v * 15)) + 0.1 * (rnd() - 0.5)
    return [[236, 227, 219], 1 + grain, 0.58 * grain]
  })
  const dark = mat('Keratin · charcoal', 0x382824, 0.44, keratin)
  const culmen = [
    [174, 242, 273, 11],
    [182, 240, 273, 15.7],
    [192, 237, 267, 15.1],
    [204, 232, 253, 14.1],
    [220, 228, 241, 14.7],
    [234, 225, 235, 15],
    [242, 223, 232, 12.7],
    [246, 222, 229, 8.9],
    [248, 222, 226, 4],
    [248.6, 223, 224, 0.5],
  ]
  const billPoint = (u: number, v: number) => {
    const [z, y, Y, w] = curve(culmen, v * 9)
    const c = cos(u * TAU)
    return vec(w * sin(u * TAU), mix(y, Y, 0.5 - 0.5 * c), z)
  }
  add(bill, 'Broad spatulate bill', horn, surface(n(36, 18), n(36, 18), billPoint, false, true))
  const mouth = []
  for (const s of [-1, 1]) {
    mouth.push(
      tube(
        Array.from({ length: 10 }, (_, i) => billPoint(0.5 - s * 0.311, i / 9)),
        (v) => 0.48 + 0.38 * (1 - v),
        n(20, 9),
      ),
    )
    const nares = billPoint(0.5 - s * 0.085, 0.306)
    const yaw = s * 0.14
    mouth.push(ell(nares, 1.81, 0.73, 3.42, 0.73, yaw, -s * 0.55))
  }
  mouth.push(ell(vec(0, 225, 246.25), 5.25, 2.38, 3.42, 0.42))
  add(bill, 'Nares, tomia and nail', dark, ...mouth)

  const lids = mat('Orbital ring', 0x38251d, 0.6, keratin)
  // Place the pole on the side of the skull. Radius is the projected
  // distance on the corneal dome, so iris filaments stay radial in profile.
  const lens = mat(
    'Amber iris and cornea',
    0xffffff,
    0.13,
    maps('Iris', 128, 128, (u, v) => {
      const radius = sin(PI * v),
        spoke = TAU * u
      const rim = bell((radius - 0.93) / 0.067)
      const pupil = smooth(0.735, 0.695, radius)
      const fibre =
        0.14 * sin(39 * spoke + 0.4 * sin(16 * v)) + 0.21 * sin(23 * spoke + v) + 0.1 * (rnd() - 0.5)
      const color = tint([117, 60, 25], [12, 8, 9], max(pupil, rim))
      return [color, 1 + (1 - pupil) * (fibre - 0.22 * radius), 0.04 * fibre * (1 - pupil)]
    }),
  )
  for (const s of [-1, 1]) {
    const eye = body(0.5 - s * 0.246, 17.93, width)
    const orbit = group(root, s === 1 ? 'Eye left' : 'Eye right', eye.x, eye.y, eye.z)
    const pos = (d: number) => eye.clone().add(vec(0.94 * s * d, 0.08 * d, 0.36 * d))
    const ball = (d: number, a: number, b: number, c: number) =>
      ell(pos(d), a, b, c, 0, -s * 0.42, s * 0.14)
    add(orbit, 'Eyelid', lids, ball(-1.03, 3.93, 6.18, 7.63))
    const center = pos(0.83)
    const eyeSurface = ell(vec(), 1, 1, 1)
      .rotateZ((-s * PI) / 2)
      .rotateX(PI / 2)
      .scale(3.79, 5.08, 5.79)
      .rotateY(-s * 0.38)
      .rotateZ(s * 0.12)
      .translate(center.x * 0.001, center.y * 0.001, center.z * 0.001)
    add(orbit, 'Cornea, pupil and iris', lens, eyeSurface)
  }

  // Curved, imbricated vanes on the actual flank, with independent shafts,
  // trailing-edge pigment, barb striations and blue-violet secondaries.
  function vaneMap(patch = false) {
    return maps(patch ? 'Speculum' : 'Vanes', n(128, 64), n(256, 128), (u, v) => {
      const side = abs(u - 0.5 + 0.04 * sin(v * PI)) * 2
      const noise = rnd() - 0.5
      const barbs = sin(TAU * (v * 56 - side * 6 + noise * 0.44 + sin(side * 12 + v * 11) * 0.24))
      const shaft = bell(side / 0.021)
      const margin = smooth(0.83, 1, side) + 0.6 * smooth(0.91, 1, v)
      const grain = 0.083 * barbs + 0.147 * noise
      let col = [246, 242, 234]
      if (patch) {
        const a = v - 0.014 * noise
        col = tint(
          [23, 24, 35],
          [250, 248, 233],
          smooth(0.33, 0.34, a) * smooth(0.406, 0.411, a) + smooth(0.91, 0.92, a),
        )
        col = tint(
          col,
          tint([33, 28, 94], [40, 70, 172], 0.5 + 0.48 * sin(TAU * (u + 0.6 * v))),
          smooth(0.45, 0.48, a) * smooth(0.845, 0.826, a),
        )
      }
      return [
        col,
        0.67 + 0.22 * v + 0.21 * margin + grain + shaft * 0.16 + 0.1 * sin(u * PI) - 0.09 * side ** 1.3,
        grain * 1.56 + shaft * 0.24 - 0.08 * margin,
      ]
    })
  }
  const vane = vaneMap()
  const feather = (name: string, c: T.ColorRepresentation, m = vane, r = 0.65) =>
    mat(name, c, r, { ...m, side: T.DoubleSide })
  const flight = feather('Primaries', 0x463c36)
  const blue = feather('Speculum · indigo', 0xffffff, vaneMap(true), 0.34)
  const cover = feather('Greater coverts', 0xa48e79)
  const buff = feather('Scapulars', 0xc4b39e)
  const mantle = feather('Median coverts', 0x937f68)
  const pale = feather('Ivory tail edging', 0xf3ebd8)
  const rump = feather('Drake curl', 0x171824, vane, 0.44)
  const tail = group(root, 'Tail', 0, 151, -137)
  const fans = [],
    curls = []
  for (const s of [-1, 1]) {
    const wing = group(root, s === 1 ? 'Wing left' : 'Wing right', s * 55, 187, 47)
    const plume = (
      t1: number,
      t2: number,
      a: number,
      b: number,
      r: number,
      lift: number,
      arch: number,
      cols = n(8, 5),
      rows = n(13, 8),
    ) =>
      surface(
        cols,
        rows,
        (u, v) => {
          const k = u * 2 - 1
          const span = r * sqrt(0.012 + sin(PI * v ** 1.29))
          const angle = mix(a, b, v) + k * span + arch * sin(v * PI)
          const d =
            lift * (-0.13 + 1.13 * smooth(0, 0.38, v)) -
            0.71 * k +
            0.98 * (1 - k * k) * sin(PI * v) -
            lift * 0.31 * v ** 4
          return body(0.5 + s * (angle - 0.5), mix(t1, t2, v), width, d)
        },
        s === 1,
      )
    const layer = (name: string, m: T.Material, count: number, f: (i: number) => T.BufferGeometry) =>
      add(wing, name, m, ...Array.from({ length: count }, (_, i) => f(i)))
    layer('Primary flight feathers', flight, 6, (i) =>
      plume(7.9, 1.87 - 0.113 * i, 0.313 + i * 0.021, 0.31 + i * 0.029, 0.024, 3.7 + i * 0.65, -0.018),
    )
    layer('Secondaries', blue, 5, (i) =>
      plume(
        8.43 - i * 0.19,
        4.75 - 0.335 * i,
        0.281 + 0.012 * i,
        0.266 + 0.012 * i,
        0.021,
        5.1 + 0.42 * i,
        0.002,
      ),
    )
    layer('Greater coverts', cover, 8, (i) =>
      plume(
        9.4 - i * 0.103,
        6.51 - 0.204 * i,
        0.286 + i * 0.012,
        0.289 + i * 0.012,
        0.025,
        6.8 + 0.47 * i,
        0.009,
      ),
    )
    layer('Scapular feathers', buff, 6, (i) =>
      plume(
        9.25 - i * 0.18,
        3.65 - 0.236 * i,
        0.322 + i * 0.024,
        0.315 + i * 0.027,
        0.03,
        9.71 + 0.49 * i,
        0.019,
      ),
    )
    layer('Median coverts', mantle, 8, (i) =>
      plume(
        9.78 - i * 0.09,
        7.37 - 0.21 * i,
        0.289 + i * 0.019,
        0.331 + i * 0.02,
        0.028,
        8.6 + 0.63 * i,
        0.013,
      ),
    )
    layer('Lesser coverts', mantle, 9, (i) =>
      plume(
        10.12 - i * 0.042,
        8.34 - 0.19 * i,
        0.306 + i * 0.02,
        0.319 + i * 0.021,
        0.022,
        7.15 + 0.6 * i,
        0.002,
      ),
    )
    for (let i = 0; i < 6; i++)
      fans.push(
        surface(
          n(8, 4),
          n(13, 8),
          (u, v) => {
            const k = 2 * u - 1
            return vec(
              s * ((i + 0.33) * (7 - 1.9 * v) + 10 * k * sqrt(0.02 + sin(PI * v))),
              128 + 1 * v + 1.5 * sin(PI * v) + i * 1.9 + 2.14 * (1 - k * k),
              -131 - (89 - i * 3.22) * v,
            )
          },
          s < 0,
        ),
      )
    for (let i = 0; i < 2; i++) {
      // Raised, recurved central tail coverts distinctive to the drake.
      const path = new T.CatmullRomCurve3(
        [
          vec(s * 4, 149, -148),
          vec(s * 7, 151, -186),
          vec(s * 11, 155, -206),
          vec(s * 11, 166, -210),
          vec(s * 10, 174, -201),
          vec(s * 9, 173, -192),
          vec(s * 9, 168, -191),
        ].map((p) => p.add(vec(s * 7 * i, -6 * i, 4 * i))),
      )
      curls.push(
        surface(n(6, 3), n(24, 15), (u, v) => {
          const k = 2 * u - 1,
            pos = path.getPointAt(v)
          pos.x += k * (6.6 - 6.4 * v * v)
          pos.y += 2.38 * (1 - k * k) * (1 - v) + k * s * (3.1 + 1.8 * v) * (1 - v * v)
          return pos
        }),
      )
    }
  }
  add(tail, 'Rectrices', pale, ...fans)
  add(tail, 'Curled central coverts', rump, ...curls)

  const legMat = mat(
    'Tarsal scutes',
    0xffffff,
    0.58,
    maps('Scutes', 128, 256, (u, v) => {
      const noise = rnd() - 0.5
      const scale = bell(sin(PI * (v * 14 + 0.13 * cos(u * TAU) + 0.02 * noise)) / 0.21)
      return [[245, 113, 23], 1 + 0.077 * noise - scale * 0.25, 0.1 * noise - scale * 0.26]
    }),
  )
  const skin = mat('Web', 0xffffff, 0.59, {
    side: T.DoubleSide,
    ...maps('Palmar folds', 64, 64, (u, v) => {
      const ridge = 0.036 * cos(TAU * (u * 7 + 0.22 * v)) + 0.083 * (rnd() - 0.5)
      return [[237, 98, 22], 0.96 + ridge + 0.08 * sin(PI * u) * v, 0.61 * ridge]
    }),
  })
  const nail = mat('Claws', 0x814121, 0.52, keratin)
  for (const s of [-1, 1]) {
    const leg = group(root, s === 1 ? 'Leg left' : 'Leg right', s * 35, 86, -18)
    const foot = group(root, s === 1 ? 'Foot left' : 'Foot right', s * 38, 8, -14)
    const ankle = vec(s * 38, 8, -14)
    add(
      leg,
      'Tarsus and hock',
      legMat,
      tube(
        [vec(s * 35, 83, -18), vec(s * 40, 58, -28), vec(s * 39, 43, -27), ankle],
        (v) => 5.8 + 1.8 * bell((v - 0.36) / 0.14) + 1.52 * v ** 6,
        n(30, 14),
        n(16, 9),
      ),
    )
    add(leg, 'Hock and heel', legMat, ell(ankle, 7.7, 6.7, 7.7))
    const tips = [vec(s * 14, 3, 29), vec(s * 46, 3, 47), vec(s * 78, 3, 22)]
    const toes = [],
      webs = [],
      claws = []
    for (let i = 0; i < 3; i++) {
      const tip = tips[i]
      const toe = [ankle, ankle.clone().lerp(tip, 0.34).setY(4.33), tip]
      toes.push(
        tube(toe, (v) => 3.83 - 1.61 * v + 0.33 * cos(v * PI * 6)),
        ell(tip, 2.53, 2.38, 2.65),
      )
      const dir = tip.clone().sub(ankle).setY(0).normalize()
      claws.push(
        tube(
          [
            tip,
            tip.clone().addScaledVector(dir, 3).setY(3.38),
            tip.clone().addScaledVector(dir, 6.4).setY(0.85),
          ],
          (v) => 1.87 - 1.56 * v,
          n(7, 4),
        ),
      )
      if (i)
        webs.push(
          surface(n(12, 6), n(10, 6), (u, v) => {
            const fold = sin(PI * u)
            const p = ankle
              .clone()
              .lerp(tips[i - 1].clone().lerp(tip, u), 0.06 + v * (0.91 - 0.13 * fold))
            p.y = 1 + 6.4 * (1 - v) ** 4 + 0.86 * cos(6 * PI * u) * (1 - v) + 0.44 * fold
            return p
          }),
        )
    }
    toes.push(
      tube([ankle, vec(s * 35, 6, -21), vec(s * 31, 4, -27)], (v) => 3.25 - 1.55 * v),
      ell(vec(s * 31, 4, -27), 1.85, 1.81, 1.94),
    )
    add(foot, 'Digits and hallux', legMat, ...toes)
    add(foot, 'Interdigital membranes', skin, ...webs)
    add(foot, 'Claw tips', nail, ...claws)
  }
  return root
}
