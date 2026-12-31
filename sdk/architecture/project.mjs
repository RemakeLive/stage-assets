import {readFile,writeFile} from 'node:fs/promises'
import {sha256,generateAsset} from '../../scripts/costa/export.mjs'
import {assemble} from './project-core.mjs'

export async function project(plan,options={}){
  const {document,slug}=await assemble(plan,options,generateAsset,glb=>glb.toString('base64'))
  const {duration,recipe}=plan
  const name=document.name
  const data=Buffer.from(JSON.stringify(document,null,2)+'\n')
  if(data.length>=64*1024*1024)throw Error('Stage project size exceeded')
  return {entry:{id:slug+'-tour',name,file:slug+'.stage.json',
    duration,shots:recipe.shots.length,bytes:data.length,sha256:sha256(data)},data}
}

export async function saveProject(dir,plan,rows,options={}){
  const {entry,data}=await project(plan,{...options,readModel:async id=>{
    const entry=rows.find(r=>r.id===id)
    return {entry,glb:await readFile(new URL(entry.model,dir))}
  }})
  await writeFile(new URL(entry.file,dir),data)
  console.log(entry.name,entry.duration,'ms',entry.bytes,'B')
  return entry
}
