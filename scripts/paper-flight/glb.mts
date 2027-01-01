import type { Accessor, BinaryScene, Channel, Clip, Material, NodeTransform, Paint, Pose, Primitive, Surface, Target } from './glb-types.mjs'
// Small deterministic binary writer for indexed paper patches and transform clips.
export function model(name: string, notice?: string) {
  const clip: Clip = { name: 'Flight', extras: { loop: true }, channels: [], samplers: [] }
  const g: BinaryScene = {
    asset: { version: '2.0', generator: 'Stage Assets • Fold', copyright: notice },
    scene: 0,
    scenes: [{ nodes: [] }],
    nodes: [],
    meshes: [],
    materials: [],
    bufferViews: [],
    accessors: [],
  }
  const chunks: Buffer[] = []
  const buffers = new Map<string, number>()
  let length = 0
  function block(data: Buffer) {
    const key = data.toString('base64')
    const cached = buffers.get(key)
    if (cached !== undefined) return cached
    const slot = g.bufferViews.push({ buffer: 0, byteOffset: length, byteLength: data.length }) - 1
    const padding = Buffer.alloc(-data.length & 3)
    chunks.push(data, padding)
    length += data.length + padding.length
    buffers.set(key, slot)
    return slot
  }
  const vertexColors = new Map<string, number>()
  function attr(values: number[], n: number, indices = false, bounds = false) {
    const data = indices ? Uint16Array.from(values) : Float32Array.from(values)
    if (!values.length || data.length % n || !data.every(Number.isFinite))
      throw Error('Malformed data in ' + name)
    const a: Accessor = {
      bufferView: block(Buffer.from(data.buffer)),
      type: ['', 'SCALAR', 'VEC2', 'VEC3', 'VEC4'][n],
      componentType: indices ? 5123 : 5126,
      count: data.length / n,
    }
    if (bounds) {
      const low = a.min = Array<number>(n).fill(Infinity)
      const high = a.max = Array<number>(n).fill(-Infinity)
      data.forEach((x, i) => {
        low[i % n] = Math.min(x, low[i % n])
        high[i % n] = Math.max(x, high[i % n])
      })
    }
    return g.accessors.push(a) - 1
  }
  function node(name: string, parent?: number | null, initial: NodeTransform = {}) {
    const id = g.nodes.push({ name, ...initial }) - 1
    if (parent == null) g.scenes[0].nodes.push(id)
    else (g.nodes[parent].children ??= []).push(id)
    return id
  }
  function material(
    label: string,
    {
      color = 0xffffff,
      emissive,
      texture,
      opacity = 1,
      lit = false,
      transparent = false,
      both = false,
    }: Paint = {},
  ) {
    const p: Material['pbrMetallicRoughness'] = {
      baseColorFactor: [16, 8, 0]
        .map((s) => {
          const u = ((color >> s) & 255) / 255
          return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4
        })
        .concat(opacity),
      metallicFactor: 0,
      roughnessFactor: label === 'Graphite' ? 0.59 : 0.96,
    }
    const m: Material = { name: label, pbrMetallicRoughness: p, doubleSided: both }
    if (emissive) m.emissiveFactor = emissive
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
  function mesh(id: number, material: number, indices: number[], samples: Surface[], uv?: number[] | null) {
    const base = samples[0]
    const attributes: Primitive['attributes'] = { POSITION: attr(base.p, 3, false, true) }
    if (base.color) {
      const key = Buffer.from(Float32Array.from(base.color).buffer).toString('base64')
      if (!vertexColors.has(key)) vertexColors.set(key, attr(base.color, 3))
      attributes.COLOR_0 = vertexColors.get(key)
    }
    if (uv) attributes.TEXCOORD_0 = attr(uv, 2)
    if (base.n) attributes.NORMAL = attr(base.n, 3)
    const primitive: Primitive = { attributes, indices: attr(indices, 1, true), material }
    if (samples.length > 1)
      primitive.targets = samples.slice(1).map((s) => {
        const target: Target = {
          POSITION: attr(
            s.p.map((v, i) => v - base.p[i]),
            3,
            false,
            true,
          ),
        }
        const normals = base.n
        if (normals && s.n)
          target.NORMAL = attr(
            s.n.map((v, i) => v - normals[i]),
            3,
          )
        return target
      })
    g.nodes[id].mesh = g.meshes.push({ primitives: [primitive] }) - 1
  }
  const inputs = new Map<string, number>()
  function track(id: number, path: Channel, times: number[], rows: number[][], interpolation = 'LINEAR') {
    // Hold still periods without adding hundreds of duplicate keys.
    const equal = (a: number[], b: number[]) => a.every((x, i) => Math.fround(x) === Math.fround(b[i]))
    const keep = times
      .map((_, i) => i)
      .filter(
        (i) =>
          !i || i === rows.length - 1 || !equal(rows[i], rows[i - 1]) || !equal(rows[i], rows[i + 1]),
      )
    const selected = keep.map((i) => times[i])
    const key = selected.join()
    let input = inputs.get(key)
    if (input === undefined) {
      input = attr(selected, 1, false, true)
      inputs.set(key, input)
    }
    const values = keep.flatMap((i) => rows[i])
    const output = attr(values, path === 'weights' ? 1 : path === 'rotation' ? 4 : 3)
    const sampler = clip.samplers.push({ input, output, interpolation }) - 1
    clip.channels.push({ sampler, target: { node: id, path } })
  }
  function animate(id: number, times: number[], evaluate: (time: number) => Pose) {
    const rows = times.map(evaluate)
    for (const key of Object.keys(rows[0])) {
      if (key !== 'translation' && key !== 'rotation' && key !== 'weights') throw Error('Unknown animation channel')
      track(id, key, times, rows.map((row) => {
        const values = row[key]
        if (!values) throw Error('Missing ' + key + ' values')
        return values
      }))
    }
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
