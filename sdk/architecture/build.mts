import {must,type Definition,type ModelEntry} from '../shared/types.mjs'
import type {Issue,Bounds,Options} from './types.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {generateAsset} from '../shared/export.mjs'
import {writePrefab} from '../shared/prefab.mjs'
import {compile} from './index.mjs'
import {checkPlacement} from './placement.mjs'
import {saveProject} from './project.mjs'

// Use a separate output directory per design. Generate each referenced
// component once, checking the placement budget before baking either LOD.
export async function build(recipe:unknown,output:string,options:Options&{onPlacement?:(issues:Issue[])=>void|Promise<void>}={}){
  const plan=compile(recipe,options)
  const {id,name,definitions,used,placements}=plan
  const dir=pathToFileURL(resolve(output)+sep)
  // Only library objects need measured bounds. Keep their GLBs until the
  // caller accepts the plan, so a rejected layout never touches the output.
  const measured=new Map<Definition,Awaited<ReturnType<typeof generateAsset>>>()
  if(options.onPlacement){
    const bounds:Record<string,Bounds>={}
    let bytes=0
    for(const def of used){
      const model=await generateAsset(def,plan.context?.style)
      const {entry}=model
      bytes+=entry.bytes
      if(bytes>32*1024*1024)throw Error('Stage placement limit exceeded')
      bounds[entry.id]={size:entry.size,pivot:entry.placement??[0,0,0]}
      measured.set(def,model)
    }
    await options.onPlacement(checkPlacement(plan,bounds))
  }
  await mkdir(dir,{recursive:true})
  const rows:ModelEntry[]=[]
  for(const def of [...used,...definitions]){
    if(def[4]?.level){
      const placed=placements(rows).reduce((sum,p)=>sum+must(rows.find(r=>r.id===p.asset),p.asset).bytes,0)
      if(placed>32*1024*1024)throw Error('Stage placement limit exceeded')
    }
    const {entry,glb}=measured.get(def)??await generateAsset(def,plan.context?.style)
    measured.delete(def)
    if(entry.bytes>8*1024*1024)throw Error(entry.id+' exceeds the 8 MiB GLB limit')
    await writeFile(new URL(entry.model,dir),glb)
    rows.push(entry)
  }
  const index=new Map(rows.map(row=>[row.id,row]))
  const prefab=await writePrefab(dir,index,id,name,placements(rows))
  const projects=[await saveProject(dir,plan,rows),
    await saveProject(dir,plan,rows,{lite:true,variant:options.variant})]
  const models=rows.map(({preview,...data})=>data)
  const manifest={version:1,name,variant:options.variant,models,prefab,projects}
  await writeFile(new URL('manifest.json',dir),JSON.stringify(manifest,null,2)+'\n')
  return manifest
}
