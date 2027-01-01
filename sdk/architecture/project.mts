import {must,type ModelEntry} from '../shared/types.mjs'
import type {Plan} from './types.mjs'
import type {ProjectOptions} from './project-core.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {sha256,generateAsset} from '../shared/export.mjs'
import {assemble} from './project-core.mjs'

export async function project(plan:Plan,options:ProjectOptions={}){
  const {document,slug}=await assemble(plan,options,generateAsset,glb=>glb.toString('base64'))
  const {duration,recipe}=plan
  const name=document.name
  const data=Buffer.from(JSON.stringify(document,null,2)+'\n')
  if(data.length>=64*1024*1024)throw Error('Stage project size exceeded')
  return {entry:{id:slug+'-tour',name,file:slug+'.stage.json',
    duration,shots:recipe.shots.length,bytes:data.length,sha256:sha256(data)},data}
}

export async function saveProject(dir:URL,plan:Plan,rows:ModelEntry[],options:ProjectOptions={}){
  const {entry,data}=await project(plan,{...options,readModel:async id=>{
    const entry=must(rows.find(r=>r.id===id),id)
    return {entry,glb:await readFile(new URL(entry.model,dir))}
  }})
  await writeFile(new URL(entry.file,dir),data)
  console.log(entry.name,entry.duration,'ms',entry.bytes,'B')
  return entry
}
