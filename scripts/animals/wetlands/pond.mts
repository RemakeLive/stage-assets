// SPDX-License-Identifier: MIT
import { sides, ink, ivory } from './shapes.mjs'
import type { WetKit } from './shapes.mjs'

export function pond(s: WetKit, id: string) {
  const { part, oval, loft, limb, voxel } = s
  const frog = id === 'frog',
    skin = frog ? 0x72b43b : 0x759555,
    shade = frog ? 0x40813c : 0x43634c
  const body = part('Body', 0, 3.3, 0)
  if (frog) {
    oval(body, skin, 0, 3.5, -1, 8.14, 5.6, 9.6)
    oval(body, 0xffde8e, 0, 2.75, 0.1, 7.42, 4.7, 8.92)
  } else {
    const tail = part('Tail', 0, 2, -5)
    limb(tail, skin, [0, 2, -5], [0, 1.61, -8.62], 0.89, 0.15)
    oval(body, 0xe9b766, 0, 2.43, 0, 11.7, 2.64, 13.73)
    loft(body, 0x3b5540, 0, [
      [-7.9, 3, 3.5, 1],
      [-4, 4.11, 11.8, 5.7],
      [0, 4.5, 13.21, 6.8],
      [4, 4.11, 11.8, 5.7],
      [7.9, 3, 3.5, 1],
    ])
    for (const i of [-1, 0, 1]) {
      oval(body, 0x899343, 0, 7.02 - (voxel ? 0.72 : 1.28) * Math.abs(i), i * 4.45, 4.82, 2.51, 4.22)
      for (const [sign] of sides) {
        oval(
          body,
          0x638442,
          sign * (4.34 - 0.63 * Math.abs(i)),
          (voxel ? 6.1 : 5.55) - 0.82 * Math.abs(i),
          i * 4.28,
          3.48,
          3.51,
          4.09,
        )
      }
    }
  }
  const head = part('Head', 0, frog ? 4 : 3, frog ? 1 : 4.85)
  if (frog) {
    oval(head, 0xffe4a0, 0, 4, 3.99, 9.1, 2.78, 6.51)
    oval(head, skin, 0, 5.29, 4, 9.62, 3.8, 6.95)
  } else {
    limb(head, skin, [0, 3, 4.92], [0, 4.24, 8.62], 1.61, 1.72)
    oval(head, skin, 0, 4.55, 9.32, 4.76, 4.05, 5.4)
    oval(head, 0xe5ca7d, 0, 3.64, 9.91, 4.22, 1.82, 4.23)
  }
  for (const [sign, label] of sides) {
    if (frog) {
      const x = sign * 2.91
      oval(head, skin, x, 7.12, voxel ? 5.71 : 4.7, 3.68, 3.62, 3.44)
      oval(head, 0xe3ac31, x, 7.32, voxel ? 6.82 : 5.81, 2.73, 2.71, 2.13)
      oval(head, ink, x, 7.34, voxel ? 7.54 : 6.53, 2.29, 1.41, 1.11)
      oval(head, ivory, x + 0.33, 7.65, voxel ? 8.03 : 7.02, 0.46, 0.42, 0.27)
      oval(head, shade, sign * 0.92, 5.79, voxel ? 7.53 : 7.33, 0.36, 0.29, 0.43)
    } else {
      oval(head, 0xf6923f, sign * 2.1, 4.94, 8.52, 0.88, 1.1, 1.54)
      oval(head, ink, sign * 2.09, 5.07, 10.23, 0.93, 1.08, 1.04)
      oval(head, ivory, sign * 2.41, 5.32, 10.45, 0.29, 0.32, 0.33)
    }
    for (const front of [true, false]) {
      const name = (front ? 'Front' : 'Hind') + '_' + label
      const x = sign * (frog ? 3.02 : 4.37),
        z = (front ? 1 : -1) * (frog ? 2.2 : 4.2)
      const leg = part('Leg_' + name, x, 3, z)
      const toeX = sign * (frog ? (front ? 4.09 : 5.6) : 5.42)
      const toeZ = frog ? (front ? 4.9 : -2) : z + (front ? 1.55 : -1.52)
      if (frog && !front) {
        oval(leg, skin, sign * 4.26, 2.66, -2.53, 4.27, 4.68, 6.21)
        oval(leg, shade, sign * 5.53, 1.26, -3.57, 2.01, 2.23, 6.39)
        for (const v of [0, 1]) oval(leg, shade, sign * 5.62, 3.81, -2.26 - v * 1.53, 1.61, 1.17, 1.09)
      } else {
        limb(leg, skin, [x, 3.34, z], [toeX, 0.73, toeZ], frog ? 0.79 : 1.22, frog ? 0.47 : 0.92)
      }
      const pad = part('Foot_' + name, toeX, 0.63, toeZ, 'Leg_' + name)
      oval(pad, skin, toeX, 0.63, toeZ, 2.19, 1.28, 2.38)
      for (const i of [-1, 0, 1]) {
        const p: [number, number, number] = [
          toeX + i * (frog ? 1.17 : 0.66),
          0.39,
          toeZ + 1.8 - Math.abs(i) * 0.48,
        ]
        limb(pad, frog ? skin : 0xdcb371, [toeX + i * 0.51, 0.51, toeZ + 0.25], p, 0.26, 0.15)
        if (frog) oval(pad, 0x94ce4e, ...p, 0.73, 0.53, 0.76)
      }
    }
  }
}

