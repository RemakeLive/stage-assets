// SPDX-License-Identifier: MIT
import { makeAsset } from '../../../sdk/shared/export-core.mjs'
import { serialize, sha256 } from '../../../sdk/shared/export.mjs'
import { sculpt } from './shapes.mjs'
import { Mesh, type Group } from 'three'
import type { WetKit, Axis } from './shapes.mjs'
export type WetSpec = [key: string, meters: number, draw: (kit: WetKit, id: string) => void, axis?: Axis]
import { bird } from './birds.mjs'
import { pond, insect } from './pond.mjs'

// End-to-end rest length, except for the owl (height) and insects (span).
export const species: WetSpec[] = [
  ['duck', 0.58, bird],
  ['goose', 0.96, bird],
  ['swan', 1.3, bird],
  ['seagull', 0.52, bird],
  ['pigeon', 0.33, bird],
  ['sparrow', 0.15, bird],
  ['crow', 0.47, bird],
  ['owl', 0.43, bird, 'y'],
  ['turtle', 0.31, pond],
  ['frog', 0.095, pond],
  ['dragonfly', 0.094, insect, 'x'],
  ['butterfly', 0.1, insect, 'x'],
]
export const styles = { lowpoly: 'Animals / Low poly', voxel: 'Animals / Voxel' }

export async function wildlife([key, meters, draw, axis = 'z']: WetSpec, style: keyof typeof styles) {
  if (!Object.hasOwn(styles, style)) throw new Error('Unknown wildlife style')
  const name = key[0].toUpperCase() + key.slice(1)
  let parents: Map<string, string>
  function build(root: Group) {
    const s = sculpt(root, style === 'voxel', axis, meters)
    draw(s, key)
    parents = s.complete()
  }
  // The common batcher welds each top-level part separately. Once welded,
  // restore parent-child motion without modifying rest-space coordinates.
  function pose(model: Group) {
    const joint = (name: string) => {
      const object = model.getObjectByName(name)
      if (!object) throw Error('Missing joint ' + name)
      return object
    }
    for (const [part, parent] of parents) {
      joint(parent).attach(joint(part))
    }
    model.traverse((o) => {
      if (o instanceof Mesh) o.geometry.deleteAttribute('uv')
    })
    // Bake the SDK's grounding offset into the body. The model's own
    // transform now stays at the origin when scaled or turned as a unit.
    joint('Body').position.add(model.position)
    model.position.set(0, 0, 0)
    return serialize(model)
  }
  const id = 'animal-' + style + '-' + key
  return makeAsset([id, name, 'Animals', build], pose, sha256, styles[style])
}
