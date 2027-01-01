// SPDX-License-Identifier: MIT
import type {
  Action,
  Stride,
  Leg,
  JointedLeg,
  Place,
  Anatomy,
  Solver,
  PreparedSolver,
  Contact,
  SolverOptions,
} from './types.mjs'
export type {
  Action,
  Stride,
  Leg,
  JointedLeg,
  Solver,
  PreparedSolver,
  Contact,
  SolverOptions,
} from './types.mjs'
import { Vector3, Quaternion, Euler } from 'three'
import { prepare } from './prepare.mjs'

const Y = new Vector3(0, 1, 0)
const tau = Math.PI * 2
const rot = (x: number, y: number, z: number) => new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'))
const yaw = (a: number) => new Quaternion().setFromAxisAngle(Y, a)
const wrap = (u: number) => {
  const p = u - Math.floor(u)
  return p > 1 - 1e-12 || p < 1e-12 ? 0 : p
}

// Offsets from left-hind touchdown, fraction of a stride.
const walk = { HindL: 0, ForeL: 0.19, HindR: 0.5, ForeR: 0.69 }
const trot = { HindL: 0, ForeR: 0, HindR: 0.5, ForeL: 0.5 }
const run = { HindL: 0, HindR: 0.11, ForeL: 0.4, ForeR: 0.52 }
type Gait =
  | {
      offsets: Record<string, number>
      duty: number
      stride: number
      lift: number
      toe: number
      shift: number
    }
  | {
      offsets?: undefined
      duty?: undefined
      stride?: undefined
      lift?: undefined
      toe?: undefined
      shift?: undefined
    }
const gaits: Record<Action, Gait> = {
  walk: { offsets: walk, duty: 0.625, stride: 1.12, lift: 0.105, toe: 0.14, shift: 0.075 },
  trot: { offsets: trot, duty: 0.44, stride: 1.75, lift: 0.155, toe: 0.19, shift: 0.11 },
  run: { offsets: run, duty: 0.27, stride: 2.64, lift: 0.21, toe: 0.24, shift: 0.17 },
  idle: {},
  rest: {},
  turn: { offsets: walk, duty: 0.665, stride: 0, lift: 0.115, toe: 0.105, shift: 0.09 },
}
export const actions = Object.freeze(
  Object.keys(gaits).filter((key): key is Action => Object.hasOwn(gaits, key)),
)

const tempo: Record<string, number> = { cat: 0.8, dog: 0.94, horse: 1.24, deer: 1.08 }
const rates = { walk: 1, trot: 0.69, run: 0.52, idle: 2.75, rest: 3.9, turn: 1.27 }

// Stationary in ground space between touchdown and release. During recovery
// transition between consecutive anchors with zero end-velocity/acceleration.
function step(leg: Leg, gait: Gait, phase: number, clip: Stride) {
  const { duty = 0, offsets } = gait
  const p = offsets ? wrap(phase - offsets[leg.name]) : 0
  const planted = !offsets || p <= duty + 1e-12
  const t = planted ? 0 : (p - duty) / (1 - duty)
  const blend = t * t * t * (10 + t * (-15 + 6 * t))
  const rel = offsets ? duty / 2 - p + blend : 0
  const angle = clip.angle * rel
  const point = leg.origin.clone().setY(0).applyAxisAngle(Y, angle)
  point.z += clip.distance * rel
  const arc = Math.sin(Math.PI * t) ** 2
  point.y = leg.height * (gait.lift ?? 0) * arc
  const toe = (gait.toe ?? 0) * Math.sin(tau * t) * arc
  return { planted, point, angle, toe }
}

