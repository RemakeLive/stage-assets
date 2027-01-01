import type {RawModel} from './types.mjs'
import {sha256} from '../costa/export.mjs'
import * as core from './tree-core.mjs'
export {trees,naturalStyle,pixelStyle,presets} from './tree-core.mjs'

function nodeResult({entry,glb}:RawModel){
  entry.sha256=sha256(glb)
  return {entry,glb:Buffer.from(glb)}
}
export const grow=(...args:Parameters<typeof core.grow>)=>core.grow(...args).then(nodeResult)
export const botanical=(...args:Parameters<typeof core.botanical>)=>core.botanical(...args).then(nodeResult)
