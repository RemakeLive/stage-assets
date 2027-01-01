// SPDX-License-Identifier: MIT
import type { AuthoredClip, ClipContext, Pose } from './types.mjs'
import type { EulerOrder } from 'three'
// CC0 motion. +Y is up, +Z forward. The catalog's Wing_L is on +X.
import { Quaternion, Euler } from 'three'
const pi = Math.PI,
  tau = 2 * pi
const q = (x = 0, y = 0, z = 0, order: EulerOrder = 'XYZ') =>
  new Quaternion().setFromEuler(new Euler(x, y, z, order)).toArray()
const r = (...v: Parameters<typeof q>) => ({ rotation: q(...v) })
const smooth = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const sides = [
  ['L', 1],
  ['R', -1],
] as const
const wingRate: Record<string, number> = {
  seagull: 3,
  pigeon: 5,
  duck: 4,
  goose: 3,
  swan: 2,
  sparrow: 8,
  crow: 4,
  owl: 3,
  chicken: 5,
}

export function birdClips({ species, length: L, body }: ClipContext): AuthoredClip[] {
  const [, y] = body,
    rate = wingRate[species]
  const root = (dy: number, dz: number, ...e: Parameters<typeof q>) => ({
    translation: [0, dy * L, dz * L],
    rotation: q(...e),
  })
  // The bind geometry has folded wings pointing backwards. First roll the
  // chord into the flight plane, then sweep outward, then raise the span.
  function wing(side: number, spread: number, elevation: number, sweep: number, twist: number) {
    const roll = side * spread * (1.45 + twist)
    const a = q(0, -side * spread * sweep, side * spread * elevation, 'ZYX')
    return {
      rotation: new Quaternion(...a)
        .multiply(new Quaternion(...q(0, 0, roll)))
        .normalize()
        .toArray(),
    }
  }
  function idle(u: number) {
    const p = tau * u,
      breath = Math.sin(2 * p),
      look = Math.sin(p)
    const pose: Pose = {
      Body: root(0, 0),
      Tail: r(0.044 * Math.sin(2 * p - 0.5) - 0.044 * Math.sin(-0.5)),
      Neck: r(0.028 * breath, 0.06 * look),
      Head: r(-0.022 * breath + 0.058 * Math.sin(3 * p), 0.29 * look, 0.05 * Math.sin(2 * p)),
    }
    for (const [label, s] of sides) {
      pose['Wing_' + label] = r(0.018 * breath, -s * 0.021 * (1 - Math.cos(2 * p)))
      pose['Leg_' + label] = r()
      pose['Foot_' + label] = r()
    }
    return pose
  }
  function air(u: number, flap: boolean) {
    const p = tau * u,
      a = p * 2 * rate
    // The body follows the downstroke and moves much less than the wingtip.
    const bob = 0.012 * Math.sin(p) + (flap ? 0.023 * Math.cos(a) : 0)
    const pitch = -0.012 * Math.sin(2 * p) + (flap ? 0.033 * Math.cos(a - 0.35) : 0)
    const roll = 0.064 * Math.sin(p)
    const pose: Pose = {
      Body: root(0.72 + bob, 0, pitch, 0.025 * Math.sin(p), roll),
      Tail: r(0.07 * Math.sin(2 * p) - pitch, 0.035 * Math.sin(p)),
      Neck: r(0.24 - pitch * 0.6, 0, -roll * 0.55),
      Head: r(-0.24 - pitch * 0.4, 0.035 * Math.sin(p), -roll * 0.4),
    }
    for (const [label, s] of sides) {
      const height = flap
        ? 0.12 + 0.76 * Math.sin(a) + 0.095 * Math.sin(2 * a - 0.2)
        : 0.135 + 0.035 * Math.sin(p)
      const sweep = flap ? 1.31 + 0.119 * Math.cos(a) : 1.38
      pose['Wing_' + label] = wing(s, 1, height, sweep, flap ? 0.22 * Math.cos(a - 0.2) : 0.012 * Math.sin(p))
      pose['Leg_' + label] = r(1.37, 0, s * 0.05)
      pose['Foot_' + label] = r(1.11)
    }
    return pose
  }
  function land(u: number) {
    if (u >= 1) return idle(0)
    const touchdown = 0.8,
      t = Math.min(1, u / touchdown)
    const flare = Math.sin(pi * smooth(0.05, 0.755, u)) ** 2
    const tuck = 1 - smooth(0.15, 0.65, u),
      extend = 1 - smooth(0.57, 0.8, u)
    const spread = 1 - smooth(0.68, 0.99, u)
    // Ground plane is Y=0. Feet reach neutral before contact. All forward
    // travel, pitch, and vertical motion stop by touchdown.
    const pose: Pose = {
      Body: root(0.72 * (1 - smooth(0, 1, t)), -1.38 * (1 - t) ** 2, -0.245 * flare),
      Tail: r(0.23 * flare),
      Neck: r(0.24 * tuck + 0.16 * flare),
      Head: r(-0.24 * tuck + 0.085 * flare),
    }
    for (const [label, s] of sides) {
      const height =
        0.135 + 0.77 * flare * Math.sin(tau * 2 * u * rate) + 0.72 * Math.sin(pi * smooth(0.55, 0.98, u))
      pose['Wing_' + label] = wing(
        s,
        spread,
        height,
        1.38 + 0.1 * flare,
        0.17 * flare * Math.cos(tau * 2 * u * rate),
      )
      pose['Leg_' + label] = r(1.37 * tuck, 0, s * 0.05 * tuck)
      pose['Foot_' + label] = r(1.11 * tuck + 0.085 * (extend - tuck))
    }
    return pose
  }
  function paddle(u: number) {
    const p = tau * u,
      a = 3 * p,
      roll = 0.049 * Math.sin(a - 0.35)
    // Body pivot stays above water, hip pivots below it. Recovery toes
    // point down to reduce their projected area on the return stroke.
    const pose: Pose = {
      Body: root(
        0.062 - y / L + 0.008 * Math.sin(2 * a) + 0.007 * Math.sin(p),
        0.009 * Math.cos(2 * a),
        0.028 * Math.sin(2 * a - 0.4),
        0.048 * Math.cos(a),
        roll,
      ),
      Tail: r(0.055 * Math.sin(2 * a), 0.06 * Math.sin(a)),
      Neck: r(0.075 * Math.cos(2 * a), 0.09 * Math.sin(p), -0.55 * roll),
      Head: r(-0.048 * Math.cos(2 * a), 0.17 * Math.sin(p + 0.27), -0.4 * roll),
    }
    for (const [label, s] of sides) {
      const stroke = s * Math.sin(a),
        recovery = (1 - s * Math.cos(a)) / 2
      pose['Leg_' + label] = r(0.39 + 0.58 * stroke, 0, s * (0.13 + 0.08 * stroke))
      pose['Foot_' + label] = r(-0.31 * stroke + 0.85 * recovery, s * 0.2 * recovery)
      pose['Wing_' + label] = r(0.024 * Math.sin(2 * a), -s * 0.035)
    }
    return pose
  }
  function settle(u: number) {
    const t = smooth(0, 0.91, u)
    const pose = idle(0)
    pose.Neck = r(0.31 * t, -0.18 * t)
    pose.Head = r(0.33 * t, 0.18 * t, -0.13 * t)
    pose.Tail = r(0.14 * t)
    for (const [side, s] of sides) pose['Wing_' + side] = r(0.06 * t, -s * 0.055 * t)
    return pose
  }
  function step(u: number) {
    const p = tau * u,
      bob = (1 - Math.cos(2 * p)) * 0.5
    const pose = idle(0)
    pose.Head = r(0.075 * Math.sin(2 * p), 0.045 * Math.sin(p))
    pose.Neck = r(0.12 * Math.sin(2 * p - 0.5))
    pose.Tail = r(0.05 * bob, 0.08 * Math.sin(p))
    for (const [side, s] of sides) {
      const angle = s * 0.31 * Math.cos(p),
        lift = Math.max(0, s * Math.sin(p)) ** 2
      pose['Leg_' + side] = { ...r(angle), translation: [0, 0.039 * L * lift, 0] }
      pose['Foot_' + side] = r(-angle - 0.08 * lift)
      pose['Wing_' + side] = r(0.045 * s * Math.sin(p), -s * 0.042 * bob)
    }
    return pose
  }
  const clips: AuthoredClip[] = [
    { name: 'idle', duration: 4, loop: true, sample: idle },
    { name: 'rest', duration: 1.6, loop: false, sample: settle },
    { name: 'walk', duration: species === 'chicken' ? 0.64 : 0.84, loop: true, sample: step },
  ]
  if (species !== 'chicken')
    clips.push(
      { name: 'glide', duration: 2, loop: true, sample: (u) => air(u, false) },
      { name: 'fly', duration: 2, loop: true, sample: (u) => air(u, true) },
      { name: 'land', duration: 2, loop: false, sample: land },
    )
  if (['duck', 'swan', 'goose', 'seagull'].includes(species))
    clips.push({ name: 'swim', duration: 4, loop: true, sample: paddle })
  return clips
}
