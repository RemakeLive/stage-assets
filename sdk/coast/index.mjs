// SPDX-License-Identifier: MIT
import { Group } from 'three'
import { createField } from './field.mjs'
import { grid, terrain, surface } from './mesh.mjs'
import { habitat } from './habitat.mjs'
export { catalog, fluids, styles, shapes, beaches, recipe } from './catalog.mjs'
export { createField }

export function createCoast(input, seconds = 0) {
  const field = createField(input)
  const data = grid(field)
  const model = new Group()
  model.name = 'Coast'
  model.userData = { license: 'CC0-1.0', recipe: field.recipe }
  const land = terrain(field, data)
  const scenery = habitat(field)
  const water = surface(field, data)
  model.add(land)
  if (water) model.add(water.mesh)
  if (scenery) model.add(scenery)
  function seek(t) {
    if (!Number.isFinite(t) || Math.abs(t) > 1e7) throw RangeError('Invalid time in seconds')
    water?.seek(t)
    model.userData.seconds = t
  }
  seek(seconds)
  function dispose() {
    model.removeFromParent()
    for (const m of model.children) {
      m.geometry.dispose()
      m.material.dispose()
    }
  }
  return { model, field, seek, dispose }
}
