// SPDX-License-Identifier: MIT
import { sides, side, ink, bone, snow } from './shapes.mjs'
import type { Kit } from './shapes.mjs'

export function elephant({ part, voxel }: Kit) {
  const hide = 0x8a97ab,
    dark = 0x68788c,
    pink = 0xb3818c
  const body = part('Body', 0, 185, 0)
  body.form(hide, 0, 185, -14, 97, 104, 174)
  body.form(hide, 0, 213, 72, 92, 88, 87)
  for (const s of sides) {
    for (const front of [false, true]) {
      const x = 56 * s,
        z = front ? 87 : -107
      const leg = part((front ? 'Foreleg' : 'Hindleg') + side(s), x, 172, z)
      leg.stroke(hide, [x, 192, z, 44], [x, 89, z, 34], [x, 24, z, 29], [x, 0, z, 32])
      for (const dx of [-16, 0, 16]) leg.detail(0xc5bfbb, x + dx, 8, z + (voxel ? 29 : dx ? 24 : 29), 9, 8, 7)
    }
    const ear = part('Ear' + side(s), s * 44, 226, 127)
    ear.form(dark, s * (voxel ? 111 : 86), 209, voxel ? 151 : 123, 58, 83, 21, 0.16)
    ear.form(pink, s * (voxel ? 119 : 91), 215, voxel ? 165 : 138, 44, 64, 13, 0.13)
  }
  const head = part('Head', 0, 210, 126)
  head.form(hide, 0, 213, 157, 69, 79, 72)
  head.eyes(46, 212, voxel ? 228 : 208, 9)
  for (const s of sides)
    head.stroke(
      bone,
      [s * 36, 174, 202, 12],
      [s * 43, 134, 230, 9],
      [s * 45, 129, 255, 6],
      [s * 45, 144, 276, 1.3],
    )
  part('Trunk', 0, 187, 209).stroke(
    hide,
    [0, 213, 202, 33],
    [0, 165, 229, 26],
    [0, 98, 237, 19],
    [0, 48, 254, 15],
    [0, 41, 281, 13],
    [0, 57, 299, 12],
  )
  part('Tail', 0, 204, -166).stroke(
    dark,
    [0, 204, -166, 5],
    [0, 147, -196, 4],
    [0, 88, -197, 4, ink],
    [0, 63, -202, 9],
  )
}

const umber = 0x593933,
  sand = 0xf2b54c,
  spot = 0xa95826

function ungulateLegs(part: Kit['part'], giraffe: boolean) {
  const h = giraffe ? 231 : 107,
    w = giraffe ? 12 : 7
  for (const s of sides)
    for (const front of [false, true]) {
      const x = s * (giraffe ? 27 : 17),
        z = (front ? 1 : -1) * (giraffe ? 62 : 49)
      const leg = part((front ? 'Foreleg' : 'Hindleg') + side(s), x, h, z)
      const knee = z + (front ? 0 : -w * 0.9)
      leg.form(giraffe ? sand : snow, x, h, z, w * 1.55, w * 3.9, w * (front ? 1.65 : 2.6))
      const legColor = giraffe ? bone : snow,
        hoof = giraffe ? umber : ink
      leg.stroke(
        legColor,
        [x, h, z, w * 1.6, giraffe ? sand : snow],
        [x, h * 0.68, z + (front ? -3 : 5), w, giraffe ? spot : ink],
        [x, h * 0.59, z, w],
        [x, h * 0.46, knee, w * 0.88, giraffe ? bone : ink],
        [x, h * 0.4, knee, w * 0.78],
        [x, w, z, w * 0.66],
      )
      leg.form(hoof, x, w * 0.62, z + w * 0.22, w * 0.94, w * 0.62, w * 1.22)
    }
}

export function giraffe({ part, voxel }: Kit) {
  const body = part('Body', 0, 240, 0)
  body.form(sand, 0, 243, 0, 48, 58, 105, -0.13)
  ungulateLegs(part, true)
  for (const [z, y, r] of [
    [-77, 246, 13],
    [-46, 260, 13],
    [-39, 222, 14],
    [-9, 269, 13],
    [0, 235, 14],
    [31, 266, 13],
    [31, 229, 11],
    [65, 251, 15],
  ]) {
    body.patch(spot, y, z, r, r * 0.9)
  }
  const neck = part('Neck', 0, 267, 59)
  neck.stroke(sand, [0, 256, 52, 38], [0, 335, 79, 28], [0, 420, 104, 22], [0, 476, 118, 20])
  neck.stroke(umber, [0, 289, 27, 9], [0, 344, 51, 8], [0, 426, 82, 6], [0, 478, 99, 5])
  for (let i = 0; i < 6; i++) {
    const y = 300 + i * 29,
      z = 66 + i * 8.8 + (i % 2 ? 5 : -6)
    neck.patch(spot, y, z, 11, i % 2 ? 10 : 12, voxel ? 3 : 1)
  }
  const head = part('Head', 0, 468, 118)
  head.form(sand, 0, 476, 127, 25, 27, 34)
  head.stroke(sand, [0, 473, 136, 21], [0, 459, 177, 15])
  head.form(0xd7945b, 0, 460, 177, 19, 15, 17)
  head.eyes(21, 480, voxel ? 155 : 141, 5.5)
  for (const s of sides) {
    head.stroke(sand, [s * 10, 491, 121, 6], [s * 13, 518, 115, 4.5])
    head.detail(umber, s * 13, 518, 115, 7, 7, 7)
    head.stroke(sand, [s * 16, 489, 119, 7], [s * 35, 495, 115, 9], [s * 47, 500, 112, 2])
    head.detail(umber, s * 10, 465, voxel ? 194 : 189, 3.3, 3.6, 3.7)
  }
  part('Tail', 0, 257, -82).stroke(
    sand,
    [0, 257, -82, 6],
    [0, 215, -114, 5],
    [0, 164, -127, 4, umber],
    [0, 133, -132, 11],
  )
}

