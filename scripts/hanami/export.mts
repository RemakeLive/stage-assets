import type {Model,Recipe,Manifest} from './types.mjs'
// Offline kit rebuild or a single edited recipe. Always write to a new folder.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {collection} from './kit.mjs'
import {grow,trees} from './tree.mjs'
import {makePark} from './project.mjs'

const [folder,recipeFile,slot]=process.argv.slice(2)
if(!folder)throw Error('Usage: node scripts/hanami/export.mjs <new folder> [tree.json [planting id]]')
const custom:Recipe|null=recipeFile?JSON.parse(await readFile(recipeFile,'utf8')):null
if(recipeFile&&!custom?.species)throw Error('Supply one tree recipe from the nursery')
const planting=trees.find(t=>t.id===slot)
if(slot&&!planting)throw Error('Unknown tree slot. Choose one of '+trees.map(t=>t.id).join(', '))
if(slot&&planting?.recipe.voxel!==!!custom?.voxel)throw Error('Choose a tree slot in the matching style')
const models=custom&&!slot?new Map<string,Model>():await collection()
if(custom){
  const model=await grow(custom,planting)
  models.set(model.entry.id,model)
}
const projects=[]
if(!custom||slot){
  for(const mode of ['camera','light','voxel'] as const)projects.push(await makePark(models,mode))
}
const assets:Manifest['models']=[]
const add=async({entry,glb}:Model)=>{
  const {preview,...info}=entry
  await writeFile(join(folder,entry.model),glb)
  assets.push(info)
}
await mkdir(folder)
for(const model of models.values())await add(model)
if(projects.length)for(const {entry:{recipe,id,name}} of models.values()){
  if(recipe&&!recipe.lite)await add(await grow({...recipe,lite:true},{id:id+'-light',name:name+' · light'}))
}
for(const {entry,data} of projects)await writeFile(join(folder,entry.file),data)
const manifest={assets,projects:projects.map(p=>p.entry)}
await writeFile(join(folder,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
console.log(folder,assets.length,'models',projects.length,'projects')
