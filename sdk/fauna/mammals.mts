// SPDX-License-Identifier: MIT
import type { Masks, Patterns, Part, Domestic, Sculptor, Recipe } from './types.mjs'
type FurSampler = (
  mask: string,
  x: number,
  y: number,
  z: number,
  r: Recipe,
  palette: number[],
) => number | undefined
import { recipes } from '../../scripts/animals/domestic/recipes.mjs'
import { profile } from './rigid.mjs'
import { arcSampler } from './arc.mjs'
import { noise, hash } from './noise.mjs'

// Preserve the original farm silhouettes, joint transforms and region labels.
// The old recipe's fixed pigments are identifiers only, never user colors.
const details = { eye: 0x292332, glint: 0xffffff, hoof: 0x44323a }
function fur(
  [species, unit, draw]: Domestic,
  masks: Masks,
  channels: string[],
  patterns: Patterns,
  sample: FurSampler,
) {
  return profile(
    species,
    species === 'deer' ? 'Wildlife' : 'Farm',
    'fur',
    masks,
    draw,
    unit,
    channels,
    patterns,
    (r) => {
      const palette = r.palette.map((hex) => parseInt(hex.slice(1), 16))
      return (mask, x, y, z) => sample(mask, x, y, z, r, palette) ?? masks[mask]
    },
  )
}

// Offset rows of broken spots in a surface's longitudinal profile.
// In design cells so a larger animal keeps the same markings.
function spotted(y: number, z: number, seed: number) {
  const row = Math.floor(y / 3)
  const t = z / 4 + (row & 1) * 0.5
  const col = Math.floor(t)
  const dy = y - 3 * row - 1.5 + 0.9 * (hash(col, row, 1, seed) - 0.5)
  const dz = 4 * (t - col) - 2 + 1.5 * (hash(col, row, 2, seed) - 0.5)
  return dy * dy + 0.76 * dz * dz < 0.38 + 0.92 * hash(col, row, 3, seed)
}

// The catalog sculptors mark patches with fixed pigments. Resolve each primitive
// before voxelization or vertex merging, so face IDs survive joint overlap.
// Retain the original parts and pivots. Replace raised markings with paint.
const regions = { leg: 0x00ff00, ear: 0x0000ff, face: 0xff0000, tail: 0xff00ff }
function isRecipe(value: unknown): value is Domestic {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    typeof value[0] === 'string' &&
    typeof value[1] === 'number' &&
    typeof value[2] === 'function'
  )
}
function farm(species: string, masks: Masks): Domestic {
  const selected: unknown = recipes.find(([id]) => id === species)
  if (!isRecipe(selected)) throw Error('Missing domestic recipe ' + species)
  const [, unit, draw] = selected
  function layers(name: string, paint: (tools: Sculptor) => void): (tools: Sculptor) => void {
    return (tools) => {
      function wrap<T extends (number | number[])[]>(primitive: (color: number, ...args: T) => void) {
        return (pigment: number, ...args: T) => {
          if (name === 'Body' && pigment === masks.patch) return
          if (name === 'Head' && pigment === masks.blaze) return
          if (name === 'Head' && pigment === masks.patch) {
            // Cow ear ovals come in a pair. Drop the off-centre raised cheek.
            if (Math.abs(Number(args[0])) < 8) return
            pigment = regions.ear
          } else if (name === 'Tail') pigment = regions.tail
          else if (name.startsWith('Ear')) pigment = regions.ear
          else if (name === 'Head' && pigment === masks.coat) pigment = regions.face
          else if (/^(Fore|Hind)/.test(name) && pigment !== details.hoof) pigment = regions.leg
          else if (
            name === 'Head' &&
            pigment === details.eye &&
            Object.is(primitive, tools.slab) &&
            Number(args[1]) < 30 &&
            species === 'horse'
          )
            pigment = masks.nostril
          primitive(pigment, ...args)
        }
      }
      paint({
        ...tools,
        oval: wrap(tools.oval),
        loft: wrap(tools.loft),
        slab: wrap(tools.slab),
        child: (id, pivot, fn) => tools.child(id, pivot, layers(id, fn)),
      })
    }
  }
  return [species, unit, (part) => draw((name, pivot, fn) => part(name, pivot, layers(name, fn)))]
}

