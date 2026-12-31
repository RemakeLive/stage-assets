import {sha256} from '../costa/export.mjs'
import * as core from './tree-core.mjs'
export {trees,naturalStyle,pixelStyle,presets} from './tree-core.mjs'

function nodeResult({entry,glb}){
  entry.sha256=sha256(glb)
  return {entry,glb:Buffer.from(glb)}
}
export const grow=(...args)=>core.grow(...args).then(nodeResult)
export const botanical=(...args)=>core.botanical(...args).then(nodeResult)
