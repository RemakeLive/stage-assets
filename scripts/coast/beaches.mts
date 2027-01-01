// SPDX-License-Identifier: MIT
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { deflateSync } from 'node:zlib'
import assert from 'node:assert/strict'
import '../../sdk/shared/export.mjs'
import { chunk } from '../../sdk/shared/png.mjs'
import { attach } from '../hanami/tree-core.mjs'
import type { Credits, Placement, SceneProps } from '../catalog-contract.mjs'
import { location, framing, type Environment } from '../../sdk/coast/cinema/location.mjs'
import { geology } from '../../sdk/coast/cinema/geology.mjs'
import { flora } from '../../sdk/coast/cinema/flora.mjs'
import { patterns } from '../../sdk/shared/water-patterns.mjs'
import { evaluate, toStage } from '../../sdk/atmosphere/index.mjs'

const duration = 24000
const zero = [0, 0, 0]
const { sin, cos, PI } = Math
const { smoothstep, clamp } = T.MathUtils
const profiles: Record<string, [number, number, string, string]> = {
  cove: [
    0.23,
    0.47,
    'Explore a palm-fringed beach in a turquoise cove.',
    'Explora una playa de aguas turquesas entre palmeras.',
  ],
  basalt: [
    0.69,
    0.97,
    'Follow the breakers along a black volcanic beach.',
    'Sigue el oleaje de una playa volcánica negra.',
  ],
  cape: [
    0.34,
    0.75,
    'Watch sunset from a beach between ochre headlands.',
    'Contempla el ocaso en una playa entre acantilados ocres.',
  ],
}
function png({ width, height, data }: { width: number; height: number; data: Uint8Array }) {
  const row = width * 4,
    raw = Buffer.alloc((row + 1) * height)
  for (let y = 0; y < height; y++) raw.set(data.subarray(y * row, (y + 1) * row), y * (row + 1) + 1)
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
// Reuse Coast's periodic cellular and noise channels as small glTF maps.
function maps() {
  const { data, width, height } = patterns(true).image
  if (!(data instanceof Uint8Array)) throw Error('Missing packed ocean texture')
  const bake = (kind: 'sand' | 'foam' | 'rock') => {
    const out = new Uint8Array(data.length)
    for (let i = 0; i < out.length; i += 4) {
      const grain = data[i + 2] / 255,
        cell = data[i + 3] / 255
      const foam = kind === 'foam'
      const x = (i / 4) % width,
        y = Math.floor(i / 4 / width)
      const strata = sin(2 * PI * ((19 * y) / height + sin((x * 2 * PI) / width) * 0.31 + grain * 0.52))
      const stone = clamp(132 + 127 * grain + strata * 19 + data[i] * 0.18 - 42 * cell, 70, 255)
      out.fill(foam ? 255 : Math.round(kind === 'rock' ? stone : 150 + grain * 80 + data[i] * 0.2), i, i + 3)
      out[i + 3] = foam ? Math.round(clamp((grain - 0.46) * 2.5 + cell * 0.98, 0, 1) * 255) : 255
    }
    return png({ width, height, data: out })
  }
  return { sand: bake('sand'), foam: bake('foam'), rock: bake('rock') }
}
const tiles: Record<string, Buffer> = maps()
function standardMesh(mesh: T.Object3D): asserts mesh is T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> {
  assert(mesh instanceof T.Mesh && mesh.material instanceof T.MeshStandardMaterial)
}
async function model(id: string, name: string, mesh: T.Object3D): Promise<Placement> {
  standardMesh(mesh)
  const { geometry: g, material: m } = mesh
  m.name = name
  const { position: p, color: c } = g.attributes
  // Baked colours survive the Stage loader. Facet normals are reconstructed
  // on import. Snap positions to preserve useful precision at catalog size.
  const rgb = new Uint8Array(c.array.length)
  for (let i = 0; i < rgb.length; i++) rgb[i] = Math.round(255 * clamp(c.array[i], 0, 1))
  g.setAttribute('color', new T.BufferAttribute(rgb, c.itemSize, true))
  g.deleteAttribute('normal')
  for (let i = 0; i < p.array.length; i++) p.array[i] = Math.round(p.array[i] * 512) / 512
  if (m.map) {
    assert(m.map instanceof T.DataTexture)
    const { width, height, data } = m.map.image
    assert(data instanceof Uint8Array)
    tiles.leaf = png({ width, height, data })
    m.map = null
    m.userData.tile = 'leaf'
  }
  const raw = await new GLTFExporter().parseAsync(mesh, { binary: true })
  assert(raw instanceof ArrayBuffer)
  const bytes = Buffer.from(attach(raw, tiles, false))
  assert(bytes.length <= 8 * 1024 ** 2)
  return { kind: 'model', id, name, position: zero, glb: bytes.toString('base64') }
}

function band(env: Environment, kind: 'foam' | 'sand' | 'water') {
  const foam = kind === 'foam',
    water = kind === 'water'
  const rows = foam ? 9 : water ? 32 : 76,
    cols = foam ? 192 : water ? 118 : 162
  const points = [],
    rgb = [],
    uv = [],
    indices = []
  const sand = new T.Color(env.sand),
    deep = new T.Color(env.deep),
    shallow = new T.Color(env.shallow)
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows
      const x = -26 + 78 * u + (foam ? 0 : 174 * (u ** 24 - (1 - u) ** 24))
      const coast = env.shore(x)
      const d = foam ? v * 1.7 : water ? -1 + 13 * v + 182 * v ** 7 : -16 + 23 * v - 130 * (1 - v) ** 14
      const z = coast + d
      const h = env.bed(x, z)
      const n = sin(x * 1.3 + z * 1.8) * cos(z * 2.9 - x * 0.63)
      const k = j * (cols + 1) + i
      if (i && j) indices.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
      if (foam) {
        const crest = 0.16 * sin(x * 1.34) + 0.09 * sin(x * 3.4) + 0.026 * sin(x * 11)
        points.push(x, 0.026 + 0.06 * sin(v * PI) * env.swell, z + crest)
        rgb.push(0.92, 0.99, 1, Math.min(1, sin(v * PI) * 1.5) * (1 - v * 0.74))
        uv.push(x * 0.42, v * 0.84)
      } else if (water) {
        points.push(x, 0, z)
        const depth = Math.max(0, -h)
        const colour = shallow.clone().lerp(deep, 1 - Math.exp(-depth * 1.1))
        colour.lerp(sand, 0.53 * Math.exp(-depth * 8)).multiplyScalar(0.94 + 0.075 * n)
        rgb.push(...colour.toArray())
      } else {
        points.push(x, h, z)
        const wet = 1 - smoothstep(h, 0.04, 0.28)
        const shade = 1.16 + 0.1 * n + 0.063 * sin(x * 5 + z * 7)
        rgb.push(
          ...sand
            .clone()
            .multiplyScalar(shade * (1 - 0.55 * wet))
            .toArray()
        )
        uv.push(x * 0.43, z * 0.43)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, foam ? 4 : 3))
  if (uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    transparent: foam,
    roughness: water ? 0.38 : 0.9,
  })
  if (!water) mat.userData.tile = kind
  return new T.Mesh(g, mat)
}

