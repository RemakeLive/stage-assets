// Bay riding horse • original procedural geometry and materials, CC0.
// Conformation, girth depth, leg alignment and photo references only (no embedded imagery):
// https://extension.umn.edu/agriculture/animals-and-livestock/horse/conformation-of-the-horse
// https://fieldreport.caes.uga.edu/publications/B1400/evaluating-horse-conformation/
// https://www.bloodhorse.com/stallion-register/stallions/171653/echo-town
import * as T from 'three'

const { sin, cos, PI, abs, max, min, exp, hypot, floor } = Math
const tau = PI * 2
const V = (...p: number[]) => new T.Vector3(...p)
const C = (c?: T.ColorRepresentation) => new T.Color(c)
const clamp = (v: number) => max(0, min(1, v))
const sq = (v: number) => v * v
const bell = (a: number, b = 0) => exp(-sq(a) - sq(b))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (a: number, b: number, t: number) => {
  const x = clamp((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const union = (a: number, b: number, k: number) => min(a, b) - (sq(max(0, k - abs(a - b))) * 0.25) / k

// Cubic station interpolation in anatomical space. Cache profiles on the sampling
// grid so that the cost of fitting the contour is independent of the girth.
function section(rows: number[][]) {
  const cache = new Map()
  return (x: number) => {
    if (cache.has(x)) return cache.get(x)
    const last = rows.length - 1
    let k = 0
    while (k < last - 1 && rows[k + 1][0] < x) k++
    const a = rows[max(0, k - 1)],
      b = rows[k],
      c = rows[k + 1],
      d = rows[min(last, k + 2)]
    const span = c[0] - b[0],
      t = clamp((x - b[0]) / span)
    const value = b.slice(1).map((v, i) => {
      i++
      return (
        mix(v, c[i], t * t * (3 - 2 * t)) +
        span *
          t *
          (1 - t) *
          (((c[i] - a[i]) / (c[0] - a[0])) * (1 - t) - ((d[i] - b[i]) / (d[0] - b[0])) * t)
      )
    })
    cache.set(x, value)
    return value
  }
}

function geometry(p: number[], index: number[], uv: number[], col: number[]) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Dual surface net. Each mixed cell gets the centroid of its edge crossings.
// The shoulder, croup, neck and upper legs share a single continuous skin.
function skin(
  step: number,
  field: (x: number, y: number, z: number) => number,
  tint: (x: number, y: number, z: number) => T.Color,
) {
  const nx = 2 * Math.ceil(0.43 / step) + 1,
    ny = Math.ceil(1.68 / step),
    nz = Math.ceil(2.23 / step)
  const X = (i: number) => (i - (nx - 1) / 2) * step,
    Y = (j: number) => 0.808 + (j + 0.5 - Math.round(0.48 / step)) * step,
    Z = (k: number) => k * step - 0.925
  const val = new Float32Array(nx * ny * nz),
    ids = new Int32Array(val.length)
  const stride = [1, nx, nx * ny],
    p: T.Vector3[] = [],
    index: number[] = [],
    col: number[] = [],
    uv: number[] = []
  for (let k = 0, n = 0; k < nz; k++)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) val[n++] = field(X(i), Y(j), Z(k))
  const delta = Array.from({ length: 8 }, (_, i) => (i & 1) + ((i >> 1) & 1) * nx + (i >> 2) * nx * ny)
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const n = i + nx * (j + ny * k)
        const sign = val[n] < 0
        if (!delta.some((m) => val[n + m] < 0 !== sign)) continue
        const center = [0, 0, 0]
        let count = 0
        for (let l = 0; l < 8; l++)
          for (let d = 0; d < 3; d++) {
            if (l & (1 << d)) continue
            const x = val[n + delta[l]],
              y = val[n + delta[l] + stride[d]]
            if (x < 0 === y < 0) continue
            for (let r = 0; r < 3; r++) center[r] += r === d ? x / (x - y) : (l >> r) & 1
            count++
          }
        const a = (ids[n] = p.length)
        p.push(V(X(i), Y(j), Z(k)).addScaledVector(V(...center), step / count))
        for (let d = 0; d < 3; d++) {
          if (val[n + stride[d]] < 0 === sign) continue
          const u = stride[(d + 1) % 3],
            v = stride[(d + 2) % 3]
          const b = ids[n - u],
            c = ids[n - v - u],
            e = ids[n - v]
          index.push(...(sign ? [a, b, c, a, c, e] : [a, e, c, a, c, b]))
        }
      }
  const adj = p.map(() => new Set<number>())
  for (let i = 0; i < index.length; i += 3)
    for (let j = 0; j < 3; j++) {
      const a = index[i + j],
        b = index[i + ((j + 1) % 3)]
      adj[a].add(b)
      adj[b].add(a)
    }
  for (let pass = 0; pass < 3; pass++) {
    const next = adj.map((ring, i) => {
      const sum = V()
      for (const j of ring) sum.add(p[j])
      return p[i].clone().lerp(sum.multiplyScalar(1 / ring.size), 0.43)
    })
    p.splice(0, p.length, ...next)
  }
  const pos = []
  for (const { x, y, z } of p) {
    pos.push(x, y, z)
    uv.push(z, y)
    col.push(...tint(x, y, z).toArray())
  }
  // Minimize local stretching where the coat wraps around the chest, dock
  // and neck. Relax projected UVs toward tangent-plane edge lengths without
  // splitting the skin. Both sides share the soft, mirrored hair grain.
  const g = geometry(pos, index, uv, col),
    normals = g.attributes.normal
  const normal = p.map((_, i) => V().fromBufferAttribute(normals, i))
  const edges = adj.map((ring, i) =>
    Array.from(ring, (j) => {
      const n = normal[i].clone().add(normal[j]).normalize()
      const dx = ((p[j].x - p[i].x) * Math.sign(n.x)) / (1 + abs(n.x))
      return [j, p[j].z - p[i].z - dx * n.z, p[j].y - p[i].y - dx * n.y]
    }),
  )
  for (let pass = 0; pass < 22; pass++)
    for (let i = 0; i < p.length; i++) {
      let u = 0.14 * p[i].z,
        v = 0.14 * p[i].y
      for (const [j, du, dv] of edges[i]) {
        u += uv[2 * j] - du
        v += uv[2 * j + 1] - dv
      }
      uv[2 * i] = u / (edges[i].length + 0.14)
      uv[2 * i + 1] = v / (edges[i].length + 0.14)
    }
  for (let i = 0; i < p.length; i++)
    g.attributes.uv.setXY(i, 0.424 + uv[2 * i] * 0.42, 0.06 + (uv[2 * i + 1] - 0.35) * 0.55)
  return g
}

// Closed cross-section lofts. Average both sides of the split UV boundary.
function loft(
  N: number,
  M: number,
  point: (a: number, t: number) => [number, number, number, T.Color],
  flip = false,
  cap = false,
) {
  const p = [],
    uv = [],
    index = [],
    col = []
  for (let j = 0; j <= M; j++)
    for (let i = 0; i <= N; i++) {
      const [x, y, z, c] = point(i === N ? 0 : (i / N) * tau, j / M)
      p.push(x, y, z)
      col.push(...c.toArray())
      uv.push(i / N, j / M)
      if (!j || !i) continue
      const d = j * (N + 1) + i,
        b = d - N - 1,
        a = b - 1,
        e = d - 1
      index.push(...(flip ? [a, e, b, b, e, d] : [a, b, e, b, d, e]))
    }
  if (cap) {
    const top = p.length / 3
    for (let i = 0; i < N; i++) {
      const j = 3 * (M * (N + 1) + i)
      p.push(p[j], p[j + 1], p[j + 2])
      col.push(col[j], col[j + 1], col[j + 2])
      uv.push(0.5 + 0.006 * cos((i * tau) / N), 0.5 + 0.006 * sin((i * tau) / N))
    }
    for (let i = 1; i < N - 1; i++)
      index.push(...(flip ? [top, top + i + 1, top + i] : [top, top + i, top + i + 1]))
  }
  const g = geometry(p, index, uv, col)
  const normals = g.attributes.normal
  for (let j = 0; j <= M; j++) {
    const i = j * (N + 1)
    const n = V()
      .fromBufferAttribute(normals, i)
      .add(V().fromBufferAttribute(normals, i + N))
      .normalize()
    for (const k of [i, i + N]) normals.setXYZ(k, n.x, n.y, n.z)
  }
  return g
}

function coatMaps(size: number, random: () => number) {
  const rgb = new Uint8Array(size * size * 4),
    rough = new Uint8Array(rgb.length)
  const fibers = new Float32Array(size * size)
  for (let i = 0; i < size * size * 0.45; i++) {
    const x = floor(random() * size),
      y = floor(random() * size),
      length = 3 + floor(random() * size * 0.009)
    const intensity = (random() - 0.5) * 27
    const slope = sin((y * tau) / size) * 0.33 + random() * 0.37
    for (let j = 0; j < length; j++) {
      const k = ((y + Math.round(j * slope) + size) % size) * size + ((x + j) % size)
      fibers[k] += intensity * sin((PI * (j + 0.5)) / length)
    }
  }
  for (let i = 0; i < fibers.length; i++) {
    const v = Math.round(max(196, min(255, 239 + fibers[i])))
    rgb.set([v, v, v, 255], 4 * i)
    rough.set([255, Math.round(144 + (v - 230) * 1.24), 0, 255], 4 * i)
  }
  function map(data: Uint8Array, name: string, srgb: boolean) {
    const tex = new T.DataTexture(data, size, size)
    tex.name = name
    if (srgb) tex.colorSpace = T.SRGBColorSpace
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.generateMipmaps = true
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.magFilter = T.LinearFilter
    tex.needsUpdate = true
    return tex
  }
  return { map: map(rgb, 'Bay guard hairs', true), roughnessMap: map(rough, 'Coat sheen', false) }
}

// Longitudinal keratin striations follow cylindrical UVs on hair and hoof.
// The eye and nostril use concentric UVs, with glossier edges at the rim.
function grainMaps(size: number, random: () => number, radial: boolean) {
  const data = new Uint8Array(size * size * 4)
  const ridges = Array.from({ length: size }, () => random() - 0.5)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const v = j / size,
        u = (i * tau) / size
      const fiber = ridges[i] + 0.19 * sin(u * 39 + v * 4) + 0.19 * random()
      const value = radial ? 224 + 21 * v + 16 * fiber : 201 + 62 * fiber
      data.set([255, Math.round(min(255, value)), 0, 255], 4 * (j * size + i))
    }
  const tex = new T.DataTexture(data, size, size)
  tex.name = radial ? 'Rim gloss' : 'Keratin striations'
  tex.wrapS = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return { roughnessMap: tex }
}

