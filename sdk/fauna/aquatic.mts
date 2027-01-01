// SPDX-License-Identifier: MIT
import type { Part, Painter, Recipe, Masks } from './types.mjs'
// Original rigid variants. Measurements are in design cells, facing +Z.
// The koi is a static pose. The catalog's animated koi remains independent.
import { profile } from './rigid.mjs'
import { noise } from './noise.mjs'

const sides = [
  [-1, 'R'],
  [1, 'L'],
] as const
const eyes = { eye: 0x000000, glint: 0xffffff }
const fixed: Masks = { eye: 0x161523, glint: 0xfffdf0, iris: 0xffc94a, bill: 0xffb52a, foot: 0xe57a24 }
const plumage = {
  ...eyes,
  back: 0xff0000,
  chest: 0x00ff00,
  head: 0x0000ff,
  wing: 0xffff00,
  tail: 0xff00ff,
  bill: 0x00ffff,
  foot: 0x808080,
}
const scales = { ...eyes, body: 0xff0000, fin: 0x00ff00, tail: 0x0000ff }
const skin = { ...eyes, back: 0xff0000, belly: 0x00ff00, toe: 0x0000ff, iris: 0xff00ff }

// Mixing a shade from the palette keeps the feather and scale edges visible
// without introducing a separate material or changing the silhouettes.
function mix(a: number, b: number, t: number) {
  const channel = (shift: number) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t)
  return (channel(16) << 16) | (channel(8) << 8) | channel(0)
}

function duck(part: Part) {
  const m = plumage
  part('Body', [0, 8, 0], ({ oval, loft }) => {
    oval(m.back, 0, 8, 0, 12, 10, 20)
    oval(m.chest, 0, 9, 7, 11, 10, 9)
    loft(m.head, [10, 0, 7, 8, 7], [15, 0, 8, 6, 6], [18, 0, 9, 7, 7])
  })
  part('Tail', [0, 9, -8], ({ loft }) => {
    loft(m.tail, [7, 0, -7, 6, 5], [11, 0, -11, 8, 7], [14, 0, -14, 4, 3])
  })
  for (const [s, id] of sides) {
    part('Wing' + id, [5 * s, 11, 3], ({ loft }) => {
      loft(
        m.wing,
        [5.5, 5 * s, -1, 2, 7],
        [8, 6 * s, -3, 4, 16],
        [11, 5 * s, -2, 4, 15],
        [13, 4 * s, 0, 2, 8],
      )
    })
    part('Leg' + id, [3 * s, 6, 1], ({ slab, loft }) => {
      slab(m.foot, 3 * s, 3.5, 1, 2, 6, 2)
      loft(m.foot, [0, 3 * s, 3, 5, 7], [1, 3 * s, 3, 5, 7], [2, 3 * s, 1, 2, 2])
    })
  }
  part('Head', [0, 16, 8], ({ oval, loft, voxel }) => {
    oval(m.head, 0, 18, 9, 10, 9, 10)
    loft(m.bill, [15, 0, 15, 5, 6], [16, 0, 16, 7, 9], [17.5, 0, 14, 6, 6])
    for (const [s] of sides) {
      oval(m.eye, voxel ? 4.5 * s : 4 * s, 19, voxel ? 13.5 : 12.7, 2.3, 2.5, 2.3)
      if (!voxel) oval(m.glint, 4.35 * s, 19.4, 13.55, 0.64, 0.64, 0.64)
    }
  })
}

