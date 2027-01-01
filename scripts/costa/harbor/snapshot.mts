// SPDX-License-Identifier: MIT
// Bake the water into embedded glTF materials for the data-only editor.
import { deflateSync } from 'node:zlib'
import { Group, SphereGeometry, Vector3 } from 'three'
import { chunk } from '../../../sdk/shared/png.mjs'
import { seed } from '../../../sdk/shared/geometry.mjs'
import { smooth } from '../../../sdk/coast/field.mjs'
import { patterns } from '../../../sdk/shared/water-patterns.mjs'
import { accessor } from '../../accessor.mjs'
import { bay } from '../bay.mjs'

const { sin, cos, hypot, min, max } = Math
const byte = (v: number) => Math.round(max(0, min(255, v)))
const round = (v: number) => Math.round(v * 1e6) / 1e6

// Sample Coast Studio's periodic slopes into a tangent-space normal and
// a separate sRGB value map. Keep the PNG stream stable for the API digest.
function ripples(field: { width: number; data: ArrayLike<number> | null }, normal: boolean) {
  if (!field.data) throw Error('Missing ripple field')
  const size = field.width / 2,
    channels = normal ? 3 : 1,
    stride = size * channels + 1
  const raw = Buffer.alloc(stride * size),
    header = Buffer.alloc(13)
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * field.width + x) * 8,
        j = y * stride + 1 + x * channels
      const dx = (field.data[i] - 128) / 560,
        dz = (field.data[i + 1] - 128) / 420
      if (normal) {
        const scale = 127.5 / hypot(dx, dz, 1)
        raw[j] = byte(127.5 + dx * scale)
        raw[j + 1] = byte(127.5 + dz * scale)
        raw[j + 2] = byte(127.5 + scale)
      } else raw[j] = byte(208 + dz * 82 + 0.12 * (field.data[i + 2] - 128))
    }
  header.writeUInt32BE(size)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = normal ? 2 : 0
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 0 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// Metres in the bay's original local frame. The lowest trough stays above
// the existing keel minimum (-0.04348 m), preserving the bay's waterline.
function height(x: number, z: number) {
  return (
    0.019 * sin(0.62 * x + 1.46 * z + 0.37 * sin(0.83 * x)) +
    0.013 * sin(2.14 * z - 0.94 * x) +
    0.008 * cos(2.72 * x + 1.95 * z)
  )
}

function water(shore: ArrayLike<number>) {
  const n = 120,
    positions = [],
    normals = [],
    uv = [],
    colors = [],
    tangents = [],
    indices = []
  // Concentrate samples around the architecture, stretch the outer skirt.
  const axis = (i: number) => {
    const t = (i * 2) / (n - 1) - 1
    return round(42 * t + 48 * t ** 9)
  }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = axis(i),
        z = axis(j),
        y = height(x, z)
      const dx = (height(x + 0.01, z) - height(x - 0.01, z)) * 50
      const dz = (height(x, z + 0.01) - height(x, z - 0.01)) * 50
      positions.push(x, round(y), z)
      normals.push(...new Vector3(-dx, 1, -dz).normalize().toArray().map(round))
      tangents.push(...new Vector3(1, dx + 0.35 * dz, 0.35).normalize().toArray().map(round), -1)
      uv.push(round((x + 0.35 * z) / 7), round((z - 0.35 * x) / 3.3))
      let distance2 = 144
      for (let k = 0; k < shore.length; k += 3)
        if (shore[k + 1] < 0.06) {
          distance2 = min(distance2, (shore[k] - x) ** 2 + (shore[k + 2] - z) ** 2)
        }
      const shoal = 1 - smooth(0, 144, distance2),
        fade = smooth(29, 78, hypot(x, z))
      const light = 0.84 + 2 * y - 1.3 * dz + dx
      // Warm broken glints facing the editor sun, viewed from the city.
      const glint =
        smooth(0.94, 1, (-7 * x + 11 * z) / (hypot(7, 11) * max(1, hypot(x, z)))) *
        smooth(0.017, 0.036, y)
      colors.push(
        byte(8 + 76 * fade + 41 * glint),
        byte((55 + 69 * shoal) * light + 50 * fade + 26 * glint),
        byte((87 + 43 * shoal) * light + 34 * fade + 12 * glint),
        255,
      )
      const a = i + j * n
      if (i && j) indices.push(a - n - 1, a - 1, a - n, a - n, a - 1, a)
    }
  return { positions, normals, uv, colors, tangents, indices }
}

