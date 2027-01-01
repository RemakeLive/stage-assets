import { sceneMetadata } from './catalog-metadata.mjs'
import { shorelineSequence } from './coast/shoreline-sequence.mjs'
// Publish data, never an adapter, scripts or executable shaders. Keep existing
// full, portable Stage downloads separate from the editor discovery protocol.
import {
  readCatalog,
  text,
  sha256 as sha,
  projectId,
  type Source,
  type Tour,
  type SceneDocument,
  type ByHash,
  type Payload,
} from './catalog-contract.mjs'
import type { Climate } from './catalog-outdoors.mjs'
import { gzipSync } from 'node:zlib'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { attribution, compactTour } from './tour-api.mjs'
import { catalogOutdoors, garden, harbor } from './catalog-outdoors.mjs'

const root = new URL('../', import.meta.url)
const dest = new URL('dist/api/v1/', root)
const tours = new URL('../v2/', dest)
type Entry = Source & {
  image: string
  catalog?: Tour
  climate?: Climate
  audio?: { path: string; sha256: string }
}
const identity = ({ id, name }: Pick<Tour, 'id' | 'name'>) => ({ id, name })

// Keep the reviewed original MP3 intact, including its gapless playback headers.
// This checks the transport and nominal duration without decoding any samples.
export function audioReference(
  {
    id,
    editor,
    format,
    duration,
    bytes,
  }: { id: string; editor: string; format?: string; duration: number; bytes: number },
  data: Buffer,
  expected: string,
) {
  assert.match(id, projectId)
  assert(editor === 'stage-3d' && format === undefined)
  assert(Number.isInteger(duration) && duration >= 16 && duration <= 120000)
  assert(Buffer.isBuffer(data) && data.length >= 96 && data.length <= 8 * 1024 ** 2)
  assert(Number.isInteger(bytes) && bytes > 0 && bytes + data.length <= 12 * 1024 ** 2)
  const sha256 = sha(data)
  assert.equal(sha256, expected, 'Unexpected audio revision for ' + id)

  let offset = 0,
    rate = 0,
    frames = 0
  if (data.toString('latin1', 0, 3) === 'ID3') {
    assert([3, 4].includes(data[3]) && data.readUInt16BE(4) === 0)
    for (const part of data.subarray(6, 10)) {
      assert(part < 128)
      offset = offset * 128 + part
    }
    assert(offset <= 65536)
    offset += 10
  }
  // MPEG-1 Layer III carries 1152 samples per frame, even at variable bit rates.
  const rates = [44100, 48000, 32000]
  const kbps = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
  while (offset < data.length) {
    assert(offset + 4 <= data.length && (data.readUInt16BE(offset) & 0xfffe) === 0xfffa)
    const info = data[offset + 2],
      bitrate = kbps[info >> 4]
    const hz = rates[(info >> 2) & 3]
    assert(bitrate && hz && (!rate || rate === hz))
    rate = hz
    offset += Math.floor((144000 * bitrate) / hz) + ((info >> 1) & 1)
    frames++
  }
  assert(offset === data.length && frames && Math.abs(frames - (duration * rate) / 1152000) <= 3)
  return { file: id + '-' + sha256 + '.mp3', bytes: data.length, sha256 }
}

export function encodeProject({ id, title, description, data, expected, tour, assets }: Source) {
  assert.match(id, projectId)
  for (const field of [title, description]) assert(text(field.en) && text(field.es))
  assert.equal(sha(data), expected, 'Unexpected upstream project revision for ' + id)
  const document: SceneDocument = JSON.parse(data.toString('utf8'))
  const credits = attribution(document)
  const { name, width, height, background, scenes } = document
  assert(text(name) && /^#[0-9a-f]{6}$/i.test(background))
  assert([width, height].every((n) => Number.isInteger(n) && n > 0 && n <= 4096))
  assert.equal(scenes.length, 1)
  assert.equal(scenes[0].start, 'load')
  assert.equal(scenes[0].loop, true)
  const [{ duration, layers }] = scenes
  assert(Number.isInteger(duration) && duration >= 16 && duration <= 3600000)
  assert.equal(layers.length, 1)
  const [{ component, props, name: layerName }] = layers
  if (layerName !== undefined) assert(text(layerName))
  assert.equal(component, 'Characters')
  const keys = ['actors', 'objects', 'shots', 'lighting', 'atmosphere', 'atmosphereKeys', 'captions']
  if (tour) keys.push('shaderPack')
  assert(Object.keys(props).every((key) => keys.includes(key)))
  assert(Array.isArray(props.actors) && !props.actors.length)
  assert(Array.isArray(props.shots) && props.shots.length && props.shots.length <= 1024)
  assert(Array.isArray(props.objects) && props.objects.length && props.objects.length <= 2048)
  const vector = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)
  for (const shot of props.shots) {
    assert(
      Number.isFinite(shot.at) &&
        shot.at >= 0 &&
        shot.at <= duration &&
        vector(shot.from) &&
        vector(shot.to),
    )
  }
  const ids = new Set()
  for (const object of props.objects) {
    assert(text(object.id) && !ids.has(object.id) && text(object.kind))
    ids.add(object.id)
  }
  const payload: Payload = { version: tour ? 2 : 1, name, width, height, background, duration, props }
  let shared: ReturnType<typeof compactTour> = []
  if (tour) {
    assert.equal(tour.name, name)
    assert.equal(tour.duration, duration)
    payload.credits = credits
    shared = compactTour(document, payload, assets)
  }
  const source = Buffer.from(JSON.stringify(payload))
  const body = gzipSync(source, { level: 9 })
  assert(body.length <= (tour ? 24 : 12) * 1024 ** 2 && source.length <= (tour ? 48 : 32) * 1024 ** 2)
  const sha256 = sha(body)
  return {
    body,
    shared,
    credits,
    layerName,
    entry: {
      ...(tour && {
        format: 'models-v2',
        assetBytes: shared.reduce((total, ref) => total + ref.bytes, 0),
      }),
      id,
      editor: 'stage-3d',
      title,
      description,
      duration,
      thumbnail: id + '.webp',
      file: id + '-' + sha256 + '.bin',
      encoding: 'gzip',
      bytes: body.length,
      jsonBytes: source.length,
      sha256,
    },
  }
}

