// SPDX-License-Identifier: MIT
import type { AuthoredClip, Pose, GLBDocument, SceneNames, ParsedGLB } from './types.mjs'
import type { SingleLeg, Solver } from './quadrupeds/types.mjs'
import { check } from './pose.mjs'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { actions, createSolver } from './quadrupeds/index.mjs'
import { readRows } from './quadrupeds/glb.mjs'
import { nodeTRS } from './glb.mjs'

export const mammals = [
  'cat',
  'dog',
  'rabbit',
  'pig',
  'cow',
  'sheep',
  'goat',
  'horse',
  'donkey',
  'deer',
  'fox',
  'wolf',
  'bear',
  'squirrel',
  'raccoon',
  'hedgehog',
  'elephant',
  'giraffe',
  'zebra',
  'lion',
]
const limbNames = {
  ForeL: ['ForeL', 'ForelegLeft', 'Fore left carpus'],
  ForeR: ['ForeR', 'ForelegRight', 'Fore right carpus'],
  HindL: ['HindL', 'HindlegLeft', 'Hind left hock'],
  HindR: ['HindR', 'HindlegRight', 'Hind right hock'],
}
const downward = new Vector3(0, -1, 0)

// With one pivot per leg the foot cannot rotate independently. Aim the leg
// at the phase target, then solve its axial scale against the lowest vertex.
// This leaves the original UVs, mesh topology and node hierarchy intact.
function singleSegment(data: ParsedGLB, hip: number, height: number): SingleLeg['single'] {
  const points: Vector3[] = []
  function gather(i: number, parent: Matrix4) {
    const node = data.json.nodes[i]
    const matrix = parent.clone()
    if (i !== hip) {
      const { translation, rotation, scale } = nodeTRS(node)
      matrix.multiply(
        new Matrix4().compose(
          new Vector3(...translation),
          new Quaternion(...rotation),
          new Vector3(...scale),
        ),
      )
    }
    if (node.mesh != null) {
      for (const part of data.json.meshes[node.mesh].primitives) {
        for (const row of readRows(data, part.attributes.POSITION)) {
          const v = new Vector3(...row).applyMatrix4(matrix)
          if (v.y < -0.25 * height) points.push(v)
        }
      }
    }
    for (const child of node.children ?? []) gather(child, matrix)
  }
  gather(hip, new Matrix4())
  if (!points.length) throw Error('Motion: leg has no lower vertices')
  // A seated squirrel carries its forepaws above the ground.
  const raised = points.every((v) => v.y > -0.65 * height)
  return (origin, target, place) => {
    const axis = target.clone().sub(origin).normalize()
    const q = new Quaternion().setFromUnitVectors(downward, axis)
    if (raised) return place(hip, origin, q)
    const up = new Vector3(0, 1, 0).applyQuaternion(q.clone().invert())
    let sy = Infinity
    for (const v of points) sy = Math.min(sy, (origin.y - target.y + v.x * up.x + v.z * up.z) / (-v.y * up.y))
    if (!(sy > 0 && sy < 3)) throw Error('Motion: invalid limb reach')
    place(hip, origin, q, [1, sy, 1])
  }
}

export function rigidSolver(
  bytes: Uint8Array,
  doc: GLBDocument,
  names: SceneNames,
  species: string,
): Solver | { missing: string[] } {
  const find = (...labels: string[]) => labels.map((name) => names.get(name)).find((i) => i != null) ?? -1
  const nodes = doc.nodes.map((node) => ({ name: node.name, ...nodeTRS(node) }))
  const rootIndex = names.get('$root')
  check(rootIndex != null, 'missing root')
  const root = new Vector3(...nodes[rootIndex].translation)
  const world = (i: number) => new Vector3(...nodes[i].translation).add(root)
  const body = find('Body', 'Thorax, ruff and lumbar arch', 'Withers · chest · barrel · croup')
  const head = find('Head', 'Poll'),
    tail = find('Tail', 'Tail dock'),
    neck = find('Neck')
  const limbs = Object.entries(limbNames).map(([name, aliases]) => ({ name, hip: find(...aliases) }))
  const missing = limbs.filter((l) => l.hip < 0).map((l) => l.name)
  if (body < 0) missing.push('Body')
  if (head < 0) missing.push('Head')
  if (missing.length) return { missing }
  const offset = 28 + new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(12, true)
  const data = { json: doc, binary: bytes.subarray(offset) }
  const legs = limbs.map((leg) => {
    const origin = world(leg.hip)
    const height = origin.y
    return { ...leg, origin, height, single: singleSegment(data, leg.hip, height) }
  })
  const followHead = ['EarLeft', 'EarRight', 'Trunk'].map((n) => find(n)).filter((i) => i >= 0)
  const followBody = [find('Crest')].filter((i) => i >= 0)
  const joints = [body, head, tail, neck, ...followBody, ...followHead, ...legs.map((l) => l.hip)].filter(
    (i) => i >= 0,
  )
  const base = world(body)
  if (base.y < 0.001) base.y = legs[0].height
  return createSolver(
    { json: { nodes }, root, base, body, head, tail, neck, legs, joints, followBody, followHead },
    { species },
  )
}

export function mammalClips(solver: Solver): AuthoredClip[] {
  return actions.map((name) => {
    const { duration, distance, angle } = solver.clip(name)
    return {
      name,
      duration,
      distance,
      angle,
      loop: true,
      events: solver.events(name),
      sample(u) {
        const { nodes } = solver.sample(name, u * duration)
        const pose: Pose = {}
        for (const i of solver.joints) {
          const rest = solver.json.nodes[i],
            { translation, rotation, scale } = nodes[i]
          const change = translation.map((v, j) => v - rest.translation[j])
          check(rest.name, 'missing pivot name')
          pose[rest.name] = { translation: change, rotation, scale }
        }
        return pose
      },
    }
  })
}
