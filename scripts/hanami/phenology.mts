export interface Climate {latitude:number;warmth:number;shift:number}
// Hanami · CC0. Visual phenology for a temperate lowland Japanese park.
// Day 0 = 1 January. See docs/hanami/phenology.md for sources and assumptions.
const clamp = (v:number, lo:number, hi:number) => Math.max(lo, Math.min(hi, v))
const wrap = (d:number) => ((d % 365) + 365) % 365

function smooth(t:number) {
  const u = clamp(t, 0, 1)
  return u * u * (3 - 2 * u)
}

// Measure from the opening edge. Winter windows can end in the next year.
// The two cubic ramps have zero slope at all four knots.
// Only the two middle knots may coincide (a single peak).
function windowAt(day:number, a:number, b:number, c:number, d:number) {
  const t = wrap(day - a)
  return smooth(t / (b - a)) * smooth((d - a - t) / (d - c))
}

// Seed 0 is the reference specimen. Keep clonal cherries more synchronized.
function variation(seed:number, species:string) {
  if (!seed) return 0
  const salt = species === 'pine' ? 137 : species === 'oak' ? 83 : 29
  let h = Math.imul(seed ^ salt, 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h >>> 0) / 2147483648 - 1) * (species === 'sakura' ? 1.5 : 3)
}

export function phenology(species:string, day:number, climate:Partial<Climate> = {}, seed = 0) {
  if (species !== 'sakura' && species !== 'oak' && species !== 'pine')
    throw new RangeError('Expected sakura, oak or pine')
  const {latitude = 35.68, warmth = 0, shift = 0} = climate
  if (![day, latitude, warmth, shift, seed].every(Number.isFinite))
    throw new TypeError('Expected finite day, latitude, warmth, shift and seed')

  // These bounded offsets are art controls, calibrated only around Tokyo.
  // Manual positive shifts delay the entire scene, winter included.
  const north = clamp(latitude - 35.68, -10, 10)
  const spring = clamp(2.3 * north - 3.3 * warmth, -18, 18)
  const late = clamp(2.6 * warmth - 1.5 * north, -14, 14)
  const date = wrap(day) - wrap(shift)
  const tree = date - variation(seed, species)
  const s = tree - spring
  const a = tree - late
  const snow = clamp(.34 + .075 * north - .09 * warmth, 0, 1)
    * windowAt(date, 338 + late, 386, 392, 427 + spring)

  if (species === 'pine') {
    // Retain older cohorts. Only a fraction of needles turn over each year.
    return {
      buds: windowAt(s, 76, 98, 104, 123),
      flowers: 0,
      leaves: .86 + .14 * windowAt(tree, 102 + spring, 152 + spring, 265 + late, 352 + late),
      fruit: 0,
      autumn: 0,
      fall: .22 * windowAt(a, 265, 307, 314, 352),
      petals: 0,
      litter: .08 + .27 * windowAt(tree, 265 + late, 347 + late, 387 + late, 543 + spring),
      snow,
      fresh: windowAt(s, 101, 131, 139, 185),
      // Mature trees carry last year's developing seed cones and this
      // spring's pollen cones. The latter do not turn into the former.
      cones: windowAt(a, 230, 280, 305, 350),
      pollen: windowAt(s, 98, 115, 122, 143)
    }
  }

  if (species === 'oak') {
    return {
      buds: windowAt(s, 78, 97, 100, 115),
      flowers: .32 * windowAt(s, 99, 108, 110, 123),
      leaves: windowAt(tree, 98 + spring, 132 + spring, 318 + late, 364 + late),
      fruit: windowAt(a, 224, 286, 293, 314),
      autumn: windowAt(a, 296, 329, 354, 364),
      fall: windowAt(a, 318, 341, 341, 364),
      petals: 0,
      litter: windowAt(tree, 318 + late, 361 + late, 397 + late, 540 + spring),
      snow,
      fresh: windowAt(s, 98, 114, 123, 157),
      cones: 0,
      pollen: 0
    }
  }

  // Somei-yoshino grove with no compatible cherry pollen source.
  return {
    buds: windowAt(s, 60, 79, 81, 89),
    flowers: windowAt(s, 81, 89, 90, 102),
    leaves: windowAt(tree, 91 + spring, 119 + spring, 304 + late, 350 + late),
    fruit: 0,
    autumn: windowAt(a, 278, 318, 339, 350),
    fall: windowAt(a, 304, 327, 327, 350),
    petals: windowAt(s, 88, 94, 94, 102),
    litter: windowAt(tree, 304 + late, 347 + late, 380 + late, 509 + spring),
    snow,
    fresh: windowAt(s, 91, 107, 119, 148),
    cones: 0,
    pollen: 0
  }
}