async function publish() {
  const { makePond } = await import('./hanami/pond-stage.mjs')
  const { makeFlight } = await import('./paper-flight/project.mjs')
  const { data: pond } = await makePond()
  const { projects: catalog, assets: models } = await readCatalog()
  const assets = new Map(models.map((row) => [row.sha256, row]))
  assert.equal(new Set(catalog.map((row) => row.id)).size, catalog.length, 'Duplicate catalog ID')
  const light = catalog.find((row) => row.id === 'hanami-light-tour')
  assert(light, 'Missing legacy Hanami tour')
  const data = await readTour(light)
  const entries: Entry[] = [
    {
      id: 'costa',
      title: { en: 'Costa · Paseo del Sol', es: 'Costa · Paseo del Sol' },
      description: {
        en: 'Walk the avenue, then explore a villa and a penthouse.',
        es: 'Recorre la avenida y entra en una villa y un ático.',
      },
      image: 'docs/costa/harbor.webp',
      climate: harbor,
      data: await readFile(new URL('dist/assets/costa-harbor.stage.json', root)),
      expected: '415253c4f1152b0c3004c9e74e9fb90683b02ec8396e0a65f3f18333d59a2c8c',
    },
    {
      id: 'hanami',
      title: { en: 'Hanami · Cherry blossoms', es: 'Hanami · Cerezos en flor' },
      description: {
        en: 'Cross the garden bridge beneath falling petals.',
        es: 'Cruza el puente del jardín bajo una lluvia de pétalos.',
      },
      image: 'public/assets/hanami-park.webp',
      data,
      catalog: light,
      climate: garden,
      expected: light.sha256,
    },
    {
      id: 'hanami-pond',
      title: { en: 'Hanami · Koi pond', es: 'Hanami · Estanque de koi' },
      description: {
        en: 'Follow ten swimming fish in a spring garden.',
        es: 'Sigue a diez peces en un jardín de primavera.',
      },
      image: 'docs/hanami/pond.webp',
      data: pond,
      climate: garden,
      expected: '19220d7fa7ea5d3c0470887027033f656b8c0773c3398285675e712a7c4a72e1',
    },
    {
      id: 'paper-flight',
      title: { en: 'Paper Flight · Vize', es: 'Vuelo de papel · Vize' },
      description: {
        en: 'A printed Vize page folds into a paper airplane. Edit the camera from takeoff to landing in this independent study.',
        es: 'Una página impresa de Vize se convierte en un avión de papel. Edita la cámara desde el despegue hasta el aterrizaje en este estudio independiente.',
      },
      image: 'docs/paper-flight/preview.webp',
      data: makeFlight(),
      audio: {
        path: 'scripts/paper-flight/art/mix.mp3',
        sha256: 'e362e338165ea5cec9dc03c318b2536cdd4a5e85db747d62bfd636edb6d8940b',
      },
      expected: '85a4eddd9a6c2a56faeb310792a363b856135b1660a8a91862d84a7a57dc7807',
    },
  ]
  await mkdir(dest, { recursive: true })
  await mkdir(tours, { recursive: true })
  const { beach } = await import('./coast/beaches.mjs')
  const { credits } = JSON.parse(data.toString('utf8'))
  for (const [id, expected] of Object.entries({
    cove: 'dfca7cb278ccca7edfe58efa29d62eef924d8373c68ab61a55863dcc8d99f7e1',
    basalt: '32c70e9d3acd204ea6c1fdf74a63ae5e73958bac5168f7a94c5d581daeee858b',
    cape: '8999f80dc76a5968c1b5ca970efc1c3ff40dc1697240e3431143d9395a19eec0',
  }))
    entries.push({ ...(await beach(id, credits)), expected })
  const legacy = []
  const projects = []
  for (const row of entries) {
    const { entry, credits, layerName } = await save(row, dest, await readFile(new URL(row.image, root)))
    legacy.push(entry)
    const document: SceneDocument = JSON.parse(row.data.toString('utf8'))
    const [scene] = document.scenes
    const outdoors =
      row.climate &&
      catalogOutdoors({ duration: scene.duration, props: scene.layers[0].props }, row.climate)
    let audio
    if (row.audio) {
      const data = await readFile(new URL(row.audio.path, root))
      audio = audioReference(entry, data, row.audio.sha256)
      await writeFile(new URL(audio.file, tours), data)
    }
    projects.push({
      ...entry,
      ...sceneMetadata(document, assets, outdoors, audio),
      credits,
      layerName,
      outdoors,
      audio,
      tour: row.catalog && identity(row.catalog),
    })
  }
  await manifest(dest, 'projects.json', 1, legacy)
  const represented = new Set(projects.flatMap((row) => (row.tour ? [row.tour.id] : [])))
  for (const tour of catalog) {
    if (represented.has(tour.id)) continue
    const data = await readTour(tour)
    const { id, name, shots } = tour
    const description = {
      en: 'Edit the scene and its ' + shots + ' camera shots.',
      es: 'Edita la escena y sus ' + shots + ' planos de cámara.',
    }
    const row = {
      id,
      title: { en: name, es: name },
      description,
      data,
      expected: tour.sha256,
      tour,
      assets,
    }
    const { entry, layerName } = await save(row, tours, await preview(tour, data, assets))
    projects.push({
      ...entry,
      ...sceneMetadata(JSON.parse(data.toString('utf8')), assets),
      layerName,
      tour: identity(tour),
    })
  }
  // Directory hints must not change the pinned chapter descriptors or recipe digest.
  const { entry, body } = shorelineSequence(projects.map(({ dimensions, tags, ...project }) => project))
  const image = await readFile(new URL('docs/beaches/' + entry.thumbnail, root))
  assert(image.length <= 512 * 1024 && image.toString('latin1', 8, 12) === 'WEBP')
  await writeFile(new URL(entry.thumbnail, tours), image)
  await writeFile(new URL(entry.file, tours), body)
  await manifest(tours, 'tours.json', 2, projects, [entry])
}