function feathers(r: Recipe): Painter {
  const [back, head, breast, bar] = r.palette.map((v) => parseInt(v.slice(1), 16))
  const mallard = r.pattern === 'mallard'
  const shadow = mix(back, 0x141625, 0.54)
  const pearl = 0xfff5da
  return (mask, x, y, z) => {
    if (Object.hasOwn(fixed, mask)) return fixed[mask]
    if (mask === 'chest') return breast
    if (mask === 'head') {
      if (y < 14.9) return pearl
      if (!mallard && ((Math.abs(x) > 3 && Math.abs(y - 18.6) < 1 && z < 9.5) || (y > 19 && z > 13)))
        return pearl
      return head
    }
    if (mask === 'tail') return z < -11 ? shadow : pearl
    const variation = noise(x / 3, y / 3, z / 3, r.seed)
    if (mask === 'wing') {
      if (z < -7.5) return shadow
      if (z < -2 && y > 7 && y < 9.6) return bar
      if (z < -2 && y >= 9.6 && y < 10.5) return pearl
      if (!mallard && z > 2 && y < 10.5) return breast
    }
    // Overlapping feather rows with scalloped dark edges.
    const quill = z + 0.48 * Math.cos(2.3 * y) + variation
    const fringe = Math.cos(quill * 2.1) > 0.68
    return mix(back, shadow, fringe ? 0.54 : variation * 0.33)
  }
}

function koi(part: Part) {
  const m = scales
  part('Body', [0, 7, 0], ({ loft, oval }) => {
    loft(m.body, [1, 0, 2, 4, 10], [3, 0, 2, 8, 18], [7, 0, 1, 10, 24], [11, 0, 1, 8, 18], [13, 0, 1, 4, 10])
    oval(m.body, 0, 7, -9, 5, 6, 9)
    loft(m.fin, [11, 0, -2, 2, 12], [14, 0, -4, 1.6, 9], [16, 0, -6, 1, 3])
  })
  part('Head', [0, 7, 8], ({ oval, voxel }) => {
    oval(m.body, 0, 7, 10, 9, 9, 11)
    for (const [s] of sides) {
      oval(m.eye, voxel ? 4.5 * s : 4 * s, 8, 13, 2.2, 2.4, 2.5)
      if (!voxel) oval(m.glint, 4.5 * s, 8.4, 13.9, 0.64, 0.64, 0.64)
    }
  })
  for (const [s, id] of sides) {
    part('Fin' + id, [4 * s, 5, 4], ({ loft }) => {
      loft(m.fin, [2, 9 * s, 0, 2, 5], [4, 7 * s, 2, 6, 8], [6, 4 * s, 4, 3, 5])
    })
  }
  part('Tail', [0, 7, -12], ({ loft }) => {
    loft(
      m.tail,
      [0, 0, -19, 1.5, 3],
      [5, 0, -16, 2, 8],
      [7, 0, -14, 2.6, 7],
      [9, 0, -16, 2, 8],
      [14, 0, -19, 1.5, 3],
    )
  })
}

function scalePattern(r: Recipe): Painter {
  const [base, patch, ink, fin] = r.palette.map((v) => parseInt(v.slice(1), 16))
  const showa = r.pattern === 'showa'
  return (mask, x, y, z) => {
    if (Object.hasOwn(fixed, mask)) return fixed[mask]
    if (mask !== 'body') {
      const stripe = mask === 'tail' ? y + z * 0.14 : x + z * 0.4
      return Math.cos(stripe * 3) > 0.58 ? mix(fin, ink, 0.23) : fin
    }
    const field = noise(x / 7, y / 8, z / 6, r.seed)
    const t = showa ? (field > 0.58 ? patch : field < 0.435 ? ink : base) : field > 0.58 ? patch : base
    if (z > 9 || y < 3) return t
    // Stagger the scale borders around the flanks, meeting on the underside.
    const v = z / 2.6,
      row = Math.floor(v)
    const u = (Math.atan2(x, y - 7) * 6) / Math.PI + 0.5 * (row % 2)
    const radial = 2 * (u - Math.round(u))
    const lip = 0.16 + 0.58 * Math.sqrt(1 - radial * radial)
    return Math.abs(v - row - lip) < 0.1 ? mix(t, ink, 0.38) : mix(t, 0xffffff, 0.05)
  }
}

