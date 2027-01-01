// SPDX-License-Identifier: MIT
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { AnimationMixer, Box3, LoopOnce, Vector3, Mesh, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createMotion } from './index.mjs'

const assets = new URL('../../public/assets/', import.meta.url)
const { assets: catalog }: { assets: { id: string; size: number[] }[] } = JSON.parse(
  await readFile(new URL('catalog.json', assets), 'utf8'),
)
const bounds = (node: Object3D | null | undefined) => {
  assert.ok(node)
  return new Box3().setFromObject(node, true)
}
const epsilon = 1e-6

// Sample the downloaded glTF tracks, including the last key before wrapping.
// The scene retains each model's original ground offset and mesh hierarchy.
async function reopen(id: string, species: string) {
  const bytes = await readFile(new URL(id + '.glb', assets))
  const motion = createMotion(bytes, species)
  const { scene, animations } = await new GLTFLoader().parseAsync(motion.exportGLB().buffer, '')
  const mixer = new AnimationMixer(scene)
  function visit(name: string, measure: (u: number) => void) {
    const clip = animations.find((c) => c.name === name)
    assert.ok(clip, 'missing ' + name)
    const action = mixer.clipAction(clip).setLoop(LoopOnce, 1).play()
    action.clampWhenFinished = true
    // Include interpolated half-frames during the two-second touchdown.
    const steps = Math.ceil(clip.duration * (name === 'land' ? 120 : 60))
    for (let i = 0; i <= steps; i++) {
      mixer.setTime((clip.duration * i) / steps)
      scene.updateMatrixWorld(true)
      measure(i / steps)
    }
    action.stop()
  }
  return { scene, visit }
}

// Track a fixed outermost vertex relative to its shoulder. Body bob alone
// must never satisfy the wingbeat check.
function tipOf(wing: Object3D) {
  const mesh = wing.children.find((n) => n instanceof Mesh)
  assert.ok(mesh)
  const pos = mesh.geometry.attributes.position,
    tip = new Vector3(),
    p = new Vector3()
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix)
    if (p.lengthSq() > tip.lengthSq()) tip.copy(p)
  }
  return tip
}

const swimmers = ['duck', 'goose', 'swan', 'seagull']
const birds = [...swimmers, 'pigeon', 'crow', 'sparrow', 'owl']
for (const species of birds)
  for (const prefix of ['', 'voxel-']) {
    const id = 'animal-' + prefix + species
    test(
      id + ' landing contact and wing reach' + (swimmers.includes(species) ? ' on water and in air' : ''),
      async () => {
        const { scene, visit } = await reopen(id, species)
        const find = (name: string) => {
          const joint = scene.getObjectByName(name)
          assert.ok(joint)
          return joint
        }
        const feet = ['Foot_L', 'Foot_R'].map(find),
          wings = ['Wing_L', 'Wing_R'].map(find)
        scene.updateMatrixWorld(true)
        const planted = feet.map((foot) => foot.matrixWorld.clone())
        function grounded() {
          for (const [i, foot] of feet.entries()) {
            // The voxel owl's lowest talon block belongs to the lower leg mesh.
            assert.ok(Math.abs(bounds(foot.parent).min.y) < epsilon, 'sole touches plane')
            assert.ok(
              foot.matrixWorld.elements.every((v, j) => Math.abs(v - planted[i].elements[j]) < epsilon),
              'foot remains planted',
            )
          }
        }
        let foldedSpan = 0,
          glideSpan = Infinity
        visit('idle', () => {
          grounded()
          const box = bounds(scene)
          assert.ok(box.min.y >= -epsilon)
          foldedSpan = Math.max(foldedSpan, box.max.x - box.min.x)
        })
        visit('rest', grounded)
        visit('walk', () => {
          // Include voxel talons that belong to the shin rather than the foot.
          const y = bounds(scene).min.y
          assert.ok(y >= -0.0001 && y < 0.011, 'walking surface clearance ' + y)
        })
        visit('land', (u) => {
          const y = bounds(scene).min.y
          if (u === 0) assert.ok(y > 0.1, 'starts airborne')
          assert.ok(y >= -epsilon, 'no ground penetration')
          if (u >= 0.8) grounded()
        })
        visit('glide', () => {
          glideSpan = Math.min(glideSpan, bounds(wings[0]).max.x - bounds(wings[1]).min.x)
          assert.ok(bounds(scene).min.y > 0)
        })
        // The owl has a broad torso relative to its wingspan.
        assert.ok(glideSpan > foldedSpan * (species === 'owl' ? 1.8 : 2.5), 'wings unfold in glide')
        const tips = wings.map(tipOf),
          ranges = wings.map(() => [Infinity, -Infinity])
        visit('fly', () => {
          assert.ok(bounds(scene).min.y > 0)
          for (const [i, wing] of wings.entries()) {
            const y = tips[i].clone().applyMatrix4(wing.matrixWorld).y - wing.matrixWorld.elements[13]
            ranges[i][0] = Math.min(ranges[i][0], y)
            ranges[i][1] = Math.max(ranges[i][1], y)
          }
        })
        for (const [low, high] of ranges) assert.ok(high - low > glideSpan * 0.35, 'wingtip travel')
        if (swimmers.includes(species))
          visit('swim', () => {
            for (const foot of feet) assert.ok(bounds(foot).max.y < 0, 'feet below water')
            assert.ok(bounds(find('Head')).min.y > 0, 'head stays dry')
            const torso = bounds(find('Body').children.find((n) => n instanceof Mesh))
            assert.ok(torso.min.y < 0 && torso.max.y > 0, 'waterline intersects torso')
          })
      },
    )
  }