// The outline and inset cells use the same oblique wing plane. A stepped
// stack of adjacent bars describes each wing in the block edition.
export function insect(s: WetKit, id: string) {
  const { part, oval, limb, hull, block, voxel } = s
  const dragon = id === 'dragonfly',
    base = dragon ? 0x124562 : 0x302532
  const bright = dragon ? 0x13b9bc : 0xe58938
  const body = part('Body', 0, 2, 0)
  oval(body, base, 0, 2, 0, dragon ? 2.24 : 1.6, 1.94, 4.31)
  oval(body, bright, 0, 2.59, 0, 1.38, 1.01, 2.83)
  const tail = part('Tail', 0, 2, -1.4)
  const count = dragon ? 8 : 4
  for (let i = 0; i < count; i++) {
    const z = -2.04 - i * 1.18
    const r = (dragon ? 0.52 : 0.71) - i * 0.029
    if (voxel) block(tail, base, 0, 2, z, r * 2, r * 2, 1.18)
    else limb(tail, base, [0, 2, z + 0.7], [0, 2, z - 0.64], r, r * 0.98)
    oval(tail, dragon ? 0x36c6cf : 0xda8441, 0, 2.22, z, r * 1.83, r * 1.49, 0.79)
  }
  const head = part('Head', 0, 2, 1.61)
  oval(head, base, 0, 2, 2.32, 2.14, 1.76, 1.76)
  for (const [sign, label] of sides) {
    oval(
      head,
      dragon ? 0x21999b : ink,
      sign * 0.99,
      2.37,
      2.64,
      dragon ? 1.78 : 1.07,
      dragon ? 1.9 : 1.33,
      1.44,
    )
    oval(head, ivory, sign * 1.17, 2.75, 3.16, 0.45, 0.4, 0.45)
    if (!dragon) {
      limb(head, base, [sign * 0.52, 2.61, 2.81], [sign * 2, 3.61, 5.44], 0.1)
      oval(head, base, sign * 2, 3.61, 5.44, 0.51, 0.48, 0.7)
    }
    for (const [i, key] of ['Front', 'Middle', 'Hind'].entries()) {
      const z = 1 - i
      const leg = part('Leg_' + key + '_' + label, sign * 0.63, 1.64, z)
      const knee = [sign * 1.54, 1.06, z * 1.66]
      limb(leg, base, [sign * 0.5, 1.73, z], knee, 0.14)
      limb(leg, base, knee, [sign * 2.16, 0.15, z * 2.28], 0.13, 0.09)
    }
    for (const front of [true, false]) {
      const anchor = front ? 1 : -1
      const wing = part('Wing_' + (front ? 'Front_' : 'Hind_') + label, sign * 0.56, 2.43, anchor)
      const tilt = dragon ? 0.1 : front ? 0.45 : 0.36
      const y = (x: number) => 2.35 + tilt * x
      if (voxel) {
        const rows = dragon
          ? front
            ? [
                [3, 1, 1.38],
                [6, 1.43, 1.84],
                [2, 1.82, 1.32],
              ]
            : [
                [3, -1.2, 1.66],
                [5, -1.72, 2.14],
                [2, -2.2, 1.44],
              ]
          : front
            ? [
                [2, 1.52, 2.61],
                [2, 2.24, 4.11],
                [2, 3.12, 5.61],
                [2, 3.63, 6.39],
                [2, 4.4, 5.51],
                [1, 4.99, 3.26],
              ]
            : [
                [2, -1.62, 3.42],
                [2, -2.83, 5.44],
                [2, -3.37, 6.27],
                [2, -2.82, 4.91],
                [1, -2.42, 3.42],
              ]
        let start = 0.44
        for (const [i, [w, z, d]] of rows.entries()) {
          const x = start + w / 2,
            last = i === rows.length - 1
          const h = dragon ? 0.62 : 1.06
          block(wing, base, sign * x, y(x), z, w, h, d)
          if (!last) {
            block(
              wing,
              dragon ? 0x94dae2 : i % 2 ? 0xe96921 : 0xffaa27,
              sign * x,
              y(x),
              z,
              w * 0.92,
              h + 0.13,
              d * (dragon ? 0.69 : 0.74),
            )
          }
          if (!dragon && i > 1) block(wing, ivory, sign * x, y(x), z + d * 0.43, 0.49, h + 0.22, 0.51)
          start += w
        }
      } else {
        function plate(color: number, points: number[][], thickness: number) {
          hull(
            wing,
            color,
            points.flatMap(([x, z]) => [
              [sign * x, y(x) - thickness, z],
              [sign * x, y(x) + thickness, z],
            ]),
          )
        }
        const outline = dragon
          ? front
            ? [
                [0.42, 0.9],
                [3, 2.08],
                [10, 2.81],
                [11.52, 2.18],
                [10.79, 1.21],
                [3, 0.31],
              ]
            : [
                [0.42, -0.81],
                [3, -0.14],
                [9.83, -1.19],
                [10.67, -2.14],
                [9.85, -2.85],
                [4, -2.96],
              ]
          : front
            ? [
                [0.44, 0.53],
                [5.53, 5.81],
                [10.61, 7.63],
                [11.21, 6.35],
                [9.72, 1.21],
                [6, 0.11],
              ]
            : [
                [0.44, -0.52],
                [6, 0.13],
                [9.19, -1.56],
                [7.34, -5.96],
                [4.12, -6.69],
                [2.21, -4.32],
              ]
        plate(base, outline, 0.105)
        const focus = dragon ? (front ? [6, 1.54] : [5, -1.36]) : front ? [6, 2.67] : [5, -2.67]
        for (let i = 0; i < outline.length; i++) {
          const tri = [focus, outline[i], outline[(i + 1) % outline.length]]
          const inset = tri.map(([x, z]) => [
            x * 0.77 + focus[0] * 0.13 + (0.1 * (tri[0][0] + tri[1][0] + tri[2][0])) / 3,
            z * 0.77 + focus[1] * 0.13 + (0.1 * (tri[0][1] + tri[1][1] + tri[2][1])) / 3,
          ])
          plate(dragon ? (i % 2 ? 0x8acdda : 0xb8e7e9) : i % 2 ? 0xffab26 : 0xf26d22, inset, 0.146)
        }
        if (!dragon) {
          for (const [x, z] of front
            ? [
                [10.13, 6.94],
                [10.59, 6.35],
                [10.38, 5.44],
                [10.19, 4.57],
                [7.78, 6.19],
              ]
            : [
                [7.53, -4.49],
                [7.12, -5.42],
                [6.17, -5.97],
                [5.11, -6.1],
              ]) {
            oval(wing, ivory, x * sign, y(x), z, 0.6, 0.38, 0.57)
          }
        }
      }
    }
  }
}
