// SPDX-License-Identifier: MIT
export type {
  Style,
  Resolution,
  Palette,
  Masks,
  Patterns,
  Shape,
  Recipe,
  RecipeInput,
  Repaint,
  Preset,
  Painter,
  Profile,
  ProfileInput,
  CatalogEntry,
  Variant,
  Geometry,
} from './types.mjs'
import { createRegistry } from './registry.mjs'
import { companions } from './companions.mjs'
import { mammals } from './mammals.mjs'
import { aquatic } from './aquatic.mjs'
import { pond } from './pond.mjs'

export { arcSampler } from './arc.mjs'
export { createRegistry, sha256 } from './registry.mjs'
export const { profiles, presets, getProfile, normalize, createVariant, generateVariant } = createRegistry([
  ...companions,
  ...mammals,
  ...aquatic,
  ...pond,
])
