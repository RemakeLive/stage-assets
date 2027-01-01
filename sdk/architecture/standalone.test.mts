import type {Builder} from '../shared/types.mjs'
import type {Options} from './types.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cp,mkdir,mkdtemp,readFile,rm,symlink,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

test('SDK builds a standalone shell and custom library kit with only Three.js',async t=>{
  // Resolve imports from a directory outside the host package, with no
  // scripts, public assets, package imports map or prebuilt projects.
  const root=await mkdtemp(join(tmpdir(),'stage-architecture-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  await cp(new URL('../',import.meta.url),join(root,'sdk'),{recursive:true})
  await mkdir(join(root,'node_modules'))
  const three=fileURLToPath(new URL('../',import.meta.resolve('three')))
  await symlink(three,join(root,'node_modules/three'),'junction')
  const load=(path:string)=>import(pathToFileURL(join(root,'sdk',path)).href)
  const {compile,library}:typeof import('./index.mjs')=await load('architecture/index.mjs')
  const {build}:typeof import('./build.mjs')=await load('architecture/build.mjs')
  const {box,finish}:typeof import('../shared/geometry.mjs')=await load('shared/geometry.mjs')
  const input={
    version:1,id:'gallery',name:'Gallery',colors:{},
    parts:{base:{type:'floor',width:4,depth:3,thickness:.2,finish:'boards'}},
    rooms:[{id:'display',origin:[0,0,0],items:[{id:'floor',ref:'base',at:[0,0,0]}]}],
    assembly:{start:100,step:400,lift:.35,order:['floor']},lights:[],
    shots:[{name:'Entry',ms:3000,from:[0,2,4],end:[1,2,3],to:[0,.5,0],fov:55}],
  }
  assert.deepEqual(library,[])
  assert.equal(compile(input).definitions.length,3)
  input.rooms[0].items.push({id:'stand',ref:'plinth',at:[1,0,0]})
  assert.throws(()=>compile(input),/unknown reference plinth/)
  const plinth:Builder=g=>box(g,finish('Clay',0xbd835c),0,.5,0,.5,1,.5)
  const options:Options={library:[['plinth','Pedestal','Furniture',plinth,{height:0}]]}
  for(const level of ['medium','distant']){
    const ref='costa-gallery-'+level
    const conflict=structuredClone(input)
    conflict.rooms[0].items[1].ref=ref
    assert.throws(()=>compile(conflict,{library:[[ref,'Stand','Furniture',plinth,{height:0}]]}),
      {message:'Reserved asset ID '+ref})
  }
  const output=join(root,'output')
  const {models,prefab,projects}=await build(input,output,options)
  assert.deepEqual(models.map(m=>m.id),['plinth','costa-gallery-base','costa-gallery-medium','costa-gallery-distant'])
  const read=(name:string)=>readFile(join(output,name))
  const layout:{assets:Record<string,string>;objects:{position:number[]}[]}=JSON.parse((await read(prefab.prefab)).toString())
  assert.equal(layout.assets.plinth,(await read('plinth.glb')).toString('base64'))
  assert.deepEqual(layout.objects[1].position,[1,0,0])
  assert.equal(projects.length,2)
  for(const p of projects){
    const {scenes}:Awaited<ReturnType<typeof import('./project-core.mjs').assemble>>['document']=JSON.parse((await read(p.file)).toString())
    const models=scenes[0].layers[0].props.objects.filter(o=>o.kind==='model')
    assert.deepEqual(models.map(m=>m.id),['piece-floor','piece-stand'])
    for(const m of models)assert.equal(Buffer.from(m.glb,'base64').toString('ascii',0,4),'glTF')
  }
})

test('a configured architecture provider must resolve',async t=>{
  const root=await mkdtemp(join(tmpdir(),'stage-architecture-binding-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  await writeFile(join(root,'package.json'),JSON.stringify({
    type:'module', imports:{'#architecture-library':'./missing-provider.mjs'},
  }))
  const target=join(root,'library.mjs')
  await cp(new URL('library.mjs',import.meta.url),target)
  await assert.rejects(import(pathToFileURL(target).href),/missing-provider|#architecture-library/)
})