const horseLabels = {
  ...details,
  ...regions,
  coat: 0x9e4a2c,
  mane: 0x40262b,
  muzzle: 0x623a31,
  nostril: 0x221927,
}
const horseLeg = arcSampler([
  [4.6, 0, -11],
  [4.6, 6.8, -13.112],
  [4.6, 13.2, -9.7328],
  [4.6, 20, -11],
])
const horse = fur(
  farm('horse', { ...horseLabels, blaze: 0xfff5df }),
  horseLabels,
  ['Base', 'Markings', 'Mane', 'Blaze'],
  {
    pinto: ['#a7512d', '#fff2d9', '#402631', '#fff9e8'],
    appaloosa: ['#795037', '#ffe8c2', '#342328', '#e6be92'],
    bay: ['#965130', '#292020', '#302226', '#fffae7'],
    chestnut: ['#a4542f', '#79371f', '#c07943', '#fff4db'],
  },
  (mask, x, y, z, r, [base, mark, mane, blaze]) => {
    const points = r.pattern === 'bay' || r.pattern === 'chestnut'
    if (mask === 'mane' || mask === 'tail') return mane
    if (mask === 'ear') return points && y > 41 ? mark : base
    if (mask === 'face') {
      const width = 0.7 + hash(16, 0, 0, r.seed)
      return z > 24 && Math.abs(x) < width * (1 - 0.05 * (y - 33)) ? blaze : base
    }
    if (mask === 'leg') {
      const t = z < 0 ? horseLeg(Math.abs(x), y, z) : y / 20
      const sock = hash(Math.sign(x), Math.sign(z), 10, r.seed)
      if (t < (points ? (sock < 0.44 ? 0 : 0.13 + sock * 0.2) : 0.36)) return blaze
      return points && t < 0.48 ? mark : base
    }
    if (mask !== 'coat') return
    if (points || y > 31 || z > 17) return base
    const d = noise(x / 7, y / 8, z / 8, r.seed)
    if (r.pattern === 'appaloosa') {
      const blanket = z < -1 + (d - 0.5) * 9 && y > 15 + (d - 0.5) * 6
      return blanket && !spotted(y, z, r.seed) ? mark : base
    }
    return 0.77 * d + 0.23 * noise(x / 3, y / 3, z / 3, r.seed) > 0.53 ? mark : base
  },
)

const cowLabels = {
  ...details,
  ...regions,
  coat: 0xfff5df,
  horn: 0xe5c498,
  udder: 0xefae9e,
  muzzle: 0xe99992,
  nostril: 0x743f44,
}
const cowTail = arcSampler([
  [0, 22, -13],
  [0, 17, -18],
  [0, 7, -19],
  [0, 4, -19],
])
const cow = fur(
  farm('cow', { ...cowLabels, patch: 0x302c35 }),
  cowLabels,
  ['Base', 'Patches', 'Ears', 'Socks'],
  {
    holstein: ['#fff8e6', '#282731', '#463232', '#f9e9d5'],
    belted: ['#9b4827', '#ffeed9', '#71301e', '#643820'],
    'red-pied': ['#fbf3e6', '#a44b2b', '#77351b', '#fbf3e6'],
  },
  (mask, x, y, z, r, [base, mark, ears, socks]) => {
    if (mask === 'ear') return ears
    if (mask === 'tail') return cowTail(x, y, z) > 0.78 ? ears : base
    if (mask === 'leg') return y < 6.5 ? socks : base
    if (mask === 'face') return Math.abs(x) < 2.5 + 0.3 * (y - 21) || y < 18 ? base : mark
    if (mask !== 'coat') return
    if (r.pattern === 'red-pied') {
      // Signed X breaks mirror symmetry. Phases stay fixed in the rest frame.
      const u = x / 8.5,
        v = (y - 17) / 8,
        f = z / 16
      const phase = (i: number) => 2 * Math.PI * hash(i, 0, 0, r.seed)
      const field =
        Math.sin(5 * f + 1.35 * u + phase(0)) +
        0.72 * Math.cos(3 * v + 2 * u + phase(1)) +
        0.46 * Math.sin(7 * u + 2 * f - 4 * v + phase(2)) +
        0.18 * Math.cos(12 * f + 9 * v + phase(3))
      return field > 0.12 ? mark : base
    }
    const d = noise(x / 6, y / 6, z / 7, r.seed)
    if (r.pattern === 'belted') return Math.abs(z + 1) < 4 + 3 * d ? mark : base
    return 0.8 * d + 0.2 * noise(x / 4, y / 4, z / 3, r.seed) > 0.5 ? mark : base
  },
)

