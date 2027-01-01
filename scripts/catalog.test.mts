import '../sdk/coast/coast.test.mjs'
import '../sdk/coast/cinema/cinema.test.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

import type { Composition } from '../sdk/voxel-composition.mjs'
import type { CatalogAsset } from './catalog-contract.mjs'
import type { Prefab } from '../src/catalog.js'
type Plan = Composition & { glb: string }
interface Row extends CatalogAsset {
  metersPerUnit?: number
  license: string
  triangles: number
  size: number[]
  recipe?: string
  prefab?: string
  parts?: number
  composition?: string
  compositionSha256?: string
  blocks?: number
}
const catalog: { version: number; assets: Row[] } = JSON.parse(
  await readFile('public/assets/catalog.json', 'utf8'),
)

const budgets: Record<string, number> = {
  'costa-trazo-medium': 85000,
  'costa-trazo-distant': 6000,
  'costa-kiri-medium': 90000,
  'costa-kiri-distant': 22000,
  'costa-patio-medium': 110000,
  'costa-patio-distant': 30000,
  'costa-alto-medium': 80000,
  'costa-alto-distant': 50000,
  'costa-nido-flat': 70000,
  'costa-sol-medium': 95000,
  'costa-sol-distant': 55000,
  'costa-lumbre-home': 85000,
  'costa-ola-residence': 75000,
  'costa-ola-furnished': 140000,
  'costa-villa': 95000,
  'costa-ola': 95000,
  'costa-paseo-medium': 120000,
  'costa-paseo-distant': 50000,
}
test('unique, bounded and genuinely portable GLB assets with original previews', async () => {
  assert.equal(catalog.version, 1)
  assert.equal(new Set(catalog.assets.map((a) => a.id)).size, catalog.assets.length)
  assert.equal(catalog.assets.filter((a) => !/^(costa|hanami|animal)-/.test(a.id)).length, 66)
  assert.equal(new Set(catalog.assets.map((a) => a.style)).size, 7)
  for (const a of catalog.assets) {
    assert.equal(a.license, 'CC0-1.0')
    assert.ok(
      a.triangles > 0 &&
        a.triangles < (budgets[a.id] ?? (a.id.startsWith('hanami-') && a.recipe ? 60000 : 40000)),
      a.id,
    )
    const b = await readFile('public/assets/' + a.model)
    assert.equal(b.length, a.bytes)
    assert.equal(createHash('sha256').update(b).digest('hex'), a.sha256)
    assert.equal(b.readUInt32LE(0), 0x46546c67)
    assert.equal(b.readUInt32LE(4), 2)
    assert.equal(b.readUInt32LE(8), b.length)
    const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString())
    assert.ok(json.meshes.length)
    assert.ok((json.buffers ?? []).every((x: { uri?: string }) => !x.uri))
    assert.ok((json.images ?? []).every((x: { uri?: string }) => !x.uri))
    const preview = await readFile('public/assets/' + a.preview)
    assert.equal(preview.subarray(0, 4).toString(), 'RIFF')
    assert.equal(preview.subarray(8, 12).toString(), 'WEBP')
  }
})

test('all prefab parts use local verified GLBs and preserve transforms', async () => {
  const rows = catalog.assets.filter((x) => x.prefab)
  assert.equal(rows.length, 8)
  for (const row of rows) {
    const p: Prefab & { version: number } = JSON.parse(
      await readFile('public/assets/' + row.prefab, 'utf8'),
    )
    assert.equal(p.version, 1)
    assert.equal(p.objects.length, row.parts)
    for (const o of p.objects) {
      const asset = catalog.assets.find((x) => x.id === o.asset)
      assert.ok(asset)
      const b = Buffer.from(p.assets[o.asset], 'base64')
      assert.equal(createHash('sha256').update(b).digest('hex'), asset.sha256)
      assert.ok(o.position.length === 3 && o.rotation.length === 3 && o.scale.every((n) => n > 0))
    }
  }
})

