import type {BotanicalEntry,Package,Manifest,Catalog} from './types.mjs'
import {zipSync,unzipSync} from 'three/addons/libs/fflate.module.js'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {posix} from 'node:path'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'
import {shaders} from './shaders.mjs'
import {grow} from './tree.mjs'
const dir='public/assets/'
const {assets,projects}:Catalog=JSON.parse(await readFile(dir+'catalog.json','utf8'))
const files=new Map<string,Buffer>(),manifest:Manifest={models:[],projects:[]}
const add=(path:string,data:string|Uint8Array)=>files.set(path,Buffer.from(data))
async function include(path:string):Promise<void>{
  if(files.has('source/'+path))return
  if(!/^(?:scripts|sdk)\/[a-z0-9/-]+\.(mjs|json)$/.test(path))throw Error('Unexpected import '+path)
  const src=await readFile(path,'utf8')
  add('source/'+path,src)
  if(!path.endsWith('.json'))for(const [,spec] of src.matchAll(/\bfrom\s*['"](\.[^'"]+)['"]/g))
    await include(posix.join(posix.dirname(path),spec))
}
const selected=(x:{id:string})=>x.id.startsWith('hanami-')
function model(entry:BotanicalEntry,bytes:Buffer){
  assert.equal(entry.sha256,sha256(bytes))
  const {preview,...row}=entry
  manifest.models.push(row)
  add('models/'+row.model,bytes)
  if(row.recipe)add('recipes/'+row.id+'.json',JSON.stringify(row.recipe,null,2)+'\n')
}
for(const row of assets.filter(selected)){
  model(row,await readFile(dir+row.model))
  if(row.recipe){
    const {entry,glb}=await grow({...row.recipe,lite:true},{id:row.id+'-light',name:row.name+' · light'})
    model(entry,glb)
  }
}
for(const row of projects.filter(p=>selected(p)&&!['hanami-breeze-tour','hanami-year-tour'].includes(p.id))){
  const bytes=await readFile('dist/assets/'+row.file)
  assert.equal(sha256(bytes),row.sha256)
  manifest.projects.push(row)
  add('parks/'+row.file,bytes)
}
for(const {name,bytes} of shaders())add('shaders/'+name,bytes)
add('manifest.json',JSON.stringify(manifest,null,2)+'\n')
add('Hanami.html',await readFile('dist/recipes/hanami.html'))
add('README.md',await readFile('docs/hanami/README.md'))
add('LICENSE',await readFile('LICENSE'))
await include('scripts/hanami/export.mjs')
await include('scripts/hanami/shaders.mjs')
const {dependencies:{three}}:Package=JSON.parse(await readFile('package.json','utf8'))
add('source/package.json',JSON.stringify({private:true,type:'module',dependencies:{three}},null,2)+'\n')
const hashes=[...files].map(([path,b])=>sha256(b)+'  '+path).join('\n')
add('SHA256SUMS',hashes+'\n')
const archive=zipSync(Object.fromEntries(files),{level:6,mtime:new Date(2020,0,1)})
const unpacked=unzipSync(archive)
for(const [path,data] of files)assert.equal(sha256(unpacked[path]),sha256(data))
await mkdir('dist-pack',{recursive:true})
await writeFile('dist-pack/Hanami-Kit.zip',archive)
console.log(files.size,'files',manifest.models.length,'GLBs',archive.length,'bytes',sha256(archive))
