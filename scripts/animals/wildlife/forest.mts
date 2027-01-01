// SPDX-License-Identifier: MIT
import { sides, side, ink, bone, snow } from './shapes.mjs'
import type { Kit } from './shapes.mjs'

export function deer({ part, voxel }: Kit) {
  const coat = 0xbb6939,
    neck = 0xcd8150,
    antler = 0x613b2a,
    hoof = 0x39282a
  const body = part('Body', 0, 82, 0)
  body.form(coat, 0, 83, 0, 21, 24, 56)
  body.form(bone, 0, 84, -46, 16, 17, 12)
  for (const [z, y] of [
    [-18, 90],
    [-5, 93],
    [9, 88],
    [-13, 79],
    [1, 81],
  ])
    body.patch(bone, y, z, 2, 2.8)
  for (const s of sides) {
    for (const front of [false, true]) {
      const z = front ? 34 : -34,
        x = 12 * s
      const leg = part((front ? 'Foreleg' : 'Hindleg') + side(s), x, 83, z)
      leg.form(front ? neck : coat, x, 73, z, 10, 21, front ? 10 : 16)
      leg.stroke(
        neck,
        [x, 71, z, 8],
        [x, 44, z + (front ? -2 : 7), 4.8],
        [x, 26, z + (front ? 0 : -6), 3.6],
        [x, 6, z, 2.9],
      )
      leg.form(hoof, x, 4, z + 1.5, 4.1, 4, 6)
    }
  }
  const throat = part('Neck', 0, 86, 35)
  throat.stroke(neck, [0, 82, 35, 19], [0, 106, 47, 15], [0, 130, 54, 11])
  throat.form(bone, 0, 106, 57, 9, 17, 6, 0.35)
  const head = part('Head', 0, 128, 54)
  head.form(neck, 0, 132, 57, 13, 15, 16)
  head.stroke(coat, [0, 131, 61, 11], [0, 123, 81, 7])
  head.detail(ink, 0, 125, 82, 6.6, 4, 4.2)
  head.eyes(voxel ? 11.8 : 10.2, 134, 66, 2.8)
  for (const s of sides) {
    if (voxel) head.box(coat, s * 19, 145, 54, 7, 3.8, 3.6)
    else head.stroke(neck, [s * 8, 138, 55, 6], [s * 18, 144, 53, 5.2], [s * 26, 149, 50, 1])
    head.detail(bone, s * 18, 145, voxel ? 57.5 : 56, 5, 2.7, 2.2)
    head.stroke(
      antler,
      [s * 6, 141, 57, 2.6],
      [s * 12, 156, 54, 2.3],
      [s * 21, 164, 46, 2],
      [s * 26, 178, 41, 0.8],
    )
    head.stroke(antler, [s * 11, 154, 55, 2], [s * 11, 166, 62, 1])
    head.stroke(antler, [s * 20, 163, 47, 2], [s * 21, 177, 53, 0.8])
  }
  part('Tail', 0, 94, -48).stroke(neck, [0, 94, -46, 6], [0, 100, -58, 5, bone], [0, 106, -61, 1])
}