test('voxel architecture has consistent grid dimensions and embedded original pixel maps', async () => {
  const sizes = {
    'voxel-cottage': [7, 7.5, 7],
    'voxel-lodge': [9, 10.5, 8],
    'voxel-library': [9, 8.5, 9],
    'voxel-chapel': [7, 12, 9],
  }
  for (const [id, size] of Object.entries(sizes)) {
    const a = catalog.assets.find((x) => x.id === id)
    assert(a)
    assert.deepEqual(a.size, size)
    assert.equal(a.metersPerUnit, 1)
    const b = await readFile('public/assets/' + a.model),
      len = b.readUInt32LE(12),
      j = JSON.parse(b.subarray(20, 20 + len).toString())
    assert.ok(j.images.length >= 3)
    for (const image of j.images) {
      assert.equal(image.mimeType, 'image/png')
      const v = j.bufferViews[image.bufferView],
        p = b.subarray(28 + len + (v.byteOffset ?? 0), 28 + len + (v.byteOffset ?? 0) + v.byteLength)
      assert.equal(p.readUInt32BE(16), 16)
      assert.equal(p.readUInt32BE(20), 16)
    }
    assert.ok(
      j.samplers.every(
        (x: { magFilter: number; minFilter: number }) => x.magFilter === 9728 && x.minFilter === 9728,
      ),
    )
    assert.ok(j.meshes.length < 30)
  }
  for (const row of catalog.assets.filter((x) => x.prefab)) {
    const b = await readFile('public/assets/' + row.model),
      len = b.readUInt32LE(12),
      j = JSON.parse(b.subarray(20, 20 + len).toString())
    assert.ok(j.images.length)
    assert.equal(j.scenes[0].nodes.length, row.parts)
  }
})

import {
  validateComposition,
  groupByMaterial,
  visiblePieces,
  visibleInGroup,
} from '../sdk/voxel-composition.mjs'
test('original pre-merge construction plans are deterministic, centered and complete', async () => {
  const rows = catalog.assets.filter((a) => a.composition)
  assert.equal(rows.length, 15)
  for (const row of rows) {
    const b = await readFile('public/assets/' + row.composition)
    assert.equal(createHash('sha256').update(b).digest('hex'), row.compositionSha256)
    const doc: Plan = JSON.parse(b.toString())
    validateComposition(doc)
    assert.equal(doc.pieces.length, row.blocks)
    assert.equal(doc.id, row.id)
    assert.equal(createHash('sha256').update(Buffer.from(doc.glb, 'base64')).digest('hex'), row.sha256)
    const lower = [0, 1, 2].map((i) => Math.min(...doc.pieces.map((p) => p.position[i] - p.size[i] / 2)))
    const upper = [0, 1, 2].map((i) => Math.max(...doc.pieces.map((p) => p.position[i] + p.size[i] / 2)))
    assert.ok(Math.abs(lower[1]) < 1e-5)
    assert.ok(Math.abs(lower[0] + upper[0]) < 1e-5)
    assert.ok(Math.abs(lower[2] + upper[2]) < 1e-5)
    assert.deepEqual(
      upper.map((v, i) => +(v - lower[i]).toFixed(3)),
      row.size,
    )
    const groups = groupByMaterial(doc)
    for (const t of [-1, 0, 1600, 4000, 2000, 1600, 8000]) {
      const n = visiblePieces(doc, t, 0, 4000)
      assert.equal(
        [...groups.values()].reduce((sum, g) => sum + visibleInGroup(g, n), 0),
        n,
      )
    }
    assert.equal(visiblePieces(doc, -1, 0, 4000), 0)
    assert.equal(visiblePieces(doc, 4000, 0, 4000), row.blocks)
  }
})
test('invalid composition and timeline inputs fail closed', async () => {
  const p = JSON.parse(await readFile('public/assets/voxel-cottage.stage-voxels.json', 'utf8'))
  const copy = () => structuredClone(p)
  const changes: ((p: Omit<Composition, 'version'> & { version: number }) => void)[] = [
    (p) => (p.pieces[0].size[1] = 0),
    (p) => (p.pieces[0].material = 'missing'),
    (p) => (p.pieces[1].id = p.pieces[0].id),
    (p) => p.pieces.reverse(),
    (p) => (p.version = 999),
    (p) => (p.palette.stone.texture = 'https://example.com/texture'),
  ]
  for (const mutate of changes) {
    const q = copy()
    mutate(q)
    assert.throws(() => validateComposition(q))
  }
  assert.throws(() => visiblePieces(p, 0, 0, 0))
  assert.throws(() => visiblePieces(p, NaN, 0, 1))
})