function frog(part: Part) {
  const m = skin
  part('Body', [0, 6, 0], ({ oval }) => {
    oval(m.back, 0, 6, -1, 13, 10, 16)
    oval(m.belly, 0, 5, 1, 12, 9, 14)
  })
  part('Head', [0, 7, 3], ({ oval, voxel }) => {
    oval(m.belly, 0, 6, 7, 15, 5, 10)
    oval(m.back, 0, 9, 7, 16, 6, 11)
    for (const [s] of sides) {
      oval(m.back, 5 * s, 12, 8, 6, 6, 6)
      oval(m.iris, 5 * s, 12, 10, 5, 5, 4)
      oval(m.eye, 5 * s, 12, 12, voxel ? 4 : 3.7, 2, 2)
      if (!voxel) oval(m.glint, 5 * s + 0.55, 12.55, 12.8, 0.8, 0.8, 0.8)
    }
  })
  for (const [s, id] of sides) {
    part('Hind' + id, [5 * s, 6, -4], ({ oval, slab }) => {
      oval(m.back, 7 * s, 5, -4, 8, 9, 12)
      slab(m.toe, 8 * s, 1, -7, 6, 2, 8)
    })
    part('Fore' + id, [5 * s, 7, 5], ({ loft, slab }) => {
      loft(m.back, [1, 7 * s, 6, 3, 3], [4, 7 * s, 4, 4, 4], [8, 5 * s, 5, 3, 4])
      slab(m.toe, 7 * s, 1, 8, 5, 2, 6)
      for (const i of [-1, 1]) slab(m.toe, 7 * s + i * 1.7, 0.6, 11, 1.7, 1.2, 3)
    })
  }
}

function freckles(r: Recipe): Painter {
  const [base, mark, belly, toe] = r.palette.map((v) => parseInt(v.slice(1), 16))
  const tree = r.pattern === 'treefrog'
  return (mask, x, y, z) => {
    if (Object.hasOwn(fixed, mask)) return fixed[mask]
    if (mask === 'toe') return toe
    if (mask === 'belly') return belly
    const n = noise(x / 3.2, y / 3, z / 3.2, r.seed)
    if (!tree) return n > 0.57 || (Math.abs(x) > 5 && y > 8 && y < 10) ? mark : base
    if (Math.abs(x) > 4 && y > 6.4 + n && y < 8 + n && z > -5) return mark
    return n > 0.68 ? mark : mix(base, mark, n * 0.23)
  }
}

const dove = { ...plumage, iris: 0x008080, cere: 0x808000 }
function pigeon(part: Part) {
  const m = dove
  part('Body', [0, 9, 0], ({ loft, oval }) => {
    oval(m.back, 0, 9, 0, 12, 11, 18)
    loft(m.chest, [6, 0, 5, 8, 7], [10, 0, 6, 11, 9], [14, 0, 6, 9, 8], [19, 0, 8, 6, 6])
  })
  part('Head', [0, 17, 7], ({ oval, loft, voxel }) => {
    oval(m.head, 0, 19, 8, 9, 8, 9)
    loft(m.bill, [17, 0, 14, 2, 4], [18, 0, 13, 3, 7], [19, 0, 12, 3, 4])
    oval(m.cere, 0, 19, 12.5, 3, 2, 3)
    for (const [s] of sides) {
      oval(m.iris, 4 * s, 20, 10, 2.8, 3, 3.2)
      oval(m.eye, 4.5 * s, 20, voxel ? 11 : 10.7, 2, 2, 2)
      if (!voxel) oval(m.glint, 5 * s, 20.36, 11.4, 0.53, 0.53, 0.53)
    }
  })
  part('Tail', [0, 9, -7], ({ loft }) => {
    loft(m.tail, [7, 0, -14, 6, 7], [8, 0, -12, 7, 14], [10, 0, -9, 5, 10])
  })
  for (const [s, id] of sides) {
    part('Wing' + id, [5 * s, 11, 3], ({ loft }) => {
      loft(m.wing, [6, 5 * s, 0, 2, 9], [8, 6 * s, -3, 4, 19], [11, 6 * s, -2, 4, 17], [14, 4 * s, -1, 3, 11])
    })
    part('Leg' + id, [3 * s, 6, 0], ({ slab }) => {
      slab(m.foot, 3 * s, 3.5, 0, 2, 6, 2)
      slab(m.foot, 3 * s, 0.7, 1, 2, 1.4, 6)
      for (const k of [-1, 1]) slab(m.foot, 3 * s + k, 0.65, 2, 1.3, 1.3, 4)
    })
  }
}