// Replace the old scattered white triangles with short wakes following the
// actual skiff positions and headings from the catalog builder.
function wakes() {
  const root = new Group(),
    random = seed(178),
    positions = [],
    normals = [],
    colors = [],
    indices = []
  const [[, , , buildBay]] = bay
  buildBay(root)
  for (const boat of root.getObjectsByProperty('name', 'Sloop')) {
    const c = cos(boat.rotation.y),
      s = sin(boat.rotation.y)
    for (let i = 0; i < 96; i++) {
      const t = random(),
        a = 1.3 - 6 * t,
        b = (i % 2 ? 1 : -1) * (0.23 + t * (0.34 + 0.88 * random()))
      const length = 0.06 + 0.37 * random(),
        width = 0.02 + 0.09 * random(),
        v = byte((1 - t) * random() * 123)
      for (const [u, w] of [
        [a - length, b],
        [a, b + width],
        [a + length, b],
      ] as const) {
        const x = round(boat.position.x + c * u + s * w),
          z = round(boat.position.z - s * u + c * w)
        indices.push(indices.length)
        positions.push(x, round(0.026 + height(x, z)), z)
        normals.push(0, 1, 0)
        colors.push(45 + v, 124 + v, 132 + v, 255)
      }
    }
  }
  return { positions, normals, colors, indices }
}

