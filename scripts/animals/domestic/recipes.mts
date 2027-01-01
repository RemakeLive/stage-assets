// SPDX-License-Identifier: MIT
import type { Part, Domestic, Sculptor } from '../../../sdk/fauna/types.mjs'
// Original designs, facing +Z. All dimensions below use per-species design cells.
const ink = 0x292332,
  milk = 0xfff5df,
  rose = 0xec8a82,
  hoof = 0x44323a
const sides = [-1, 1]
const side = (s: number) => (s > 0 ? 'L' : 'R')

function eyes(
  { oval, slab, voxel }: Pick<Sculptor, 'oval' | 'slab' | 'voxel'>,
  x: number,
  y: number,
  z: number,
  r = 1,
) {
  for (const s of sides) {
    if (voxel) slab(ink, s * Math.round(x), Math.round(y), Math.round(z), 2, 2, 2)
    else {
      oval(ink, s * x, y, z, 1.85 * r, 2.2 * r, 1.55 * r)
      oval(0xffffff, s * x + 0.17 * r, y + 0.38 * r, z + 0.68 * r, 0.52 * r, 0.54 * r, 0.4 * r)
    }
  }
}

function nostrils({ slab }: Pick<Sculptor, 'slab'>, x: number, y: number, z: number, color = hoof) {
  for (const s of sides) slab(color, s * x, y, z, 1.5, 1.3, 1)
}

function legs(
  part: Part,
  {
    x,
    front,
    back,
    top,
    width,
    coat,
    feet = hoof,
    sock = coat,
    paw = false,
  }: {
    x: number
    front: number
    back: number
    top: number
    width: number
    coat: number
    feet?: number
    sock?: number
    paw?: boolean
  },
) {
  for (const hind of [false, true])
    for (const s of sides) {
      const z = hind ? back : front
      const a = x * s,
        w = width,
        delta = hind ? w * 0.48 : 0
      const ankle = Math.min(2.3, top * 0.22)
      part((hind ? 'Hind' : 'Fore') + side(s), [a, top, z], ({ loft, slab }) => {
        loft(
          coat,
          [top * 0.34, a, z - delta, w * 0.7, w * 0.79],
          [top * 0.66, a, z + delta * 0.6, w, w * 1.16],
          [top, a, z, w * 1.1, w * 1.34],
        )
        loft(sock, [ankle * 0.7, a, z, w * 0.68, w * 0.72], [top * 0.36, a, z - delta, w * 0.71, w * 0.8])
        slab(feet, a, ankle / 2, z + w * 0.14, w * 0.95, ankle, w * (paw ? 1.38 : 1.12))
      })
    }
}

function cat(part: Part) {
  const ginger = 0xe88c3e,
    stripe = 0xac4e27
  part('Body', [0, 10, 0], ({ oval, loft }) => {
    oval(ginger, 0, 10, 0, 10, 10, 21)
    oval(milk, 0, 10, 8, 8, 9, 7)
    for (const z of [-6, -2, 2])
      for (const s of sides)
        loft(stripe, [9.1, s * 4.9, z, 0.7, 1], [12, s * 4.9, z, 0.72, 1.8], [14, s * 3.8, z, 1, 1.9])
  })
  legs(part, { x: 3, front: 7, back: -7, top: 10, width: 3.6, coat: ginger, feet: milk, paw: true })
  part('Head', [0, 13, 8], (p) => {
    const { oval, loft } = p
    oval(ginger, 0, 16, 10, 14, 11, 11)
    for (const s of sides) {
      loft(ginger, [19, 4 * s, 10, 5.6, 5], [25, 6 * s, 10, 0.6, 1])
      loft(rose, [20, 4.6 * s, 11.8, 3, 1.5], [23.8, 5.8 * s, 10.7, 0.5, 0.7])
      oval(milk, 1.35 * s, 14.4, 15, 3.7, 3.2, 3)
    }
    for (const x of [-2.2, 0, 2.2]) loft(stripe, [18.5, x, 15.35, 1.2, 1], [20.7, x, 13.8, 1.1, 1])
    eyes(p, 3.5, 16.9, 15.1, 1.2)
    loft(0x974341, [14.4, 0, 16.5, 0.55, 0.7], [15.7, 0, 16.5, 2.6, 1.5])
  })
  part('Tail', [0, 11, -9], ({ loft }) => {
    loft(ginger, [9, 0, -8, 3, 4], [13, 0, -13, 3, 4], [19, 0, -15, 3, 3])
    loft(stripe, [19, 0, -15, 3, 3], [21, 0, -15, 3, 3])
    loft(ginger, [21, 0, -15, 3, 3], [24, 0, -14, 3, 3])
    loft(milk, [24, 0, -14, 3, 3], [26, 0, -12, 2.5, 3])
  })
}

