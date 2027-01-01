import {must} from '../../sdk/shared/types.mjs'
import type {XYZ} from '../../sdk/shared/types.mjs'
import type {Recipe,Branch} from './types.mjs'
// The rest wood and attachment graph are built once. Neither knows the date.
import {bed} from './pond.mjs'
import * as T from 'three'
import {cameraDocument} from './walks.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {woodland,tiles} from './woodland.mjs'
import * as forest from './natural.mjs'
import * as block from './voxel.mjs'
import {trees,attach} from './tree-core.mjs'
import {parkLayout} from './park.mjs'
import {landscape} from './park-land.mjs'
import {generateAsset,sha256} from '../costa/export.mjs'

export interface AnnualTree {id:string;name:string;stock:string;species:string;position:XYZ;yaw:number;scale:number;seed:number}
export interface AnnualData {
  models:Record<string,string>;pixels:Record<string,string>;stock:Record<string,Stock>;trees:AnnualTree[]
  static:{id:string;position:number[];rotation:number[];scale:number[]}[]
}
export type Stock=Awaited<ReturnType<typeof stock>>
export async function stock(recipe:Recipe){
  const sites:number[][]=[],outward:(number[]|null)[]=[],root=new T.Group()
  let joints:Branch[]=[],maps
  if(recipe.voxel){
    block.voxel(root,{...recipe,lite:true,sites,outward})
    maps=block.tiles
  }else if(recipe.species==='sakura'){
    const {parts}=woodland({...recipe,lite:true,sites})
    parts.forEach(({root:node},i)=>{
      const wood=node.children[0]
      wood.name='Limb'+i
      root.add(wood)
    })
    joints=parts.map(({parent,anchor,radius,length})=>({parent,anchor,radius,length}))
    maps=tiles
  }else{
    forest.natural(root,{...recipe,lite:true,sites})
    root.remove(...root.children.slice(1))
    maps=forest.tiles
  }
  const binary=await new GLTFExporter().parseAsync(root,{binary:true})
  if(!(binary instanceof ArrayBuffer))throw Error('Expected a binary glTF')
  const glb=Buffer.from(attach(binary,maps,recipe.voxel))
  const anchors=sites.map(row=>row.map(x=>+x.toFixed(6)))
  return {recipe,joints,anchors,...(recipe.voxel?{outward}:{}),wood:glb.toString('base64'),sha256:sha256(glb)}
}

export async function buildYear(output='test-results/year'){
  const props=(await cameraDocument()).scenes[0].layers[0].props
  const annual=await generateAsset(['hanami-ground','Four seasons','Landscape',(g:T.Group)=>{landscape(g,false);bed(g)},{height:0}])
  const data:AnnualData={models:{},static:[],trees:[],stock:{},pixels:{}}
  for(const [i,[id,x,y,z,yaw,k]] of parkLayout.entries()){
    if(i<14){
      const {glb,position,rotation,scale}=must(props.objects.find(o=>o.id==='planting-'+i),id)
      data.models[id]=i===0?Buffer.from(annual.glb).toString('base64'):must(glb,id)
      data.static.push({id,position:i===0?must(annual.entry.placement,id):position,rotation:must(rotation,id),scale:must(scale,id)})
      continue
    }
    const {name,recipe}=must(trees.find(t=>t.id===id),id)
    for(const voxel of [false,true]){
      const key=(voxel?'block-':'')+id
      data.stock[key]??=await stock({...recipe,voxel})
    }
    data.trees.push({id:'tree-'+i,name,stock:id,species:recipe.species,position:[x,y,z],yaw,scale:k,seed:recipe.seed+131*i})
  }
  for(const m of ['leaf','blossom','pine'])data.pixels[m]=Buffer.from(block.tiles['hanami-pixel-'+m]).toString('base64')
  await mkdir(output,{recursive:true})
  await writeFile(output+'/garden.json',JSON.stringify(data))
  return data
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const data=await buildYear()
  console.log(Object.entries(data.stock).map(([k,s])=>[k,s.anchors.length,Buffer.byteLength(s.wood,'base64')]))
}
