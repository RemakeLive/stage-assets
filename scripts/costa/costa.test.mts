import type { Layout, Animated, Props, Document3D } from './contracts.mjs'
const layout = (bytes: Uint8Array): Layout => JSON.parse(Buffer.from(bytes).toString())
const document3D = (bytes: Uint8Array): Document3D => JSON.parse(Buffer.from(bytes).toString())
import { accessor } from '../accessor.mjs'
import { ensureDownloads, assetURL } from '../downloads.mjs'
import { recipe, senda, trazo } from './trazo.mjs'
import { checkSenda } from './trazo-check.mjs'
import { compile } from '../../sdk/architecture/index.mjs'
import { project as exportProject } from '../../sdk/architecture/project.mjs'
import { facadePlan, elevations, refit } from '../../src/patio-bays.js'
import { walk } from './kiri-check.mjs'
import { kiriData } from './kiri-project.mjs'
import { kiriPlan, layers } from './kiri-plan.mjs'
import { kiri } from './kiri.mjs'
import { patio } from './patio.mjs'
import { patioData } from './patio-project.mjs'
import { patioPlan } from './patio-plan.mjs'
import { placements as patioPlacements } from './sol-plan.mjs'
import { assemble, assemblyDuration } from '../../src/alto-build.js'
import { alto } from './alto.mjs'
import { altoData } from './alto-project.mjs'
import { assembly, phases } from './alto-plan.mjs'
import { nido } from './nido.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import { generateAsset, sha256, style } from './export.mjs'
import { street } from './street.mjs'
import { villa } from './villa.mjs'
import { urban } from './urban.mjs'
import { cars } from './cars.mjs'
import { modules } from './modules.mjs'
import { transit } from './transit.mjs'
import { apartment } from './apartment.mjs'
import { bay } from './bay.mjs'
import { tourData } from './tour.mjs'
import { lumbre } from './lumbre.mjs'
import { houseData } from './lumbre-project.mjs'
import { sol } from './sol.mjs'
import { streetData } from './sol-project.mjs'
import { streetViews } from '../../src/sol-views.js'
import { checkHouse, checkCameras, survey } from './lumbre-check.mjs'
import { district } from './district.mjs'

await ensureDownloads()
const asset = (file: string) => readFile(assetURL(file))
const { assets, scenes, projects }: import('./contracts.mjs').Library = JSON.parse(
  (await asset('catalog.json')).toString(),
)
const rows = assets.filter((row) => row.style === style)
const definitions = [
  ...villa,
  ...urban,
  ...cars,
  ...street,
  ...district,
  ...modules,
  ...transit,
  ...apartment,
  ...bay,
  ...lumbre,
  ...sol,
  ...nido,
  ...alto,
  ...patio,
  ...kiri,
  ...trazo,
]
const close = (a: number, b: number, tolerance = 0.00051) =>
  assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b)
