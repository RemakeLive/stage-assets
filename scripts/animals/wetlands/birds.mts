// SPDX-License-Identifier: MIT
import { sides, ink, ivory } from './shapes.mjs'
import type { WetKit } from './shapes.mjs'

// Length, Torso, chest, wing, primaries, neck, head, bill, feet.
const plumage: Record<string, [number, number, number, number, number, number, number, number, number]> = {
  duck: [15, 0xc2bfad, 0x8c4835, 0x918a80, 0x303039, 0x15624f, 0x136654, 0xffb824, 0xed791f],
  goose: [17, 0xd0bfa1, 0xe9dfc5, 0x806455, 0x453c39, 0x25252a, 0x282930, ink, 0x363235],
  swan: [18, 0xf6f4ec, 0xfffdf7, 0xfdfaf4, 0xd5dce0, 0xfffaf2, 0xfffaf2, 0xf36823, 0x39343c],
  pigeon: [12, 0x8996a4, 0x67618a, 0xa2afbf, 0x3c455b, 0x326b69, 0x56637a, 0x383648, 0xc05054],
  sparrow: [11, 0xe3cfac, 0xf1debb, 0xa3673d, 0x52392d, 0xe5c493, 0x8d5035, 0x423027, 0xbc7849],
  crow: [14, 0x303443, 0x242737, 0x393f55, 0x191e2a, 0x283046, 0x242733, 0x161721, 0x343343],
  seagull: [15, 0xf5f7f5, 0xfffdf0, 0x97acbe, 0x31384c, 0xfefdf7, 0xfefdf7, 0xf8b624, 0xf5a621],
  owl: [10, 0x916048, 0xf0ca8c, 0x804f39, 0x52362b, 0x76442e, 0x986143, 0xe89e26, 0xe6a038],
}

