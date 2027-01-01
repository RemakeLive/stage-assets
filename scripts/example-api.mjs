import {exampleMetadata} from './catalog-metadata.mjs'
// Only reviewed, local TypeScript recipes run at publication time. Vue files
// stay raw source strings for Stage's compiler and sandboxed player.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {gzipSync} from 'node:zlib'
import {createServer} from 'vite'
import {blockTitles, projects} from '../examples/catalog.mjs'

const root = new URL('../', import.meta.url)
const dest = new URL('dist/api/v2/', root)
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const text = s => typeof s === 'string' && s.trim().length && s.length <= 160
const labels = value => text(value?.en) && text(value?.es)
const idPattern = /^[a-z][a-z0-9-]{0,47}$/
const blockPattern = /^[a-z][a-zA-Z0-9]{0,47}$/
const MiB = 1024 ** 2

function durationOf({scenes, sequence}) {
  assert(Array.isArray(scenes) && scenes.length)
  for (const {duration, audio = []} of scenes) {
    assert(duration == null || (Number.isSafeInteger(duration) && duration >= 16 && duration <= 3600000))
    for (const clip of audio) assert.match(clip.src, /^data:audio\/[a-z0-9.+-]+;base64,[a-z0-9+/]+={0,2}$/i)
  }
  const times = sequence
    ? sequence.scenes.map(id => scenes.find(s => s.id === id).duration)
    : scenes.map(s => s.duration)
  assert(times.length)
  if (times.some(t => t == null)) return null
  const duration = sequence ? times.reduce((sum, ms) => sum + ms, 0) : Math.max(...times)
  assert(duration <= 3600000)
  return duration
}

export function encodeExample({id, category, description, tags}, {default: document, samples = [], start}) {
  assert.match(id, idPattern)
  assert(labels(category) && labels(description))
  for (const data of start === undefined ? [document] : [document, start]) {
    assert(data.version === 1 && text(data.name))
    assert(Object.keys(data).every(k => ['version','name','width','height','background','styles','theme',
      'components','scenes','sequence','samples','variants'].includes(k)))
    assert(Object.keys(data.components).length)
    for (const component of Object.values(data.components)) {
      assert(typeof component.source === 'string' && component.source.trim())
    }
  }
  if (start !== undefined) durationOf(start)
  assert(Array.isArray(samples) && samples.every(sample => text(sample.signal)))
  const title = {en: document.name, es: document.name}
  const metadata = {id, editor: 'stage-2d', title, category, description, duration: durationOf(document), ...exampleMetadata(document, samples, tags)}
  return encode(metadata, {version: 1, document, samples, start})
}

export function encodeBlock(id, block) {
  assert.match(id, blockPattern)
  assert(!Object.hasOwn(Object.prototype, id))
  const title = {en: blockTitles[id], es: block.title}
  assert(labels(title))
  assert(typeof block.source === 'string' && block.source.trim() && typeof block.styles === 'string')
  assert([block.layer.x, block.layer.y, block.layer.width, block.layer.height].every(Number.isFinite))
  const {signal} = block
  if (signal !== undefined) {
    assert(text(signal.name) && signal.name.length <= 128)
    assert(signal.data && typeof signal.data === 'object' && !Array.isArray(signal.data))
    assert(Object.keys(signal).every(key => ['name', 'data'].includes(key)))
  }
  return encode({id, title, signal}, {version: 1, block})
}

function encode(metadata, payload) {
  const stem = payload.block ? 'block-' + metadata.id : metadata.id
  const json = Buffer.from(JSON.stringify(payload))
  const body = gzipSync(json, {level: 9})
  assert(body.length <= (payload.block ? 1 : 12) * MiB && json.length <= (payload.block ? 2 : 32) * MiB)
  const sha256 = sha(body)
  return {stem, pin: sha(json), body, entry: {
    ...metadata, thumbnail: stem + '.jpg', file: stem + '-' + sha256 + '.bin',
    encoding: 'gzip', bytes: body.length, jsonBytes: json.length, sha256,
  }}
}

async function preview(file) {
  const bytes = await readFile(new URL('examples/previews/' + file, root))
  assert(bytes.length <= 512 * 1024 && bytes.readUInt16BE(0) === 0xffd8)
  await writeFile(new URL(file, dest), bytes)
}

