import assert from 'node:assert/strict'
export function accessor(
  json: {
    accessors: {
      bufferView: number
      componentType: 5121 | 5123 | 5125 | 5126
      type: 'SCALAR' | 'VEC2' | 'VEC3'
      count: number
      byteOffset?: number
    }[]
    bufferViews: { byteStride?: number; byteLength: number; byteOffset?: number }[]
  },
  bin: Uint8Array<ArrayBuffer>,
  i: number,
) {
  const a = json.accessors[i],
    v = json.bufferViews[a.bufferView]
  const Ctor = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[
    a.componentType
  ]
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type]
  assert.ok(Ctor && components)
  const step = v.byteStride ? v.byteStride / Ctor.BYTES_PER_ELEMENT : components
  assert.ok(Number.isInteger(step) && step >= components)
  const count = step * (a.count - 1) + components
  assert.ok((a.byteOffset ?? 0) + count * Ctor.BYTES_PER_ELEMENT <= v.byteLength)
  const raw = new Ctor(bin.buffer, bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), count)
  const data = step === components ? raw : raw.filter((_, i) => i % step < components)
  assert.ok(data.every(Number.isFinite))
  return data
}
