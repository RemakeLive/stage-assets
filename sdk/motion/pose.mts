// SPDX-License-Identifier: MIT
import type { Path, Channel, Track, MotionData, SampleOptions, Sampler, Pivot } from './types.mjs'
import { Quaternion } from 'three'

export const motionVersion = 1
export const controls = Object.freeze({
  speed: Object.freeze({ min: -8, max: 8, default: 1 }),
  offset: Object.freeze({ min: -86400, max: 86400, default: 0 }),
  strength: Object.freeze({ min: 0, max: 1, default: 1 }),
  loop: Object.freeze({ type: 'boolean', default: 'clip' }),
})

export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error('Motion: ' + message)
}

function range(number: number, min: number, max: number) {
  return Number.isFinite(number) && number >= min && number <= max
}

function validVector(path: Path, values: number[], start: number, size: number) {
  for (let i = start; i < start + size; ++i) {
    if (!range(values[i], -1e6, 1e6)) return false
  }
  return (
    path !== 'rotation' ||
    Math.abs(Math.hypot(values[start], values[start + 1], values[start + 2], values[start + 3]) - 1) < 1e-5
  )
}

// LINEAR in glTF uses shortest-arc spherical interpolation for rotations.
function interpolate(
  path: Path,
  a: number[],
  left: number,
  b: number[],
  right: number,
  size: number,
  fraction: number,
) {
  if (fraction === 0) return a.slice(left, left + size)
  if (fraction === 1) return b.slice(right, right + size)
  const value: number[] = []
  if (path === 'rotation') {
    Quaternion.slerpFlat(value, 0, a, left, b, right, fraction)
  } else {
    for (let i = 0; i < size; ++i) value.push(a[left + i] + fraction * (b[right + i] - a[left + i]))
  }
  return value
}

function at({ times, values, path }: Track, time: number, size: number) {
  let left = 0,
    right = times.length - 1
  while (right - left > 1) {
    const mid = (left + right) >> 1
    if (times[mid] <= time) left = mid
    else right = mid
  }
  const fraction = (time - times[left]) / (times[right] - times[left])
  return interpolate(path, values, left * size, values, right * size, size, fraction)
}

function control(options: SampleOptions, key: Exclude<keyof SampleOptions, 'loop'>) {
  const { min, max, default: initial } = controls[key]
  const number = options[key] === undefined ? initial : options[key]
  check(range(number, min, max), 'invalid ' + key)
  return number
}

// Decimal durations can leave a remainder just short of a full cycle
// (e.g. 8 % 1.6). A one-shot forced to repeat has different endpoints.
export function loopTime(seconds: number, duration: number) {
  const boundary = Math.round(seconds / duration) * duration
  if (Math.abs(seconds - boundary) <= Number.EPSILON * Math.abs(seconds)) return 0
  const remainder = seconds % duration
  return remainder < 0 ? (remainder + duration) % duration : remainder
}

/** Validate and index a versioned JSON motion document once, then seek in
 * either direction without a mixer, frame cache, or access to the GLB. */
export function createSampler(data: MotionData): Sampler {
  check(
    data?.version === motionVersion && data.rig?.ready === true,
    'unsupported motion version or incomplete rig',
  )
  const { rig, clips } = data
  check(Array.isArray(rig.pivots) && range(rig.pivots.length, 1, 256), 'invalid pivots')
  const pivots = new Map<number, Omit<Pivot, 'node'>>(),
    channels = new Map<string, Omit<Channel, 'value'> & { rest: number[] }>(),
    animations = new Map<string, { duration: number; loop: boolean; targets: Map<string, Track> }>()
  for (const { node, name, rest } of rig.pivots) {
    check(
      Number.isSafeInteger(node) &&
        node >= 0 &&
        !pivots.has(node) &&
        typeof name === 'string' &&
        name.length > 0 &&
        name.length <= 256 &&
        rest,
      'invalid pivot',
    )
    pivots.set(node, { name, rest })
  }
  check(Array.isArray(clips) && range(clips.length, 1, 32), 'invalid clips')
  let budget = 4_000_000
  for (const { id, duration, loop, tracks } of clips) {
    check(
      typeof id === 'string' && /^[a-z][a-z0-9-]{0,63}$/.test(id) && !animations.has(id),
      'invalid or duplicate clip id',
    )
    check(range(duration, 0.001, 120) && typeof loop === 'boolean', 'invalid timing')
    check(Array.isArray(tracks) && range(tracks.length, 1, 256), 'invalid track count')
    const targets = new Map<string, Track>()
    for (const { node, path, times, values } of tracks) {
      const pivot = pivots.get(node)
      check(pivot && ['rotation', 'translation', 'scale', 'weights'].includes(path), 'unknown target')
      const key = node + ':' + path
      check(!targets.has(key), 'duplicate target')
      const rest = pivot.rest[path]
      check(Array.isArray(rest) && range(rest.length, 1, 64), 'invalid bind pose')
      const width = path === 'weights' ? rest.length : path === 'rotation' ? 4 : 3
      check(rest.length === width && validVector(path, rest, 0, width), 'invalid bind transform')
      check(
        Array.isArray(times) &&
          range(times.length, 2, 4096) &&
          times[0] === 0 &&
          times.at(-1) === duration &&
          Array.isArray(values) &&
          values.length === width * times.length,
        'invalid key count or endpoints',
      )
      budget -= times.length + values.length
      check(budget >= 0, 'keyframe budget exceeded')
      for (let i = 0; i < times.length; ++i) {
        check(
          Number.isFinite(times[i]) && (!i || Math.fround(times[i]) > Math.fround(times[i - 1])),
          'invalid key times',
        )
        check(validVector(path, values, i * width, width), 'invalid key value')
      }
      if (loop) {
        for (let i = 0; i < width; ++i) check(values[i] === values[values.length - width + i], 'open loop')
      }
      // Own the validation snapshot even if a caller subsequently edits its JSON.
      if (!channels.has(key)) channels.set(key, { node, name: pivot.name, path, rest: rest.slice() })
      targets.set(key, { path, times: times.slice(), values: values.slice() })
    }
    animations.set(id, { duration, loop, targets })
  }

  return function sample(id, seconds, options = {}) {
    const clip = animations.get(id)
    check(clip, 'unknown clip')
    check(range(seconds, -1e9, 1e9), 'invalid time')
    check(
      options &&
        typeof options === 'object' &&
        !Array.isArray(options) &&
        Object.keys(options).every((key) => Object.hasOwn(controls, key)),
      'invalid controls',
    )
    const speed = control(options, 'speed'),
      offset = control(options, 'offset')
    const strength = control(options, 'strength')
    const loop = options.loop === undefined ? clip.loop : options.loop
    check(typeof loop === 'boolean', 'invalid loop')
    const elapsed = seconds * speed + offset
    const time = loop ? loopTime(elapsed, clip.duration) : Math.min(clip.duration, Math.max(0, elapsed))
    const result: Channel[] = []
    // Explicit bind values for inactive channels prevent stale overrides on clip switches.
    for (const [key, { node, name, path, rest }] of channels) {
      const track = clip.targets.get(key)
      const target = track ? at(track, time, rest.length) : rest
      const value =
        strength === 1 && track ? target : interpolate(path, rest, 0, target, 0, rest.length, strength)
      result.push({ node, name, path, value })
    }
    return result
  }
}
