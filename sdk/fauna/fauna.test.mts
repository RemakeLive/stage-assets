// SPDX-License-Identifier: MIT
import type { ModelDocument, Variant, Repaint, RecipeInput } from './types.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { inflateSync } from 'node:zlib'
import { BufferAttribute, Mesh } from 'three'
import * as pets from '../pets/index.mjs'
import { makeCoat } from '../pets/coat.mjs'
import { anatomy } from '../pets/anatomy.mjs'
import {
  arcSampler,
  createRegistry,
  createVariant,
  generateVariant,
  getProfile,
  profiles,
  normalize,
  sha256,
} from './index.mjs'

const styles = ['lowpoly', 'voxel'] as const
function inspect({ glb, texture, recipe, entry }: Variant) {
  const bytes = Buffer.from(glb)
  const length = bytes.readUInt32LE(12)
  const doc: ModelDocument = JSON.parse(bytes.subarray(20, 20 + length).toString('utf8'))
  assert.ok(doc.images)
  const image = doc.bufferViews[doc.images[0].bufferView]
  const bin = bytes.subarray(28 + length)
  assert.ok(bin.subarray(image.byteOffset, image.byteOffset + image.byteLength).equals(texture))
  assert.deepEqual(doc.extras, { recipe, version: 1 })
  assert.equal(doc.materials.length, 1)
  assert.equal(doc.materials[0].name, entry.materialId)
  assert.equal(doc.samplers[0].magFilter, recipe.style === 'voxel' ? 9728 : 9729)
  assert.ok(doc.nodes.some((n) => n.name === 'Body'))
  assert.ok(doc.meshes.every((m) => m.primitives[0].attributes.TEXCOORD_0 != null))
  assert.ok(entry.size.every((v) => v > 0) && entry.triangles < 2200 && entry.bytes < 240000)
  return { nodes: doc.nodes, geometry: bin.subarray(0, image.byteOffset) }
}

function pixels(data: Uint8Array) {
  const png = Buffer.from(data)
  const size = png.readUInt32BE(16)
  const raw = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)))
  const rgb = []
  for (let y = 0; y < size; y++) {
    const start = y * (size * 3 + 1)
    assert.equal(raw[start], 0)
    for (let x = 0; x < size; x++) rgb.push(raw.readUIntBE(start + 1 + 3 * x, 3))
  }
  return rgb
}

test('Pet Studio aliases use the same profiles and reproduce 34 pre-migration GLBs', async () => {
  assert.equal(pets.createPet, createVariant)
  assert.equal(pets.generatePet, generateVariant)
  assert.equal(pets.normalize, normalize)
  for (const species of ['cat', 'dog']) {
    const p = getProfile(species)
    assert.equal(p.paint, makeCoat)
    assert.equal(p.build, anatomy)
    assert.equal(p.patterns, pets.coats[species])
  }
  const custom = {
    species: 'cat',
    shape: 'bobtail',
    tail: 'curl',
    size: 1.023,
    palette: ['#111111', '#223344', '#556677', '#EFDA88'],
    seed: 4294967295,
  }
  const hashes = []
  for (const p of [...pets.presets, {}, { species: 'dog' }, custom])
    for (const style of styles) hashes.push(await sha256(generateVariant({ ...p, style }).glb))
  // SHA-256 of newline-joined GLB digests captured from main at f2a83c3.
  assert.equal(
    createHash('sha256').update(hashes.join('\n')).digest('hex'),
    'ebb97365f96bef9cedd1070c79aa9038901d99cccd9e2cc014ed3bfd2e731183',
  )
})

