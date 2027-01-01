import type { Recipe } from './types.mjs'
// SPDX-License-Identifier: MIT
// Keep the authored data maps out of the color-managed canvas path.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { zlibSync } from 'three/addons/libs/fflate.module.js'
import { chunk } from '../../sdk/shared/png.mjs'
import { sha256 } from '../../sdk/shared/export.mjs'

function png(texture: T.Texture) {
  const {
    data,
    width: w,
    height: h,
  } = texture.image as { data: Uint8Array; width: number; height: number }
  if (!(data instanceof Uint8Array) || data.length !== 4 * w * h || texture.flipY)
    throw Error('Expected top-down RGBA8')
  const alpha = data.some((v, i) => i % 4 === 3 && v !== 255)
  const n = alpha ? 4 : 3,
    raw = Buffer.alloc(h * (w * n + 1))
  for (let y = 0; y < h; y++) {
    const start = y * (w * n + 1)
    raw[start] = 1 // PNG Sub filter
    for (let x = 0; x < w; x++)
      for (let k = 0; k < n; k++) {
        const i = 4 * (y * w + x) + k
        raw[start + 1 + n * x + k] = data[i] - (x ? data[i - 4] : 0)
      }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(w)
  header.writeUInt32BE(h, 4)
  header[8] = 8
  header[9] = alpha ? 6 : 2
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', Buffer.from(zlibSync(raw, { level: 6 }))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
const wrap = (t: T.Wrapping) =>
  t === T.RepeatWrapping ? 10497 : t === T.MirroredRepeatWrapping ? 33648 : 33071
function embed(raw: Buffer, materials: Map<string, T.MeshStandardMaterial>, recipe: Recipe) {
  const length = raw.readUInt32LE(12),
    doc = JSON.parse(raw.subarray(20, 20 + length).toString())
  const parts = [raw.subarray(28 + length)]
  let bytes = parts[0].length,
    texels = 0
  const used = new Map<T.Texture, number>()
  function image(texture: T.Texture, name: string) {
    if (!used.has(texture)) {
      const file = png(texture),
        pad = Buffer.alloc((4 - (file.length % 4)) % 4)
      const bufferView =
        doc.bufferViews.push({ buffer: 0, byteOffset: bytes, byteLength: file.length }) - 1
      parts.push(file, pad)
      bytes += file.length + pad.length
      texels += (texture.image as { width: number }).width * (texture.image as { height: number }).height
      const source = (doc.images ??= []).push({ bufferView, mimeType: 'image/png', name }) - 1
      const sampler =
        (doc.samplers ??= []).push({
          magFilter: 9729,
          minFilter: 9987,
          wrapS: wrap(texture.wrapS),
          wrapT: wrap(texture.wrapT),
        }) - 1
      used.set(texture, (doc.textures ??= []).push({ sampler, source }) - 1)
    }
    return { index: used.get(texture) }
  }
  for (const row of doc.materials) {
    const m = materials.get(row.name)!
    row.name = m.name || row.name
    const p = row.pbrMetallicRoughness
    if (m.map) p.baseColorTexture = image(m.map, row.name + ' color')
    if (m.normalMap)
      row.normalTexture = { ...image(m.normalMap, row.name + ' normal'), scale: m.normalScale.x }
    if (m.roughnessMap) p.metallicRoughnessTexture = image(m.roughnessMap, row.name + ' roughness')
  }
  doc.buffers[0].byteLength = bytes
  doc.asset.copyright = 'CC0-1.0'
  doc.extras = { recipe }
  const json = Buffer.from(JSON.stringify(doc)),
    pad = Buffer.alloc((4 - (json.length % 4)) % 4, 32)
  const header = Buffer.from(raw.subarray(0, 20)),
    bin = Buffer.alloc(8)
  header.writeUInt32LE(28 + json.length + pad.length + bytes, 8)
  header.writeUInt32LE(json.length + pad.length, 12)
  bin.writeUInt32LE(bytes)
  bin.writeUInt32LE(0x004e4942, 4)
  const glb = Buffer.concat([header, json, pad, bin, ...parts])
  let triangles = 0,
    draws = 0
  for (const node of doc.nodes)
    if (node.mesh != null)
      for (const primitive of doc.meshes[node.mesh].primitives) {
        triangles += doc.accessors[primitive.indices ?? primitive.attributes.POSITION].count / 3
        draws++
      }
  return { glb, triangles, draws, texels, sha256: sha256(glb) }
}

export async function encode(root: T.Object3D, recipe: Recipe) {
  const materials = new Map<string, T.MeshStandardMaterial>(),
    clones = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>()
  const model = root.clone(true)
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const m = o.material
    if (!(m instanceof T.MeshStandardMaterial))
      throw Error('Expected one Standard material per part: ' + o.name)
    if (!clones.has(m)) {
      const copy = m.clone()
      copy.name = 'surface-' + materials.size
      copy.map = copy.normalMap = copy.roughnessMap = copy.metalnessMap = null
      materials.set(copy.name, m)
      clones.set(m, copy)
    }
    o.material = clones.get(m)!
    const g = o.geometry
    if (m.normalMap && !g.attributes.tangent && g.index) {
      g.computeTangents()
      // Duplicated UV poles can be unreferenced by the index buffer. Even
      // these accessor entries must carry a unit tangent and valid handedness.
      const { tangent, normal } = g.attributes
      const n = new T.Vector3(),
        t = new T.Vector3()
      for (let i = 0; i < tangent.count; i++) {
        if (tangent.getW(i) && t.fromBufferAttribute(tangent, i).lengthSq() > 0.99) continue
        n.fromBufferAttribute(normal, i)
        t.set(Math.abs(n.x) < 0.9 ? 1 : 0, Math.abs(n.x) < 0.9 ? 0 : 1, 0)
        t.addScaledVector(n, -t.dot(n)).normalize()
        tangent.setXYZW(i, t.x, t.y, t.z, 1)
      }
    }
  })
  const bounds = new T.Box3().setFromObject(model, true)
  const center = bounds.getCenter(new T.Vector3())
  const size = bounds
    .getSize(new T.Vector3())
    .toArray()
    .map((n) => +n.toFixed(4))
  const pivot = [center.x, bounds.min.y, center.z]
  model.position.sub(new T.Vector3(...pivot))
  const file = await new GLTFExporter().parseAsync(model, { binary: true, trs: true })
  if (!(file instanceof ArrayBuffer)) throw Error('Expected binary GLB')
  return { size, pivot, ...embed(Buffer.from(file), materials, recipe) }
}
