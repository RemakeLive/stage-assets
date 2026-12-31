import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {createHash} from 'node:crypto'
import {embedSurfaces} from './surfaces.mjs'
import {makeAsset} from './export-core.mjs'
export {batch} from './export-core.mjs'

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
}
export const sha256=b=>createHash('sha256').update(b).digest('hex')
export async function serialize(model){
  return embedSurfaces(Buffer.from(await new GLTFExporter().parseAsync(model,{binary:true})))
}
export async function generateAsset(definition,style){
  return makeAsset(definition,serialize,sha256,style)
}
