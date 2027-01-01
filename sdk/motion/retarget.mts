// SPDX-License-Identifier: MIT
import type { GLBDocument, SceneNames, NamedTrack, Clip, MotionProfile } from './types.mjs'
import { check } from './pose.mjs'
type Aliases = Record<string, string | null>
type Projection = (...args: number[]) => number[]
import { Quaternion, Vector3 } from 'three'
import { nodeTRS } from './glb.mjs'

const drake = {
  Body: '$root',
  Neck: null,
  Head: null,
  Wing_R: 'Wing right',
  Wing_L: 'Wing left',
  Leg_R: 'Leg right',
  Leg_L: 'Leg left',
  Foot_R: 'Foot right',
  Foot_L: 'Foot left',
}
const feathered = {
  Body: '$root',
  Neck: null,
  Wing_R: 'WingR',
  Wing_L: 'WingL',
  Leg_R: 'LegR',
  Leg_L: 'LegL',
  Foot_R: null,
  Foot_L: null,
}
const pond = {
  Body: '$root',
  Leg_Front_R: 'ForeR',
  Leg_Front_L: 'ForeL',
  Leg_Hind_R: 'HindR',
  Leg_Hind_L: 'HindL',
  Foot_Front_R: null,
  Foot_Front_L: null,
  Foot_Hind_R: null,
  Foot_Hind_L: null,
}

function remap(values: number[], width: number, project: Projection) {
  const result = []
  for (let i = 0; i < values.length; i += width) result.push(...project(...values.slice(i, i + width)))
  return result
}

// In a rigid fish, translate the two orthogonal swim phases to the fin bases.
// The trunk is continuous, so the caudal joint supplies the strongest beat.
function fins(track: NamedTrack, detail: boolean) {
  const rotation = (pivot: string, project: Projection): NamedTrack => ({
    pivot,
    path: 'rotation',
    times: track.times,
    values: remap(track.values, 2, project),
  })
  return [
    rotation(detail ? 'Caudal' : 'Tail', (a, b) => [0, 0.36 * a + 0.08 * b, 0]),
    rotation(detail ? 'Pectoral.L' : 'FinL', (a, b) => [0.075 * b, 0, 0.16 * a]),
    rotation(detail ? 'Pectoral.R' : 'FinR', (a, b) => [0.075 * b, 0, -0.16 * a]),
  ]
}

// The drake's webbed feet are siblings of their shins, unlike the wetland
// duck. Reproduce inherited translation without changing the node graph.
function followLeg(doc: GLBDocument, names: SceneNames, leg: NamedTrack, lift?: NamedTrack): NamedTrack {
  const foot = leg.pivot.replace('Leg ', 'Foot ')
  const position = (name: string) => {
    const i = names.get(name)
    check(i != null, 'missing leg joint')
    return new Vector3().fromArray(nodeTRS(doc.nodes[i]).translation)
  }
  const offset = position(foot).sub(position(leg.pivot))
  const values = remap(leg.values, 4, (...q) =>
    offset
      .clone()
      .applyQuaternion(new Quaternion(...q))
      .sub(offset)
      .toArray(),
  )
  if (lift) for (let i = 0; i < values.length; ++i) values[i] += lift.values[i]
  return { pivot: foot, path: 'translation', times: leg.times, values }
}

