// SPDX-License-Identifier: MIT
import {normalize} from './recipes.mjs'
import {anatomy,proportions} from './anatomy.mjs'
import {unwrap,paint} from './atlas.mjs'
import {png,writeGLB} from './encode.mjs'
export {normalize,coats,shapes,options,presets} from './recipes.mjs'

export function createPet(input={}) {
  const recipe=normalize(input)
  const model=anatomy(recipe)
  const atlas=unwrap(model,recipe)
  // A shape is constructed once. Only pattern parameters may vary on repaint.
  function render(coat={}) {
    for(const key of Object.keys(coat)) if (!['pattern','seed','palette'].includes(key)) throw Error('Geometry changes require createPet')
    const r=normalize({...recipe,...coat,palette:coat.palette??(coat.pattern?undefined:recipe.palette)})
    const texture=png(atlas.size,paint(atlas,r))
    const result=writeGLB(model,atlas,texture,r)
    const size=atlas.dimensions.map(n=>+n.toFixed(4))
    const {species,style,pattern,seed}=r
    const id=['animal',style,species,r.shape,pattern,seed].join('-')
    const entry={id,name:species+' · '+pattern,category:'Pets',species,style:atlas.voxel?'Fauna / Voxel':'Fauna / Low poly',
      size,bytes:result.glb.length,triangles:result.triangles,draws:result.draws,unit:'meter',metersPerUnit:1,
      ...(atlas.voxel?{voxelSize:proportions(r).meters}:{}),license:'CC0-1.0',model:id+'.glb'}
    return {glb:result.glb,texture,recipe:r,entry}
  }
  return {render}
}

export function generatePet(input) {
  return createPet(input).render()
}
export async function sha256(bytes) {
  const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
}
