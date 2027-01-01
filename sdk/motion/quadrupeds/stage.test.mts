// SPDX-License-Identifier: MIT
import type { Action, PreparedSolver, StageRig, StageOptions, StageScene, TransformKey } from './types.mjs'
import type { GLBDocument } from '../types.mjs'
type Pose = Pick<TransformKey, 'position' | 'rotation' | 'scale'>
type TestRig = StageRig & { json: GLBDocument }
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Euler, Matrix4, Mesh, Object3D, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import validator from 'gltf-validator'
import { parseGLB } from './glb.mjs'
import { stageScene } from './stage.mjs'

const input = (name: string) =>
  new Uint8Array(readFileSync(new URL('../../../public/assets/animal-' + name + '.glb', import.meta.url)))
const species = ['cat', 'dog', 'horse', 'deer']
const actions: Action[] = ['walk', 'run', 'trot', 'idle', 'rest', 'turn']
const rad = Math.PI / 180

function keyedMatrix({ position, rotation, scale }: Pose) {
  return new Matrix4().compose(
    new Vector3(...position),
    new Quaternion().setFromEuler(new Euler(...rotation.map((n) => n * rad))),
    new Vector3(...scale),
  )
}

function close(actual: Matrix4, expected: Matrix4, label: string) {
  const error = Math.max(...actual.elements.map((n, i) => Math.abs(n - expected.elements[i])))
  assert.ok(error < 2e-6, label + ' transform error ' + error)
}

function meshes(root: Object3D) {
  const result: Mesh[] = []
  root.traverse((n) => {
    if (n instanceof Mesh) result.push(n)
  })
  return result
}

async function checkParts(rig: PreparedSolver, props: StageScene) {
  const groups = props.objects.filter((o) => o.keys !== undefined)
  const models = props.objects.filter((o) => o.kind === 'model')
  assert.equal(groups.length, rig.joints.length)
  assert.equal(models.length, groups.length)
  const loader = new GLTFLoader()
  const original = await loader.parseAsync(Uint8Array.from(rig.source).buffer, '')
  original.scene.updateMatrixWorld()
  const nodes: Object3D[] = []
  original.scene.traverse((n) => {
    const index = original.parser.associations.get(n)?.nodes
    if (index !== undefined) nodes[index] = n
  })
  let total = 0,
    bytes = 0
  for (const [j, group] of groups.entries()) {
    const joint = nodes[rig.joints[j]]
    const model = models.find((m) => m.parent === group.id)
    assert.ok(model)
    assert.equal(model.keys, undefined)
    assert.deepEqual(model.position, [0, 0, 0])
    const data = Uint8Array.from(Buffer.from(model.glb, 'base64'))
    bytes += data.byteLength
    const report = await validator.validateBytes(data)
    assert.equal(
      report.issues.numErrors + report.issues.numWarnings,
      0,
      JSON.stringify(report.issues.messages),
    )
    const { scene } = await loader.parseAsync(data.buffer, '')
    scene.updateMatrixWorld()
    const source = meshes(joint),
      part = meshes(scene)
    total += part.length
    assert.equal(part.length, source.length)
    for (const [k, mesh] of part.entries()) {
      close(joint.matrixWorld.clone().multiply(mesh.matrixWorld), source[k].matrixWorld, mesh.name)
      const a = mesh.geometry,
        b = source[k].geometry
      assert.deepEqual(a.index?.array, b.index?.array)
      assert.deepEqual(Object.keys(a.attributes), Object.keys(b.attributes))
      for (const name of Object.keys(b.attributes)) {
        const attr = a.attributes[name],
          ref = b.attributes[name]
        assert.deepEqual(attr.array, ref.array, mesh.name + ' ' + name)
        assert.equal(attr.normalized, ref.normalized)
      }
    }
  }
  assert.equal(total, meshes(original.scene).length)
  assert.ok(bytes < rig.source.length * 1.5, 'GLBs should contain only their own geometry')
}

function checkTracks(rig: TestRig, props: StageScene, action: Action, cycles: number, travel: boolean) {
  const groups = props.objects.filter((o) => o.keys !== undefined)
  const seconds = rig.clip(action).duration * cycles
  const duration = Math.round(seconds * 1000)
  const transforms = rig.json.nodes.map(() => new Object3D())
  rig.json.nodes.forEach((n, i) => n.children?.forEach((c) => transforms[i].add(transforms[c])))
  const keys = groups[0].keys
  assert.equal(keys[0].at, 0)
  assert.equal(keys.at(-1)?.at, duration)
  assert.equal(new Set(keys.map((k) => k.at)).size, keys.length)
  assert.ok(keys.length <= 1024)
  assert.equal(new Set(props.objects.map((o) => o.id)).size, props.objects.length)
  const camera = new PerspectiveCamera(32, 16 / 9, 0.1, 200)
  for (let frame = keys.length - 1; frame >= 0; frame--) {
    const at = keys[frame].at
    const { nodes } = rig.sample(action, at === duration ? seconds : at / 1000, { travel })
    nodes.forEach(({ translation, rotation, scale }, i) => {
      transforms[i].position.fromArray(translation)
      transforms[i].quaternion.fromArray(rotation)
      transforms[i].scale.fromArray(scale)
    })
    transforms.filter((t) => !t.parent).forEach((t) => t.updateMatrixWorld())
    const shot = props.shots[frame] ?? props.shots[0]
    camera.position.fromArray(shot.from)
    camera.lookAt(new Vector3(...shot.to))
    camera.updateMatrixWorld()
    for (const [index, group] of groups.entries()) {
      const k = group.keys[frame]
      assert.equal(k.at, at)
      assert.equal(k.interpolation, 'linear')
      assert.equal(Object.hasOwn(k, 'glb'), false)
      const expected = transforms[rig.joints[index]]
      close(keyedMatrix(k), expected.matrixWorld, action + ' ' + group.name + ' @ ' + at)
      const p = expected.getWorldPosition(new Vector3()).project(camera)
      assert.ok(
        p.toArray().every((n) => Math.abs(n) <= 1),
        'joint outside camera ' + group.name,
      )
    }
  }
}