test('the original 66 catalog entries are unchanged and Costa has one entry per recipe', () => {
  assert.equal(
    sha256(JSON.stringify(assets.slice(0, 66))),
    'fde6a8f3a995c785c05369c183d3256529462923e89676b5cd7fa93f3be3544f',
  )
  assert.equal(
    sha256(JSON.stringify([assets.slice(0, 90), scenes.slice(0, 2)])),
    'c18acde03aaffbda14c8947a68fa9b78d58b2e6134bb9699c9bc1622dee063f8',
  )
  assert.equal(
    sha256(JSON.stringify([assets.slice(0, 106), scenes.slice(0, 3), projects.slice(0, 1)])),
    '9aa0fad9490336b86e5cef8b8a6910eda2c099da14675333ec13952a9ee8733d',
  )
  assert.equal(
    sha256(JSON.stringify([assets.slice(0, 113), scenes.slice(0, 5), projects.slice(0, 2)])),
    '6dc49b07f8f7f283885e3b79ed8511364e295830cc8e9ef3bc1a908d4d0cfec1',
  )
  assert.equal(
    sha256(JSON.stringify([assets.slice(0, 125), scenes.slice(0, 7), projects.slice(0, 3)])),
    '6bfda402c059cc6d751047fa131f7e624cef8b67c9feaaf91af5a496bc174544',
  )
  assert.equal(
    sha256(JSON.stringify([assets.slice(0, 148), scenes.slice(0, 10), projects.slice(0, 4)])),
    '884e54ff3de3f0e69bcba77e1a913f342fa5afa19103b61f9d5f1594d305a9fb',
  )
  assert.equal(
    sha256(JSON.stringify([assets.slice(0, 168), scenes.slice(0, 12), projects.slice(0, 5)])),
    '9284e2a9e94378d92da3c96136addf7f99b12255fc61f4aa0535dad37ec3028a',
  )
  assert.equal(
    sha256(JSON.stringify([assets.slice(0, 198), scenes.slice(0, 13), projects.slice(0, 7)])),
    '612348618cb98a1c0bf5c6fbddec194817cffd820c2297664b38ce6b126d4a7c',
  )
  assert.equal(
    sha256(JSON.stringify([assets.slice(0, 220), scenes.slice(0, 14), projects.slice(0, 9)])),
    '36fdde923292f775ea8787031ccc8c7ebf6224aa6be8322051e65176665b5cf4',
  )
  assert.deepEqual(
    rows.map((a) => a.id),
    definitions.map(([id]) => id),
  )
  assert.equal(assets.filter((a) => !/^(hanami|animal)-/.test(a.id)).length, 66 + definitions.length)
})
test('regeneration matches the shipped GLB bytes, dimensions and material draws', async () => {
  for (const [i, def] of definitions.entries()) {
    const { entry } = await generateAsset(def)
    assert.deepEqual(entry, rows[i])
  }
})
test('static levels restore the editable street frame and reduce submission cost', () => {
  const levels = rows.filter((a) => a.lod?.source === 'costa-paseo')
  assert.deepEqual(
    levels.map((a) => a.lod!.level),
    ['medium', 'distant'],
  )
  for (const [i, a] of levels.entries()) {
    assert.ok(a.draws <= [16, 8][i])
    assert.ok(a.bytes < [7, 3][i] * 1024 * 1024)
    assert.ok(Math.abs(a.lod!.position[0]) < 0.25)
    assert.deepEqual(a.lod!.position.slice(1), [0, -6])
    assert.equal(a.size[2], 30)
  }
})
test('indexed mesh counts, PBR, embedded maps, valid UVs, world bounds and wheel contact', async () => {
  for (const row of rows) {
    assert.equal(row.unit, 'meter')
    assert.equal(row.metersPerUnit, 1)
    assert.ok(row.bytes < 8 * 1024 * 1024)
    const b = await asset(row.model),
      len = b.readUInt32LE(12)
    const j = JSON.parse(b.subarray(20, 20 + len).toString()),
      bin = b.subarray(28 + len)
    assert.ok(!j.extensionsRequired?.length)
    assert.ok(j.images.length >= 2)
    for (const image of j.images) {
      const v = j.bufferViews[image.bufferView]
      assert.equal(image.mimeType, 'image/png')
      assert.equal(bin.readUInt32BE(v.byteOffset + 16), 128)
      assert.equal(bin.readUInt32BE(v.byteOffset + 20), 128)
    }
    for (const mat of j.materials) {
      const p = mat.pbrMetallicRoughness
      for (const n of [p.roughnessFactor ?? 1, p.metallicFactor ?? 1, ...(p.baseColorFactor ?? [])])
        assert.ok(n >= 0 && n <= 1)
      if (mat.extras?.surface)
        for (const tex of [p.baseColorTexture, p.metallicRoughnessTexture]) {
          assert.ok(j.images[j.textures[tex.index].source])
        }
    }
    const bounds = new T.Box3(),
      point = new T.Vector3()
    let wheels = 0,
      draws = 0,
      triangles = 0
    function visit(index: number, parent: T.Matrix4) {
      const n = j.nodes[index],
        matrix = new T.Matrix4()
      if (n.matrix) matrix.fromArray(n.matrix)
      else
        matrix.compose(
          new T.Vector3(...(n.translation ?? [0, 0, 0])),
          new T.Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
          new T.Vector3(...(n.scale ?? [1, 1, 1])),
        )
      matrix.premultiply(parent)
      const box = new T.Box3()
      for (const child of n.children ?? []) box.union(visit(child, matrix))
      for (const p of j.meshes[n.mesh]?.primitives ?? []) {
        const pos = accessor(j, bin, p.attributes.POSITION)
        const norm = accessor(j, bin, p.attributes.NORMAL)
        const uv = accessor(j, bin, p.attributes.TEXCOORD_0)
        if (row.lod) {
          const color = p.attributes.COLOR_0
          assert.equal(j.accessors[color].normalized, true)
          assert.equal(accessor(j, bin, color).length, pos.length)
        }
        const indices = accessor(j, bin, p.indices)
        assert.equal(pos.length, norm.length)
        assert.equal(uv.length * 3, pos.length * 2)
        assert.ok(indices.every((k) => k * 3 < pos.length))
        assert.equal(indices.length % 3, 0)
        const a = new T.Vector3(),
          b = new T.Vector3(),
          c = new T.Vector3()
        for (let i = 0; i < indices.length; i += 3) {
          a.fromArray(pos, 3 * indices[i])
          b.fromArray(pos, 3 * indices[i + 1]).sub(a)
          c.fromArray(pos, 3 * indices[i + 2]).sub(a)
          assert.ok(b.cross(c).lengthSq() > 1e-20, row.id)
        }
        for (let i = 0; i < pos.length; i += 3) {
          box.expandByPoint(point.fromArray(pos, i).applyMatrix4(matrix))
          close(point.fromArray(norm, i).length(), 1, 0.001)
        }
        draws++
        triangles += indices.length / 3
      }
      if (/^Wheel(F|R)(L|R)$/.test(n.name)) {
        wheels++
        close(box.min.y, 0, 0.002)
      }
      return box
    }
    for (const i of j.scenes[j.scene].nodes) bounds.union(visit(i, new T.Matrix4()))
    assert.equal(triangles, row.triangles)
    assert.equal(draws, row.draws)
    assert.ok(draws < 200)
    if (row.category === 'Vehicles') {
      assert.equal(wheels, 4, row.id)
      assert.ok(row.size[2] > 3.8 && row.size[2] < 6.5)
    }
    close(bounds.min.y, 0)
    close(bounds.min.x, -bounds.max.x)
    close(bounds.min.z, -bounds.max.z)
    bounds
      .getSize(point)
      .toArray()
      .forEach((v, i) => {
        assert.ok(v > 0)
        close(v, row.size[i])
      })
  }
})
test('each structure references exact GLBs and fits the expanded Stage project', async () => {
  assert.deepEqual(
    scenes.map((x) => x.id),
    [
      'costa-mirador',
      'costa-paseo',
      'costa-parada',
      'costa-lumbre',
      'costa-lumbre-lot',
      'costa-miga-corner',
      'costa-sol',
      'costa-nido-cook',
      'costa-nido-wash',
      'costa-nido',
      'costa-alto',
      'costa-alto-stack',
      'costa-patio',
      'costa-kiri',
      'costa-trazo',
    ],
  )
  for (const scene of scenes) {
    const b = await asset(scene.prefab),
      p = layout(b)
    assert.equal(sha256(b), scene.sha256)
    assert.equal(b.length, scene.bytes)
    assert.equal(p.version, 1)
    assert.equal(p.objects.length, scene.parts)
    assert.ok(scene.parts <= 512)
    assert.equal(new Set(p.objects.map((x) => x.id)).size, p.objects.length)
    let bytes = 0,
      tris = 0
    for (const part of p.objects) {
      const row = rows.find((a) => a.id === part.asset)!
      assert.equal(sha256(Buffer.from(p.assets[part.asset], 'base64')), row.sha256)
      for (const v of [part.position, part.rotation, part.scale]) {
        assert.equal(v.length, 3)
        assert.ok(v.every(Number.isFinite))
      }
      assert.ok(part.scale.every((x) => x > 0))
      bytes += row.bytes
      tris += row.triangles
    }
    assert.equal(bytes, scene.placementBytes)
    assert.equal(tris, scene.triangles)
    assert.ok(bytes < 32 * 1024 * 1024)
    if (scene.id === 'costa-mirador')
      assert.equal(tris, rows.find((a) => a.id === 'costa-villa')!.triangles)
  }
})
test('the 20 s Stage tour regenerates with exact model bytes and timed cuts', async () => {
  const { data, entry } = await tourData(new URL('../../public/assets/', import.meta.url), rows)
  assert.deepEqual(projects[0], entry)
  assert.equal(sha256(await asset(entry.file)), entry.sha256)
  assert.ok(data.length < 64 * 1024 * 1024)
  const {
    scenes: [scene],
    components,
  } = document3D(data)
  assert.ok(components.Characters.source.includes('createShow'))
  assert.equal(scene.duration, 20000)
  const { objects, shots } = scene.layers[0].props
  assert.equal(shots.length, 10)
  assert.deepEqual(
    shots.filter((s) => s.cut).map((s) => s.at),
    [4000, 8000, 12000, 16000],
  )
  assert.ok(objects.length <= 2048)
  let bytes = 0
  for (const obj of objects) {
    const b = Buffer.from(obj.glb, 'base64')
    assert.equal(sha256(b), rows.find((a) => a.id === obj.id)!.sha256)
    assert.ok(obj.glb.length <= 12 * 1024 * 1024)
    bytes += b.length
    assert.ok(obj.keys.every((k) => k.interpolation === 'hold'))
  }
  assert.ok(bytes < 32 * 1024 * 1024)
  for (const [i, s] of shots.entries()) {
    assert.ok(s.at >= 0 && s.at < scene.duration && (!i || s.at > shots[i - 1].at))
    assert.ok([...s.from, ...s.to, s.fov].every(Number.isFinite))
    const active = objects.filter((o) => o.keys.findLast((k) => k.at <= s.at)!.position[1] === 0)
    assert.equal(
      active.filter((o) => ['costa-paseo-medium', 'costa-villa', 'costa-ola-residence'].includes(o.id))
        .length,
      1,
    )
  }
})
test('assembly hinges and the furnished residence retain their local datums', async () => {
  async function parts(id: string) {
    const file = await asset('costa-' + id + '.glb')
    const j = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString())
    const groups = new Map()
    function visit(i: number, parent: T.Matrix4): number {
      const n = j.nodes[i]
      const world = parent.clone()
      if (n.matrix) world.multiply(new T.Matrix4().fromArray(n.matrix))
      let triangles = 0
      for (const c of n.children ?? []) triangles += visit(c, world)
      for (const p of j.meshes[n.mesh]?.primitives ?? []) triangles += j.accessors[p.indices].count / 3
      if (n.children)
        groups.set(n.name, {
          local: n.matrix?.slice(12, 15) ?? [0, 0, 0],
          world: new T.Vector3().setFromMatrixPosition(world),
          triangles,
        })
      return triangles
    }
    for (const i of j.scenes[j.scene].nodes) visit(i, new T.Matrix4())
    return groups
  }
  for (const [id, node, pivot] of [
    ['window', 'SlidingLight', [0.834, 0, 0.042]],
    ['door', 'PivotLeaf', [-0.938, 0, 0]],
    ['vanity', 'VanityDrawerL', [-0.438, 0.287, 0]],
    ['vanity', 'VanityDrawerR', [0.438, 0.287, 0]],
    ['island', 'OvenDoor', [-0.33, 0.19, 0.464]],
  ] as const) {
    const part = (await parts(id)).get(node)
    assert.ok(part && part.triangles > 0, node)
    assert.deepEqual(part.local, pivot)
  }
  const flat = await parts('ola-residence'),
    tower = await parts('ola-furnished')
  for (const key of [
    'Living room',
    'Kitchen and dining',
    'Primary suite',
    'Bath, utility and lift hall',
  ] as const) {
    const a = flat.get(key),
      b = tower.get(key)
    assert.ok(a.triangles > 0)
    assert.equal(a.triangles, b.triangles)
    close(b.world.x, a.world.x)
    close(b.world.z, a.world.z)
    close(b.world.y - a.world.y, 13.44)
  }
})
test('Casa Lumbre room placements, route clearances and camera sweeps', async () => {
  const { entry, data } = await houseData(new URL('../../public/assets/', import.meta.url), rows)
  assert.deepEqual(projects[1], entry)
  assert.equal(entry.sha256, sha256(await asset(entry.file)))
  const project = document3D(data),
    scene = project.scenes[0]
  const { objects, shots } = scene.layers[0].props
  assert.equal(scene.duration, 34000)
  assert.equal(shots.length, 20)
  assert.ok(data.length < 64 * 1024 * 1024)
  assert.equal(objects.length, 20)
  const lot = layout(await asset('costa-lumbre-lot.stage-prefab.json'))
  for (const [i, part] of lot.objects.entries()) {
    const obj = objects[i]
    for (const key of ['position', 'rotation', 'scale'] as const) assert.deepEqual(obj[key], part[key])
    assert.equal(obj.glb, lot.assets[part.asset])
  }
  const compact = rows.find((a) => a.id === 'costa-lumbre-home')!
  assert.ok(compact.draws <= 60 && compact.bytes < 5 * 1024 * 1024)
  assert.deepEqual(compact.lod!.position, [0, -0.25, 0])
  assert.ok(compact.triangles < scenes.find((s) => s.id === 'costa-lumbre')!.triangles)
  for (const [i, s] of shots.entries()) {
    assert.ok(s.at >= 0 && s.at < scene.duration && (!i || s.at > shots[i - 1].at))
    assert.equal(!!s.cut, i !== 0 && i % 2 === 0)
    assert.ok([...s.from, ...s.to, s.fov].every(Number.isFinite))
  }
  checkHouse(project, accessor)
  // The grouped house must retain both clearances and contact surfaces.
  const model = {
    ...objects[0],
    position: compact.lod!.position,
    name: compact.name,
    glb: (await asset(compact.model)).toString('base64'),
  }
  scene.layers[0].props.objects = [model, ...objects.slice(6)]
  checkHouse(project, accessor)
})

