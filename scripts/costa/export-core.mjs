import {makeAsset as encode} from '../../sdk/shared/export-core.mjs'
export {batch} from '../../sdk/shared/export-core.mjs'
export const style='Costa / Architecture'

// Retain the two original Costa LOD conventions at the collection boundary.
export function makeAsset(definition,serialize,digest){
  const [id,name,category,build,level]=definition
  const detail=typeof level==='string'?{source:'costa-paseo',level,height:0}:
    level?.level?{source:'costa-lumbre',...level}:level
  return encode([id,name,category,build,detail],serialize,digest,style)
}