function dog(part: Part) {
  const honey = 0xcb7132,
    chestnut = 0x78412e,
    saddle = 0x493437
  part('Body', [0, 13, 0], ({ oval }) => {
    oval(honey, 0, 13, 0, 12, 12, 24)
    oval(saddle, 0, 15, -2, 12.5, 9, 16)
    oval(milk, 0, 14, 9, 11, 12, 9)
  })
  legs(part, {
    x: 3.6,
    front: 8,
    back: -8,
    top: 13,
    width: 4,
    coat: honey,
    sock: milk,
    feet: milk,
    paw: true,
  })
  part('Head', [0, 17, 9], (p) => {
    const { oval, child } = p
    oval(honey, 0, 20, 11, 14, 12, 12)
    p.loft(milk, [20, 0, 16.7, 2, 1.3], [22.5, 0, 16.7, 2.4, 1.3], [25, 0, 15.1, 2.6, 1.2])
    for (const s of sides)
      child('Ear' + side(s), [6 * s, 24, 11], ({ loft }) => {
        loft(
          chestnut,
          [13, 7 * s, 10, 2, 4],
          [16, 8 * s, 10, 4, 7],
          [23, 7 * s, 12, 4, 8],
          [25, 5 * s, 12, 4, 5],
        )
      })
    eyes(p, 3.5, 21, 16.5, 1.15)
    oval(milk, 0, 17.8, 18, 9, 6, 8)
    oval(ink, 0, 19, 21.7, 4.7, 3, 2.7)
    oval(rose, 0, 14.6, 20, 3.5, 3.4, 1.9)
  })
  part('Tail', [0, 15, -10], ({ loft }) => {
    loft(honey, [13, 0, -9, 4, 5], [17, 0, -15, 4, 5], [22, 0, -18, 3, 4])
    loft(milk, [22, 0, -18, 3, 4], [26, 0, -19, 1.8, 2.5])
  })
}

function rabbit(part: Part) {
  const taupe = 0xbca393,
    shade = 0x896952
  part('Body', [0, 8, 0], ({ oval }) => {
    oval(taupe, 0, 9, -1, 14, 15, 18)
    oval(milk, 0, 9, 5, 11, 14, 9)
  })
  for (const s of sides) {
    part('Hind' + side(s), [5 * s, 9, -4], ({ oval, slab }) => {
      oval(taupe, 5 * s, 6, -4, 7, 11, 12)
      slab(milk, 6 * s, 1.5, 0, 5, 3, 11)
    })
    part('Fore' + side(s), [3 * s, 9, 6], ({ slab }) => {
      slab(taupe, 3 * s, 5, 6, 3.3, 9, 4)
      slab(milk, 3 * s, 1.5, 7, 4, 3, 6)
    })
  }
  part('Head', [0, 13, 6], (p) => {
    const { oval, child } = p
    oval(taupe, 0, 16, 8, 14, 12, 12)
    for (const s of sides) {
      child('Ear' + side(s), [3 * s, 21, 7], ({ loft }) => {
        loft(shade, [19, 3 * s, 7, 4, 4], [29, 5 * s, 5, 5, 4], [33, 6 * s, 4, 2, 2])
        loft(rose, [21, 3.5 * s, 8.8, 2.2, 1], [29, 5 * s, 7, 3, 1], [32, 6 * s, 5.5, 1, 1])
      })
      oval(milk, 1.5 * s, 14, 13, 4.6, 4, 4)
    }
    eyes(p, 4, 16.9, 13.1, 1.25)
    oval(rose, 0, 15.1, 15, 2.3, 1.8, 1.4)
  })
  part('Tail', [0, 8, -9], ({ oval }) => oval(milk, 0, 9, -11, 6, 6, 6))
}

