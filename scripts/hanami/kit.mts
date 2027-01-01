import type {Model} from './types.mjs'
import {trees,grow,botanical,naturalStyle} from './tree.mjs'
import {generateAsset} from '../costa/export.mjs'
import {tiles} from './voxel.mjs'
import {parkAssets} from './park.mjs'
import {pixelBridge,pixelBench,pixelLantern} from './voxel-bridge.mjs'

export async function collection(treesOnly=false){
  const models=new Map<string,Model>()
  for(const preset of trees)models.set(preset.id,await grow(preset.recipe,preset))
  if(treesOnly)return models
  for(const def of parkAssets){
    const data=await generateAsset(def)
    data.entry.style=naturalStyle
    models.set(def[0],{entry:data.entry,glb:Buffer.from(data.glb)})
  }
  for(const [key,label,build] of [['bridge','Vermilion crossing',pixelBridge],['bench','Cedar bench',pixelBench],['lantern','Stone lantern',pixelLantern]] as const){
    const id='hanami-voxel-'+key
    models.set(id,await botanical([id,'Block · '+label,'Landscape',build,{height:0}],tiles,true))
  }
  return models
}