export function canine({ part, voxel }: Kit, wolf = false) {
  const fur = wolf ? 0x818c97 : 0xdf5e22,
    dark = wolf ? 0x434b5c : 0x512c27,
    light = wolf ? 0xdfe4e1 : bone
  const y = wolf ? 59 : 31,
    z = wolf ? 39 : 19,
    w = wolf ? 17 : 10,
    h = wolf ? 20 : 12
  const body = part('Body', 0, y, 0)
  body.form(fur, 0, y, 0, w, h, z + 1.25 * w)
  if (wolf) body.form(dark, 0, 73, -5, 13, 7, 37)
  for (const s of sides)
    for (const front of [false, true]) {
      const a = s * w * 0.61,
        b = front ? z : -z
      const leg = part((front ? 'Foreleg' : 'Hindleg') + side(s), a, y, b)
      leg.form(fur, a, y - 0.32 * h, b, w * 0.56, 1.08 * h, w * (front ? 0.58 : 0.82))
      const knee = b + (front ? -0.1 : 0.35) * w
      leg.stroke(
        fur,
        [a, y, b, w * 0.5],
        [a, y * 0.56, knee, w * 0.32, wolf ? light : dark],
        [a, y * 0.32, b - (front ? 0 : 0.4) * w, w * 0.25, wolf ? light : dark],
        [a, w * 0.18, b, w * 0.2],
      )
      leg.form(wolf ? light : dark, a, 0.19 * w, b + 0.11 * w, w * 0.29, w * 0.19, w * 0.42)
    }
  const throat = part('Neck', 0, y, z)
  throat.form(fur, 0, y + 0.4 * h, z + 0.32 * w, 1.1 * w, 1.28 * h, w, 0.38)
  throat.form(light, 0, y + 0.14 * h, z + 1.02 * w, 0.82 * w, 1.12 * h, 0.58 * w, 0.32)
  const cy = y + h * 1.06,
    cz = z + 1.35 * w
  const head = part('Head', 0, cy - 0.28 * h, cz - 0.55 * w)
  head.form(fur, 0, cy, cz, 1.07 * w, 0.85 * h, 1.04 * w)
  for (const s of sides) {
    const a = s * w
    head.detail(light, a * 0.69, cy - 0.3 * w, cz + 0.42 * w, 0.59 * w, 0.39 * w, 0.57 * w)
    if (voxel) {
      head.box(wolf ? fur : dark, a * 0.64, cy + 1.02 * w, cz - 0.17 * w, 0.3 * w, 0.44 * w, 0.22 * w)
      head.box(wolf ? dark : ink, a * 0.7, cy + 1.51 * w, cz - 0.17 * w, 0.18 * w, 0.13 * w, 0.18 * w)
    } else
      head.stroke(
        wolf ? fur : dark,
        [a * 0.64, cy + 0.46 * w, cz - 0.17 * w, 0.47 * w],
        [a * 0.83, cy + (wolf ? 1.38 : 1.66) * w, cz - 0.29 * w, 0.045 * w],
      )
    head.detail(
      wolf ? 0xafa5aa : 0xe19372,
      a * 0.7,
      cy + (voxel ? 1.18 : 0.94) * w,
      cz + (voxel ? 0.06 : 0.015) * w,
      0.18 * w,
      0.36 * w,
      0.105 * w,
    )
    if (wolf)
      head.detail(dark, a * 0.58, cy + 0.34 * w, cz + (voxel ? 0.92 : 0.77) * w, 0.32 * w, 0.12 * w, 0.18 * w)
  }
  head.stroke(light, [0, cy - 0.32 * w, cz + 0.48 * w, 0.53 * w], [0, cy - 0.36 * w, cz + 1.5 * w, 0.29 * w])
  head.stroke(fur, [0, cy - 0.02 * w, cz + 0.48 * w, 0.47 * w], [0, cy - 0.21 * w, cz + 1.52 * w, 0.25 * w])
  head.detail(ink, 0, cy - 0.18 * w, cz + 1.52 * w, w * 0.29, w * 0.2, w * 0.22)
  head.eyes(0.64 * w, cy + 0.08 * w, cz + (voxel ? 1.01 : 0.74) * w, 0.165 * w)
  const tail = part('Tail', 0, y, -z)
  if (wolf) tail.stroke(dark, [0, 62, -43, 7], [0, 53, -61, 10], [0, 36, -75, 9], [0, 26, -85, 3])
  else
    tail.stroke(
      fur,
      [0, 32, -22, 5],
      [0, 24, -34, 9],
      [1, 22, -47, 10, bone],
      [2, 26, -58, 6, bone],
      [2, 33, -65, 1],
    )
}

