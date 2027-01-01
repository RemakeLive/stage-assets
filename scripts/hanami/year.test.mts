import {DataTexture} from "three"
import {must} from '../../sdk/shared/types.mjs'
import type {CameraDocument,TestGLB} from './types.mjs'
import type {ObjectRow,Catalog} from './types.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {sha256} from '../costa/export.mjs'
import {gardenPalette} from './pond-light.mjs'
import {yearStage} from './year-stage.mjs'
import {buildYear,stock} from './year-data.mjs'
import {settings,skies,layers,readPlan,season,wrap,random,openFraction} from './year-life.mjs'
import {ornament} from './ornaments.mjs'
import {cameraAt} from './year-camera.mjs'
const catalog:Catalog=JSON.parse(await readFile('public/assets/catalog.json','utf8'))
// Compare the original snapshot independently of the separately tested Fauna collection.
catalog.assets=catalog.assets.filter(a=>!a.id.startsWith('animal-'))
const data=await buildYear('test-results/year-test')
test('unchanged previous catalog, reproducible year project and bounded GLBs',async()=>{
  assert.equal(catalog.assets.length,264)
  const prior={...catalog,projects:catalog.projects.slice(0,-1)}
  assert.equal(sha256(Buffer.from(JSON.stringify(prior,null,2)+'\n')),'a99bee2094b289ef3168ff0bf37587a71dde88454dce4f313826f52ebe2d457b')
  const {bytes,entry}=await yearStage()
  assert.deepEqual(entry,catalog.projects.at(-1))
  assert.equal(sha256(await readFile('dist/assets/'+entry.file)),sha256(bytes))
  const doc:CameraDocument=JSON.parse(bytes.toString())
  const rows=doc.scenes[0].layers[0].props.objects
  assert.ok(entry.bytes<64*1024**2&&rows.length<=512)
  assert.ok(rows.filter(o=>o.glb).every(o=>Buffer.byteLength(must(o.glb,o.id),'base64')<=8*1024**2))
  assert.equal(rows.filter(o=>o.id.endsWith('-wood')&&!o.keys).length,15)
  const first=cameraAt(0),last=cameraAt(30)
  assert.equal(first.fov,last.fov)
  for(const k of ['from','to'] as const)assert.ok(first[k].every((v,j)=>Math.abs(v-last[k][j])<1e-12))
})
test('the rest geometry and local attachments are deterministic, including all voxel cells',async()=>{
  assert.equal(data.trees.length,15)
  assert.equal(Object.keys(data.stock).length,12)
  const seen=new Set<string>()
  for(const item of Object.values(data.stock)){
    const ref=await stock(item.recipe)
    assert.equal(item.sha256,ref.sha256)
    assert.deepEqual(item.anchors,ref.anchors)
    if(item.recipe.voxel){
      assert.deepEqual(item.outward,ref.outward)
      assert.ok(item.outward)
      assert.equal(item.anchors.length,item.outward.length)
      assert.ok(item.outward.filter(Boolean).length>30)
      for(const face of item.outward.filter(v=>v!==null))assert.equal(Math.hypot(...face),1)
    }
    assert.ok(!seen.has(item.sha256))
    seen.add(item.sha256)
    assert.ok(item.anchors.length>=100&&item.anchors.length<=1300)
    const b=Buffer.from(item.wood,'base64')
    const doc:TestGLB=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
    for(const mat of doc.materials)assert.match(mat.name,/bark|rings|lenticels|root flare/i)
    assert.ok(b.length<500000)
    for(const [j,x,y,z,a,r,h] of item.anchors){
      assert.ok(Number.isInteger(j)&&j>=0&&j<Math.max(1,item.joints.length))
      assert.ok([x,y,z,a,r,h].every(Number.isFinite)&&r>0&&y>=0&&y<=item.recipe.height+.001)
    }
  }
})
test('all twelve months wrap and run backwards with no structural change',()=>{
  const plan=settings()
  for(const t of data.trees){
    const start=JSON.stringify(t)
    const samples=Array.from({length:365},(_,i)=>season(t,{...plan,day:i}))
    for(let i=364;i>=0;i--){
      assert.deepEqual(samples[i],season(t,{...plan,day:wrap(i+365)}))
      if(t.species==='pine')assert.ok(samples[i].leaves>.8)
    }
    assert.equal(JSON.stringify(t),start)
  }
  for(const [k,n] of [['leaves',1],['fruit',3],['flowers',8]] as const){
    const a=random(n,57)
    assert.equal(openFraction(0,a),0,k)
    assert.equal(openFraction(1,a),1,k)
  }
})
test('saved switches and single attachment removals cannot bleed across species or styles',()=>{
  const p=settings()
  p.trees['tree-14']={flowers:false,removed:['natural/leaves/55','voxel/falling/40/leaf','natural/litter/2/petal'],offset:-8}
  const r=readPlan(JSON.parse(JSON.stringify(p)),data)
  assert.deepEqual(p,r)
  assert.notEqual(r.trees,p.trees)
  assert.equal(r.trees['tree-15'],undefined)
  assert.equal(layers.length,6)
  for(const bad of ['natural/trunk/2','voxel/leaves/9999','natural/flowers/NaN','natural/flowers/02',['natural/flowers/4'],
    'natural/flowers/0/leaf','natural/litter/9/fruit']){
    const invalid={...p,trees:{'tree-14':{...p.trees['tree-14'],removed:[bad]}}}
    assert.throws(()=>readPlan(invalid,data))
  }
  p.climate.warmth=NaN
  assert.throws(()=>readPlan(p,data))
})
test('light and full ornament meshes have finite indexed geometry and bounded texture payloads',()=>{
  for(const species of ['sakura','pine','oak'])for(const k of ['buds','flowers','leaves','fruit','leaf','petal']){
    for(const lite of [true,false]){
      const m=ornament(species,k,lite)
      assert.ok(m.geometry.index&&m.geometry.index.count>0&&m.geometry.index.count%3===0)
      for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
      if(m.material.map){
        assert.ok(m.material.map instanceof DataTexture)
        assert.ok(must(m.material.map.image.data,"texture pixels").byteLength<=2097152)
        assert.ok(m.geometry.index.count<=(lite?20:56)*3)
      }
    }
  }
})

