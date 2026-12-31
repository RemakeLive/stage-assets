// SPDX-License-Identifier: MIT
import { makeAsset } from '../../../sdk/shared/export-core.mjs'
import { serialize, sha256 } from '../../../sdk/shared/export.mjs'
import { wildlifePack } from './index.mjs'

export function wildlifeAsset([id, name, category, build, style]) {
  return makeAsset(
    [id, name, category, build],
    (model) => {
      model.traverse((m) => {
        if (m.isMesh) m.geometry.deleteAttribute('uv')
      })
      return serialize(model)
    },
    sha256,
    style,
  )
}
