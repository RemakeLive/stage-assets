import {readFile,writeFile} from 'node:fs/promises'
import {collection} from './kit.mjs'
import {makePark} from './project.mjs'
const dir=new URL('../../public/assets/',import.meta.url)
const catalog=JSON.parse(await readFile(new URL('catalog.json',dir)))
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
  const entries=[]
  for(const mode of ['camera','light','voxel']){
    const {data,entry}=await makePark(models,mode)
    entries.push(entry)
    await writeFile(new URL(entry.file,dir),data)
  }
  const previous=a=>!a.id.startsWith('hanami-')
  catalog.assets=[...catalog.assets.filter(previous),...[...models.values()].map(v=>v.entry)]
  catalog.projects=[...catalog.projects.filter(previous),...entries,...catalog.projects.filter(a=>['hanami-breeze-tour','hanami-year-tour'].includes(a.id))]
  await writeFile(new URL('catalog.json',dir),JSON.stringify(catalog,null,2)+'\n')
}