test('Sol project keeps the rolling wagon, native placements and timed cuts', async () => {
  const { entry, data } = await streetData(new URL('../../public/assets/', import.meta.url), rows)
  assert.deepEqual(entry, projects[2])
  assert.equal(sha256(await asset(entry.file)), entry.sha256)
  const project = document3D(data),
    scene = project.scenes[0],
    { objects, shots } = scene.layers[0].props
  assert.equal(scene.duration, 18000)
  assert.equal(shots.length, 14)
  assert.deepEqual(
    shots.filter((s) => s.cut).map((s) => s.at),
    [3500, 6500, 8500, 10750, 13500, 15500],
  )
  assert.ok(objects.length < 2048)
  const block = layout(await asset('costa-sol.stage-prefab.json'))
  const wagon = objects.find((o) => o.id === 'marea')!
  for (const [i, part] of block.objects.entries()) {
    const record = part.asset === 'costa-marea' ? wagon : objects.find((o) => o.id === 'sol-' + i)!
    for (const k of ['position', 'rotation', 'scale'] as const) assert.deepEqual(record[k], part[k])
    if (record !== wagon) assert.equal(record.glb, block.assets[part.asset])
  }
  let total = 0
  for (const o of objects.filter((o) => o.kind === 'model')) {
    const glb = Buffer.from(o.glb, 'base64')
    assert.ok(o.glb.length <= 12 * 1024 * 1024 && glb.length <= 8 * 1024 * 1024)
    total += glb.length
    if (!o.parent) continue
    assert.equal(o.parent, wagon.id)
    const j = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString())
    assert.ok(j.meshes.length)
    assert.ok([...j.buffers, ...(j.images ?? [])].every((r) => !r.uri))
  }
  assert.ok(total < 32 * 1024 * 1024)
  assert.equal(wagon.kind, 'group')
  assert.deepEqual(wagon.rotation, [0, 90, 0])
  const [start, finish] = wagon.keys
  const distance = finish.position[0] - start.position[0]
  close(distance, 38.5)
  assert.equal(finish.at, 11000)
  const wheels = objects.filter((o) => o.parent === wagon.id && o.keys)
  assert.equal(wheels.length, 4)
  for (const wheel of wheels) {
    const [x, r, z] = wheel.position
    close(Math.abs(x), 0.799)
    close(Math.abs(z), 1.431)
    close(r, 0.341)
    close(((wheel.keys[1].rotation[0] * Math.PI) / 180) * r, distance)
    assert.equal(wheel.keys[1].at, finish.at)
  }
  // Check the camera against the moving vehicle envelope at output cadence.
  const car = rows.find((a) => a.id === 'costa-marea')!
  for (let i = 0; i < shots.length; i += 2) {
    const a = shots[i],
      b = shots[i + 1]
    for (let t = a.at; t <= b.at; t += 1000 / 24) {
      const p = (t - a.at) / (b.at - a.at),
        k = p * p * (3 - 2 * p)
      const eye = a.from.map((v, i) => v + k * (b.from[i] - v))
      const [x, y, z] = wagon.position
      assert.ok(
        Math.abs(eye[0] - x - distance * Math.min(1, t / finish.at)) > car.size[2] / 2 + 0.25 ||
          Math.abs(eye[2] - z) > car.size[0] / 2 + 0.25 ||
          eye[1] > y + car.size[1] + 0.25,
      )
    }
  }
})

