// SPDX-License-Identifier: MIT
import {sculpt} from '../../scripts/animals/domestic/shapes.mjs'

// Convenience adapter for fixed-proportion models built from named parts.
export function profile(species,category,surface,masks,draw,step,channels,patterns,paint) {
  const meters=r=>r.size*step
  return {species,category,surface,material:surface[0].toUpperCase()+surface.slice(1),
    masks,meters,channels,patterns,paint,
    build(r) {
      const voxel=r.style==='voxel'
      const root=sculpt(draw,voxel,meters(r))
      root.name='animal-'+(voxel?'voxel-':'')+species
      return root
    }
  }
}
