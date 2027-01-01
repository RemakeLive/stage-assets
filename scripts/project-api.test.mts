import type {
  Catalog,
  Credits,
  FileInfo,
  Payload,
  Placement,
  SceneDocument,
  SceneProps,
  Shot,
  Tag,
} from './catalog-contract.mjs'
import type { Listing } from './example-api.mjs'
import type { catalogOutdoors } from './catalog-outdoors.mjs'

interface Item extends Listing {
  format?: string
  duration: number
  assetBytes: number
  tags: Tag[]
  credits: Credits
  tour?: { id: string; name: string }
  audio?: FileInfo
  layerName?: string
  outdoors: ReturnType<typeof catalogOutdoors>
}
type Directory = { version: number; projects: Item[]; sequences: Item[]; tours: string }
type Chapter = {
  project: Item
  duration: number
  fadeIn: number
  fadeOut: number
  shots: Required<Shot>[]
}
interface Gltf {
  scenes: { nodes: number[] }[]
  scene?: number
  nodes: { matrix: number[] }[]
  materials: { name: string; alphaMode?: string }[]
  images: { uri?: string; bufferView: number }[]
  bufferViews: { byteOffset: number; byteLength: number }[]
  buffers: object[]
  animations?: { channels: unknown[] }[]
}
// Deliberately malformed candidates exercise the runtime reader.
type FixtureProps = Omit<SceneProps, 'objects' | 'shaderPack' | 'atmosphereKeys'> & {
  objects: (Omit<Placement, 'keys'> & { keys?: { at: number; scale?: number[] }[] })[]
  atmosphereKeys?: ({ at: number } & Record<string, unknown>)[]
  shaderPack: ReturnType<typeof grade> & Record<string, unknown>
}
type Mutation = (
  props: FixtureProps,
  doc: { scenes: { duration: number; audio?: object[] }[]; credits?: Credits },
) => void
function parse<T>(bytes: Buffer): T {
  return JSON.parse(bytes.toString('utf8'))
}

import './paper-flight/rig.test.mjs'
import './paper-flight/sets/sets.test.mjs'
import './paper-flight/score.test.mjs'
import './costa/harbor/harbor.test.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { gunzipSync, gzipSync } from 'node:zlib'
import { audioReference, encodeProject } from './project-api.mjs'
import { grade } from './hanami/grade.mjs'
import { isDeepStrictEqual } from 'node:util'

const beaches = ['beach-cove', 'beach-basalt', 'beach-cape']
const dir = new URL('../dist/api/v1/', import.meta.url)
const digest = (b: Buffer) => createHash('sha256').update(b).digest('hex')
test('v1 index resolves to bounded, data-only scene payloads', async () => {
  const index = await readFile(new URL('projects.json', dir))
  assert(index.length <= 65536)
  const { version, projects } = parse<Directory>(index)
  assert.equal(version, 1)
  for (const id of ['costa', 'hanami', 'hanami-pond', 'paper-flight', ...beaches])
    assert(projects.some((row) => row.id === id))
  for (const row of projects) {
    assert.equal(row.editor, 'stage-3d')
    assert.equal(row.file, row.id + '-' + row.sha256 + '.bin')
    assert.equal(row.encoding, 'gzip')
    assert.equal(row.thumbnail, row.id + '.webp')
    assert((await readFile(new URL(row.thumbnail, dir))).length > 0)
    const bytes = await readFile(new URL(row.file, dir))
    assert.equal(bytes.length, row.bytes)
    assert.equal(digest(bytes), row.sha256)
    const raw = gunzipSync(bytes, { maxOutputLength: 32 * 1024 ** 2 })
    assert.equal(raw.length, row.jsonBytes)
    const data = parse<Payload>(raw)
    assert.deepEqual(Object.keys(data).sort(), [
      'background',
      'duration',
      'height',
      'name',
      'props',
      'version',
      'width',
    ])
    assert.equal(data.duration, row.duration)
    assert(!data.props.shaderPack && !data.props.actors.length)
    assert(data.props.shots.length && data.props.objects.length)
  }
})
test('an additional ID requires no reader update, rejects bad paths, changed source or shaders', () => {
  const sample = (shaderPack?: unknown, duration = 1000, patch = {}) =>
    Buffer.from(
      JSON.stringify({
        name: 'Demo',
        width: 800,
        height: 600,
        background: '#222222',
        scenes: [
          {
            start: 'load',
            loop: true,
            duration,
            layers: [
              {
                component: 'Characters',
                props: {
                  actors: [],
                  shots: [{ at: 0, from: [0, 0, 4], to: [0, 0, 0] }],
                  objects: [{ id: 'cube', kind: 'box', position: [0, 0, 0] }],
                  shaderPack,
                  ...patch,
                },
              },
            ],
          },
        ],
      }),
    )
  const data = sample()
  const title = { en: 'Demo', es: 'Demo' }
  const row = { id: 'demo-3', data, title, description: title, expected: digest(data) }
  assert.equal(encodeProject(row).entry.id, row.id)
  const encode = (data: Buffer) => encodeProject({ ...row, data, expected: digest(data) })
  const minimum = encode(sample(undefined, 16))
  assert.equal(minimum.entry.duration, 16)
  const { props } = parse<Payload>(gunzipSync(minimum.body))
  assert.deepEqual(props.shots, [{ at: 0, from: [0, 0, 4], to: [0, 0, 0] }])
  assert.deepEqual(props.objects, [{ id: 'cube', kind: 'box', position: [0, 0, 0] }])
  for (const invalid of [1, 15, 16.5, 3600001]) assert.throws(() => encode(sample(undefined, invalid)))
  assert.equal(encode(sample(undefined, 3600000)).entry.duration, 3600000)
  for (const patch of [{ shots: [{}] }, { objects: [{}] }])
    assert.throws(() => encode(sample(undefined, 16, patch)))
  assert.throws(() => encodeProject({ ...row, id: '../demo' }))
  assert.throws(() => encodeProject({ ...row, expected: 'mismatch' }))
  const bad = sample({ source: 'unsupported' })
  assert.throws(() => encodeProject({ ...row, data: bad, expected: digest(bad) }))
})