export function zebra({ part, voxel }: Kit) {
  const body = part('Body', 0, 111, 0)
  const stripe = 0x292632
  // Continuous bands share their section edges, including across the rump.
  const rings = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    rings.push([
      0,
      110 + 3 * Math.cos(2 * Math.PI * t),
      -74 + 148 * t,
      17 + 18 * Math.pow(Math.sin(Math.PI * t), 0.48),
      i % 2 ? stripe : snow,
    ])
  }
  body.stroke(snow, ...rings)
  ungulateLegs(part, false)
  const neck = part('Neck', 0, 117, 51)
  neck.stroke(
    snow,
    ...Array.from({ length: 10 }, (_, i) => [
      0,
      112 + i * 7.6,
      47 + i * 3.4,
      27 - 1.48 * i,
      i % 2 ? stripe : snow,
    ]),
  )
  neck.stroke(stripe, [0, 135, 29, 8], [0, 166, 47, 8], [0, 191, 62, 7], [0, 193, 74, 5])
  const head = part('Head', 0, 174, 76)
  head.form(snow, 0, 173, 83, 17, 20, 22)
  head.stroke(snow, [0, 175, 84, 16], [0, 166, 96, 14, stripe], [0, 162, 101, 13], [0, 154, 110, 11])
  head.form(stripe, 0, 151, 112, 13, 12, 15)
  head.eyes(14.8, 175, voxel ? 103 : 94, 3.8)
  for (const s of sides) {
    head.stroke(snow, [s * 8, 185, 76, 6], [s * 12, 200, 72, 5, stripe], [s * 14, 208, 69, 1.5])
    head.detail(ink, s * 7, 154, voxel ? 127 : 123, 2.8, 3.3, 3.2)
  }
  part('Tail', 0, 127, -63).stroke(
    stripe,
    [0, 127, -63, 5],
    [0, 99, -86, 4],
    [0, 67, -89, 5],
    [0, 41, -96, 8],
  )
}

export function lion({ part, voxel }: Kit) {
  const gold = 0xe49c3c,
    mane = 0x883c23,
    shade = 0x572a24
  const body = part('Body', 0, 77, 0)
  body.form(gold, 0, 77, 0, 30, 32, 76)
  for (const s of sides)
    for (const front of [false, true]) {
      const x = s * 17,
        z = front ? 52 : -50
      const leg = part((front ? 'Foreleg' : 'Hindleg') + side(s), x, 79, z)
      leg.form(gold, x, 63, z, 16, 31, front ? 16 : 21)
      leg.stroke(gold, [x, 57, z, 13], [x, 29, z + (front ? 0 : -8), 8], [x, 7, z, 6])
      leg.form(gold, x, 6, z + 4, 10, 6, 13)
    }
  const head = part('Head', 0, 96, 57)
  head.form(shade, 0, 92, 61, 41, 49, 34)
  head.form(mane, 0, 95, 73, 38, 45, 27)
  for (const s of sides) {
    head.form(mane, s * 30, 87, 74, 13, 26, 17)
    head.form(gold, s * 24, voxel ? 126 : 119, voxel ? 98 : 84, 10, 11, 8)
    head.detail(shade, s * 24, voxel ? 126 : 119, voxel ? 105 : 91, 7, 7, 4)
  }
  head.form(gold, 0, 99, 93, 26, 25, 23)
  head.eyes(13, 103, voxel ? 116 : 112, 4)
  for (const s of sides) head.form(bone, s * 7, 88, 113, 10, 9, 11)
  head.detail(ink, 0, 93, 121.5, 7, 4.3, 4)
  head.detail(0xb45424, 0, 121, 99, 13, 9, 10)
  part('Tail', 0, 87, -60).stroke(
    gold,
    [0, 87, -60, 4],
    [0, 74, -85, 3.6],
    [0, 37, -105, 3],
    [0, 36, -124, 3],
    [0, 57, -135, 3, mane],
    [0, 71, -134, 8, shade],
    [0, 79, -130, 2],
  )
}
