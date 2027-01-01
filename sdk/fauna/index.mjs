// SPDX-License-Identifier: MIT
import {createRegistry} from './registry.mjs'
import {companions} from './companions.mjs'
import {mammals} from './mammals.mjs'
import {aquatic} from './aquatic.mjs'
import {pond} from './pond.mjs'

export {arcSampler} from './arc.mjs'
export {createRegistry,sha256} from './registry.mjs'
export const {profiles,presets,getProfile,normalize,createVariant,generateVariant} =
  createRegistry([...companions,...mammals,...aquatic,...pond])
