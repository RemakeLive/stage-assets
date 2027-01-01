import {must,type Definition} from '../../sdk/shared/types.mjs'
import type {Group} from 'three'
import type {Recipe,Tree,RawModel} from './types.mjs'
type Tiles=Record<string,Uint8Array>
type Ref={index:number}
interface GLB {
  bufferViews:{buffer:number;byteOffset:number;byteLength:number}[];buffers:{byteLength:number}[]
  images?:{name:string;mimeType:string;bufferView:number}[];textures?:{source:number;sampler:number}[]
  samplers?:{magFilter:number;minFilter:number;wrapS:number;wrapT:number}[]
  materials:{extras?:{tile?:string;normalTile?:string;roughTile?:string};normalTexture?:Ref & {scale:number};pbrMetallicRoughness:{baseColorTexture?:Ref;metallicRoughnessTexture?:Ref}}[]
}
// Hanami · original CC0 botanical assets. Preserve botanical UV seams through
// batching and append only the PNGs actually referenced by this specimen.
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {makeAsset} from '../costa/export-core.mjs'
import * as pixel from './voxel.mjs'
import * as botanicalTree from './natural.mjs'

export const naturalStyle='Hanami / Botanical',pixelStyle='Hanami / Voxel'
export const presets:[string,string,number,number,Partial<Recipe>?][]=[
  ['sakura','Yoshino · sakura',8,6.5],
  ['sakura-blush','Beni · blush sakura',37,5.7,{color:'#f68bab',branching:1.12}],
  ['sakura-young','Haru · young sakura',105,3.3,{branching:.74,fullness:.85}],
  ['pine','Matsu · mountain pine',27,9],
  ['pine-slim','Kita · slender pine',64,7,{branching:.76,fullness:.8}],
  ['oak','Nara · old oak',95,8],
  ['oak-autumn','Aki · autumn oak',79,7.2,{season:'autumn'}],
]
export const trees:Tree[]=[false,true].flatMap(voxel=>presets.map(([id,name,seed,height,options])=>({
  id:'hanami-'+(voxel?'voxel-':'')+id,name:(voxel?'Block · ':'')+name,
  recipe:{species:id.split('-')[0],voxel,seed,height,season:'spring',branching:1,fullness:1,...options}
})))

export function attach(raw:ArrayBuffer,tiles:Tiles,voxel:boolean){
  const b=new Uint8Array(raw),length=new DataView(raw).getUint32(12,true)
  const json:GLB=JSON.parse(new TextDecoder().decode(b.subarray(20,20+length)))
  const parts:Uint8Array[]=[b.subarray(28+length)]
  let size=parts[0].length
  const texture=new Map<string,number>()
  function textureIndex(key:string){
    const png=tiles[key]
    if(!(png instanceof Uint8Array))throw Error('Missing PNG '+key)
    if(!texture.has(key)){
      const bufferView=json.bufferViews.push({buffer:0,byteOffset:size,byteLength:png.length})-1
      const pad=new Uint8Array((4-png.length%4)%4)
      parts.push(png,pad)
      size+=png.length+pad.length
      const source=(json.images??=[]).push({name:key,mimeType:'image/png',bufferView})-1
      json.samplers??=[{magFilter:voxel?9728:9729,minFilter:voxel?9728:9987,wrapS:10497,wrapT:10497}]
      texture.set(key,(json.textures??=[]).push({source,sampler:0})-1)
    }
    return must(texture.get(key),key)
  }
  for(const m of json.materials){
    const {tile,normalTile,roughTile}=m.extras??{}
    if(tile)m.pbrMetallicRoughness.baseColorTexture={index:textureIndex(tile)}
    if(roughTile)m.pbrMetallicRoughness.metallicRoughnessTexture={index:textureIndex(roughTile)}
    if(normalTile)m.normalTexture={index:textureIndex(normalTile),scale:.74}
  }
  json.buffers[0].byteLength=size
  const encoded=new TextEncoder().encode(JSON.stringify(json))
  const padded=encoded.length+(4-encoded.length%4)%4
  const out=new Uint8Array(28+padded+size),view=new DataView(out.buffer)
  out.set(b.subarray(0,20))
  out.set(encoded,20)
  out.fill(32,20+encoded.length,20+padded)
  view.setUint32(8,out.length,true)
  view.setUint32(12,padded,true)
  view.setUint32(20+padded,size,true)
  view.setUint32(24+padded,0x004e4942,true)
  let at=28+padded
  for(const part of parts){out.set(part,at);at+=part.length}
  return out
}

export async function botanical(definition:Definition,tiles:Tiles,voxel:boolean):Promise<RawModel>{
  const encode=async (model:Group)=>{
    const raw=await new GLTFExporter().parseAsync(model,{binary:true})
    if(!(raw instanceof ArrayBuffer))throw Error('Expected a binary glTF')
    return attach(raw,tiles,voxel)
  }
  const result=await makeAsset(definition,encode,undefined)
  result.entry.style=voxel?pixelStyle:naturalStyle
  return result
}

export async function grow(input:Partial<Recipe>,{id='hanami-custom',name='Custom tree'}:Partial<Pick<Tree,'id'|'name'>>={}){
  const recipe={species:'sakura',voxel:false,seed:8,height:6.5,season:'spring',branching:1,fullness:1,lite:false,...input}
  const {voxel,species,seed,height,season,branching,fullness,color,lite}=recipe
  if(!['sakura','oak','pine'].includes(species)||!['spring','summer','autumn','winter'].includes(season)||
     !Number.isSafeInteger(seed)||seed<0||seed>4294967295||typeof voxel!=='boolean'||typeof lite!=='boolean'||
     !Number.isFinite(height)||height<1||height>20||
     ![branching,fullness].every(n=>Number.isFinite(n)&&n>=.65&&n<=1.35)||
     (color!=null&&(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color))))throw Error('Invalid tree recipe')
  const mod=voxel?pixel:botanicalTree
  const build=voxel?pixel.voxel:botanicalTree.natural
  const result=await botanical([id,name,'Trees',root=>build(root,recipe),{height:0}],mod.tiles,voxel)
  if(result.glb.length>8*1024*1024)throw Error('Stage model limit exceeded')
  result.entry.recipe=recipe
  return result
}
