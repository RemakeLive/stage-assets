// SPDX-License-Identifier: MIT
// Compatibility names only. Old and new callers share the exact functions.
import { getProfile } from '../fauna/index.mjs'
import { coats as legacy } from './recipes.mjs'
export {
  createVariant as createPet,
  generateVariant as generatePet,
  normalize,
  sha256,
} from '../fauna/index.mjs'
const pets = Object.keys(legacy).map(getProfile)
export const coats = Object.fromEntries(pets.map((p) => [p.species, p.patterns]))
export const shapes = Object.fromEntries(pets.map((p) => [p.species, p.shapes]))
export const options = pets[0].options
export const presets = pets.flatMap((p) => p.presets)
