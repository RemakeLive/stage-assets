// One worker per download, with no network or storage. Both the geometry
// generators and the scene/animation assembly are shared with the CLI.
import type {Group} from 'three'
import type {Recipe,Bounds} from '../../sdk/architecture/types.mjs'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {makeAsset} from './export-core.mjs'
import {embed} from './surface-core.mjs'
import {compile} from '../../sdk/architecture/compile.mjs'
import {library,context} from './architecture-library.mjs'
import {assemble} from '../../sdk/architecture/project-core.mjs'
import {checkPlacement} from '../../sdk/architecture/placement.mjs'

const base64=(buffer:Uint8Array)=>{
  if('toBase64' in buffer && typeof buffer.toBase64==='function')return buffer.toBase64()
  let s=''
  for(let i=0;i<buffer.length;i+=8192)s+=String.fromCharCode(...buffer.subarray(i,i+8192))
  return btoa(s)
}
interface BuildRequest {recipe:Recipe;camera:boolean;models:Record<string,Bounds>;tiles:Record<string,string>}
self.onmessage=async({data:{recipe,camera,models,tiles}}:MessageEvent<BuildRequest>)=>{
  try{
    const plan=compile(recipe,{library,context})
    const issue=checkPlacement(plan,models).find(i=>i.level==='error')
    if(issue)throw Error(issue.id+' · '+issue.message)
    const cache=new Map<string,Uint8Array>()
    function tile(name:string,rough:boolean){
      const key=name+rough
      const image=cache.get(key)??Uint8Array.from(atob(tiles[key]),c=>c.charCodeAt(0))
      cache.set(key,image)
      return image
    }
    const serialize=async (model:Group)=>{
      const bytes=await new GLTFExporter().parseAsync(model,{binary:true})
      if(!(bytes instanceof ArrayBuffer))throw Error('Expected binary GLB')
      return embed(new Uint8Array(bytes),tile)
    }
    const {document}=await assemble<Uint8Array>(plan,{lite:true,camera},def=>makeAsset(def,serialize),base64)
    const file=new Blob([JSON.stringify(document,null,2)+'\n'],{type:'application/json'})
    if(file.size>=64*1024*1024)throw Error('Stage project size exceeded')
    postMessage({file})
  }catch(error){postMessage({error:error instanceof Error?error.message:String(error)})}
}
