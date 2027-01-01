// SPDX-License-Identifier: MIT
import { shapes } from './shapes.mjs'
import type { Kit } from './shapes.mjs'
import type { Group } from 'three'
export type WildSpec = [
  id: string,
  name: string,
  category: string,
  build: (root: Group) => void,
  style: string,
]
import { deer, canine, bear, squirrel, raccoon, hedgehog } from './forest.mjs'
import { elephant, giraffe, zebra, lion } from './savanna.mjs'

const recipes: Record<string, (kit: Kit) => void> = {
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
    [false, true].map((voxel): WildSpec => {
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
