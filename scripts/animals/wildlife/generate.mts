// SPDX-License-Identifier: MIT
import { Mesh, type Group } from 'three'
import { makeAsset } from '../../../sdk/shared/export-core.mjs'
import { serialize, sha256 } from '../../../sdk/shared/export.mjs'
import type { WildSpec } from './index.mjs'

export function wildlifeAsset([id, name, category, build, style]: WildSpec) {
  return makeAsset(
    [id, name, category, build],
    (model: Group) => {
      model.traverse((m) => {
        if (m instanceof Mesh) m.geometry.deleteAttribute('uv')
      })
      return serialize(model)
    },
    sha256,
    style,
  )
}