test('custom climate and tree masks survive native export, including shifted flights through New Year',async()=>{
  const plan=settings()
  plan.climate={latitude:30,warmth:4,shift:30}
  plan.wind=false
  plan.trees['tree-14']={flowers:false,offset:15}
  plan.trees['tree-23']={offset:20,falling:false}
  const rows=(b:Buffer)=>{const doc:CameraDocument=JSON.parse(b.toString());return doc.scenes[0].layers[0].props.objects}
  const baseline=rows(await readFile('dist/assets/hanami-year.stage.json'))
  const custom=rows((await yearStage(readPlan(plan,data))).bytes)
  assert.ok(baseline.some(o=>o.id.startsWith('planting-14-bloom-')))
  assert.ok(!custom.some(o=>o.id.startsWith('planting-14-bloom-')))
  const wood=(list:ObjectRow[])=>list.filter(o=>o.id.endsWith('-wood')).map(o=>sha256(Buffer.from(must(o.glb,o.id))))
  assert.deepEqual(wood(custom),wood(baseline))
  const peak=(list:ObjectRow[])=>must(list.find(o=>o.id==='planting-15-bloom-0')?.keys,'bloom keys')
    .reduce((a,b)=>a.scale[0]>=b.scale[0]?a:b).at
  assert.ok(peak(custom)-peak(baseline)>800)
  for(const o of custom.filter(o=>o.keys)){
    assert.ok(o.keys)
    assert.equal(o.keys[0].at,0)
    assert.equal(o.keys[o.keys.length-1].at,30000)
    for(const channel of ['position','scale','rotation'] as const)assert.deepEqual(o.keys[0][channel],o.keys[o.keys.length-1][channel])
    for(const [i,k] of o.keys.entries()){
      if(i)assert.ok(k.at>o.keys[i-1].at)
      assert.ok(k.scale.every(n=>Number.isFinite(n)&&n>0))
      if(o.id.startsWith('planting-'))assert.deepEqual(k.rotation,[0,0,0])
    }
  }
})

test('pond plans restore light and clarity and accept older v1 saves',()=>{
  const {sky,clarity,...legacy}=settings()
  assert.deepEqual(readPlan(legacy,data),settings())
  for(const sky of skies)for(const clarity of [0,37,100]){
    const plan={...legacy,sky,clarity}
    assert.deepEqual(readPlan(JSON.parse(JSON.stringify(plan)),data),plan)
  }
  for(const bad of [{sky:'unlisted'},{sky:null},{clarity:-1},{clarity:101},{clarity:'32'}])
    assert.throws(()=>readPlan({...legacy,...bad},data))
})

test('projects each sky to a bounded, editable v1 palette without shader controls',()=>{
  const previous={floor:false,fogNear:11,fogFar:53}
  const samples=skies.map(sky=>gardenPalette({...settings(),sky},previous))
  assert.equal(new Set(samples.map(x=>x.atmosphere.sky)).size,skies.length)
  for(const {atmosphere:a,lighting:l} of samples){
    assert.deepEqual(Object.keys(a).sort(),['floor','fogColor','fogFar','fogNear','horizon','sky','sunColor','sunPower'])
    assert.deepEqual(Object.keys(l),['exposure'])
    assert.ok(l.exposure>=.3&&l.exposure<=2&&a.sunPower>=0&&a.sunPower<=20)
    assert.deepEqual([a.floor,a.fogNear,a.fogFar],[false,11,53])
    for(const key of ['sky','horizon','sunColor','fogColor'] as const)assert.match(a[key],/^#[a-f0-9]{6}$/)
  }
})