export function bird(s: WetKit, id: string) {
  const { part, oval, loft, limb, voxel, block } = s
  const [length, back, chest, wing, tip, neck, face, bill, foot] = plumage[id]
  const duck = id === 'duck',
    goose = id === 'goose',
    swan = id === 'swan',
    owl = id === 'owl'
  const pigeon = id === 'pigeon',
    sparrow = id === 'sparrow',
    gull = id === 'seagull',
    crow = id === 'crow'
  const water = duck || goose || swan,
    long = goose || swan
  const width = owl ? 9 : water ? 8.3 : sparrow ? 7.6 : 7
  const y = owl ? 7 : gull || goose ? 6.9 : swan ? 6.3 : pigeon ? 6.6 : 6.15
  const front = owl ? 5 : length * 0.47,
    rear = front - length,
    depth = owl ? 10 : water ? 7.6 : 7.1
  const body = part('Body', 0, y, 0)
  loft(body, back, 0, [
    [rear, y + (owl ? -1 : 1), width * 0.43, depth * 0.38],
    [rear * 0.5, y, width * 0.92, depth * 0.9],
    [front * 0.27, y, width, depth],
    [front * 0.85, y + 0.4, width * 0.72, depth * 0.8],
    [front, y + 0.7, width * 0.28, depth * 0.43],
  ])
  if (voxel) {
    block(body, chest, 0, y + 0.43, front * 0.72, width * 0.82, depth * 0.83, front * 0.58)
    block(body, chest, 0, y + 0.62, front * 1.05, width * 0.65, depth * 0.62, front * 0.27)
  } else {
    loft(body, chest, 0, [
      [front * 0.26, y, width * 0.88, depth * 0.97],
      [front * 0.72, y + 0.36, width * 0.86, depth * 0.92],
      [front * 1.04, y + 0.49, width * 0.65, depth * 0.68],
      [front * 1.19, y + 0.71, width * 0.28, depth * 0.33],
    ])
  }
  const tail = part('Tail', 0, y, rear * 0.65)
  const end = rear - (gull || crow ? 6 : pigeon || sparrow ? 5 : 2.4)
  const rise = owl ? -2.37 : water ? 2 : crow || pigeon ? -1 : 1.3
  loft(tail, swan ? back : tip, 0, [
    [end, y + rise, owl ? 3.7 : water ? 2 : 4, 0.62],
    [rear - 0.1, y + rise * 0.55, 4.8, 1.5],
    [rear * 0.63, y, 3.4, 2.2],
  ])
  if (duck) oval(tail, ivory, 0, y + 1, rear + 0.5, 5.1, 2.2, 2.8)

  for (const [sign, label] of sides) {
    const x = sign * width * 0.41
    const arm = part('Wing_' + label, x, y + 1, front * 0.21)
    const z = rear - (gull ? 3.7 : crow ? 2.6 : water ? 1 : 0.55)
    const dy = owl ? -2.2 : swan ? 2.8 : gull ? 1.2 : 0.2
    loft(arm, wing, x, [
      [z, y + dy, 0.52, 0.95],
      [rear * 0.65, y + 0.68, 1.9, 3.9],
      [-0.8, y + 0.65, 2.4, owl ? 6.8 : 4.8],
      [front * 0.45, y + 1, 1.65, 2.15],
    ])
    if (!swan) {
      loft(arm, tip, x + sign * 0.16, [
        [z - 1, y + dy, 0.45, 0.62],
        [rear * 0.85, y - 0.27, 1.74, 2.36],
        [rear * 0.42, y - 0.87, 1.69, 1.45],
      ])
    }
    const outside = x + sign * 1.02
    if (pigeon || sparrow || owl || crow || swan || goose) {
      const stripe = pigeon
        ? tip
        : sparrow
          ? ivory
          : owl
            ? 0xcd955b
            : swan
              ? 0xdee3e7
              : goose
                ? 0xbfa07e
                : 0x4e576d
      for (let i = 0; i < (owl ? 3 : 2); i++) {
        const p = -1.4 - i * (owl ? 1 : 1.55)
        if (voxel) block(arm, stripe, outside, y + 0.5, p, 0.3, owl ? 1.35 : 2.4, 0.58)
        else limb(arm, stripe, [outside, y + 1.6, p], [outside - sign * 0.13, y - 0.55, p - 0.83], 0.28, 0.18)
      }
    }
    if (duck) {
      oval(arm, ivory, outside - sign * 0.19, y + 0.1, -3.85, 0.45, 1.84, 4.6)
      oval(arm, 0x365599, outside, y + 0.12, -3.85, 0.45, 1.48, 3.77)
    }
    if (gull) oval(arm, ivory, x + sign * 0.62, y + 0.65, z + 0.68, 0.32, 0.61, 0.74)

    const hip = sign * width * 0.208,
      ankle = owl ? 1.15 : 0
    const leg = part('Leg_' + label, hip, y - depth * 0.27, 0)
    limb(leg, foot, [hip, y - depth * 0.27, 0], [hip, 0.54, ankle], owl ? 0.56 : water ? 0.39 : 0.28)
    const pad = part('Foot_' + label, hip, 0.54, ankle, 'Leg_' + label)
    if (water || gull) {
      loft(pad, foot, hip, [
        [-0.68, 0.46, 0.91, 0.67],
        [1.8, 0.36, 2.62, 0.64],
        [3.28, 0.29, 2.88, 0.46],
      ])
    } else {
      for (const toe of [-1, 0, 1]) {
        limb(
          pad,
          foot,
          [hip, 0.45, ankle],
          [hip + toe * 0.78, 0.2, ankle + 1.85 - Math.abs(toe) * 0.5],
          0.23,
          0.16,
        )
      }
      limb(pad, foot, [hip, 0.48, ankle], [hip, 0.21, ankle - 1.05], 0.21, 0.14)
    }
  }

  const hz = owl ? 0.83 : front * 0.81 + (long ? 1.65 : 0)
  const hy =
    y +
    (owl
      ? 5.15
      : swan
        ? 13.85
        : goose
          ? 10.9
          : pigeon
            ? 5.95
            : sparrow
              ? 4.9
              : duck
                ? voxel
                  ? 6.46
                  : 5.64
                : 4.8)
  const collar = part('Neck', 0, y + 1, front * 0.6)
  if (long && voxel) {
    for (const [offsetY, offsetZ, width, height] of swan
      ? [
          [3.2, -1.1, 3.24, 3.74],
          [5.8, 0.22, 2.52, 2.21],
          [7.57, -0.95, 2.33, 1.79],
          [9.94, -2.07, 2.51, 3.19],
          [11.84, -1.22, 2.59, 1.32],
        ]
      : [
          [3.75, -2.45, 3.05, 3.98],
          [6.95, -1.29, 2.48, 3.52],
          [9.65, -0.56, 2.34, 2.69],
        ]) {
      block(collar, neck, 0, y + offsetY, hz + offsetZ, width, height, width)
    }
  } else if (long) {
    const path: [number, number, number][] = swan
      ? [
          [0, y + 1, front * 0.6],
          [0, y + 5, hz + 0.21],
          [0, y + 9.4, hz - 2.24],
          [0, hy - 1.41, hz - 1.56],
          [0, hy, hz],
        ]
      : [
          [0, y + 1, front * 0.6],
          [0, y + 5, hz - 1.68],
          [0, hy, hz - 0.5],
        ]
    for (let i = 1; i < path.length; i++) {
      limb(collar, neck, path[i - 1], path[i], i === 1 ? 2.1 : 1.23, 1.23)
      if (i < path.length - 1) oval(collar, neck, ...path[i], 2.69, 2.69, 2.69)
    }
  } else {
    oval(collar, neck, 0, hy - (voxel ? 1.63 : 2.02), hz - 0.66, owl ? 6 : 5.2, voxel ? 4.48 : 5.74, 5.29)
    if (duck) oval(collar, ivory, 0, hy - (voxel ? 3.07 : 2.12), hz - 0.41, 5.68, voxel ? 0.61 : 0.89, 5.92)
    if (pigeon) oval(collar, 0x397e72, 0, hy - 1.53, hz - 0.6, 5.32, 2.23, 5.39)
  }
  const head = part('Head', 0, hy - 1.28, hz - 0.4, 'Neck')
  if (owl) {
    oval(head, face, 0, hy, hz, 10.2, 7.34, voxel ? 6.7 : 8.1)
    for (const [sign] of sides) {
      if (voxel) block(head, tip, sign * 4.17, hy + 3.99, hz + 1.4, 1.72, 2.06, 2.13)
      else limb(head, tip, [sign * 3.2, hy + 1, hz + 0.59], [sign * 4.67, hy + 4.5, hz + 0.08], 1.26, 0.14)
      const x = sign * 2
      oval(head, ivory, x, hy, hz + 2.94, 4.81, 5.1, 2.68)
      oval(head, 0x59372c, x, hy + 0.18, hz + 3.78, 3.56, 3.48, 1.56)
      oval(head, 0xf3a92a, x, hy + 0.16, hz + 4.19, 2.85, 2.84, 1.18)
      oval(head, ink, x, hy + 0.16, hz + 4.6, 1.79, 2.07, 0.86)
      oval(head, ivory, x + 0.22, hy + 0.57, hz + 5, 0.47, 0.5, 0.23)
      for (let j = 0; j < 3; j++) {
        const x = sign * (j === 1 ? 1.82 : 1.02)
        oval(body, tip, x, y + 1.12 - j * 1.35, voxel ? 5.94 : 5.82 - 0.32 * j, 0.66, 0.94, 0.69)
      }
    }
    limb(head, bill, [0, hy - 0.58, hz + 4.61], [0, hy - 2.23, hz + 5.17], 0.81, 0.11)
    return
  }
  const w = long ? 4.6 : sparrow ? 6.77 : duck ? 6.12 : 5.5
  if (voxel) {
    block(head, face, 0, hy, hz, w, w * 0.93, w * 0.94)
  } else {
    loft(head, face, 0, [
      [hz - w * 0.51, hy, w * 0.39, w * 0.39],
      [hz - w * 0.31, hy, w * 0.87, w * 0.87],
      [hz, hy, w, w],
      [hz + w * 0.31, hy, w * 0.82, w * 0.82],
      [hz + w * 0.49, hy, w * 0.46, w * 0.46],
    ])
  }
  if (sparrow) {
    oval(head, 0xb3a087, 0, hy + w * 0.365, hz, w * 0.64, w * 0.34, w * 0.69)
    oval(head, tip, 0, hy - 1.5, hz + w * 0.33, 3.2, 3.55, voxel ? 2.12 : 2.5)
  }
  for (const [sign] of sides) {
    const x = sign * w * 0.44
    if (goose) oval(head, ivory, x, hy - 0.79, hz - 0.24, 0.97, 1.69, 2.61)
    if (sparrow) {
      oval(head, ivory, x, hy - 0.94, hz, 0.99, 2.65, 4.2)
      oval(head, tip, x + sign * 0.31, hy + 0.21, hz + 0.59, 0.51, 1.17, 4.5)
    }
    const ex = x + sign * (sparrow ? 0.48 : voxel ? w * 0.06 : 0.02)
    const ez = hz + w * 0.19
    oval(
      head,
      pigeon ? 0xef8b36 : crow ? 0x8490a2 : duck ? 0x84ad80 : 0xdac599,
      ex,
      hy + 0.41,
      ez,
      0.55,
      1.31,
      1.34,
    )
    oval(head, ink, ex + sign * 0.21, hy + 0.43, ez, 0.52, 1.06, 1.06)
    oval(head, ivory, ex + sign * 0.43, hy + 0.66, ez + 0.17, 0.22, 0.28, 0.28)
  }
  const bz = hz + w * 0.32,
    by = hy - 0.46
  const reach = sparrow ? 2.94 : duck ? 4.8 : gull || crow ? 4.46 : 3.37
  const bw = duck ? 3.48 : water ? 2.2 : 1.88
  loft(head, bill, 0, [
    [bz, by, bw, duck ? 1.3 : 1.95],
    [bz + reach * 0.62, by - 0.09, bw * (duck ? 1 : 0.71), duck ? 0.82 : 1.24],
    [bz + reach, by - 0.41, duck ? 2.54 : water ? 0.73 : 0.29, duck ? 0.52 : 0.32],
  ])
  if (duck && voxel) block(head, bill, 0, by - 0.24, bz + reach - 0.12, 2.93, 0.73, 1.52)
  if (swan) {
    oval(head, ink, 0, by + 0.46, bz + 0.61, 2.86, 2.18, 1.27)
    oval(head, ink, 0, by - 0.4, bz + reach - 0.18, 1.07, 0.59, 0.6)
  }
  if (gull) oval(head, 0xd84a33, 0, by - 0.46, bz + reach * 0.82, 1.03, 0.56, 0.58)
  if (pigeon) oval(head, ivory, 0, by + 0.54, bz + 0.88, 1.36, 1.12, 1.13)
}