test('Sol crossings, ramps, café entrance, café stair and cameras at all levels', async () => {
  const project = document3D(await asset('costa-sol.stage.json'))
  const { objects, shots } = project.scenes[0].layers[0].props
  const compact = rows.filter((a) => a.lod?.source === 'costa-sol')
  assert.deepEqual(
    compact.map((a) => a.lod!.level),
    ['medium', 'distant'],
  )
  for (const [i, a] of compact.entries()) {
    assert.ok(a.bytes < [7, 4][i] * 1024 * 1024)
    assert.ok(a.draws <= [45, 10][i])
    assert.deepEqual(a.lod!.position, [0, 0, 0])
  }
  for (const row of [null, ...compact]) {
    const parts = row
      ? [
          {
            kind: 'model',
            name: row.name,
            glb: (await asset(row.model)).toString('base64'),
            position: row.lod!.position,
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
          },
        ]
      : objects.filter((o) => !o.parent)
    const { clear, floor, contact } = survey(parts, accessor)
    if (row?.lod!.level !== 'distant') {
      // The medium filter once stripped the frame and left two wheels.
      // Probe both tubes of the centered commuter at the same X/Z.
      for (const y of [0.701, 0.991]) assert.ok(contact(-17.7375, y, -5.93), 'Bicycle tube at ' + y)
      for (const [x, z] of [
        [-2.524, 2.547],
        [4.49, -0.458],
      ] as const) {
        assert.ok(contact(-15.25 + x, 0.254 + 3.74 + 0.7605, -13.75 + z), 'Gallery table')
      }
    }
    for (const sign of [-1, 1])
      for (const lateral of [5.41, 5.73, 6.05]) {
        for (const q of [
          -6.1, -5.4, -5.1, -4.7, -4.3, -3.82, -3.53, -3.35, -2, -1, 0, 1, 2, 3.35, 3.53, 3.82, 4.3, 4.7,
          5.1, 5.4, 6.1,
        ]) {
          const y = 0.1 + Math.min(0.15, Math.max(0, Math.abs(q) - 3.5) / 12)
          assert.ok(
            contact(q, y, sign * lateral) && contact(sign * lateral, y, q),
            'Crossing ' + [q, y, sign * lateral],
          )
        }
      }
    clear('Bakery door', [-15.98, 0.291, -12.56], [-14.52, 2.31, -4.58])
    for (const z of [-4.77, -6.46, -6.54, -8.03, -9.51, -9.84, -11.37, -12.31])
      floor(-15.25, z < -9.75 ? 0.254 : 0.25, z)
    for (let i = 0; i < 20; i++) {
      const x = -15.25 - 5.219,
        z = -13.75 + 2.565 - i * 0.27,
        y = 0.254 + 0.187 * (i + 1)
      floor(x, y, z)
      clear('Gallery stair ' + i, [x - 0.4, y + 0.012, z - 0.122], [x + 0.4, y + 2.02, z + 0.122])
    }
    checkCameras(shots, clear)
    for (const [at, from, to, fov] of streetViews) {
      const view = { at, from, to, fov }
      checkCameras([view, view], clear)
    }
  }
})

test('Nido room modules match the document, levels and usable floor plan', async () => {
  const { entry, data } = await houseData(new URL('../../public/assets/', import.meta.url), rows, true)
  assert.deepEqual(entry, projects[3])
  assert.equal(sha256(await asset(entry.file)), entry.sha256)
  const doc = document3D(data)
  const {
    duration,
    layers: [
      {
        props: { objects, shots },
      },
    ],
  } = doc.scenes[0]
  assert.equal(duration, 22000)
  assert.equal(shots.length, 16)
  assert.deepEqual(
    shots.filter((s) => s.cut).map((s) => s.at),
    [3000, 6000, 8500, 11500, 13500, 16500, 18500],
  )
  const unit = layout(await asset('costa-nido.stage-prefab.json'))
  const modelRows = objects.filter((o) => o.kind === 'model')
  assert.equal(modelRows.length, unit.objects.length + 1)
  assert.equal(objects.filter((o) => o.kind === 'light').length, 6)
  assert.ok(modelRows.reduce((sum, o) => sum + Buffer.byteLength(o.glb, 'base64'), 0) < 32 * 1024 * 1024)
  for (const [i, p] of unit.objects.entries()) {
    const model = modelRows[i]
    assert.equal(model.glb, unit.assets[p.asset])
    for (const key of ['position', 'rotation', 'scale'] as const) assert.deepEqual(model[key], p[key])
  }
  const flat = rows.find((a) => a.lod?.source === 'costa-nido')!
  assert.ok(flat.triangles < 70000 && flat.bytes < 4 * 1024 * 1024 && flat.draws < 80)
  assert.ok(flat.triangles < scenes.find((s) => s.id === 'costa-nido')!.triangles * 0.5)
  const glb = (await asset(flat.model)).toString('base64')
  const compact = [
    {
      kind: 'model',
      name: 'Nido',
      glb,
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      position: flat.lod!.position,
    },
  ]
  for (const parts of [modelRows, compact]) {
    const { floor, clear, contact } = survey(parts, accessor)
    checkCameras(shots, clear)
    clear('Entry to lounge', [-0.51, 0.036, -3.87], [0.412, 2.098, 3.48])
    clear('Kitchen aisle', [-4.87, 0.031, -3.217], [-0.487, 2.018, -2.281])
    for (const z of [-2.06, 1.59]) {
      clear('Open sliding door', [-0.33, 0.03, z - 0.483], [1.67, 2.17, z + 0.483])
      for (const x of [-0.17, 0.48, 0.8, 0.936, 1.093, 1.47]) floor(x, z < 0 && x > 1 ? 0.006 : 0, z)
    }
    for (const x of [-2.6, 3.15]) {
      clear('Loggia', [x - 0.491, 0.036, 3.456], [x + 0.491, 2.203, 5.756])
      for (const z of [3.6, 4.084, 4.234, 4.745, 5.709]) floor(x, z > 4.14 ? -0.007 : 0, z)
    }
    for (const z of [-3.7, -2.42, -1.27, 0, 1.52, 2.61, 3.35]) floor(0.12, 0, z)
    assert.ok(contact(1.83, 0.006, -2.245))
  }
})