// The chicken and painted birds have a single rigid mesh from hip to toes.
// Under X rotation, the lowest toe changes from the back to the front of
// the foot. Offset the hip so the lower edge follows the authored lift.
function keepSoleLevel(
  doc: GLBDocument,
  node: number | null | undefined,
  rotation: NamedTrack | undefined,
  lift: NamedTrack,
  ankle: number | null | undefined,
) {
  function bounds(index: number | null | undefined) {
    if (index == null) return
    const joint = doc.nodes[index]
    const child = joint?.children?.[0]
    const meshIndex = joint?.mesh ?? (child != null ? doc.nodes[child]?.mesh : undefined)
    const mesh = meshIndex == null ? undefined : doc.meshes?.[meshIndex]
    const position = mesh?.primitives?.[0]?.attributes?.POSITION
    return position == null ? undefined : doc.accessors?.[position]
  }
  const position = bounds(node)
  if (!rotation || !position?.min || !position.max) return lift
  const { min, max } = position
  // The owl has an offset ankle. Its level foot or the lowest block of
  // the rotating shin can be the point of contact depending on the style.
  const foot = ankle == null ? null : bounds(ankle)
  const offset =
    ankle != null && foot?.min ? { translation: nodeTRS(doc.nodes[ankle]).translation, min: foot.min } : null
  const sole = offset ? Math.min(min[1], offset.translation[1] + offset.min[1]) : min[1]
  const values = lift.values.slice()
  for (let i = 0; i < lift.times.length; ++i) {
    const x = rotation.values[4 * i],
      w = rotation.values[4 * i + 3]
    const sin = 2 * x * w,
      cos = 1 - 2 * x * x,
      toe = sin > 0 ? max[2] : min[2]
    const shin = cos * min[1] - sin * toe
    const bottom = offset
      ? Math.min(shin, cos * offset.translation[1] - sin * offset.translation[2] + offset.min[1])
      : shin
    values[3 * i + 1] += sole - bottom
  }
  return { ...lift, values }
}

export function retarget(profile: MotionProfile, doc: GLBDocument, names: SceneNames): MotionProfile {
  const recipe = doc.extras?.recipe
  const owl = profile.species === 'owl'
  if (!owl && profile.species !== 'chicken' && recipe?.species !== profile.species) return profile
  const detail = ['hero', 'compact'].includes(recipe?.lod ?? '')
  const aliases: Record<string, Aliases> = detail
    ? { duck: drake }
    : { chicken: feathered, duck: feathered, pigeon: feathered, frog: pond, turtle: pond }
  const alias = aliases[profile.species]
  const rigidFish = !names.has('Swimmer') && (names.has('Caudal') || names.has('FinR'))
  if (!alias && !rigidFish && !owl) return profile
  function adapt(clip: Clip<NamedTrack>) {
    const tracks: NamedTrack[] = []
    for (const track of clip.tracks) {
      const { pivot, path } = track
      if (rigidFish && path === 'weights') {
        tracks.push(...fins(track, detail))
        continue
      }
      const target =
        rigidFish && pivot === 'Swimmer'
          ? '$root'
          : alias && Object.hasOwn(alias, pivot)
            ? alias[pivot]
            : pivot
      if (target === null) continue
      if (
        target === '$root' &&
        pivot !== '$root' &&
        clip.tracks.some((t) => t.pivot === '$root' && t.path === path)
      )
        continue
      const next = { ...track, pivot: target }
      if (
        (alias === feathered || owl) &&
        clip.id === 'walk' &&
        path === 'translation' &&
        pivot.startsWith('Leg_')
      ) {
        const rotation = clip.tracks.find((t) => t.pivot === pivot && t.path === 'rotation')
        const ankle = owl ? names.get(pivot.replace('Leg_', 'Foot_')) : null
        tracks.push(keepSoleLevel(doc, names.get(target), rotation, next, ankle))
        continue
      }
      if (alias === drake && path === 'rotation' && target.startsWith('Foot ')) {
        const leg = clip.tracks.find((t) => t.pivot === pivot.replace('Foot', 'Leg') && t.path === 'rotation')
        if (leg) {
          const q = new Quaternion(),
            delta = new Quaternion()
          next.values = []
          for (let i = 0; i < track.values.length; i += 4)
            q.fromArray(leg.values, i).multiply(delta.fromArray(track.values, i)).toArray(next.values, i)
        }
      }
      if (
        alias === drake &&
        path === 'rotation' &&
        target.startsWith('Leg ') &&
        names.has(target) &&
        names.has(target.replace('Leg ', 'Foot '))
      ) {
        const lift = clip.tracks.find((t) => t.pivot === pivot && t.path === 'translation')
        tracks.push(followLeg(doc, names, next, lift))
      }
      tracks.push(next)
    }
    return { ...clip, tracks }
  }
  return { ...profile, clips: profile.clips.map(adapt) }
}