export function baySnapshot(originalBayGlbBuffer: Buffer<ArrayBuffer>, skyJpeg?: Buffer) {
  const len = originalBayGlbBuffer.readUInt32LE(12)
  const doc = JSON.parse(originalBayGlbBuffer.subarray(20, 20 + len).toString())
  const bin = originalBayGlbBuffer.subarray(28 + len)
  type Primitive = { material: number; attributes: Record<string, number>; indices: number }
  const {
    meshes,
    materials,
    bufferViews,
    accessors,
  }: {
    meshes: { primitives: Primitive[] }[]
    materials: {
      name: string
      extensions?: Record<string, unknown>
      alphaMode?: string
      pbrMetallicRoughness: Record<string, unknown>
      normalTexture?: { index: number }
    }[]
    bufferViews: { buffer: number; byteLength: number; byteOffset?: number; target?: number }[]
    accessors: {
      bufferView: number
      componentType: number
      count: number
      type: string
      normalized?: boolean
    }[]
  } = doc
  const primitive = (name: string) => {
    const p = meshes.flatMap((m) => m.primitives).find((p) => materials[p.material].name === name)
    if (!p) throw Error('Missing Costa bay surface: ' + name)
    return p
  }
  const sea = primitive('Turquoise bay'),
    foam = primitive('Foam')
  const shore = accessor(doc, bin, primitive('Sandstone').attributes.POSITION)
  // Reuse the original slots so the remaining nodes, material IDs, image
  // references and vertex buffers stay intact. Only the offsets move.
  const parts: Buffer[] = bufferViews.map((v) =>
    bin.subarray(v.byteOffset, (v.byteOffset ?? 0) + v.byteLength),
  )
  function attribute(
    id: number,
    array: import('three').TypedArray,
    type: string,
    width: number,
    componentType: number,
  ) {
    const view = accessors[id]?.bufferView ?? bufferViews.length
    const bytes = Buffer.from(array.buffer)
    const count = array.length / width
    accessors[id] = { bufferView: view, componentType, count, type }
    if (componentType === 5121) accessors[id].normalized = true
    if (type === 'VEC3') {
      const low = [Infinity, Infinity, Infinity],
        high = low.map((v) => -v)
      array.forEach((v, i) => {
        low[i % 3] = min(low[i % 3], v)
        high[i % 3] = max(high[i % 3], v)
      })
      Object.assign(accessors[id], { min: low, max: high })
    }
    bufferViews[view] = { buffer: 0, byteLength: bytes.length, target: width === 1 ? 34963 : 34962 }
    parts[view] = bytes
  }
  for (const [p, g] of [
    [sea, water(shore)],
    [foam, wakes()],
  ] as const) {
    const a = p.attributes
    attribute(a.POSITION, new Float32Array(g.positions), 'VEC3', 3, 5126)
    attribute(a.NORMAL, new Float32Array(g.normals), 'VEC3', 3, 5126)
    attribute(p.indices, new Uint16Array(g.indices), 'SCALAR', 1, 5123)
    if ('uv' in g) {
      attribute(a.TEXCOORD_0, new Float32Array(g.uv), 'VEC2', 2, 5126)
      a.TANGENT = accessors.length
      attribute(a.TANGENT, new Float32Array(g.tangents), 'VEC4', 4, 5126)
      a.COLOR_0 = accessors.length
    } else {
      a.COLOR_0 = a.TEXCOORD_0
      delete a.TEXCOORD_0
    }
    attribute(a.COLOR_0, new Uint8Array(g.colors), 'VEC4', 4, 5121)
  }
  // Unify lighting across the split vertices of the original islands.
  // Leave their shorelines, silhouettes and UVs intact.
  for (const name of ['Distant headland', 'Coastal scrub']) {
    const attrs = primitive(name).attributes
    const points = accessor(doc, bin, attrs.POSITION),
      normals = accessor(doc, bin, attrs.NORMAL)
    const byPoint = new Map<string, Vector3>(),
      smoothed = new Float32Array(normals.length)
    const key = (i: number) => points[i] + ',' + points[i + 1] + ',' + points[i + 2]
    for (let i = 0; i < points.length; i += 3) {
      const sum = byPoint.get(key(i)) ?? new Vector3()
      byPoint.set(key(i), sum.add(new Vector3().fromArray(normals, i)))
    }
    for (let i = 0; i < points.length; i += 3) {
      const normal = new Vector3().fromArray(normals, i)
      normal.lerp(byPoint.get(key(i))!.normalize(), 0.81).normalize()
      smoothed.set(normal.toArray().map(round), i)
    }
    attribute(attrs.NORMAL, smoothed, 'VEC3', 3, 5126)
  }
  materials[primitive('Distant headland').material].pbrMetallicRoughness.baseColorFactor = [
    0.058, 0.148, 0.21, 1,
  ]
  const map = patterns(true)
  function texture(normal: boolean) {
    const png = ripples(map.image, normal)
    const bufferView = bufferViews.push({ buffer: 0, byteLength: png.length }) - 1
    parts.push(png)
    const source = doc.images.push({ bufferView, mimeType: 'image/png' }) - 1
    return { index: doc.textures.push({ source, sampler: 0 }) - 1 }
  }
  const material = materials[sea.material]
  material.pbrMetallicRoughness = {
    metallicFactor: 0.02,
    roughnessFactor: 0.29,
    baseColorTexture: texture(false),
  }
  material.normalTexture = texture(true)
  map.dispose()
  if (skyJpeg) {
    // Reflecting Z reverses the winding and gives u=.5+atan2(z,x)/(2*pi).
    // glTF uses a top-left UV origin, so the zenith is at v=0.
    const dome = new SphereGeometry(92, 48, 24).scale(1, 1, -1)
    const { position, uv } = dome.attributes
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
    const start = accessors.length
    attribute(start, position.array, 'VEC3', 3, 5126)
    attribute(start + 1, uv.array, 'VEC2', 2, 5126)
    attribute(start + 2, dome.index!.array, 'SCALAR', 1, 5123)
    const bufferView = bufferViews.push({ buffer: 0, byteLength: skyJpeg.length }) - 1
    parts.push(skyJpeg)
    const source = doc.images.push({ bufferView, mimeType: 'image/jpeg' }) - 1
    const sampler = doc.samplers.push({ wrapS: 10497, wrapT: 33071 }) - 1
    const index = doc.textures.push({ source, sampler }) - 1
    doc.extensionsUsed = [...new Set([...(doc.extensionsUsed ?? []), 'KHR_materials_unlit'])]
    const sky =
      materials.push({
        name: 'Harbor sky',
        extensions: { KHR_materials_unlit: {} },
        alphaMode: 'BLEND',
        pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 0.72], baseColorTexture: { index } },
      }) - 1
    const mesh =
      meshes.push({
        primitives: [
          {
            attributes: { POSITION: start, TEXCOORD_0: start + 1 },
            indices: start + 2,
            material: sky,
          },
        ],
      }) - 1
    const node = doc.nodes.push({ name: 'Harbor sky', mesh }) - 1
    doc.scenes[doc.scene].nodes.push(node)
  }
  let offset = 0
  const chunks = []
  for (const [i, part] of parts.entries()) {
    bufferViews[i].byteOffset = offset
    const pad = Buffer.alloc((4 - (part.length % 4)) % 4)
    chunks.push(part, pad)
    offset += part.length + pad.length
  }
  doc.buffers[0].byteLength = offset
  const json = Buffer.from(JSON.stringify(doc)),
    spaces = Buffer.alloc((4 - (json.length % 4)) % 4, 32)
  const header = Buffer.from(originalBayGlbBuffer.subarray(0, 20)),
    body = Buffer.alloc(8)
  header.writeUInt32LE(28 + json.length + spaces.length + offset, 8)
  header.writeUInt32LE(json.length + spaces.length, 12)
  body.writeUInt32LE(offset)
  body.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([header, json, spaces, body, ...chunks])
}
