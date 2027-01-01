// SPDX-License-Identifier: MIT
import type { AuthoredClip, ClipContext, Pose } from './types.mjs'
import { Euler, Quaternion, Vector3 } from 'three'

const sides = [
  ['R', -1],
  ['L', 1],
] as const
const tau = Math.PI * 2
const { sin, cos } = Math
const turn = (pitch: number, yaw: number, roll = 0) =>
  new Quaternion().setFromEuler(new Euler(pitch, yaw, roll))
const joint = (...angles: Parameters<typeof turn>) => ({ rotation: turn(...angles).toArray() })
const move = (length: number, x: number, y: number, z: number) => [length * x, length * y, length * z]
const cycle = (name: string, duration: number, sample: AuthoredClip['sample']): AuthoredClip => ({
  name,
  duration,
  loop: true,
  sample: (u) => sample(u === 1 ? 0 : u),
})
function ease(t: number) {
  const v = Math.max(0, Math.min(1, t))
  return v * v * (3 - 2 * v)
}

function pondAnimal(frog: boolean, length: number, body: number[]) {
  const delta = (x: number, y: number, z: number) => move(length, x, y, z)
  // The four leg roots are children of Body. Let the torso settle between
  // the shoulders while the pads stay where the model was placed.
  function planted(y: number) {
    const pose: Pose & { Body: { translation: number[]; rotation?: number[] } } = {
      Body: { translation: delta(0, y, 0) },
    }
    for (const [side] of sides)
      for (const end of ['Front', 'Hind']) pose['Leg_' + end + '_' + side] = { translation: delta(0, -y, 0) }
    return pose
  }
  const idle = cycle('idle', frog ? 2.4 : 4.6, (u) => {
    const t = tau * u
    const pose = planted((frog ? 0.007 : 0.004) * (1 - cos(2 * t)))
    pose.Head = {
      ...joint(-0.05 * sin(2 * t), 0.16 * sin(t), 0.027 * sin(t)),
      translation: delta(0, 0.008 * sin(2 * t), 0.009 * sin(t)),
    }
    if (!frog) pose.Tail = joint(0.03 * sin(t), 0.14 * sin(t - 0.6))
    return pose
  })
  const rest: AuthoredClip = {
    name: 'rest',
    duration: frog ? 0.72 : 1.85,
    loop: false,
    sample: (u) => {
      const lower = ease(u / 0.86),
        tuck = ease((u - 0.15) / 0.85)
      const pose = planted(-(frog ? 0.018 : 0.028) * lower)
      pose.Head = {
        ...joint((frog ? 0.15 : 0.12) * tuck, 0),
        translation: delta(0, -0.021 * tuck, -(frog ? 0.018 : 0.085) * tuck),
      }
      if (!frog) pose.Tail = { ...joint(0.08 * tuck, 0.14 * tuck), translation: delta(0, 0, 0.034 * tuck) }
      return pose
    },
  }

  // The rigid shins have no knee. Rotate at the shoulder and counter-rotate
  // the ankle around the same axes to keep the sole flat during stance.
  const walk = cycle('walk', frog ? 0.86 : 1.68, (u) => {
    const t = tau * u,
      sway = 0.012 * sin(t),
      bob = 0.007 * (1 - cos(2 * t))
    const pose: Pose = {
      Body: { translation: delta(sway, bob, 0) },
      Head: joint(-0.065 * sin(2 * t - 0.45), -0.09 * sin(t), -0.035 * cos(t)),
    }
    if (!frog) pose.Tail = joint(0.04, 0.18 * sin(t - 0.75))
    for (const [side, sign] of sides)
      for (const front of [true, false]) {
        const key = (front ? 'Front_' : 'Hind_') + side
        const phase = (u + (sign < 0 ? 0.5 : 0) + (front ? 0 : frog ? 0.55 : 0.69)) % 1
        const swing = frog ? 0.36 : 0.28
        const lift = phase < swing ? sin((Math.PI * phase) / swing) ** 2 : 0
        const stride = phase < swing ? 2 * ease(phase / swing) - 1 : 1 - (2 * (phase - swing)) / (1 - swing)
        const pitch = -(frog ? (front ? 0.15 : 0) : 0.19) * stride
        const arc = turn(pitch, -sign * (frog ? 0.23 : 0.21) * stride, sign * 0.12 * lift)
        // Ankle offsets as fractions of body length, averaged over both styles.
        const ankle = frog
          ? new Vector3(sign * (front ? 0.073 : 0.177), -0.162, front ? 0.185 : 0.014)
          : new Vector3(sign * 0.05, -0.114, front ? 0.075 : -0.073)
        const offset = ankle.clone().applyQuaternion(arc).sub(ankle)
        // Clear the square lower shins on voxel models without lifting the pads.
        const clearance = (frog ? 0.09 : 0.11) * Math.abs(pitch)
        const rise = lift * (frog ? 0.067 : 0.047)
        pose['Leg_' + key] = {
          rotation: arc.toArray(),
          translation: delta(
            -sway,
            rise - bob - offset.y + clearance + 0.001,
            (frog ? 0.046 : 0.039) * stride - offset.z,
          ),
        }
        pose['Foot_' + key] = {
          rotation: arc.clone().invert().toArray(),
          translation: delta(0, -clearance, 0),
        }
      }
    return pose
  })

  // The scene waterline is y=0. Use the actual bind height of each style.
  const depth = body ? body[1] / length : frog ? 0.23 : 0.16
  const swim = cycle('swim', frog ? 0.91 : 1.55, (u) => {
    const t = tau * u
    // A quick, simultaneous frog kick followed by a longer recovery. The
    // turtle strokes alternating diagonals and rolls with each pull.
    const kick = ease(u / 0.23) - ease((u - 0.38) / 0.62)
    const pose: Pose = {
      Body: {
        ...joint(-0.08 + 0.025 * sin(t), frog ? 0 : 0.073 * sin(t), frog ? 0 : 0.05 * cos(t)),
        translation: delta(
          0,
          (frog ? -0.05 : -0.01) - depth + 0.012 * sin(t),
          frog ? 0.065 * kick : 0.016 * sin(2 * t),
        ),
      },
      Head: joint(-0.135 - 0.05 * sin(t - 0.7), frog ? 0.035 * sin(t) : -0.09 * sin(t)),
    }
    if (!frog) pose.Tail = joint(-0.06, 0.24 * sin(t - 0.9))
    for (const [side, sign] of sides)
      for (const front of [true, false]) {
        const key = (front ? 'Front_' : 'Hind_') + side
        const phase = t + (sign < 0 ? Math.PI : 0) + (front ? 0 : Math.PI)
        if (frog) {
          pose['Leg_' + key] = front
            ? joint(0.3 + 0.18 * kick, sign * (0.45 + 0.24 * kick), sign * 0.13)
            : {
                ...joint(0.17 * kick, sign * 1.12 * kick, sign * (0.04 + 0.12 * kick)),
                translation: delta(0, 0, -0.065 * kick),
              }
          pose['Foot_' + key] = front
            ? joint(-0.23, sign * 0.18)
            : joint(0.25 - 0.64 * kick, sign * 0.67 * kick)
        } else {
          pose['Leg_' + key] = joint(
            0.095 * sin(phase),
            sign * 0.69 * sin(phase),
            sign * (0.32 + 0.12 * cos(phase)),
          )
          pose['Foot_' + key] = joint(0.27 * cos(phase), sign * 0.2 * sin(phase - 0.4), -sign * 0.21)
        }
      }
    return pose
  })
  if (!frog) return [idle, rest, walk, swim]

  // A six-centimetre ballistic hop. Scene travel belongs to the caller.
  const hop: AuthoredClip = {
    name: 'hop',
    duration: 0.56,
    loop: false,
    sample: (u) => {
      const p = Math.max(0, Math.min(1, (u - 0.25) / 0.4))
      const flight = 4 * p * (1 - p)
      const spring =
        u < 0.25 ? sin((Math.PI * u) / 0.25) ** 2 : u > 0.65 ? sin((Math.PI * (u - 0.65)) / 0.35) ** 2 : 0
      const pose = planted(-0.018 * spring)
      pose.Body.translation[1] += length * 0.64 * flight
      pose.Body.rotation = turn((p - 0.52) * flight, 0).toArray()
      pose.Head = joint(-0.13 * flight + 0.1 * spring, 0)
      for (const [side, sign] of sides) {
        Object.assign(pose['Leg_Front_' + side], joint(-0.64 * flight, sign * 0.18 * flight))
        Object.assign(
          pose['Leg_Hind_' + side],
          joint(0.21 * flight, sign * 1.14 * flight, sign * 0.22 * flight),
        )
        pose['Foot_Front_' + side] = joint(0.33 * flight, 0)
        pose['Foot_Hind_' + side] = joint(-0.44 * flight, sign * 0.84 * flight)
      }
      return pose
    },
  }
  return [idle, rest, walk, swim, hop]
}

