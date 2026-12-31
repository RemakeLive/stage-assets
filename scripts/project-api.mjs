// Publish data, never an adapter, scripts or executable shaders. Keep existing
// full, portable Stage downloads separate from the editor discovery protocol.
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const root = new URL('../', import.meta.url)
const dest = new URL('dist/api/v1/', root)
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const text = s => typeof s === 'string' && s.trim().length && s.length <= 160

export function encodeProject({id, title, description, data, expected}) {
  assert.match(id, /^[a-z][a-z0-9-]{0,47}$/)
  for (const field of [title, description]) assert(text(field.en) && text(field.es))
  assert.equal(sha(data), expected, 'Unexpected upstream project revision for ' + id)
  const {name, width, height, background, scenes} = JSON.parse(data)
  assert(text(name) && /^#[0-9a-f]{6}$/i.test(background))
  assert([width,height].every(n => Number.isInteger(n) && n > 0 && n <= 4096))
  assert.equal(scenes.length, 1)
  assert.equal(scenes[0].start,'load')
  assert.equal(scenes[0].loop,true)
  const [{duration, layers}] = scenes
  assert(Number.isInteger(duration) && duration >= 16 && duration <= 3600000)
  assert.equal(layers.length, 1)
  const [{component, props}] = layers
  assert.equal(component, 'Characters')
  const keys = ['actors','objects','shots','lighting','atmosphere','atmosphereKeys','captions']
  assert(Object.keys(props).every(key => keys.includes(key)))
  assert(Array.isArray(props.actors) && !props.actors.length)
  assert(Array.isArray(props.shots) && props.shots.length && props.shots.length <= 1024)
  assert(Array.isArray(props.objects) && props.objects.length && props.objects.length <= 2048)
  const vector = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)
  for (const shot of props.shots) {
    assert(Number.isFinite(shot.at) && shot.at >= 0 && shot.at <= duration && vector(shot.from) && vector(shot.to))
  }
  const ids = new Set()
  for (const object of props.objects) {
    assert(text(object.id) && !ids.has(object.id) && text(object.kind))
    ids.add(object.id)
  }
  const source = Buffer.from(JSON.stringify({version:1, name, width, height, background, duration, props}))
  const body = gzipSync(source, {level: 9})
  assert(body.length <= 12 * 1024 ** 2 && source.length <= 32 * 1024 ** 2)
  const sha256 = sha(body)
  return {body, entry: {
    id, editor:'stage-3d', title, description, duration,
    thumbnail:id+'.webp', file:id+'-'+sha256+'.bin',
    encoding:'gzip', bytes:body.length, jsonBytes:source.length, sha256,
  }}
}

async function publish() {
  const {makePond} = await import('./hanami/pond-stage.mjs')
  const {data:pond} = await makePond()
  const data = await readFile(new URL('dist/assets/hanami-light.stage.json',root))
  const entries = [
    {
      id:'costa', title:{en:'Costa · Paseo del Sol',es:'Costa · Paseo del Sol'},
      description:{en:'Walk the avenue, then explore a villa and a penthouse.',es:'Recorre la avenida y entra en una villa y un ático.'},
      image:'public/assets/costa-paseo.webp',
      data:await readFile(new URL('dist/assets/costa-tour.stage.json', root)),
      expected:'59f755957397d5980fd992f896d69a9557cbb4a356baa07d0ead0a5d07812c19',
    },
    {
      id:'hanami', title:{en:'Hanami · Cherry blossoms',es:'Hanami · Cerezos en flor'},
      description:{en:'Cross the garden bridge beneath falling petals.',es:'Cruza el puente del jardín bajo una lluvia de pétalos.'},
      image:'public/assets/hanami-park.webp', data,
      expected:'01655959b149a77772ceeccc1617932e9901fb6a3fce949993f3d4f3a08f117c',
    },
    {
      id:'hanami-pond', title:{en:'Hanami · Koi pond',es:'Hanami · Estanque de koi'},
      description:{en:'Follow ten swimming fish in a spring garden.',es:'Sigue a diez peces en un jardín de primavera.'},
      image:'docs/hanami/pond.webp', data:pond,
      expected:'19220d7fa7ea5d3c0470887027033f656b8c0773c3398285675e712a7c4a72e1',
    },
  ]
  await mkdir(dest,{recursive:true})
  const projects = []
  for (const row of entries) {
    const {entry, body} = encodeProject(row)
    assert(!projects.some(item => item.id === entry.id))
    const image = await readFile(new URL(row.image, root))
    assert(image.length <= 512 * 1024 && image.toString('ascii',8,12) === 'WEBP')
    await writeFile(new URL(entry.thumbnail,dest), image)
    await writeFile(new URL(entry.file,dest), body)
    projects.push(entry)
  }
  const manifest = JSON.stringify({version:1, projects}, null, 2)+'\n'
  assert(projects.length <= 64 && Buffer.byteLength(manifest) <= 64 * 1024)
  await writeFile(new URL('projects.json', dest), manifest)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await publish()