function pig(part: Part) {
  const pink = 0xf29891,
    blush = 0xd96772,
    berry = 0x862e46
  part('Body', [0, 11, 0], ({ oval }) => oval(pink, 0, 11, 0, 17, 15, 26))
  legs(part, { x: 5, front: 8, back: -8, top: 9, width: 4.5, coat: pink })
  part('Head', [0, 12, 9], (p) => {
    p.oval(pink, 0, 13, 13, 16, 14, 13)
    for (const s of sides) {
      p.loft(blush, [17, 5 * s, 13, 6, 5], [22, 7 * s, 12, 4, 3], [23, 9 * s, 13, 1.5, 1.5])
    }
    eyes(p, 4.6, 14.9, p.voxel ? 19.6 : 18.7)
    p.oval(blush, 0, 11.5, 19.7, 9.7, 6.4, 4.5)
    nostrils(p, 2.3, 11.6, 22, berry)
  })
  part('Tail', [0, 13, -12], ({ slab }) => {
    slab(blush, 0, 13, -15, 2, 2, 6)
    slab(blush, 0, 15, -18, 2, 5, 2)
    slab(blush, 0, 17, -16, 2, 2, 4)
  })
}

function chicken(part: Part) {
  const russet = 0xb54c29,
    wheat = 0xefab4e,
    red = 0xd93235,
    pine = 0x294247
  part('Body', [0, 11, 0], ({ oval }) => oval(russet, 0, 11, 0, 13, 13, 18))
  for (const s of sides) {
    part('Leg' + side(s), [3 * s, 8, 1], ({ slab }) => {
      slab(wheat, 3 * s, 4, 1, 1.8, 8, 2)
      slab(wheat, 3 * s, 0.75, 2, 3.5, 1.5, 6)
      for (const i of [-1, 1]) slab(wheat, 3 * s + i * 1.5, 0.55, 5, 1.2, 1.1, 2.5)
    })
    part('Wing' + side(s), [5 * s, 14, 3], ({ loft }) => {
      loft(
        0x853629,
        [7, 6 * s, -4, 2, 6],
        [10, 6 * s, -2, 4, 13],
        [14, 5 * s, 0, 4, 12],
        [16, 4 * s, 1, 2, 7],
      )
    })
  }
  part('Tail', [0, 13, -7], ({ loft }) => {
    loft(pine, [10, 0, -6, 6, 5], [17, 0, -11, 8, 6], [21, 0, -13, 4, 3])
    loft(0x366768, [11, 0, -6, 5, 4], [18, 0, -8, 5, 4], [23, 0, -10, 2, 2])
  })
  part('Head', [0, 14, 5], (p) => {
    p.loft(wheat, [12, 0, 4, 10, 10], [17, 0, 7, 9, 8], [21, 0, 7, 7, 7])
    p.oval(russet, 0, 21, 7, 9, 9, 9)
    for (const [y, z] of [
      [25, 4.5],
      [26.4, 7],
      [25.3, 9.5],
    ])
      p.oval(red, 0, y, z, 2.6, 4, 3)
    eyes(p, 3.4, 21.8, p.voxel ? 11 : 10.1, 0.88)
    p.oval(red, 0, 17.8, 11, 3.1, 5, 3)
    p.loft(0xffbf32, [19, 0, 12, 2, 2], [20, 0, 12.5, 5, 6], [22, 0, 10.5, 3, 2])
  })
}

