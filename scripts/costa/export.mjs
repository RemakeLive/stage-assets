import {serialize,sha256} from '../../sdk/shared/export.mjs'
import {makeAsset} from './export-core.mjs'
export {style,batch} from './export-core.mjs'
export {serialize,sha256}
export function generateAsset(definition){
  return makeAsset(definition,serialize,sha256)
}
