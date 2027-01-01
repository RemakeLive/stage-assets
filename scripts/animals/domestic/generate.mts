// SPDX-License-Identifier: MIT
import { Mesh, Box3, Vector3 } from 'three'
import { serialize, sha256 } from '../../../sdk/shared/export.mjs'
import { recipes } from './recipes.mjs'
import { sculpt } from './shapes.mjs'

export function domesticPack() {
  return recipes.flatMap(([species, meters, draw]) =>
    [false, true].map((voxel) => {
      const id = (voxel ? 'voxel-' : '') + 'animal-' + species
      const name = species === 'chicken' ? 'Chicken (hen)' : species[0].toUpperCase() + species.slice(1)
      const style = voxel ? 'Voxel / Block world' : 'Village / Low poly'
      return { id, name, species, style, meters, build: () => sculpt(draw, voxel, meters) }
    }),
  )
}

export async function generateDomestic({
  id,
  name,
  species,
  style,
  meters,
  build,
}: ReturnType<typeof domesticPack>[number]) {
  const model = build()
  model.name = id
  const size = new Box3()
    .setFromObject(model, true)
    .getSize(new Vector3())
    .toArray()
    .map((v) => +v.toFixed(3))
  let triangles = 0,
    draws = 0
  model.traverse((o) => {
    if (o instanceof Mesh) {
      if (!o.geometry.index) throw new Error(o.name + ' must be indexed')
      draws++
      triangles += o.geometry.index.count / 3
    }
  })
  const glb = await serialize(model)
  const entry = {
    id,
    name,
    category: 'Animals',
    style,
    species,
    unit: 'meter',
    metersPerUnit: 1,
    ...(style.startsWith('Voxel') ? { voxelSize: meters } : {}),
    license: 'CC0-1.0',
    model: id + '.glb',
    preview: id + '.webp',
    bytes: glb.length,
    triangles,
    draws,
    size,
    sha256: sha256(glb),
  }
  return { entry, glb }
}
