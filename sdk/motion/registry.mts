// SPDX-License-Identifier: MIT
import type {
  GLBDocument,
  SceneNames,
  AuthoredClip,
  Clip,
  NamedTrack,
  ClipContext,
  MotionListItem,
  MotionProfile,
  Path,
} from './types.mjs'
import type { PreparedSolver } from './quadrupeds/types.mjs'
import { check } from './pose.mjs'
type Builder = (context: ClipContext) => AuthoredClip[]
function isPath(path: string): path is Path {
  return ['rotation', 'translation', 'scale', 'weights'].includes(path)
}
import { actions } from './quadrupeds/index.mjs'
import { mammals, rigidSolver, mammalClips } from './quadrupeds.mjs'
import { nodeTRS } from './glb.mjs'
import { birdClips } from './birds.mjs'
import { fishClips } from './fish.mjs'
import { pondClips } from './pond.mjs'
import { retarget } from './retarget.mjs'
import { motionVersion } from './pose.mjs'

// Dimensions in metres from the original modeling recipes. The owl uses
// standing height, insects use wingspan and other wetland profiles use length.
const profiles = new Map<string, { species: string; length: number; build: Builder }>()
function register(build: Builder, dimensions: Record<string, number>) {
  for (const [species, length] of Object.entries(dimensions)) {
    if (profiles.has(species)) throw Error('Duplicate motion profile ' + species)
    profiles.set(species, { species, length, build })
  }
}
register(birdClips, {
  duck: 0.58,
  goose: 0.96,
  swan: 1.3,
  seagull: 0.52,
  pigeon: 0.33,
  sparrow: 0.15,
  crow: 0.47,
  owl: 0.43,
  chicken: 0.51,
})
register(fishClips, { koi: 0.59, carp: 0.52, goldfish: 0.295 })
register(pondClips, { frog: 0.095, turtle: 0.31, dragonfly: 0.094, butterfly: 0.1 })

export function listMotions(): MotionListItem[] {
  const bySize: MotionListItem[] = mammals.map((species) => ({
    species,
    clips: actions.map((id) => ({ id, loop: true })),
  }))
  return bySize.concat(
    [...profiles.values()].map(({ species, length, build }) => {
      const clips = build({ species, length, body: [0, 0, 0] }).map(({ name, duration, loop }) => ({
        id: name,
        duration,
        loop,
      }))
      return { species, clips }
    }),
  )
}

// Convert trusted authoring functions to portable named tracks. Neither
// callbacks nor source code appear in the player document or the GLB.
function sampleClip({
  name,
  duration,
  loop,
  sample,
  events = [],
  distance,
  angle,
}: AuthoredClip): Clip<NamedTrack> {
  const count = Math.max(24, Math.ceil(60 * duration))
  const regular = Array.from({ length: count + 1 }, (_, i) => (i * duration) / count)
  const times = [...new Set([...regular, ...events].map(Math.fround))].sort((a, b) => a - b)
  times[times.length - 1] = duration
  const first = sample(0),
    tracks: NamedTrack[] = []
  for (const [pivot, channels] of Object.entries(first)) {
    for (const path of Object.keys(channels)) {
      check(isPath(path), 'invalid authored path')
      tracks.push({ pivot, path, times, values: [], ...(path === 'rotation' ? { format: 'xyzw' } : {}) })
    }
  }
  for (let i = 0; i < times.length; ++i) {
    const pose = i === 0 || (loop && i === times.length - 1) ? first : sample(times[i] / duration)
    for (const { pivot, path, values } of tracks) {
      const frame = pose[pivot][path]
      check(frame, 'missing authored channel')
      values.push(...frame)
    }
  }
  // Drop bind-only channels without changing the pose for any player.
  const active = tracks.filter(({ path, values }) =>
    values.some((v, i) => v !== ((path === 'rotation' && i % 4 === 3) || path === 'scale' ? 1 : 0)),
  )
  return { id: name, duration, loop, tracks: active, ...(distance != null ? { distance, angle } : {}) }
}

export function profileFor(
  species: string,
  doc: GLBDocument,
  names: SceneNames,
  bytes: Uint8Array,
  prepared?: PreparedSolver,
): MotionProfile | { missing: string[] } | undefined {
  const profile = profiles.get(species)
  const recipe = doc.extras?.recipe
  const rootIndex = names.get('$root')
  check(rootIndex != null, 'missing root')
  const root = doc.nodes[rootIndex].name
  const id = recipe?.species ?? root?.toLowerCase().replace(/^(voxel-)?animal-(voxel-)?/, '')
  if (id && id !== species) return
  if (mammals.includes(species)) {
    const solver = prepared ?? rigidSolver(bytes, doc, names, species)
    if ('missing' in solver) return { missing: solver.missing }
    return { version: motionVersion, species, clips: mammalClips(solver).map(sampleClip) }
  }
  if (!profile) return
  const length = profile.length * (recipe?.size ?? 1)
  const index = names.get('Body')
  const body = index != null ? nodeTRS(doc.nodes[index]).translation : [0, length * 0.28, 0]
  const painted = recipe?.species === species && !recipe.lod
  const clips = profile.build({ species, length, body, painted }).map(sampleClip)
  return retarget({ version: motionVersion, species, clips }, doc, names)
}
