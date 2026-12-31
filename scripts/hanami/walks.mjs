import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {sha256} from '../costa/export.mjs'
import {parkLayout} from './park.mjs'
import {makePark} from './project.mjs'

const sources=new URL('../../public/assets/',import.meta.url)
const botanical=new Set(parkLayout.map(([id])=>id))

// Use checked-in GLBs, including the original placement pivots. The generator
// still creates its reduced distant crowns and individual petal trails.
export async function walkModels({dir=sources,catalog,onlyCamera=false}={}){
  catalog??=JSON.parse(await readFile(new URL('catalog.json',dir)))
  const models=new Map()
  for(const entry of catalog.assets){
    const selected=onlyCamera?botanical.has(entry.id):entry.id.startsWith('hanami-')
    if(!selected)continue
    const glb=await readFile(new URL(entry.model,dir))
    if(sha256(glb)!==entry.sha256)throw Error('Unexpected Hanami GLB: '+entry.model)
    models.set(entry.id,{entry,glb})
  }
  return models
}

export async function writeWalks(dir,models){
  await mkdir(dir,{recursive:true})
  const entries=[]
  for(const mode of ['camera','light','voxel']){
    const {data,entry}=await makePark(models,mode)
    await writeFile(new URL(entry.file,dir),data)
    entries.push(entry)
  }
  return entries
}

// The two extended scenes reuse the first walk. Standalone kits and direct
// CLI invocations can recreate it in memory without a pre-existing build.
export async function cameraDocument(file){
  if(file)return JSON.parse(await readFile(file))
  try{
    return JSON.parse(await readFile('dist/assets/hanami-camera.stage.json'))
  }catch(error){
    if(error.code!=='ENOENT')throw error
    const models=await walkModels({onlyCamera:true})
    return JSON.parse((await makePark(models)).data)
  }
}
