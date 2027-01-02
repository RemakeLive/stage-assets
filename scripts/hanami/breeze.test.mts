import {must} from '../../sdk/shared/types.mjs'
import type {CameraDocument,TestGLB} from './types.mjs'
import type {Breeze,Catalog} from './types.mjs'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {sha256} from '../costa/export.mjs'
import {buildBreeze} from './breeze.mjs'
import {woodland} from './woodland.mjs'
import {parkLayout} from './park.mjs'
import {breeze,material,springs,emitter} from './wind.mjs'
import {drift} from './drift.mjs'

const file=(p:string)=>readFile('dist/assets/'+p)
const catalog:Catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
// Compare the original snapshot independently of the separately tested Fauna collection.
catalog.assets=catalog.assets.filter(a=>!a.id.startsWith('animal-'))
const entry=must(catalog.projects.find(p=>p.id==='hanami-breeze-tour'),'breeze')
const doc:CameraDocument=JSON.parse((await file(entry.file)).toString()),props=doc.scenes[0].layers[0].props
const {parts}=woodland({seed:105,height:3.3,fullness:.85})
const plant=parkLayout[18]
const dist=(a:number[],b:number[]|Float32Array)=>Math.hypot(...a.map((v,i)=>v-b[i]))
test('previous 264 assets and 15 timelines are intact, serialized gust and particles repeat',async()=>{
  assert.equal(sha256(Buffer.from(JSON.stringify({...catalog,projects:catalog.projects.slice(0,15)}))),
    '7fd605172d6293aa8f689071c8182b8e2786c6c0e09c3616589de06e7cc36b2b')
  const result=await buildBreeze({output:'test-results/breeze-test'})
  assert.deepEqual(entry,result.entry)
  assert.equal(sha256(await file(entry.file)),entry.sha256)
  assert.equal(entry.id,'hanami-breeze-tour')
  assert.ok(entry.bytes<48e6&&result.entry.placementBytes<32*1024*1024)
  assert.ok(props.objects.length<=300)
  const root=props.objects.find(o=>o.id==='tree-18-joint-0')
  assert.ok(root)
  assert.equal(root.keys,undefined)
  const branch=props.objects.filter(o=>o.id.startsWith('tree-18-joint-')&&o.keys)
  assert.equal(branch.length,18)
  const reference=springs(parts,plant)
  for(const item of branch){
    const j=Number(item.id.split('-').at(-1))
    assert.equal(item.parent,'tree-18-joint-'+parts[j].parent)
    assert.ok(item.keys)
    for(const k of item.keys){
      assert.deepEqual(k.position,item.position)
      const samples=reference.sample(k.at/1000,[])
      for(const i of [0,1])assert.ok(Math.abs(samples[2*j+i]-k.rotation[2*i]*Math.PI/180)<.00001)
    }
  }
  const scene:Breeze=JSON.parse(await readFile('test-results/breeze-test/scene.json','utf8'))
  let total=0,vertices=0,triangles=0
  for(const [name,data] of Object.entries(scene.models)){
    const raw=Buffer.from(data,'base64')
    const glb:TestGLB=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString())
    total+=raw.length
    if(name.includes('sakura'))assert.ok(raw.length<(name.endsWith('-far')?800000:2600000))
    for(const m of glb.meshes)for(const p of m.primitives){
      vertices+=glb.accessors[p.attributes.POSITION].count
      triangles+=glb.accessors[p.indices].count/3
    }
  }
  assert.ok(total<19e6&&vertices<400000&&triangles<330000)
  assert.equal(scene.rigs.length,9)
  assert.equal(scene.sources.length,scene.tips.length)
  assert.equal(scene.rigs.reduce((n,r)=>n+r.parts.length,0),171)
  console.log('Unique player GLBs',{total,triangles,vertices})
  const tree=Buffer.from(scene.models['hanami-sakura'],'base64')
  const gltf:TestGLB=JSON.parse(tree.subarray(20,20+tree.readUInt32LE(12)).toString())
  assert.ok(gltf.materials.some(m=>m.normalTexture&&m.pbrMetallicRoughness.metallicRoughnessTexture))
  assert.ok(gltf.materials.some(m=>m.alphaMode==='MASK'))
})
test('angular response is stable, reproducible and lagged, with zero root travel',()=>{
  assert.equal(parts.length,19)
  assert.ok(material(.1,1).stiffness>material(.05,1).stiffness*15)
  const off=springs(parts,plant,breeze('off')),sim=springs(parts,plant)
  assert.ok(off.data.every(a=>a===0))
  assert.deepEqual(sim.data,springs(parts,plant).data)
  assert.ok(sim.data.every(a=>Number.isFinite(a)&&Math.abs(a)<.301))
  assert.ok(springs(parts,plant,()=>[130,180,-21]).data.every(a=>Number.isFinite(a)&&Math.abs(a)<.301))
  const a=new Float32Array(16*parts.length),b=a.slice()
  sim.matrices(9.65,a)
  for(const t of [21,4,17,0,9.65])sim.matrices(t,b)
  assert.deepEqual(a,b)
  assert.deepEqual([...a.slice(0,16)].map(v=>v+0),new Matrix4().toArray())
  const transform=(i:number,v:number[])=>new Vector3(...v).applyMatrix4(new Matrix4().fromArray(a,i*16))
  for(const [i,{anchor,parent}] of parts.entries()){
    if(parent===-1)continue
    assert.ok(transform(i,anchor).distanceTo(transform(parent,anchor))<1e-5)
  }
  const fly=emitter(plant,sim)
  const change=parts.flatMap(({tips},j)=>tips.map(p=>dist(fly(p,j,8.4),fly(p,j,9.8))))
  assert.ok(Math.max(...change)>.1&&Math.max(...change)-Math.min(...change)>.06)
  // A 100 ms wind impulse ends before the first maximum. The spring should
  // continue to travel, then damp back to rest without further excitation.
  const impulse=springs(parts,plant,t=>[t>=1&&t<1.1?4:0,0,0])
  const amplitude=(t:number)=>Math.abs(impulse.sample(t,[])[3])
  const curve=Array.from({length:120},(_,i)=>amplitude(1+i/60))
  const lag=curve.indexOf(Math.max(...curve))/60-.1
  assert.ok(lag>0&&lag<.8&&amplitude(8)<amplitude(1.1)*.01)
  console.log('Maximum sampled tip travel in metres',Math.max(...change),'impulse lag s',lag)
})
test('air drag, off, releases, surface contact and random-access replay',()=>{
  const sources=[[.7,2.5,6.6],[3.73,3.2,-1.56]]
  const field=()=>drift({sources,wind:breeze(),count:32})
  const gust=field(),again=field(),calm=drift({sources,wind:breeze('off'),count:32})
  assert.ok(gust.bytes/32*800<15e6)
  for(let i=0;i<32;i++){
    const reference=gust.sample(i,9.65)
    assert.deepEqual(gust.sample(i,0),gust.sample(i,22))
    for(const t of gust.breaks(i)){
      const v=gust.sample(i,t)
      assert.ok(sources.some(p=>dist(p,v)<1e-5)&&v[6]<=.00011)
    }
    assert.deepEqual(gust.sample(i,9.65),reference)
    assert.deepEqual(again.sample(i,9.65),reference)
  }
  assert.notDeepEqual(calm.sample(1,4),gust.sample(1,4))
  for(const [id,t,target] of [[22,18900,.03859],[1,11600,-.17492]]){
    const path=props.objects.find(o=>o.id==='petal-'+id)
    const key=(t:number)=>must(path?.keys?.find(k=>k.at===t),'petal key').position
    assert.ok(key(t-200)[1]>target+.08)
    assert.ok(Math.abs(key(t)[1]-target)<.0001)
    assert.ok(Math.abs(key(t+300)[1]-target)<.002)
    const slide=dist(key(t+100),key(t+300))
    if(id===1)assert.ok(slide>.002)
    else assert.ok(slide<.002)
  }
})
