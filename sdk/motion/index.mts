// SPDX-License-Identifier: MIT
import type {
  GLBDocument,
  SceneNames,
  MotionProfile,
  Rig,
  Pivot,
  MotionData,
  Motion,
  Clip,
} from './types.mjs'
export type {
  Path,
  Transform,
  Track,
  NamedTrack,
  BakedTrack,
  Clip,
  MotionProfile,
  Pivot,
  Rig,
  MotionData,
  SampleOptions,
  Channel,
  Sampler,
  Motion,
  MotionListItem,
} from './types.mjs'
import { createRig } from './quadrupeds/index.mjs'
import { mammals } from './quadrupeds.mjs'
import { Euler, Quaternion } from 'three'
import { nodeTRS, readDocument, writeAnimations } from './glb.mjs'
import { check, controls, createSampler, motionVersion } from './pose.mjs'
import { profileFor } from './registry.mjs'

export { controls, createSampler, motionVersion }
export { listMotions } from './registry.mjs'

// Only consider the active scene. A detached node must never make a rig ready.
function sceneNodes(doc: GLBDocument): SceneNames {
  const roots = doc.scenes?.[doc.scene ?? 0]?.nodes
  check(
    roots?.length === 1 && Array.isArray(doc.nodes) && doc.nodes.length <= 4096,
    'expected one animal root',
  )
  const pending = roots.slice(),
    seen = new Set<number>(),
    names: SceneNames = new Map()
  while (pending.length) {
    const i = pending.pop()
    check(i !== undefined && Number.isInteger(i) && doc.nodes[i] && !seen.has(i), 'invalid scene hierarchy')
    seen.add(i)
    const { name, children } = doc.nodes[i]
    if (name) names.set(name, names.has(name) ? null : i)
    if (children) {
      check(
        Array.isArray(children) && pending.length + children.length <= doc.nodes.length,
        'invalid children',
      )
      pending.push(...children)
    }
  }
  names.set('$root', roots[0])
  return names
}

function resolve(doc: GLBDocument, names: SceneNames, profile: MotionProfile): Rig {
  const missing = new Set<string>(),
    pivots = new Map<number, Pivot>()
  check(
    profile?.version === motionVersion &&
      typeof profile.species === 'string' &&
      /^[a-z][a-z0-9-]{0,63}$/.test(profile.species),
    'invalid version or species',
  )
  check(
    Array.isArray(profile.clips) && profile.clips.length > 0 && profile.clips.length <= 32,
    'invalid clips',
  )
  for (const { tracks } of profile.clips) {
    check(Array.isArray(tracks) && tracks.length > 0 && tracks.length <= 256, 'invalid track count')
    for (const { pivot, path } of tracks) {
      check(typeof pivot === 'string' && pivot.length > 0 && pivot.length <= 256, 'invalid pivot')
      const node = names.get(pivot)
      if (node == null) {
        missing.add(node === null ? pivot + ' (ambiguous)' : pivot)
        continue
      }
      const target = doc.nodes[node]
      let pivotInfo = pivots.get(node)
      if (!pivotInfo) {
        pivotInfo = { node, name: target.name || '$root', rest: nodeTRS(target) }
        pivots.set(node, pivotInfo)
      }
      if (path === 'weights') {
        const mesh = target.mesh == null ? undefined : doc.meshes?.[target.mesh]
        const count = mesh?.primitives?.[0]?.targets?.length
        if (!mesh || !count || count > 64 || !mesh.primitives.every((p) => p.targets?.length === count)) {
          missing.add(pivot + ' (morph targets)')
          continue
        }
        const weights = target.weights ?? mesh.weights ?? Array<number>(count).fill(0)
        check(weights.length === count, 'invalid morph weights')
        pivotInfo.rest.weights = weights
      }
    }
  }
  return { ready: !missing.size, missing: [...missing], pivots: [...pivots.values()] }
}

/** Check exact, case-sensitive names against a single GLB without baking animation. */
export function resolveRig(bytes: Uint8Array, profile: MotionProfile) {
  const doc = readDocument(bytes)
  return resolve(doc, sceneNodes(doc), profile)
}

