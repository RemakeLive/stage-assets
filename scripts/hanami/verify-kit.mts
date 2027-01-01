import type {Manifest,Validation} from './types.mjs'
// Verify a fresh extraction without fetching packages. The temporary
// directory inherits only the repository's installed Three.js dependency.
import {unzipSync} from 'three/addons/libs/fflate.module.js'
import {readFile,writeFile,mkdir,mkdtemp} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {sha256} from '../costa/export.mjs'

const validator:Validation=createRequire(new URL('../../test-results/validation/package.json',import.meta.url))('gltf-validator')
const files=unzipSync(await readFile('dist-pack/Hanami-Kit.zip'))
const dir=await mkdtemp('test-results/hanami-kit-')
for(const [path,bytes] of Object.entries(files)){
  assert.ok(/^[a-zA-Z0-9/_.-]+$/.test(path)&&!path.startsWith('/')&&!path.includes('..'))
  await mkdir(join(dir,dirname(path)),{recursive:true})
  await writeFile(join(dir,path),bytes)
}
const manifest:Manifest=JSON.parse(await readFile(join(dir,'manifest.json'),'utf8'))
const run=(...args:string[])=>execFileSync(process.execPath,['scripts/hanami/export.mjs',...args],{
  cwd:join(dir,'source'),stdio:'inherit'
})
run('output')
const output=async (file:string)=>readFile(join(dir,'source','output',file))
assert.equal(manifest.models.length,37)
assert.equal(manifest.projects.length,3)
for(const a of manifest.models){
  const glb=await output(a.model)
  assert.equal(sha256(glb),a.sha256)
  assert.equal(sha256(files['models/'+a.model]),a.sha256)
  const {issues}=await validator.validateBytes(glb)
  assert.equal(issues.numErrors+issues.numWarnings,0,a.id)
}
for(const p of manifest.projects){
  assert.equal(sha256(await output(p.file)),p.sha256)
  assert.equal(sha256(files['parks/'+p.file]),p.sha256)
}
run('one','../recipes/hanami-sakura.json')
run('variation','../recipes/hanami-sakura-blush.json','hanami-sakura')
const load=async (folder:string):Promise<{assets:Manifest['models'];projects:Manifest['projects']}>=>JSON.parse(await readFile(join(dir,'source',folder,'manifest.json'),'utf8'))
const {assets:trees}=await load('one')
assert.equal(trees.length,1)
assert.deepEqual(trees[0].size,manifest.models[0].size)
const {projects}=await load('variation')
assert.deepEqual(projects.map((p,i)=>p.sha256===manifest.projects[i].sha256),[false,false,true])
console.log('Extracted kit passed',dir,validator.version(),manifest.models.length,'GLBs, 3 timelines, slot replacement')