function cow(part: Part) {
  const patch = 0x302c35
  part('Body', [0, 17, 0], ({ oval }) => {
    oval(milk, 0, 17, 0, 17, 16, 32)
    oval(patch, 0, 19, -9, 17.6, 12.8, 13)
    oval(patch, 0, 20, 7, 17.5, 10.6, 10)
    oval(patch, 7.4, 15, -1, 3.3, 6, 7)
    oval(0xefae9e, 0, 10, -7, 8, 7, 9)
  })
  legs(part, { x: 5.4, front: 11, back: -11, top: 16, width: 4.9, coat: milk })
  part('Head', [0, 20, 13], (p) => {
    const { loft, oval } = p
    oval(milk, 0, 21, 16, 15, 15, 13)
    oval(patch, 4.6, 23, 19, 6.6, 9, 6.4)
    for (const s of sides) {
      oval(patch, 9 * s, 24, 15, 9, 4, 5)
      loft(0xe5c498, [26, 4 * s, 15, 4, 4], [29, 6 * s, 15, 3, 3], [32, 7 * s, 15, 0.8, 1])
    }
    eyes(p, 4, 22.4, 22.1, 1.13)
    oval(0xe99992, 0, 17.4, 21.4, 15, 8, 9)
    nostrils(p, 3.4, 18, 25.9, 0x743f44)
  })
  part('Tail', [0, 21, -14], ({ loft, oval }) => {
    loft(milk, [7, 0, -19, 1.8, 2], [17, 0, -18, 2, 2], [22, 0, -13, 2, 4])
    oval(patch, 0, 7, -19, 3.5, 6, 3.5)
  })
}

function sheep(part: Part) {
  const face = 0x665053,
    fleece = 0xfff3d9,
    tan = 0xe6cfaa
  part('Body', [0, 13, 0], ({ oval }) => {
    oval(tan, 0, 13, 0, 16, 16, 23)
    for (const z of [-7, 0, 7]) {
      oval(fleece, 0, 18, z, 13, 9, 10)
      for (const s of sides) oval(fleece, s * 5.3, 13, z, 9, 13, 10)
    }
  })
  legs(part, { x: 5, front: 7, back: -7, top: 11, width: 4, coat: face })
  part('Head', [0, 16, 9], (p) => {
    p.oval(face, 0, 16, 13, 12, 13, 11)
    for (const s of sides) {
      p.loft(face, [15, 10 * s, 12, 2, 3], [18, 8 * s, 12, 7, 5], [20, 5 * s, 12, 4, 4])
      p.oval(milk, 3 * s, 17, 18.1, 3.2, 3.6, 1.8)
      p.oval(fleece, 3.8 * s, 21.5, 13, 7, 6, 9)
    }
    p.oval(fleece, 0, 22, 15, 8, 7, 9)
    eyes(p, 3, 17, 18.8, 0.94)
    p.oval(hoof, 0, 13.4, 18, 8, 5, 5)
    p.oval(rose, 0, 14, 20.3, 3, 1.6, 1.5)
  })
  part('Tail', [0, 14, -11], ({ oval }) => oval(fleece, 0, 12, -12, 5, 8, 5))
}

function goat(part: Part) {
  const oat = 0xe9cf9a,
    cocoa = 0x715141
  part('Body', [0, 14, 0], ({ oval, loft }) => {
    oval(oat, 0, 14, 0, 12, 12, 23)
    loft(milk, [11, 0, 7, 9, 7], [19, 0, 10, 10, 10], [24, 0, 13, 7, 8])
  })
  legs(part, { x: 3.9, front: 8, back: -8, top: 14, width: 3.5, coat: oat, sock: cocoa })
  part('Head', [0, 21, 11], (p) => {
    p.loft(oat, [17, 0, 16, 7, 7], [21, 0, 14, 11, 13], [26, 0, 13, 11, 11], [28, 0, 13, 8, 7])
    for (const s of sides) {
      p.loft(cocoa, [25, 3 * s, 12, 3.6, 4], [31, 4 * s, 10, 3, 4], [35, 5 * s, 5, 1.2, 2])
      p.loft(cocoa, [23, 5 * s, 13, 5, 4], [25, 8 * s, 12, 7, 4], [27, 11 * s, 11, 2, 2])
    }
    p.loft(milk, [21, 0, 20, 2.6, 1.7], [26, 0, 18.3, 3, 1.7])
    eyes(p, 3.5, 23.5, p.voxel ? 19 : 18.6, 1)
    p.oval(milk, 0, 19, 19, 9, 5, 7)
    p.oval(hoof, 0, 20.1, 22, 4.5, 2, 2)
    p.loft(cocoa, [10, 0, 16, 1.4, 2], [16, 0, 18, 5, 4], [18, 0, 18, 4, 5])
  })
  part('Tail', [0, 16, -10], ({ loft }) =>
    loft(milk, [15, 0, -9, 3, 4], [19, 0, -13, 4, 5], [22, 0, -15, 2, 2]),
  )
}

