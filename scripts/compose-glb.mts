interface Part {
  asset: string
  bytes: Buffer
  name: string
  rotation: number[]
  position: number[]
  scale: number[]
}
interface SceneNode {
  mesh?: number
  children?: number[]
  name?: string
}
interface TextureRef {
  index: number
}
interface Material {
  normalTexture?: TextureRef
  occlusionTexture?: TextureRef
  emissiveTexture?: TextureRef
  pbrMetallicRoughness?: { baseColorTexture?: TextureRef; metallicRoughnessTexture?: TextureRef }
}
interface StaticGLTF {
  asset: { version: string; generator: string }
  scene: number
  scenes: { nodes: number[] }[]
  nodes: SceneNode[]
  meshes: { primitives: { attributes: Record<string, number>; material?: number; indices?: number }[] }[]
  materials: Material[]
  accessors: { bufferView?: number; sparse?: unknown }[]
  bufferViews: { buffer: number; byteOffset?: number }[]
  images: { uri?: string; bufferView: number }[]
  textures: { source: number; sampler?: number }[]
  samplers: unknown[]
  buffers: { byteLength: number; uri?: string }[]
  extensionsRequired?: string[]
  skins?: unknown[]
  animations?: unknown[]
}
/** Compose embedded static GLBs without decoding or re-encoding their textures. */
export function composeGLB(parts: Part[]) {
  const j: StaticGLTF = {
      asset: { version: '2.0', generator: 'Stage Assets' },
      scene: 0,
      scenes: [{ nodes: [] }],
      nodes: [],
      meshes: [],
      materials: [],
      accessors: [],
      bufferViews: [],
      images: [],
      textures: [],
      samplers: [],
      buffers: [{ byteLength: 0 }],
    },
    bins: Buffer[] = [],
    cache = new Map<string, number[]>()
  let offset = 0
  function copy(asset: string, b: Buffer) {
    if (cache.has(asset)) return cache.get(asset)!
    const len = b.readUInt32LE(12),
      src: StaticGLTF = JSON.parse(b.subarray(20, 20 + len).toString()),
      bin = b.subarray(28 + len)
    if (
      src.buffers?.length !== 1 ||
      src.buffers[0].uri ||
      src.extensionsRequired?.length ||
      src.skins?.length ||
      src.animations?.length
    )
      throw Error('Unsupported structure source: ' + asset)
    const offsets = Object.fromEntries(
      (
        [
          'nodes',
          'meshes',
          'materials',
          'accessors',
          'bufferViews',
          'images',
          'textures',
          'samplers',
        ] as const
      ).map((k) => [k, j[k].length]),
    )
    for (const row of src.bufferViews ?? [])
      j.bufferViews.push({ ...row, buffer: 0, byteOffset: (row.byteOffset ?? 0) + offset })
    for (const item of src.accessors ?? []) {
      if (item.sparse) throw Error('Sparse source')
      j.accessors.push({
        ...item,
        ...(item.bufferView !== undefined ? { bufferView: item.bufferView + offsets.bufferViews } : {}),
      })
    }
    for (const item of src.images ?? []) {
      if (item.uri) throw Error('External image')
      j.images.push({ ...item, bufferView: item.bufferView + offsets.bufferViews })
    }
    for (const item of src.samplers ?? []) j.samplers.push(item)
    for (const item of src.textures ?? [])
      j.textures.push({
        ...item,
        source: item.source + offsets.images,
        ...(item.sampler !== undefined ? { sampler: item.sampler + offsets.samplers } : {}),
      })
    for (const item of src.materials ?? []) {
      const m = structuredClone(item)
      for (const slot of [
        m.normalTexture,
        m.occlusionTexture,
        m.emissiveTexture,
        m.pbrMetallicRoughness?.baseColorTexture,
        m.pbrMetallicRoughness?.metallicRoughnessTexture,
      ])
        if (slot) slot.index += offsets.textures
      j.materials.push(m)
    }
    for (const item of src.meshes ?? [])
      j.meshes.push({
        ...item,
        primitives: item.primitives.map((p) => ({
          ...p,
          attributes: Object.fromEntries(
            Object.entries(p.attributes).map(([k, v]) => [k, v + offsets.accessors]),
          ),
          ...(p.material !== undefined ? { material: p.material + offsets.materials } : {}),
          ...(p.indices !== undefined ? { indices: p.indices + offsets.accessors } : {}),
        })),
      })
    for (const item of src.nodes ?? [])
      j.nodes.push({
        ...item,
        ...(item.mesh !== undefined ? { mesh: item.mesh + offsets.meshes } : {}),
        ...(item.children ? { children: item.children.map((i) => i + offsets.nodes) } : {}),
      })
    const result = (src.scenes[src.scene ?? 0].nodes ?? []).map((i) => i + offsets.nodes)
    bins.push(bin)
    offset += bin.length
    cache.set(asset, result)
    return result
  }
  // Every placement needs independent scene graph nodes; shared mesh/material data is safe.
  function cloneNode(index: number): number {
    const n = j.nodes[index],
      id = j.nodes.length
    j.nodes.push({ ...n })
    if (n.children) j.nodes[id].children = n.children.map(cloneNode)
    return id
  }
  for (const p of parts) {
    const roots = copy(p.asset, p.bytes),
      angle = (p.rotation[1] * Math.PI) / 180,
      parent = {
        name: p.name,
        translation: p.position,
        rotation: [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)],
        scale: p.scale,
        children: roots.map(cloneNode),
      }
    j.scenes[0].nodes.push(j.nodes.length)
    j.nodes.push(parent)
  }
  j.buffers[0].byteLength = offset
  const str = Buffer.from(JSON.stringify(j)),
    pad = Buffer.alloc((4 - (str.length % 4)) % 4, 32),
    head = Buffer.alloc(20),
    bh = Buffer.alloc(8)
  head.writeUInt32LE(0x46546c67)
  head.writeUInt32LE(2, 4)
  head.writeUInt32LE(20 + str.length + pad.length + 8 + offset, 8)
  head.writeUInt32LE(str.length + pad.length, 12)
  head.writeUInt32LE(0x4e4f534a, 16)
  bh.writeUInt32LE(offset)
  bh.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([head, str, pad, bh, ...bins])
}
