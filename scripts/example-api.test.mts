import type { Listing, Document2D, Block } from './example-api.mjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import { checkPins, encodeBlock, encodeExample } from './example-api.mjs'

const root = new URL('../', import.meta.url)
const load = (path: string) => readFile(new URL(path, root))
const digest = (data: Buffer) => createHash('sha256').update(data).digest('hex')
const indexBytes = await load('dist/api/v2/projects.json')
const index: { version: number; projects: Listing[]; blocks: Listing[] } = JSON.parse(
  indexBytes.toString('utf8'),
)
const projects = index.projects.filter((p) => p.editor === 'stage-2d')
const reviewed = JSON.parse((await load('examples/reviewed.json')).toString('utf8'))
const MiB = 1024 ** 2

async function decode(
  entry: Listing,
): Promise<{
  version: number
  document: Document2D
  samples: unknown[]
  start: Document2D
  block: Block
}> {
  const block = !entry.editor
  const stem = (block ? 'block-' : '') + entry.id
  assert.deepEqual(Object.keys(entry.title).sort(), ['en', 'es'])
  assert.equal(entry.file, stem + '-' + entry.sha256 + '.bin')
  assert.equal(entry.thumbnail, stem + '.jpg')
  assert.equal(entry.encoding, 'gzip')
  const preview = await load('dist/api/v2/' + entry.thumbnail)
  assert.deepEqual(preview, await load('examples/previews/' + entry.thumbnail))
  const bytes = await load('dist/api/v2/' + entry.file)
  assert.equal(bytes.length, entry.bytes)
  assert.equal(digest(bytes), entry.sha256)
  assert(bytes.length <= (block ? 1 : 12) * MiB)
  const raw = gunzipSync(bytes, { maxOutputLength: (block ? 2 : 32) * MiB })
  assert.equal(raw.length, entry.jsonBytes)
  // Pins were derived independently from the original Stage editor recipes.
  assert.equal(digest(raw), reviewed[stem], stem)
  const data = JSON.parse(raw.toString('utf8'))
  assert.equal(data.version, 1)
  return data
}

test('v2 preserves the original source projects, sample signals and reusable blocks', async () => {
  assert(indexBytes.length <= 65536 && index.version === 2)
  assert(index.projects.length <= 64 && index.blocks.length <= 64)
  assert.equal(new Set(index.projects.map((p) => p.id)).size, index.projects.length)
  assert.equal(new Set(index.blocks.map((b) => b.id)).size, index.blocks.length)
  for (const id of [
    'engine',
    'impact',
    'music',
    'animation',
    'overlay',
    'presentation',
    'webgl',
    'yoru',
    'nadir',
  ]) {
    assert(projects.some((p) => p.id === id))
  }
  for (const entry of projects) {
    const { document, samples, start } = await decode(entry)
    assert(Array.isArray(samples))
    assert.equal(entry.title.es, document.name)
    assert(Object.values(document.components).every((c) => c.source.trim()))
    if (entry.id === 'yoru') {
      assert.deepEqual(
        document,
        JSON.parse((await load('examples/yoru/Yoru-Final.stage.json')).toString('utf8')),
      )
      const final = structuredClone(start)
      final.components.Yoru.source = final.components.Yoru.source
        .replace('const ridges = 0', 'const ridges = 7')
        .replace('const shrine = false', 'const shrine = true')
        .replace('const lanterns = 0', 'const lanterns = 108')
      assert.deepEqual(final, document)
    }
    if (['overlay', 'presentation', 'nadir'].includes(entry.id)) assert.equal(entry.duration, null)
    if (entry.id === 'animation') assert.equal(entry.duration, 10900)
  }
  assert(index.blocks.length >= 15)
  for (const entry of index.blocks) {
    const { block } = await decode(entry)
    assert.equal(block.title, entry.title.es)
    assert.deepEqual(entry.signal, block.signal)
    assert(block.source.trim())
  }
  const notices = await load('dist/api/v2/NOTICES.txt')
  for (const notice of [
    'MIT License',
    'Archivo Project',
    'Manrope',
    'Bodoni',
    'Copyright (c) 2026 ubugeeei',
  ])
    assert(notices.includes(notice))
  assert.deepEqual(
    await load('dist/api/v2/yoru-preview.jpg'),
    await load('examples/previews/yoru-preview.jpg'),
  )
})