test('every profile reuses geometry, UVs, pivots and mask IDs for deterministic repaints', () => {
  for (const species of [
    'cat',
    'dog',
    'horse',
    'cow',
    'deer',
    'duck',
    'koi',
    'frog',
    'turtle',
    'pigeon',
    'carp',
    'goldfish',
  ])
    assert.equal(getProfile(species).species, species)
  for (const p of profiles)
    for (const style of styles) {
      let builds = 0
      const registry = createRegistry([
        {
          ...p,
          build(shape) {
            builds++
            for (const k of ['palette', 'pattern', 'seed']) assert.ok(!(k in shape))
            return p.build(shape)
          },
        },
      ])
      const instance = registry.createVariant({ species: p.species, style, resolution: 256 })
      const first = instance.render()
      assert.equal(first.entry.surface, p.surface)
      assert.equal(first.entry.materialId, p.material)
      const geometry = inspect(first)
      const regions = instance.regionMap()
      const ids = pixels(regions)
      const known = new Set([0x010101, ...Object.values(p.masks)])
      assert.ok(ids.every((id) => known.has(id)) && ids.includes(p.masks.eye))
      const colors = pixels(first.texture)
      const tinted = instance.render({ palette: Array<string>(4).fill('#ab01cd') })
      const changed = pixels(tinted.texture)
      assert.notDeepEqual(tinted.texture, first.texture)
      const fixed = new Set(
        ['eye', 'glint', 'hoof', 'horn', 'antler', 'muzzle', 'nostril', 'udder', 'iris', 'bill', 'nose']
          .filter((name) => name !== 'muzzle' || p.material === 'Fur')
          .map((name) => p.masks[name]),
      )
      assert.ok(ids.every((id, i) => !fixed.has(id) || colors[i] === changed[i]))
      if (p.material === 'Fur')
        for (const label of ['face', 'ear', 'tail', 'leg', 'hoof'])
          assert.ok(ids.includes(p.masks[label]), p.species + ' ' + style + ' ' + label)
      assert.deepEqual(inspect(tinted), geometry)
      for (const pattern of Object.keys(p.patterns)) {
        const a = instance.render({ pattern, seed: 0 })
        const b = instance.render({ pattern, seed: 891 })
        assert.deepEqual(inspect(a), geometry)
        assert.deepEqual(inspect(b), geometry)
        assert.deepEqual(a.glb, generateVariant(a.recipe).glb)
        if (p.fixedSeed.includes(pattern)) assert.deepEqual(a.texture, b.texture)
        else assert.notDeepEqual(a.texture, b.texture, p.species + ' ' + pattern)
      }
      assert.equal(builds, 1)
      assert.deepEqual(instance.regionMap(), regions)
      const invalid: Repaint = {}
      Object.assign(invalid, { resolution: 1024 })
      assert.throws(() => instance.render(invalid), /createVariant/)
    }
})

test('arc coordinates follow the same bent centreline from either side of a limb', () => {
  const along = arcSampler([
    [0, 0, 0],
    [0, 3, 0],
    [0, 3, -2],
  ])
  assert.equal(along(0, -1, 0), 0)
  assert.equal(along(1, 2, 0), 0.4)
  assert.equal(along(-1, 2, 0), 0.4)
  assert.equal(along(0, 3, -1), 0.8)
  assert.equal(along(0, 3, -4), 1)
  assert.throws(() =>
    arcSampler([
      [1, 2, 3],
      [1, 2, 3],
    ]),
  )
})

test('local extensions are isolated and malformed profiles and incompatible inputs fail early', () => {
  const duck = getProfile('duck')
  const patterns = structuredClone(duck.patterns)
  const local = createRegistry([...profiles, { ...duck, species: 'drake', patterns, presets: undefined }])
  const defaults = normalize({ species: 'duck' }).palette
  patterns.mallard[0] = '#112233'
  assert.throws(() => {
    local.getProfile('duck').patterns.mallard[0] = '#112233'
  }, TypeError)
  assert.throws(() => {
    local.getProfile('drake').presets[0].seed = -1
  }, TypeError)
  const editable = local.normalize({ species: 'drake' })
  editable.palette[0] = '#abc123'
  assert.deepEqual(local.normalize({ species: 'drake' }).palette, defaults)
  assert.deepEqual(normalize({ species: 'duck' }).palette, defaults)
  assert.equal(local.generateVariant({ species: 'drake' }).entry.materialId, 'Feathers')
  assert.throws(() => getProfile('drake'))
  assert.throws(() => createRegistry([duck, duck]))
  for (const change of [
    { patterns: {} },
    { channels: 'Base' },
    { options: { ears: [2] } },
    { presets: [] },
    { presets: [{ species: 'cat', pattern: 'tabby' }] },
    { masks: { a: 0, b: 1 } },
    { masks: { a: 0x010101 } },
  ]) {
    const malformed = { ...duck }
    Object.assign(malformed, change)
    assert.throws(() => createRegistry([malformed]))
  }
  for (const bad of [
    { ears: 'folded' },
    { pattern: 'tabby' },
    { shape: 'hound' },
    { seed: 2 ** 32 },
    { palette: ['#000000', , '#ffffff', '#dddddd'] },
    { resolution: 2048 },
    { style: 'mesh' },
  ]) {
    const request: RecipeInput = { species: 'koi' }
    Object.assign(request, bad)
    assert.throws(() => normalize(request))
  }
  const edits: ((mesh: Mesh) => void)[] = [
    (o) => o.scale.setScalar(2),
    (o) => (o.geometry.morphAttributes.position = [o.geometry.attributes.position.clone()]),
    (o) =>
      o.geometry.setAttribute(
        'position',
        new BufferAttribute(Float64Array.from(o.geometry.attributes.position.array), 3),
      ),
    (o) => {
      const g = o.geometry
      assert.ok(g.index)
      g.attributes.color.array[3 * g.index.array[1]] ^= 1
    },
  ]
  for (const edit of edits) {
    const invalid = createRegistry([
      {
        ...duck,
        build(shape) {
          const model = duck.build(shape)
          const body = model.getObjectByName('Body')
          assert.ok(body instanceof Mesh)
          edit(body)
          return model
        },
      },
    ])
    assert.throws(() => invalid.createVariant(), /translated|geometry|mask|static/)
  }
})
