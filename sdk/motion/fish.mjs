// SPDX-License-Identifier: MIT
import { Euler, Quaternion } from 'three'

// Tail beats per four seconds, then local depth as a fraction of body length.
// The parent retains its original ground offset. Painted rigid fish have
// different dorsal heights (16/36, 14/40 and 21/40 of length). Leave room
// for pitch, roll and bob above the fin in both styles.
const profiles = {
  koi:      { cruise: 5, hover: 3, depth: .34, paintedDepth: .49 },
  carp:     { cruise: 4, hover: 2, depth: .34, paintedDepth: .39 },
  goldfish: { cruise: 7, hover: 4, depth: .58, paintedDepth: .58 },
}

export function fishClips({species, length, painted=false}) {
  if (!Object.hasOwn(profiles, species)) throw new Error('Unsupported fish species')
  if (!Number.isFinite(length) || length <= 0) throw new Error('Expected a positive length in metres')
  const {cruise, hover} = profiles[species]
  const depth = painted ? profiles[species].paintedDepth : profiles[species].depth

  function clip(name, beats, cruising) {
    return {
      name, duration: 4, loop: true,
      sample(u) {
        // All harmonics use absolute phase. The small speed variation and
        // the slower envelope close with continuous velocity at the seam.
        const t = 2 * Math.PI * (u - Math.floor(u))
        const phase = beats * t + .23 * Math.sin(t) + .08 * Math.sin(2 * t)
        const power = cruising ? .85 + .1 * Math.sin(t) : .22 + .1 * Math.sin(2 * t)
        const bend = power * Math.cos(phase)
        const trim = (cruising ? .046 : .029) * Math.sin(t)
        const pitch = .013 * Math.cos(t - .18) + .005 * Math.sin(phase)
        const yaw = trim + .021 * bend
        const roll = -.72 * trim + .027 * power * Math.sin(phase - .46)
        const rotation = new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ'))
        // Swim's two authored relative displacement fields are in quadrature.
        // Counter the yaw at the nose so the caudal fin does most of the work.
        return {Swimmer: {
          translation: [
            length * (.009 * Math.sin(t) - .0105 * bend),
            length * (-depth + .011 * Math.sin(t) + .002 * Math.sin(2 * t)),
            0,
          ],
          rotation: rotation.toArray(),
          weights: [power * Math.sin(phase), bend],
        }}
      },
    }
  }
  const idle = clip('idle', hover, false)
  const rest = {name:'rest',duration:2,loop:false,sample(u){
    const pose = idle.sample(u/2).Swimmer
    const fade = 1 - u*u*(3 - 2*u)
    pose.weights = pose.weights.map(v=>v*fade)
    pose.translation[0] *= fade
    pose.translation[1] = -length*depth + (pose.translation[1]+length*depth)*fade
    pose.rotation = new Quaternion().slerp(new Quaternion(...pose.rotation),fade).toArray()
    return {Swimmer:pose}
  }}
  return [idle, rest, clip('swim', cruise, true)]
}
