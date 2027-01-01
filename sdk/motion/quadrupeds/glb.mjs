// SPDX-License-Identifier: MIT
import {readDocument,encode} from '../glb.mjs'
const align = (n) => Math.ceil(n / 4) * 4

export function parseGLB(bytes) {
  const json = readDocument(bytes)
  const start = 28 + new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(12,true)
  return {json,binary:bytes.subarray(start)}
}

// Add contiguous glTF buffer views without repeatedly copying the previous bytes.
export function appendTo(json, initial = new Uint8Array()) {
  const pieces = [initial]
  let offset = align(initial.length)
  function append(bytes, options = {}) {
    const index =
      json.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.byteLength, ...options }) - 1
    pieces.push(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength))
    offset += align(bytes.byteLength)
    return index
  }
  function finish() {
    const data = new Uint8Array(offset)
    let at = 0
    for (const bytes of pieces) {
      data.set(bytes, at)
      at += align(bytes.length)
    }
    json.buffers = [{ byteLength: offset }]
    return encode(json, [data])
  }
  return { append, finish }
}

const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
const codecs = { 5121: [1, 'Uint8'], 5123: [2, 'Uint16'], 5125: [4, 'Uint32'], 5126: [4, 'Float32'] }
export function readRows({ json, binary }, index) {
  const a = json.accessors[index],
    b = json.bufferViews[a.bufferView]
  if (a.sparse || !codecs[a.componentType] || !widths[a.type] || !b) throw Error('Unsupported vertex format')
  const [size, codec] = codecs[a.componentType]
  const n = widths[a.type],
    stride = b.byteStride ?? n * size
  if (!Number.isSafeInteger(a.count) || a.count <= 0 || a.count > 1_000_000 ||
      !Number.isSafeInteger(stride) || stride < n*size ||
      (a.byteOffset ?? 0) + (a.count-1)*stride + n*size > b.byteLength)
    throw Error('Invalid vertex range')
  const view = new DataView(binary.buffer, binary.byteOffset + (b.byteOffset ?? 0), b.byteLength)
  return Array.from({ length: a.count }, (_, i) =>
    Array.from({ length: n }, (_, k) =>
      view['get' + codec]((a.byteOffset ?? 0) + i * stride + k * size, true),
    ),
  )
}

export function addRows(json, output, rows, spec, indices = false) {
  const { type, componentType, normalized } = spec
  const [size, codec] = codecs[componentType]
  const n = widths[type],
    stride = indices ? size : align(n * size)
  const data = new Uint8Array(rows.length * stride),
    view = new DataView(data.buffer)
  const min = Array(n).fill(Infinity),
    max = Array(n).fill(-Infinity)
  for (let i = 0; i < rows.length; i++)
    for (let j = 0; j < n; j++) {
      const value = componentType === 5126 ? Math.fround(rows[i][j]) : Math.round(rows[i][j])
      view['set' + codec](i * stride + j * size, value, true)
      min[j] = Math.min(min[j], value)
      max[j] = Math.max(max[j], value)
    }
  const bufferView = output.append(data, indices ? { target: 34963 } : { target: 34962, byteStride: stride })
  return (
    json.accessors.push({ bufferView, type, componentType, normalized, count: rows.length, min, max }) - 1
  )
}