test('Alto assembly poses, restored geometry, cameras and accessible thresholds', async () => {
  const { entry, data } = await altoData(new URL('../../public/assets/', import.meta.url), rows)
  assert.deepEqual(entry, projects[4])
  assert.equal(sha256(await asset(entry.file)), entry.sha256)
  const {
    duration,
    layers: [
      {
        props: { objects, shots },
      },
    ],
  } = document3D(data).scenes[0]
  assert.equal(duration, 24000)
  assert.equal(shots.length, 18)
  const built = layout(await asset('costa-alto.stage-prefab.json'))
  const stack = layout(await asset('costa-alto-stack.stage-prefab.json'))
  const strip = ({ asset, position, rotation, scale }: Layout['objects'][number]) => ({
    asset,
    position,
    rotation,
    scale,
  })
  assert.deepEqual(built.objects.map(strip), assembly(rows))
  assert.deepEqual(stack.objects.map(strip), assembly(rows, true))
  const models = objects.filter((o) => o.kind === 'model')
  assert.equal(models.length, built.objects.length + 1)
  assert.ok(models.reduce((n, o) => n + Buffer.byteLength(o.glb, 'base64'), 0) < 32 * 1024 * 1024)
  const ui = new T.Group().add(
    ...stack.objects.map((p) => {
      const o = new T.Object3D()
      o.userData.assetId = p.asset
      o.position.fromArray(p.position)
      return o
    }),
  )
  const scrub = assemble(ui)
  for (const t of [100, 0, 40, 72, 12, 88, 100]) {
    const at = (t * assemblyDuration) / 100
    assert.equal(scrub(t), phases.filter(([, lift, , end]) => lift > 0 && at >= end).length)
    let index = 0
    for (const [, lift, start, end, list] of phases) {
      const u = lift ? T.MathUtils.smoothstep(at, start, end) : 1
      for (const part of list) {
        assert.equal('costa-' + part[0], ui.children[index].userData.assetId)
        close(ui.children[index].position.y, built.objects[index].position[1] + lift * (1 - u))
        index++
      }
    }
  }
  const groups = objects.filter((o) => o.kind === 'group')
  assert.equal(groups.length, 7)
  for (const [i, g] of groups.entries()) {
    const [, height, start, end, list] = phases[i]
    assert.equal(models.filter((m) => m.parent === g.id).length, list.length + Number(i === 0))
    if (!i) continue
    assert.deepEqual(
      g.keys.map((k) => k.at),
      [0, start, end],
    )
    assert.deepEqual(
      g.keys.map((k) => k.position),
      [
        [0, height, 0],
        [0, height, 0],
        [0, 0, 0],
      ],
    )
    assert.ok(end < 10000)
  }
  const parts = models.filter((m) => m.name !== 'Alto · mountain horizon')
  for (const [i, m] of parts.entries()) {
    const { keys } = groups.find((g) => g.id === m.parent)!
    const ref = built.objects[i],
      lift = keys?.[0].position[1] ?? 0
    assert.equal(m.glb, built.assets[ref.asset])
    assert.equal(m.glb, stack.assets[ref.asset])
    for (const k of ['position', 'rotation', 'scale'] as const) assert.deepEqual(m[k], ref[k])
    const [x, y, z] = m.position
    ;[x, y + lift, z].forEach((v, k) => close(stack.objects[i].position[k], v))
  }
  const [medium, distant] = rows.filter((a) => a.lod?.source === 'costa-alto')
  assert.ok(medium.bytes < 5 * 1024 * 1024 && medium.draws < 90 && medium.triangles < 80000)
  assert.ok(distant.bytes < 3 * 1024 * 1024 && distant.draws < 26 && distant.triangles < 50000)
  const compact = {
    kind: 'model',
    name: 'Alto',
    position: medium.lod!.position,
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    glb: (await asset(medium.model)).toString('base64'),
  }
  for (const list of [models, [compact]]) {
    const { clear, floor, contact } = survey(list, accessor)
    checkCameras(shots, clear)
    for (let i = 0; i < 7; i++) floor(7.378 - i * 0.3, -(i + 1) * 0.195, 6.287)
    floor(4.3, -1.56, 6.73)
    for (const x of [1.46, 4.195, 6.93]) floor(x, -1.8, 7)
    for (const x of [-6.67, 0, 6.67]) floor(x, -0.25, 3.75)
    clear('Entrance', [-3.388, 0.03, -11.5], [-2.495, 2.16, -0.37])
    clear('Circulation', [-2.82, 0.03, -2.33], [0.714, 2.1, 3.47])
    for (const z of [-1.8, 1.65]) {
      clear('Pocket door', [0.57, 0.03, z - 0.468], [2.498, 2.1, z + 0.468])
      for (const x of [0.675, 1.298, 1.512, 1.78, 2.021])
        floor(x, z < 0 && x > 1.5 ? 0.006 : 0, z + 0.053)
    }
    for (const x of [-4.95, -0.8, 4.2]) {
      clear('Deck threshold', [x - 0.49, 0.032, 3.572], [x + 0.49, 2.21, 5.041])
      for (const z of [3.662, 3.819, 3.998, 4.257, 4.832]) floor(x, 0, z)
    }
    for (const z of [-12, -8, -6.4, -5.02, -4.07]) assert.ok(contact(-3, -0.02, z))
    for (const z of [-3.95, -3.74, -3.1, -0.221, 1.475, 3.36]) floor(-3, 0, z)
  }
})

