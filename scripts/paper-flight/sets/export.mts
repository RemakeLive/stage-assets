import type { Adapter, Model, Key, Light, Project, Vec3 } from '../schema.mjs'
import type { Scenery, FileEntry, Place } from './types.mjs'
import { shade } from './occlusion.mjs'
import { court } from './court.mjs'
import { windows } from './windows.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { CatmullRomCurve3, Vector3 } from 'three'
import { encode } from './kit.mjs'
import { dart } from '../dart.mjs'
import { city } from './city.mjs'
const src = (n: string) => readFileSync(new URL(n, import.meta.url))
const docbase: Adapter = JSON.parse(src('../../../sdk/shared/stage-adapter.json').toString())
const plane = dart(
  src('../art/public.png'),
  src('../art/reverse.png'),
  src('../Vize-LICENSE').toString(),
  { fixed: true, faceRight: true },
)
const root = fileURLToPath(new URL('../../../test-results/sets/', import.meta.url))
const digest = (b: Buffer) => createHash('sha256').update(b).digest('hex')
const ones: Vec3 = [1, 1, 1],
  zero: Vec3 = [0, 0, 0]
function flight(s: Scenery): Key[] {
  const path = s.path
  const spline = new CatmullRomCurve3(
    path.map(([, x, y, z]) => new Vector3(x, y, z)),
    false,
    'catmullrom',
    0.45,
  )
  const keys: Key[] = []
  for (let i = 0; i <= 80; i++) {
    const t = i / 80,
      u = t * t * (3 - 2 * t)
    const k = Math.max(
      0,
      Math.min(
        path.length - 2,
        path.findLastIndex((p) => p[0] <= u),
      ),
    )
    const f = (u - path[k][0]) / (path[k + 1][0] - path[k][0])
    const v = (j: number) => path[k][j] + (path[k + 1][j] - path[k][j]) * f
    keys.push({
      at: 1000 + i * 100,
      position: spline.getPoint((k + f) / (path.length - 1)).toArray(),
      rotation: [v(5), 0, v(4)],
      scale: [0.183, 0.183, 0.183],
    })
  }
  return keys
}
export function assemble(s: Scenery) {
  shade(s.assets)
  const files = new Map<string, Buffer>()
  const objects: (Model | Light)[] = [],
    manifest: FileEntry[] = []
  const put: Place = (id, name, position, b, tris, keys, scale = ones) => {
    const file = 'glb/' + id + '.glb'
    files.set(file, b)
    const o: Model = {
      kind: 'model',
      id,
      name,
      position,
      rotation: keys ? keys[0].rotation : zero,
      scale: keys ? keys[0].scale : scale,
      glb: b.toString('base64'),
      keys,
    }
    objects.push(o)
    manifest.push({ id, name, file, position, triangles: tris, bytes: b.length, sha256: digest(b) })
  }
  const keys = flight(s)
  put('dart', 'Paper airplane', s.start, plane, 196, keys)
  for (const asset of s.assets) {
    const { bytes, tris } = encode(asset)
    put(asset.id, asset.name, asset.origin, bytes, tris)
  }
  if (s.mirror) s.mirror(put, keys)
  objects.push(...s.objects)
  const { fill, ...look } = s.light
  const props: Project['scenes'][0]['layers'][0]['props'] = {
    actors: [],
    objects,
    shots: s.shots,
    lighting: { fill, exposure: 1 },
    atmosphere: { floor: false, fogNear: 17, fogFar: 48, fogColor: look.horizon, ...look },
    background: look.horizon,
  }
  const doc: Project = {
    version: 1,
    name: s.title,
    width: 1920,
    height: 1080,
    background: look.horizon,
    components: { Characters: { source: docbase.source } },
    credits: { characters: { url: docbase.url, license: docbase.license } },
    scenes: [
      {
        id: 'main',
        duration: 10000,
        start: 'load',
        loop: false,
        layers: [{ id: 'view', name: s.title, component: 'Characters', props }],
      },
    ],
  }
  return {
    doc,
    files,
    manifest: { title: s.title, models: manifest, lights: s.objects, shots: s.shots },
  }
}
export const recipes = [city, windows, court]
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const recipe of recipes) {
    const s = recipe(),
      { doc, files, manifest } = assemble(s)
    const dir = resolve(root, s.id)
    mkdirSync(dir + '/glb', { recursive: true })
    for (const [name, b] of files) writeFileSync(resolve(dir, name), b)
    writeFileSync(dir + '/' + s.id + '.stage.json', JSON.stringify(doc))
    writeFileSync(dir + '/manifest.json', JSON.stringify(manifest, null, 2) + '\n')
    console.log(
      s.id,
      files.size,
      'models',
      manifest.models.reduce((n, a) => n + a.triangles, 0),
      'triangles',
      JSON.stringify(doc).length,
      'bytes',
    )
  }
}

// Opt in to authoring builds with the expanded light budget. The default files
// remain importable on readers limited to eight point lights.
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url) &&
  process.argv.includes('--expanded')
) {
  mkdirSync(resolve(root, 'expanded'), { recursive: true })
  for (const n of [12, 80]) {
    const { doc } = assemble(court(n))
    writeFileSync(resolve(root, 'expanded', 'court' + n + '.stage.json'), JSON.stringify(doc))
  }
}
