// SPDX-License-Identifier: MIT
import type { Environment } from './location.mjs'
import * as T from 'three'
import { seed as randomSource } from '../../shared/geometry.mjs'

const { sin, cos, pow, abs, PI, sqrt, floor, max } = Math
const signedPower = (a: number, b: number) => Math.sign(a) * pow(abs(a), b)

// Mipmapped tile for triplanar mapping. Independent octaves are packed together
// so the same material can resolve bedding at 20 m and grains at a few cm.
function mineralTile(light: boolean) {
  const size = light ? 128 : 256
  const bytes = new Uint8Array(size * size * 4)
  const random = randomSource(419)
  const mix = (a: number, b: number, t: number) => a + (b - a) * t * t * (3 - 2 * t)
  for (const [channel, n] of [8, 24, 64, size].entries()) {
    const data = Float32Array.from({ length: n * n }, () => random() * 255)
    const at = (i: number, j: number) => data[(i % n) + (j % n) * n]
    for (let j = 0; j < size; j++) {
      const y = (j * n) / size,
        v = floor(y)
      for (let i = 0; i < size; i++) {
        const x = (i * n) / size,
          u = floor(x)
        bytes[(j * size + i) * 4 + channel] = mix(
          mix(at(u, v), at(u + 1, v), x - u),
          mix(at(u, v + 1), at(u + 1, v + 1), x - u),
          y - v
        )
      }
    }
  }
  const tile = new T.DataTexture(bytes, size, size)
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.generateMipmaps = true
  tile.minFilter = T.LinearMipMapLinearFilter
  tile.magFilter = T.LinearFilter
  tile.needsUpdate = true
  return tile
}

