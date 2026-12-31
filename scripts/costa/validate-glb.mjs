import {ensureDownloads,assetURL} from '../downloads.mjs'
// Optional Khronos cross-check. Install into test-results/validation as
// documented in docs/sol. The gallery and the generators stay independent.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {sha256} from './export.mjs'

await ensureDownloads()
const validator=createRequire(new URL('../../test-results/validation/package.json',import.meta.url))('gltf-validator')
const read=name=>readFile(assetURL(name))
const json=async name=>JSON.parse(await read(name))
const {assets,scenes,projects}=await json('catalog.json')
const checked=new Set()
async function validate(bytes,name){
  const key=sha256(bytes)
  if(checked.has(key))return
  const {issues}=await validator.validateBytes(bytes,{maxIssues:20000})
  const faults=issues.messages.filter(m=>m.severity<2)
  assert.equal(issues.numErrors+issues.numWarnings,0,name+' '+JSON.stringify(faults.slice(0,5)))
  checked.add(key)
}
for(const {model} of assets)await validate(await read(model),model)
for(const {prefab} of scenes){
  const layout=await json(prefab)
  for(const [id,glb] of Object.entries(layout.assets))await validate(Buffer.from(glb,'base64'),prefab+'/'+id)
}
for(const {file} of projects){
  const doc=await json(file)
  for(const {layers} of doc.scenes)for(const {props} of layers)for(const object of props.objects??[]){
    if(object.glb)await validate(Buffer.from(object.glb,'base64'),file+'/'+object.id)
  }
}
if(process.argv.includes('--starter')){
  const dir='test-results/trazo-starter/'
  const {models,projects}=JSON.parse(await readFile(dir+'manifest.json'))
  for(const row of models)await validate(await readFile(dir+row.model),row.id)
  for(const p of projects){
    const doc=JSON.parse(await readFile(dir+p.file))
    for(const o of doc.scenes[0].layers[0].props.objects)
      if(o.glb)await validate(Buffer.from(o.glb,'base64'),p.file+'/'+o.id)
  }
}
if(process.argv.includes('--alameda')){
  const dir='test-results/alameda/'
  const {projects}=JSON.parse(await readFile(dir+'manifest.json'))
  for(const p of projects){
    const doc=JSON.parse(await readFile(dir+p.file))
    for(const o of doc.scenes[0].layers[0].props.objects)
      if(o.glb)await validate(Buffer.from(o.glb,'base64'),p.file+'/'+o.id)
  }
}
if(process.argv.includes('--breeze')){
  const {models}=JSON.parse(await readFile('test-results/breeze/scene.json'))
  for(const [name,glb] of Object.entries(models))await validate(Buffer.from(glb,'base64'),name)
}
console.log('Khronos',validator.version(),checked.size,'unique GLBs, zero errors or warnings')
