// SPDX-License-Identifier: MIT
import type { AuthoredClip, ClipContext } from './types.mjs'
import { Euler, Quaternion } from 'three'

// Tail beats per four seconds, then local depth as a fraction of body length.
// The parent retains its original ground offset. Painted rigid fish have
// different dorsal heights (16/36, 14/40 and 21/40 of length). Leave room
// for pitch, roll and bob above the fin in both styles.
const profiles: Record<string, { cruise: number; hover: number; depth: number; paintedDepth: number }> = {
  koi: { cruise: 5, hover: 3, depth: 0.34, paintedDepth: 0.49 },
  carp: { cruise: 4, hover: 2, depth: 0.34, paintedDepth: 0.39 },
  goldfish: { cruise: 7, hover: 4, depth: 0.58, paintedDepth: 0.58 },
}

export function fishClips({ species, length, painted = false }: Omit<ClipContext, 'body'>): AuthoredClip[] {
  if (!Object.hasOwn(profiles, species)) throw new Error('Unsupported fish species')
  if (!Number.isFinite(length) || length <= 0) throw new Error('Expected a positive length in metres')
  const { cruise, hover } = profiles[species]
  const depth = painted ? profiles[species].paintedDepth : profiles[species].depth

  function clip(name: string, beats: number, cruising: boolean) {
    return {
      name,
      duration: 4,
      loop: true,
      sample(u: number) {
        // All harmonics use absolute phase. The small speed variation and
        // the slower envelope close with continuous velocity at the seam.
        const t = 2 * Math.PI * (u - Math.floor(u))
        const phase = beats * t + 0.23 * Math.sin(t) + 0.08 * Math.sin(2 * t)
        const power = cruising ? 0.85 + 0.1 * Math.sin(t) : 0.22 + 0.1 * Math.sin(2 * t)
        const bend = power * Math.cos(phase)
        const trim = (cruising ? 0.046 : 0.029) * Math.sin(t)
        const pitch = 0.013 * Math.cos(t - 0.18) + 0.005 * Math.sin(phase)
        const yaw = trim + 0.021 * bend
        const roll = -0.72 * trim + 0.027 * power * Math.sin(phase - 0.46)
        const rotation = new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))
        // Swim's two authored relative displacement fields are in quadrature.
        // Counter the yaw at the nose so the caudal fin does most of the work.
        return {
          Swimmer: {
            translation: [
              length * (0.009 * Math.sin(t) - 0.0105 * bend),
              length * (-depth + 0.011 * Math.sin(t) + 0.002 * Math.sin(2 * t)),
              0,
            ],
            rotation: rotation.toArray(),
            weights: [power * Math.sin(phase), bend],
          },
        }
      },
    }
  }
  const idle = clip('idle', hover, false)
  const rest = {
    name: 'rest',
    duration: 2,
    loop: false,
    sample(u: number) {
      const pose = idle.sample(u / 2).Swimmer
      const fade = 1 - u * u * (3 - 2 * u)
      pose.weights = pose.weights.map((v) => v * fade)
      pose.translation[0] *= fade
      pose.translation[1] = -length * depth + (pose.translation[1] + length * depth) * fade
      pose.rotation = new Quaternion().slerp(new Quaternion(...pose.rotation), fade).toArray()
      return { Swimmer: pose }
    },
  }
  return [idle, rest, clip('swim', cruise, true)]
}
