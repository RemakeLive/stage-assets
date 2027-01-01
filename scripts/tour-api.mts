// Portable downloads are source documents. Publish only data that the editor
// can reconstruct with its own adapter, model loader and built-in effects.
import assert from 'node:assert/strict'
import {
  sha256 as digest,
  MiB,
  type Credits,
  type FileInfo,
  type ByHash,
  type Placement,
  type SceneDocument,
  type SceneProps,
  type Payload,
} from './catalog-contract.mjs'
import { isDeepStrictEqual } from 'node:util'
import { gzipSync } from 'node:zlib'
import { grade } from './hanami/grade.mjs'

const within = (n: unknown, lo: number, hi: number) =>
  typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi
const vector = (value: unknown, lo = -1e6, hi = 1e6) =>
  Array.isArray(value) && value.length === 3 && value.every((n) => within(n, lo, hi))
const fields = (value: unknown, keys: string[]) =>
  assert(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).every((key) => keys.includes(key)),
  )
const text = (value: unknown) => typeof value === 'string' && value.trim().length && value.length <= 100
const color = (value: unknown) => typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value)

export function attribution({ credits }: { credits?: Credits }) {
  if (credits === undefined) return
  assert.deepEqual(Object.keys(credits), ['characters'])
  const { characters } = credits
  fields(characters, ['url', 'license'])
  assert.match(
    characters.url,
    /^https:\/\/github\.com\/RemakeLive\/stage-engine\/blob\/[a-f0-9]{40}\/extensions\/stage-characters\/src\/Characters\.vue$/,
  )
  assert(
    typeof characters.license === 'string' &&
      characters.license.trim() &&
      characters.license.length <= 8192,
  )
  return credits
}

function preset(pack: { name: string }) {
  assert(text(pack.name))
  for (const paper of [false, true]) {
    if (isDeepStrictEqual(pack, { ...grade(paper), name: pack.name })) {
      return { preset: paper ? 'paper' : 'diffusion', name: pack.name }
    }
  }
  throw Error('Unsupported tour grade')
}

function decodeModel(glb: string) {
  assert(typeof glb === 'string' && glb.length <= Math.ceil((8 * MiB) / 3) * 4)
  const bytes = Buffer.from(glb, 'base64')
  assert(bytes.length <= 8 * MiB && bytes.length >= 20 && bytes.toString('base64') === glb)
  assert(
    bytes.toString('latin1', 0, 4) === 'glTF' &&
      bytes.readUInt32LE(4) === 2 &&
      bytes.readUInt32LE(8) === bytes.length,
  )
  assert(bytes.toString('latin1', 16, 20) === 'JSON')
  const end = 20 + bytes.readUInt32LE(12)
  assert(end <= bytes.length)
  const model = JSON.parse(bytes.subarray(20, end).toString('utf8'))
  assert(model.asset.version === '2.0' && !model.extensionsRequired?.length)
  for (const resource of [...(model.buffers ?? []), ...(model.images ?? [])])
    assert(!('uri' in resource))
  return bytes
}

function frames<T extends { at: number }>(keys: T[], duration: number, check: (row: T) => void) {
  assert(Array.isArray(keys) && keys.length <= 1024, 'Tour track exceeds 1024 keys')
  let previous = -1
  for (const key of keys) {
    assert(Number.isFinite(key.at) && key.at >= 0 && key.at > previous && key.at <= duration)
    check(key)
    previous = key.at
  }
}

function atmosphere(value: Record<string, unknown>, key = false) {
  fields(value, [
    'sky',
    'horizon',
    'fogColor',
    'sunColor',
    'sunPower',
    'floor',
    'fogNear',
    'fogFar',
    ...(key ? ['at'] : []),
  ])
  for (const [name, v] of Object.entries(value)) {
    if (name === 'at') continue
    if (name === 'floor') assert.equal(typeof v, 'boolean')
    else if (name === 'sunPower') assert(within(v, 0, 20))
    else if (name === 'fogNear' || name === 'fogFar') assert(within(v, 0, 200))
    else assert(color(v))
  }
}

function validateScene(props: SceneProps, duration: number) {
  frames(props.shots, duration, (shot) => {
    fields(shot, ['at', 'from', 'to', 'cut', 'fov'])
    assert(
      vector(shot.from) && vector(shot.to) && shot.from.some((n, i) => Math.abs(n - shot.to[i]) > 1e-6),
    )
    if (shot.fov !== undefined) assert(within(shot.fov, 10, 100))
    if (shot.cut !== undefined) assert.equal(typeof shot.cut, 'boolean')
  })
  if (props.lighting !== undefined) {
    fields(props.lighting, ['exposure', 'fill', 'fog'])
    for (const [name, v] of Object.entries(props.lighting)) {
      assert(within(v, name === 'exposure' ? 0.3 : name === 'fog' ? 0.25 : 0, 2))
    }
  }
  if (props.atmosphere !== undefined) atmosphere(props.atmosphere)
  if (props.atmosphereKeys !== undefined)
    frames(props.atmosphereKeys, duration, (key) => atmosphere(key, true))
  if (props.captions !== undefined)
    frames(props.captions, duration, (caption) => {
      fields(caption, ['at', 'text'])
      assert(typeof caption.text === 'string' && caption.text.length <= 8192)
    })
}