// +Z forward, +Y up. Girth changes torso half-width (0.91–1.09).
// Seed controls coat grain, crest, forelock and tail. The white blaze is optional.
// The continuous skin above the carpi and hocks requires skinning for a gait.
export function build({ seed = 17, lod = 'hero', coat = '#91472a', girth = 1, blaze = true } = {}) {
  const full = lod !== 'compact',
    res = (a: number, b: number) => (full ? a : b)
  let state = seed >>> 0
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const body = new T.Group()
  body.name = 'Bay riding horse'
  const base = C(coat),
    dark = C('#251e20'),
    points = C('#302629'),
    white = C('#f9eacf')
  const material = (name: string, roughness: number, opts = {}) =>
    new T.MeshStandardMaterial({ name, vertexColors: true, roughness, ...opts })
  const hair = material('Chestnut bay · fine coat', 0.74, coatMaps(res(1024, 256), random))
  const grain = grainMaps(res(128, 64), random, false),
    radial = grainMaps(64, random, true)
  state = (seed ^ 0x40bd41) >>> 0
  const horn = material('Keratin', 0.77, grain)
  const silk = material('Mane and tail', 0.56, grain)
  const soft = material('Lashes and vibrissae', 0.86, grain)
  const cavity = material('Nasal cavity', 1, radial)
  const eye = material('Brown glassy eyes', 0.18, radial)
  const group = (parent: T.Object3D, name: string, ...origin: number[]) => {
    const g = new T.Group()
    g.name = name
    g.position.copy(V(...origin).sub(parent.getWorldPosition(V())))
    parent.add(g)
    return g
  }
  const mesh = (joint: T.Object3D, name: string, mat: T.Material, ...parts: T.BufferGeometry[]) => {
    // Concatenate small disconnected details on the same pivot and material.
    const p: number[] = [],
      n: number[] = [],
      uv: number[] = [],
      c: number[] = [],
      index: number[] = []
    for (const g of parts) {
      const k = p.length / 3
      for (const i of g.index!.array) index.push(i + k)
      // Highlights can push saturated custom coats above the glTF RGB limit.
      for (const [array, key] of [
        [p, 'position'],
        [n, 'normal'],
        [uv, 'uv'],
        [c, 'color'],
      ] as const)
        for (const v of g.attributes[key].array) array.push(key === 'color' ? clamp(v) : v)
    }
    const geom = geometry(p, index, uv, c)
    geom.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
    const origin = joint.getWorldPosition(V())
    geom.translate(-origin.x, -origin.y, -origin.z)
    const m = new T.Mesh(geom, mat)
    m.name = name
    joint.add(m)
  }
  const barrel = section([
    // Z, lower contour, topline, half width
    [-0.87, 1.23, 1.24, 0.01],
    [-0.83, 1.055, 1.391, 0.152],
    [-0.749, 0.967, 1.49, 0.239],
    [-0.62, 0.912, 1.555, 0.285],
    [-0.49, 0.902, 1.579, 0.307],
    [-0.365, 0.939, 1.565, 0.3],
    [-0.245, 0.918, 1.53, 0.277],
    [-0.1, 0.852, 1.49, 0.291],
    [0.12, 0.811, 1.485, 0.312],
    [0.29, 0.8, 1.539, 0.303],
    [0.414, 0.804, 1.601, 0.277],
    [0.57, 0.82, 1.625, 0.254],
    [0.695, 0.85, 1.665, 0.235],
    [0.79, 0.984, 1.715, 0.197],
    [0.837, 1.193, 1.74, 0.174],
    [0.946, 1.364, 1.8, 0.145],
    [1.044, 1.456, 1.845, 0.125],
    [1.137, 1.497, 1.866, 0.108],
    [1.202, 1.535, 1.81, 0.088],
    [1.24, 1.663, 1.685, 0.01],
  ])
  const legs: {
    x: number
    side: number
    front: boolean
    offset: number
    profile: ReturnType<typeof section>
  }[] = []
  for (const side of [-1, 1])
    for (const front of [true, false]) {
      const x = side * (front ? 0.136 : 0.154)
      const offset = side * (front ? 0.04 : -0.068)
      const rows = front
        ? [
            [0.43, 0.545, 0.022, 0.022],
            [0.49, 0.544, 0.052, 0.058],
            [0.552, 0.54, 0.05, 0.058],
            [0.64, 0.542, 0.057, 0.073],
            [0.775, 0.55, 0.079, 0.118],
            [0.856, 0.532, 0.1, 0.144],
            [0.94, 0.518, 0.126, 0.165],
            [1.06, 0.537, 0.155, 0.207],
            [1.185, 0.58, 0.122, 0.17],
            [1.325, 0.524, 0.086, 0.109],
            [1.457, 0.386, 0.034, 0.042],
          ]
        : [
            [0.416, -0.722, 0.02, 0.026],
            [0.49, -0.717, 0.05, 0.06],
            [0.566, -0.697, 0.062, 0.09],
            [0.641, -0.639, 0.064, 0.097],
            [0.756, -0.582, 0.083, 0.133],
            [0.86, -0.536, 0.109, 0.183],
            [0.986, -0.523, 0.138, 0.25],
            [1.116, -0.559, 0.158, 0.286],
            [1.264, -0.556, 0.152, 0.292],
            [1.397, -0.532, 0.137, 0.232],
            [1.509, -0.502, 0.093, 0.105],
            [1.553, -0.499, 0.028, 0.033],
          ]
      legs.push({ x, side, front, offset, profile: section(rows) })
    }
  function flesh(x: number, y: number, z: number) {
    let d = 0.5
    if (z > -0.87 && z < 1.24 && y > 0.75) {
      const [lo, hi, rx] = barrel(z),
        ry = (hi - lo) / 2,
        h = (y - lo) / ry - 1
      const flank = bell((z + 0.243) / 0.104, (y - 1.204) / 0.194)
      const shoulder = bell((z - 0.526 + (y - 1.212) * 0.88) / 0.107, (y - 1.295) / 0.244)
      const neck = bell((z - 0.893 - (y - 1.44) * 1.02) / 0.11, (y - 1.48) / 0.2)
      const width =
        rx *
        (1 - h * 0.11 - 0.185 * flank + 0.156 * shoulder + 0.15 * neck) *
        max(0.91, min(1.09, girth))
      const pec =
        (0.028 * bell(x / 0.049) - 0.027 * bell((abs(x) - 0.097) / 0.069)) *
        bell((y - 1.019) / 0.186, (z - 0.785) / 0.125)
      const croup = 0.012 * bell(x / 0.082, (y - 1.52) / 0.11) * ease(-0.18, -0.42, z)
      d = (hypot(x / max(0.01, width), h) - 1) * min(ry, rx) + pec + croup
    }
    if (y < 1.56 && z < 0.83 && abs(z) > 0.16)
      for (const leg of legs) {
        if (leg.front !== z > 0 || leg.side * x < -0.07 || y > (leg.front ? 1.45 : 1.55)) continue
        const [cz, rx, rz] = leg.profile(y)
        const h = (z - cz - leg.offset * ease(1.04, 0.53, y)) / rz
        const ridge = leg.front
          ? 0.083 * bell((h + 0.37) / 0.24, (y - 0.754) / 0.162)
          : 0.095 * bell((h + 0.61) / 0.33, (y - 1.064) / 0.248)
        const a = (hypot((x - leg.x) / (rx * (1 + ridge)), h) - 1) * rx
        d = union(d, max(a, 0.431 - y), 0.021 + 0.056 * ease(0.74, 1, y))
      }
    return d
  }
  function tint(x: number, y: number, z: number) {
    const flank = bell((z + 0.28) / 0.135, (y - 1.015) / 0.13)
    const leg = ease(0.89, 0.56, y) * ease(0.25, 0.446, abs(z))
    const under = bell((y - 0.81) / 0.139, (z - 0.15) / 0.46)
    const line = bell((z - 0.447 + (y - 1.254) * 0.79) / 0.086, (y - 1.279) / 0.223)
    const dapples = sin(z * 81 + sin(y * 61)) * cos(y * 96 + sin(z * 55))
    return base
      .clone()
      .lerp(C('#cc8250'), 0.41 * flank + 0.31 * under)
      .multiplyScalar(
        0.96 +
          0.065 * dapples +
          0.059 * sin(z * 21 + y * 13) -
          0.32 * ease(0.59, 1.15, z) -
          0.25 * line -
          0.26 * bell((y - 0.941) / 0.041, (z - 0.498) / 0.172) -
          0.32 * bell((y - 0.87) / 0.168, (z + 0.56) / 0.199) -
          0.26 * bell((y - 1.04) / 0.187, x / 0.05) * ease(0.633, 0.816, z),
      )
      .lerp(points, leg)
  }
  // Match shading across overlapping rigid pivots in the neutral stance.
  function jointNormals(g: T.BufferGeometry) {
    const { position: p, normal: n } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      if (y > 0.62) continue
      const x = p.getX(i),
        z = p.getZ(i),
        s = Math.sign(x),
        front = z > 0
      const knee = bell((y - 0.518) / 0.046),
        fetlock = bell((y - 0.177) / 0.021)
      const dx = x - s * (front ? 0.136 : 0.154)
      const dz = z - (front ? 0.545 + s * 0.04 : -0.72 - s * 0.068) - fetlock * 0.44 * (0.177 - y)
      const radial = V(dx, 0.44 * dz * fetlock, dz * 0.706).normalize()
      const normal = V().fromBufferAttribute(n, i).lerp(radial, max(knee, fetlock)).normalize()
      n.setXYZ(i, normal.x, normal.y, normal.z)
    }
    return g
  }
  mesh(
    body,
    'Withers · chest · barrel · croup',
    hair,
    jointNormals(skin(res(0.021, 0.032), flesh, tint)),
  )
  for (const { x, side, front, offset } of legs) {
    const z = (front ? 0.545 : -0.72) + offset
    const label = (front ? 'Fore ' : 'Hind ') + (side === 1 ? 'left' : 'right')
    const sock = front ? side === -1 : side === 1
    const knee = group(body, label + (front ? ' carpus' : ' hock'), x, 0.49, z)
    const ankle = group(knee, label + ' fetlock', x, 0.19, z)
    const foot = group(ankle, label + ' coronet', x, 0.085, z + 0.063)
    const shank = section([
      [0.152, 0.01, 0.031, 0.044],
      [0.177, -0.001, 0.045, 0.056],
      [0.2, -0.004, 0.046, 0.054],
      [0.244, -0.002, 0.036, 0.043],
      [0.31, 0.002, 0.033, 0.04],
      [0.39, 0.002, 0.034, 0.043],
      [0.438, 0.001, 0.046, 0.053],
      [0.486, -0.002, 0.054, 0.063],
      [0.525, front ? -0.003 : -0.012, 0.05, front ? 0.055 : 0.082],
      [0.58, front ? -0.002 : -0.011, 0.02, front ? 0.027 : 0.058],
      [0.62, 0, 0.002, 0.003],
    ])
    const ankleShape = section([
      [0.058, 0.057, 0.042, 0.054],
      [0.085, 0.052, 0.052, 0.061],
      [0.116, 0.035, 0.043, 0.053],
      [0.145, 0.017, 0.039, 0.05],
      [0.178, 0.003, 0.046, 0.054],
      [0.195, 0, 0.042, 0.045],
      [0.218, 0, 0.022, 0.026],
    ])
    const shade = (y: number, a: number) =>
      points
        .clone()
        .multiplyScalar(0.96 + 0.055 * sin(a * 3))
        .lerp(
          white,
          sock
            ? ease(0.011, -0.009, y - (front ? 0.167 : 0.302) - 0.012 * sin(4 * a) - 0.005 * cos(a * 7))
            : 0,
        )
    function legShape(shape: (y: number) => number[], y0: number, y1: number, N: number) {
      return jointNormals(
        loft(res(18, 12), N, (a, t) => {
          const y = mix(y0, y1, t),
            [dz, rx, rz] = shape(y)
          const tendon = 1 - 0.128 * bell((cos(a) + 0.417) / 0.238, (y - 0.34) / 0.109)
          return [x + rx * sin(a) * tendon, y, z + dz + rz * cos(a), shade(y, a)]
        }),
      )
    }
    mesh(knee, label + ' cannon and tendons', hair, legShape(shank, 0.152, 0.602, res(26, 15)))
    mesh(ankle, label + ' pastern', hair, legShape(ankleShape, 0.058, 0.218, res(12, 7)))
    const hoofRows = [
      [0, 0.074, 0.001, 0.001],
      [0, 0.071, 0.058, 0.074],
      [0.004, 0.071, 0.066, 0.082],
      [0.013, 0.07, 0.065, 0.081],
      [0.031, 0.066, 0.064, 0.079],
      [0.067, 0.056, 0.059, 0.067],
      [0.079, 0.053, 0.056, 0.064],
      [0.086, 0.053, 0.055, 0.062],
      [0.093, 0.05, 0.043, 0.048],
    ]
    const hoof = loft(res(28, 14), hoofRows.length - 1, (a, t) => {
      const [y, dz, rx, rz] = hoofRows[Math.round(t * (hoofRows.length - 1))]
      const tone = C(sock ? '#a98765' : '#504744').multiplyScalar(
        (0.89 + 0.07 * sin(7 * a) + 0.06 * cos(11 * a)) * (t < 0.3 ? 0.52 : t > 0.72 ? 0.75 : 1),
      )
      return [x + rx * sin(a), y * (1 + 0.15 * cos(a)), z + dz + rz * cos(a), tone]
    })
    mesh(foot, label + ' hoof wall and sole', horn, hoof)
  }
  // Local coordinates d down the nasal bone, h towards the face, x lateral.
  const head = group(body, 'Poll', 0, 1.766, 1.108)
  const cranial = section([
    [-0.031, -0.014, -0.009, 0.002],
    [-0.009, -0.088, 0.059, 0.075],
    [0.039, -0.143, 0.112, 0.104],
    [0.116, -0.185, 0.145, 0.121],
    [0.192, -0.225, 0.149, 0.13],
    [0.258, -0.215, 0.138, 0.121],
    [0.31, -0.161, 0.127, 0.102],
    [0.386, -0.091, 0.118, 0.077],
    [0.48, -0.074, 0.117, 0.078],
    [0.531, -0.084, 0.122, 0.091],
    [0.573, -0.081, 0.114, 0.085],
    [0.6, -0.067, 0.098, 0.072],
    [0.62, -0.042, 0.084, 0.05],
    [0.628, 0.015, 0.06, 0.023],
    [0.632, 0.048, 0.051, 0.002],
  ])
  const xyz = ([x, y, z]: [number, number, number, unknown]): [number, number, number] => [x, y, z]
  const face = (
    x: number,
    d: number,
    h: number,
    c = new T.Color(),
  ): [number, number, number, T.Color] => [x, 1.858 - 0.8 * d + 0.6 * h, 1.122 + 0.6 * d + 0.8 * h, c]
  function muzzle(a: number, d: number, depth = 0) {
    const [low, high, width] = cranial(d)
    const h = mix(low, high, 0.5 + 0.5 * cos(a))
    const eyeWell = bell((d - 0.181) / 0.046, (h - 0.068) / 0.054)
    const brow = bell((d - 0.138) / 0.042, (h - 0.068) / 0.065)
    const cheek = bell((d - 0.234) / 0.076, (h + 0.085) / 0.072)
    const arch = bell((d - 0.268) / 0.086, (h - 0.04 + (d - 0.27) * 0.45) / 0.024)
    const s = abs(a) - 1.034 + (d - 0.535) * 3.85
    const nostril = hypot((d - 0.541) / 0.041, s / (0.315 + 1.9 * (d - 0.541)))
    const lip = d - 0.601 + max(0, -h - 0.002) * 1.62
    const groove = bell(lip / 0.0068) * ease(0.021, -0.018, h)
    const x =
      sin(a) *
      (width +
        0.014 * brow -
        0.001 * eyeWell +
        0.023 * cheek +
        0.016 * arch -
        0.018 * bell(nostril / 0.72) +
        0.01 * bell((nostril - 1) / 0.24) -
        0.006 * groove)
    const color = base
      .clone()
      .multiplyScalar(0.88 + 0.2 * arch + 0.14 * brow - 0.53 * eyeWell)
      .lerp(C('#4a3836'), ease(0.422, 0.567, d))
      .lerp(C('#10090b'), max(ease(1, 0.73, nostril), groove))
    if (blaze && cos(a) > 0.68) {
      const b = 0.011 + 0.028 * bell((d - 0.145) / 0.058) + 0.014 * bell((d - 0.521) / 0.063)
      color.lerp(
        white,
        ease(0.089, 0.116, d) *
          ease(0.627, 0.568, d) *
          ease(b + 0.005, b - 0.005, abs(x + 0.005 * sin(d * 36) + 0.002 * sin(d * 117))),
      )
    }
    return face(x + sin(a) * depth, d, h + cos(a) * depth, color)
  }
  mesh(
    head,
    'Forehead · cheek · nasal bridge · lips',
    hair,
    loft(
      res(74, 36),
      res(78, 34),
      (a, t) => muzzle((a - PI) * (1 - 0.54 * bell((a - PI) / 0.41)), mix(-0.031, 0.632, t)),
      true,
      true,
    ),
  )

  for (const side of [-1, 1]) {
    const label = side === 1 ? 'Left' : 'Right'
    const ear = group(head, label + ' ear', side * 0.066, 1.856, 1.144)
    const pinna = section([
      [0, 0.032, 0.038],
      [0.27, 0.04, 0.037],
      [0.6, 0.038, 0.025],
      [0.89, 0.018, 0.011],
      [1, 0.001, 0.001],
    ])
    mesh(
      ear,
      label + ' ear helix and concha',
      hair,
      loft(
        res(22, 12),
        res(15, 8),
        (a, t) => {
          const [rx, rz] = pinna(t)
          const cup = ease(0.05, 0.35, t) * ease(1, 0.82, t) * ease(0.27, 1, cos(a))
          const x = sin(a) * rx,
            z = cos(a) * rz - rz * 1.19 * cup
          const c = base
            .clone()
            .lerp(dark, 0.32 + 0.65 * ease(0.39, 1, t))
            .lerp(C('#d2aa88'), ease(0.04, 0.33, cup))
            .lerp(points, ease(0.41, 0.96, cup))
          return [
            side * (0.065 + 0.037 * t) + x * 0.934 + side * z * 0.35,
            1.813 + 0.197 * t,
            1.133 + 0.041 * t + z * 0.934 - side * x * 0.35,
            c,
          ]
        },
        false,
        true,
      ),
    )
    // Almond aperture on the curved cheek. The pupil is transverse in a horse.
    const angleAt = (d: number, h: number) => {
      const [lo, hi] = cranial(d)
      const a = Math.acos(min(1, max(-1, (2 * (h - lo)) / (hi - lo) - 1)))
      return side * a
    }
    const globe = group(head, label + ' eye', ...xyz(face(side * 0.104, 0.18, 0.069)))
    const d0 = 0.181,
      h0 = 0.071
    function lid(a: number, r: number, offset: number, c?: T.Color) {
      const u = cos(a) * r,
        v = sin(a) * r * (0.451 + 0.549 * abs(sin(a)))
      const d = d0 + u * 0.025 - v * 0.013,
        h = h0 + u * 0.023 + v * 0.014
      return face(muzzle(angleAt(d, h), d)[0] + side * offset, d, h, c)
    }
    const rims = [
      [1.95, -0.003],
      [1.57, 0.0013],
      [1.205, 0.007],
      [1.075, 0.009],
      [0.991, 0.0084],
      [0.94, 0.0058],
    ]
    const lidSteps = res(28, 14)
    const rim = loft(
      lidSteps,
      rims.length - 1,
      (a, t) => {
        const [r, height] = rims[Math.round(t * (rims.length - 1))]
        return lid(
          a,
          r,
          height,
          base
            .clone()
            .multiplyScalar(0.85)
            .lerp(dark, ease(0.08, 0.56, t)),
        )
      },
      side > 0,
    )
    // Continue coat colors and normals from the cheek, avoiding a dark
    // boundary between the separate lid and skull.
    for (let i = 0; i <= lidSteps * 2 + 1; i++) {
      const p = V().fromBufferAttribute(rim.attributes.position, i)
      const h = 0.6 * (p.y - 1.858) + 0.8 * (p.z - 1.122),
        d = 0.6 * (p.z - 1.122) - 0.8 * (p.y - 1.858)
      const a = angleAt(d, h)
      const sample = (u: number, v: number) => V(...xyz(muzzle(u, v)))
      const n = sample(a, d + 0.001)
        .sub(sample(a, d - 0.001))
        .cross(sample(a + 0.001, d).sub(sample(a - 0.001, d)))
        .normalize()
      const weight = i <= lidSteps ? 1 : 0.71
      const normal = V().fromBufferAttribute(rim.attributes.normal, i).lerp(n, weight).normalize()
      rim.attributes.normal.setXYZ(i, normal.x, normal.y, normal.z)
      const color = C().fromBufferAttribute(rim.attributes.color, i).lerp(muzzle(a, d)[3], weight)
      rim.attributes.color.setXYZ(i, color.r, color.g, color.b)
    }
    mesh(head, label + ' raised eyelid', hair, rim)
    mesh(
      globe,
      label + ' amber iris · horizontal pupil',
      eye,
      loft(
        res(42, 16),
        res(16, 6),
        (a, t) => {
          const r = 1.021 - t * 1.02
          const pupil = hypot((r * cos(a)) / 0.67, (r * sin(a)) / 0.48)
          const c = C('#582c18')
            .multiplyScalar(0.79 + 0.2 * sin(a * 17) - 0.29 * sin(a))
            .lerp(C('#0f0a0b'), max(ease(0.621, 0.94, r), ease(1.12, 0.91, pupil)))
            .lerp(C('#e6f5ff'), 0.9 * bell((r * cos(a) + 0.24) / 0.12, (r * sin(a) - 0.52) / 0.13))
          return lid(a, r, 0.0064 + 0.0063 * (1 - r * r), c)
        },
        side > 0,
      ),
    )
    const whiskers = []
    for (let j = 0; j < res(9, 4); j++) {
      const a = 0.33 + (j * (PI - 0.59)) / res(9, 4)
      const at = V(...xyz(lid(a, 1.05, 0.008)))
      const tip = V(side * 0.012, -0.003, 0.003 + 0.004 * cos(a))
      whiskers.push(
        lock(
          (t) =>
            at
              .clone()
              .addScaledVector(tip, t)
              .add(V(0, 0.001 * sin(PI * t), 0)),
          V(0, 1, 0),
          (t) => [0.0011 * (1 - 0.94 * t), 0.00078 * (1 - 0.94 * t)],
          dark,
          4,
          3,
        ),
      )
    }
    for (let j = 0; j < res(11, 4); j++) {
      const a = side * (1.06 + (1.36 * (j % 6)) / 5 + 0.117 * cos(j * 1.25))
      const d = 0.573 + (j % 3) * 0.009
      const at = V(...xyz(muzzle(a, d, -0.003)))
      const tip = V(side * (0.016 + 0.008 * sin(j)), -0.011 + 0.007 * cos(j * 3), 0.013 * cos(a))
      whiskers.push(
        lock(
          (t) =>
            at
              .clone()
              .addScaledVector(tip, t)
              .add(V(0, -0.011 * t * t, 0)),
          V(0, 0, 1),
          (t) => [0.00061 * (1 - 0.9 * t), 0.00049 * (1 - 0.9 * t)],
          C('#4d3830'),
          4,
          3,
        ),
      )
    }
    mesh(head, label + ' lashes and whiskers', soft, ...whiskers)
    mesh(
      head,
      label + ' nostril',
      cavity,
      loft(
        res(20, 12),
        res(8, 5),
        (a, t) => {
          const r = (1 - 0.993 * t) * 0.79,
            d = 0.541 + 0.041 * cos(a) * r
          const angle = side * (1.034 - (d - 0.535) * 3.85 + (0.315 + 1.9 * (d - 0.541)) * sin(a) * r)
          return [
            ...xyz(muzzle(angle, d, 0.0035)),
            C('#160e12').lerp(C('#563e38'), 0.68 * ease(0.31, 0, t)),
          ]
        },
        side < 0,
      ),
    )
  }
  // Curved, flattened, tapered locks. Use a transported frame rather than
  // Frenet normals to avoid 180-degree twists at inflection points.
  function lock(
    path: (t: number) => T.Vector3,
    axis: T.Vector3,
    size: (t: number) => number[],
    tone: T.Color,
    N: number,
    M: number,
  ) {
    let u = axis.clone()
    const sections: [T.Vector3, T.Vector3, T.Vector3][] = []
    for (let j = 0; j <= M; j++) {
      const t = j / M,
        tangent = path(min(1, t + 0.12))
          .sub(path(max(0, t - 0.12)))
          .normalize()
      const v = V().crossVectors(tangent, u).normalize()
      u = V().crossVectors(v, tangent)
      const [w, h] = size(t)
      sections.push([path(t), u.clone().multiplyScalar(w), v.multiplyScalar(h)])
    }
    return loft(N, M, (a, t) => {
      const [p, u, v] = sections[Math.round(t * M)]
      const color = tone
        .clone()
        .multiplyScalar(0.93 + 0.24 * sin(3 * a) + 0.17 * sin(8 * a) + 0.13 * cos(a * 5 + t * 3))
      return [...p.clone().addScaledVector(u, cos(a)).addScaledVector(v, sin(a)).toArray(), color]
    })
  }
  const mane = group(body, 'Crest', 0, 1.739, 0.829)
  const maneParts = []
  const colors = ['#2d2526', '#261f21', '#1d191e', '#372b2a', '#241d1f']
  const jet = () => C(colors[floor(random() * colors.length)])
  const count = res(78, 29)
  for (let i = 0; i < count; i++) {
    const z0 = mix(1.109, 0.504, i / count)
    const side = i % 4 === 2 ? -1 : 1
    const length =
      (side === 1 ? 0.155 : 0.077) * (0.79 + 0.47 * random()) * (1 - 0.51 * ease(0.85, 0.48, z0))
    const root = barrel(z0)[1]
    const shift = 0.039 + 0.072 * random(),
      offset = (random() - 0.5) * 0.018
    const spread = (side === 1 ? 1 : 0.69) * (i % 3 === 1 ? 0.42 : 1) * res(0.029, 0.047)
    const path = (t: number) => {
      const z = z0 - shift * t ** 1.7 + 0.007 * sin(5 * t)
      const y = root + 0.057 * sin(t * PI) - 0.022 - length * t ** 1.55
      const [lo, hi, width] = barrel(z)
      const out = width * Math.sqrt(max(0.005, 1 - sq((2 * (y - lo)) / (hi - lo) - 1)))
      const x = max(0.077 * sin(t * 2.1), out + 0.008) * ease(0, 0.46, t)
      return V(side * (x + offset + 0.01 * sin(t * 3)), y, z)
    }
    maneParts.push(
      lock(
        path,
        V(0, 0, 1),
        (t) => [spread * (1 - 0.98 * t * t) * (0.3 + 0.7 * ease(0, 0.49, t)), 0.01 * (1 - 0.99 * t * t)],
        jet(),
        res(7, 5),
        res(13, 9),
      ),
    )
  }
  mesh(mane, 'Crest locks', silk, ...maneParts)
  const fringe = []
  const forelock = group(head, 'Forelock', 0, 1.859, 1.173)
  for (let i = 0; i < res(16, 9); i++) {
    const x0 = (random() - 0.5) * 0.085,
      length = 0.169 + random() * 0.083
    const sweep = 0.021 + 0.042 * random()
    const path = (t: number) => {
      const x = x0 * (1 - 0.44 * t) + sweep * t * t
      const d = -0.004 + t ** 1.28 * length
      const [lo, hi, rx] = cranial(d)
      const h =
        hi - (hi - lo) * 0.25 * (x / rx) ** 2 + 0.009 * sin(t * PI) + 0.001 - 0.025 * ease(0.29, 0, t)
      return V(...xyz(face(x, d, h)))
    }
    fringe.push(
      lock(
        path,
        V(1, 0, 0),
        (t) => [0.013 * (1 - 0.99 * t * t), 0.008 * (1 - 0.99 * t * t)],
        jet(),
        res(6, 5),
        res(11, 8),
      ),
    )
  }
  mesh(forelock, 'Swept forelock', silk, ...fringe)
  const tail = group(body, 'Tail dock', 0, 1.443, -0.761)
  const train = []
  const center = (t: number) =>
    V(
      0.012 * sin(6 * t) - 0.046 * t * t,
      1.434 - 1.241 * (t * 0.73 + t * t * 0.27),
      -0.701 - 0.252 * (1 - exp(-7 * t)) + 0.021 * sin(5.51 * t),
    )
  const fullness = (t: number) => 0.71 + 0.32 * sin(t * PI) - 0.12 * t ** 3
  train.push(
    lock(
      center,
      V(1, 0, 0),
      (t) => [0.081 * fullness(t) * (1 - 0.996 * t ** 6), 0.086 * fullness(t) * (1 - 0.996 * t ** 6)],
      dark,
      16,
      18,
    ),
  )
  const nTail = res(41, 19)
  for (let i = 0; i < nTail; i++) {
    const a = (tau * i) / nTail,
      drape = 0.831 + 0.227 * random(),
      turn = random() * 1.2 - 0.65
    const radius = 0.054 + 0.038 * random()
    const path = (t: number) => {
      const u = t * drape,
        r = radius * fullness(u)
      const phase = a + t * turn
      return center(u).add(
        V(
          r * sin(phase) + 0.009 * sin(a + t * 8),
          0.003 * cos(a),
          r * cos(phase) + 0.014 * cos(t * 11 + a) * t,
        ),
      )
    }
    const w = (0.014 + 0.013 * random()) * res(1, 1.58)
    train.push(
      lock(
        path,
        V(1, 0, 0),
        (t) => [w * (1 - 0.991 * t ** 3), w * 0.77 * (1 - 0.991 * t ** 3)],
        jet(),
        res(6, 5),
        res(16, 11),
      ),
    )
  }
  mesh(tail, 'Dock and switch', silk, ...train)
  return body
}
