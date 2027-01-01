// Small deterministic binary writer for indexed paper patches and transform clips.
// Coordinates in the artwork are pixels at z=0. One scene unit = 100 px.
export const unit = (p) => p.map((x) => x * 0.01)
export function model(name, notice, resetAt) {
  const clip = { name: 'Flight', extras: { loop: true }, channels: [], samplers: [] }
  const g = {
    asset: { version: '2.0', generator: 'Stage Assets • Fold', copyright: notice },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [],
    bufferViews: [],
    accessors: [],
  }
  const chunks = []
  const buffers = new Map()
  let length = 0
  function block(data) {
    const key = data.toString('base64')
    if (buffers.has(key)) return buffers.get(key)
    const slot = g.bufferViews.push({ buffer: 0, byteOffset: length, byteLength: data.length }) - 1
    const padding = Buffer.alloc(-data.length & 3)
    chunks.push(data, padding)
    length += data.length + padding.length
    buffers.set(key, slot)
    return slot
  }
  function attr(values, n, indices = false, bounds = false) {
    const data = indices ? Uint16Array.from(values) : Float32Array.from(values)
    if (!values.length || data.length % n || !data.every(Number.isFinite))
      throw Error('Malformed data in ' + name)
    const a = {
      bufferView: block(Buffer.from(data.buffer)),
      type: ['', 'SCALAR', 'VEC2', 'VEC3', 'VEC4'][n],
      componentType: indices ? 5123 : 5126,
      count: data.length / n,
    }
    if (bounds) {
      a.min = Array(n).fill(Infinity)
      a.max = Array(n).fill(-Infinity)
      data.forEach((x, i) => {
        a.min[i % n] = Math.min(x, a.min[i % n])
        a.max[i % n] = Math.max(x, a.max[i % n])
      })
    }
    return g.accessors.push(a) - 1
  }
  function node(name, parent, initial = {}) {
    const id = g.nodes.push({ name, ...initial }) - 1
    if (parent == null) g.scenes[0].nodes.push(id)
    else (g.nodes[parent].children ??= []).push(id)
    return id
  }
  function material(
    label,
    { color = 0xffffff, texture, opacity = 1, lit = false, transparent = false, both = false } = {},
  ) {
    const p = {
      baseColorFactor: [16, 8, 0]
        .map((s) => {
          const u = ((color >> s) & 255) / 255
          return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4
        })
        .concat(opacity),
      metallicFactor: 0,
      roughnessFactor: label === 'Graphite' ? 0.59 : 0.96,
    }
    const m = { name: label, pbrMetallicRoughness: p, doubleSided: both }
    if (texture) {
      const source = (g.images ??= []).push({ bufferView: block(texture), mimeType: 'image/png' }) - 1
      g.samplers ??= [{ wrapS: 33071, wrapT: 33071, magFilter: 9729, minFilter: 9987 }]
      p.baseColorTexture = { index: (g.textures ??= []).push({ sampler: 0, source }) - 1 }
    }
    if (!lit) {
      g.extensionsUsed = ['KHR_materials_unlit']
      m.extensions = { KHR_materials_unlit: {} }
    }
    if (transparent || opacity < 1) m.alphaMode = 'BLEND'
    return g.materials.push(m) - 1
  }
  // All samples have matching topology. Targets are differences, including normals.
  function mesh(id, material, indices, samples, uv) {
    const base = samples[0]
    const attributes = { POSITION: attr(base.p, 3, false, true) }
    if (base.color) attributes.COLOR_0 = attr(base.color, 3)
    if (uv) attributes.TEXCOORD_0 = attr(uv, 2)
    if (base.n) attributes.NORMAL = attr(base.n, 3)
    const primitive = { attributes, indices: attr(indices, 1, true), material }
    if (samples.length > 1)
      primitive.targets = samples.slice(1).map((s) => {
        const target = {
          POSITION: attr(
            s.p.map((v, i) => v - base.p[i]),
            3,
            false,
            true,
          ),
        }
        if (base.n)
          target.NORMAL = attr(
            s.n.map((v, i) => v - base.n[i]),
            3,
          )
        return target
      })
    g.nodes[id].mesh = g.meshes.push({ primitives: [primitive] }) - 1
  }
  const inputs = new Map()
  function track(id, path, times, rows, interpolation = 'LINEAR') {
    // Hold still periods without adding hundreds of duplicate keys.
    const equal = (a, b) => a.every((x, i) => Math.fround(x) === Math.fround(b[i]))
    const keep = times
      .map((_, i) => i)
      .filter(
        (i) => !i || i === rows.length - 1 || !equal(rows[i], rows[i - 1]) || !equal(rows[i], rows[i + 1]),
      )
    const selected = keep.map((i) => times[i])
    const key = selected.join()
    if (!inputs.has(key)) inputs.set(key, attr(selected, 1, false, true))
    const values = keep.flatMap((i) => rows[i])
    const output = attr(values, path === 'weights' ? 1 : path === 'rotation' ? 4 : 3)
    const sampler = clip.samplers.push({ input: inputs.get(key), output, interpolation }) - 1
    clip.channels.push({ sampler, target: { node: id, path } })
  }
  function animate(id, times, evaluate) {
    const rows = times.map(evaluate)
    // Rewind offstage transforms while their parent is hidden. glTF uses
    // spherical interpolation for the final quaternion segment, too.
    if (resetAt !== undefined) {
      const stop = times.indexOf(resetAt)
      if (stop < 1 || stop >= times.length - 1) throw Error('Missing rewind time')
      times = [...times.slice(0, stop + 1), times.at(-1)]
      rows.splice(stop + 1, rows.length, rows[0])
    }
    for (const key of Object.keys(rows[0]))
      track(
        id,
        key,
        times,
        rows.map((r) => r[key]),
      )
  }
  function finish() {
    if (clip.channels.length) g.animations = [clip]
    g.buffers = [{ byteLength: length }]
    const json = Buffer.from(JSON.stringify(g))
    const n = (json.length + 3) & ~3
    const header = Buffer.alloc(20, 32),
      binary = Buffer.alloc(8)
    header.write('glTF')
    header.writeUInt32LE(2, 4)
    header.writeUInt32LE(n + 28 + length, 8)
    header.writeUInt32LE(n, 12)
    header.write('JSON', 16)
    binary.writeUInt32LE(length)
    binary.write('BIN\0', 4)
    return Buffer.concat([header, json, Buffer.alloc(n - json.length, 32), binary, ...chunks])
  }
  return { node, material, mesh, track, animate, finish }
}
