// SPDX-License-Identifier: MIT
import type { ProfileInput } from './types.mjs'
import { anatomy, masks, proportions } from '../pets/anatomy.mjs'
import { makeCoat } from '../pets/coat.mjs'
import { coats, shapes, options, presets } from '../pets/recipes.mjs'

// The pre-existing shape controls and palette tables are profile data.
// Keep their ordering, defaults, material name and design coordinates intact.
export const companions: ProfileInput[] = Object.keys(coats).map((species) => ({
  species,
  category: 'Pets',
  surface: 'fur',
  material: 'Coat',
  channels: ['Base', 'Marking', 'Accent', 'Bib'],
  masks,
  patterns: coats[species],
  shapes: shapes[species],
  options,
  presets: presets.filter((p) => p.species === species),
  patternLabels: { spots: 'Dalmatian' },
  fixedSeed: ['white', 'black', 'grey', 'siamese', 'tuxedo', 'solid'],
  inactive: {
    white: [1, 2, 3],
    black: [1, 2, 3],
    grey: [1, 2, 3],
    solid: [1, 2, 3],
    tuxedo: [2],
    spots: [2],
    bicolor: [2],
  },
  meters: (r) => proportions(r).meters,
  build: anatomy,
  paint: makeCoat,
}))