test('Patio Sur reproduces every zone, all 24 risers and a step-free route to the flat', async () => {
  const { entry, data } = await patioData(new URL('../../public/assets/', import.meta.url), rows)
  assert.deepEqual(entry, projects[5])
  assert.equal(sha256(await asset(entry.file)), entry.sha256)
  const {
    duration,
    layers: [
      {
        props: { objects, shots },
      },
    ],
  } = document3D(data).scenes[0]
  assert.equal(duration, 30000)
  assert.equal(shots.length, 24)
  const prefab = layout(await asset('costa-patio.stage-prefab.json'))
  const strip = ({ asset, position, rotation, scale }: Layout['objects'][number]) => ({
    asset,
    position,
    rotation,
    scale,
  })
  assert.deepEqual(prefab.objects.map(strip), patioPlacements(rows, patioPlan))
  const models = objects.filter((o) => o.kind === 'model')
  const pieces = models.filter((o) => o.parent !== 'marea')
  assert.equal(pieces.length, prefab.objects.length) // Backdrop replaces static car
  assert.equal(models.length, pieces.length + 6)
  assert.equal(new Set(objects.map((o) => o.id)).size, objects.length)
  assert.ok(models.reduce((n, o) => n + Buffer.byteLength(o.glb, 'base64'), 0) < 32 * 1024 * 1024)
  for (const [i, m] of pieces.slice(0, -1).entries()) {
    const ref = prefab.objects[i]
    assert.equal(m.glb, prefab.assets[ref.asset])
    for (const k of ['position', 'rotation', 'scale'] as const) assert.deepEqual(m[k], ref[k])
  }
  const car = objects.find((o) => o.id === 'marea')!
  assert.deepEqual(
    car.keys.map((k) => k.position),
    [
      [-18.15, -0.14, 19.87],
      [20.35, -0.14, 19.87],
    ],
  )
  assert.equal(car.keys[1].at, 11000)
  const [medium, distant] = rows.filter((a) => a.lod?.source === 'costa-patio')
  assert.ok(medium.bytes < 7 * 1024 * 1024 && medium.draws < 85 && medium.triangles < 110000)
  assert.ok(distant.bytes < 2 * 1024 * 1024 && distant.draws < 22 && distant.triangles < 30000)
  const compact = {
    kind: 'model',
    name: 'Patio',
    position: medium.lod!.position,
    scale: [1, 1, 1],
    rotation: [0, 0, 0],
    glb: (await asset(medium.model)).toString('base64'),
  }
  for (const list of [pieces, [compact]]) {
    const { clear, floor } = survey(list, accessor)
    checkCameras(shots, clear)
    clear('Plaza and lobby', [-0.82, 0.036, -7.566], [0.82, 2.101, 24.803])
    clear('Apartment entry', [0, 0.031, -7.483], [10.632, 2.103, -6.517])
    clear('Studio', [0.641, 0.038, 1.49], [17.01, 2.04, 2.51])
    clear('Reading room', [-8.62, 0.036, -5.119], [-7.38, 2.103, 0.548])
    for (const x of [6.3, 10.11]) {
      clear('Room opening', [x - 0.472, 0.038, -10.648], [x + 0.472, 2.112, -6.89])
      for (const z of [-7.081, -8.61, -8.87, -9.212, -10.217])
        floor(x, z < -8.97 && x < 8 ? 0.006 : 0, z)
    }
    for (const z of [
      -6.947, -2.11, -1.98, 1.902, 3.104, 5.178, 7.47, 9.564, 11.9, 12.5, 13.486, 14, 14.61, 18, 22,
      22.5, 23.4, 24.5,
    ])
      floor(0.478, -Math.min(0.14, Math.max(0, (6.1 - Math.abs(18 - z)) / 15)), z)
    for (const x of [1.07, 3.836, 4, 4.143, 5.544, 8.412, 10.506]) floor(x, 0, -7.01)
    for (const x of [12.41, 14.92, 15.15, 15.6, 16.42]) floor(x, 0, 2)
    for (const side of [-1, 1]) {
      const x = -2.275 + side * 0.765
      for (let i = 0; i < 11; i++) {
        const z = -7.965 - i * 0.33,
          y = (side < 0 ? i + 1 : 23 - i) / 6
        floor(x, y, z)
        clear('Stair ' + i, [x - 0.526, y + 0.018, z - 0.135], [x + 0.526, y + 2.13, z + 0.135])
      }
      floor(x, 2, -11.856)
    }
    floor(-1.503, 4, -7.677)
    clear('Open landing', [-2.027, 4.051, -7.913], [-0.979, 6.128, -6.372])
  }
})

test('Patio Sur swaps each façade on both elevations without mutating the source', async () => {
  const file = await asset('costa-patio.stage-prefab.json'),
    doc = layout(file)
  const bays = new Set(facadePlan(0).map(([id]) => 'costa-' + id))
  const variants = new Set()
  for (const i of elevations.keys()) {
    const { prefab, triangles, bytes } = refit(doc, rows, i)
    if (i === 0) assert.deepEqual(prefab, doc)
    const actual = prefab.objects.filter((p) => bays.has(p.asset))
    assert.equal(actual.length, 32)
    const plan = facadePlan(i)
    assert.deepEqual(
      actual.map(({ asset, position, rotation, scale }) => ({ asset, position, rotation, scale })),
      patioPlacements(rows, plan),
    )
    assert.equal(
      bytes,
      prefab.objects.reduce((n, o) => n + Buffer.byteLength(prefab.assets[o.asset], 'base64'), 0),
    )
    assert.equal(
      triangles,
      prefab.objects.reduce((n, o) => n + rows.find((a) => a.id === o.asset)!.triangles, 0),
    )
    assert.equal(prefab.assets, doc.assets)
    variants.add(JSON.stringify(actual))
  }
  assert.equal(variants.size, elevations.length)
  assert.equal(sha256(file), sha256(JSON.stringify(doc, null, 2) + '\n'))
})

test('the Patio Sur rehearsal keeps the same camera cuts, rolling assemblies and lighting', async () => {
  const { entry, data } = await patioData(new URL('../../public/assets/', import.meta.url), rows, true)
  assert.deepEqual(entry, projects[6])
  assert.equal(sha256(await asset(entry.file)), entry.sha256)
  const props = (doc: Uint8Array) => document3D(doc).scenes[0].layers[0].props
  const master = props(await asset(projects[5].file)),
    lite = props(data)
  assert.ok(entry.bytes < 11 * 1024 * 1024 && entry.bytes < projects[5].bytes / 3)
  for (const key of ['shots', 'lighting', 'atmosphere'] as const)
    assert.deepEqual(lite[key], master[key])
  const keep = (o: Animated) => o.id === 'marea' || o.parent === 'marea' || o.kind === 'light'
  assert.deepEqual(lite.objects.filter(keep), master.objects.filter(keep))
  const models = lite.objects.filter((o) => o.kind === 'model')
  assert.equal(models.length, 8)
  assert.ok(models.every((o) => Buffer.byteLength(o.glb, 'base64') < 8 * 1024 * 1024))
  assert.equal(models.at(-1)!.glb, master.objects.filter((o) => o.kind === 'model').at(-1)!.glb)
  const { clear } = survey(
    models.filter((o) => o.parent !== 'marea'),
    accessor,
  )
  checkCameras(lite.shots, clear)
  clear('Vacant road for moving car', [-21, 0.019, 18.75], [23, 1.574, 20.98])
})

