import type {Recipe,GardenRow,ParkExport,SourceCatalog} from './types.mjs'
import {writeFile} from 'node:fs/promises'
import {walkModels,writeWalks} from './walks.mjs'
import {buildBreeze} from './breeze.mjs'
import {yearStage} from './year-stage.mjs'

function isRecipe(recipe:unknown):recipe is Recipe {
  return !!recipe && typeof recipe==='object' &&
    'species' in recipe && typeof recipe.species==='string' && 'season' in recipe && typeof recipe.season==='string' &&
    'voxel' in recipe && typeof recipe.voxel==='boolean' && 'seed' in recipe && typeof recipe.seed==='number' &&
    'height' in recipe && typeof recipe.height==='number' && 'fullness' in recipe && typeof recipe.fullness==='number' &&
    'branching' in recipe && typeof recipe.branching==='number' &&
    (!('lite' in recipe)||typeof recipe.lite==='boolean') && (!('color' in recipe)||typeof recipe.color==='string')
}
function gardenRows({assets}:SourceCatalog):GardenRow[]{
  const rows:GardenRow[]=[]
  for(const row of assets){
    if(!row.id.startsWith('hanami-'))continue
    if(!('name' in row) || typeof row.name!=='string' || !('triangles' in row) || typeof row.triangles!=='number' ||
       !('draws' in row) || typeof row.draws!=='number' || !('placement' in row) ||
       !Array.isArray(row.placement) || row.placement.length!==3 || !row.placement.every(Number.isFinite) ||
       'recipe' in row && !isRecipe(row.recipe))throw Error('Invalid Hanami asset '+row.id)
    const {name,triangles,draws,placement}=row
    rows.push({id:row.id,name,model:row.model,sha256:row.sha256,triangles,draws,
      placement:[placement[0],placement[1],placement[2]],...('recipe' in row&&isRecipe(row.recipe)?{recipe:row.recipe}:{})})
  }
  return rows
}

export async function writeHanami(dir:URL,source:SourceCatalog){
  const catalog={assets:gardenRows(source)}
  const entries=await writeWalks(dir,await walkModels({dir,catalog}))
  const camera=new URL(entries[0].file,dir)
  const save=async({entry,bytes}:ParkExport)=>{
    await writeFile(new URL(entry.file,dir),bytes)
    entries.push(entry)
  }
  await save(await buildBreeze({camera,catalog}))
  await save(await yearStage(undefined,camera))
  return entries
}