function wingBars(r: Recipe): Painter {
  const [ash, ink, neck, breast] = r.palette.map((v) => parseInt(v.slice(1), 16))
  const checker = r.pattern === 'checker'
  return (mask, x, y, z) => {
    if (mask === 'bill') return 0x353140
    if (mask === 'cere') return 0xfff3e5
    if (mask === 'foot') return 0xc25368
    if (Object.hasOwn(fixed, mask)) return fixed[mask]
    const n = noise(x / 2.6, y / 2.6, z / 2.6, r.seed)
    if (mask === 'head') return mix(ink, ash, 0.36)
    if (mask === 'chest') {
      if (y > 14 + n) return neck
      if (y > 10 + n) return breast
      return mix(ash, breast, 0.24)
    }
    if (mask === 'tail') return z < -14 ? ink : mix(ink, ash, 0.37)
    if (mask === 'wing') {
      const q = z - 0.68 * (y - 9) + n
      if (q < -8) return mix(ink, ash, 0.18)
      if (Math.abs(q + 5.8) < 0.85 || Math.abs(q + 2) < 0.86) return ink
      if (checker && Math.cos(z * 1.86 + Math.sin(y * 2) + n) + Math.sin(y * 2.2) > 0.42) return ink
    }
    return mix(ash, ink, Math.floor(n * 5) * 0.026)
  }
}

const carapace = {
  ...eyes,
  shell: 0xff0000,
  rim: 0x00ff00,
  belly: 0x0000ff,
  leg: 0xffff00,
  head: 0xff00ff,
  iris: 0x00ffff,
  tail: 0x808080,
}
function turtle(part: Part) {
  const m = carapace
  part('Body', [0, 6, 0], ({ oval, loft }) => {
    oval(m.belly, 0, 4, 0, 16, 5, 19)
    loft(m.rim, [4, 0, 0, 17, 20], [5, 0, 0, 19, 23], [6, 0, 0, 19, 23])
    loft(m.shell, [5.8, 0, 0, 18, 22], [9, 0, 0, 16, 19], [12, 0, 0, 10, 13], [13, 0, 0, 5, 7])
  })
  part('Head', [0, 5, 8], ({ oval, loft, voxel }) => {
    loft(m.head, [3, 0, 9, 5, 6], [6, 0, 11, 5, 8], [8, 0, 12, 4, 5])
    oval(m.head, 0, 7, 13, 8, 7, 9)
    for (const [s] of sides) {
      oval(m.iris, 3.4 * s, 8, 15, 2.6, 3, 3)
      oval(m.eye, 4 * s, 8, 16, 2, 2, 2)
      if (!voxel) oval(m.glint, 4.28 * s, 8.4, 16.75, 0.61, 0.61, 0.61)
    }
  })
  part('Tail', [0, 4, -8], ({ loft }) => loft(m.tail, [2, 0, -14, 1, 2], [4, 0, -10, 3, 7], [5, 0, -8, 2, 3]))
  for (const [s, id] of sides)
    for (const front of [false, true]) {
      const q = front ? 1 : -1
      part((front ? 'Fore' : 'Hind') + id, [6 * s, 5, q * 6], ({ loft }) => {
        loft(
          m.leg,
          [0, 9 * s, 8 * q, 4, 5],
          [2, 9 * s, 8 * q, 5, 6],
          [5, 7 * s, 6 * q, 5, 5],
          [6, 6 * s, 6 * q, 4, 4],
        )
      })
    }
}