test('Kiri retains screen travel, clear routes, camera paths and bounded layer materials', async () => {
  const prefab = layout(await asset('costa-kiri.stage-prefab.json'))
  const transforms = patioPlacements(rows, kiriPlan)
  assert.deepEqual(
    prefab.objects.map(({ name, id, ...rest }) => rest),
    transforms,
  )
  assert.equal(transforms.length, 37)
  const [medium, distant] = rows.filter((a) => a.lod?.source === 'costa-kiri')
  assert.deepEqual(medium.lod!.position, distant.lod!.position)
  assert.deepEqual(medium.lod!.position, [0, -0.608, 0])
  assert.ok(medium.bytes < 3750000 && medium.draws <= 42 && medium.triangles < 67000)
  assert.ok(distant.bytes < 930000 && distant.draws <= 20 && distant.triangles < 12000)
  const versions = []
  for (const [i, project] of projects.slice(7, 9).entries()) {
    const { data, entry } = await kiriData(new URL('../../public/assets/', import.meta.url), rows, !!i)
    assert.deepEqual(project, entry)
    assert.equal(sha256(await asset(entry.file)), entry.sha256)
    assert.equal(entry.duration, 26000)
    const props = document3D(data).scenes[0].layers[0].props
    versions.push(props)
    const models = props.objects.filter((o) => o.kind === 'model')
    const groups = props.objects.filter((o) => o.kind === 'group')
    assert.equal(groups.length, layers.length)
    assert.equal(models.length, [38, 10][i])
    let tris = 0,
      draws = 0,
      materials = 0,
      textures = 0,
      bytes = 0
    for (const [j, o] of models.entries()) {
      const raw = Buffer.from(o.glb, 'base64')
      const json = JSON.parse(raw.subarray(20, 20 + raw.readUInt32LE(12)).toString())
      if (!i && j < transforms.length) {
        for (const k of ['position', 'rotation', 'scale'] as const)
          assert.deepEqual(o[k], transforms[j][k])
        assert.equal(o.glb, prefab.assets[transforms[j].asset])
      }
      for (const mesh of json.meshes)
        for (const p of mesh.primitives) {
          draws++
          tris += json.accessors[p.indices].count / 3
        }
      assert.ok(raw.length < 3 * 1024 * 1024)
      assert.ok(
        json.images.every(
          (img: { uri?: string; bufferView?: number }) => !img.uri && img.bufferView != null,
        ),
      )
      materials += json.materials.length
      textures += json.images.length
      bytes += raw.length
    }
    assert.ok(tris < [310000, 71000][i] && draws < [710, 105][i])
    assert.ok(materials < [420, 100][i] && textures < [250, 115][i])
    assert.ok(bytes < [16e6, 4.8e6][i] && data.length < [22e6, 6.4e6][i])
    assert.equal(groups[5].keys.at(-1)!.at, 2375)
    assert.equal(groups[6].keys.at(-1)!.at, 4175)
    for (const [j, leaf] of groups.slice(7).entries()) {
      assert.equal(leaf.parent, groups[5].id)
      const pos = models.find((m) => m.parent === leaf.id)!.position
      const sign = j * 2 - 1
      close(pos[0], sign * 1.455)
      close(pos[0] + leaf.keys[0].position[0], sign * 0.5)
      assert.equal(leaf.keys.at(-1)!.at, 6920)
      assert.deepEqual(leaf.keys.at(-1)!.position, [0, 0, 0])
    }
    walk(props, accessor)
  }
  const [master, lite] = versions
  const fixed = (p: Props) => p.objects.filter((o) => o.kind !== 'model')
  assert.deepEqual(fixed(master), fixed(lite))
  for (const key of ['shots', 'atmosphere', 'lighting'] as const)
    assert.deepEqual(master[key], lite[key])
})

test('Trazo · reject broken recipes before geometry generation', () => {
  type BrokenRecipe = Omit<typeof import('../../public/recipes/trazo.json'), 'name'> & {
    name: unknown
    parts: { north: { path?: string } }
    colors: { timber?: string }
  }
  for (const edit of [
    (d) => (d.version = 2),
    (d) => (d.parts.flight.steps = 13),
    (d) => (d.parts.deck.void.z = 5),
    (d) => (d.name = 42),
    (d) => (d.parts.west.openings[0].width = -1),
    (d) => (d.parts.entrance.openings[1].sill = 0.1),
    (d) => (d.parts.entrance.openings[0].x = 0),
    (d) => (d.parts.loggia.openings[1].width = 1.7),
    (d) => (d.parts.loggia.openings[0].height = 3),
    (d) => (d.parts.loggia.openings[0].kind = 'link'),
    (d) => (d.parts.north.depth = NaN),
    (d) => (d.colors.timber = 'url(wood)'),
    (d) => (d.parts.north.path = '../custom'),
    (d) => d.assembly.order.push('plinth'),
    (d) => (d.assembly.step = 1000),
    (d) => d.assembly.order.push('not-here'),
    (d) => (d.rooms[0].items[1].id = 'path'),
    (d) => (d.rooms[0].items[0].ref = 'unresolved'),
    (d) => d.rooms[1].origin.pop(),
    (d) => (d.rooms[0].items[0].at[1] = Infinity),
    (d) => (d.shots[0].end = d.shots[0].to),
    (d) => (d.variants[0].move[0].id = 'missing'),
  ] satisfies ((d: BrokenRecipe) => unknown)[]) {
    const copy: BrokenRecipe = JSON.parse(JSON.stringify(recipe))
    edit(copy)
    assert.throws(() => compile(copy), TypeError, String(edit))
  }
  assert.throws(() => compile(recipe, { variant: 'missing' }), /unknown/)
  const copy = structuredClone(recipe)
  const kitchen = copy.rooms.find((r) => r.id === 'kitchen')!
  kitchen.origin = [1, 4, 2]
  kitchen.yaw = 90
  const rotated = compile(copy).items.find((i) => i.id === 'sink')!
  assert.deepEqual(rotated.at, [-2.043, 4, 2.544])
  assert.equal(rotated.yaw, 90)
  assert.ok(recipe.parts.canopy.type === 'roof')
  assert.equal(recipe.parts.canopy.style, 'butterfly')
})