export function bear({ part, voxel }: Kit) {
  const fur = 0x75432e,
    shade = 0x583324,
    tan = 0xc6915d
  const body = part('Body', 0, 81, 0)
  body.form(fur, 0, 81, -10, 43, 44, 88)
  body.form(fur, 0, 97, 39, 42, 38, 42)
  for (const s of sides)
    for (const front of [false, true]) {
      const x = 25 * s,
        z = front ? 49 : -56
      const leg = part((front ? 'Foreleg' : 'Hindleg') + side(s), x, 80, z)
      leg.form(fur, x, 60, z, 22, 43, front ? 23 : 30)
      leg.stroke(shade, [x, 46, z, 18], [x, 9, z, 14])
      leg.form(shade, x, 9, z + 6, 17, 9, 23)
      for (const dx of [-8, 0, 8]) leg.detail(ink, x + dx, 5, z + 25, 3.5, 3.7, 6)
    }
  const head = part('Head', 0, 99, 63)
  head.form(fur, 0, 95, 81, 32, 31, 35)
  for (const s of sides) {
    head.form(shade, s * 23, voxel ? 127 : 119, voxel ? 89 : 76, 11, 12, 8)
    head.detail(tan, s * 23, voxel ? 128 : 120, voxel ? 96 : 83, 6, 7, 3)
  }
  head.form(tan, 0, 86, 108, 20, 16, 25)
  head.detail(ink, 0, 93, 129, 12, 8, 8)
  head.eyes(18, 103, voxel ? 115 : 106, 4.1)
  part('Tail', 0, 87, -88).form(shade, 0, 88, -95, 9, 10, 10)
}

export function squirrel({ part, voxel }: Kit) {
  const fur = 0xb54e25,
    russet = 0xe67d33
  const body = part('Body', 0, 10, 0)
  body.form(fur, 0, 10, 0, 6.5, 10, 6.8, 0.21)
  body.form(bone, 0, 10, 4.3, 4.5, 7.7, 3.5, 0.18)
  const head = part('Head', 0, 17, 2)
  head.form(russet, 0, 20, 4, 5.7, 5.4, 6)
  head.form(bone, 0, 18.5, 8, 4, 2.4, 3.6)
  head.detail(ink, 0, 19.3, 11.4, 1.3, 0.95, 0.86)
  head.eyes(voxel ? 5.25 : 4.55, 21, 7.4, 1.34)
  for (const s of sides) {
    head.stroke(fur, [s * 3.3, 23, 2, 1.85], [s * 4.2, 27, 1.6, 1.2], [s * 4.4, 29, 0.3, 0.18])
    const hind = part('Hindleg' + side(s), s * 4, 8, 0)
    hind.form(russet, s * 5, 5, 0.3, 3.1, 4.7, 5)
    hind.form(fur, s * 5, 1.1, 3, 2, 1.1, 5.8)
    const arm = part('Foreleg' + side(s), s * 4.6, 15, 3)
    arm.stroke(fur, [s * 4.6, 15, 3, 1.7], [s * 4.6, 11, 6, 1.3], [s * 2.2, 11.3, 9.5, 1])
    arm.detail(russet, s * 2.2, 11.4, 9.4, 1.4, 1.1, 1.5)
  }
  const tail = part('Tail', 0, 5, -4)
  if (voxel) {
    tail.box(russet, 0, 6, -7, 4.5, 4, 6)
    tail.box(russet, 0, 15, -14, 5.6, 9, 6)
    tail.box(russet, 0, 22, -12, 6.4, 6.5, 6.4)
    tail.box(bone, 0, 24, -4, 3.7, 3.7, 2.2)
  } else
    tail.stroke(
      russet,
      [0, 5, -3, 3],
      [0, 5, -10, 4],
      [0, 11, -15, 5.6],
      [0, 20, -15, 6.8],
      [0, 26, -11, 5, bone],
      [0, 26, -6, 3, bone],
      [0, 23, -4, 0.8],
    )
}