// Two-link IK with soft extension. Limit flexion for mismatched segment
// lengths to keep the hock above the ankle on short-legged models.
function solveLeg(leg: JointedLeg, hip: Vector3, ankle: Vector3, angle: number, place: Place) {
  const axis = ankle.clone().sub(hip)
  const d = axis.length()
  axis.normalize()
  const pole = new Vector3(0, 0, leg.bend).applyAxisAngle(Y, angle)
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  const a = leg.proximal.length(),
    b = leg.distal.length()
  const ratio = d / (a + b)
  const soft = 0.5 * (1 + ratio + Math.hypot(1 - ratio, 0.022))
  const spread = Math.max(0, (a * soft) ** 2 - (((a * a - b * b) * soft * soft + d * d) / (2 * d)) ** 2)
  const maxBend = Math.min(a, b) * 0.78
  const bend = maxBend * Math.tanh(Math.sqrt(spread) / maxBend)
  const upper = Math.sqrt((a * soft) ** 2 - bend * bend)
  const lower = Math.sqrt((b * soft) ** 2 - bend * bend)
  const knee = hip
    .clone()
    .addScaledVector(axis, (d * upper) / (upper + lower))
    .addScaledVector(pole, bend)
  function segment(i: number, rest: Vector3, start: Vector3, end: Vector3) {
    const dir = end.clone().sub(start)
    const sy = Math.sqrt(Math.max(0, dir.lengthSq() - rest.x ** 2 - rest.z ** 2)) / Math.abs(rest.y)
    const scale = new Vector3(1, sy, 1)
    const from = rest.clone().multiply(scale).normalize()
    place(i, start, new Quaternion().setFromUnitVectors(from, dir.normalize()), scale.toArray())
  }
  segment(leg.hip, leg.proximal, hip, knee)
  segment(leg.shin, leg.distal, knee, ankle)
}

export function createRig(source: Uint8Array, options?: SolverOptions): PreparedSolver {
  return createSolver(prepare(source), options)
}