test('v2 references the original v1 scene rows and assets without copying binaries', async () => {
  const scenes = index.projects.filter((p) => p.editor === 'stage-3d')
  if (process.argv.includes('--2d-only')) return assert.equal(scenes.length, 0)
  assert.deepEqual(
    scenes,
    JSON.parse((await load('dist/api/v1/projects.json')).toString('utf8')).projects,
  )
  for (const scene of scenes) await assert.rejects(load('dist/api/v2/' + scene.file), { code: 'ENOENT' })
})

test('reject unsafe IDs, unreviewed changes, invalid timing, remote audio and invalid blocks', () => {
  const label = { en: 'Mini', es: 'Mini' }
  const item = { id: 'new-id', category: label, description: label }
  const document = {
    name: 'Mini',
    version: 1,
    width: 480,
    height: 270,
    components: { piece: { source: '<template><p /></template>' } },
    scenes: [{ id: 'demo', duration: 16, layers: [{ id: 'one', component: 'piece' }] }],
  }
  const row = encodeExample(item, { default: document })
  assert.equal(row.entry.duration, 16)
  const approved = { [row.stem]: row.pin }
  checkPins([row], approved)
  assert.throws(() => checkPins([row], { [row.stem]: 'mismatch' }))
  assert.throws(() => checkPins([row, row], approved))
  assert.throws(() => checkPins([{ ...row, stem: 'yoru-preview' }], approved))
  assert.throws(() => encodeExample({ ...item, id: '../other' }, { default: document }))
  assert.throws(() => encodeExample(item, { default: Object.assign({}, document, { modules: {} }) }))
  for (const patch of [
    { duration: 15 },
    { duration: 3600001 },
    { audio: [{ src: 'https://example.org/sound' }] },
  ]) {
    const invalid = { ...document, scenes: [{ ...document.scenes[0], ...patch }] }
    assert.throws(() => encodeExample(item, { default: invalid }))
    assert.throws(() => encodeExample(item, { default: document, start: invalid }))
  }
  const block = {
    source: '<template><p /></template>',
    styles: '',
    title: 'Aviso',
    layer: { x: 0, y: 0, width: 50, height: 50 },
  }
  assert.equal(encodeBlock('alert', block).entry.id, 'alert')
  for (const id of ['constructor', '../other', 'a-b']) assert.throws(() => encodeBlock(id, block))
  assert.throws(() => encodeBlock('alert', { ...block, signal: { name: 'a'.repeat(129), data: {} } }))
  assert.throws(() => encodeBlock('alert', { ...block, source: 'a'.repeat(2 * MiB) }))
})

test('directory metadata is optional, bounded and stable independently of the payload', async () => {
  const { metadata, exampleMetadata } = await import('./catalog-metadata.mjs')
  const tag = { id: 'topic-art', en: 'Art', es: 'Arte' }
  assert.deepEqual(metadata({}), {})
  assert.deepEqual(metadata({ width: 480.5, height: 270 }), {
    dimensions: { width: 480.5, height: 270 },
  })
  assert.deepEqual(metadata({}, [tag]), { tags: [tag] })
  assert.throws(() => metadata({ width: 1 }))
  assert.throws(() => metadata({ width: 16385, height: 1 }))
  assert.throws(() => metadata({}, [tag, tag]))
  assert.throws(() => metadata({}, [{ ...tag, es: ' ' }]))
  assert.throws(() => metadata({}, [{ ...tag, id: 'bad/id' }]))
  assert.throws(() => Reflect.apply(exampleMetadata, undefined, [{ scenes: [] }, [], '']))
  assert.throws(() => exampleMetadata({ scenes: [] }, [], [{ ...tag, id: 'audio' }]))
  for (const entry of projects) {
    const { document } = await decode(entry)
    assert.deepEqual(entry.dimensions, { width: document.width, height: document.height })
    const ids = (entry.tags ?? []).map((t) => t.id)
    assert.deepEqual(ids, [...new Set(ids)].sort())
    assert.equal(ids.includes('multi-scene'), document.scenes.length > 1)
    assert.equal(
      ids.includes('audio'),
      document.scenes.some((scene) => scene.audio?.length),
    )
  }
})
