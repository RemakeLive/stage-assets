import type {Catalog} from './types.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {collection} from './kit.mjs'
import {writeWalks} from './walks.mjs'
const dir=new URL('../../public/assets/',import.meta.url)
const catalog:Catalog=JSON.parse(await readFile(new URL('catalog.json',dir),'utf8'))
const treesOnly=process.argv.includes('--trees')
const models=await collection(treesOnly)
async function output(){
  for(const {entry,glb} of models.values()){
    console.log(entry.id,entry.size,entry.bytes,entry.triangles,entry.draws)
    await writeFile(new URL(entry.model,dir),glb)
  }
}
await output()
if(!treesOnly){
  const entries=await writeWalks(new URL('../../dist/assets/',import.meta.url),models)
  const previous=(a:{id:string})=>!a.id.startsWith('hanami-')
  const fauna=(a:{id:string})=>a.id.startsWith('animal-')
  catalog.assets=[...catalog.assets.filter(a=>previous(a)&&!fauna(a)),...[...models.values()].map(v=>v.entry),...catalog.assets.filter(fauna)]
  catalog.projects=[...catalog.projects.filter(previous),...entries,...catalog.projects.filter(a=>['hanami-breeze-tour','hanami-year-tour'].includes(a.id))]
  await writeFile(new URL('catalog.json',dir),JSON.stringify(catalog,null,2)+'\n')
}