// A named profile describes changes from a bind pose. The public document and
// GLB both contain absolute local transforms so no consumer has to re-bind.
function bake(profile: MotionProfile, rig: Rig, names: SceneNames): Clip[] {
  const bind = new Map(rig.pivots.map((p) => [p.node, p.rest]))
  let budget = 4_000_000
  return profile.clips.map(({ id, duration, loop, tracks, distance, angle }) => ({
    id,
    duration,
    loop,
    ...(Number.isFinite(distance) && Number.isFinite(angle) ? { distance, angle } : {}),
    tracks: tracks.map(({ pivot, path, times, values, format }) => {
      const node = names.get(pivot)
      check(node != null, 'unknown pivot')
      const base = bind.get(node)?.[path]
      check(base && ['translation', 'rotation', 'scale', 'weights'].includes(path), 'invalid target path')
      const xyzw = path === 'rotation' && format === 'xyzw'
      const width = path === 'rotation' && !xyzw ? 3 : base.length
      check(
        Array.isArray(times) &&
          times.length >= 2 &&
          times.length <= 4096 &&
          Array.isArray(values) &&
          values.length === width * times.length,
        'invalid track values',
      )
      budget -= times.length * (base.length + 1)
      check(budget >= 0, 'keyframe budget exceeded')
      for (const v of values) check(Number.isFinite(v) && Math.abs(v) <= 1e6, 'invalid track value')
      const result: number[] = []
      if (path === 'rotation') {
        const rotation = new Quaternion(),
          delta = new Quaternion(),
          xyz = new Euler()
        for (let i = 0; i < values.length; i += width) {
          if (xyzw) {
            delta.fromArray(values, i)
            check(Math.abs(delta.lengthSq() - 1) < 1e-5, 'invalid quaternion')
          } else delta.setFromEuler(xyz.set(values[i], values[i + 1], values[i + 2]))
          rotation.fromArray(base).multiply(delta).normalize().toArray(result, result.length)
        }
      } else {
        for (const [i, v] of values.entries()) {
          const rest = base[i % width]
          result.push(path === 'translation' ? rest + v : path === 'scale' ? rest * v : v)
        }
      }
      return { node, path, times: times.slice(), values: result }
    }),
  }))
}

function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
  return value
}

function bind(
  bytes: Uint8Array,
  doc: GLBDocument,
  names: SceneNames,
  species: string,
  profile: MotionProfile | { missing: string[] } | undefined,
  articulated = false,
): Motion {
  const available = profile && !('missing' in profile) ? profile : undefined
  const rig: Rig = available
    ? resolve(doc, names, available)
    : { ready: false, missing: profile && 'missing' in profile ? profile.missing : ['profile'], pivots: [] }
  rig.articulated = articulated
  const clips = rig.ready && available ? bake(available, rig, names) : []
  const data = freeze<MotionData>({ version: motionVersion, species, rig, clips })
  const unavailable = () => {
    throw new Error('Motion unavailable: ' + rig.missing.join(', '))
  }
  const sample = rig.ready ? createSampler(data) : unavailable
  const source = rig.ready ? Uint8Array.from(bytes) : null
  return { data, rig, clips, sample, exportGLB: source ? () => writeAnimations(source, clips) : unavailable }
}

/** Bind a custom data-only profile using the same rules as the registry. */
export function bindMotion(bytes: Uint8Array, profile: MotionProfile) {
  const doc = readDocument(bytes)
  check(profile, 'missing profile')
  return bind(bytes, doc, sceneNodes(doc), profile.species, profile)
}

/** Create an independent motion instance. The original GLB is never mutated. */
export function createMotion(
  bytes: Uint8Array,
  species: string,
  { articulate = false }: { articulate?: boolean } = {},
) {
  check(typeof species === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(species), 'invalid species id')
  check(typeof articulate === 'boolean', 'invalid articulation option')
  let doc = readDocument(bytes),
    prepared
  if (articulate) {
    check(mammals.includes(species) && !doc.extras?.recipe?.lod, 'unsupported articulated rig')
    prepared = createRig(bytes, { species })
    bytes = prepared.source
    doc = prepared.json
  }
  const names = sceneNodes(doc)
  return bind(bytes, doc, names, species, profileFor(species, doc, names, bytes, prepared), articulate)
}