export function raccoon({ part, voxel }: Kit) {
  const grey = 0x8b8684,
    dark = 0x393644,
    pale = 0xd8d4c9
  const body = part('Body', 0, 23, 0)
  body.form(grey, 0, 23, -3, 13, 14, 24)
  for (const s of sides)
    for (const front of [false, true]) {
      const x = 7.5 * s,
        z = front ? 13 : -15
      const leg = part((front ? 'Foreleg' : 'Hindleg') + side(s), x, 21, z)
      leg.form(grey, x, 17, z, 5.3, 9, front ? 5.5 : 8)
      leg.stroke(dark, [x, 13, z, 4], [x, 2, z, 2.5])
      leg.form(dark, x, 2, z + 1.4, 3.2, 2, 5)
    }
  const head = part('Head', 0, 26, 16)
  head.form(pale, 0, 27, 23, 12, 10, 11)
  head.form(grey, 0, 32, 21, 11, 6, 10)
  for (const s of sides) {
    head.form(pale, s * 8.3, voxel ? 38 : 35, voxel ? 24 : 21, 4.5, 5.4, 3.2)
    head.detail(dark, s * 8.3, voxel ? 39 : 36, voxel ? 27 : 23.6, 3.5, 4, 1.6)
    head.form(dark, s * 6.7, 27.5, voxel ? 33 : 30, 5.7, 4.3, 3.1)
    head.detail(dark, s * 10.5, 27, 26, 2.7, 4, 5.8)
    head.detail(snow, s * 6, 32, voxel ? 34 : 30, 4, 1.2, 1.8)
  }
  head.eyes(6, 28, voxel ? 36 : 32.9, 1.85)
  head.form(pale, 0, 24, 33, 4.7, 3.8, 5.1)
  head.detail(ink, 0, 25, 37.7, 2.6, 1.75, 1.6)
  part('Tail', 0, 23, -21).stroke(
    grey,
    [0, 23, -21, 5],
    [0, 20, -28, 6, dark],
    [0, 17, -33, 7],
    [0, 14, -39, 7, dark],
    [0, 13, -44, 6],
    [0, 13, -49, 5, dark],
    [0, 14, -55, 2.6],
  )
}

export function hedgehog({ part, voxel }: Kit) {
  const brown = 0x704434,
    chestnut = 0x9b5e39,
    pale = 0xe2ae7c
  const body = part('Body', 0, 6, 0)
  body.form(pale, 0, 5.8, -1, 7, 4.8, 10)
  body.form(brown, 0, 8, -2, 7.8, voxel ? 4.8 : 6.7, 10.4)
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      const x = i * 2.9,
        z = j * 3.6 - 2
      const y = 8 + 6.5 * Math.sqrt(Math.max(0.03, 1 - (x / 8) ** 2 - ((z + 2) / 11) ** 2))
      const color = [chestnut, 0xc58a56, brown][(i + j + 6) % 3]
      if (voxel) {
        body.box(color, x, 11.55, z, 1.23, 2.1 + ((i + j + 4) % 3) * 0.6, 1.33)
        body.box(color, x, 13.8 + ((i + j + 4) % 3) * 0.6, z - 0.45, 0.78, 0.81, 0.82)
        if (Math.abs(i) === 2) body.box(color, i * 3.8, 8.4 + (j % 2) * 1.5, z, 0.96, 1.3, 1.18)
      } else body.stroke(color, [x * 0.85, y - 2, z + 0.8, 1.9], [x * 1.15, y + 1.6, z - 2.1, 0.18])
    }
  const head = part('Head', 0, 6, 5)
  head.form(pale, 0, 6.8, 7, 5.7, 4.9, 5.4)
  head.stroke(pale, [0, 6, 9, 3.8], [0, 4.9, 15.4, 1.15])
  head.detail(ink, 0, 5, 15.6, 1.65, 1.43, 1.47)
  head.eyes(3.9, 7.2, voxel ? 12.3 : 10.5, 1.05)
  for (const s of sides) {
    head.detail(chestnut, s * 4.9, voxel ? 11 : 10, voxel ? 8.5 : 6.7, 1.6, 1.8, 1.2)
    for (const front of [true, false]) {
      const x = 4.4 * s,
        z = front ? 5 : -6
      part((front ? 'Foreleg' : 'Hindleg') + side(s), x, 3, z).form(chestnut, x, 1.8, z, 1.7, 1.8, 2.7)
    }
  }
}
