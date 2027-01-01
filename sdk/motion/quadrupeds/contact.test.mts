// SPDX-License-Identifier: MIT
import type { Action, SolverOptions } from './types.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { Box3, Matrix4, Vector3, Mesh, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createRig } from './index.mjs'

const actions: Action[] = ['walk', 'trot', 'run', 'idle', 'rest', 'turn']
const floorTolerance = 1e-5 // metres
const plantTolerance = 1e-4

async function load(species: string, options: SolverOptions = { species }) {
  const source = await readFile(new URL(`../../../public/assets/animal-${species}.glb`, import.meta.url))
  const rig = createRig(source, options)
  const { scene, parser } = await new GLTFLoader().parseAsync(Uint8Array.from(rig.source).buffer, '')
  const nodes: Object3D[] = []
  scene.traverse((object) => {
    const id = parser.associations.get(object)?.nodes
    if (id !== undefined) nodes[id] = object
  })
  assert.equal(nodes.filter(Boolean).length, rig.json.nodes.length)
  assert.deepEqual(rig.legs.map((leg) => leg.name).sort(), ['ForeL', 'ForeR', 'HindL', 'HindR'])
  assert.equal(new Set(rig.legs.map((leg) => leg.foot)).size, 4)

  function pose(action: Action, seconds: number, travel: boolean) {
    const sample = rig.sample(action, seconds, { travel })
    assert.equal(sample.nodes.length, nodes.length)
    nodes.forEach((object, i) => {
      const { translation, rotation, scale } = sample.nodes[i]
      object.position.fromArray(translation)
      object.quaternion.fromArray(rotation)
      object.scale.fromArray(scale)
      assert.ok(
        scale.every((n) => n > 0 && Number.isFinite(n)),
        `invalid scale on ${object.name}`,
      )
      assert.ok(Math.abs(object.quaternion.lengthSq() - 1) < 1e-5, `invalid rotation on ${object.name}`)
    })
    scene.updateMatrixWorld(true)
    return sample.contacts
  }
  return { rig, scene, nodes, pose }
}

// Keep the world position of every vertex at touchdown, including child meshes.
// A stationary IK target alone would miss foot roll or an incorrect parent transform.
function trackFoot(name: string, foot: Object3D) {
  const vertices: { mesh: Mesh; local: Vector3; anchor: Vector3 }[] = []
  foot.traverse((mesh) => {
    if (!(mesh instanceof Mesh)) return
    const position = mesh.geometry.attributes.position
    for (let i = 0; i < position.count; i++) {
      vertices.push({ mesh, local: new Vector3().fromBufferAttribute(position, i), anchor: new Vector3() })
    }
  })
  assert.ok(vertices.length, `${name} has no geometry`)
  return { name, foot, vertices, stance: 0, longest: 0, lift: 0 }
}

