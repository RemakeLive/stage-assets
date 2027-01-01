import type {Definition} from './types.mjs'
import type {Object3D} from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {createHash} from 'node:crypto'
import {embedSurfaces} from './surfaces.mjs'
import {makeAsset} from './export-core.mjs'
export {batch} from './export-core.mjs'

if(!globalThis.FileReader)Object.assign(globalThis,{FileReader:class {
  result?: ArrayBuffer
  onloadend?: ()=>void
  async readAsArrayBuffer(blob:Blob){this.result=await blob.arrayBuffer();this.onloadend?.()}
}})
export const sha256=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex')
export async function serialize(model:Object3D){
  const glb=await new GLTFExporter().parseAsync(model,{binary:true})
  if(!(glb instanceof ArrayBuffer))throw Error('Expected a binary glTF')
  return embedSurfaces(Buffer.from(glb))
}
export async function generateAsset(definition:Definition,style?:string){
  return makeAsset(definition,serialize,sha256,style)
}