test('Trazo · exact GLB anchors, matched timelines, 47 separate motions, clear house and stairs', async () => {
  const [medium, distant] = rows.filter((a) => a.lod?.source === senda.id)
  assert.deepEqual(medium.size, distant.size)
  assert.deepEqual(medium.lod!.position, distant.lod!.position)
  assert.ok(
    medium.draws <= 28 && distant.draws <= 15 && medium.bytes < 4500000 && distant.bytes < 510000,
  )
  const prefab = layout(await asset('costa-trazo.stage-prefab.json'))
  assert.deepEqual(
    prefab.objects.map(({ name, id, ...t }) => t),
    senda.placements(rows),
  )
  const clay = compile(recipe, { variant: 'clay' })
  assert.ok(clay.recipe.parts.canopy.type === 'roof')
  assert.equal(clay.recipe.parts.canopy.style, 'flat')
  assert.notDeepEqual(clay.recipe.colors, senda.recipe.colors)
  assert.deepEqual(clay.items.find((i) => i.id === 'sofa')!.at, [-4.2, 0, 4.97])
  const projectsForHouse = projects.filter((p) => p.id.startsWith(senda.id + '-'))
  assert.equal(projectsForHouse.length, 3)
  let shots
  for (const [index, metadata] of projectsForHouse.entries()) {
    const plan = index === 2 ? clay : senda
    const { entry, data } = await exportProject(plan, {
      lite: index > 0,
      variant: index === 2 ? 'clay' : undefined,
    })
    assert.deepEqual(metadata, entry)
    assert.equal(sha256(await asset(entry.file)), entry.sha256)
    assert.ok(entry.bytes < (index ? 9600000 : 24000000))
    const scene = document3D(data).scenes[0],
      props = scene.layers[0].props
    shots ??= props.shots
    assert.deepEqual(props.shots, shots)
    assert.equal(scene.duration, 40500)
    const motions = props.objects.filter((o) => o.keys).sort((a, b) => a.keys[1].at - b.keys[1].at)
    assert.deepEqual(
      motions.map((o) => o.id.slice(6)),
      recipe.assembly.order,
    )
    assert.equal(motions.length, 47)
    for (const [n, item] of motions.entries()) {
      const [before, lift, final] = item.keys
      assert.equal(before.interpolation, 'hold')
      assert.equal(lift.at, 500 + 350 * n)
      assert.equal(final.at, lift.at + 349)
      assert.deepEqual(final.position, item.position)
      assert.deepEqual(final.rotation, item.rotation)
      assert.ok(props.objects.some((g) => g.kind === 'group' && g.id === item.parent))
    }
    checkSenda(props, accessor)
  }
})

import { timeline } from '../../sdk/architecture/assembly.mjs'
import { editor } from './trazo-editor.mjs'
test('Trazo · standalone form, starter and deterministic partial exports', async () => {
  const source = await readFile('public/recipes/trazo-editor.html', 'utf8')
  assert.equal(sha256(source), sha256(editor(rows)))
  const starter = compile(JSON.parse((await readFile('public/recipes/starter.json')).toString()))
  assert.equal(starter.items.length, 7)
  assert.equal(starter.duration, 8000)
  const prefab = layout(await asset('costa-trazo.stage-prefab.json'))
  const sequence = timeline(recipe, prefab)
  // Static pieces are never animated. Start each child at its authored rest position.
  const model = new T.Group().add(
    ...prefab.objects.map((part) => {
      const node = new T.Object3D()
      node.position.fromArray(part.position)
      return node
    }),
  )
  assert.equal(sequence.duration, 16950)
  for (const [ms, count] of [
    [0, 0],
    [500, 0],
    [849, 1],
    [16950, 47],
    [8475, 22],
    [849, 1],
    [16950, 47],
  ] as const) {
    assert.equal(sequence.seek(model, ms), count)
    const snapshot = sequence.snapshot(ms)
    assert.equal(snapshot.objects.length, count + 3)
    assert.deepEqual(
      new Set(Object.keys(snapshot.assets)),
      new Set(snapshot.objects.map((o) => o.asset)),
    )
    for (const obj of snapshot.objects) {
      const node = model.children[prefab.objects.findIndex((p) => p === obj)]
      assert.equal(node.visible, true)
      close(node.position.y, obj.position[1])
    }
  }
  assert.throws(() => timeline(recipe, { ...prefab, objects: [] }), /counts/)
})

import { terrace } from '../../sdk/architecture/terrace.mjs'
import { checkPlacement } from '../../sdk/architecture/placement.mjs'
const modelBounds = Object.fromEntries(
  rows.map((row) => [row.id, { size: row.size, pivot: row.placement ?? [0, 0, 0] }]),
)
const alameda: typeof recipe = JSON.parse((await readFile('public/recipes/alameda.json')).toString())

test('Trazo · balcony links, placement checks and invalid door or landing routes', async () => {
  const check = (design: unknown) => checkPlacement(compile(design), modelBounds)
  for (const input of [recipe, alameda]) {
    const design = structuredClone(input)
    const start = terrace(design)
    assert.ok(start !== null)
    for (const depth of [1.25, 1.45, 1.8, 2.4, start]) {
      terrace(design, depth)
      assert.equal(terrace(design), depth)
      assert.deepEqual(check(design), [])
      const item = (id: string) => compile(design).items.find((i) => i.id === id)!
      assert.ok('depth' in design.parts.loggia && 'depth' in input.parts.ridge)
      close(item('loggia').at[2] + design.parts.loggia.depth / 2, 5.5 - depth)
      close(item('sunset').at[2] - design.parts.sunset.width / 2, -5.5 + input.parts.ridge.depth)
    }
    assert.deepEqual(design, input)
  }
  const starter = JSON.parse((await readFile('public/recipes/starter.json')).toString())
  assert.equal(terrace(starter), null)
  assert.deepEqual(check(starter), [])
  for (const [id, offset, reason] of [
    ['sofa', [0, 0, 5.39], /blocks the door/],
    ['sofa', [20, 0, 3], /floor/],
    ['sofa', [0, 0.23, 3], /support|elevation|floor/],
    ['flight', [1.42, 0, -0.72], /opening/],
  ] as const) {
    const design = structuredClone(alameda)
    design.rooms.flatMap((r) => r.items).find((i) => i.id === id)!.at = [...offset]
    const issues = check(design)
    assert.ok(
      issues.some((i) => i.id === id && i.level === 'error' && reason.test(i.message)),
      JSON.stringify(issues),
    )
  }
})

test('Alameda · same cameras, full Savia, walkable house and lower study payload', async () => {
  const input = structuredClone(alameda)
  terrace(input, 1.45)
  const plan = compile(input)
  const car = await asset('costa-savia.glb')
  let shots, cameraBytes
  for (const camera of [true, false]) {
    const { entry, data } = await exportProject(plan, { lite: true, camera })
    const scene = document3D(data).scenes[0]
    const props = scene.layers[0].props
    shots ??= props.shots
    assert.deepEqual(props.shots, shots)
    assert.equal(scene.duration, 26000)
    assert.equal(props.objects.filter((o) => o.keys).length, 47)
    assert.equal(props.objects.filter((o) => o.kind === 'model').length, 52)
    assert.ok(entry.bytes < (camera ? 19000000 : 12000000))
    if (camera) cameraBytes = entry.bytes
    else assert.ok(cameraBytes !== undefined && data.length < cameraBytes * 0.68)
    const vehicle = props.objects.find((o) => o.id === 'savia')!
    assert.equal(vehicle.glb, car.toString('base64'))
    assert.deepEqual(vehicle.position, [4.9, -0.413, 13.5])
    checkSenda(props, accessor)
  }
})