function stone(id: string, light: boolean) {
  const tile = mineralTile(light)
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 })
  material.name = 'Stone · ' + id
  material.addEventListener('dispose', () => tile.dispose())
  material.defines = { ['COAST_' + id.toUpperCase()]: 1 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.minerals = { value: tile }
    shader.vertexShader =
      'varying vec3 stoneP;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n stoneP = position;')
    shader.fragmentShader =
      `
      uniform sampler2D minerals;
      varying vec3 stoneP;
      vec4 rockNoise(vec3 p, vec3 w) {
        return texture2D(minerals, p.yz)*w.x + texture2D(minerals, p.zx)*w.y + texture2D(minerals, p.xy)*w.z;
      }
    ` +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      #include <normal_fragment_maps>
      vec3 N = inverseTransformDirection(normal,viewMatrix);
      vec3 w = N*N;
      w *= w;
      w /= max(.0001, dot(w,vec3(1.)));
      vec3 p = stoneP;
      vec4 a = rockNoise(p*.059, w);
      vec4 b = rockNoise((p+.17*a.rgb)*.24, w);
      vec4 grit = rockNoise((p+.022*b.rgb)*1.93,w);
      float broken = dot(b,vec4(.36,.28,.19,.17));
      float fracture = p.z*.79 - p.x*.59 + p.y*.17 + .58*a.r + .065*broken;
      float cracks = smoothstep(.972, .999, cos(6.283*fracture)) * smoothstep(.38,.73,a.b);
      float textureHeight = 0.;
      float chip = dot(grit-.5,vec4(.54,.39,.48,.63));
      float sediment = 1.;
      #ifdef COAST_CAPE
        // Bedding planes pitch into the bay. Narrow recesses weather darker.
        float v = p.y*.74 + p.z*.036 + p.x*.025 + .33*a.r + .22*broken;
        float seams = smoothstep(.68,.99,cos(6.283*v));
        sediment += .12*sin(15.3*v) + .10*sin(50.*v+2.*broken) - .29*seams;
        cracks += .28*seams;
        sediment = mix(1.,sediment,.57+.42*a.g);
      #elif defined(COAST_BASALT)
        float vertical = rockNoise(p*vec3(.39,.035,.39),w).r;
        sediment *= .56 + .88*vertical;
        textureHeight = .059*vertical;
      #else
        float vein = smoothstep(.91,.995,cos(4.7*p.y - 2.2*p.z + .9*p.x + 2.*broken + a.r));
        vec4 rain = rockNoise(p*vec3(.22,.035,.22),w);
        float flute = smoothstep(.37,.82,rain.r-.15*broken);
        textureHeight = -.079*flute;
        sediment += .14*vein-.42*flute-.22*rain.g;
      #endif
      float tide = smoothstep(.22, .66, p.y + .23*(b.g-.5) + .15*(a.x-.5));
      float lichens = smoothstep(.65,.83,.4*b.r+.4*a.r+.2*grit.g);
      vec3 rock = diffuseColor.rgb * (.33 + 1.32*broken + .72*(a.r-.5) + .62*chip);
      rock *= sediment * (1.-.52*cracks);
      #ifndef COAST_BASALT
        rock = mix(rock, vec3(.115,.132,.051), .55*lichens*tide);
      #endif
      #ifndef COAST_COVE
        float grass = smoothstep(.59,.97,N.y + .28*(b.g-.5)) * smoothstep(4.,7.,p.y+.7*a.g);
        rock = mix(rock, vec3(.112,.143,.031) * (.24 + .89*broken + .53*chip), grass);
      #endif
      diffuseColor.rgb = max(rock,vec3(.002)) * mix(vec3(.38,.42,.4),vec3(1.),tide);
      roughnessFactor = mix(.29,.84,tide);
      float h = .064*broken + .006*chip - .009*cracks + .012*sediment + textureHeight;
      vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
      vec3 sx = cross(dy,normal), sy = cross(normal,dx);
      float det = dot(dx,sx);
      vec3 grad = (sx*dFdx(h) + sy*dFdy(h)) * sign(det) / max(abs(det),1.e-8);
      normal = normalize(normal - grad/(1.+length(grad)));
    `
      )
  }
  return material
}

export function geology({ id, light, seed, bed, shore }: Environment) {
  const rng = randomSource(seed ^ 183961)
  const pick = (lo: number, hi: number) => lo + rng() * (hi - lo)
  const granite = id === 'cove',
    basalt = id === 'basalt'
  const color = new T.Color(granite ? '#b79d81' : basalt ? '#575558' : '#ac8466')
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []

  // Sweep closed, deformed rings. The parameters select distinct silhouettes
  // for jointed granite, sedimentary stacks, columnar basalt and worn scree.
  function rock(x: number, z: number, rx: number, rz: number, h: number, type: string, base: number, tint = 1) {
    const spire = type === 'spire',
      far = type === 'ridge',
      column = type === 'column',
      cliff = type === 'cliff'
    const tiny = rx < 0.22
    const n = column ? 12 : far ? 23 : tiny ? 6 : rx < 1 ? (light ? 7 : 10) : light ? 12 : 24
    const rings = column
      ? light
        ? 5
        : 8
      : far
        ? 10
        : tiny
          ? 3
          : rx < 1
            ? light
              ? 4
              : 6
            : light
              ? 9
              : cliff || spire
                ? 30
                : 18
    const phase = pick(0, 2 * PI),
      spin = column ? 0.2 + pick(-0.07, 0.07) : pick(-0.67, 0.67)
    const lean = pick(-0.32, 0.32) * (column ? 0.23 : 1)
    const power = far ? 0.89 : cliff ? 0.43 : pick(0.48, 0.78)
    const c = color.clone().multiplyScalar(pick(0.68, 1.21) * tint)
    const start = positions.length / 3
    function point(px: number, py: number, pz: number, value: number) {
      positions.push(px, py, pz)
      colors.push(c.r * value, c.g * value, c.b * value)
    }
    for (let j = 0; j < rings; j++) {
      const t = j / (rings - 1)
      const angle = (t - 0.5) * PI
      const y = (1 + signedPower(sin(angle), column ? 0.75 : cliff ? 0.62 : 0.86)) * 0.5
      const shelf = 0.06 * sin(h * y * 7 + phase) + 0.038 * cos(h * y * 12 - phase)
      const radius = column
        ? j === rings - 1
          ? 0.78
          : 1 + 0.033 * sin(h * y * 3 + phase)
        : spire
          ? 0.037 + pow(1 - y, 0.69) * (1.15 + 0.16 * sin(y * 22 + phase))
          : far
            ? 0.066 + 1.13 * pow(1 - t, 0.82)
            : 0.07 + 0.99 * pow(max(0, cos(angle)), cliff ? 0.39 : power)
      for (let i = 0; i < n; i++) {
        const a = column ? ((floor(i / 2) + (i % 2 ? 0.056 : -0.056)) * PI) / 3 : (i * 2 * PI) / n
        const u = column ? cos(a) : signedPower(cos(a), power)
        const v = column ? sin(a) : signedPower(sin(a), power)
        const fold =
          sin(3 * a + phase + 1.8 * y) +
          0.57 * sin(6 * a + phase - 4.1 * y) +
          0.32 * cos(11 * a + 13.5 * y + phase)
        const rough = sin(7.5 * u + 3.1 * v + phase + 9.8 * y) * cos(2.6 * v - 13.9 * y + phase)
        const r =
          radius *
          (1 +
            (column ? 0.013 : far ? 0.22 : cliff ? 0.115 : 0.099) * fold +
            (column ? 0.012 : 0.062) * rough +
            (cliff ? shelf * 0.8 + 0.053 * sin(12.1 * a + phase + 3 * y) : 0))
        const px = rx * (r * u + lean * y),
          pz = rz * (r * v + 0.13 * y * sin(phase))
        const wx = x + px * cos(spin) - pz * sin(spin),
          wz = z + px * sin(spin) + pz * cos(spin)
        const tilt = (column ? 0.34 : 0.17) * r * (0.52 * u + v * sin(phase))
        const top = base + h * y + Math.min(rx, h) * tilt + h * (column ? 0.004 : far ? 0.063 : 0.03) * rough
        point(wx, top, wz, (0.52 + 0.48 * sqrt(t)) * (1 + 0.105 * fold + 0.09 * rough))
        if (j === 0) continue
        const k = start + (j - 1) * n + i,
          next = start + (j - 1) * n + ((i + 1) % n)
        indices.push(k, k + n, next, next, k + n, next + n)
      }
    }
    for (let i = 1; i < n - 1; i++) {
      const top = start + n * (rings - 1)
      indices.push(start, start + i, start + i + 1, top, top + i + 1, top + i)
    }
  }

  function stack(x: number, z: number, r: number, h: number) {
    const base = Math.min(-1, bed(x, z)) - h * 0.13
    rock(x, z, r, r * pick(0.64, 1.14), h - base, granite ? 'round' : 'cliff', base)
  }
  if (granite) {
    for (const [x, z, r, h] of [
      [39, -9, 12, 10],
      [39, 3, 9, 6],
      [45, 9, 7, 7],
      [30, 5, 5, 5.4],
      [39, 14, 5, 4],
      [35, 18, 3, 2.1],
      [27, 1, 3, 3],
      [16, -5, 2, 5.2],
      [18, -2, 2.8, 4.1],
      [21, 1, 1.5, 1.7],
      [54, 36, 3, 2.6],
      [58, 39, 1.9, 2.3],
    ])
      stack(x, z, r, h)
  } else if (basalt) {
    for (const [x, z, r, h] of [
      [43, -20, 17, 25],
      [48, -7, 14, 20],
      [43, 4, 8, 14],
      [57, 55, 3, 1.8],
      [90, 38, 4, 3.1],
    ])
      stack(x, z, r, h)
    for (const [x, z, r, h] of [
      [75, 50, 7, 21],
      [74, 46, 4, 13],
      [69, 54, 4.2, 11],
      [66, 70, 2.4, 9],
      [62, 69, 2.5, 6],
      [72, 45, 2, 3.8],
    ]) {
      rock(x, z, r, r * 0.9, h + 8, 'spire', -8)
    }
    // A broken hexagonal apron in front of the high basalt wall.
    for (let u = -3; u <= 4; u++)
      for (let v = -13; v <= 10; v++) {
        const x = 30 + u * 1.24 + v * 0.49,
          z = v * 1.43 + (u & 1) * 0.72
        const h = (u + 4) * 1.22 + 6 - z * 0.39 + 2.1 * sin(z * 0.49) + pick(-1.55, 1.55)
        if (h > 1) rock(x, z, 0.84, 0.83, h + 4, 'column', -4)
      }
  } else {
    for (const [x, z, r, h] of [
      [47, -14, 19, 23],
      [45, 0, 12, 19],
      [44, 10, 10, 16],
      [42, 19, 7, 10],
      [34, 17, 4, 6],
      [29, 8, 5, 9],
      [39, 23, 4, 6],
      [41, 27, 2, 4],
      [25, 2, 5, 6],
      [19, -3, 4, 3],
      [59, 44, 6, 11],
      [61, 48, 5, 8],
      [56, 46, 3, 5],
      [50, 54, 3, 2.4],
    ])
      stack(x, z, r, h)
  }
  for (let i = 0; i < 12; i++) {
    const z = -95 + i * (basalt ? 10 : 14)
    const r = pick(17, 36),
      h = pick(17, 43) * (granite ? 0.54 : 1)
    rock(pick(155, 196), z, r, r, h + 25, 'ridge', -25, 0.52)
  }

  function cluster(x: number, offset: number, size: number, count: number) {
    const z = shore(x) + offset
    for (let i = 0; i < count; i++) {
      const radius = size * (i === 0 ? 1 : pick(0.12, 0.79))
      const a = pick(0, 2 * PI),
        d = i === 0 ? 0 : pick(0.6, 2.6) * size
      const px = x + cos(a) * d,
        pz = z + sin(a) * d
      const h = radius * pick(0.72, 1.84)
      rock(px, pz, radius, radius * pick(0.61, 1.39), h, 'round', bed(px, pz) - h * pick(0.28, 0.65))
    }
  }
  cluster(-5, -3.1, granite ? 0.68 : 1.06, 9)
  cluster(3, -5.8, granite ? 1.62 : 1.15, 10)
  cluster(6, 5.6, granite ? 0.69 : 1.4, 8)
  cluster(22, 8.6, 1.8, 16)
  cluster(29, 13.8, 2.3, 10)
  cluster(19, -0.8, 1.6, 13)
  cluster(-15, -7.3, 2.4, 12)
  // Loose scree spilling out from the cliff base.
  const talus = granite ? 26 : 62
  for (let i = 0; i < talus; i++) {
    const x = pick(17, 33),
      z = pick(3, 15)
    const r = pick(0.28, 1.35)
    rock(x, z, r, r * pick(0.58, 1.3), r * pick(1.07, 1.63), 'round', bed(x, z) - 0.44 * r, pick(0.67, 1.05))
  }
  const gravel = granite ? 285 : basalt ? 620 : 490
  for (let i = 0; i < gravel; i++) {
    const x = pick(-19, 27)
    const z = shore(x) + pick(-6, 2) + 1.3 * cos(x * 0.68)
    const r = 0.019 + pow(rng(), 5) * (granite ? 0.093 : 0.19)
    rock(x, z, r, r * pick(0.59, 1.34), r, 'round', bed(x, z) - r * 0.26, pick(0.39, 1.5))
  }

  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mesh = new T.Mesh(g, stone(id, light))
  mesh.castShadow = mesh.receiveShadow = true
  mesh.name = 'Outcrops'
  const group = new T.Group()
  group.add(mesh)
  return group
}