// The original forest recipe uses overlapping fractional boxes and lifted
// spot geometry. This grid adaptation leaves the spots entirely to the atlas.
const buck = {
  ...details,
  ...regions,
  nose: 0x221927,
  coat: 0xbb6939,
  throat: 0xffedcf,
  antler: 0x613b2a,
  neck: 0xcd8150,
}
function deerForm(part: Part) {
  const { coat, throat, antler, neck, hoof, eye, glint } = buck
  const side = (s: number) => (s > 0 ? 'Left' : 'Right')
  part('Body', [0, 20, 0], ({ oval }) => {
    oval(coat, 0, 21, 0, 11, 12, 28)
    oval(throat, 0, 21, -12, 8, 9, 6)
  })
  for (const s of [-1, 1])
    for (const front of [true, false]) {
      const x = 3 * s,
        z = front ? 9 : -9,
        k = front ? 0 : 1.5
      part((front ? 'Foreleg' : 'Hindleg') + side(s), [x, 21, z], ({ loft, slab }) => {
        loft(
          regions.leg,
          [1.5, x, z, 1.9, 2],
          [7, x, z - k, 2.1, 2.2],
          [11, x, z + k, 2.5, 3],
          [17, x, z, 4.5, front ? 5 : 7],
          [22, x, z, 4.9, front ? 5 : 7],
        )
        slab(hoof, x, 1, z + 0.4, 2.4, 2, 3.3)
      })
    }
  part('Neck', [0, 22, 9], ({ loft }) => {
    loft(neck, [19, 0, 9, 9, 10], [27, 0, 12, 7, 8], [33, 0, 14, 6, 6])
    loft(throat, [22, 0, 13.5, 3, 2], [27, 0, 15.5, 4, 2], [31, 0, 16, 2.5, 2])
  })
  part('Head', [0, 32, 14], ({ oval, loft, slab, voxel }) => {
    oval(regions.face, 0, 33, 14, 8, 8, 9)
    oval(regions.face, 0, 31, 18, 5.8, 4.6, 6.6)
    oval(buck.nose, 0, 31.6, 21, 3.4, 2.1, 2.2)
    for (const s of [-1, 1]) {
      if (voxel) slab(eye, 3 * s, 34, 18, 2, 2, 2)
      else {
        oval(eye, 2.9 * s, 33.7, 17.7, 1.65, 2.05, 1.7)
        oval(glint, 2.9 * s + 0.1, 34, 18.45, 0.45, 0.5, 0.4)
      }
      loft(regions.ear, [34, 3 * s, 14, 2, 3], [36, 5 * s, 13.5, 4, 3], [38, 7 * s, 13, 1, 1.5])
      loft(
        antler,
        [35, 1.5 * s, 14, 2, 2],
        [39, 3 * s, 13, 2, 2],
        [42, 5 * s, 12, 1.6, 2],
        [45, 7 * s, 10, 1, 1.3],
      )
      loft(antler, [38, 3 * s, 13, 1.6, 2], [42, 3 * s, 16, 1, 1.3])
      loft(antler, [41, 5 * s, 12, 1.6, 2], [44, 5 * s, 14, 1, 1.3])
    }
  })
  part('Tail', [0, 23, -12], ({ loft }) =>
    loft(regions.tail, [22, 0, -12, 3, 4], [25, 0, -15, 3, 4], [27, 0, -16, 1, 2]),
  )
}

const deer = fur(
  ['deer', 0.04, deerForm],
  buck,
  ['Base', 'Markings', 'Neck', 'Throat'],
  {
    fallow: ['#b7612b', '#fff7d8', '#ce8146', '#fff0d4'],
    winter: ['#887064', '#4c3e39', '#66504a', '#e7d3b5'],
    summer: ['#ad673d', '#613b2d', '#885339', '#f3e5cc'],
  },
  (mask, x, y, z, r, [base, mark, neck, throat]) => {
    if (mask === 'tail') return y < 24 ? throat : neck
    if (mask === 'ear') return y > 36 ? mark : neck
    if (mask === 'leg') return y < 9 ? neck : base
    if (mask === 'face') return y < 31 && z > 16 ? throat : neck
    if (mask === 'neck') return neck
    if (mask === 'throat') return throat
    if (mask !== 'coat') return
    if (r.pattern === 'summer') return y > 24.7 ? neck : base
    if (r.pattern === 'fallow') return y > 17 && z < 11 && spotted(y, z, r.seed) ? mark : base
    return y > 23 + 4 * (noise(x / 5, y / 5, z / 5, r.seed) - 0.5) ? mark : base
  },
)

deer.fixedSeed = ['summer']

export const mammals = [horse, cow, deer]
