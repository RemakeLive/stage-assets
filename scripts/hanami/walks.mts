import type {CameraDocument,GardenModel,Garden} from './types.mjs'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {sha256} from '../costa/export.mjs'
import {parkLayout} from './park.mjs'
import {makePark} from './project.mjs'

const sources=new URL('../../public/assets/',import.meta.url)
const botanical=new Set(parkLayout.map(([id])=>id))

// Use checked-in GLBs, including the original placement pivots. The generator
// still creates its reduced distant crowns and individual petal trails.
export async function walkModels({dir=sources,catalog,onlyCamera=false}:{dir?:URL;catalog?:Garden;onlyCamera?:boolean}={}){
  const source:Garden=catalog??JSON.parse(await readFile(new URL('catalog.json',dir),'utf8'))
  const models=new Map<string,GardenModel>()
  for(const entry of source.assets){
    const selected=onlyCamera?botanical.has(entry.id):entry.id.startsWith('hanami-')
    if(!selected)continue
    const glb=await readFile(new URL(entry.model,dir))
    if(sha256(glb)!==entry.sha256)throw Error('Unexpected Hanami GLB: '+entry.model)
    models.set(entry.id,{entry,glb})
  }
  return models
}

export async function writeWalks(dir:URL,models:ReadonlyMap<string,GardenModel>){
  await mkdir(dir,{recursive:true})
  const entries:import('../catalog-contract.mjs').Tour[]=[]
  for(const mode of ['camera','light','voxel'] as const){
    const {data,entry}=await makePark(models,mode)
    await writeFile(new URL(entry.file,dir),data)
    entries.push(entry)
  }
  return entries
}

// The two extended scenes reuse the first walk. Standalone kits and direct
// CLI invocations can recreate it in memory without a pre-existing build.
export async function cameraDocument(file?:URL|string):Promise<CameraDocument>{
  if(file)return JSON.parse(await readFile(file,'utf8'))
  try{
    return JSON.parse(await readFile('dist/assets/hanami-camera.stage.json','utf8'))
  }catch(error){
    if(!(error instanceof Error) || !('code' in error) || error.code!=='ENOENT')throw error
    const models=await walkModels({onlyCamera:true})
    return JSON.parse((await makePark(models)).data.toString())
  }
}