function validateSurface(object: Placement) {
  if (object.color !== undefined) assert(color(object.color))
  if (object.intensity !== undefined) assert(within(object.intensity, 0, 100))
  if (object.material !== undefined) {
    fields(object.material, ['roughness', 'metalness', 'emissive', 'emissiveIntensity', 'opacity'])
    for (const [name, v] of Object.entries(object.material)) {
      if (name === 'emissive') assert(color(v))
      else assert(within(v, 0, name === 'emissiveIntensity' ? 10 : 1))
    }
  }
}

// Work on a private JSON parse. A model index replaces only the base64 field,
// leaving the ID, hierarchy, pose and complete animation of every instance.
export function compactTour(document: SceneDocument, payload: Payload, assets: ByHash = new Map()) {
  const { props, duration } = payload
  assert.equal(document.version, 1)
  fields(document, [
    'version',
    'name',
    'width',
    'height',
    'background',
    'components',
    'credits',
    'scenes',
  ])
  fields(document.scenes[0], ['id', 'duration', 'start', 'loop', 'layers'])
  fields(document.scenes[0].layers[0], ['id', 'name', 'component', 'props'])
  if (props.shaderPack !== undefined) {
    payload.grade = preset(props.shaderPack)
    delete props.shaderPack
  }
  assert(Buffer.byteLength(JSON.stringify(payload)) <= 48 * MiB)
  validateScene(props, duration)
  const models: (string | FileInfo)[] = []
  payload.models = models
  const indices = new Map<string, { index: number; bytes: number }>()
  const candidates = []
  const byId = new Map(props.objects.map((object) => [object.id, object]))
  let total = 0,
    keys = 0,
    lights = 0
  for (const object of props.objects) {
    fields(object, [
      'id',
      'name',
      'kind',
      'parent',
      'position',
      'rotation',
      'scale',
      'keys',
      'visible',
      'color',
      'intensity',
      'material',
      'glb',
    ])
    assert(text(object.id) && object.id !== '@world')
    if (object.name !== undefined) assert(typeof object.name === 'string' && object.name.length <= 100)
    if (object.visible !== undefined) assert.equal(typeof object.visible, 'boolean')
    assert(
      ['model', 'group', 'light', 'box', 'sphere', 'cylinder', 'plane', 'cone', 'torus'].includes(
        object.kind,
      ),
    )
    if (object.kind === 'light') assert(++lights <= 8, 'Too many tour lights')
    validateSurface(object)
    assert(vector(object.position))
    if (object.rotation !== undefined) assert(vector(object.rotation))
    if (object.scale !== undefined) assert(vector(object.scale, 0.0001, 1000))
    if (object.keys !== undefined)
      frames(object.keys, duration, (key) => {
        assert(++keys <= 65536, 'Too many tour transform keys')
        fields(key, ['at', 'position', 'rotation', 'scale', 'interpolation'])
        assert(vector(key.position) && vector(key.rotation) && vector(key.scale, 0.0001, 1000))
        assert([undefined, 'linear', 'smooth', 'hold'].includes(key.interpolation))
      })
    const chain = new Set([object.id])
    for (let parent = object.parent; parent !== undefined; parent = byId.get(parent)!.parent) {
      assert(
        byId.get(parent)?.kind === 'group' && !chain.has(parent) && chain.size <= 8,
        'Invalid tour hierarchy',
      )
      chain.add(parent)
    }
    if (object.kind !== 'model') {
      assert(!('glb' in object))
      continue
    }
    const { glb } = object
    assert(typeof glb === 'string')
    if (!indices.has(glb)) {
      const bytes = decodeModel(glb)
      const index = models.length
      indices.set(glb, { index, bytes: bytes.length })
      models.push(glb)
      if (bytes.length >= 128 * 1024) {
        const sha256 = digest(bytes)
        const asset = assets.get(sha256)
        if (asset) {
          assert(asset.model.length <= 164)
          assert.match(asset.model, /^(?:[a-z0-9]+-)*[a-z0-9]+\.glb$/)
          assert.equal(asset.bytes, bytes.length)
          const cost = gzipSync(glb, { level: 9 }).length
          candidates.push({ index, cost, reference: { file: asset.model, bytes: bytes.length, sha256 } })
        }
      }
    }
    const { index, bytes } = indices.get(glb)!
    total += bytes
    assert(total <= 32 * MiB, 'Expanded model placements exceed 32 MiB')
    delete object.glb
    object.modelIndex = index
  }
  // Rank by approximate bytes saved in the compressed payload. A large,
  // repetitive model can cost much less to embed than a smaller textured one.
  candidates.sort((a, b) => b.cost - a.cost)
  const shared = []
  for (const { index, reference } of candidates.slice(0, 16)) {
    models[index] = reference
    shared.push(reference)
  }
  return shared
}
