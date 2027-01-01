// SPDX-License-Identifier: MIT
import type { Node, GLBDocument, Transform, Path, Clip, Accessor, GLBAnimation } from './types.mjs'
import { Matrix4, Quaternion, Vector3 } from 'three'

const GLB = 0x46546c67,
  JSON_CHUNK = 0x4e4f534a,
  BIN_CHUNK = 0x004e4942
const MAX_BYTES = 64 * 1024 * 1024

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error('Motion GLB: ' + message)
}

// The animal catalog and Pet Studio both emit one embedded buffer. Refuse
// other containers rather than losing chunks or following external links.
export function readDocument(bytes: Uint8Array): GLBDocument {
  check(
    bytes instanceof Uint8Array && bytes.length >= 28 && bytes.length <= MAX_BYTES,
    'expected GLB bytes (64 MiB limit)',
  )
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const word = (offset: number) => view.getUint32(offset, true)
  check(word(0) === GLB && word(4) === 2 && word(8) === bytes.length, 'invalid GLB 2 header')
  const bin = 20 + word(12)
  check(word(16) === JSON_CHUNK && bin % 4 === 0 && bin + 8 <= bytes.length, 'invalid JSON chunk')
  const size = word(bin)
  check(word(bin + 4) === BIN_CHUNK && size % 4 === 0 && bin + 8 + size === bytes.length, 'invalid BIN chunk')
  const doc: GLBDocument = JSON.parse(
    new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(20, bin)),
  )
  const buffer = doc?.buffers?.[0]
  check(
    doc?.asset?.version === '2.0' &&
      doc.buffers?.length === 1 &&
      buffer &&
      buffer.uri === undefined &&
      Number.isInteger(buffer.byteLength) &&
      buffer.byteLength > 0 &&
      buffer.byteLength <= size &&
      size - buffer.byteLength <= 3 &&
      !doc.images?.some((image) => image.uri !== undefined),
    'expected a self-contained GLB',
  )
  return doc
}

function vector(values: number[], size: number) {
  check(Array.isArray(values) && values.length === size, 'invalid transform size')
  for (const n of values) check(Number.isFinite(n) && Number.isFinite(Math.fround(n)), 'non-finite transform')
  return values.slice()
}

function unitRotation(values: number[], i = 0) {
  const norm = Math.hypot(values[i], values[i + 1], values[i + 2], values[i + 3])
  check(Math.abs(norm - 1) <= 1e-5, 'rotation must be a unit quaternion')
}

// glTF forbids matrices on animated nodes. Verify lossless decomposition
// before replacing a bind matrix, and leave all other nodes untouched.
export function nodeTRS(node: Node): Transform {
  check(node && typeof node === 'object', 'missing node')
  if (node.matrix === undefined) {
    const translation = vector(node.translation ?? [0, 0, 0], 3)
    const rotation = vector(node.rotation ?? [0, 0, 0, 1], 4)
    const scale = vector(node.scale ?? [1, 1, 1], 3)
    unitRotation(rotation)
    return { translation, rotation, scale }
  }
  check(
    node.translation === undefined && node.rotation === undefined && node.scale === undefined,
    'matrix with TRS',
  )
  const matrix = vector(node.matrix, 16)
  const t = new Vector3(),
    q = new Quaternion(),
    s = new Vector3()
  new Matrix4().fromArray(matrix).decompose(t, q, s)
  q.normalize()
  const result = new Matrix4().compose(t, q, s).elements
  check(
    result.every((v, i) => Math.abs(v - matrix[i]) <= 1e-6 * Math.max(1, Math.abs(matrix[i]))),
    'matrix is not decomposable',
  )
  return { translation: t.toArray(), rotation: q.toArray(), scale: s.toArray() }
}

function widthFor(doc: GLBDocument, node: Node, path: Path) {
  if (path === 'translation' || path === 'scale') return 3
  if (path === 'rotation') return 4
  check(path === 'weights', 'unsupported animation path')
  const primitives = node.mesh == null ? undefined : doc.meshes?.[node.mesh]?.primitives
  const width = primitives?.[0]?.targets?.length
  check(width && width > 0 && primitives?.every((p) => p.targets?.length === width), 'missing morph targets')
  return width
}

export function encode(doc: GLBDocument, chunks: Uint8Array[]) {
  const json = new TextEncoder().encode(JSON.stringify(doc))
  const bin = 20 + Math.ceil(json.length / 4) * 4
  const size = doc.buffers[0].byteLength
  check(bin + 8 + size <= MAX_BYTES, 'output exceeds 64 MiB')
  const bytes = new Uint8Array(bin + 8 + size)
  const view = new DataView(bytes.buffer)
  const word = (offset: number, value: number) => view.setUint32(offset, value, true)
  word(0, GLB)
  word(4, 2)
  word(8, bytes.length)
  word(12, bin - 20)
  word(16, JSON_CHUNK)
  bytes.set(json, 20)
  bytes.fill(0x20, 20 + json.length, bin)
  word(bin, size)
  word(bin + 4, BIN_CHUNK)
  let offset = bin + 8
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  return bytes
}