export async function recipes() {
  // Resolve ?raw and ?inline exactly as in the original gallery. Vite runs
  // in middleware mode without a listener, file watcher or dependency scan.
  const server = await createServer({
    root: fileURLToPath(root), configFile: false, appType: 'custom',
    server: {middlewareMode: true, watch: null, ws: false},
    ssr: {noExternal: [/^@fontsource/]}, optimizeDeps: {noDiscovery: true},
  })
  try {
    const rows = []
    for (const entry of projects) {
      assert.match(entry.id, idPattern)
      const recipe = await server.ssrLoadModule('/examples/' + entry.id + '/document.ts')
      rows.push(encodeExample(entry, recipe))
    }
    const {blocks} = await server.ssrLoadModule('/examples/blocks/index.ts')
    for (const [id, block] of Object.entries(blocks)) rows.push(encodeBlock(id, block))
    return rows
  } finally {
    await server.close()
  }
}

export function checkPins(rows, reviewed) {
  const names = new Set(['yoru-preview'])
  for (const {stem, pin} of rows) {
    assert(!names.has(stem), 'Duplicate preview name: ' + stem)
    names.add(stem)
    assert.equal(pin, reviewed[stem], 'Review the decoded source before updating examples/reviewed.json: ' + stem)
  }
  assert.equal(Object.keys(reviewed).length, rows.length, 'Remove stale review pins')
}

async function publish({includeScenes, inspect}) {
  const rows = await recipes()
  if (inspect) {
    console.log(JSON.stringify(Object.fromEntries(rows.map(({stem, pin}) => [stem, pin])), null, 2))
    return
  }
  checkPins(rows, JSON.parse(await readFile(new URL('examples/reviewed.json', root))))
  const index = {version: 2, projects: [], blocks: []}
  for (const {entry} of rows) (entry.editor ? index.projects : index.blocks).push(entry)
  if (includeScenes) {
    // Resolve 3D files under /api/v1/ to keep the same bytes for both clients.
    const v1 = JSON.parse(await readFile(new URL('../v1/projects.json', dest)))
    assert(v1.version === 1 && v1.projects.every(p => p.editor === 'stage-3d'))
    index.projects.push(...v1.projects)
    // Opt-in supplement. Legacy clients still see only their bounded v1 rows.
    index.tours = 'tours.json'
    const tours = JSON.parse(await readFile(new URL(index.tours, dest)))
    assert(tours.version === 2 && tours.projects.every(p => p.editor === 'stage-3d'))
    const all = [...projects, ...tours.projects, ...(tours.sequences ?? [])].map(p => p.id)
    assert(new Set(all).size === all.length && all.length <= 64)
  }
  const tags = new Map()
  for (const project of index.projects) for (const tag of project.tags ?? []) {
    if (tags.has(tag.id)) assert.deepEqual(tags.get(tag.id), tag, "Conflicting tag " + tag.id)
    tags.set(tag.id, tag)
  }
  const ids = index.projects.map(p => p.id)
  assert(new Set(ids).size === ids.length && ids.length <= 64 && index.blocks.length <= 64)
  const manifest = JSON.stringify(index, null, 2) + '\n'
  assert(Buffer.byteLength(manifest) <= 65536)
  await mkdir(dest, {recursive: true})
  for (const {entry, body} of rows) {
    await preview(entry.thumbnail)
    await writeFile(new URL(entry.file, dest), body)
  }
  await preview('yoru-preview.jpg')
  const notices = await Promise.all(['LICENSE', 'node_modules/vue/LICENSE',
    'node_modules/@fontsource-variable/archivo/LICENSE', 'node_modules/@fontsource-variable/manrope/LICENSE',
    'node_modules/@fontsource/bodoni-moda/LICENSE', 'scripts/paper-flight/Vize-LICENSE',
  ].map(path => readFile(new URL(path, root), 'utf8')))
  await writeFile(new URL('NOTICES.txt', dest), notices.join('\n\n'))
  await writeFile(new URL('projects.json', dest), manifest)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await publish({includeScenes: !process.argv.includes('--2d-only'), inspect: process.argv.includes('--inspect')})
}
