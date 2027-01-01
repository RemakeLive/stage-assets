import type {Breeze,Package} from './types.mjs'
import {ensureDownloads} from '../downloads.mjs'
import {zipSync,unzipSync} from 'three/addons/libs/fflate.module.js'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {posix} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'
import {walkModels} from './walks.mjs'
import {buildBreeze} from './breeze.mjs'

await ensureDownloads()
const dir='dist/assets/'
const files=new Map<string,Buffer>()
const add=(path:string,data:string|Uint8Array)=>files.set(path,typeof data==='string'?Buffer.from(data):Buffer.from(data))
async function include(path:string):Promise<void>{
  if(files.has('source/'+path))return
  if(!/^(?:scripts|sdk)\/[a-z0-9./-]+\.(mjs|json|html)$/.test(path)||path.includes('..'))throw Error('Unexpected import '+path)
  const src=await readFile(path,'utf8')
  add('source/'+path,src)
  for(const [,spec] of src.matchAll(/\bfrom\s*['"](\.[^'"]+)['"]/g))
    await include(posix.join(posix.dirname(path),spec))
}
for(const name of ['breeze.mjs','breeze.test.mjs','breeze.html','breeze-page.mjs','breeze-view.mjs'])
  await include('scripts/hanami/'+name)
const {dependencies:{three},devDependencies:{vite}}:Package=JSON.parse(await readFile('package.json','utf8'))
add('source/package.json',JSON.stringify({private:true,type:'module',
  scripts:{build:'node scripts/hanami/breeze.mjs --controls && node scripts/hanami/breeze-page.mjs --reuse',
    test:'node --test scripts/hanami/breeze.test.mjs'},dependencies:{three,vite}},null,2)+'\n')
add('source/public/assets/catalog.json',await readFile('public/assets/catalog.json'))
for(const {entry,glb} of (await walkModels({onlyCamera:true})).values())
  add('source/public/assets/'+entry.model,glb)
const {entry,bytes}=await buildBreeze()
assert.equal(sha256(await readFile(dir+entry.file)),sha256(bytes))
const {models,rigs}:Breeze=JSON.parse(await readFile('test-results/breeze/scene.json','utf8'))
const assets=[]
for(const [id,base64] of Object.entries(models)){
  if(!id.includes('sakura')&&id!=='petal'&&id!=='understory')continue
  const raw=Buffer.from(base64,'base64')
  const file='models/'+id+'.glb'
  add(file,raw)
  assets.push({file,bytes:raw.length,sha256:sha256(raw),parts:rigs.find(r=>r.file===id)?.parts})
}
add('manifest.json',JSON.stringify({entry,assets},null,2)+'\n')
add('README.md',await readFile('docs/hanami/breeze.md'))
for(const file of ['LICENSE','ASSET-LICENSE.md'])add(file,await readFile(file))
add('SHA256SUMS',[...files].map(([path,b])=>sha256(b)+'  '+path+'\n').join(''))
const packed=zipSync(Object.fromEntries(files),{level:6,mtime:new Date(2020,0,1)})
const unpacked=unzipSync(packed)
const root='test-results/breeze-kit/'
for(const [path,data] of files){
  assert.equal(sha256(unpacked[path]),sha256(data))
  if(!path.startsWith('source/'))continue
  await mkdir(root+posix.dirname(path),{recursive:true})
  await writeFile(root+path,unpacked[path])
}
if(process.argv.includes('--verify')){
  const cwd=root+'source'
  for(const args of [['scripts/hanami/breeze.mjs','--controls'],['scripts/hanami/breeze-page.mjs','--reuse'],
    ['--test','scripts/hanami/breeze.test.mjs']])execFileSync(process.execPath,args,{cwd,stdio:'inherit'})
  for(const file of [dir+entry.file,'dist/recipes/breeze.html'])
    assert.equal(sha256(await readFile(cwd+'/'+file)),sha256(await readFile(file)),file)
}
await mkdir('dist-pack',{recursive:true})
await writeFile('dist-pack/Breeze-Source.zip',packed)
console.log(files.size,'files',assets.length,'GLBs',packed.length,'bytes',sha256(packed))