import * as THREE from 'three'
import { createVoxelReveal } from '../sdk/three-voxel-reveal.mjs'
test('all material batches preserve maps, box transforms and bounds across reseeks', async () => {
  for (const row of catalog.assets.filter((a) => a.composition)) {
    const doc: Plan = JSON.parse(await readFile('public/assets/' + row.composition, 'utf8'))
    const model = new THREE.Group()
    for (const { texture } of Object.values(doc.palette))
      model.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(),
          new THREE.MeshStandardMaterial({ name: texture, map: new THREE.Texture() }),
        ),
      )
    const build = createVoxelReveal(doc, model),
      groups = groupByMaterial(doc)
    for (const t of [0, 3000, 4000, 1000, 4000]) {
      const visible = build.seek(t)
      for (const mesh of build.object.children) {
        assert(mesh instanceof THREE.InstancedMesh && !Array.isArray(mesh.material))
        const key = mesh.material.name.slice('stage-pixel-'.length),
          rows = groups.get(key)
        assert(rows)
        const matched = model.children.find(
          (o) => o instanceof THREE.Mesh && o.material.name === mesh.material.name,
        )
        assert(matched instanceof THREE.Mesh)
        assert.equal(mesh.material, matched.material)
        assert.equal(mesh.count, rows.filter((r) => r.index < visible).length)
        if (t !== 4000) continue
        rows.forEach(({ piece }, i) => {
          const matrix = new THREE.Matrix4()
          mesh.getMatrixAt(i, matrix)
          const expected = new THREE.Matrix4().makeScale(...piece.size).setPosition(...piece.position)
          assert.ok(matrix.elements.every((x, i) => Math.abs(x - expected.elements[i]) < 1e-5))
          assert.ok(mesh.boundingBox?.containsPoint(new THREE.Vector3(...piece.position)))
        })
      }
    }
    model.add(build.object)
    build.dispose()
    build.dispose()
    assert.equal(build.object.parent, null)
  }
})

import { architecturePack } from './voxel-architecture.mjs'
test('each recipe matches the shipped plan and every merged vertex and UV', async () => {
  const unit = new THREE.BoxGeometry(),
    point = new THREE.Vector3()
  let recipe
  for (const [id, , , build] of architecturePack((p) => (recipe = p))) {
    const model = new THREE.Group()
    build(model)
    const { glb, ...shipped }: Plan = JSON.parse(
      await readFile('public/assets/' + id + '.stage-voxels.json', 'utf8'),
    )
    assert.deepEqual(recipe, shipped)
    const bounds = new THREE.Box3().setFromObject(model),
      center = bounds.getCenter(new THREE.Vector3())
    center.y = bounds.min.y
    for (const mesh of model.children) {
      assert(mesh instanceof THREE.Mesh)
      const material = mesh.material.name.slice('stage-pixel-'.length)
      assert.equal('#' + mesh.material.color.getHexString(), shipped.palette[material].color)
      const pieces = shipped.pieces
        .filter((p) => p.material === material)
        .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
      const { position, uv } = mesh.geometry.attributes
      assert.equal(position.count, pieces.length * unit.attributes.position.count)
      for (let i = 0; i < position.count; i++) {
        const j = i % unit.attributes.position.count,
          p = pieces[Math.floor(i / unit.attributes.position.count)]
        point.fromBufferAttribute(unit.attributes.position, j)
        for (let k = 0; k < 3; k++)
          assert.ok(
            Math.abs(
              position.getComponent(i, k) -
                center.getComponent(k) -
                p.position[k] -
                point.getComponent(k) * p.size[k],
            ) < 1e-5,
          )
        assert.equal(uv.getX(i), unit.attributes.uv.getX(j))
        assert.equal(uv.getY(i), unit.attributes.uv.getY(j))
      }
    }
  }
})
