// SPDX-License-Identifier: MIT
import { shapes } from './shapes.mjs'
import { deer, canine, bear, squirrel, raccoon, hedgehog } from './forest.mjs'
import { elephant, giraffe, zebra, lion } from './savanna.mjs'

const recipes = {
  deer,
  fox: canine,
  wolf: (kit) => canine(kit, true),
  bear,
  squirrel,
  raccoon,
  hedgehog,
  elephant,
  giraffe,
  zebra,
  lion,
}
export function wildlifePack() {
  return Object.entries(recipes).flatMap(([id, recipe]) =>
    [false, true].map((voxel) => {
      const name = id[0].toUpperCase() + id.slice(1)
      return [
        (voxel ? 'voxel-' : '') + id,
        name,
        'Animals',
        (root) => recipe(shapes(root, voxel)),
        voxel ? 'Voxel / Block world' : 'Village / Low poly',
      ]
    }),
  )
}