function checkContacts({ rig, scene, nodes, pose }: Awaited<ReturnType<typeof load>>, action: Action) {
  const { duration } = rig.clip(action)
  const feet = rig.legs.map(({ name, foot }) => trackFoot(name, nodes[foot]))
  const world = new Vector3()
  const bounds = new Box3()
  let suspension = false
  const steps = 96
  // Two full cycles catch stance intervals crossing time zero and the forward seam.
  for (let i = -steps / 2; i <= (3 * steps) / 2; i++) {
    const contacts = pose(action, (duration * i) / steps, true)
    const support = feet.filter(({ name }) => contacts[name].planted).length
    if (action === 'walk' || action === 'turn') assert.ok(support >= 2, 'lost support')
    if (action === 'idle' || action === 'rest') assert.equal(support, 4)
    if (action === 'trot') {
      assert.equal(contacts.ForeL.planted, contacts.HindR.planted, 'broken diagonal pair')
      assert.equal(contacts.ForeR.planted, contacts.HindL.planted, 'broken diagonal pair')
    }
    for (const state of feet) {
      const { planted, point } = contacts[state.name]
      const label = `${state.name} at ${i}/${steps}`
      assert.equal(typeof planted, 'boolean', label)
      let sole = Infinity
      let drift = 0
      for (const { mesh, local, anchor } of state.vertices) {
        world.copy(local).applyMatrix4(mesh.matrixWorld)
        sole = Math.min(sole, world.y)
        if (planted && !state.stance) anchor.copy(world)
        if (planted) drift = Math.max(drift, world.distanceTo(anchor))
      }
      assert.ok(sole >= -floorTolerance, `${label} penetrated ground, y=${sole} m`)
      if (planted) {
        assert.ok(sole <= floorTolerance, `${label} floated at y=${sole} m`)
        assert.ok(drift < plantTolerance, `${label} slipped ${drift} m since touchdown`)
        const marker = world.setFromMatrixPosition(state.foot.matrixWorld).setY(sole)
        assert.ok(
          marker.distanceTo(new Vector3().fromArray(point)) < plantTolerance,
          `${label} marker mismatch`,
        )
        state.stance++
        state.longest = Math.max(state.longest, state.stance)
      } else {
        state.stance = 0
        state.lift = Math.max(state.lift, sole)
      }
    }
    const ground = bounds.setFromObject(scene, true).min.y
    assert.ok(ground >= -floorTolerance, `body penetrated ground at ${i}/${steps}, y=${ground} m`)
    if (!support && ground > floorTolerance) suspension = true
  }
  if (action === 'run') assert.ok(suspension, 'run lacks an airborne phase')
  for (const { name, longest, lift } of feet) {
    assert.ok(longest >= steps / 8, `${name} lacks a sustained stance`)
    if (action !== 'idle' && action !== 'rest') assert.ok(lift > 0.001, `${name} never clears the ground`)
  }
}

function checkSeeks({ rig, scene, nodes, pose }: Awaited<ReturnType<typeof load>>, action: Action) {
  const { duration, angle, distance } = rig.clip(action)
  assert.ok(duration > 0 && Number.isFinite(duration))
  if (action === 'turn') assert.ok(Math.abs(angle) > 0)
  if (['walk', 'trot', 'run'].includes(action)) assert.ok(distance > 0)
  const seek = () => structuredClone(rig.sample(action, -0.371 * duration, { travel: true }))
  const expected = seek()
  rig.sample(action, 3.82 * duration, { travel: true })
  rig.sample('idle', 0.13, { travel: false })
  assert.deepEqual(seek(), expected, 'pose depends on playback history')

  function compare(from: number, to: number, travel: boolean, delta = new Matrix4()) {
    pose(action, from * duration, travel)
    // Travel is applied at the joint level, below the static scene container.
    const previous = nodes.map((node) => {
      const matrix = node.matrixWorld.clone()
      return node.parent === scene && !(node instanceof Mesh) ? matrix : matrix.premultiply(delta)
    })
    pose(action, to * duration, travel)
    nodes.forEach((node, i) => {
      const error = Math.max(
        ...node.matrixWorld.elements.map((n, j) => Math.abs(previous[i].elements[j] - n)),
      )
      assert.ok(error < 1e-5, `${node.name} discontinuity ${from} → ${to}, travel=${travel}, error=${error}`)
    })
  }
  const cycle = new Matrix4().makeRotationY(angle).setPosition(0, 0, distance)
  compare(0, 1, true, cycle)
  compare(0, 1, false)
  compare(-0.371, 0.629, true, cycle)
  compare(-0.371, 0.629, false)
  for (const travel of [false, true]) {
    for (const seam of [0, 1]) compare(seam + 1e-8, seam - 1e-8, travel)
  }
}

for (const species of [
  'cat',
  'dog',
  'horse',
  'deer',
  'voxel-cat',
  'voxel-dog',
  'voxel-horse',
  'voxel-deer',
  'bear',
  'cow',
  'donkey',
  'fox',
  'goat',
]) {
  test(`${species} world-space contacts and reverse seeking`, async (t) => {
    const model = await load(species)
    for (const action of actions) {
      await t.test(action, () => {
        checkSeeks(model, action)
        checkContacts(model, action)
      })
    }
  })
}

test('generic rig with a translated root turns through a negative quarter turn', async () => {
  const model = await load('deer', { turnAngle: -Math.PI / 2 })
  assert.equal(model.rig.clip('turn').angle, -Math.PI / 2)
  checkSeeks(model, 'turn')
  checkContacts(model, 'turn')
})