function insect(dragon: boolean, length: number) {
  // Wing plates already incline in the bind pose. Front and hind panels
  // close together on a butterfly, but beat out of phase on a dragonfly.
  function wings(pose: Pose, angles: (front: boolean) => number[]) {
    for (const front of [true, false]) {
      const [elevation, twist = 0] = angles(front)
      for (const [side, sign] of sides)
        pose['Wing_' + (front ? 'Front_' : 'Hind_') + side] = joint(twist, 0, sign * elevation)
    }
    return pose
  }
  const idle = cycle('idle', dragon ? 2.6 : 3.2, (u) => {
    const t = tau * u
    return wings(
      { Head: joint(0.08 * sin(2 * t), 0.22 * sin(t)), Tail: joint(0.075 * sin(t), 0.08 * sin(t - 0.4)) },
      (front) => [
        dragon ? 0.045 * sin(3 * t + (front ? 0 : 1)) : 0.32 * (1 - cos(2 * t + (front ? 0 : 0.12))),
      ],
    )
  })
  const rest: AuthoredClip = {
    name: 'rest',
    duration: dragon ? 0.75 : 1.16,
    loop: false,
    sample: (u) => {
      const settle = ease(u)
      return wings(
        { Head: joint(0.16 * settle, 0), Tail: joint((dragon ? 0.14 : -0.1) * settle, 0) },
        (front) => [(dragon ? -0.095 : front ? 0.98 : 1.05) * ease((u - (front ? 0 : 0.08)) / 0.92)],
      )
    },
  }
  const fly = cycle('fly', dragon ? 0.075 : 0.18, (u) => {
    const t = tau * u
    const pose: Pose = {
      Body: {
        ...joint((dragon ? -0.025 : -0.12) + 0.037 * sin(t), 0, 0.025 * cos(t)),
        translation: move(length, 0, (dragon ? 0.18 : 0.3) + (dragon ? 0.006 : 0.031) * cos(t - 0.7), 0),
      },
      Head: joint(0.048 - 0.026 * sin(t), 0),
      Tail: joint(-0.13 + (dragon ? 0.035 : 0.14) * sin(t - 0.9), 0.035 * cos(t)),
    }
    for (const [side, sign] of sides)
      for (const part of ['Front', 'Middle', 'Hind'])
        pose['Leg_' + part + '_' + side] = joint(0.62 + 0.04 * sin(t), 0, -sign * 0.16)
    return wings(pose, (front) => {
      const phase = t - (front ? 0 : dragon ? 2.55 : 0.13)
      const elevation = dragon ? -0.09 + 0.41 * cos(phase) : (front ? -0.024 : 0.045) + 0.91 * cos(phase)
      return [elevation, (dragon ? 0.14 : 0.11) * sin(phase)]
    })
  })
  return [idle, rest, fly]
}

export function pondClips({ species, length, body }: ClipContext): AuthoredClip[] {
  if (species === 'frog' || species === 'turtle') return pondAnimal(species === 'frog', length, body)
  if (species === 'dragonfly' || species === 'butterfly') return insect(species === 'dragonfly', length)
  throw new Error('Unknown pond species ' + species)
}
