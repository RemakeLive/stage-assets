import type { Entry, Row } from './types.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Matrix4, Vector3, Box3, Quaternion } from 'three'
import { accessor } from '../accessor.mjs'
import { sha256 } from '../../sdk/shared/export.mjs'
import { generate, renderAsset, specimens } from './index.mjs'

const manifest: Row[] = JSON.parse(await readFile('scripts/fauna-detail/manifest.json', 'utf8'))
const original: { id: string; model: string; direction: [number, number, number] }[] = JSON.parse(
  await readFile('public/assets/catalog.json', 'utf8'),
).assets
const feline = new Map()
test('append five named studies to the existing gallery with both tiers', async () => {
  assert.equal(original.filter((a) => a.id.startsWith('animal-')).length, 72)
  assert.equal(manifest.length, 5)
  assert.equal(new Set([...original, ...manifest].map((r) => r.id)).size, original.length + 5)
  for (const row of manifest) {
    assert.equal(row.style, 'Fauna / Detailed')
    assert.equal(row.metersPerUnit, 1)
    assert.equal(row.license, 'CC0-1.0')
    const webp = await readFile('public/assets/' + row.preview)
    assert.equal(webp.toString('ascii', 8, 12), 'WEBP')
    assert.ok(webp.length > 4000 && webp.length < 160000)
    assert.ok(row.compact.triangles < 0.4 * row.triangles && row.compact.bytes < 0.45 * row.bytes)
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(row.size[i] / row.compact.size[i] - 1) < 0.03)
  }
})