export async function beach(id: string, credits: Credits) {
  const env = location(id, 'light')
  const [clouds, wind, en, es] = profiles[id]
  const objects: Placement[] = []
  const add = async (key: string, name: string, mesh: T.Object3D) =>
    objects.push(await model(key, name, mesh))
  await add('beach', 'Sand and wet margin', band(env, 'sand'))
  await add('sea', 'Sea surface', band(env, 'water'))
  const cliffs = geology(env).children[0]
  standardMesh(cliffs)
  const p = cliffs.geometry.attributes.position
  const uv = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    uv.push(
      Math.round((x * 0.26 + z * 0.19) * 512) / 512,
      Math.round((y * 0.24 + z * 0.053 - x * 0.022) * 512) / 512
    )
  }
  cliffs.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  cliffs.material.userData.tile = 'rock'
  await add('cliffs', 'Rock formations', cliffs)
  for (const mesh of [...flora(env).children]) await add('plants-' + objects.length, mesh.name, mesh)
  const wash = await model('wash', 'Breaking wave', band(env, 'foam'))
  wash.keys = Array.from({ length: 145 }, (_, i) => {
    const a = (2 * PI * (i % 24)) / 24
    return {
      at: (i * duration) / 144,
      position: [0.11 * sin(a), 0.015 * cos(a), 0.4 + 0.94 * cos(a)],
      rotation: zero,
      scale: [1, 1, 1],
    }
  })
  objects.push(wash)
  const azimuth = ((Math.atan2(env.sun.x, -env.sun.z) * 180) / PI + 360) % 360
  const elevation = (Math.asin(env.sun.y) * 180) / PI
  const { atmosphere } = toStage(
    evaluate({ azimuth, elevation, coverage: clouds, turbidity: id === 'cape' ? 4 : 2 }),
    { fogNear: 26, fogFar: 145 }
  )
  Object.assign(atmosphere, {
    sunColor: env.sunlight,
    sunPower: env.power * 0.79,
    horizon: '#' + env.haze.getHexString(),
  })
  const shots = ['shore', 'waterline', 'aerial'].flatMap((view, i) => {
    const [from, to, fov] = framing(env, view, 0)
    return [0, 1].map((t) => ({
      at: 8000 * i + 7999 * t,
      from: [from[0] + 3 * t, from[1], from[2] + t * 0.6],
      to,
      fov,
      cut: !t && i > 0,
    }))
  })
  const props: SceneProps = { actors: [], objects, shots, atmosphere, lighting: { exposure: env.exposure, fill: 1.26 } }
  const name = env.title
  const data = Buffer.from(
    JSON.stringify({
      name,
      width: 1920,
      height: 1080,
      background: atmosphere.sky,
      credits,
      scenes: [{ duration, start: 'load', loop: true, layers: [{ name, component: 'Characters', props }] }],
    })
  )
  return {
    id: 'beach-' + id,
    data,
    title: { en: name, es: name },
    description: { en, es },
    image: 'docs/beaches/' + id + '.webp',
    climate: {
      object: 'sea',
      water: 'Sea surface',
      level: 0,
      azimuth,
      elevation,
      travel: 6,
      clouds,
      wind,
      ripples: wind,
      reflectivity: 0.92,
    },
  }
}
