import type {ModelEntry,Placement} from './types.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {sha256} from './export.mjs'

export async function writePrefab(dir:URL,index:ReadonlyMap<string,ModelEntry>,id:string,name:string,parts:Placement[]){
  const assets:Record<string,string>={},objects=[]
  let placementBytes=0,triangles=0
  for(const part of parts) {
    const row=index.get(part.asset)
    if(!row) throw Error('Unknown scene asset '+part.asset)
    assets[row.id]??=(await readFile(new URL(row.model,dir))).toString('base64')
    placementBytes+=row.bytes
    triangles+=row.triangles
    objects.push({id:'part-'+objects.length,name:row.name,...part})
  }
  const prefab=id+'.stage-prefab.json'
  const data=Buffer.from(JSON.stringify({version:1,name,assets,objects},null,2)+'\n')
  if(placementBytes>32*1024*1024)throw Error('Stage placement budget exceeded')
  await writeFile(new URL(prefab,dir),data)
  const entry={id,name,prefab,parts:objects.length,bytes:data.length,placementBytes,triangles,sha256:sha256(data)}
  console.log(name,objects.length,'parts',placementBytes,'placed bytes',data.length,'prefab bytes')
  return entry
}
