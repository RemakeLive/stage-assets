// SPDX-License-Identifier: MIT
import type { AnimalCatalog, AnimalRow } from './generate.mjs'
import type { MotionData, GLBAnimation } from '../../sdk/motion/types.mjs'
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { zipSync, unzipSync } from 'three/addons/libs/fflate.module.js'
import { controls, createMotion, createSampler, motionVersion } from '../../sdk/motion/index.mjs'
import { readDocument } from '../../sdk/motion/glb.mjs'
import { sha256 } from '../../sdk/shared/export.mjs'

// Run after the site build. Only the built catalog includes both detailed LODs.
const { assets: catalog }: AnimalCatalog = JSON.parse(await readFile('dist/assets/catalog.json', 'utf8'))
const animals = catalog.filter((a): a is AnimalRow => a.id.startsWith('animal-') && !!a.species)
const json = (data: unknown) => Buffer.from(JSON.stringify(data) + '\n')
const files: Record<string, Uint8Array> = {},
  assets = []
for (const row of animals) {
  assert.equal(row.license, 'CC0-1.0', row.id)
  for (const asset of row.compact ? [row, row.compact] : [row]) {
    const id = row.id + (asset === row ? '' : '-compact')
    assert.match(id, /^animal-[a-z0-9-]+$/)
    assert.equal(asset.model, id + '.glb')
    const bytes = await readFile('dist/assets/' + asset.model)
    assert.equal(bytes.length, asset.bytes, id)
    assert.equal(sha256(bytes), asset.sha256, id)
    const binding = createMotion(bytes, row.species)
    assert.ok(binding.rig.ready, id + ' missing ' + binding.rig.missing.join(', '))
    const model = id + '.motion.glb',
      motion = id + '.motion.json'
    assert.ok(!Object.hasOwn(files, model), 'Duplicate asset ' + id)
    files[model] = binding.exportGLB()
    files[motion] = json(binding.data)
    assets.push({
      id,
      name: row.name,
      species: row.species,
      style: row.style,
      lod: asset.recipe?.lod,
      source: { id: row.id, model: asset.model, bytes: asset.bytes, sha256: asset.sha256 },
      model,
      bytes: files[model].length,
      sha256: sha256(files[model]),
      motion,
      motionBytes: files[motion].length,
      motionSha256: sha256(files[motion]),
      clips: binding.clips.map(({ tracks, ...clip }) => ({ ...clip, tracks: tracks.length })),
    })
  }
}
assert.equal(assets.length, 82, 'Expected 72 original models and both LODs of five detailed animals')
files['index.json'] = json({ version: motionVersion, license: 'CC0-1.0', controls, assets })
files['CC0.txt'] = Buffer.from(`Stage Assets / Fauna Motion
Original models, textures, animation and motion data under CC0 1.0 Universal.
https://creativecommons.org/publicdomain/zero/1.0/legalcode

One unit equals one metre. +Y is up. Clip times are in seconds.
Select a named clip from index.json in a glTF player and set its loop mode.
The matching .motion.json contains absolute local transforms for the Stage Assets motion SDK.
`)
files.SHA256SUMS = Buffer.from(
  Object.entries(files)
    .map(([name, b]) => sha256(b) + '  ' + name + '\n')
    .join(''),
)
const zip = zipSync(files, { level: 6, mtime: new Date(2020, 0, 1) })
const reopened = unzipSync(zip)
assert.equal(Object.keys(reopened).length, Object.keys(files).length)
for (const [name, b] of Object.entries(files)) assert.equal(sha256(reopened[name]), sha256(b), name)
const parse = <T,>(name: string): T => JSON.parse(new TextDecoder().decode(reopened[name]))
for (const item of parse<{ assets: typeof assets }>('index.json').assets) {
  const sample = createSampler(parse<MotionData>(item.motion))
  const animations = readDocument(reopened[item.model]).animations
  assert.ok(animations, item.id)
  for (const clip of item.clips) {
    assert.ok(sample(clip.id, clip.duration / 2).length, item.id)
    const animation: GLBAnimation | undefined = animations.find((a) => a.name === clip.id)
    assert.ok(animation?.extras, item.id)
    assert.equal(animation.extras.loop, clip.loop, item.id)
    assert.equal(animation.channels.length, clip.tracks, item.id)
  }
}
await mkdir('dist-pack', { recursive: true })
await writeFile('dist-pack/Fauna-Motion.zip', zip)
console.log(
  'Verified',
  assets.length,
  'animals',
  Object.keys(files).length,
  'files',
  zip.length,
  'bytes',
  sha256(zip),
)