export function createSolver<T extends Anatomy>(
  rig: T,
  { species = 'generic', turnAngle = Math.PI / 4 }: SolverOptions = {},
): T & Solver {
  if (!Number.isFinite(turnAngle) || Math.abs(turnAngle) > Math.PI / 2 || turnAngle === 0)
    throw RangeError('Use a nonzero turn angle up to ±π/2 radians')
  if (typeof species !== 'string') throw TypeError('Expected species name')
  const { json, root, base, body, head, tail, neck, legs } = rig
  const height = legs.reduce((sum, leg) => sum + leg.height, 0) / 4
  const length = Math.abs(legs[0].origin.z - legs[2].origin.z)
  const family = species.replace(/^voxel-/, '')
  const seconds = Object.hasOwn(tempo, family)
    ? tempo[family]
    : Math.max(0.72, Math.min(1.35, 0.59 + 0.65 * Math.sqrt(height)))
  const stride = Math.min(1, Math.max(0.75, length / height))
  function clip(action: Action) {
    if (!actions.includes(action)) throw RangeError('Unknown action ' + action)
    const duration = Math.round(1000 * seconds * rates[action]) / 1000
    const distance = (gaits[action].stride ?? 0) * height * stride
    return {
      name: action[0].toUpperCase() + action.slice(1),
      duration,
      distance,
      angle: action === 'turn' ? turnAngle : 0,
    }
  }
  const world = (i: number) => new Vector3().fromArray(json.nodes[i].translation).add(root)
  function sample(action: Action, time: number, { travel = false } = {}) {
    if (!Number.isFinite(time) || Math.abs(time) > 1e9 || typeof travel !== 'boolean')
      throw RangeError('Expected seconds and a boolean travel option')
    const info = clip(action),
      gait = gaits[action]
    const u = time / info.duration,
      phase = wrap(u),
      t = tau * phase
    const distance = travel ? info.distance * u : 0
    const spin = yaw(travel ? info.angle * u : 0)
    const move = (v: Vector3) =>
      v
        .clone()
        .applyQuaternion(spin)
        .add(new Vector3(0, 0, distance))
    const nodes = json.nodes.map((n) => ({
      translation: [...n.translation],
      rotation: [...n.rotation],
      scale: [...n.scale],
    }))
    const contacts: Record<string, Contact> = {}
    function place(i: number, p: Vector3, q: Quaternion, scale = [1, 1, 1]) {
      nodes[i] = {
        translation: move(p).sub(root).toArray(),
        rotation: q.clone().premultiply(spin).toArray(),
        scale,
      }
    }
    const still = !gait.offsets,
      relax = action === 'rest',
      fast = action === 'run',
      diagonal = action === 'trot'
    const lean = info.angle * 0.07
    const bob = still
      ? (relax ? -0.063 : -0.012) + 0.009 * Math.cos(t)
      : fast
        ? -0.017 + 0.051 * Math.cos(t + 0.68)
        : diagonal
          ? -0.009 + 0.039 * Math.cos(2 * t + 0.46)
          : -0.031 + 0.014 * Math.cos(2 * t - 0.7)
    const sway = still ? 0.006 : fast ? 0.016 : diagonal ? 0.021 : 0.047
    const delta = new Vector3(sway * Math.sin(t + 0.25), bob, fast ? 0.027 * Math.cos(t) : 0).multiplyScalar(
      height,
    )
    const pitch = still
      ? (relax ? 0.047 : 0) + 0.009 * Math.sin(t)
      : fast
        ? 0.077 * Math.sin(t + 2.7)
        : 0.02 * Math.sin(2 * t + 0.45)
    const twist = lean + (still ? 0.008 : fast ? 0.016 : 0.039) * Math.sin(t - 1)
    const bodyQ = rot(pitch, twist, -lean + 0.48 * sway * Math.cos(t))
    const follow = (v: Vector3) => v.clone().sub(base).applyQuaternion(bodyQ).add(base).add(delta)
    place(body, follow(world(body)), bodyQ)
    for (const i of rig.followBody ?? []) place(i, follow(world(i)), bodyQ)
    let headPos = follow(world(head))
    const headQ = bodyQ.clone()
    if (neck >= 0) {
      const pivot = follow(world(neck))
      const nod = rot((relax ? 0.22 : 0) + 0.024 * Math.sin(t + 0.6), lean, 0)
      headPos
        .sub(pivot)
        .applyQuaternion(bodyQ.clone().invert())
        .applyQuaternion(nod)
        .applyQuaternion(bodyQ)
        .add(pivot)
      headQ.multiply(nod)
      place(neck, pivot, headQ)
    }
    headQ.multiply(
      rot(
        (relax ? 0.31 : fast ? 0.12 : 0) - pitch * 0.66 + 0.034 * Math.sin((still || fast ? 1 : 2) * t - 0.8),
        (still ? 0.135 : 0.028) * Math.sin(t + 0.9) + lean * 2.1,
        -0.027 * Math.cos(t),
      ),
    )
    place(head, headPos, headQ)
    for (const i of rig.followHead ?? []) {
      const pos = world(i).sub(world(head)).applyQuaternion(headQ).add(headPos)
      place(i, pos, headQ)
    }
    if (tail >= 0) {
      const wag = (family === 'dog' ? 0.34 : family === 'cat' ? 0.23 : 0.115) * (relax ? 0.42 : 1)
      const wagPhase = t * (family === 'dog' && still ? 3 : 1)
      place(
        tail,
        follow(world(tail)),
        bodyQ
          .clone()
          .multiply(rot((fast ? 0.16 : 0) + 0.055 * Math.cos(t - 0.2), wag * Math.sin(wagPhase - 0.62), 0)),
      )
    }
    for (const leg of legs) {
      const { planted, point, angle, toe } = step(leg, gait, phase, info)
      const hip = follow(leg.origin)
      const assist = gait.shift ?? 0
      hip.x += (point.x - hip.x) * assist
      hip.z += (point.z - hip.z) * assist
      // Use a single rigid pivot for the original mesh. The optional
      // prepared rig has separate knee and ankle pivots for the IK solver.
      if (leg.single) {
        leg.single(hip, point, place)
        contacts[leg.name] = { planted, point: move(point).toArray() }
        continue
      }
      const ankle = point.clone()
      ankle.y += leg.sole
      solveLeg(leg, hip, ankle, angle, place)
      place(leg.foot, ankle, rot(toe, angle, 0))
      contacts[leg.name] = { planted, point: move(point).toArray() }
    }
    return { nodes, contacts }
  }
  function events(action: Action) {
    const { duration } = clip(action)
    const { offsets, duty } = gaits[action]
    if (!offsets) return []
    return Object.values(offsets)
      .flatMap((t) => [t, wrap(t + duty)])
      .map((t) => t * duration)
  }
  return { ...rig, clip, sample, events, species }
}
