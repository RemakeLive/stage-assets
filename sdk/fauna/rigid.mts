// SPDX-License-Identifier: MIT
import type { Masks, Shape, Draw, ProfileInput, Patterns } from './types.mjs'
import { sculpt } from '../../scripts/animals/domestic/shapes.mjs'

// Convenience adapter for fixed-proportion models built from named parts.
export function profile(
  species: string,
  category: string,
  surface: string,
  masks: Masks,
  draw: Draw,
  step: number,
  channels: string[],
  patterns: Patterns,
  paint: ProfileInput['paint'],
): ProfileInput {
  const meters = (r: Shape) => r.size * step
  return {
    species,
    category,
    surface,
    material: surface[0].toUpperCase() + surface.slice(1),
    masks,
    meters,
    channels,
    patterns,
    paint,
    build(r) {
      const voxel = r.style === 'voxel'
      const root = sculpt(draw, voxel, meters(r))
      root.name = 'animal-' + (voxel ? 'voxel-' : '') + species
      return root
    },
  }
}