const beats: Record<string, number[]> = { koi: [5, 3], carp: [4, 2], goldfish: [7, 4] }
for (const species of Object.keys(beats))
  for (const prefix of ['', 'voxel-']) {
    const id = 'animal-' + prefix + species
    test(id + ' tail beats and submerged morph vertices', async () => {
      const { scene, visit } = await reopen(id, species)
      const row = catalog.find((row) => row.id === id)
      assert.ok(row)
      const length = row.size[2]
      const mesh = scene.getObjectByName('Swimmer')
      assert.ok(
        mesh instanceof Mesh &&
          mesh.geometry.morphTargetsRelative &&
          mesh.parent &&
          mesh.parent.position.y > 0,
      )
      const weights = mesh.morphTargetInfluences
      assert.ok(weights)
      assert.equal(weights.length, 2)
      let peak = -Infinity
      for (const [i, name] of ['swim', 'idle', 'rest'].entries()) {
        let amplitude = 0,
          turns = 0,
          previous: number | undefined
        visit(name, (u) => {
          // Precise bounds call Mesh.getVertexPosition after applying both morphs.
          peak = Math.max(peak, bounds(mesh).max.y)
          assert.ok(Math.abs(mesh.quaternion.length() - 1) < epsilon)
          assert.equal(mesh.position.z, 0)
          const [a, b] = weights
          if (name === 'rest' && u === 1) assert.ok(Math.hypot(a, b) < epsilon, 'tail settles')
          const angle = Math.atan2(a, b)
          if (previous !== undefined && name !== 'rest') {
            const advance = (angle - previous + 2 * Math.PI) % (2 * Math.PI)
            assert.ok(advance > 0 && advance < 0.5, 'continuous forward tail phase')
            turns += advance / (2 * Math.PI)
          }
          previous = angle
          amplitude = Math.max(amplitude, Math.hypot(a, b))
        })
        if (name !== 'rest') assert.ok(Math.abs(turns - beats[species][i]) < epsilon, name + ' beat count')
        if (name === 'swim') assert.ok(amplitude > 0.8 && amplitude <= 1, 'swim power')
        if (name === 'idle') assert.ok(amplitude > 0.2 && amplitude < 0.4, 'idle power')
      }
      assert.ok(peak < -0.01 * length && peak > -0.15 * length, 'submerged peak ' + peak)
    })
  }