/** Append absolute local LINEAR tracks to an existing Stage animal GLB.
 * Original mesh, material, texture and animation bytes stay at their offsets.
 */
export function writeAnimations(bytes: Uint8Array, clips: Clip[]) {
  const doc = readDocument(bytes)
  check(Array.isArray(clips) && clips.length > 0 && clips.length <= 32, 'expected 1–32 clips')
  const buffer = doc.buffers[0]
  const start = 28 + new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12, true)
  const chunks = [bytes.subarray(start)]
  buffer.byteLength = chunks[0].length // include original BIN alignment padding
  doc.animations ??= []
  const names = new Set(doc.animations.map((a) => a.name))
  let budget = 4_000_000
  function append(
    values: number[],
    type: Accessor['type'],
    count: number,
    range: Pick<Accessor, 'min' | 'max'> = {},
  ) {
    budget -= values.length
    check(budget >= 0, 'too many keyframe values')
    const data = new DataView(new ArrayBuffer(values.length * 4))
    for (let i = 0; i < values.length; ++i) {
      const value = values[i]
      check(
        Number.isFinite(value) && Number.isFinite(Math.fround(value)),
        'expected finite float32 keyframes',
      )
      data.setFloat32(i * 4, value, true)
    }
    const bufferView =
      doc.bufferViews.push({ buffer: 0, byteOffset: buffer.byteLength, byteLength: data.byteLength }) - 1
    chunks.push(new Uint8Array(data.buffer))
    buffer.byteLength += data.byteLength
    return doc.accessors.push({ bufferView, componentType: 5126, count, type, ...range }) - 1
  }

  for (const { id, duration, loop, tracks, distance, angle } of clips) {
    check(
      typeof id === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(id) && !names.has(id),
      'invalid or duplicate clip name',
    )
    check(
      Number.isFinite(duration) && duration >= 0.001 && duration <= 120 && typeof loop === 'boolean',
      'invalid clip timing',
    )
    check(Array.isArray(tracks) && tracks.length > 0 && tracks.length <= 256, 'expected 1–256 tracks')
    names.add(id)
    const samplers: GLBAnimation['samplers'] = [],
      channels: GLBAnimation['channels'] = [],
      targets = new Set<string>(),
      inputs = new Map<string, number>()
    for (const { node, path, times, values } of tracks) {
      check(Number.isInteger(node) && node >= 0 && node < doc.nodes.length, 'unknown target node')
      const target = doc.nodes[node]
      const width = widthFor(doc, target, path)
      const key = node + ':' + path
      check(!targets.has(key), 'duplicate track target')
      targets.add(key)
      if (target.matrix !== undefined) {
        Object.assign(target, nodeTRS(target))
        delete target.matrix
      }
      check(
        Array.isArray(times) && times.length >= 2 && times.length <= 4096 && times[0] === 0,
        'expected 2–4096 keys starting at zero',
      )
      for (let i = 1; i < times.length; ++i) {
        check(
          Number.isFinite(times[i]) && Math.fround(times[i]) > Math.fround(times[i - 1]),
          'times must increase as float32',
        )
      }
      check(Math.fround(times[times.length - 1]) === Math.fround(duration), 'keyframes must span the clip')
      check(
        Array.isArray(values) && values.length === width * times.length,
        'wrong number of keyframe values',
      )
      const signature = times.join(',')
      let input = inputs.get(signature)
      if (input === undefined) {
        input = append(times, 'SCALAR', times.length, { min: [0], max: [Math.fround(duration)] })
        inputs.set(signature, input)
      }
      if (path === 'rotation') for (let i = 0; i < values.length; i += 4) unitRotation(values, i)
      const output =
        path === 'weights'
          ? append(values, 'SCALAR', values.length)
          : append(values, width === 4 ? 'VEC4' : 'VEC3', times.length)
      const sampler = samplers.push({ input, output, interpolation: 'LINEAR' }) - 1
      channels.push({ sampler, target: { node, path } })
    }
    const extras = { loop }
    if (distance != null || angle != null) {
      check(Number.isFinite(distance) && Number.isFinite(angle), 'invalid travel')
      Object.assign(extras, { distance, angle })
    }
    doc.animations.push({ name: id, samplers, channels, extras })
  }
  return encode(doc, chunks)
}