async function readTour({ id, name, file, bytes, shots }: Tour) {
  assert.match(id, projectId)
  assert(text(name))
  assert.match(file, /^[a-z][a-z0-9-]{0,47}\.stage\.json$/)
  assert(Number.isInteger(shots) && shots > 0 && shots <= 1024)
  assert(Number.isSafeInteger(bytes) && bytes > 0 && bytes <= 64 * 1024 ** 2)
  const data = await readFile(new URL('dist/assets/' + file, root))
  assert.equal(data.length, bytes, file)
  return data
}

// Match the existing gallery art. Rehearsal and material variants share their
// parent image. Fall back to a model actually present in the project.
async function preview({ file }: Tour, data: Buffer, assets: ByHash) {
  const stem = file.split('.')[0]
  const names = stem.split('-')
  while (names.length) {
    const key = names.join('-')
    for (const suffix of ['', '-medium']) {
      const path = 'public/assets/' + key + suffix + '.webp'
      try {
        const bytes = await readFile(new URL(path, root))
        if (bytes.length <= 512 * 1024) return bytes
      } catch (error) {
        if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error
      }
    }
    names.pop()
  }
  const images = new Map<string, number>()
  for (const object of (JSON.parse(data.toString('utf8')) as SceneDocument).scenes[0].layers[0].props
    .objects) {
    if (object.kind !== 'model' || typeof object.glb !== 'string') continue
    const asset = assets.get(sha(Buffer.from(object.glb, 'base64')))
    if (asset) images.set(asset.preview, asset.bytes)
  }
  for (const [file] of [...images].sort((a, b) => b[1] - a[1])) {
    assert.match(file, /^[a-z0-9-]+\.webp$/)
    const image = await readFile(new URL('public/assets/' + file, root))
    if (image.length <= 512 * 1024) return image
  }
  throw Error('Missing WebP preview for ' + stem)
}

async function save(row: Source, directory: URL, image: Buffer) {
  const result = encodeProject(row)
  const { entry, body } = result
  for (const ref of result.shared) {
    const bytes = await readFile(new URL('dist/assets/' + ref.file, root))
    assert.equal(bytes.length, ref.bytes, ref.file)
    assert.equal(sha(bytes), ref.sha256, ref.file)
  }
  assert(
    image.length <= 512 * 1024 &&
      image.toString('latin1', 0, 4) === 'RIFF' &&
      image.toString('latin1', 8, 12) === 'WEBP',
  )
  await writeFile(new URL(entry.thumbnail, directory), image)
  await writeFile(new URL(entry.file, directory), body)
  return result
}

async function manifest(
  directory: URL,
  file: string,
  version: number,
  projects: { id: string }[],
  sequences?: { id: string }[],
) {
  const all = projects.concat(sequences ?? [])
  assert.equal(new Set(projects.map((p) => p.id)).size, projects.length, 'Duplicate tour ID')
  const json = JSON.stringify({ version, projects, sequences }, null, 2) + '\n'
  assert(all.length <= 64 && Buffer.byteLength(json) <= 64 * 1024)
  await writeFile(new URL(file, directory), json)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await publish()