function scutes(r: Recipe): Painter {
  const [shell, seam, skin, stripe] = r.palette.map((v) => parseInt(v.slice(1), 16))
  const star = r.pattern === 'star'
  return (mask, x, y, z) => {
    if (Object.hasOwn(fixed, mask)) return fixed[mask]
    if (mask === 'belly') return mix(stripe, shell, 0.25)
    if (mask === 'head' && !star && y > 7 && y < 8.8 && z < 13.5 && Math.abs(x) > 2.7) return 0xc84b32
    if (mask !== 'shell' && mask !== 'rim') {
      const detail = y + 0.2 * z + 0.5 * Math.cos(x * 1.2)
      return Math.cos(detail * 2.5) > 0.68 ? stripe : skin
    }
    // Stagger the central and lateral columns of plates. Local distances
    // give each scute its own border, growth rings and optional radial rays.
    const col = Math.round(x / 4.5)
    const row = Math.round((z - 2.7 * (col % 2)) / 5.4)
    const u = (x - col * 4.5) / 2.25,
      v = (z - 2.7 * (col % 2) - row * 5.4) / 2.7
    const edge = Math.max(Math.abs(u), Math.abs(v), 0.62 * (Math.abs(u) + Math.abs(v)))
    if (edge > 0.84) return seam
    const n = noise(col, row, 2, r.seed)
    if (mask === 'rim') return edge > 0.64 ? seam : stripe
    if (star && (Math.cos(7 * Math.atan2(v, u) + n) > 0.62 || edge < 0.28)) return stripe
    if (!star && Math.abs(edge - 0.57) < 0.085) return mix(shell, stripe, 0.65)
    return mix(shell, seam, 0.29 * n)
  }
}

export const aquatic = [
  profile(
    'duck',
    'Birds',
    'feathers',
    plumage,
    duck,
    0.016,
    ['Back', 'Head', 'Chest', 'Wing bar'],
    {
      mallard: ['#c5bcad', '#136553', '#964639', '#4655b6'],
      harlequin: ['#7292af', '#323f50', '#ae5027', '#ffffff'],
    },
    feathers,
  ),
  profile(
    'koi',
    'Fish',
    'scales',
    scales,
    koi,
    0.0164,
    ['Base', 'Patch', 'Scales', 'Fins'],
    {
      showa: ['#fff4e0', '#ed461d', '#252532', '#ffdfad'],
      yamabuki: ['#f9b528', '#ffdd6c', '#ae4c11', '#ffefb0'],
    },
    scalePattern,
  ),
  profile(
    'frog',
    'Pond life',
    'skin',
    skin,
    frog,
    0.004,
    ['Skin', 'Marking', 'Belly', 'Toes'],
    {
      treefrog: ['#79ba41', '#24673d', '#fff2b9', '#f19331'],
      dart: ['#257cdc', '#182348', '#6cb7ef', '#132341'],
    },
    freckles,
  ),
  profile(
    'pigeon',
    'Birds',
    'feathers',
    dove,
    pigeon,
    0.0093,
    ['Back', 'Bars', 'Neck', 'Breast'],
    {
      barred: ['#a3aab7', '#252637', '#287868', '#744567'],
      checker: ['#d8bcae', '#713f32', '#53486c', '#954e41'],
    },
    wingBars,
  ),
  profile(
    'turtle',
    'Pond life',
    'scales',
    carapace,
    turtle,
    0.0095,
    ['Shell', 'Seams', 'Skin', 'Stripes'],
    {
      slider: ['#829842', '#304423', '#536940', '#edd361'],
      star: ['#463126', '#211b1c', '#735540', '#ffc95c'],
    },
    scutes,
  ),
]