for (const name of species)
  test(name + ' • rigid GLBs, editable keys and reverse seek across all six clips', async () => {
    const { createRig } = await import('./index.mjs')
    const rig = createRig(input(name), { species: name })
    const original = Uint8Array.from(rig.source)
    for (const action of actions) {
      const options = { cycles: 2, travel: action !== 'trot' }
      const props = stageScene(rig, action, options)
      const saved = JSON.stringify(props)
      assert.deepEqual(JSON.parse(saved), props, 'props must be portable JSON')
      assert.doesNotMatch(saved, /"(?:components|source|code|script)"\s*:/)
      assert.deepEqual(Object.keys(props).sort(), ['actors', 'objects', 'shots'])
      assert.deepEqual(props.actors, [])
      if (action === 'walk') {
        assert.deepEqual(stageScene(rig, action, options), props)
        await checkParts(rig, props)
      }
      checkTracks(rig, props, action, options.cycles, options.travel)
    }
    assert.deepEqual(Uint8Array.from(rig.source), original)
  })

// An explicit synthetic yaw exercises the Euler wrap independently of gait design.
function turningRig(start: number, end: number, roll = 0): TestRig {
  const source = input('cat')
  const { json } = parseGLB(source)
  assert.ok(json.nodes[0].children)
  return {
    source,
    json,
    joints: json.nodes[0].children,
    clip: () => ({ duration: 1 }),
    sample(_, t) {
      const rotation = new Quaternion().setFromEuler(
        new Euler(12 * rad, (start + (end - start) * t) * rad, roll * rad),
      )
      return {
        nodes: json.nodes.map((n) => ({
          translation: n.matrix?.slice(12, 15) ?? [0, 0.02, -0.1],
          rotation: n.matrix ? rotation.toArray() : [0, 0, 0, 1],
          scale: [1, 1, 1],
        })),
      }
    },
  }
}

test('XYZ interpolation stays continuous across yaw branch changes and ±180°', () => {
  for (const [start, step] of [
    [70, 40],
    [160, 40],
    [-115, 40],
    [-195, 40],
    [89.98, 0.04],
    [-90.02, 0.04],
  ]) {
    const rig = turningRig(start, start + step, 10)
    const props = stageScene(rig, 'turn', { fps: 16 })
    checkTracks(rig, props, 'turn', 1, true)
    const keys = props.objects[1].keys
    assert.ok(keys)
    for (let i = 1; i < keys.length; i++)
      assert.ok(keys[i].rotation.every((v, axis) => Math.abs(v - keys[i - 1].rotation[axis]) < 3))
  }
})

test('reject invalid options, nonpositive scales and scenes above Stage limits', () => {
  const rig = turningRig(0, 10)
  for (const options of [
    { fps: 0 },
    { fps: NaN },
    { fps: 1024 },
    { cycles: 0 },
    { cycles: 1.5 },
    { cycles: 3601 },
    { travel: 1 },
    { id: '' },
  ]) {
    const malformed: StageOptions = {}
    Object.assign(malformed, options)
    assert.throws(() => stageScene(rig, 'turn', malformed))
  }
  assert.throws(() => stageScene(rig, 'turn', { fps: 5000 }), /Stage permits/)
  for (const time of [NaN, -1, 1.1])
    assert.throws(() => stageScene({ ...rig, events: () => [time] }, 'turn'), /contact time/)
  const good = rig.sample
  rig.sample = (...args) => {
    const sample = good(...args)
    sample.nodes[1].scale[0] = 0
    return sample
  }
  assert.throws(() => stageScene(rig, 'turn'), /positive scale/)
})

// Stage interpolates in millisecond time and XYZ Euler components. Check
// the sole between keys, including the intervals adjacent to contact events.
test('Stage interpolated planted markers stay within 0.1 mm', async (t) => {
  const { createRig } = await import('./index.mjs')
  let maximum = 0
  for (const name of species) {
    const rig = createRig(input(name), { species: name })
    for (const action of actions) {
      const groups = stageScene(rig, action).objects.filter((o) => o.keys !== undefined)
      const keys = groups[0].keys
      for (let i = 1; i < keys.length; i++) {
        for (const mix of [0.1, 0.5, 0.9]) {
          const time = keys[i - 1].at * (1 - mix) + keys[i].at * mix
          const { contacts } = rig.sample(action, time / 1000, { travel: true })
          for (const leg of rig.legs) {
            const contact = contacts[leg.name]
            if (!contact.planted) continue
            const track = groups[rig.joints.indexOf(leg.foot)].keys
            const pose: Pose = { position: [], rotation: [], scale: [] }
            for (const field of ['position', 'rotation', 'scale'] as const)
              pose[field] = track[i - 1][field].map((a, j) => a * (1 - mix) + track[i][field][j] * mix)
            const world = new Vector3(0, -leg.sole, 0).applyMatrix4(keyedMatrix(pose))
            maximum = Math.max(maximum, world.distanceTo(new Vector3(...contact.point)))
          }
        }
      }
    }
  }
  t.diagnostic('Max. Stage planted sole marker error ' + (maximum * 1000).toFixed(5) + ' mm')
  assert.ok(maximum < 0.0001)
})