test('the tour directory reconstructs every verified portable project, including all placements and keys', async () => {
  const load = (file: string) => readFile(new URL(file, dir))
  const catalog = parse<Catalog>(await load('../../../public/assets/catalog.json'))
  const legacy = parse<Directory>(await load('projects.json')).projects
  const index = parse<Directory>(await load('../v2/projects.json'))
  assert.equal(index.tours, 'tours.json')
  const bytes = await load('../v2/tours.json')
  assert(bytes.length <= 65536)
  const { version, projects } = parse<Directory>(bytes)
  assert.equal(version, 2)
  const expected = catalog.projects.map((p) => (p.id === 'hanami-light-tour' ? 'hanami' : p.id))
  assert.deepEqual(
    projects.map((p) => p.id).sort(),
    [...expected, 'costa', 'hanami-pond', 'paper-flight', ...beaches].sort(),
  )
  const assets = new Map(catalog.assets.map((row) => [row.sha256, row]))
  assert.equal(
    new Set([
      ...projects.map((p) => p.id),
      ...index.projects.filter((p) => p.editor === 'stage-2d').map((p) => p.id),
    ]).size,
    projects.length + index.projects.length - legacy.length,
  )
  assert.equal(projects.filter((row) => row.tour).length, catalog.projects.length)
  assert.deepEqual(
    projects.filter((p) => p.audio).map((p) => p.id),
    ['paper-flight'],
  )
  for (const { credits, tour, layerName, outdoors, dimensions, tags, audio, ...row } of projects.filter(
    (p) => !p.format,
  )) {
    assert.deepEqual(
      row,
      legacy.find((item) => item.id === row.id),
    )
    assert(credits.characters.license.startsWith('MIT License'))
    const data = parse<Payload>(gunzipSync(await load(row.file)))
    assert.deepEqual(dimensions, { width: data.width, height: data.height })
    if (row.id === 'paper-flight') {
      assert.equal(outdoors, undefined)
      assert.equal(tour, undefined)
      assert.equal(layerName, 'Paper Flight')
      assert(audio)
      assert.deepEqual(
        tags.map((t) => t.id),
        ['audio', 'camera', 'glb', 'model-animation'],
      )
      continue
    }
    assert(tags.some((tag) => tag.id === 'reflections'))
    const harbor = row.id === 'costa'
    assert.equal(outdoors.version, 1)
    assert.equal(outdoors.cycleMs, row.duration)
    assert.equal(outdoors.water.reflection, 'planar')
    if (beaches.includes(row.id)) {
      assert.deepEqual(outdoors.water, {
        object: 'sea',
        material: 'material:0',
        level: 0,
        reflectivity: 0.92,
        reflection: 'planar',
        ripples: outdoors.wind,
      })
      const { shots, objects } = data.props
      assert.equal(shots.length, 6)
      assert.equal(shots.at(-1)!.at, row.duration - 1)
      const keys = objects.find((o) => o.id === 'wash')!.keys!
      assert.deepEqual({ ...keys[0], at: row.duration }, keys.at(-1))
      assert.notDeepEqual(keys[0].position, keys[12].position)
      for (const id of ['sea', 'beach', 'cliffs', 'wash']) {
        const bytes = Buffer.from(objects.find((o) => o.id === id)!.glb!, 'base64')
        assert(bytes.length <= 8 * 1024 ** 2)
        const doc = parse<Gltf>(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
        if (id === 'sea') assert.equal(doc.materials[0].name, 'Sea surface')
        if (id === 'wash') assert.equal(doc.materials[0].alphaMode, 'BLEND')
      }
      continue
    }
    assert.equal(outdoors.water.object, harbor ? 'costa-bay' : 'planting-0')
    assert.equal(outdoors.water.material, harbor ? 'material:0' : 'material:6')
    assert.deepEqual(outdoors.dome, harbor ? { object: 'costa-bay', material: 'material:8' } : undefined)
    const model = data.props.objects.find((o) => o.id === outdoors.water.object)
    const bytes = Buffer.from(model!.glb!, 'base64')
    const doc = parse<Gltf>(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
    const root = doc.nodes[doc.scenes[doc.scene ?? 0].nodes[0]]
    assert(Math.abs(root.matrix[13] + (harbor ? 0 : -0.18) - outdoors.water.level) < 1e-5)
    assert.equal(doc.materials[harbor ? 0 : 6].name, harbor ? 'Turquoise bay' : 'Jade pond')
    if (harbor) assert.equal(doc.materials[8].name, 'Harbor sky')
  }
  for (const tour of catalog.projects) {
    const id = tour.id === 'hanami-light-tour' ? 'hanami' : tour.id
    const row = projects.find((p) => p.id === id)!
    assert.deepEqual(row.tour, { id: tour.id, name: tour.name })
    const path = id === 'hanami' ? '' : '../v2/'
    assert.equal(row.format, path ? 'models-v2' : undefined)
    assert.equal(row.editor, 'stage-3d')
    assert.equal(row.duration, tour.duration)
    assert.equal(row.thumbnail, id + '.webp')
    const preview = await load(path + row.thumbnail)
    assert(preview.length <= 512 * 1024 && preview.toString('ascii', 8, 12) === 'WEBP')
    assert.equal(row.file, id + '-' + row.sha256 + '.bin')
    const compressed = await load(path + row.file)
    assert.equal(row.encoding, 'gzip')
    assert.equal(compressed.length, row.bytes)
    assert(compressed.length <= 24 * 1024 ** 2)
    assert.equal(digest(compressed), row.sha256)
    const raw = gunzipSync(compressed, { maxOutputLength: 48 * 1024 ** 2 })
    assert.equal(raw.length, row.jsonBytes)
    const scene = parse<Payload & { components?: unknown; models: (string | FileInfo)[] }>(raw)
    assert.equal(scene.version, path ? 2 : 1)
    const original = await load('../../assets/' + tour.file)
    assert.equal(original.length, tour.bytes)
    assert.equal(digest(original), tour.sha256)
    const source = parse<SceneDocument>(original)
    for (const key of ['name', 'width', 'height', 'background'] as const)
      assert.equal(scene[key], source[key])
    assert.equal(scene.duration, source.scenes[0].duration)
    assert.equal(row.layerName, source.scenes[0].layers[0].name)
    assert.deepEqual(scene.credits ?? row.credits, source.credits)
    assert(!scene.components && !scene.props.shaderPack)
    assert(!raw.includes('"source":') && !raw.includes('"fragment":'))
    if (path) {
      assert.deepEqual(row.title, { en: tour.name, es: tour.name })
      const refs = scene.models.filter((model) => typeof model !== 'string')
      assert(refs.length <= 16)
      assert.equal(
        row.assetBytes,
        refs.reduce((total, ref) => total + ref.bytes, 0),
      )
      assert(row.assetBytes <= 32 * 1024 ** 2)
      for (const ref of refs) {
        const asset = assets.get(ref.sha256)!
        assert.match(ref.file, /^(?:[a-z0-9]+-)*[a-z0-9]+\.glb$/)
        assert.deepEqual(ref, { file: asset.model, bytes: asset.bytes, sha256: asset.sha256 })
        assert(ref.bytes >= 128 * 1024 && ref.bytes <= 8 * 1024 ** 2)
        const bytes = await load('../../assets/' + ref.file)
        assert.equal(bytes.length, ref.bytes)
        assert.equal(digest(bytes), ref.sha256)
        scene.models[scene.models.indexOf(ref)] = bytes.toString('base64')
      }
      assert.equal(new Set(scene.models).size, scene.models.length)
      const largest = scene.models
        .flatMap((glb) => {
          assert(typeof glb === 'string')
          const asset = assets.get(digest(Buffer.from(glb!, 'base64')))
          if (!asset || asset.bytes < 128 * 1024) return []
          return [{ sha256: asset.sha256, cost: gzipSync(glb, { level: 9 }).length }]
        })
        .sort((a, b) => b.cost - a.cost)
        .slice(0, 16)
      assert.deepEqual(refs.map((r) => r.sha256).sort(), largest.map((r) => r.sha256).sort())
      const used = new Set()
      for (const object of scene.props.objects) {
        assert(!('glb' in object))
        if (object.kind === 'model') {
          used.add(object.modelIndex)
          assert(object.modelIndex !== undefined)
          const encoded = scene.models[object.modelIndex]
          assert(typeof encoded === 'string')
          object.glb = encoded
          delete object.modelIndex
        }
      }
      assert.equal(used.size, scene.models.length)
      if (scene.grade) {
        assert(['paper', 'diffusion'].includes(scene.grade.preset))
        scene.props.shaderPack = { ...grade(scene.grade.preset === 'paper'), name: scene.grade.name }
      }
    }
    // Compare the complete hierarchy and tracks without printing megabytes of GLBs on failure.
    assert(isDeepStrictEqual(scene.props, source.scenes[0].layers[0].props), id)
  }
})

test('Paper Flight keeps the editable camera and self-contained animated models in the v1 envelope', async () => {
  const { makeFlight } = await import('./paper-flight/project.mjs')
  const source = parse<SceneDocument>(makeFlight())
  const { projects } = parse<Directory>(await readFile(new URL('../v2/tours.json', dir)))
  const row = projects.find((p) => p.id === 'paper-flight')!
  assert.equal(row.format, undefined)
  assert.deepEqual(row.title, { en: 'Paper Flight · Vize', es: 'Vuelo de papel · Vize' })
  assert.deepEqual(row.credits, source.credits)
  const raw = gunzipSync(await readFile(new URL(row.file, dir)), { maxOutputLength: 32 * 1024 ** 2 })
  const { version, name, width, height, duration, props } = parse<Payload>(raw)
  assert.deepEqual([version, name, width, height, duration], [1, row.title.en, 1920, 1080, 22000])
  assert(isDeepStrictEqual(props, source.scenes[0].layers[0].props), 'Changed model, track or shot')
  assert(!raw.includes('"source":') && !raw.includes('"fragment":'))
  assert(props.shots.length > 1 && props.shots[0].at === 0)
  for (const [i, shot] of props.shots.entries()) {
    if (i) assert(shot.at > props.shots[i - 1].at)
    assert.notDeepEqual(shot.from, shot.to)
  }
  const models = props.objects.filter((o) => o.kind === 'model')
  assert.deepEqual(
    models.map((o) => o.id),
    ['dart', 'studio'],
  )
  assert(models.every((o) => o.animation?.enabled))
  for (const { id, glb, animation } of models) {
    const bytes = Buffer.from(glb!, 'base64')
    assert(bytes.length <= 8 * 1024 ** 2, id)
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
    assert.equal(bytes.readUInt32LE(4), 2)
    assert.equal(bytes.readUInt32LE(8), bytes.length)
    const model = parse<Gltf>(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
    for (const buffer of model.buffers) assert(!('uri' in buffer), id)
    if (id === 'dart') {
      const art = ['public.png', 'reverse.png']
      const bin = 28 + bytes.readUInt32LE(12)
      assert.equal(model.images.length, art.length)
      for (const [i, image] of model.images.entries()) {
        const { byteOffset, byteLength } = model.bufferViews[image.bufferView]
        const expected = await readFile(new URL('./paper-flight/art/' + art[i], import.meta.url))
        assert(bytes.subarray(bin + byteOffset, bin + byteOffset + byteLength).equals(expected), art[i])
      }
    }
    for (const image of model.images ?? []) {
      if (image.uri !== undefined) assert.match(image.uri, /^data:image\/(png|jpeg|webp);base64,/i)
    }
    if (animation?.enabled) assert(model.animations?.[animation.clip]?.channels.length, id)
  }
})

test('only the supplement references the reviewed Paper Flight MP3', async () => {
  const load = (file: string) => readFile(new URL(file, dir))
  const { projects, sequences } = parse<Directory>(await load('../v2/tours.json'))
  const row = projects.find((p) => p.id === 'paper-flight')!
  const source = await load('../../../scripts/paper-flight/art/mix.mp3')
  assert(source.length <= 352896, 'Paper Flight audio budget exceeded')
  assert.deepEqual(row.audio, {
    file: 'paper-flight-' + digest(source) + '.mp3',
    bytes: source.length,
    sha256: digest(source),
  })
  assert((await load('../v2/' + row.audio.file)).equals(source))
  await assert.rejects(load(row.audio.file), { code: 'ENOENT' })
  for (const file of ['projects.json', '../v2/projects.json']) {
    const base = parse<Directory>(await load(file)).projects.find((p) => p.id === row.id)!
    assert(!('audio' in base))
    assert.equal(base.file, row.file)
    assert.equal(base.sha256, row.sha256)
  }
  assert(!('audio' in parse<object>(gunzipSync(await load(row.file)))))
  assert(sequences.every((p) => !('audio' in p)))
})

test('audio publication rejects an unreviewed file, invalid scene, size or MPEG timeline', async () => {
  const data = await readFile(new URL('./paper-flight/art/mix.mp3', import.meta.url))
  const scene = { id: 'demo', editor: 'stage-3d', duration: 22000, bytes: 1024 }
  const ref = (patch = {}, buffer: Buffer = data) =>
    audioReference({ ...scene, ...patch }, buffer, digest(buffer))
  assert.equal(ref().file, 'demo-' + digest(data) + '.mp3')
  assert.throws(() => audioReference(scene, data, 'mismatch'), /Unexpected audio revision/)
  for (const patch of [
    { id: '../invalid' },
    { editor: 'stage-2d' },
    { format: 'models-v2' },
    { format: 'sequence-v1' },
    { duration: 120001 },
    { duration: 20000 },
    { bytes: 12 * 1024 ** 2 - data.length + 1 },
  ])
    assert.throws(() => ref(patch))
  assert.throws(() => ref({}, data.subarray(0, -1)))
  assert.throws(() => ref({}, Buffer.alloc(96)))
  const tagged = Buffer.concat([Buffer.from('ID3\x04\0\0\0\0\0\0'), data])
  assert.equal(ref({}, tagged).bytes, tagged.length)
  tagged[6] = 128
  assert.throws(() => ref({}, tagged))
})

test('new catalog IDs use data-only payloads and reject invalid models, tracks, grades and credits', () => {
  const id = 'new-tour'
  const title = { en: 'Demo', es: 'Demo' }
  const tour = { name: 'Demo', duration: 5000 }
  const encode = (change: Mutation = () => {}) => {
    const props: FixtureProps = {
      actors: [],
      shots: [{ at: 0, from: [0, 0, 3], to: [0, 0, 0] }],
      objects: [{ id: 'box', kind: 'box', position: [1, 2, 3] }],
      shaderPack: grade(),
    }
    const document = {
      version: 1,
      name: tour.name,
      width: 640,
      height: 360,
      background: '#101010',
      components: { Characters: { source: 'this must never be published' } },
      scenes: [
        {
          start: 'load',
          loop: true,
          duration: tour.duration,
          layers: [{ component: 'Characters', props }],
        },
      ],
    }
    change(props, document)
    const data = Buffer.from(JSON.stringify(document))
    return encodeProject({ id, title, description: title, data, expected: digest(data), tour })
  }
  const { body, entry } = encode()
  assert.equal(entry.id, id)
  assert.equal(entry.format, 'models-v2')
  assert.equal(entry.assetBytes, 0)
  const decoded = parse<Payload & { components?: unknown }>(gunzipSync(body))
  assert.deepEqual(decoded.grade, { preset: 'diffusion', name: grade().name })
  assert(!decoded.components && !decoded.props.shaderPack && !decoded.credits)
  assert.deepEqual(decoded.models, [])
  const track = (length: number) =>
    Array.from({ length }, (_, at) => ({
      at,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [0.0001, 1, 1000],
    }))
  const groups = (p: FixtureProps, depth: number) => {
    for (let i = 1; i <= depth; i++) {
      const id = 'group-' + i
      p.objects.at(-1)!.parent = id
      p.objects.push({ id, kind: 'group', position: [0, 0, 0] })
    }
  }
  assert.doesNotThrow(() =>
    encode((p) => {
      Object.assign(p.objects[0], {
        visible: false,
        keys: track(1024),
        material: { opacity: 0, emissive: '#22AB00', emissiveIntensity: 10 },
      })
      groups(p, 8)
      p.shots[0].fov = 10
      p.shots.push({ ...p.shots[0], at: 0.25, fov: 100 })
      p.atmosphereKeys = [{ at: 0, floor: false, fogNear: 0, sky: '#000000' }]
      p.lighting = { exposure: 0.3, fill: 2, fog: 0.25 }
      p.captions = [{ at: 0, text: 'Opening' }]
    }),
  )
  assert.throws(
    () =>
      encode((p) => {
        const keys = track(1024)
        p.objects = Array.from({ length: 65 }, (_, i) => ({ ...p.objects[0], id: 'box-' + i, keys }))
      }),
    /Too many tour transform keys/,
  )
  for (const change of [
    (p) => {
      p.shaderPack.name = 'x'.repeat(101)
    },
    (p) => {
      p.shaderPack.fragment += ' '
    },
    (p) => {
      p.shaderPack.version = 3
    },
    (p) => {
      p.shaderPack.varying = 'uv'
    },
    (p) => {
      p.shaderPack.extra = 'unsupported'
    },
    (p) => {
      p.objects[0].parent = 'box'
    },
    (p) => {
      p.objects[0].parent = 'missing'
    },
    (p) => {
      p.objects.push({ ...p.objects[0], id: 'child', parent: 'box' })
    },
    (p) => {
      groups(p, 9)
    },
    (p) => {
      p.objects[0].id = 'x'.repeat(101)
    },
    (p) => {
      p.objects[0].id = '@world'
    },
    (p) => {
      p.objects[0].name = 'x'.repeat(101)
    },
    (p) => {
      p.objects[0].scale = [1, 0, 1]
    },
    (p) => {
      p.objects[0].position[0] = 1e7
    },
    (p) => {
      p.objects[0].material = { roughness: 1.1 }
    },
    (p) => {
      p.objects[0].material = { emissive: 'invalid' }
    },
    (p) => {
      p.objects[0].material = { url: 'external' }
    },
    (p) => {
      p.objects[0].keys = track(1025)
    },
    (p) => {
      p.objects[0].keys = [{ ...track(1)[0], scale: [1, -1, 1] }]
    },
    (p) => {
      p.objects = Array.from({ length: 9 }, (_, i) => ({
        kind: 'light',
        id: 'l' + i,
        position: [0, 0, 0],
      }))
    },
    (p) => {
      p.objects[0].modelIndex = 0
    },
    (p) => {
      p.objects[0].kind = 'model'
    },
    (p) => {
      p.objects[0].keys = [{ at: 6000 }]
    },
    (p) => {
      p.shots.push({ ...p.shots[0] })
    },
    (p) => {
      p.shots[0].to = p.shots[0].from
    },
    (p) => {
      p.shots[0].fov = 9
    },
    (p) => {
      p.shots[0].fov = 101
    },
    (p) => {
      p.lighting = { exposure: 3 }
    },
    (p) => {
      p.atmosphere = { floor: 'false' }
    },
    (p) => {
      p.atmosphereKeys = [{ at: 10, fogFar: 201 }]
    },
    (p) => {
      p.captions = [{ at: -1, text: 'Before start' }]
    },
    (p) => {
      p.captions = [{ at: 0, text: 'x'.repeat(8193) }]
    },
    (p) => {
      p.objects[0].glb = 'invalid'
    },
    (p) => {
      p.objects.push({ ...p.objects[0] })
    },
    (_, d) => {
      d.scenes[0].duration++
    },
    (_, d) => {
      d.credits = { characters: { url: 'other', license: 'MIT' } }
    },
    (_, d) => {
      d.scenes[0].audio = [{}]
    },
  ] satisfies Mutation[])
    assert.throws(() => encode(change))
})

test('baked voxel styles come from catalog hashes, never the project name', async () => {
  const { sceneMetadata } = await import('./catalog-metadata.mjs')
  const source = Buffer.from('model')
  const props = { objects: [{ kind: 'model', glb: source.toString('base64') }], shots: [] }
  const doc = { name: 'Voxel', scenes: [{ layers: [{ props }] }] }
  const models = new Map()
  assert.deepEqual(
    sceneMetadata(doc, models).tags!.map((t) => t.id),
    ['glb'],
  )
  models.set(createHash('sha256').update(source).digest('hex'), { style: 'Garden / Voxel' })
  assert.deepEqual(
    sceneMetadata(doc, models).tags!.map((t) => t.id),
    ['glb', 'voxel'],
  )
})

test('the animated model label follows enabled clips on GLB placements only', async () => {
  const { sceneMetadata } = await import('./catalog-metadata.mjs')
  const model = { kind: 'model', glb: 'Z2xURg==', animation: { enabled: false } }
  const props = { objects: [model], shots: [] }
  const doc = { scenes: [{ layers: [{ props }] }] }
  const labels = () => sceneMetadata(doc, new Map()).tags!.map((tag) => tag.id)
  assert.deepEqual(labels(), ['glb'])
  model.animation.enabled = true
  assert.deepEqual(labels(), ['glb', 'model-animation'])
})

test('Three Shores uses verified source scenes, matching camera cuts and a warm transition', async () => {
  const load = (file: string) => readFile(new URL('../v2/' + file, dir))
  const { projects, sequences } = parse<Directory>(await load('tours.json'))
  const row = sequences.find((p) => p.id === 'three-shores')!
  assert.equal(row.format, 'sequence-v1')
  assert.equal(row.editor, 'stage-3d')
  const compressed = await load(row.file)
  assert.equal(compressed.length, row.bytes)
  assert.equal(digest(compressed), row.sha256)
  assert((await load(row.thumbnail)).length > 0)
  const data = gunzipSync(compressed, { maxOutputLength: 256 * 1024 })
  assert.equal(data.length, row.jsonBytes)
  const { version, chapters, background } = parse<{
    version: number
    chapters: Chapter[]
    background: string
  }>(data)
  assert.equal(version, 1)
  assert.equal(background, '#fff1da')
  assert.deepEqual(
    chapters.map((c) => c.project.id),
    beaches,
  )
  assert.equal(
    row.assetBytes,
    chapters.reduce((n, c) => n + c.project.bytes, 0),
  )
  assert.equal(
    row.duration,
    chapters.reduce((n, c) => n + c.duration, 0),
  )
  for (const [i, chapter] of chapters.entries()) {
    const { project, shots, duration, fadeIn, fadeOut } = chapter
    const { dimensions, tags, ...source } = projects.find((p) => p.id === project.id)!
    assert.deepEqual(dimensions, row.dimensions)
    assert(tags.some((tag) => tag.id === 'reflections'))
    assert.deepEqual(project, source)
    assert.equal(project.format, undefined)
    assert(duration <= project.duration && fadeIn + fadeOut <= duration)
    assert.equal(shots[0].at, 0)
    assert.equal(shots.at(-1)!.at, duration - 1)
    const next = chapters[(i + 1) % chapters.length]
    assert.deepEqual({ ...shots.at(-1), at: 0 }, next.shots[0])
    assert.equal(!!fadeOut, !!next.fadeIn)
    for (const [j, key] of shots.entries()) {
      assert(!j || shots[j - 1].at < key.at)
      assert(key.fov >= 10 && key.fov <= 100)
      for (const p of [key.from, key.to]) assert(p.length === 3 && p.every(Number.isFinite))
    }
  }
  assert(chapters[1].fadeOut && chapters[2].fadeIn)
})
