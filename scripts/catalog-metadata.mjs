import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

// Index hints only. Never add these to executable documents or immutable payloads.
export function metadata({width, height}, tags = []) {
  assert(Array.isArray(tags) && tags.length <= 12)
  const ids = new Set()
  for (const tag of tags) {
    assert(typeof tag?.id === 'string' && /^[a-z][a-z0-9-]{0,31}$/.test(tag.id))
    assert(!ids.has(tag.id), 'Duplicate tag ' + tag.id)
    ids.add(tag.id)
    for (const text of [tag.en, tag.es]) {
      assert(typeof text === 'string' && text.length && text.length <= 40 && text === text.trim() && !/[\x00-\x1f\x7f]/.test(text))
    }
  }
  const result = {}
  if (width !== undefined || height !== undefined) {
    assert([width, height].every(n => Number.isFinite(n) && n >= 1 && n <= 16384))
    result.dimensions = {width, height}
  }
  if (tags.length) result.tags = tags.map(({id,en,es}) => ({id,en,es}))
    .sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  return result
}

export function exampleMetadata(document, samples, tags = []) {
  assert(Array.isArray(tags) && tags.every(tag => tag?.id?.startsWith('topic-')))
  const {scenes} = document
  return metadata(document, [
    ...tags,
    ...(scenes.length > 1 ? [{id:'multi-scene', en:'Multiple scenes', es:'Varias escenas'}] : []),
    ...(scenes.some(s => s.audio?.length) ? [{id:'audio', en:'Audio', es:'Audio'}] : []),
    ...(samples.length ? [{id:'signals', en:'Sample signals', es:'Señales de ejemplo'}] : []),
  ])
}

export function sceneMetadata(document, assets, outdoors, audio) {
  const {objects, shots, shaderPack} = document.scenes[0].layers[0].props
  const placements = objects.filter(o => o.kind === 'model' && o.glb)
  const models = new Set(placements.map(o => o.glb))
  const voxel = [...models].some(glb => {
    const hash = createHash('sha256').update(Buffer.from(glb, 'base64')).digest('hex')
    return /\bvoxel\b/i.test(assets.get(hash)?.style ?? '')
  })
  return metadata(document, [
    ...(audio ? [{id:'audio', en:'Audio', es:'Audio'}] : []),
    ...(shots.length > 1 ? [{id:'camera', en:'Multiple camera keys', es:'Varias claves de cámara'}] : []),
    ...(models.size ? [{id:'glb', en:'GLB models', es:'Modelos GLB'}] : []),
    ...(placements.some(o => o.animation?.enabled) ? [{id:'model-animation', en:'Animated models', es:'Modelos animados'}] : []),
    ...(voxel ? [{id:'voxel', en:'Voxels', es:'Vóxeles'}] : []),
    ...(shaderPack ? [{id:'shader', en:'Shaders', es:'Sombreadores'}] : []),
    ...(outdoors ? [{id:'outdoors', en:'Animated outdoors', es:'Exterior animado'}] : []),
    ...(outdoors?.water?.reflection === 'planar' ? [{id:'reflections', en:'Planar reflections', es:'Reflejos planos'}] : []),
  ])
}