function equine(part: Part, donkey: boolean) {
  const coat = donkey ? 0x958881 : 0x9e4a2c
  const mane = donkey ? 0x413b3e : 0x40262b
  const nose = donkey ? milk : 0x623a31
  const rise = donkey ? -4 : 0
  part('Body', [0, 20 + rise, 0], ({ oval, loft }) => {
    oval(coat, 0, 20 + rise, 0, 14, 14, 32)
    oval(coat, 0, 20 + rise, -10, 14.6, 15, 15)
    loft(
      coat,
      [16 + rise, 0, 10, 11, 10],
      [24 + rise, 0, 12, 12, 14],
      [32 + rise, 0, 17, 9, 10],
      [36 + rise, 0, 18, 8, 8],
    )
    loft(mane, [24 + rise, 0, 6, 3, 5], [31 + rise, 0, 10, 3.8, 6], [38 + rise, 0, 15, 3.2, 6])
  })
  legs(part, { x: 4.6, front: 11, back: -11, top: 20 + rise, width: 4.4, coat, sock: donkey ? mane : milk })
  part('Head', [0, 32 + rise, 17], (p) => {
    const { loft, oval, child } = p
    oval(coat, 0, 33 + rise, 20, 11, 12, 13)
    loft(coat, [24 + rise, 0, 26, 7, 8], [29 + rise, 0, 24, 9, 12], [36 + rise, 0, 21, 10, 11])
    if (!donkey) loft(milk, [26, 0, 30, 2, 1], [30, 0, 29.5, 2.7, 2], [36, 0, 26, 3, 2])
    oval(nose, 0, 25 + rise, 27, 10, 7, 10)
    nostrils(p, 2.65, 26 + rise, 31.6, ink)
    eyes(p, p.voxel ? 5 : 4.6, 33.4 + rise, 24.6, 1.1)
    for (const s of sides)
      child('Ear' + side(s), [3 * s, 37 + rise, 19], ({ loft }) => {
        const tip = (donkey ? 50 : 44) + rise
        loft(
          coat,
          [36 + rise, 3 * s, 19, 3, 4],
          [tip - 3, 5 * s, 18, donkey ? 5 : 3.5, 4],
          [tip, 5.5 * s, 18, 1, 1.5],
        )
        if (donkey)
          loft(
            0xde9785,
            [39 + rise, 3.5 * s, 20.8, 2, 1],
            [tip - 3, 5 * s, 20, 3, 1],
            [tip - 1, 5.5 * s, 19.4, 1, 1],
          )
      })
    loft(mane, [35 + rise, 0, 25, 2, 3], [38 + rise, 0, 22, 6, 9], [40 + rise, 0, 18, 4, 6])
  })
  part('Tail', [0, 24 + rise, -14], ({ loft }) => {
    if (donkey) {
      loft(coat, [6, 0, -21, 2, 2], [15, 0, -20, 2, 3], [21, 0, -15, 3, 5])
      loft(mane, [3, 0, -22, 3, 4], [7, 0, -21, 5, 5], [10, 0, -21, 2, 3])
    } else loft(mane, [3, 0, -23, 4, 5], [10, 0, -22, 6, 7], [21, 0, -19, 5, 7], [26, 0, -15, 4, 5])
  })
}

// [species, meters per design cell, draw]
export const recipes: Domestic[] = [
  ['cat', 0.015, cat],
  ['dog', 0.024, dog],
  ['rabbit', 0.011, rabbit],
  ['pig', 0.037, pig],
  ['chicken', 0.017, chicken],
  ['cow', 0.055, cow],
  ['sheep', 0.039, sheep],
  ['goat', 0.034, goat],
  ['horse', 0.05, (p) => equine(p, false)],
  ['donkey', 0.034, (p) => equine(p, true)],
]