function check(glb: Buffer<ArrayBuffer>, entry: Entry) {
  const { recipe, size, bytes, triangles, texels, draws } = entry
  const high = recipe.lod === 'hero'
  assert.equal(sha256(glb), entry.sha256)
  assert.ok(bytes < (high ? 6 : 2) * 1024 ** 2 && draws <= 40)
  assert.ok(texels <= (high ? 2500000 : 750000))
  assert.ok(triangles > (high ? 50000 : 12000) && triangles <= (high ? 85000 : 30000))
  assert.equal(glb.readUInt32LE(8), bytes)
  const length = glb.readUInt32LE(12),
    json = JSON.parse(glb.subarray(20, 20 + length).toString())
  const bin = glb.subarray(28 + length)
  assert.deepEqual(json.extras.recipe, recipe)
  assert.equal(json.asset.copyright, 'CC0-1.0')
  assert.deepEqual(json.buffers, [{ byteLength: bin.length }])
  assert.ok(!json.extensionsRequired)
  assert.ok(
    json.nodes.filter((n: { name?: string; children?: number[] }) => n.name && n.children).length >= 5,
  )
  let pixels = 0
  for (const image of json.images) {
    assert.equal(image.uri, undefined)
    assert.equal(image.mimeType, 'image/png')
    const { byteOffset, byteLength } = json.bufferViews[image.bufferView]
    const png = bin.subarray(byteOffset, byteOffset + byteLength)
    assert.equal(png.readUInt32BE(0), 0x89504e47)
    pixels += png.readUInt32BE(16) * png.readUInt32BE(20)
  }
  assert.equal(pixels, texels)
  assert.ok(
    json.materials.some(
      (m: { pbrMetallicRoughness: Record<string, unknown>; normalTexture?: unknown }) =>
        m.pbrMetallicRoughness.baseColorTexture,
    ),
  )
  assert.ok(
    json.materials.some(
      (m: { pbrMetallicRoughness: Record<string, unknown>; normalTexture?: unknown }) =>
        m.pbrMetallicRoughness.metallicRoughnessTexture,
    ),
  )
  if (recipe.species === 'cat')
    assert.ok(
      json.materials.some(
        (m: { pbrMetallicRoughness: Record<string, unknown>; normalTexture?: unknown }) =>
          m.normalTexture,
      ),
    )
  let faces = 0,
    calls = 0
  const box = new Box3(),
    v = new Vector3()
  function walk(id: number, parent: Matrix4) {
    const node = json.nodes[id]
    const matrix = new Matrix4()
      .compose(
        new Vector3(...(node.translation ?? [])),
        new Quaternion(...(node.rotation ?? [])),
        new Vector3(...(node.scale ?? [1, 1, 1])),
      )
      .premultiply(parent)
    for (const child of node.children ?? []) walk(child, matrix)
    for (const p of json.meshes[node.mesh]?.primitives ?? []) {
      const a = p.attributes,
        m = json.materials[p.material]
      const positions = accessor(json, bin, a.POSITION),
        normals = accessor(json, bin, a.NORMAL)
      if (a.COLOR_0 != null) {
        const color = accessor(json, bin, a.COLOR_0)
        assert.ok(color.every((x) => x >= 0 && x <= 1))
      }
      const indices = accessor(json, bin, p.indices)
      assert.ok(indices.every((i) => 3 * i < positions.length))
      assert.equal(indices.length % 3, 0)
      assert.equal(normals.length, positions.length)
      if (m.pbrMetallicRoughness.baseColorTexture || m.normalTexture) {
        const uv = accessor(json, bin, a.TEXCOORD_0)
        assert.ok(uv.every((x) => x >= 0 && x <= 1))
        assert.equal(3 * uv.length, 2 * positions.length)
      }
      for (let i = 0; i < positions.length; i += 3) {
        assert.ok(Math.abs(v.fromArray(normals, i).lengthSq() - 1) < 0.002)
        box.expandByPoint(v.fromArray(positions, i).applyMatrix4(matrix))
      }
      faces += indices.length / 3
      calls++
    }
  }
  for (const id of json.scenes[json.scene].nodes) walk(id, new Matrix4())
  assert.equal(faces, triangles)
  assert.equal(calls, draws)
  assert.ok(
    Math.abs(box.min.y) < 1e-5 &&
      Math.abs(box.max.x + box.min.x) < 1e-5 &&
      Math.abs(box.max.z + box.min.z) < 1e-5,
  )
  assert.deepEqual(
    box
      .getSize(v)
      .toArray()
      .map((x) => +x.toFixed(4)),
    size,
  )
  const geometryBytes = json.bufferViews[json.images[0].bufferView].byteOffset
  if (recipe.species === 'cat') {
    const key = {
      nodes: json.nodes,
      meshes: json.meshes,
      geometry: sha256(bin.subarray(0, geometryBytes)),
    }
    if (feline.has(recipe.lod)) assert.deepEqual(key, feline.get(recipe.lod))
    else feline.set(recipe.lod, key)
  }
  console.log(entry.model, geometryBytes, 'geometry bytes', texels, 'texture pixels')
}

for (const [i, specimen] of specimens.entries()) {
  for (const lod of ['hero', 'compact']) {
    test(specimen.name + ' ' + lod + ' reproduces a grounded, self-contained GLB', async () => {
      const { compact, ...hero } = manifest[i]
      const { entry, glb } = await renderAsset(specimen, lod)
      assert.deepEqual(entry, lod === 'hero' ? hero : compact)
      check(glb, entry)
    })
  }
}
test('recipe controls are explicit, bounded and editable', async () => {
  for (const coat of ['#ffffff', '#ff6600']) {
    const { entry, glb } = await generate({ species: 'horse', lod: 'compact', coat })
    check(glb, { ...entry, model: 'Custom horse ' + coat })
  }
  const recipe = {
    species: 'horse',
    lod: 'compact',
    coat: '#864830',
    blaze: false,
    girth: 0.94,
    seed: 42,
  }
  const { entry } = await generate(recipe)
  assert.notEqual(entry.sha256, manifest[1].compact.sha256)
  assert.deepEqual(entry.recipe, recipe)
  for (const invalid of [
    { species: 'rat' },
    { seed: -1 },
    { girth: 1.6 },
    { blaze: 3 },
    { lod: 'low' },
    { coat: 'red' },
    { unused: true },
  ]) {
    await assert.rejects(generate({ ...recipe, ...invalid }))
  }
})
